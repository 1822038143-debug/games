// Run with Node.js, Playwright and Chrome. Uses a disposable browser context.
const path=require('node:path');
const modules=[process.env.COASTRUSH_NODE_MODULES,__dirname,process.env.USERPROFILE&&path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules')].filter(Boolean);
const {chromium}=require(require.resolve('playwright',{paths:modules}));
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu']});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('requestfailed',r=>errors.push(r.url()));
  const url=pathToFileURL(path.resolve(process.argv[2]||process.env.COASTRUSH_BUNDLE||path.join(__dirname,'../desktop/index.html')));
  url.search='?map=tianmen';
  await page.goto(url.href,{timeout:90000});
  await page.waitForSelector('#mountainRoute',{state:'attached'});
  await page.keyboard.press('Tab');
  assert.equal(await page.locator('#destinations button').count(),5);
  assert.equal(await page.locator('#atlas [data-map]').count(),5);
  await page.click('#aerial');
  for(let i=0;i<3;i++){
   assert.equal(await page.evaluate(()=>activeSite),i);
   if(i<2)await page.keyboard.press('ArrowRight')
  }
  await page.click('#tourMap');
  await page.locator('#destinations button').last().click();
  const stats=await page.evaluate(()=>{
   function check(ok,msg){if(!ok)throw Error(msg)}
   check(mountain&&!racing()&&nearest(p.x,p.s).l>10600,'practice entry');
   check(main.turns.length===99&&gates.length===17,'route');
   const results=[];
   for(let i=0;i<fleet.length;i++){
    for(let side of [-1,1])for(const speed of [5,55,105]){
     activeIndex=i;assignGrid();begin(false);
     p=driver(L-.02,side*8.8);p.v=speed;
     logic(step);
     check(p.flight&&!finished,'lip');
     for(let k=0;k<500&&!p.flight.cleared;k++){
      logic(step);
      const f=p.flight;
      check(!finished,'early finish');
      if(f.distance>5&&f.distance<110)check(f.y>1376&&f.y<1492&&Math.abs(p.s-main.at(-1).s)<10,'arch clearance')
     }
     check(p.flight.cleared,'exit');
     for(let k=0;k<170&&!finished;k++)logic(step);
     check(finished&&!best&&!localStorage.getItem(recordKey),'practice record')
    }
   }
   begin(true);countdown=0;checkpoint=16;p=driver(L-.4);p.v=50;
   for(let k=0;k<35;k++)logic(step);
   check(p.flight&&!finished,'race launch');recover();
   check(!p.flight&&penalty===3&&gate.visible&&nearest(p.x,p.s).l<L-90,'air recovery');
   for(let i=0;i<fleet.length;i++){
    activeIndex=i;assignGrid();begin(true);countdown=0;let locked;
    for(let tick=0;tick<120*750&&!finished;tick++){
     if(!p.flight){
      const n=nearest(p.x,p.s);check(n.p,'lost road');
      const target=sample(n.l+9+p.v*.31);
      const err=delta(atan2(target.x-p.x,target.s-p.s)-p.h)-p.steer*.034;
      const turn=max(abs(delta(n.p.h-sample(n.l+66).h)),abs(delta(n.p.h-sample(n.l+38).h)));
      const goal=clamp(40-turn*24,15,40)*min(1,activeSpec.steering);
      input.gas=+(p.v<goal);input.brake=+(p.v>goal+1);
      input.left=+(err<-.024);input.right=+(err>.024)
     }
     logic(step);
     if(p.flight?.cleared){
      locked??=time;check(locked===time,'clock advanced after finish')
     }
    }
    check(finished&&checkpoint===16&&p.flight?.distance>159.99&&locked,'finish');
    results.push([activeSpec.id,locked])
   }
   check(best===Math.min(...results.map(r=>r[1]))&&Number(localStorage.getItem(recordKey))===best,'best time');
   return results
  });
  assert.equal(stats.length,6);
  assert.ok(stats.some(([id])=>id==='su7-ultra'));
  assert.deepEqual(errors,[]);
  console.log('Tianmen OK',stats)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
