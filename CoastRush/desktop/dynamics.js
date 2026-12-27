'use strict';
// Fixed-step player dynamics. Longitudinal and lateral forces are per unit mass.
// These are game calibrations, not measured specifications of real vehicles.
const runningGear={
 '458':       ['RWD',0,   .43,.46,2.66,1.08],
 rs:          ['FWD',1,   .62,.54,2.51,.98],
 v8:          ['RWD',0,   .53,.55,2.86,.91],
 trx:         ['AWD',.48, .55,.76,2.78,.69],
 a3:          ['AWD',.54, .57,.51,2.63,.84],
 'su7-ultra': ['AWD',.38, .49,.44,3.00,1.12]
};
for(const spec of fleet){
 const [layout,frontDrive,frontWeight,cg,wheelbase,spring]=runningGear[spec.id];
 Object.assign(spec,{layout,frontDrive,frontWeight,cg,wheelbase,spring})
}
const driveModes=[
 {name:'休闲',corner:22.5,powerGrip:1.15,slip:.62,assist:.54,response:1.12,cut:.055},
 {name:'运动',corner:18.6,powerGrip:1,slip:1,assist:.16,response:1,cut:.096},
 {name:'拟真',corner:12.3,powerGrip:.84,slip:1.34,assist:0,response:.82,cut:.155}
];
const driveDefaults={mode:1,abs:true,tcs:true,manual:false,sensitivity:100};
const drivePrefs={...driveDefaults};
try{
 const opts=JSON.parse(savedItem('cr-v04-handling','{}'));
 if(Number.isFinite(opts.sensitivity))drivePrefs.sensitivity=Math.min(135,Math.max(75,opts.sensitivity));
 if([0,1,2].includes(opts.mode))drivePrefs.mode=opts.mode;
 for(const key of ['abs','tcs','manual'])if(typeof opts[key]==='boolean')drivePrefs[key]=opts[key]
}catch{}
const roadNames={asphalt:'柏油',wet:'湿路',water:'积水',grass:'草地',gravel:'砂石',snow:'积雪'};
function surfaceAt(car,off,gravel,bench){
 if(bench)return bench;
 if(off)return 'grass';
 if(muchen&&snowy(car.x,car.s))return 'snow';
 if(gravel)return 'gravel';
 if(cityMode){
  if(hongkong&&hkTunnel(car)||chongqing&&!car.street&&cqTunnel(car)||beijing&&typeof cityShelter==='function'&&cityShelter(car))return 'asphalt';
  return cityGrip<.85?'water':cityGrip<1?'wet':'asphalt'
 }
 if(rally&&tubeAt(car.x,car.s))return 'asphalt';
 return typeof wetUniforms!=='undefined'&&wetUniforms.rainGloss.value?'wet':'asphalt'
}
function roadAdhesion(surface,spec,speed,mode){
 let grip=1;
 switch(surface){
 case 'wet':grip=.90-.04*clamp((speed-32)/53,0,1);break;
 case 'water':grip=.76-.105*clamp((speed-23)/48,0,1);break;
 case 'snow':grip=.53+.08*min(spec.dirt,3);break;
 case 'grass':grip=.48+.10*min(spec.dirt,3);break;
 case 'gravel':grip=.68+.065*min(spec.dirt,3);break
 }
 return mix(grip,1,mode.assist)
}
function gearEnd(spec,g){
 // Progressively closer ratios, with a longer first gear and a separate top gear.
 return spec.limit/3.6*(.085+.915*g/spec.gears)
}
function shiftTo(car,spec,gear,mode){
 if(spec.electric||car.shiftTime>0||gear<1||gear>spec.gears||gear===car.gear)return false;
 if(car.v>gearEnd(spec,gear)*1.04)return false;
 car.gear=gear;car.shiftTime=mode.cut;
 return true
}
function setRoadGear(car,spec){
 if(spec.electric)return;
 let g=1;while(g<spec.gears&&car.v>gearEnd(spec,g)*.97)g++;
 car.gear=g;car.shiftTime=0
}
function gearbox(car,spec,dt,request,manual,mode){
 const v=max(0,car.v);
 if(spec.electric){car.gear=1;car.shiftTime=0;car.revs=v/(spec.limit/3.6);return request}
 if(!car.gear)setRoadGear(car,spec);
 car.shiftTime=max(0,(car.shiftTime||0)-dt);
 if(!manual){
  if(v>gearEnd(spec,car.gear)*.965)shiftTo(car,spec,car.gear+1,mode);
  else if(car.gear>1&&v<gearEnd(spec,car.gear-1)*.78)shiftTo(car,spec,car.gear-1,mode)
 }
 const ratio=v/gearEnd(spec,car.gear);
 car.revs=clamp(.125+.875*ratio,.125,1);
 if(car.v<0||request<=0)return request;
 // Rev limiter, ignition cut while shifting and reduced pull when lugging.
 const limiter=car.gear<spec.gears?clamp((1.02-ratio)*33,0,1):1;
 const low=car.gear===1?1:clamp(.18+ratio*1.32,.18,1);
 return request*low*limiter*(car.shiftTime>0?.14:1)
}
function driveGear(car,spec){
 if(car.v<-.5)return 'R';
 if(spec.electric)return car.v<.55?'N':'D';
 return drivePrefs.manual?'M'+(car.gear||1):car.v<.55?'N':car.gear||1
}
function wheelHeight(x,s,surface,bridge){
 if(bridge)return .023*max(0,1-abs(s-42*Math.round(s/42))/.62);
 const rough=surface==='grass'?.047:surface==='gravel'?.029:surface==='snow'?.019:.003;
 return rough*(.54*sin(.93*x+.39*s)+.31*sin(1.77*s-.83*x)+.23*sin(2.17*x+2.3*s))
}
function bodyStep(car,spec,dt,ax,ay,road){
 const b=car.chassis,bridge=chongqing&&!car.street&&abs(car.x)<25&&abs(car.s)>300&&abs(car.s)<800;
 const u=sin(car.h),v=cos(car.h),travel=b.travel;
 for(let i=0;i<4;i++){
  const along=(i<2?1:-1)*spec.wheelbase*.5,across=(i%2?1:-1)*spec.width*.41;
  const y=wheelHeight(car.x+along*u+across*v,car.s+along*v-across*u,road,bridge);
  travel[i]=mix(travel[i],y,1-exp(-dt*68))
 }
 const [fl,fr,rl,rr]=travel,rate=spec.spring;
 const pitch=clamp((fl+fr-rl-rr)/2/spec.wheelbase+ax*.00235/rate,-.067,.057);
 const roll=clamp((fr+rr-fl-rl)/(spec.width*1.64)+ay*.0039/rate,-.09,.09);
 b.pitchRate+=((pitch-b.pitch)*148*rate-b.pitchRate*17*sqrt(rate))*dt;
 b.rollRate+=((roll-b.roll)*118*rate-b.rollRate*15*sqrt(rate))*dt;
 b.heaveRate+=(((fl+fr+rl+rr)/4-b.heave)*345*rate-b.heaveRate*19*sqrt(rate))*dt;
 b.pitch+=b.pitchRate*dt;b.roll+=b.rollRate*dt;b.heave+=b.heaveRate*dt
}
function tireStep(car,spec,dt,road,grip,request,steering,mode,loss){
 const b=car.chassis??={yaw:0,roll:0,pitch:0,heave:0,pitchRate:0,rollRate:0,heaveRate:0,travel:[0,0,0,0],ax:0,ay:0};
 const speed=abs(car.v),braking=request*car.v<0;
 // Weight transfers toward the loaded axle under acceleration or braking.
 const transfer=clamp(b.ax*spec.cg/(9.81*spec.wheelbase),-.21,.21);
 const front=clamp(spec.frontWeight-transfer,.26,.79);
 const brakeBias=clamp(spec.frontWeight+.16,.56,.72);
 const split=braking?brakeBias:spec.frontDrive;
 // Let sustained steering access more cornering force than a short lane-change tap.
 const assist=mode===driveModes[2] ? .45 : 1;
 const lock=clamp((abs(car.steer)-.4)/.55,0,1);
 const corner=(mode.corner+3*clamp((52-speed)/32,0,1))*sqrt(spec.grip)*grip*
  (1+assist*lock*.195*clamp((66-speed)/22,0,1));
 const demand=min(1,abs(steering*car.v)/corner);
 const peak=(braking?15.7:21)*sqrt(spec.grip)*grip*mode.powerGrip;
 const budget=peak*sqrt(1-(braking?.34:.52)*demand**2);
 const fCap=budget*front,rCap=budget*(1-front);
 const want=abs(request),fw=want*split,rw=want-fw;
 const fUse=min(fw,fCap),rUse=min(rw,rCap);
 const excess=clamp((want-fUse-rUse)/max(want,1),0,1);
 const regulated=braking?drivePrefs.abs:drivePrefs.tcs;
 const slide=excess*(regulated?.12:1);
 b.abs=braking&&regulated&&excess>.012&&speed>2;
 b.tcs=!braking&&regulated&&excess>.012&&speed>1;
 b.lock=braking?slide:0;b.spin=braking?0:slide;
 const pull=Math.sign(request)*(fUse+rUse)*(1-(braking?.63:.49)*slide);
 // A saturated front axle pushes wide. Loss of rear traction adds yaw.
 const fRatio=fUse/fCap,rRatio=rUse/rCap;
 const frontGrip=sqrt(1-(braking?.37:.29)*fRatio**2);
 const rearGrip=sqrt(1-.32*rRatio**2);
 const balance=(fRatio-rRatio)*.12+slide*(split-.5)*1.4;
 const yawMax=corner*min(frontGrip,rearGrip)*(1-.82*b.lock)/max(1,speed);
 const yawTarget=clamp(steering,-yawMax,yawMax)*(1-clamp(balance,-.35,.48))*(1+(.61+.135*assist)*car.drift*sqrt(spec.slip));
 const response=(32+spec.steering*7)*sqrt(grip)*mode.response/(1+.45*spec.ride);
 b.yaw=mix(b.yaw,yawTarget,1-exp(-dt*response));
 b.slip=clamp(abs(steering*car.v)/corner+.22*max(fRatio,rRatio)-.75+slide+car.drift,0,1);
 b.load=pull/max(1,braking?spec.stop:spec.power);
 b.grip=grip;b.road=road;b.front=front;
 b.ax=mix(b.ax,pull-loss,1-exp(-dt*13));
 b.ay=clamp(b.yaw*car.v,-corner,corner);
 const outside=clamp(b.ay*spec.cg/(9.81*spec.width*.82),-.38,.38);
 b.left=.5+outside;
 bodyStep(car,spec,dt,b.ax,b.ay,road);
 return pull
}
