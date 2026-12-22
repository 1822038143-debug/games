'use strict';
// Run a second check at normal game speed with the renderer and keyboard active.
const {pathToFileURL}=require('node:url'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const modules=[__dirname,process.env.COASTRUSH_NODE_MODULES,process.env.USERPROFILE&&path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules')].filter(Boolean);
const {chromium}=require(require.resolve('playwright',{paths:modules}));
const out=path.resolve(process.argv[2]||'work/night/live');
fs.mkdirSync(out,{recursive:true});
const runs=[
 ['beijing',0,0,980,6,'guomao'],
 ['beijing',0,7650,8400,6,'underpass'],
 ['beijing',8,63,673,1.4,'rain-ramp'],
 ['muchen',0,1200,1800,0,'south'],
 ['muchen',1,4310,4910,0,'snow']
];
(async()=>{
 const browser=await chromium.launch({headless:true,channel:'chrome',args:['--enable-gpu']});
 const page=await browser.newPage({viewport:{width:1440,height:900}});
 const errors=[],results=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-500))});
 try{
  let current;
  for(const [map,side,start,end,lane,label] of runs){
   if(current!==map){
    await page.goto(pathToFileURL(process.env.COASTRUSH_BUNDLE||path.resolve(__dirname,'../desktop/index.html')).href+'?map='+map);
    await page.waitForFunction(()=>typeof atlas!=='undefined'&&!document.getElementById('loading'),null,{timeout:50000});
    current=map
   }
   await page.evaluate(([side,start,lane])=>{
    begin(false);if(rally)setBranch(side);
    if(start>0)p=driver(start,lane);
    if(beijing&&side){
     setCityWeather(3,false);Object.assign(p,sample(start,avenues[side],lane))
    }
    view(0,true);draw(0)
   },[side,start,lane]);
   await page.keyboard.down('w');await page.waitForFunction(()=>p.v>1);await page.keyboard.up('w');
   await page.evaluate(([end,lane,side])=>{
    const ramp=beijing&&side,road=ramp?avenues[side]:main;
    const stats=window.reviewDrive={peak:0,rain:0,frames:0,maxError:0,top:0,off:0,start:performance.now(),snow:0,cut:0,passed:false};
    function steer(){
     const near=ramp?stationOn(road,p.x,p.s):nearest(p.x,p.s,true),d=near.l,v=Math.abs(p.v);
     stats.frames++;stats.peak=max(stats.peak,p.lift||0);
     if(ramp&&stormFx.rain.visible)stats.rain++;stats.d=d;stats.maxError=max(stats.maxError,near.d);
     stats.top=max(stats.top,v*3.6);stats.off+=Number(p.grass);
     if(muchen&&snowFx.flakes.visible)stats.snow++;
     if(beijing&&!ramp&&inCut(d))stats.cut++;
     if(beijing&&d<1100&&d>traffic[0].l+5)stats.passed=true;
     if(d>=end||near.d>9||performance.now()-stats.start>80000){
      clearKeys();stats.duration=(performance.now()-stats.start)/1000;stats.done=true;return
     }
     const goal=sample(d+Math.min(34,11+v*.37),road,lane);
     const turn=clamp(delta(atan2(goal.x-p.x,goal.s-p.s)-p.h)*3.6,-1,1);
     input.left=max(0,-turn);input.right=max(0,turn);
     let limit=ramp?32:beijing?57:39;
     for(let k=0;k<172;k+=12){
      const rate=abs(delta(sample(d+k+21,road).h-sample(d+k,road).h))/21;
      limit=min(limit,sqrt(7.3/max(.0001,rate)+2*7*k))
     }
     input.brake=+(v>limit+1);input.gas=+(v<limit);
     requestAnimationFrame(steer)
    }
    requestAnimationFrame(steer)
   },[end,lane,side]);
   for(const fraction of [.21,.49,.83]){
    await page.waitForFunction(d=>reviewDrive.d>=d||reviewDrive.done,start+(end-start)*fraction,{timeout:85000});
    await page.screenshot({path:path.join(out,label+'-'+Math.round(fraction*100)+'.jpg'),quality:92})
   }
   await page.waitForFunction(()=>reviewDrive.done,null,{timeout:85000});
   const stats=await page.evaluate(()=>window.reviewDrive);
   console.log(label,stats);results.push({label,...stats});
   fs.writeFileSync(path.join(out,'live.json'),JSON.stringify(results,null,2));
   assert.ok(stats.d>=end&&stats.maxError<9&&!stats.off);
   if(label==='guomao')assert.ok(stats.passed);
   if(label==='rain-ramp')assert.ok(stats.peak>15&&stats.rain>0&&stats.maxError<4);
   if(label==='underpass')assert.ok(stats.cut>0);
   assert.equal(stats.snow>0,label==='snow');
   assert.deepEqual(errors,[])
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
