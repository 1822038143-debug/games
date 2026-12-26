'use strict';
// Game metres, east / north. The bridge pair runs below the old town at x=0.
function cqHeight(x,s){
 return 30+6*sin(.003*x+.001*s)+5*cos(.005*s)-14*exp(-s*s/51000-x*x/130000)
}
function cqPaths(){
 return [[[0,-960],[0,-855],[0,-460],[0,0],[0,540],[0,880],[0,1000],
 [-65,1130],[-355,1210],[-765,1250],[-1090,1370],[-1460,1500],[-1890,1560],[-2060,1490],
 [-2070,1320],[-2070,950],[-2070,440],[-2070,0],[-2070,-500],[-2070,-1050],[-2070,-1580],
 [-1990,-1770],[-1740,-1780],[-1390,-1620],[-1080,-1450],[-640,-1360],[-230,-1230],[-55,-1180],[0,-1100]]]
}
function cqBanks(x){
 if(x<=1000)return [-825+.34*x,-285+.34*x,305-.25*x,765-.25*x];
 const t=.55*(x-1000);return [-485+t,55+t,55+t,515+t]
}
function cqWaterMap(c,x,y,lo=-2800,hi=2800){
 c.fillStyle='#175273';
 for(const i of [0,2]){
  c.beginPath();
  for(const u of [lo,clamp(1000,lo,hi),hi])c.lineTo(x(u),y(cqBanks(u)[i]));
  for(const u of [hi,clamp(1000,lo,hi),lo])c.lineTo(x(u),y(cqBanks(u)[i+1]));
  c.closePath();c.fill()
 }
}
const cqTunnel=q=>abs(q.x)<20&&abs(q.s)<205;
const cqLabels=[['江北嘴',330,1330],['嘉陵江',-1390,795],['洪崖洞',-285,311],['千厮门大桥',95,533],
 ['东水门大桥',40,-505],['解放碑',-700,-104],['朝天门',785,45],['朝天门大桥',1630,363],['南滨路',-505,-1110],
 ['南山观景台',420,-1860],['长江',-1330,-970],['渝中隧道',-176,34],['北滨路',-1550,1605],['南岸',1085,-1250]];
const cqStarts=[];
function cqRegion(q){
 if(q.street===1&&q.s>90&&abs(q.x)<410)return '洪崖洞 · 嘉滨路';
 if(q.street===4&&q.x>1400)return '朝天门大桥';
 if(q.street===5)return '南山盘山路　海拔 '+Math.round(deckY(q)+14)+' m';
 if(q.street)return avenues[q.street].title;
 if(cqTunnel(q))return '渝中隧道';
 if(q.x> -100&&abs(q.s)<1020)return q.s>0?'千厮门嘉陵江大桥':'东水门长江大桥';
 if(q.x< -1960&&abs(q.s)<1460)return q.s>800?'嘉陵江大桥':q.s< -910?'长江大桥':'两路口';
 return q.s>0?'江北 · 北滨路':'南岸 · 南滨路'
}
function buildChongqingNetwork(){
 indexAvenue(main,'两江环线');
 function link(a,b,x,s,signal=false){
  const q=stationOn(avenues[a],x,s),j={a,b,x:q.x,s:q.s,signal,lift:q.lift};
  junctions.push(j);return j
 }
 const xy=q=>[q.x,q.s];
 // The three peninsula roads only meet the ring at the west end.
 function terrace(road){
  for(const q of road){
   const t=clamp((q.x+930)/760,0,1);
   q.lift=24*t*t*(3-2*t);q.rise=144*t*(1-t)/760*sin(q.h)
  }
 }
 const A=link(0,1,-2070,440),B=link(0,1,-2070,-500),C=link(0,2,-2070,0);
 terrace(streetLine('渝中滨江路',[xy(A),[-1640,456],[-1070,358],[-600,280],[-260,159],[0,142],[340,112],[530,103],[600,50],[532,-21],[340,-58],[0,-150],[-445,-233],[-820,-358],[-1070,-420],[-1450,-487],[-1810,-525],xy(B)],11));
 const T=link(1,2,600,50);
 terrace(streetLine('解放碑大道',[xy(C),[-1600,-80],[-1320,0],[-1070,0],[-810,11],[-530,62],[-290,6],[0,-9],[310,30],xy(T)],10.8));
 const U=link(1,3,-1070,358),D=link(1,3,-1070,-420),M=link(2,3,-1070,0,true);
 streetLine('民生路',[xy(U),xy(M),xy(D)],10.8);
 const N=link(0,4,0,1000),S=link(0,4,0,-1100);
 streetLine('朝天门东环',[xy(N),[300,990],[710,850],[1010,854],[1320,1040],[1490,1010],[1510,824],[1510,360],[1510,-185],[1450,-475],[1040,-810],[724,-770],[390,-960],xy(S)],11.5);
 const H=link(0,5,-1080,-1450),K=link(4,5,1040,-810);
 streetLine('南山盘山路',[xy(H),[-1050,-1685],[-1220,-1890],[-1160,-2070],[-945,-2040],[-700,-1710],[-510,-1710],[-600,-2030],[-501,-2180],[-155,-2130],[85,-1825],[23,-1550],[146,-1440],[350,-1630],[336,-2030],[500,-2210],[790,-2100],[1180,-1650],[1100,-1470],[813,-1590],[679,-1400],[993,-1154],xy(K)],10.5,(d,l)=>128*sin(Math.PI*d/l)**2);
 const J=link(0,6,-1090,1370),E=link(4,6,710,850);
 streetLine('江北观景大道',[xy(J),[-901,1710],[-465,1950],[-144,1820],[265,1910],[664,1660],[990,1630],[1060,1460],[760,1210],xy(E)],11,(d,l)=>40*sin(Math.PI*d/l)**2);
 const east=[[0,S,N],[4,N,S]],hill=[[5,H,K],[4,K,S],[0,S,H,-1]];
 const wharf=[[1,A,T],[1,T,B],[0,B,A,-1]],core=[[2,C,M],[3,M,D],[1,D,B],[0,B,C,-1]];
 const north=[[6,J,E],[4,E,N],[0,N,J]],market=[[1,U,T],[2,T,M],[3,M,U]];
 const storm=[[4,100,S],[0,S,N],[0,N,A],[1,A,U],[3,U,M],[2,M,T]];
 const tour=[[0,0,N],[4,N,E],[6,E,J],[0,J,A],[1,A,U],[3,U,M],[2,M,T],[1,T,B],[0,B,H],[5,H,K],[4,K,S],[0,S,1570]];
 setupCityEvents([['穿江冲刺',[[0,0,N],[4,N,E]]],['半岛夜游',[[1,65,T],[2,T,M],[3,M,D],[1,D,B]]],
  ['南山攻弯',[[5,55,avenues[5].len-60]]],['暴雨穿城',storm],['山城耐力赛',tour]],[east,hill,wharf,core,north,market]);
 function start(name,id,x,s,reverse=0){cqStarts.push([name,id,stationOn(avenues[id],x,s).l,reverse])}
 start('东水门',0,0,-960);start('千厮门',0,0,240);start('洪崖洞',1,-413,197);
 start('解放碑',2,-935,8);start('朝天门',4,1510,964);start('江北嘴',0,0,790,1);
 start('南山脚下',5,-1064,-1540);cqStarts.push(['南山之巅',5,avenues[5].len*.5])
}

// Fixed-step handling for the Chongqing pilot. Forces are per unit mass, in m/s².
// Keep state on the driver so a restart or recovery also resets suspension travel.
function cqHandling(car, spec, dt, grip, request, steering) {
 const speed = abs(car.v);
 const chassis = car.chassis ??= {
  yaw:0, pitch:0, roll:0, pitchRate:0, rollRate:0, heave:0, heaveRate:0,
  load:0, slip:0, travel:[0,0,0,0]
 };
 const wet = 1 - grip;
 const adhesion = 1 - wet * (1 + .22 * clamp((speed - 23) / 34, 0, 1));
 // Keyboard steering needs enough authority to change lanes while accelerating.
 // Fade the extra assistance at motorway speeds to keep short taps controllable.
 const assist = clamp((55-speed)/35,0,1);
 const cornerLimit = (18 + 4 * assist) * Math.sqrt(spec.grip) * Math.sqrt(adhesion);
 const braking = request * car.v < 0;
 const driveLimit = (braking ? spec.stop : spec.power + (car.firing ? spec.nitro : 0)) * adhesion;
 // Share traction between acceleration and cornering. Retain steering authority
 // under full braking to approximate ABS with digital pedal inputs.
 const demand = abs(steering * car.v) / cornerLimit;
 const pedal = min(1, abs(request) / driveLimit);
 const lateral = cornerLimit * Math.sqrt(1 - (braking ? .32 : .18) * pedal * pedal);
 const available = driveLimit * Math.sqrt(1 - (braking ? .42 : .72) * min(1, demand) ** 2);
 const acceleration = clamp(request, -available, available);
 const yawLimit = lateral / max(1, speed);
 const target = clamp(steering, -yawLimit, yawLimit) * (1 + .55 * car.drift * spec.slip);
 const response = (25 + spec.steering * 6) * adhesion / (1 + .65 * spec.ride);
 chassis.yaw = mix(chassis.yaw, target, 1 - exp(-dt * response));
 chassis.slip = clamp(demand + .24 * pedal - .78, 0, 1);
 chassis.load = acceleration / driveLimit;

 // Damped body motion. Positive local X rotation lifts the nose.
 const lateralForce = chassis.yaw * car.v;
 const compliance = (1 + spec.ride) * (spec.electric ? .83 : 1);
 const pitch = clamp(acceleration * .0024 * compliance, -.065, .055);
 const roll = clamp(lateralForce * .004 * compliance, -.083, .083);
 chassis.pitchRate += ((pitch - chassis.pitch) * 148 - chassis.pitchRate * 17) * dt;
 chassis.rollRate += ((roll - chassis.roll) * 118 - chassis.rollRate * 15) * dt;
 chassis.pitch += chassis.pitchRate * dt;
 chassis.roll += chassis.rollRate * dt;

 // Bridge expansion joints. Sample the road under each wheel, including
 // across the deck when the car approaches a joint at an angle.
 const bridge = !car.street && abs(car.x) < 25 && abs(car.s) > 300 && abs(car.s) < 800;
 let height = 0;
 for (let i = 0; i < 4; i++) {
  const ahead = (i < 2 ? 1 : -1) * spec.length * .30;
  const right = (i % 2 ? 1 : -1) * spec.width * .4;
  const station = car.s + ahead * cos(car.h) - right * sin(car.h);
  const joint = station - 42 * Math.round(station / 42);
  const rise = bridge ? .023 * max(0, 1 - abs(joint) / .62) : 0;
  chassis.travel[i] = mix(chassis.travel[i], rise, 1 - exp(-dt * 68));
  height += chassis.travel[i] / 4;
 }
 chassis.heaveRate += ((height - chassis.heave) * 345 - chassis.heaveRate * 19) * dt;
 chassis.heave += chassis.heaveRate * dt;
 return acceleration
}
