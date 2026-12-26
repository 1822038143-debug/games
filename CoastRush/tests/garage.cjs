'use strict';
// Chrome keyboard / mouse smoke test. Uses a fresh profile and no user saves.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const modules=[__dirname,process.env.COASTRUSH_NODE_MODULES,process.env.USERPROFILE&&path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules')].filter(Boolean);
const {chromium}=require(require.resolve('playwright',{paths:modules}));
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1366,height:768}});
  page.setDefaultTimeout(60000);
  const errors=[],press=k=>page.keyboard.press(k);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240))});
  const shot=async name=>{
   if(!process.env.COASTRUSH_OUTPUT)return;
   fs.mkdirSync(process.env.COASTRUSH_OUTPUT,{recursive:true});
   await page.screenshot({path:path.join(process.env.COASTRUSH_OUTPUT,'su7-'+name+'.jpg'),quality:94})
  };
  const url=pathToFileURL(path.resolve(process.env.COASTRUSH_BUNDLE||path.join(__dirname,'../desktop/index.html')));
  url.search='?map=coast';
  await page.goto(url.href);
  await page.waitForFunction(()=>!document.getElementById('loading'));
  assert.ok(await page.evaluate(()=>{
   const mask=carShadow.map.image;
   const alpha=mask.getContext('2d').getImageData(0,0,mask.width,mask.height).data.filter((_,i)=>i%4===3);
   if(alpha[0]!==0||new Set(alpha).size<64||!carShadow.transparent||carShadow.depthWrite)return false;
   return roster.every(model=>{
    if(!model.root.children.some(o=>o.material===carShadow))return false;
    const state=driver();
    for(const steer of [1,-1,0]){
     state.steer=steer;
     for(let i=0;i<60;i++)pose(model,state,1/60);
     if(abs(model.steering.rotation.z+steer*3*Math.PI)>.001)return false
    }
    return true
   })
  }),'soft shadow and steering travel on every vehicle');
  await press('g');await press('Digit6');
  assert.equal(await page.locator('#gName').textContent(),'SU7 Ultra');
  assert.ok(await page.evaluate(()=>preview===5&&roster[preview].wheels.length===4&&roster[preview].jets.length===0));
  for(const [width,height] of [[1280,720],[1024,640],[1366,768]]){
   await page.setViewportSize({width,height});
   assert.ok(await page.evaluate(()=>{
    const rect=selector=>document.querySelector(selector).getBoundingClientRect();
    return rect('#applyCar').bottom<rect('#choices').top&&rect('#choices button:last-child').right<innerWidth
   }),'garage layout '+width+'x'+height)
  }
  await shot('garage');
  await page.mouse.move(390,357);await page.mouse.down();await page.mouse.move(210,357,{steps:4});await page.mouse.up();
  await shot('nose');
  await page.locator('#gPaint button').nth(3).click();
  const paint=await page.evaluate(()=>paintDraft[preview]);
  await press('Enter');
  assert.ok(await page.evaluate(()=>activeSpec.electric&&rivals.length===4&&!rivals.some(r=>r.model===player)));
  await page.reload();await page.waitForFunction(()=>!document.getElementById('loading'));
  assert.ok(await page.evaluate(c=>activeSpec.id==='su7-ultra'&&player.paint.color.getHex()===c&&$('currentModel').textContent.includes('SU7'),paint));
  await press('g');await press('1');await press('Escape');
  assert.equal(await page.evaluate(()=>activeSpec.id),'su7-ultra');
  await press('g');await page.locator('#gPaint button').first().click();await page.click('#applyCar');
  await press('m');await page.keyboard.down('w');
  await page.waitForFunction(()=>p.v>7&&$('gear').textContent==='D'&&osc.every(o=>o.type==='sine'));
  await page.keyboard.down('Shift');await page.waitForFunction(()=>p.firing&&p.boost<.88);
  await page.keyboard.up('Shift');
  const depleted=await page.evaluate(()=>p.boost);
  await page.waitForFunction(low=>input.gas&&!p.firing&&p.regen===0&&p.boost>low+.01&&parseFloat($('energy').style.width)>low*100,depleted);
  const before=await page.evaluate(()=>p.boost);
  console.log('W held after boost',depleted,'->',before);
  await page.keyboard.up('w');
  await page.waitForFunction(low=>!p.firing&&p.regen>0&&p.boost>low,before);
  await shot('coast');
  for(let i=0;i<3;i++)await press('c');
  await page.waitForFunction(()=>camMode===3&&!player.driverHead.visible);
  assert.ok(await page.evaluate(()=>{
   const forward=camera.getWorldDirection(new V());
   return abs(delta(atan2(forward.x,-forward.z)-p.h))<.001
  }),'cockpit follows the vehicle heading');
  await shot('cockpit');
  await press('Enter');await press('g');await press('1');await press('Enter');
  assert.ok(await page.evaluate(()=>racing()&&activeIndex===0&&rivals.some(r=>r.model.spec.electric)&&rivals.every(r=>Number.isFinite(r.point.x+r.point.s+r.pace))));
  await page.waitForFunction(()=>osc[0].type==='sawtooth');
  await press('g');await page.locator('#choices button').last().click();await press('Enter');
  assert.ok(await page.evaluate(()=>activeSpec.electric&&racing()&&checkpoint===0&&rivals.length===4&&new Set(rivals.map(r=>r.model)).size===4));
  assert.deepEqual(errors,[]);
  console.log('SU7 Ultra garage, paint persistence, keyboard drive, boost, regen, sound and grid passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
