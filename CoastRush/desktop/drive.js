'use strict';
const TAU=Math.PI*2, {sin,cos,abs,min,max,hypot,atan2,exp,sqrt}=Math;
const clamp=(x,a,b)=>max(a,min(b,x)), mix=(a,b,t)=>a+(b-a)*t, delta=a=>atan2(sin(a),cos(a));
const V=THREE.Vector3;
let seed=3225;
function rnd(){seed=Math.imul(seed,1664525)+1013904223>>>0;return seed/4294967296}
const rand=(a,b)=>mix(a,b,rnd());
const ground=activeMap.height;
function coast(s){return -32+6*sin(s*.025)+4*sin(s*.061)}
const roads=[], cells=new Map();
const key=(x,s)=>Math.floor(x/32)*4096+Math.floor(s/32);
function road(coords,loop=false,width=5){
 let spline=new THREE.CatmullRomCurve3(coords.map(([x,s])=>new V(x,0,s)),loop);
 spline.arcLengthDivisions=4000;
 let n=Math.ceil(spline.getLength()/3), pts=spline.getSpacedPoints(n);
 let l=0,arr=[];
 for(let i=0;i<=n;i++){
  let p=pts[i], b=pts[i?i-1:loop?n-1:0],a=pts[i<n?i+1:loop?1:n];
  if(i)l+=p.distanceTo(pts[i-1]);
  let h=atan2(a.x-b.x,a.z-b.z);
  arr.push({x:p.x,s:p.z,h,l,w:width,id:roads.length});
 }
 for(let i=0;i<n;i++){
  let p=arr[i],q=arr[i+1];p.next=q;
  for(let x=-1;x<=1;x++)for(let s=-1;s<=1;s++){
   let k=key(p.x+32*x,p.s+32*s);
   if(!cells.has(k))cells.set(k,[]);
   cells.get(k).push(p);
  }
 }
 arr.len=l;roads.push(arr);return arr
}
// Dimensions are game metres. Tunnel approaches use collinear control points.
const {halfWidth:asphaltHalf,gravelHalf,merge:mergeX,finish:finishX,tunnels=[]}=activeMap;
const startBarrier=-38,endBarrier=finishX+90;
const tubeAt=(x,s,pad=0)=>tunnels.find(t=>x>=t.from-pad&&x<=t.to+pad&&abs(s-t.s)<15);
function tubeSlope(t,x){if(muchen)return 4+.007*(x-t.from);return 28*sin((t.from+t.to)*.00063)+.006*x+.019*t.s+(x-(t.from+t.to)*.5)*.007}
function gravelAt(x,s){return s>0&&x>490&&x<mergeX-70&&!tubeAt(x,s,55)}
// Eastbound point-to-point stage. Each branch has its own arc-length coordinates.
function ridgeHeight(x,s){
 let m=clamp((x-250)/800,0,1)*clamp((mergeX+410-x)/680,0,1);
 let height=28*sin(x*.00126)+.006*x+.019*s+m*(6*sin(x*.007+s*.002)+2.3*sin(s*.012-x*.008)+
 clamp(s/155,0,1)*(1.21*sin(x*.027)+.46*sin(x*.048)));
 for(const t of tunnels){
 let u=clamp(1-max(t.from-x,x-t.to,0)/390,0,1)*clamp((180-abs(s-t.s))/155,0,1);
 if(u>0)height=mix(height,tubeSlope(t,x),u*u*(3-2*u))
 }
 if(x>4560&&x<8010&&s<0||x>8310&&x<11400&&s>0){
 const south=s<0;
 const fade=clamp(min(x-(south?4560:8310),(south?8010:11400)-x)/380,0,1)*clamp(abs(s)/78,0,1);
 height=mix(height,28*sin(x*.00126)+.006*x+.006*s+1.45*sin(x*.006+s*.007),fade*fade*(3-2*fade))
 }
 return passHeight(x,s,height);
}
function stageRoads(){
 return activeMap.paths().map((path,i)=>{
 const a=road(path,false,asphaltHalf);
 a.fork=activeMap.fork;a.merge=a.find(q=>q.x>=mergeX).l;a.north=!!i;
 for(let j=0;j<a.length;j++){
 let q=a[j],turn=abs(delta(a[min(j+10,a.length-1)].h-a[max(0,j-10)].h));
 q.gravel=!!i&&activeMap.gravel(q);
 // Flare the inside and outside shoulders through sharper turns.
 q.w=(q.gravel?gravelHalf:asphaltHalf)+(q.x>500&&q.x<mergeX-75?clamp((turn-.24)*1.65,0,1.35):0);
 }
 return a
 })
}
const stages=rally?stageRoads():[];
let branch=-1;
if(mountain)mountainRoad();
else if(!rally)activeMap.paths().forEach((points,i)=>road(points,i===0,i?activeMap.sideWidth:activeMap.halfWidth));
let main=roads[0];
let L=main.len;
function sample(d,arr=main,offset=0){
 d=!mountain&&!rally&&arr===main?(d%L+L)%L:clamp(d,0,arr.len);
 let i=min(arr.length-2,Math.floor(d/arr.len*(arr.length-1)));
 while(i>0&&arr[i].l>d)i--;while(i<arr.length-2&&arr[i+1].l<d)i++;
 let p=arr[i],q=arr[i+1],t=(d-p.l)/(q.l-p.l),h=p.h+t*delta(q.h-p.h);
 return {x:mix(p.x,q.x,t)+cos(h)*offset,s:mix(p.s,q.s,t)-sin(h)*offset,h,l:d,w:mix(p.w,q.w,t),...(cityMode&&p.street!=null?roadMeta(p,q,t):{})}
}
function nearest(x,s,onlyMain=false){
 let dist=Infinity,point=null,l=0;
 for(let p of cells.get(key(x,s))||[]){
  if(onlyMain&&p.id!==(rally&&branch===1?1:0))continue;
  let q=p.next,a=q.x-p.x,b=q.s-p.s, t=clamp(((x-p.x)*a+(s-p.s)*b)/(a*a+b*b),0,1);
  let d=(x-p.x-a*t)**2+(s-p.s-b*t)**2;
  if(d<dist){point=p;dist=d;l=mix(p.l,q.l,t)}
 }
 return {p:point,d:sqrt(dist),l}
}
if(rally&&!muchen)preparePasses();
// Choose a locally straight section around each target distance. The common
// start, both choice gates and the finish remain fixed.
function gateSite(arr,d,window){
 let best=d,score=Infinity;
 for(let off=-window;off<=window;off+=5){
 const l=d+off,q=sample(l,arr);
 if(rally&&tubeAt(q.x,q.s,34))continue;
 const bend=abs(delta(sample(l+36,arr).h-q.h))+abs(delta(q.h-sample(l-36,arr).h));
 const cost=bend+abs(off)*.0011;
 if(cost<score){score=cost;best=l}
 }
 return best
}
const splitGate=1;
const stageGates=stages.map(a=>{
 const {split}=activeMap;
 const lengths=[320,split];
 const count=activeMap.gateDivisions||Math.round((a.merge-split)/activeMap.gateInterval);
 for(let j=1;j<count;j++){
 const d=gateSite(a,mix(split,a.merge,j/count),145),q=sample(d,a);
 if(!tubeAt(q.x,q.s,28))lengths.push(d)
 }
 lengths.push(a.merge+114,a.len-382,a.len);
 return lengths.map(l=>sample(l,a))
});
function setBranch(id){
 branch=id;main=stages[max(0,id)];L=main.len;gates=stageGates[max(0,id)]
}
function stageProgress(arr,d){
 if(d<arr.fork)return d;
 if(d<arr.merge)return arr.fork+(d-arr.fork)/(arr.merge-arr.fork)*3000;
 return arr.fork+3000+(d-arr.merge)/(arr.len-arr.merge)*860
}
const circuitGateCount=activeMap.gateCount;
let gates=mountain?mountainGates():rally?stageGates[0]:Array.from({length:circuitGateCount},(_,i)=>{
 const l=i===circuitGateCount-1?L:gateSite(main,(i+1)*L/circuitGateCount,activeMap.gateWindow);
 return {...sample(l),l}
});
function crosses(a,b,g){
 let c=cos(g.h),s=sin(g.h),u=(a.x-g.x)*s+(a.s-g.s)*c,v=(b.x-g.x)*s+(b.s-g.s)*c;
 if(u>=0||v<0)return false;
 let t=u/(u-v);
 return abs((mix(a.x,b.x,t)-g.x)*c-(mix(a.s,b.s,t)-g.s)*s)<g.w+2.4
}
const obstacles=new Map();
function solid(x,s,r){
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
 let k=key(x+32*i,s+32*j);
 if(!obstacles.has(k))obstacles.set(k,[]);
 obstacles.get(k).push({x,s,r});
 }
}
function driver(d=0,offset=0){return {...sample(d,main,offset),v:0,side:0,steer:0,drift:0,boost:1,firing:false,grass:false}}
function drive(p,input,dt,tune=activeSpec,bench=null){
 p.contact=p.bumperTouch=false;
 const mode=driveModes[drivePrefs.mode];
 const pilot=chongqing&&!bench;
 let near=bench?null:nearest(p.x,p.s),off=bench?bench==="grass":!near.p||near.d>near.p.w+.5;
 const top=tune.limit/3.6;
 if(rally&&!bench&&(p.x<0||p.x>finishX))off=abs(p.s)>asphaltHalf+.5;
 if(cityMode&&!bench)off=false;
 p.grass=off;
 const gravel=p.gravel=bench==='gravel'||!!(rally&&!bench&&!off&&near.p?.gravel);
 const road=surfaceAt(p,off,gravel,bench);
 const grip=roadAdhesion(road,tune,abs(p.v),mode);
 const loose=gravel?1/sqrt(tune.dirt):0;
 let speed=abs(p.v),steer=input.right-input.left;
 // Filter keyboard input at the physics rate. Keep very fast lane changes progressive.
 const agile=clamp((62-speed)/23,0,1);
 const sensitivity=drivePrefs.sensitivity/100;
 const reversing=steer*p.steer<0;
 const steerRate=reversing?22:!steer?17:(pilot?8.6:6.6)+agile*(pilot?4:4.6);
 p.steer=mix(p.steer,steer,1-exp(-dt*tune.steering*steerRate*mode.response*sensitivity));
 const handbrake=input.slide&&speed>10;
 p.drift=mix(p.drift,+handbrake,1-exp(-dt*(handbrake?9:10)));
 p.firing=input.boost&&p.boost>0&&p.v>3&&input.gas&&!off&&!input.slide;
 // Keep the throttle recharge separate from regenerative drag and brake lights.
 const recover=tune.electric&&!input.gas&&!input.slide&&p.v>2&&!off;
 const regen=recover?min(1,(p.v-2)/10)*grip*(1-.25*loose):0;
 p.regen=regen;
 let recharge=input.boost?0:.047+.22*p.drift*abs(p.steer);
 if(tune.electric){
  const cruising=input.gas&&!input.brake&&!input.boost&&p.v>0;
  recharge=cruising?.04:regen*(input.brake?.16:.058)
 }
 p.boost=clamp(p.boost+dt*(p.firing?-.25:recharge),0,1);
 let throttle=input.gas-input.brake;
 let acc=throttle*p.v<0?tune.stop:throttle<0?6:tune.power-tune.drag*speed;
 if(tune.electric&&throttle>0&&p.v>=0){
  // Torque-limited launch, followed by a constant-power region (speed in m/s).
  acc=min(tune.power*(1-.25*loose),570/max(1,speed));
 }
 if(gravel&&throttle*p.v<0)acc*=1-.23*loose;
 let resistance=loose*(.8+.00155*speed*speed)+1.4+.00046*speed*speed+(off?(2.8+.006*speed*speed)/tune.dirt:0)+(input.slide?6:0);
 // Gravity opposes a climb and assists the descent. Leave a stopped car parked.
 let gravity=0;
 if((rally||cityMode||mountain)&&!bench&&abs(p.v)>.15){
 let fx=sin(p.h),fs=cos(p.h);
 gravity=9.81*clamp((ground(p.x+fx,p.s+fs)-ground(p.x-fx,p.s-fs))*.5+(p.rise||0)*cos(p.h-(p.axis||0)),-.2,.2)
 }
 if(!input.brake)resistance+=regen*1.45;
 let thrust=throttle*acc+(p.firing?tune.nitro:0);
 thrust=gearbox(p,tune,dt,thrust,drivePrefs.manual&&!bench,mode);
 const gain=pilot?1.9:1.74*(mountain?1.28:rally?1.16:campus?1.25:1);
 // A short handbrake pull should tighten a turn even with the throttle pinned.
 const tuck=handbrake?abs(p.steer)*p.drift*clamp((speed-12)/12,0,1):0;
 if(thrust>0&&p.v>0)thrust*=1-.78*tuck;
 resistance+=tuck*clamp((speed-22)*.19,0,3.2);
 const steerCmd=gain*(1+.17*agile)*sensitivity*tune.steering*p.steer*clamp(p.v/(pilot?8:10),-1,1)/(1+speed*.033);
 const loss=Math.sign(p.v)*min(speed/dt,resistance)+gravity;
 thrust=tireStep(p,tune,dt,road,grip,thrust,steerCmd,mode,loss);
 let v=p.v+dt*(thrust-gravity);
 v=Math.sign(v)*max(0,abs(v)-dt*resistance);
 if(!p.firing&&v>top)v=max(top,v-dt*5);
 p.v=clamp(v,-14,p.firing?top+14:max(top,p.v));
 const body=p.chassis,turn=body.yaw;
 p.h+=turn*dt;
 const delay=(pilot?.047:.063)*mode.slip/tune.grip/grip**1.6;
 // Rear breakaway builds progressively. Constrain its slip angle, not the yaw rate.
 const driftSide=-turn*p.v*p.drift*.21*tune.slip;
 const sideLimit=speed*(.24+.06*tune.slip);
 const slip=-turn*p.v*(delay+.064*loose+body.spin*.36+body.lock*.24)
  +clamp(driftSide,-sideLimit,sideLimit);
 const catchSlide=(!handbrake&&p.drift>.05)||p.side*steer>0;
 const recovery=tune.grip*sqrt(grip)*(1-.26*loose)*(catchSlide?19:12-5*p.drift);
 p.side=mix(p.side,clamp(slip,-speed*.67,speed*.67),1-exp(-dt*recovery));
 p.x+=(sin(p.h)*p.v+cos(p.h)*p.side)*dt;
 p.s+=(cos(p.h)*p.v-sin(p.h)*p.side)*dt;
 if(bench)return;
 function bump(nx,ns,depth){
  p.contact=true;
  p.x+=nx*depth;p.s+=ns*depth;
  let f=sin(p.h)*nx+cos(p.h)*ns,r=cos(p.h)*nx-sin(p.h)*ns;
  let dot=p.v*f+p.side*r;
  if(dot<0){p.v-=1.23*dot*f;p.side-=1.23*dot*r}
 }
 for(let o of obstacles.get(key(p.x,p.s))||[]){
  let a=p.x-o.x,b=p.s-o.s,d=hypot(a,b);
  if(d<o.r+1&&d>0)bump(a/d,b/d,o.r+1-d)
 }
 if(cityMode){
  cityContact(p,tune,bump)
  return
 }
 if(mountain){
  // Contain a car that reverses past the start or drives past the summit.
  for(let i of [0,main.length-1]){
   let q=main[i],sign=i?-1:1,dx=p.x-q.x,ds=p.s-q.s;
   if(abs(dx)+abs(ds)>44)continue;
   const u=sign*sin(q.h),v=sign*cos(q.h),over=-(dx*u+ds*v)-14;
   if(over>0)bump(u,v,over)
  }
  return
 }
 if(campus){campusCollision(p,bump);return}
 if(rally){
 if(muchen&&(p.x<0||p.x>finishX)&&abs(p.s)>10)bump(0,-Math.sign(p.s),abs(p.s)-10);
 const nose=carClearance(tune,p.h);
 if(p.x<startBarrier+nose)bump(1,0,startBarrier+nose-p.x);
 if(p.x>endBarrier-nose)bump(-1,0,p.x-endBarrier+nose);
 const bore=tubeAt(p.x,p.s);
 if(bore){
  const limit=8.19*1.38-carClearance(tune,p.h-Math.PI/2);
  if(abs(p.s-bore.s)>limit)bump(0,-Math.sign(p.s-bore.s),abs(p.s-bore.s)-limit)
 }
 if(muchen){
  // Free driving includes the gravel apron. Stop at the rock face beyond it.
  const n=nearest(p.x,p.s);
  if(n.p&&!bore&&p.x>=0&&p.x<=finishX){
   const road=roads[n.p.id],q=sample(n.l,road);
   const limit=q.w+(hasMuchenRail(p.x,p.s)?muchenRailOffset:1.2)-carClearance(tune,p.h-q.h);
   if(n.d>limit)bump((q.x-p.x)/n.d,(q.s-p.s)/n.d,n.d-limit)
  }
 }
 const northLimit=muchen?790:450;
 if(p.s>northLimit)bump(0,-1,northLimit-p.s);
 if(p.s< -935)bump(0,1,-935-p.s);
 return
 }
 let limit=coast(p.s)+4;
 if(p.x<limit)bump(1,0,limit-p.x);
 if(p.x>1110)bump(-1,0,p.x-1110);
 if(p.s>1160)bump(0,-1,p.s-1160);
 if(p.s< -510)bump(0,1,-510-p.s)
}

const step=1/120;


function carClearance(spec,angle){
 return .08+.5*(spec.width*abs(cos(angle))+spec.length*abs(sin(angle)))
}
// Follow either road up to the choice gate, then constrain the selected branch.
function raceEdge(car,spec,dt){
 if(cityMode)return;
 const near=nearest(car.x,car.s,!rally||branch>=0);
 car.scrape=max(0,(car.scrape||0)-dt);
 if(!near.p)return;
 const road=roads[near.p.id],q=sample(near.l,road);
 const cx=cos(q.h),cs=-sin(q.h),offset=(car.x-q.x)*cx+(car.s-q.s)*cs;
 const sign=Math.sign(offset),angle=delta(car.h-q.h);
 // Protect the outer front corner as the car rotates into a barrier.
 const clearance=carClearance(spec,angle);
 const apron=muchen&&hasMuchenRail(car.x,car.s)?muchenRailOffset:0;
 const excess=abs(offset)-(q.w+apron-clearance);
 if(excess<=0)return;
 car.contact=true;
 car.x-=excess*sign*cx;car.s-=excess*sign*cs;
 const lateral=sign*(car.v*sin(angle)+car.side*cos(angle));
 const impact=clamp(lateral/max(1,abs(car.v)),0,1);
 if(!car.scrape&&lateral>.15)car.v*=.94-.34*impact;
 car.scrape=.32;
 // A glancing impact keeps forward momentum. Sustained contact costs speed,
 // without a bounce across the road or a repeated per-frame impact penalty.
 car.v*=exp(-dt*(.59+1.2*impact));
 car.side*=exp(-dt*23);
 if(lateral>0){
 const parallel=delta(angle-(cos(angle)<0?Math.PI:0));
 car.h-=parallel*(1-exp(-dt*12))
 }
}

