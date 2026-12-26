'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),os=require('node:os'),fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,process.env.COASTRUSH_NODE_MODULES,process.env.USERPROFILE&&path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules')].filter(Boolean)}));
(async()=>{
 const browser=await chromium.launch({headless:true,channel:'chrome',args:['--enable-gpu']});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-300))});
  await page.goto(pathToFileURL(path.resolve(__dirname,'../desktop/index.html')).href+'?map=tokyo');
  await page.waitForFunction(()=>typeof cityEvents!=='undefined'&&document.getElementById('cityButton')&&!document.getElementById('loading'),null,{timeout:60000});
  await page.evaluate(()=>{paused=true});
  assert.deepEqual(await page.evaluate(()=>[mapId,cityEvents.length,cityStarts.length,cityWeather,nightMode]),['tokyo',6,8,1,true]);
  const weather=await page.evaluate(()=>{
   const previous=camMode;
   camMode=3;
   const frames=[3,0,1].map(n=>{
    setCityWeather(n,false);draw(.035);
    return [streetHalos.visible,streetBulbs.color.getHexString(),stormFx.rain.visible,stormFx.spray.visible,!stormFx.glass.hidden]
   });
   camMode=previous;view(0,true);draw(0);
   return frames
  });
  assert.deepEqual(weather,[
   [true,'ffffff',true,true,true],
   [false,'626d7c',false,false,false],
   [true,'ffffff',false,false,false]
  ]);
  await page.keyboard.press('b');
  assert.ok(await page.evaluate(()=>!$('cityPanel').hidden));
  const menuShot=path.join(os.tmpdir(),'coastrush-tokyo-route-map.png');await page.screenshot({path:menuShot,fullPage:false});
  assert.equal(await page.locator('#eventList button').count(),6);
  for(let i=0;i<6;i++){
   await page.locator('[data-race="'+i+'"]').click();
   assert.ok(await page.evaluate(i=>$('goCity').textContent.includes(cityEvents[i].name),i));
  }
  await page.selectOption('#skyOptions','3');
  assert.deepEqual(await page.evaluate(()=>[cityWeather,nightMode,wetUniforms.rainGloss.value]),[3,true,1]);
  await page.locator('[data-race="4"]').click();await page.click('#goCity');
  assert.deepEqual(await page.evaluate(()=>[racing(),cityEvent,cityWeather]),[true,4,3]);
  await page.evaluate(()=>{paused=true;draw(0)});
  assert.ok(await page.evaluate(()=>!!stormFx&&stormFx.rain.visible));
  const bridge=await page.evaluate(()=>({start:avenues[5][0].lift,peak:Math.max(...avenues[5].map(q=>q.lift)),end:avenues[5].at(-1).lift}));
  assert.ok(bridge.peak>18&&bridge.start<.1&&bridge.end<.1,JSON.stringify(bridge));
  const drive=await page.evaluate(()=>{
   cityEvent=3;setCityWeather(1,false);begin(true);
   const road=cityEvents[cityEvent].route;let d=0,maxError=0,stuck=0;
   for(let i=0;i<step**-1*180&&!finished;i++){
    const speed=abs(p.v),target=sample(d+Math.min(29,7.8+speed*.31),road);
    const turn=clamp(delta(atan2(target.x-p.x,target.s-p.s)-p.h)*4,-1,1);
    input.left=max(0,-turn);input.right=max(0,turn);
    let limit=min(56,cityPace(road,d));
    for(let k=0;k<230;k+=10){
     const bend=abs(delta(sample(d+k+13,road).h-sample(d+k,road).h))/13;
     limit=min(limit,sqrt(7*cityGrip/max(.00001,bend)+2*6*cityGrip*k))
    }
    input.gas=+(speed<limit);input.brake=+(speed>limit+.35);logic(step);
    if(countdown)continue;
    let next=d,best=Infinity;
    for(let k=-2;k<=4;k++){
     const l=clamp(d+k*.5,0,road.len),q=sample(l,road),err=hypot(p.x-q.x,p.s-q.s);
     if(err<best){next=l;best=err}
    }
    maxError=max(maxError,best);stuck=d===next?stuck+1:0;d=next;
    if(stuck>4/step||maxError>20)break
   }
   return {finished,checkpoint,gates:gates.length,time,penalty,maxError,rivals:rivals.length}
  });
  assert.ok(drive.finished&&drive.checkpoint===drive.gates-1&&!drive.penalty&&drive.maxError<8&&drive.rivals===4,JSON.stringify(drive));
  const out=path.join(os.tmpdir(),'coastrush-tokyo-preview.png');await page.screenshot({path:out,fullPage:false});
  await page.evaluate(()=>{begin(false);paused=false;$('overlay').hidden=true});
  await page.keyboard.press('b');await page.waitForFunction(()=>$('cityPanel')&&!$('cityPanel').hidden);
  await page.locator('#citySpots button').nth(6).click();
  const bridgeShot=path.join(os.tmpdir(),'coastrush-tokyo-rainbow-bridge.png');await page.screenshot({path:bridgeShot,fullPage:false});
  assert.ok(await page.evaluate(()=>!racing()&&p.lift>15));
  const startCount=await page.evaluate(()=>cityStarts.length);
  for(let i=0;i<startCount;i++){
   await page.keyboard.press('b');await page.locator('#citySpots button').nth(i).click();
   assert.ok(await page.evaluate(()=>!racing()&&!!cityMatch(p.x,p.s,p.lift)),`start ${i} is off the drivable network`);
  }
  assert.equal(errors.length,0,errors.join('\n'));
  console.log('Tokyo desktop launch, six events, selectable storm, and bridge deck passed');
  console.log('Preview '+out+' | route map '+menuShot+' | bridge '+bridgeShot);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
