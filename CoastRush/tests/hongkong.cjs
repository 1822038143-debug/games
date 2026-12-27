'use strict';
// Drive all Hong Kong events using only the game's steering, pedals and fixed time step.

function pilot(id){
 cityEvent=id;setCityWeather(2,false);begin(true);
 const road=cityEvents[id].route;let d=0,stuck=0,maxErr=0,lift=0,jump=0;
 for(let i=0;i<step**-1*1350&&!finished;i++){
  const v=abs(p.v),target=sample(d+Math.min(29,7.8+v*.31),road);
  const turn=clamp(delta(atan2(target.x-p.x,target.s-p.s)-p.h)*4,-1,1);
  input.left=max(0,-turn);input.right=max(0,turn);
  let limit=min(56,cityPace(road,d));
  for(let k=0;k<230;k+=10){
   const bend=abs(delta(sample(d+k+13,road).h-sample(d+k,road).h))/13;
   limit=min(limit,sqrt(7*cityGrip/max(.00001,bend)+2*6*cityGrip*k))
  }
  input.gas=+(v<limit);input.brake=+(v>limit+.35);
  logic(step);if(countdown)continue;
  let next=d,best=Infinity;
  for(let k=-2;k<=4;k++){
   const l=clamp(d+k*.5,0,road.len),a=sample(l,road),err=hypot(p.x-a.x,p.s-a.s);
   if(err<best){next=l;best=err}
  }
  maxErr=max(maxErr,best);jump=max(jump,abs(lift-p.lift));lift=p.lift;
  if(d===next)stuck++;else stuck=0;d=next;
  if(stuck>4/step||maxErr>20)break
 }
 return {id,d,len:road.len,maxErr,jump,checkpoint,gates:gates.length,finished,time,penalty,
  weather:cityWeather,record:+savedItem(cityEvents[id].key,0),rivals:rivals.length}
}
const {pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,process.env.COASTRUSH_NODE_MODULES,process.env.USERPROFILE&&path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules')].filter(Boolean)}));
(async()=>{const browser=await chromium.launch({headless:true,channel:'chrome',args:['--enable-gpu']});
try{
const page=await browser.newPage({viewport:{width:1440,height:900}});
page.setDefaultNavigationTimeout(90000);
const errors=[];
page.on('pageerror',e=>{console.log(e);errors.push(e.message)});
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-300))});
async function go(map){
 await page.goto(pathToFileURL(process.env.COASTRUSH_BUNDLE||path.resolve(__dirname,'../desktop/index.html')).href+'?map='+map);
 await page.waitForFunction(()=>typeof atlas!=='undefined'&&!document.getElementById('loading'),null,{timeout:45000});
 await page.evaluate(()=>{paused=true});
}
await go('hongkong');
console.log(await page.evaluate(()=>[mapId,cityEvents.map(e=>[e.name,e.route.len.toFixed(1),e.gates.length]),avenues.map(a=>[a.title,Math.round(a.len)]),avenues.reduce((n,a)=>n+a.len,0)]));
assert.ok(await page.evaluate(()=>mapId==='hongkong'&&avenues.length===9&&cityEvents.length===6&&hkStarts.length===10&&traffic.every(a=>a.lane<0)));
assert.ok(await page.evaluate(()=>{
 setCityWeather(3,false);
 for(const x of [-2050,1840]){
  const q=stationOn(main,x,0);p={...driver(),...q};draw(0);
  if(!cityShelter(p)||stormWet.value!==0||deckY(p)>-15)return false
 }
 p=driver(0,-2);draw(0);return stormWet.value===1
}));
for(let n=0;n<10;n++){
 await page.keyboard.press('b');await page.locator('#citySpots button').nth(n).click();
 assert.ok(await page.evaluate(n=>{paused=true;const [,id,d,rev]=hkStarts[n],point=sample(d,avenues[id],rev?2:-2);
  return !racing()&&cityMatch(p.x,p.s).edge<0&&hypot(point.x-p.x,point.s-p.s)<1},n),'start '+n)
}
for(let i=0;i<6;i++){
 const r=await page.evaluate(pilot,i);
 assert.ok(r.finished&&r.penalty===0&&r.record>0&&r.maxErr<8&&r.checkpoint===r.gates-1&&r.rivals===4&&r.weather===(i===4?3:2),JSON.stringify(r));console.log(r.id,r.finished,r.checkpoint,r.gates,Math.round(r.d),Math.round(r.len),r.maxErr.toFixed(1),r.penalty)
}
assert.deepEqual(errors,[]);console.log('Hong Kong races, shelters, starts and traffic OK')
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1})
