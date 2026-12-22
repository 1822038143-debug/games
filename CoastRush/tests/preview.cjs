'use strict';
const {pathToFileURL}=require('node:url'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,process.env.COASTRUSH_NODE_MODULES,path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules')].filter(Boolean)}));
const out=path.resolve(process.argv[2]||'work/bench');
const url=name=>pathToFileURL(path.join(out,name)).href;
(async()=>{
 const browser=await chromium.launch({headless:true,channel:'chrome',args:['--enable-gpu']});
 try{
 const page=await browser.newPage({viewport:{width:1440,height:900}});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-300))});
 await page.goto(url('compare.html'));
 await page.locator('#left').click();
 assert.equal(await page.locator('input').inputValue(),'100');
 await page.locator('#right').click();
 assert.equal(await page.locator('input').inputValue(),'0');
 await page.locator('input').press('Home');
 for(let id of ['approach','entry','pass','apex','exit','crest','wet','tunnel-in','tunnel-out','tunnel-end','gravel','lake','coast']){
  if(await page.locator('[data-id="'+id+'"]').count())await page.locator('[data-id="'+id+'"]').click();
  else await page.locator('#other').selectOption(id);
  await page.waitForFunction(id=>Array.from(document.images).every(img=>img.src.endsWith('/'+id+'.jpg')&&img.complete&&img.naturalWidth===1440),id);
 }
 await page.reload();
 await page.screenshot({path:path.join(out,'viewer.jpg'),quality:88,fullPage:true});
 const target=await page.locator('a').evaluate(a=>a.href);
 console.log('13 image pairs and viewer controls OK',target);
 await page.addInitScript(()=>localStorage.setItem('cr-model','a3'));
 await page.goto(url('play.html'));
 await page.waitForURL(target);
 await page.waitForFunction(()=>typeof atlas!=='undefined'&&!document.getElementById('loading'));
 assert.ok(await page.evaluate(()=>branch===0&&!racing()&&Math.abs(nearest(p.x,p.s).l-9000)<1));
 await page.keyboard.down('w');
 await page.waitForFunction(()=>p.v>2);
 await page.keyboard.up('w');
 await page.evaluate(()=>{
  const stats=window.reviewDrive={frames:0,maxError:0,top:0,wetFrames:0,off:0,d:9000,start:performance.now()};
  function steer(){
   const near=nearest(p.x,p.s,true),d=near.l,v=Math.abs(p.v);
   stats.frames++;stats.d=d;stats.maxError=max(stats.maxError,near.d);
   stats.top=max(stats.top,v*3.6);stats.off+=Number(p.grass);stats.wetFrames+=wetUniforms.rainGloss.value;
   if(d>=9600||near.d>8||performance.now()-stats.start>55000){
    clearKeys();stats.duration=(performance.now()-stats.start)/1000;stats.done=true;return
   }
   const goal=sample(d+Math.min(31,10+v*.34));
   const turn=clamp(delta(atan2(goal.x-p.x,goal.s-p.s)-p.h)*3.6,-1,1);
   input.left=max(0,-turn);input.right=max(0,turn);
   let limit=42;
   for(let k=0;k<172;k+=12){
    const rate=abs(delta(sample(d+k+21).h-sample(d+k).h))/21;
    limit=min(limit,sqrt(8.2/max(.0001,rate)+2*7.6*k))
   }
   input.brake=+(v>limit+1);input.gas=+(v<limit);
   requestAnimationFrame(steer)
  }
  requestAnimationFrame(steer)
 });
 for(let d of [9190,9230,9260,9307,9360,9430,9600]){
  await page.waitForFunction(d=>reviewDrive.d>=d||reviewDrive.done,d,{timeout:60000});
  if(d===9230||d===9360)await page.keyboard.press('h');
  else await page.screenshot({path:path.join(out,'drive-'+d+'.jpg'),quality:91})
 }
 const stats=await page.evaluate(()=>window.reviewDrive);
 console.log('Real-time drive',stats,errors);
 fs.writeFileSync(path.join(out,'live.json'),JSON.stringify(stats,null,2));
 assert.ok(stats.d>=9600&&stats.maxError<8&&!stats.off&&stats.wetFrames>50);
 await page.keyboard.press('Enter');
 assert.ok(await page.evaluate(()=>racing()&&branch===-1&&checkpoint===0&&abs(p.x)<1));
 assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
