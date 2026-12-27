'use strict';
// Disposable Chrome profile. The sprint is driven with the game's normal inputs.
// Other maps use checkpoint fixtures to exercise route matching in isolation.
const path=require('node:path'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,process.env.COASTRUSH_NODE_MODULES,process.env.USERPROFILE&&path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules')].filter(Boolean)}));
(async()=>{
 const b=await chromium.launch({headless:true,channel:'chrome',args:['--enable-gpu']});
 try{
  const page=await b.newPage({viewport:{width:1280,height:720}}),errors=[];
  page.on('pageerror',e=>{console.error(e);errors.push(e.message)});
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-450))});
  const root=pathToFileURL(process.env.COASTRUSH_BUNDLE||path.resolve(__dirname,'../desktop/index.html')).href;
  async function go(id){
   await page.goto(root+'?map='+id,{timeout:90000});
   await page.waitForFunction(()=>!document.getElementById('loading'),null,{timeout:60000})
  }
  async function launch(){
   await page.evaluate(()=>{begin(true);paused=true;draw(0)});
   await page.waitForTimeout(120)
  }
  async function sprint(mode){
   const r=await page.evaluate(mode=>{
    let saved=false;
    for(let i=0;i<7500&&!finished;i++){
     input.gas=+(mode!=='slow'||time>2);input.boost=+(mode==='boost'&&time>6&&time<12);
     if(mode==='reset'&&!saved&&time>5){recover();saved=true}
     logic(step)
    }
    return [time,penalty,finished,rivals.length,document.querySelectorAll('#splitList tbody tr').length]
   },mode);
   assert.deepEqual(r.slice(2),[true,0,5]);
   await page.waitForFunction(()=>$('ghostSave')&&!$('ghostSave').textContent.includes('正在'));
   return {duration:r[0],penalty:r[1],report:await page.textContent('#ghostReport')}
  }
  await go('chongqing&preview=sprint');await launch();
  const first=await sprint('gas');assert.match(first.report,/458 示范.*已保存新幽灵/);
  await page.reload();await page.waitForFunction(()=>!document.getElementById('loading'));
  await launch();
  await page.waitForFunction(()=>{draw(0);return $('ghostBadge').textContent.includes(rally?'CP 01':'个人幽灵')});
  assert.ok(await page.evaluate(()=>{
   for(let i=0;i<1080;i++)logic(step);
   draw(0);const car=scene.getObjectByName('ghost-458');if(!car?.visible)return false;
   const t=time,z=car.position.z;ghost.toggle();if(car.visible)return false;
   ghost.toggle();draw(0);return car.visible&&z===car.position.z&&t===time
  }));
  await launch();const slow=await sprint('slow');assert.match(slow.report,/最佳有效幽灵/);
  await launch();const reset=await sprint('reset');assert.equal(reset.penalty,3);assert.match(reset.report,/复位.*不更新/);
  await launch();const fast=await sprint('boost');assert.ok(fast.duration<first.duration);assert.match(fast.report,/个人幽灵.*领先.*已保存新幽灵/);
  assert.ok(await page.evaluate(()=>{
   begin(false);cityEvent=0;begin(true);paused=true;draw(0);
   return rivals.length===4&&!scene.getObjectByName('ghost-458').visible
  }));
  console.log('Sprint, persisted PB, slower run, reset, PB improvement, normal grid OK');
  if(!process.env.QUICK)for(const id of ['muchen','rally','tianmen','coast','pku','beijing','hongkong','tokyo']){
   await go(id);
   const lines=await page.evaluate(()=>rally?[0,1]:[0]);
   for(const line of lines){
    await launch();
    const res=await page.evaluate(line=>{
     while(countdown)logic(step);
     for(let i=0;i<gates.length&&!finished;i++){
      if(rally&&i===splitGate)setBranch(line);
      const g=gates[i];p={...driver(),...g,x:g.x-.02*sin(g.h),s:g.s-.02*cos(g.h),v:24};
      logic(step);
      if(!finished&&!p.flight&&checkpoint!==i+1)throw Error(mapId+' gate '+i);
     }
     if(mountain)for(let k=0;k<1000&&!finished;k++)logic(step);
     return [finished,penalty,!!p.flight?.cleared]
    },line);
    assert.deepEqual(res,[true,0,id==='tianmen']);
    await page.waitForFunction(()=>$('ghostSave')&&!$('ghostSave').textContent.includes('正在'));
    assert.match(await page.textContent('#ghostSave'),/已保存新幽灵/);
    await launch();
    if(lines.length===2){
     assert.match(await page.textContent('#ghostBadge'),/选线/);
     await page.evaluate(line=>{
      while(countdown)logic(step);
      setBranch(line);checkpoint=1;logic(step);draw(0)
     },line)
    }
    await page.waitForFunction(()=>{draw(0);return $('ghostBadge').textContent.includes(rally?'CP 01':'个人幽灵')});
    console.log(id,line,'OK')
   }
  }
  await go('chongqing&preview=sprint');
  await page.evaluate(async()=>{
   const db=await new Promise((ok,fail)=>{
    const req=indexedDB.open('coastrush-time-trials',1);
    req.onsuccess=()=>ok(req.result);req.onerror=fail
   });
   await new Promise((ok,fail)=>{
    const tx=db.transaction('laps','readwrite'),laps=tx.objectStore('laps');
    const req=laps.get(bridgePace.key);
    req.onsuccess=()=>{const old=req.result;old.data[8]=NaN;laps.put(old)};
    tx.oncomplete=ok;tx.onabort=fail
   });db.close()
  });
  await launch();await page.evaluate(()=>draw(0));
  assert.match(await page.textContent('#ghostBadge'),/458 示范/);
  await page.addInitScript(()=>Object.defineProperty(window,'indexedDB',{get(){throw Error('disabled')}}));
  await page.reload();await page.waitForFunction(()=>!document.getElementById('loading'));
  await launch();const temp=await sprint('gas');assert.match(temp.report,/仅本页/);
  await launch();await page.evaluate(()=>draw(0));
  assert.match(await page.textContent('#ghostBadge'),/个人幽灵/);
  console.log('Corrupt entry rejected and storage-disabled session fallback OK');
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

