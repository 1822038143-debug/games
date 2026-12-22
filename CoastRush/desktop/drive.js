'use strict';
const TAU=Math.PI*2, {sin,cos,abs,min,max,hypot,atan2,exp,sqrt}=Math;
const clamp=(x,a,b)=>max(a,min(b,x)), mix=(a,b,t)=>a+(b-a)*t, delta=a=>atan2(sin(a),cos(a));
const V=THREE.Vector3;
let seed=3225;
function rnd(){seed=Math.imul(seed,1664525)+1013904223>>>0;return seed/4294967296}
const rand=(a,b)=>mix(a,b,rnd());
function ground(x,s){
 if(muchen)return muchenHeight(x,s);
 if(rally)return ridgeHeight(x,s);
 if(campus)return 0;return 2.2*sin(s*.015)+4*sin(s*.006)+4*sin(x*.012)+0.018*x+1.8*cos(x*.02+s*.022)}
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
const asphaltHalf=10.8,gravelHalf=10,cityHalf=9.2,coastHalf=10.4;
const mergeX=muchen?9200:11650, finishX=muchen?9900:13050;
// Free-drive run-off is paved beyond the timed course in both directions.
const startBarrier=-38,endBarrier=finishX+90;
const tunnels=muchen?[muchenBore]:[
 {name:'云杉岭',from:3770,to:4450,s:-400,route:0},
 {name:'赤石峡',from:7510,to:8220,s:220,route:1},
 {name:'风口山',from:11980,to:12540,s:0,route:2}
];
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
 const start=[[0,0],[120,0],[300,0],[390,0],[420,0]];
 const end=[[11650,0],[11690,0],[11800,0],[11930,0],[12590,0],[12660,0],[12800,27],[12940,0],[13050,0]];
 const south=[[470,-16],[585,-98],[775,-235],[910,-413],[1070,-490],[1310,-450],[1470,-510],[1650,-695],[1840,-765],[2100,-705],[2250,-536],[2280,-315],[2360,-228],[2530,-243],[2690,-370],[2890,-362],[3090,-528],[3250,-553],[3480,-440],[3610,-400],[3720,-400],[4500,-400],[4620,-400],
 [4800,-258],[5030,-181],[5310,-199],[5510,-159],[5690,-173],[5778,-231],[5770,-305],[5670,-354],
 [5460,-343],[5250,-378],[5120,-361],[5030,-407],[5030,-494],[5110,-545],[5270,-541],[5460,-565],
 [5710,-520],[5910,-550],[5980,-624],[5950,-700],[5840,-746],[5680,-769],[5560,-758],[5420,-786],
 [5375,-848],[5440,-895],[5680,-881],[5890,-842],[6120,-854],[6310,-771],[6440,-603],[6610,-502],
 [6740,-521],[6810,-650],[6970,-770],[7180,-718],[7340,-521],[7490,-457],[7680,-503],[7830,-330],[8050,-238],[8300,-330],[8490,-601],[8690,-743],[8930,-739],[9090,-490],[9320,-388],[9570,-512],[9750,-709],[9950,-755],[10140,-683],[10340,-386],[10530,-225],[10770,-260],[11010,-468],[11230,-413],[11400,-230],[11530,-78],[11600,-16]];
 const north=[[470,16],[620,86],[755,99],[854,186],[920,202],[1010,150],[1095,159],[1190,258],[1315,295],[1410,245],[1490,131],[1585,113],[1730,191],[1865,205],[1945,294],[2040,302],[2175,195],[2270,181],[2410,254],[2510,250],[2650,130],[2790,119],[2890,182],[3000,169],[3180,285],[3340,322],[3600,150],[3780,96],[4020,245],[4230,325],[4400,178],[4610,110],[4830,225],[4930,346],[5060,345],[5300,103],[5480,90],[5640,200],[5810,220],[6080,95],[6200,123],[6380,315],[6520,361],[6740,233],[6890,150],[7100,256],[7290,220],[7440,220],[8290,220],[8390,220],[8550,111],[8810,80],[9040,114],[9250,82],[9370,108],[9395,180],[9325,228],
 [9120,203],[8940,234],[8770,202],[8680,243],[8670,319],[8760,369],[8980,345],[9210,382],[9500,356],[9720,282],
 [9810,152],[9950,70],[10110,123],[10200,271],[10310,353],[10460,325],[10590,193],[10720,149],[10960,279],[11110,201],[11260,98],[11410,130],[11500,80],[11600,16]];
 return [south,north].map((path,i)=>{
 const a=road(muchen?muchenPath(i):[...start,...path,...end],false,asphaltHalf);
 a.fork=420;a.merge=a.find(q=>q.x>=mergeX).l;a.north=!!i;
 for(let j=0;j<a.length;j++){
 let q=a[j],turn=abs(delta(a[min(j+10,a.length-1)].h-a[max(0,j-10)].h));
 q.gravel=!!i&&(muchen?q.l>=3000&&q.l<9800:gravelAt(q.x,q.s));
 // Flare the inside and outside shoulders through sharper turns.
 q.w=(q.gravel?gravelHalf:asphaltHalf)+(q.x>500&&q.x<mergeX-75?clamp((turn-.24)*1.65,0,1.35):0);
 }
 return a
 })
}
const stages=rally?stageRoads():[];
let branch=-1;
let main=rally?stages[0]:campus?road(circuit,true,cityHalf):road([[0,0],[0,52],[0,85],[18,174],[140,272],[161,388],[40,502],[4,616],[26,818],[156,952],[380,965],[570,870],[720,900],[878,810],[900,643],[750,475],[732,340],[851,148],[790,-40],[570,-110],[496,-270],[300,-330],[109,-260],[12,-154],[0,-60]],true,coastHalf);
let L=main.len;
function sample(d,arr=main,offset=0){
 d=!rally&&arr===main?(d%L+L)%L:clamp(d,0,arr.len);
 let i=min(arr.length-2,Math.floor(d/arr.len*(arr.length-1)));
 while(i>0&&arr[i].l>d)i--;while(i<arr.length-2&&arr[i+1].l<d)i++;
 let p=arr[i],q=arr[i+1],t=(d-p.l)/(q.l-p.l),h=p.h+t*delta(q.h-p.h);
 return {x:mix(p.x,q.x,t)+cos(h)*offset,s:mix(p.s,q.s,t)-sin(h)*offset,h,l:d,w:mix(p.w,q.w,t)}
}
if(campus){
 for(let path of [[[628,540],[625,492],[625,416],[629,360]],[[593,480],[655,481],[724,482],[787,482],[829,479]],[[629,601],[680,602],[724,597],[792,596]],[[518,413],[523,396],[555,395]],[[654,358],[640,375],[641,397],[669,429],[707,442],[741,431],[784,441],[820,449]]])road(survey(path),false,4.1);
}else if(!rally){
road([[157,360],[320,415],[447,329],[600,316],[730,370]]);
road([[380,965],[325,773],[460,600],[447,329],[400,100],[559,-120]]);
road([[0,614],[130,680],[325,773],[587,672],[890,635]]);
road([[116,-265],[244,-61],[400,100],[590,115],[850,150]]);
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
 const lengths=[320,490];
 const count=muchen?24:Math.round((a.merge-490)/635);
 for(let j=1;j<count;j++){
 const d=gateSite(a,mix(490,a.merge,j/count),145),q=sample(d,a);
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
const circuitGateCount=campus?9:11;
let gates=rally?stageGates[0]:Array.from({length:circuitGateCount},(_,i)=>{
 const l=i===circuitGateCount-1?L:gateSite(main,(i+1)*L/circuitGateCount,campus?65:90);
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
 let near=bench?null:nearest(p.x,p.s),off=bench?bench==="grass":!near.p||near.d>near.p.w+.5;
 const top=tune.limit/3.6;
 if(rally&&!bench&&(p.x<0||p.x>finishX))off=abs(p.s)>asphaltHalf+.5;
 p.grass=off;
 const gravel=p.gravel=!!(rally&&!bench&&!off&&near.p?.gravel);
 const loose=gravel?1/sqrt(tune.dirt):0;
 let speed=abs(p.v),steer=input.right-input.left;
 p.steer=mix(p.steer,steer,1-exp(-dt*tune.steering*(steer?6.4:10)));
 p.drift=mix(p.drift,+(input.slide&&speed>10),1-exp(-dt*4.8));
 p.firing=input.boost&&p.boost>0&&p.v>3&&input.gas&&!off&&!input.slide;
 p.boost=clamp(p.boost+dt*(p.firing?-.25:input.boost?0:.047+.22*p.drift*abs(p.steer)),0,1);
 let throttle=input.gas-input.brake;
 let acc=throttle*p.v<0?tune.stop:throttle<0?6:tune.power-tune.drag*speed;
 if(gravel&&throttle*p.v<0)acc*=1-.23*loose;
 let resistance=loose*(.8+.00155*speed*speed)+1.4+.00046*speed*speed+(off?(2.8+.006*speed*speed)/tune.dirt:0)+(input.slide?6:0);
 // Gravity opposes a climb and assists the descent. Leave a stopped car parked.
 let gravity=0;
 if(rally&&!bench&&abs(p.v)>.15){
 let fx=sin(p.h),fs=cos(p.h);
 gravity=9.81*clamp((ground(p.x+fx,p.s+fs)-ground(p.x-fx,p.s-fs))*.5,-.2,.2)
 }
 let v=p.v+dt*(throttle*acc-gravity+(p.firing?tune.nitro:0));
 v=Math.sign(v)*max(0,abs(v)-dt*resistance);
 if(!p.firing&&v>top)v=max(top,v-dt*5);
 p.v=clamp(v,-14,p.firing?top+14:max(top,p.v));
 let turn=(rally?1.16:campus?1.25:1)*(1-.13*loose)*tune.steering*p.steer*clamp(p.v/10,-1,1)*(1.74/(1+speed*.033))*(1+p.drift*.68*tune.slip)*(off?min(1.16,.75+.12*tune.dirt):1);
 p.h+=turn*dt;
 let slip=-turn*p.v*(.085*loose+.095/tune.grip+p.drift*.28*tune.slip+(off?.09/tune.dirt:0));
 p.side=mix(p.side,clamp(slip,-speed*.67,speed*.67),1-exp(-dt*tune.grip*(1-.35*loose)*(10-6*p.drift)));
 p.x+=(sin(p.h)*p.v+cos(p.h)*p.side)*dt;
 p.s+=(cos(p.h)*p.v-sin(p.h)*p.side)*dt;
 if(bench)return;
 function bump(nx,ns,depth){
  p.x+=nx*depth;p.s+=ns*depth;
  let f=sin(p.h)*nx+cos(p.h)*ns,r=cos(p.h)*nx-sin(p.h)*ns;
  let dot=p.v*f+p.side*r;
  if(dot<0){p.v-=1.23*dot*f;p.side-=1.23*dot*r}
 }
 for(let o of obstacles.get(key(p.x,p.s))||[]){
  let a=p.x-o.x,b=p.s-o.s,d=hypot(a,b);
  if(d<o.r+1&&d>0)bump(a/d,b/d,o.r+1-d)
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

