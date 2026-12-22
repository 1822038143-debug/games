'use strict';
const TAU=Math.PI*2, {sin,cos,abs,min,max,hypot,atan2,exp,sqrt}=Math;
const clamp=(x,a,b)=>max(a,min(b,x)), mix=(a,b,t)=>a+(b-a)*t, delta=a=>atan2(sin(a),cos(a));
const V=THREE.Vector3;
let seed=3225;
function rnd(){seed=Math.imul(seed,1664525)+1013904223>>>0;return seed/4294967296}
const rand=(a,b)=>mix(a,b,rnd());
function ground(x,s){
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
const mergeX=11650, finishX=13050;
const tunnels=[
 {name:'云杉岭',from:3770,to:4450,s:-400,route:0},
 {name:'赤石峡',from:7510,to:8220,s:220,route:1},
 {name:'风口山',from:11980,to:12540,s:0,route:2}
];
const tubeAt=(x,s,pad=0)=>tunnels.find(t=>x>=t.from-pad&&x<=t.to+pad&&abs(s-t.s)<13);
function tubeSlope(t,x){return 28*sin((t.from+t.to)*.00063)+.006*x+.019*t.s+(x-(t.from+t.to)*.5)*.007}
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
 return height;
}
function stageRoads(){
 const start=[[0,0],[120,0],[300,0],[390,0],[420,0]];
 const end=[[11650,0],[11690,0],[11800,0],[11930,0],[12590,0],[12660,0],[12800,27],[12940,0],[13050,0]];
 const south=[[470,-16],[585,-98],[775,-235],[910,-413],[1070,-490],[1310,-450],[1470,-510],[1650,-695],[1840,-765],[2100,-705],[2250,-536],[2280,-315],[2360,-228],[2530,-243],[2690,-370],[2890,-362],[3090,-528],[3250,-553],[3480,-440],[3610,-400],[3720,-400],[4500,-400],[4620,-400],
 [4830,-620],[5020,-767],[5210,-736],[5390,-447],[5470,-268],[5650,-176],[5880,-222],[6000,-393],[5920,-604],[6080,-753],[6270,-721],[6510,-480],[6730,-354],[6950,-478],[7040,-680],[7240,-795],[7520,-719],[7780,-342],[8050,-238],[8300,-330],[8490,-601],[8690,-743],[8930,-739],[9090,-490],[9320,-388],[9570,-512],[9750,-709],[9950,-755],[10140,-683],[10340,-386],[10530,-225],[10770,-260],[11010,-468],[11230,-413],[11400,-230],[11530,-78],[11600,-16]];
 const north=[[470,16],[620,86],[755,99],[854,186],[920,202],[1010,150],[1095,159],[1190,258],[1315,295],[1410,245],[1490,131],[1585,113],[1730,191],[1865,205],[1945,294],[2040,302],[2175,195],[2270,181],[2410,254],[2510,250],[2650,130],[2790,119],[2890,182],[3000,169],[3180,285],[3340,322],[3600,150],[3780,96],[4020,245],[4230,325],[4400,178],[4610,110],[4830,225],[4930,346],[5060,345],[5300,103],[5480,90],[5640,200],[5810,220],[6080,95],[6200,123],[6380,315],[6520,361],[6740,233],[6890,150],[7100,256],[7290,220],[7440,220],[8290,220],[8390,220],[8550,103],[8780,112],[8940,292],[9090,375],[9260,316],[9410,147],[9620,106],[9740,167],[9870,333],[10050,312],[10270,140],[10430,129],[10640,316],[10820,367],[11020,183],[11260,98],[11410,130],[11500,80],[11600,16]];
 return [south,north].map((path,i)=>{
 const a=road([...start,...path,...end],false,7.6);
 a.fork=420;a.merge=a.find(q=>q.x>=mergeX).l;a.north=!!i;
 for(let q of a)if(i&&gravelAt(q.x,q.s)){q.gravel=true;q.w=6.25}
 return a
 })
}
const stages=rally?stageRoads():[];
let branch=-1;
let main=rally?stages[0]:campus?road(circuit,true,7.6):road([[0,0],[0,52],[0,85],[18,174],[140,272],[161,388],[40,502],[4,616],[26,818],[156,952],[380,965],[570,870],[720,900],[878,810],[900,643],[750,475],[732,340],[851,148],[790,-40],[570,-110],[496,-270],[300,-330],[109,-260],[12,-154],[0,-60]],true,7.6);
let L=main.len;
function sample(d,arr=main,offset=0){
 d=!rally&&arr===main?(d%L+L)%L:clamp(d,0,arr.len);
 let i=min(arr.length-2,Math.floor(d/arr.len*(arr.length-1)));
 while(i>0&&arr[i].l>d)i--;while(i<arr.length-2&&arr[i+1].l<d)i++;
 let p=arr[i],q=arr[i+1],t=(d-p.l)/(q.l-p.l),h=p.h+t*delta(q.h-p.h);
 return {x:mix(p.x,q.x,t)+cos(h)*offset,s:mix(p.s,q.s,t)-sin(h)*offset,h,l:d}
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
const splitGate=2;
const stageGates=stages.map(a=>{
 const lengths=[180,355,490];
 const count=Math.ceil((a.merge-490)/192);
 for(let j=1;j<=count;j++)lengths.push(mix(490,a.merge-12,j/count));
 for(let d=195;d<a.len-a.merge-100;d+=195)lengths.push(a.merge+d);
 lengths.push(a.len);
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
let gates=rally?stageGates[0]:(campus?Array.from({length:16},(_,i)=>L*(i+1)/17):[115,276,421,625,870,1110,1350,1610,1840,2040,2260,2470,2700,2930,3180,3420].filter(d=>d<L-140)).concat(L).map(d=>({...sample(d),l:d}));
function crosses(a,b,g){
 let c=cos(g.h),s=sin(g.h),u=(a.x-g.x)*s+(a.s-g.s)*c,v=(b.x-g.x)*s+(b.s-g.s)*c;
 if(u>=0||v<0)return false;
 let t=u/(u-v);
 return abs((mix(a.x,b.x,t)-g.x)*c-(mix(a.s,b.s,t)-g.s)*s)<8.2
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
 p.grass=off;
 const gravel=p.gravel=!!(rally&&!bench&&!off&&near.p.gravel);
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
 let v=p.v+dt*(throttle*acc+(p.firing?tune.nitro:0));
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
 if(p.x< -38)bump(1,0,-38-p.x);
 if(p.x>finishX+90)bump(-1,0,p.x-finishX-90);
 const bore=tubeAt(p.x,p.s);
 if(bore&&abs(p.s-bore.s)>7.3)bump(0,-Math.sign(p.s-bore.s),abs(p.s-bore.s)-7.3);
 if(p.s>450)bump(0,-1,p.s-450);
 if(p.s< -900)bump(0,1,-900-p.s);
 return
 }
 let limit=coast(p.s)+4;
 if(p.x<limit)bump(1,0,limit-p.x);
 if(p.x>1110)bump(-1,0,p.x-1110);
 if(p.s>1160)bump(0,-1,p.s-1160);
 if(p.s< -510)bump(0,1,-510-p.s)
}

const step=1/120;

