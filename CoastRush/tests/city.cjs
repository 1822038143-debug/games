'use strict';
// Drive the five added Beijing events using only the game's steering, pedals and fixed time step.
const fs=require('node:fs');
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
const out=process.env.COASTRUSH_OUTPUT||path.join(require('node:os').tmpdir(),'coastrush-tests');
fs.mkdirSync(out,{recursive:true});
async function shot(name){await page.screenshot({path:path.join(out,'city-'+name+'.jpg'),quality:92})}

await go('beijing');
const press=key=>page.keyboard.press(key);
assert.ok(await page.evaluate(()=>{
 const a=traffic[0],q=a.q;
 a.q=sample(-6,main,1.8);draw(0);const hidden=!a.root.visible;
 a.q=q;draw(0);return hidden&&a.root.visible
}),'chase camera keeps the player visible');
await press('b');await press('g');await press('Tab');
assert.ok(await page.evaluate(()=>garage.hidden&&atlas.hidden&&!$('cityPanel').hidden));
for(let i=0;i<6;i++){
 await page.locator('[data-race="'+i+'"]').click();
 assert.ok(await page.evaluate(i=>$('goCity').textContent.includes(cityEvents[i].name),i))
}
for(const [level,count] of [[0,42],[2,165],[1,96]]){
 await page.selectOption('#trafficOptions',String(level));
 assert.equal(await page.evaluate(()=>traffic.length),count)
}
for(const [n,grip] of [[0,1],[1,1],[2,.9],[3,.76]]){
 await page.selectOption('#skyOptions',String(n));
 assert.deepEqual(await page.evaluate(()=>[cityWeather,cityGrip,nightMode,!!stormFx?.rain.visible]),[n,grip,n!==0,n===3])
}
await page.locator('[data-race="3"]').click();await shot('map');
await page.click('#goCity');
assert.ok(await page.evaluate(()=>racing()&&cityEvent===3&&cityWeather===3));
await shot('storm');
await page.evaluate(()=>{paused=true;camMode=3;time=6;draw(0)});
assert.ok(await page.isVisible('#windshield'));await shot('inside');
await page.evaluate(()=>{camMode=0;begin(false);draw(0)});
assert.ok(!await page.isVisible('#windshield'));
for(let i=0;i<8;i++){
 await press('b');await page.locator('#citySpots button').nth(i).click();
 assert.ok(await page.evaluate(i=>{
  const [,road,d]=cityStarts[i],a=sample(d,avenues[road]);
  return !racing()&&!paused&&hypot(p.x-a.x,p.s-a.s)<4&&abs(p.lift-a.lift)<.05
 },i))
}
await press('m');await page.waitForFunction(()=>enabled&&!!stormNoise);await press('m');
assert.ok(await page.evaluate(()=>!enabled));
const levels=await page.evaluate(()=>{
 paused=true;
 const values=[];
 for(const id of [1,2,3]){
  const s=avenues[id][0].s,pts=[];
  for(const road of [avenues[id],cityDeck]){
   p={...driver(),...stationOn(road,1520,s)};
   recover();draw(0);
   pts.push([p.street,deckY(p),stormFx.rain.visible,abs(p.x-1520)+abs(p.s-s)])
  }
  values.push(pts)
 }
 return values
});
for(const [i,[under,over]] of levels.entries()){
 assert.equal(under[0],i+1);assert.equal(over[0],7);
 assert.ok(!under[2]&&over[2]&&over[1]-under[1]>15&&under[3]+over[3]<.01)
}
console.log('Weather, starts, density, bridge decks and recovery passed');
assert.ok(await page.evaluate(()=>{
 if(!cityLinks.every(a=>hypot(a[0].x-a.at(-1).x,a[0].s-a.at(-1).s)<.01&&abs(delta(a[0].h-a.at(-1).h))<.02))return false;
 const a=traffic[0];
 traffic.length=1;a.road=cityLinks[2];a.lane=2.65;
 // Use the interior east-west straight approaching the centre junction.
 const target=junction(1,6);
 a.l=stationOn(a.road,target.x,target.s).l-60;a.v=a.cruise=14;a.q=sample(a.l,a.road,a.lane);
 let red=0;while(signalGreen(target,false)&&red<35)time=++red;
 for(let i=0;i<9/step;i++)moveTraffic(step);
 if(a.v>.6||abs(target.x-a.q.x-22)>1)return false;
 for(let i=0;i<35&&!signalGreen(target,false);i++)time++;
 for(let i=0;i<6/step;i++)moveTraffic(step);
 return a.q.x>target.x&&a.v>6
}),'traffic stops and restarts at signals');
await page.evaluate(()=>{begin(false);setCityWeather(2,false);paused=true});
for(const [id,d,label,h=0] of [[0,0,'guomao'],[1,1770,'square'],[6,4070,'park'],[7,1100,'express'],[8,325,'ramp'],[1,3660,'cross'],[1,4210,'fork',Math.PI],[2,3180,'west-ramp'],[3,2380,'temple']]){
 await page.evaluate(([i,d,h])=>{p={...driver(),...sample(d,avenues[i],3)};p.h+=h;view(0,true);draw(0)},[id,d,h]);
 await shot(label)
}
await page.evaluate(()=>{cityEvent=4;begin(true)});
await press('h');await press('n');
assert.equal(await page.evaluate(()=>cityWeather),3);
await press('b');await page.selectOption('#skyOptions','1');await page.locator('[data-race="2"]').click();await page.click('#goCity');
assert.ok(await page.evaluate(()=>racing()&&cityEvent===2&&cityWeather===1));
const carCount=await page.locator("#choices button").count();
assert.equal(carCount,6);
for(let car=1;car<=carCount;car++){
 await page.evaluate(()=>begin(false));await press('g');await press('Digit'+car);await press('Enter');
 assert.equal(await page.evaluate(()=>activeIndex),car-1);
 for(let i=1;i<6;i++){
  const r=await page.evaluate(pilot,i);
  console.log('city',car,i,r.finished,r.checkpoint,r.time.toFixed(2),r.maxErr.toFixed(2),r.jump.toFixed(3));
  assert.ok(r.finished&&r.checkpoint===r.gates-1&&!r.penalty&&r.record>0&&r.rivals===4&&r.maxErr<8&&r.jump<.3&&r.weather===(i===4?3:2),JSON.stringify(r))
 }
}
console.log('errors',errors.length,errors[0]);assert.equal(errors.length,0)
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
