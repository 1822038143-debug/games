'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict'),test=require('node:test');
const ctx=vm.createContext({assert,console,location:{search:'?map=muchen',hash:''},THREE:require('../vendor/three.min.js'),URLSearchParams});
const run=src=>vm.runInContext(src,ctx);
for(const file of ['routes','specs','muchen','passes','maps','dynamics','drive']){
 run(fs.readFileSync(path.join(__dirname,'../desktop',file+'.js'),'utf8'))
}
run(`
const pedals={gas:0,brake:0,left:0,right:0,slide:0,boost:0};
function simulate(spec,surface,seconds,keys={},v=0){
 const q=driver();q.v=v;
 for(let i=0;i<Math.round(seconds/step);i++)drive(q,{...pedals,...keys},step,spec,surface);
 return q
}
function stopTest(surface,absOn){
 drivePrefs.abs=absOn;
 const car=driver();car.v=100/3.6;
 const start=car.x;let active=false;
 for(let i=0;i<1800&&car.v>0;i++){
  drive(car,{...pedals,brake:1},step,fleet[0],surface);active||=car.chassis.abs
 }
 return [car.x-start,active]
}
`);
function check(title,body){test(title,()=>run('{Object.assign(drivePrefs,{mode:1,manual:false,abs:true,tcs:true});'+body+'}'))}
check('100 km/h: stopping on wet asphalt, standing water and snow',`
 const dry=stopTest('asphalt',true),wet=stopTest('wet',true),rain=stopTest('water',true);
 const snow=stopTest('snow',true),locked=stopTest('water',false);
 console.log('458 stopping metres (dry/wet/storm/snow/storm ABS off)',[dry,wet,rain,snow,locked].map(pair=>pair[0].toFixed(1)));
 assert.ok(dry[0]<wet[0]&&wet[0]<rain[0]&&rain[0]<snow[0]);
 assert.ok(rain[1]&&!locked[1]&&locked[0]>rain[0])
`);
check('Cornering while accelerating distinguishes front, rear and all-wheel torque',`
 const spec={...fleet[0],frontWeight:.5};
 const run=frontDrive=>simulate({...spec,frontDrive},'water',.32,{right:1,gas:1},22);
 const front=run(1),rear=run(0),both=run(.5);
 assert.ok(front.chassis.yaw<rear.chassis.yaw&&both.v>front.v&&both.v>rear.v);
 drivePrefs.tcs=false;
 const spin=run(0);assert.ok(rear.chassis.tcs&&!spin.chassis.tcs&&spin.chassis.spin>rear.chassis.spin&&spin.v<rear.v)
`);
check('Manual redline and downshift protection, automatic recovery, single-speed EV',`
 const car=driver(),spec=fleet[0],mode=driveModes[1];
 car.gear=1;car.v=gearEnd(spec,1)*1.05;
 assert.equal(gearbox(car,spec,step,10,true,mode),0);
 assert.ok(shiftTo(car,spec,2,mode));
 assert.ok(gearbox(car,spec,step,10,true,mode)<3);
 car.shiftTime=0;assert.equal(shiftTo(car,spec,1,mode),false);
 const fast=simulate(spec,'asphalt',.05,{gas:1},68);
 assert.ok(fast.gear>=6&&fast.v>=68);
 assert.equal(shiftTo(car,fleet[5],3,mode),false)
`);
check('Driving modes change yaw authority and wet traction',`
 const yaw=driveModes.map((mode,i)=>{drivePrefs.mode=i;return simulate(fleet[0],'water',.45,{right:1},33).chassis.yaw});
 console.log('Wet corner yaw rates (rad/s)',yaw.map(x=>x.toFixed(3)));
 assert.ok(yaw[0]>yaw[1]&&yaw[1]>yaw[2]);
 assert.ok(roadAdhesion('snow',fleet[4],30,driveModes[1])>roadAdhesion('snow',fleet[0],30,driveModes[1]));
 assert.ok(roadAdhesion('water',fleet[0],70,driveModes[1])<roadAdhesion('water',fleet[0],25,driveModes[1]))
`);
check('Axle load transfer, surface travel and stable suspension on each vehicle',`
 for(const spec of fleet){
  const acc=simulate(spec,'asphalt',.4,{gas:1},10).chassis;
  const braking=simulate(spec,'asphalt',.28,{brake:1},26).chassis;
  assert.ok(acc.front<spec.frontWeight&&braking.front>spec.frontWeight);
  assert.ok(acc.pitch>0&&braking.pitch<0);
  const rough=simulate(spec,'gravel',.7,{right:1},19).chassis;
  assert.ok(rough.left>.5&&rough.roll>0&&rough.travel.some(y=>abs(y)>.003));
  for(const surface of ['asphalt','wet','water','grass','gravel','snow']){
   const b=simulate(spec,surface,2,{gas:1,right:1,slide:1},40).chassis;
   assert.ok(abs(b.pitch)<.1&&abs(b.roll)<.12&&abs(b.heave)<.07&&b.front>0&&b.front<1)
  }
 }
`);

check('Keyboard turn-in, reversal, sensitivity adjustment and high-speed stability',`
 const spec=fleet[0],car=simulate(spec,'asphalt',.16,{right:1},120/3.6);
 assert.ok(car.steer>.8&&car.chassis.yaw>0);
 for(let i=0;i<10;i++)drive(car,{...pedals,left:1},step,spec,'asphalt');
 assert.ok(car.steer<0&&car.chassis.yaw<0,'opposite direction should reverse yaw within 83 ms');
 const heading=(v,s)=>{drivePrefs.sensitivity=s;const q=simulate(spec,'asphalt',.25,{right:1},v);return delta(q.h-driver().h)};
 const low=heading(22,.75*100),high=heading(22,135);
 assert.ok(high>low*1.15);
 assert.ok(heading(220/3.6,100)<.066,'a short highway tap must not cause a snap turn')
`);
check('Drift rotates the car but lateral motion settles after release',`
 drivePrefs.sensitivity=100;
 for(const spec of fleet){
  const car=simulate(spec,'wet',.64,{right:1,gas:1,slide:1},32);
  const regular=simulate(spec,'wet',.64,{right:1,gas:1},32);
  assert.ok(abs(car.side)>2&&car.drift>.9&&car.chassis.yaw>regular.chassis.yaw);
  assert.ok(car.v<regular.v&&abs(car.side)<car.v*.52);
  for(let i=0;i<48;i++)drive(car,pedals,step,spec,'wet');
  assert.ok(abs(car.side)<.65&&car.drift<.03&&abs(car.chassis.yaw)<.02,spec.id)
 }
`);
