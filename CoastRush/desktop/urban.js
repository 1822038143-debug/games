'use strict';
// Metres east / north. The original loop stays main so its timing gates never move.
const avenues=[],junctions=[],urbanIndex=new Map(),cityEvents=[],ringGates=cityMode?gates:null;
let cityEvent=0,cityGrip=1,cityWeather=2,cityDensity=1,citySignals=[],cityDeck,reverseRing,cityLinks=[];
const urbanCell=(x,s)=>Math.floor(x/48)*8192+Math.floor(s/48);
function deckY(q,x=q.x,s=q.s){
 return ground(x,s)+(q.lift||0)+(q.rise||0)*((x-q.x)*sin(q.axis)+(s-q.s)*cos(q.axis)||0)
}
function roadMeta(a,b,t){
 return {street:a.street??0,lift:mix(a.lift||0,b.lift||0,t),rise:mix(a.rise||0,b.rise||0,t),axis:a.axis??a.h}
}
function projectSegment(q,x,s){
 const b=q.next,u=b.x-q.x,v=b.s-q.s;
 const t=clamp(((x-q.x)*u+(s-q.s)*v)/(u*u+v*v),0,1);
 const px=q.x+u*t,ps=q.s+v*t;
 return {x:px,s:ps,l:mix(q.l,b.l,t),w:q.w,h:q.h+t*delta(b.h-q.h),d:hypot(px-x,ps-s),...roadMeta(q,b,t)}
}
function cityMatch(x,s,lift=0,except=-1,margin=0,heading=0){
 let best=null,score=Infinity;
 for(const a of urbanIndex.get(urbanCell(x,s))||[]){
  if(a.street===except||abs((a.lift||0)-lift)>1.5||abs(a.x-x)>32||abs(a.s-s)>32)continue;
  const b=projectSegment(a,x,s);
  if(abs(b.lift-lift)>1.05)continue;
  const cost=b.d-b.w+(margin?carClearance(margin,heading-b.h):0);
  if(cost<score){score=cost;best=b}
 }
 if(best)best.edge=score;
 return best
}
function cityContact(car,tune,bump){
 const q=cityMatch(car.x,car.s,car.lift||0,-1,tune,car.h);
 if(!q)return;
 Object.assign(car,{street:q.street,lift:q.lift,rise:q.rise,axis:q.axis,station:q.l});
 if(q.edge>0){
  bump((q.x-car.x)/q.d,(q.s-car.s)/q.d,q.edge);
  car.scrape=.29
 }else car.scrape=max(0,(car.scrape||0)-step);
}
function indexAvenue(a,name,profile){
 const street=avenues.length;
 avenues.push(a);a.title=name;a.street=street;
 for(let i=0;i<a.length;i++){
  const q=a[i];q.street=street;q.axis=q.h;
  q.lift=profile?profile(q.l,a.len):0;
  q.rise=profile?(profile(q.l+.5,a.len)-profile(q.l-.5,a.len)):0;
  if(!q.next)continue;
  for(let j=-1;j<2;j++)for(let k=-1;k<2;k++){
   const id=urbanCell(q.x+j*48,q.s+k*48);
   if(!urbanIndex.has(id))urbanIndex.set(id,[]);
   urbanIndex.get(id).push(q)
  }
 }
 return a
}
function streetLine(name,coords,width,profile){
 const curve=new THREE.CatmullRomCurve3(coords.map(([x,s])=>new V(x,0,s)));
 curve.arcLengthDivisions=1800;
 const points=curve.getSpacedPoints(Math.ceil(curve.getLength()/3)),a=[];
 for(let i=0;i<points.length;i++){
  const q=points[i],prev=points[max(0,i-1)],b=points[min(points.length-1,i+1)];
  a.push({x:q.x,s:q.z,h:atan2(b.x-prev.x,b.z-prev.z),w:width,l:i?a[i-1].l+q.distanceTo(prev):0});
  if(i)a[i-1].next=a[i]
 }
 a.len=a.at(-1).l;
 return indexAvenue(a,name,profile)
}
function stationOn(road,x,s){
 let best={d:Infinity};
 for(const a of road)if(a.next&&hypot(a.x-x,a.s-s)<best.d+4){
  const b=projectSegment(a,x,s);if(b.d<best.d)best=b
 }
 return best
}
function buildNetwork(){
 indexAvenue(main,'三环主路');
 // Intersect a surveyed grid line with the actual spline, not its control polygon.
 function edge(fixed,n,sign){
  const other=fixed==='x'?'s':'x';
  for(const a of main)if(a.next&&a[other]*sign>1300&&(a[fixed]-n)*(a.next[fixed]-n)<=0){
   const r=(n-a[fixed])/(a.next[fixed]-a[fixed]);
   return mix(a[other],a.next[other],r)
  }
  throw Error('No ring junction '+fixed+n)
 }
 const east=(name,s,w)=>streetLine(name,[[edge('s',s,-1),s],[edge('s',s,1),s]],w);
 const ns=(name,x,w)=>streetLine(name,[[x,edge('x',x,-1)],[x,edge('x',x,1)]],w);
 east('长安街',-310,12.2);east('平安大街',740,10.6);east('前门东西大街',-1070,10.6);
 ns('西单大街',-1100,10.5);ns('建国门大街',950,10.5);
 // Route around the palace walls and the square. A return loop serves Olympic Park.
 streetLine('中轴景观路',[[0,edge('x',0,-1)],[0,-1210],[0,-995],[-82,-843],[-362,-670],[-400,-490],[-400,-120],[-400,300],[-357,464],[-64,585],[0,685],[0,890],[0,edge('x',0,1)],[0,2350],[90,2510],[339,2535],[499,2400],[500,2160],[500,edge('x',500,1)]],10.4);
 const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
 cityDeck=streetLine('东城高架',[[1520,edge('x',1520,-1)],[1520,edge('x',1520,1)]],11.65,
  (l,len)=>15.6*ease((min(l,len-l)-36)/408));
 // Long lead-ins stay at grade while two strips overlap. The inside merges at deck level.
 const ramp=(name,pts)=>streetLine(name,pts,5.65,(l,len)=>15.6*ease((l-60)/(len-120)));
 ramp('国贸入口',[[2010,-310],[1870,-249],[1700,-161],[1586,-16],[1520,164]]);
 ramp('平安出口',[[1050,740],[1185,687],[1350,598],[1453,459],[1520,276]]);
 for(const a of avenues.slice(1)){
  for(const q of [a[0],a.at(-1)]){
   const other=cityMatch(q.x,q.s,q.lift,q.street);
   if(!other||other.d>.1)throw Error('Disconnected '+a.title);
   join(a,avenues[other.street],q.x,q.s,false)
  }
 }
 join(avenues[6],main,0,edge('x',0,1),false);
 for(const h of avenues.slice(1,4))for(const v of avenues.slice(4,7)){
  const s=h[0].s;
  const a=v.find(q=>q.next&&q.s<=s&&q.next.s>=s);
  join(h,v,mix(a.x,a.next.x,(s-a.s)/(a.next.s-a.s)),s,true)
 }
 function join(a,b,x,s,signal){
  junctions.push({a:a.street,b:b.street,x,s,signal,lift:stationOn(a,x,s).lift})
 }
}
function junction(a,b,n=0){
 const pt=junctions.filter(j=>j.a===a&&j.b===b||j.a===b&&j.b===a)[n];
 if(!pt)throw Error('No connection '+a+' / '+b);
 return pt
}
// Itineraries follow the same physical roads as the driver. Round turns inside the junction.
function itinerary(legs){
 const pts=[],turns=[];
 for(let i=0;i<legs.length;i++){
  const [id,start,end,dir=1]=legs[i],road=avenues[id];
  const at=point=>typeof point==='number'?point:stationOn(road,point.x,point.s).l;
  const a=at(start),b=at(end),sign=id===0?dir:Math.sign(b-a);
  const len=id===0?(sign*(b-a)+L)%L:abs(b-a);
  const get=d=>sample(a+sign*d,road);
  const cut=24,from=i?cut:0,to=len-(i+1<legs.length?cut:0);
  if(to<from)throw Error('Short leg '+id);
  if(i){
   const prev=pts.at(-1),pivot=get(0),next=get(from);
   const h0=atan2(pivot.x-prev.x,pivot.s-prev.s),h1=atan2(next.x-pivot.x,next.s-pivot.s);
   if(abs(delta(h1-h0))>.24)turns.push({idx:pts.length+10,side:delta(h1-h0)>0?'右转':'左转',name:road.title});
   for(let k=1;k<20;k++){
    const t=k/20,f=key=>(1-t)**2*prev[key]+2*t*(1-t)*pivot[key]+t*t*next[key];
    pts.push({...pivot,x:f('x'),s:f('s'),lift:f('lift')})
   }
  }
  const count=Math.ceil((to-from)/2.6);
  for(let k=0;k<=count;k++)pts.push(get(mix(from,to,k/count)))
 }
 let len=0;
 pts.forEach((q,i)=>{
  const a=pts[max(0,i-1)],b=pts[min(i+1,pts.length-1)];
  len+=hypot(q.x-a.x,q.s-a.s);q.l=len;q.h=atan2(b.x-a.x,b.s-a.s);
  q.w=min(10.35,q.w);q.next=pts[i+1]
 });
 pts.len=len;pts.turns=turns.map(t=>({...t,l:pts[t.idx].l}));
 return pts
}
function buildEvents(){
 const J=junction,G=J(1,0,1),W=J(1,0),B=J(2,0,1),F=J(3,0,1),D=J(7,0),N=J(7,0,1);
 const O=J(6,0,2),A=J(6,0,1),X=J(6,0),V=J(4,0),V2=J(4,0,1);
 const loop=[[0,G,B],[2,B,J(2,5)],[5,J(2,5),J(3,5)],[3,J(3,5),F],[0,F,G]];
 const express=[[1,G,J(1,8)],[8,J(1,8),J(7,8)],[7,J(7,8),N],[0,N,D,-1],[7,D,J(7,8)]];
 const storm=[[1,G,J(1,4)],[4,J(1,4),J(2,4)],[2,J(2,4),B],[0,B,F,-1],[3,F,J(3,6)],[6,J(3,6),X]];
 const tour=[[0,0,J(5,0,1)],[5,J(5,0,1),J(2,5)],[2,J(2,5),J(2,9)],[9,J(2,9),J(7,9)],[7,J(7,9),D],[0,D,F],[3,F,J(3,4)],[4,J(3,4),V2],[0,V2,V],[4,V,J(1,4)],[1,J(1,4),J(1,6)],[6,J(1,6),O],[6,O,A],[0,A,B,-1],[2,B,J(2,5)],[5,J(2,5),J(1,5)],[1,J(1,5),G]];
 const loops=[loop,[[1,J(1,4),J(1,5)],[5,J(1,5),J(2,5)],[2,J(2,5),J(2,4)],[4,J(2,4),J(1,4)]],
 [[3,J(3,4),J(3,6)],[6,J(3,6),J(1,6)],[1,J(1,6),J(1,4)],[4,J(1,4),J(3,4)]],
 [[7,D,N],[0,N,B,-1],[2,B,J(2,5)],[5,J(2,5),J(3,5)],[3,J(3,5),F],[0,F,D,-1]],
 [[1,G,J(1,8)],[8,J(1,8),J(7,8)],[7,J(7,8),N],[0,N,G,-1]],
 [[2,J(2,5),J(2,9)],[9,J(2,9),J(7,9)],[7,J(7,9),D],[0,D,F],[3,F,J(3,5)],[5,J(3,5),J(2,5)]]];
 setupCityEvents([['长安街冲刺',[[1,65,avenues[1].len-45]]],['CBD 夜战',loop],['高架极速',express],['暴雨穿城',storm],['北京全境耐力赛',tour]],loops)
}
function buildTokyoNetwork(){
 indexAvenue(main,'湾岸环线');
 const anchor=(x,s)=>{const q=stationOn(main,x,s);if(q.d>95)throw Error('Tokyo ring anchor too far '+x+','+s);return [q.x,q.s]};
 const A=anchor;
 streetLine('中央通り',[A(-1300,300),[-900,300],[-450,300],[-140,300],[0,300],[450,300],[900,300],A(1380,300)],10.8);
 streetLine('上野·浅草通り',[A(-1150,820),[-760,850],[-300,860],[180,860],[650,850],[1050,800],A(1190,760)],10.3);
 streetLine('皇居外苑通り',[A(-230,1270),[-210,900],[-160,480],[-120,50],[-120,-420],[-120,-800],A(-120,-1100)],11.2);
 streetLine('渋谷·銀座通り',[A(-1280,-520),[-940,-410],[-560,-300],[-160,-240],[240,-330],[610,-520],A(930,-900)],10.5);
 const rainbow=streetLine('レインボーブリッジ',[A(930,-900),[1170,-1180],[1530,-1380],[1810,-1320]],11.7,
  (l,len)=>20.5*clamp((l-75)/260,0,1)*clamp((len-l-35)/270,0,1));
 streetLine('お台場·湾岸道路',[[1810,-1320],[1950,-1030],[1720,-760],A(1190,-610)],10.8);
 streetLine('隅田川東岸',[A(1190,760),[1320,360],[1340,-100],A(1190,-610)],9.7);

 // Explicitly register the physical joins used by routing and traffic signals.
 function connect(a,b,x,s,signal=false){
  const p=stationOn(avenues[a],x,s),q=stationOn(avenues[b],x,s);
  if(p.d>15||q.d>15)throw Error('Tokyo unjoined avenue '+a+'/'+b+' at '+x+','+s+' distances '+p.d.toFixed(1)+'/'+q.d.toFixed(1));
  junctions.push({a,b,x:(p.x+q.x)/2,s:(p.s+q.s)/2,signal,lift:(p.lift+q.lift)/2})
 }
 for(let id=1;id<avenues.length;id++)for(const [end,q] of [[0,avenues[id][0]],[1,avenues[id].at(-1)]]){
  if((id===5&&end===1)||(id===6&&end===0))continue;
  connect(id,0,q.x,q.s,false)
 }
 connect(5,6,1810,-1320,false);
 // Crossings where the two central streets meet. The bridge itself stays grade-separated.
 for(const [a,b,x,s] of [[1,3,-140,300],[2,3,-210,860],[2,7,1190,760],[6,7,1190,-610],[3,4,-130,-240]])connect(a,b,x,s,true);

 const leg=(id,x1,s1,x2,s2,dir=1)=>[id,stationOn(avenues[id],x1,s1).l,stationOn(avenues[id],x2,s2).l,dir];
 const events=[
  ['中央夜巡',[leg(1,-1120,300,1380,300)]],
  ['东京纵横线',[leg(2,-1050,820,1190,760),leg(7,1190,760,1190,-610),leg(6,1190,-610,1810,-1320)]],
  ['湾岸桥冲刺',[leg(5,930,-900,1810,-1320),leg(6,1810,-1320,1190,-610)]],
  ['暴雨台场夜赛',[leg(4,240,-330,930,-900),leg(5,930,-900,1810,-1320),leg(6,1810,-1320,1190,-610),leg(0,1190,-610,-1280,-520)]],
  ['皇居街区赛',[leg(1,-1120,300,-120,300),leg(3,-120,300,-120,-1100),leg(0,-120,-1100,-1280,-520)]]
 ];
 setupCityEvents(events,[]);
 cityLinks.push(main,reverseRing);
 cityDeck=rainbow
}
function setupCityEvents(names,loops){
 cityEvents.push({name:raceName,route:main,gates:ringGates,key:recordKey});
 for(const [name,legs] of names){
  const route=itinerary(legs),sites=[];
  for(let d=320;d<route.len-140;d+=370)if(route.turns.every(t=>abs(t.l-d)>112))sites.push(d);
  for(const t of route.turns)if(t.l+73<route.len-50)sites.push(t.l+73);
  sites.push(route.len);
  const gs=sites.sort((a,b)=>a-b).filter((d,i,a)=>!i||d-a[i-1]>30||d===route.len).map(d=>sample(d,route));
  cityEvents.push({name,route,gates:gs,key:cityPrefix+'event-'+cityEvents.length})
 }
 reverseRing=itinerary([[0,0,L/2,-1],[0,L/2,0,-1]]);
 // Close each loop in a straight section, rounding the last corner like all other turns.
 function trafficLoop(legs){
  const [[id,start,end,dir=1],...rest]=legs,road=avenues[id];
  const a=stationOn(road,start.x,start.s).l,b=stationOn(road,end.x,end.s).l;
  const mid=id===0?a+dir*((dir*(b-a)+L)%L)/2:(a+b)/2;
  return itinerary([[id,mid,end,dir],...rest,[id,start,mid,dir]])
 }
 for(const legs of loops){
  cityLinks.push(trafficLoop(legs));
  cityLinks.push(trafficLoop(legs.slice().reverse().map(([id,a,b,dir=1])=>[id,b,a,-dir])))
 }
}
if(chongqing)buildChongqingNetwork();else if(tokyo)buildTokyoNetwork();else if(beijing){buildNetwork();buildEvents()}

function cityProgress(){
 if(!cityEvent)return nearest(p.x,p.s,true);
 const path=cityEvents[cityEvent].route;
 const lo=checkpoint?gates[checkpoint-1].l:0,hi=gates[checkpoint].l;
 let best={d:Infinity,l:lo};
 for(let i=0;i<path.length-1;i++){
  const q=path[i];if(q.l<lo-28||q.l>hi+30||abs(q.lift-(p.lift||0))>2)continue;
  if(abs(p.x-q.x)>40||abs(p.s-q.s)>40)continue;
  const b=projectSegment(q,p.x,p.s);
  if(b.d<best.d)best={p:q,...b}
 }
 return best
}
function cityPace(route,d){
 let cap=62;
 for(const turn of route.turns||[]){
  const gap=turn.l-d;
  if(gap>=-24&&gap<216)cap=min(cap,sqrt(11**2+2*7*max(0,gap-20)))
 }
 return cap
}
function cityLaneFactor(a,d){
 const q=sample(d,a);
 return min(1,(q.w-1.6)/5.5,...(a.turns||[]).map(t=>clamp(abs(t.l-d)/58,.56,1)))
}
