'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const vm=require('node:vm'),path=require('node:path'),fs=require('node:fs');
const THREE=require('../vendor/three.min.js');
const sources=['routes','specs','muchen','passes','mountain','chongqing','hongkong','maps','dynamics','drive','urban'].map(name=>
 new vm.Script(fs.readFileSync(path.join(__dirname,'../desktop',name+'.js'),'utf8'),{filename:name+'.js'}));
function load(search,hash=''){
 const ctx=vm.createContext({location:{search,hash},THREE,URLSearchParams,assert});
 for(const script of sources)script.runInContext(ctx);
 return code=>vm.runInContext(code,ctx)
}
const cases=[
 ['hongkong',20,'cr-hk-harbour-v1-wide'],['tianmen',17,'cr-tianmen-flight-v2'],['chongqing',19,'cr-cq-ring-v1-wide'],['beijing',24,'beijing-third-ring-v1-wide'],['tokyo',24,'tokyo-night-bay-v1-wide'],['pku',9,'yanyuan-best-wide'],['coast',11,'coastrush-best-wide'],
 ['rally',[29,27],'cr-ridge-long-best-wide'],['muchen',[27,28],'muchen100-timed-wide']
];
for(const [id,counts,key] of cases)test(id+' route, timing and gate edges',()=>{
 const run=load('?map='+id);
 assert.equal(run('mapId'),id);assert.equal(run('recordKey'),key);
 assert.deepEqual(JSON.parse(run('JSON.stringify(rally?stageGates.map(a=>a.length):gates.length)')),counts);
 run(`{
  const courses=rally?stageGates:[gates];
  courses.forEach((list,i)=>{
   if(rally)setBranch(i);
   assert.equal(gates,list);
   assert.equal(sample(L+4).l,rally||mountain?L:4);
   for(const g of gates)for(const car of fleet)for(const sign of [-1,1]){
    const x=g.x+sign*(g.w-car.width/2)*cos(g.h),s=g.s-sign*(g.w-car.width/2)*sin(g.h);
    const a={x:x-sin(g.h),s:s-cos(g.h)},b={x:x+sin(g.h),s:s+cos(g.h)};
    assert.ok(crosses(a,b,g));assert.ok(!crosses(b,a,g))
   }
  })
 }`)
});
test('Beijing closes at Guomao with passable ramps above and below ground',()=>{
 load('?map=beijing')(`{
  assert.ok(abs(L-15000)<10);
  const end=main.at(-1);
  assert.ok(hypot(end.x-main[0].x,end.s-main[0].s)<.01);
  assert.ok(abs(delta(end.h-main[0].h))<.01);
  const height=d=>{const a=sample(d);return ground(a.x,a.s)};
  assert.ok(height(8000)<-7&&height(11900)>13);
  for(let d=0;d<L;d+=2)assert.ok(abs(height(d+2)-height(d))<.12)
 }`)
});
test('Tokyo bay network, bridge lift and event routes stay connected',()=>{
 const run=load('?map=tokyo');
 assert.equal(run('cityEvents.length'),6);
 assert.ok(run('hypot(main[0].x-main.at(-1).x,main[0].s-main.at(-1).s)<.01'));
 assert.equal(run('avenues.length'),8);
 assert.equal(run('cityLinks.length'),8);
 assert.equal(run('junctions.length'),14);
 assert.deepEqual(Array.from(run('avenues.map(a=>a.halfWidth)')),[7,6.5,6.5,3.6,3.6,7,7,3.6]);
 assert.ok(run('cityEvents.slice(1).every(e=>e.route.len>700&&e.gates.length>=3)'));
 assert.ok(run('cityEvents.every(e=>e.route.slice(0,-1).every((q,i)=>hypot(q.x-e.route[i+1].x,q.s-e.route[i+1].s)<5))'));
 assert.ok(run('avenues[5].some(q=>q.lift>18)'));
 assert.ok(run('avenues[5][0].lift<.1&&avenues[5].at(-1).lift<.1'));
 assert.ok(run('junctions.some(j=>j.a===5&&j.b===6)'));
 run(`{
  const widest=fleet.reduce((a,b)=>a.width>b.width?a:b);
  for(const j of junctions)for(const id of j.roads){
   const q=stationOn(avenues[id],j.x,j.s);
   assert.ok(q.d<.1 && q.w>8.7 && abs(q.lift)<.1,'disconnected junction '+id)
  }
  function checkLane(road,lane){
   for(let d=0;d<road.len;d+=3){
    const q=sample(d,road,lane);
    const hit=cityMatch(q.x,q.s,q.lift,-1,widest,q.h);
    assert.ok(hit && hit.edge<=0,'blocked lane '+lane+' on street '+q.street+' at '+d)
   }
  }
  for(const {route} of cityEvents)for(const lane of [-1.55,0,1.55])checkLane(route,lane);
  for(const a of cityLinks)checkLane(a,-1.55);
  for(const a of [main,reverseRing])checkLane(a,-4.875)
 }`);
});
test('default, hash, alias and query precedence',()=>{
 assert.equal(load('?map=bogus')('mapId'),'pku');
 assert.equal(load('','#map=muchen-north')('mapId'),'muchen');
 assert.equal(load('?map=coast','#map=rally')('mapId'),'coast')
});

test('Chongqing grip, body motion and bridge contact follow the fixed physics step',()=>{
 load('?map=chongqing')(`{
  const input={gas:0,brake:0,left:0,right:0,slide:0,boost:0};
  const spec=fleet.find(car=>car.electric);
  function runAt(distance,grip,controls,count=24){
   cityGrip=grip;
   const car=driver(distance,1.8);
   car.v=31;
   for(let i=0;i<count;i++)drive(car,{...input,...controls},step,spec);
   return car
  }
  const dry=runAt(100,1,{brake:1}),wet=runAt(100,.76,{brake:1});
  assert.ok(wet.v>dry.v && dry.chassis.pitch<0);
  assert.ok(runAt(100,.76,{gas:1}).chassis.pitch>0);
  assert.equal(runAt(900,.76,{brake:1}).v,runAt(900,1,{brake:1}).v);
  const corner=runAt(100,1,{right:1});
  assert.ok(corner.chassis.roll>0 && corner.chassis.slip>0);
  assert.ok(runAt(100,.76,{right:1}).chassis.yaw<corner.chassis.yaw);
  assert.ok(runAt(100,1,{right:1,brake:1}).chassis.yaw<corner.chassis.yaw);
  // Holding the accelerator must still allow a lane change in heavy rain.
  const start=driver(100,1.8);
  const passing=runAt(100,.76,{right:1,gas:1},72);
  assert.ok(passing.x-start.x>1.4 && passing.x-start.x<3);
  // At s = -756 the front axle reaches a joint before the rear axle.
  const crossing=runAt(200,1,{},11);
  assert.ok(Math.max(...crossing.chassis.travel)>.001);
  assert.notEqual(crossing.chassis.travel[0],crossing.chassis.travel[2]);
  assert.equal(driver().chassis,undefined)
 }`)
});

test('Nanshan: six cars clear three wet bends with digital steering and a handbrake pull',()=>{
 load('?map=chongqing')(`{
  const route=avenues[5];cityGrip=.9;
  for(const apex of [1548,5368,5934])for(const spec of fleet){
   let d=apex-45,sign=0,peak=0;
   const car={...driver(),...sample(d,route),v:110/3.6};
   for(let k=0;k<960&&d<apex+80;k++){
    // Re-evaluate a left/right key press every 50 ms. Use the actual guardrail collision code.
    if(k%6===0){
     const q=sample(d+9+car.v*.31,route);
     const err=delta(atan2(q.x-car.x,q.s-car.s)-car.h)-car.steer*.034;
     sign=abs(err)<.024?0:Math.sign(err)
    }
    const slide=d>apex-23&&d<apex+9;
    drive(car,{gas:1,brake:0,boost:0,left:+(sign<0),right:+(sign>0),slide:+slide},step,spec);
    assert.ok(!car.contact,spec.id+' struck rail at '+d);
    if(slide)peak=max(peak,abs(car.side));
    d=car.station
   }
   assert.ok(d>=apex+80&&peak>2,spec.id+' at '+apex)
  }
 }`)
});
