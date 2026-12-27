'use strict';
// Distances along the circuit are in metres. x points east and s points north.
const cityLight={value:1},cityHead={value:new THREE.Vector4()},traffic=[];
// Lamp heads remain as dull metal in daylight. Halos use a separate
// material so distance-based tile culling cannot switch them back on.
const streetBulbs=basic(0xffffff,{vertexColors:true}),streetHalos=basic(0xffffff,{
 vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending
});
const cqLamps={value:Array.from({length:3},()=>new THREE.Vector4())};
const districts=[
 [0,'国贸 CBD','GUOMAO'],[1180,'京广桥','JINGGUANG'],[2220,'三元桥','SANYUAN'],
 [3340,'太阳宫','TAIYANGGONG'],[3980,'奥体 · 鸟巢','OLYMPIC PARK'],[5160,'蓟门桥','JIMEN'],
 [6400,'苏州桥','SUZHOU'],[7540,'西三环下穿','WEST PASSAGE'],[8910,'公主坟','GONGZHUFEN'],
 [10040,'六里桥','LIULI'],[11340,'南三环高架','SOUTH VIADUCT'],[13260,'分钟寺桥','FENZHONGSI'],[14450,'双井桥','SHUANGJING']
];
const cityBridgeSites=[];
const inCut=d=>d>7830&&d<8240;
function citySurface(material){
 const original=material.onBeforeCompile;
 material.customProgramCacheKey=()=>'beijing-road';
 material.onBeforeCompile=sh=>{
  original(sh);
  Object.assign(sh.uniforms,{cityLight,cityHead,stormWet,rainTime});
  if(chongqing){
   sh.uniforms.cqLamps=cqLamps;
   sh.fragmentShader='uniform vec4 cqLamps[3];\n'+sh.fragmentShader
  }
  sh.fragmentShader='uniform float cityLight,stormWet,rainTime;uniform vec4 cityHead;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
   float station=vMapUv.y*14.;
   float side=abs(vMapUv.x-.5)*2.;
   float lit=pow(.5+.5*cos(station*${(TAU*Math.round(L/36)/L).toFixed(9)}),3.)*(.22+.78*side);
   ${tokyo?'lit=mix(.24,lit,smoothstep(0.,1.,vColor.r));':''}
   float cut=${hongkong?'(1.-smoothstep(801.,823.,abs(wp.z)))*max(step(wp.x,-1860.),step(1650.,wp.x))':tokyo?'0.':chongqing?'(1.-smoothstep(190.,207.,abs(wp.z)))*(1.-smoothstep(12.,15.,abs(wp.x)))':'smoothstep(7824.,7840.,station)*(1.-smoothstep(8232.,8246.,station))'};
   vec2 r=wp.xz-cityHead.xy;
   float f=dot(r,cityHead.zw);
   float lateral=abs(dot(r,vec2(cityHead.w,-cityHead.z)));
   float head=smoothstep(.7,4.,f)*(1.-smoothstep(15.,59.,f))*(1.-smoothstep(1.,2.7+.18*max(0.,f),lateral));
   ${chongqing?`
   float spread=.55+.115*max(f,0.);
   float core=1.-smoothstep(.04,spread,abs(lateral-.83));
   head=.52*head+core*smoothstep(1.9,5.,f)*(1.-smoothstep(18.,75.,f));
   `:''}
   float stain=smoothstep(.083,.185,texture2D(map,wp.xz*.031).r);
   float puddle=smoothstep(.06,.17,texture2D(map,wp.zx*.094).g);
   stain*=.36+.64*puddle;
   vec3 asphaltNight=asphaltCol*(vec3(.055,.087,.16)+lit*vec3(.61,.37,.18)+head*vec3(.72,.89,1.14));
   float drop=0.;
   if(stormWet>.5 && length(r)<26.){
    vec2 cell=wp.xz*3.1;
    vec2 id=floor(cell);
    float offset=fract(sin(dot(id,vec2(19.1,72.1)))*13743.);
    float tick=rainTime*(1.4+offset)+offset;
    vec2 seed=id+floor(tick)*vec2(17.,37.);
    vec2 jitter=fract(sin(vec2(dot(seed,vec2(7.69,231.44)),dot(seed,vec2(64.32,16.03))))*13743.)-.5;
    vec2 radial=fract(cell)-.5-jitter*.48;
    float phase=fract(tick),radius=length(radial);
    float x=radius-.22*sqrt(phase);
    float ring=exp(-740.*x*x)-.45*exp(-620.*(x+.068)*(x+.068));
    drop=ring*(1.-phase)*(.21+.79*puddle)*(1.-smoothstep(6.,26.,length(r)));
    nor.xy+=drop*radial/max(.02,radius)*.92;
   }
   stain=min(1.,stain+.26*stormWet);
   asphaltNight+=vec3(.042,.063,.086)*max(0.,drop)*(.35+head+lit);
   vec3 reflected=wetSurface(asphaltNight*wearTint,wp,nor,eye,.29+.69*stain+.12*tire);
   vec3 lightPools=vec3(.45,.21,.07)*lit*(.045+.23*stain)*rainGloss;
   ${chongqing?`
   // Suppress the wet mirror on the covered deck only, keeping the upper road lit.
   float roof=cut*(1.-smoothstep(28.,36.,wp.y));
   reflected=mix(reflected,asphaltNight+.025,roof);
   for(int i=0;i<3;i++){
    vec4 lamp=cqLamps[i];
    vec2 offset=wp.xz-lamp.xy;
    float along=-dot(offset,lamp.zw);
    float across=abs(dot(offset,vec2(lamp.w,-lamp.z)));
    float streak=1.-smoothstep(.04,.34+.059*max(along,0.),abs(across-.74));
    float falloff=smoothstep(1.6,2.4,along)*(1.-smoothstep(2.6,14.,along));
    lightPools+=vec3(.72,.016,.006)*streak*falloff*(.1+rainGloss*(1.-roof)*(.24+.76*stain));
   }
   `:''}
   ${hongkong?'reflected=mix(reflected,asphaltNight+.023,cut);':''}
   outgoingLight=mix(outgoingLight,reflected+lightPools+head*vec3(.009,.014,.026),max(cityLight,cut));
   #include <opaque_fragment>`)
 };
 return material
}
function buildCity(){
 scene.fog=new THREE.FogExp2(0x9cabbb,.00142);
 const bulbs=new Batch(),tunnelHalos=new Batch();
 const walls=new Batch(),light=new Batch(),beams=new Batch(),windows=new Batch(),concrete=new Batch();
 const halo=texture(128,128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64);
  for(const [r,a] of [[0,1],[.07,.74],[.19,.29],[.44,.09],[1,0]])g.addColorStop(r,'rgba(255,255,255,'+a+')');
  c.fillStyle=g;c.fillRect(0,0,128,128)
 });
 function glow(at,w,h,tint,q,batch=beams){
  const v=P(cos(q.h)*w/2,0,-sin(q.h)*w/2),b=up(at,-h/2),a=b.clone().sub(v),c=b.clone().add(v);
  batch.quad(a,c,up(c,h),up(a,h),color(tint))
 }
 const trim=(batch,a,b,y,z,c)=>batch.quad(up(a,y),up(b,y),up(b,z),up(a,z),color(c));
 function lamp(q,j){
  const base=pos(q,j*12),top=up(base,10.7),bulb=pos(q,j*8.3,0,11.35);
  rod(base,top,.112,0x495671,.08,5);
  rod(top,bulb,.09,0x64758b,.08,4);
  const a=pos(q,j*7.65,0,11.33),b=pos(q,j*9.1,0,11.33);
  trim(bulbs,a,b,-.19,.04,0xffecb7);
  glow(bulb,8.4,7.3,0xffb35c,q)
 }
 // Separate deck, walls and ground keep the mirror camera clear.
 if(!tokyo)for(let i=0;i<main.length-1;i++){
  const a=main[i],b=a.next,w=a.w;
  const band=(batch,x,z,y,c,u=0,v=1)=>batch.quad(pos(a,x,0,y),pos(a,z,0,y),pos(b,z,0,y),pos(b,x,0,y),color(c),a.l/14,b.l/14,u,v);
  band(turf,-14,14,-.54,0x1a2233);
  for(let j=0;j<4;j++)band(paving,w*(j/2-1),w*((j+1)/2-1),.062,0xffffff,j/4,(j+1)/4);
  if(i%4===0)for(const z of [-8,-4,0,4,8])band(lines,z-.078,z+.078,.092,0xc8d7ef);
  const tunnel=hongkong?hkTunnel(a):chongqing?cqTunnel(a):inCut(a.l);
  for(const j of [-1,1]){
   if(streetOpening(a,j))continue;
   band(lines,j*11,j*11.17,.098,j===-1?0xffb441:0xf3faff);
   const f=pos(a,j*w),g=pos(b,j*w),height=ground(a.x,a.s);
   const wallTop=tunnel?7.5:max(1.04,1.6-height),endTop=tunnel?7.5:max(1.04,1.6-g.y);
   walls.quad(up(f,-1.7),up(g,-1.7),up(g,endTop),up(f,wallTop),color(tunnel?0x75798b:0x51596f),a.l/6,b.l/6,-.425,wallTop/4);
   if(wallTop>2){
    const inner=pos(a,j*(w-.04));
    trim(concrete,inner,pos(a,j*(w-.04),.11),0,wallTop,0x222c42);
    if(i%4===0)trim(light,inner,pos(a,j*(w-.04),.12),1.4,2.65,0x5ccee8)
   }
   trim(light,f,g,.86,.92,j===-1?0xe59741:0x99bbd2);
   if(i%4===0)trim(light,f,g,.49,.68,0xff844c);
   if(tunnel){
    trim(light,f,g,4.2,4.47,0x05c7dc);
    trim(light,f,g,4.57,4.62,0x6edbe8);
    if(i%5===0){band(light,j*5,j*5.6,7.17,0xffedc9);glow(pos(a,j*5.3,0,7.1),5,2,0xffab54,a,tunnelHalos)}
  }else if(i%12===0&&(!hongkong||!nearJunction(a,36))&&(!tokyo||!nearJunction(a,135)))lamp(a,j)
  }
  if(tunnel){
   band(concrete,-12,12,7.36,0x222944);
   for(const j of [-1,1]){
    band(concrete,j*6.35,j*6.73,7.28,0x111322);
    band(light,j*7.4,j*7.48,7.24,0xffb66b)
   }
   if(hongkong?(!hkTunnel(main[i-1])||!hkTunnel(b)):chongqing?(!cqTunnel(main[i-1])||!cqTunnel(b)):(!inCut(a.l-3)||!inCut(b.l)))trim(concrete,pos(a,-12),pos(a,12),7.36,9.4,0x495167)
  }
  if(!chongqing&&!hongkong&&ground(a.x,a.s)>5&&i%12===0&&!nearJunction(a,32))block(up(pos(a),-16),4,15.35,3.1,0x394054,a.h);
 }
 // Vertical city facades. Different window rhythms share a single atlas.
 const glass=texture(1024,1024,(c,w,h)=>{
  const grad=c.createLinearGradient(0,0,0,h);
  grad.addColorStop(0,'#111c32');grad.addColorStop(.6,'#16263c');grad.addColorStop(1,'#080f22');
  c.fillStyle=grad;c.fillRect(0,0,w,h);
  for(let j=0;j<40;j++){
   const warm=rnd()<.28,level=rand(.13,.86);
   for(let i=0;i<64;i++){
    const x=i*16,y=j*25.6;
    c.fillStyle=rnd()<level?(warm?['#ffe3ab','#cc9568','#ffcc8b']:['#91c4ef','#5988b3','#ddf2ff'])[Math.floor(rnd()*3)]:'#1b2d48';
    c.globalAlpha=rand(.38,.96);c.fillRect(x+1,y+2,13,17);
    c.fillStyle='#092440';c.fillRect(x+2,y+11,12,1);
    if(rnd()<.5)c.fillRect(x+rand(1,9),y+2,2,17)
   }
   c.globalAlpha=1;c.fillStyle='#35415b';c.fillRect(0,j*25.6+21,1024,1)
  }
 });
 function facade(a,b,c,d,h,tint,v0=0){
  windows.quad(a,b,c,d,color(tint),v0,v0+h/146,0,a.distanceTo(b)/122)
 }
 function tower(x,s,w,d,h,tint,edge,signature=false){
  const rows=signature?16:1;
  function ring(t){
   const scale=signature?1-.38*sin(t*Math.PI)**.78-.12*t:1;
   const a=w*scale/2,b=d*scale/2,y=-13+t*(h+13),cut=.18;
   return [[-1+cut,-1],[1-cut,-1],[1,-1+cut],[1,1-cut],[1-cut,1],[-1+cut,1],[-1,1-cut],[-1,-1+cut]].map(([u,v])=>P(x+u*a,y,s+v*b))
  }
  let low=ring(0);
  const phase=rnd();
  for(let i=1;i<=rows;i++){
   let high=ring(i/rows);
   for(let k=0;k<8;k++){
    const j=(k+1)%8;
    facade(low[k],low[j],high[j],high[k],(h+13)/rows,k%2?0x849cc4:tint,phase+(i-1)*(h+13)/rows/146);
    if(edge&&i===rows)trim(light,high[k],high[j],signature?-4:-1.6,0,edge);
    if(edge&&(signature||k%2===0)){
     const a=low[k].clone().lerp(low[j],signature?.04:.014),b=high[k].clone().lerp(high[j],signature?.04:.014);
     light.quad(low[k],a,b,high[k],color(edge))
    }
    if(signature&&i>13)trim(light,high[k],high[j],-6.8,-5.9,0xffd487)
   }
   low=high
  }
  if(h>85)rod(low[0],up(low[0],1.5),.65,0xff353e,.5,4,light)
 }
 const ctx={walls,bulbs,light,concrete,windows,trim,lamp,tower,facade,glow};
 if(hongkong)buildHKWorld(ctx);else if(tokyo)buildTokyoWorld(ctx);else if(chongqing)buildCQWorld(ctx);else{
 // Guomao towers, a waisted crown and the cantilevered TV headquarters.
 tower(2400,-54,84,82,243,0xb4c7d8,0xffd293,true);
 tower(2070,-145,64,62,171,0xb4d6ff,0x4ae5ff);
 tower(1945,48,50,62,118,0xffc3b0,0xff9953);
 tower(2020,12,76,78,192,0xd1deff,0x79dcff);
 function girder(a,b,d){
  const dx=b.x-a.x,dy=b.y-a.y,r=hypot(dx,dy),v=new V(-dy/r*d/2,dx/r*d/2,0);
  const z=new V(0,0,17);
  for(let j of [-1,1]){
   const point=(p,k)=>p.clone().addScaledVector(v,k).addScaledVector(z,j);
   const l=point(a,-1),m=point(a,1),n=point(b,1),o=point(b,-1);
   facade(l,m,n,o,r,0x85b9ca);
   for(let i=0;i<10;i++){
    const u=i/10,t=u+.1;
    rod(l.clone().lerp(o,u),m.clone().lerp(n,t),.49,0x8ba7bc,.49,4);
    rod(m.clone().lerp(n,u),l.clone().lerp(o,t),.34,0x536f8d,.34,4)
   }
   const side=(p,k)=>p.clone().addScaledVector(v,j).addScaledVector(z,k);
   facade(side(a,-1),side(a,1),side(b,1),side(b,-1),r,0x778baa);
   rod(l,o,.78,0xa8edff,.78,4,light)
  }
 }
 const tv=P(2332,48,157);
 const tvp=(x,y)=>P(tv.x+x,y,-tv.z);
 girder(tvp(-57,-8),tvp(-37,147),36);girder(tvp(59,-8),tvp(37,124),36);
 girder(tvp(-43,134),tvp(54,106),32);
 // Olympic bowl with a warm inner auditorium and a woven outer frame.
 function bowl(t,y,r=1){return P(207+135*cos(t)*r,2+y*(40+10*cos(2*t)),2210+92*sin(t)*r)}
 for(let i=0;i<116;i++){
  const t=i*TAU/116,u=(i+1)*TAU/116;
  light.quad(bowl(t,0,.71),bowl(u,0,.71),bowl(u,.89,.82),bowl(t,.89,.82),color(i%3?0xd63425:0xb92b26));
  for(let y of [.14,.37,.62,.84])trim(light,bowl(t,y,.75+.1*y),bowl(u,y,.75+.1*y),0,.52,0xff934a);
  for(let j of [-1,1]){
   const angle=j*(.12+.57*sin(i*4)**2);
   const pt=k=>bowl(t+k*angle,k,.87+.13*k);
   for(let n=0;n<4;n++)rod(pt(n/4),pt((n+1)/4),.65,i%3?0xf5dec2:0xd4e3ee,.65,4);
   if(i%2===0)rod(bowl(t,.26,.94),bowl(t+j*.41,.83,1),.39,0xbac6dd,.35,4)
  }
  trim(concrete,bowl(t,0,.88),bowl(u,0,.88),-15,1.9,0x334560);
  trim(light,bowl(t,0,.88),bowl(u,0,.88),1.8,2.2,0xffb94f);
  for(let k of [.41,.86,1])rod(bowl(t,k,.87+.13*k),bowl(u,k,.87+.13*k),.68,0xf0d4b4,.68,4)
 }
 const bridges=[840,2330,5310,6600,9990,12560,14220];
 const vacant=(x,s)=>x>1860&&s> -675&&s<310||abs(x-80)<315&&s>1820;
 for(let d=0;d<L;d+=64){
  const q=sample(d);
  for(const j of [-1,1])for(const radius of [88,226,450,760]){
   const z=j*radius*rand(.85,1.13),a=sample(d+rand(-16,16),main,z);
   if(vacant(a.x,a.s)||cityReserved(a.x,a.s,46))continue;
   if(radius<250&&bridges.some(l=>abs(l-d)<206))continue;
   if(abs(d-4310)<380&&j===1)continue;
   if(radius>300&&rnd()<.46)continue;
   const cbd=d<1900||d>14100;
   const h=rand(22,cbd?174:93)*(radius>250?1.45:1);
   const colors=[0x93bde7,0x879fc9,0xf0c997,0xaaccff,0x8d89ba];
   const edge=[0x36bafc,0xf67198,0xffc577,0x7298ff,0x37e1c6];
   tower(a.x,a.s,rand(29,52),rand(24,46),h,colors[Math.floor(rnd()*5)],rnd()<.34?edge[Math.floor(rnd()*5)]:0)
  }
 }
 // Street-level shops, canopy lights and side roads fill the gaps between towers.
 const trims=[0xff9d52,0x60cdf3,0xff657e,0xffdba2,0x70e2c7];
 function curb(q,z,f,y){
  const a=pos(q,z,f);a.y=y;return a
 }
 for(let d=0;d<L;d+=32){
  const q=sample(d);
  if(d>7440&&d<8550||bridges.some(m=>abs(d-m)<70)||nearJunction(q,96))continue;
  for(const j of [-1,1]){
   const local=(x,z,y)=>curb(q,x*j,z,y);
   const low=d>3850&&d<4600&&j===1;
   const h=low?2.4:rand(5.4,14.6);
   const x=low?34:rand(36,46);
   const a=local(x,-14,-12),b=local(x,14,-12);
   const lit=trims[Math.floor(rnd()*trims.length)];
   facade(a,b,up(b,h+12),up(a,h+12),h+12,0xafc4d6);
   for(const k of [-14,14]){
    const c=local(x,k,-12),e=local(x+11,k,-12);
    facade(c,e,up(e,h+12),up(c,h+12),h+12,0x8c96af)
   }
   concrete.quad(local(x,-14,h),local(x,14,h),local(x+11,14,h),local(x+11,-14,h),color(0x2a364b));
   trim(light,a,b,h+11.62,h+12,lit);
   for(let k=-12;k<13;k+=4)trim(light,local(x-.15,k,0),local(x-.15,k+2.6,0),.41,1.14,0xffde9e);
   const pole=local(24,0,0);
   rod(up(pole,-12),up(pole,5.8),.08,0x445165,.074,4);
   trim(bulbs,local(24,-.5,5.8),local(24,.5,5.8),-.2,.07,0xffd788);
   glow(up(pole,5.8),4.7,4.7,0xffbc79,q)
  }
 }
 // Bridges cross at different levels. Piers never intrude into the main deck.
 function overpass(l){
  const q=sample(l),base=ground(q.x,q.s);
  function at(u,z,h){
   return P(q.x+cos(q.h)*u+sin(q.h)*z,base+h,q.s-sin(q.h)*u+cos(q.h)*z)
  }
  if(nearJunction(q,235))return;
  cityBridgeSites.push(l);
  for(let tier=0;tier<2;tier++){
   const points=[];
   for(let i=0;i<=60;i++){
    const u=i*6-180,t=i/60;
    const z=tier?-62+u*.48+55*sin(t*3):.06*u+26*cos(t*6);
    const h=(tier?19:10.5)+1.8*cos(t*5);
    points.push([at(u,z-6,h),at(u,z+6,h)]);
    if(i%6===0&&abs(u)>30){
     const pillar=at(u,z,h-1.6);
     block(up(pillar,-48),2.7,48,4.2,0x374357,q.h);
     block(up(pillar,-2),3,2,11,0x4f5b71,q.h)
    }
   }
   for(let i=1;i<points.length;i++){
    const [a,b]=points[i-1],[c,d]=points[i];
    concrete.quad(up(a,-1.6),up(b,-1.6),up(d,-1.6),up(c,-1.6),color(0x18243a));
    for(const [x,y] of [[a,c],[b,d]]){
     trim(concrete,x,y,-1.6,.83,0x38435a);
     trim(light,x,y,-.57,-.24,tier?0xf1a24c:0x3097e4);
     trim(light,x,y,.66,.8,0x94eaff)
    }
   }
  }
 }
 bridges.forEach(overpass);
 function signs(d,title,en,index){
  const q=sample(d);
  if(nearJunction(q,36))return;
  const board=texture(1024,192,(c,w,h)=>{
   c.fillStyle='#005c68';c.fillRect(0,0,w,h);c.strokeStyle='#ccf7ee';c.lineWidth=5;c.strokeRect(5,5,w-10,h-10);
   c.fillStyle='#f6fff9';c.textAlign='center';c.font='bold 78px Microsoft YaHei';c.fillText(title,526,91,548);
   c.font='bold 35px Arial';c.fillText(en,526,149);
   c.fillStyle='#ffdb65';c.fillRect(29,30,168,65);c.fillStyle='#102338';c.font='900 41px Microsoft YaHei';c.fillText('三环路',113,78);
   c.fillStyle='#fff';c.font='bold 94px Arial';c.fillText('↑',877,121);c.fillText('↑',950,121);
   c.font='bold 29px Arial';c.fillText('G '+String(index+1).padStart(2,'0'),112,148)
  });
  for(const j of [-1,1])rod(pos(q,12*j),pos(q,12*j,0,9.8),.16,0x6c7994);
  rod(pos(q,-12,0,8.5),pos(q,12,0,8.5),.28,0x526082);
  const o=mesh(new THREE.PlaneGeometry(15,2.81),basic(0xffffff,{map:board}));
  o.position.copy(pos(q,0,-.44,8.5));o.rotation.y=-q.h;
 }
 districts.forEach(([l,title,en],i)=>signs((l+L-245)%L,title,en,i));
 }
 buildStreets(ctx);
 // Base of the city below the open cut, never at bridge height.
 const floor=mesh(new THREE.PlaneGeometry(8000,8000),basic(0x141b28));
 floor.rotation.x=-Math.PI/2;floor.position.y=chongqing||hongkong?-85:-12;floor.material.userData.flat=true;
 function finish(batch,material,name,range=1200){
  if(!batch.xyz.length)return;
  material.userData.detailRange=hongkong&&range>=1200?2750:range;
  batch.finish(material).name=name
 }
 const vertex=()=>basic(0xffffff,{vertexColors:true});
 const bed=vertex();bed.userData.flat=true;
 finish(turf,bed,'terrain');
 finish(paving,citySurface(shaded(basic(0xffffff,{map:asphalt,vertexColors:true}),paving)),'ring-road');
 const paint=vertex();paint.userData.flat=true;
 finish(lines,paint,'lane-markings',800);
 const panel=texture(512,512,(c,w,h)=>{
  const tone=c.createLinearGradient(0,0,0,h);
  for(const [t,co] of [[0,'#79797e'],[.18,'#e5e6ef'],[.5,'#adaebb'],[1,'#70727b']])tone.addColorStop(t,co);
  c.fillStyle=tone;c.fillRect(0,0,w,h);
  for(let i=0;i<14000;i++){
   c.fillStyle=i%2?'#fff2':'#0002';c.fillRect(rand(0,w),rand(0,h),1.8,1.6)
  }
  c.fillStyle='#42454e';c.fillRect(0,0,w,2);c.fillRect(0,0,3,h);
  for(let y=40;y<h;y+=98)for(let x of [16,496])c.fillRect(x,y,4,4)
 });
 finish(walls,basic(0xffffff,{map:panel,vertexColors:true}),'ring-barriers');
 finish(windows,skylineGlass(basic(0xffffff,{map:glass,vertexColors:true})),mapId+'-skyline',1820);
 finish(concrete,vertex(),'grade-separations');
 finish(env,vertex(),'piers-and-streetlights');
 finish(light,basic(0xffffff,{vertexColors:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),'city-lights');
 streetHalos.map=halo;
 finish(bulbs,streetBulbs,'street-bulbs');
 finish(beams,streetHalos,'halos',670);
 if(tunnelHalos.xyz.length)finish(tunnelHalos,streetHalos.clone(),'tunnel-halos',670)
}
// Same-lane commuters share a cruising speed. Slow down behind a stopped player.
function commuter(i){
 if(hongkong&&i%4===0)return hkTaxi();
 if(chongqing||leftTraffic)return cqCommuter(i)
 const car=new THREE.Group(),suv=i%3===2;
 const shade=mesh(new THREE.PlaneGeometry(2.9,5.7),carShadow,car);
 shade.rotation.x=-Math.PI/2;shade.position.y=.018;
 const paint=new THREE.MeshPhongMaterial({color:[0xd4d6d4,0x206a9c,0xdf8c21,0x926366,0x858b93][i%5],envMap:probeRT.texture,reflectivity:.23});
 const glass=basic(0x33426b,{envMap:probeRT.texture,reflectivity:.81});
 const rubber=basic(0x080b14),red=basic(0xff1d16),white=basic(0xd5ffff);
 const body=(mat,x,y,z,w,h,d)=>box(car,mat,x,y,z,w,h,d);
 const roof=suv?1.68:1.42;
 body(paint,0,.63,0,1.88,.7,4.55);
 body(glass,0,(.93+roof)/2,suv?.35:.17,1.72,roof-.93,suv?3.54:2.7);
 body(paint,0,roof,.27,1.69,.09,suv?3.22:2.36);
 body(rubber,0,.33,2.25,1.82,.11,.13);
 body(white,0,.62,2.282,.41,.13,.02);
 for(const j of [-1,1]){
  body(red,.69*j,.82,2.28,.43,.15,.045);
  body(white,.7*j,.8,-2.28,.42,.15,.045);
  body(rubber,.86*j,1.17,.15,.06,.51,.12);
  for(const z of [-1.46,1.46]){
   const tire=mesh(new THREE.CylinderGeometry(.334,.334,.22,12),rubber,car);
   tire.rotation.z=Math.PI/2;tire.position.set(.88*j,.34,z)
  }
 }
 car.rotation.order='YXZ';scene.add(car);
 return car
}
const commuterPool=[];
function resetTraffic(){
 traffic.length=0;
 const count=[18,36,60][cityDensity],cityCount=[24,60,105][cityDensity];
 for(let i=0;i<count+cityCount;i++){
  const a=commuterPool[i]??={root:commuter(i)};
  traffic.push(a);
  a.road=i<count?(i%2?reverseRing:main):cityLinks[(i-count)%cityLinks.length];
  if(i<count){
   a.l=[44,102][i]??i*L/count;
   a.lane=hongkong?[-2,-6,-6,-2][i%4]:tokyo?[-1.625,-4.875,-4.875,-1.625][i%4]:[2,6,6,2][i%4];a.v=a.cruise=[19,26,16,23][i%4]
  }else{
   const k=i-count;
   const slot=k%cityLinks.length,n=Math.ceil((cityCount-slot)/cityLinks.length);
   a.l=((Math.floor(k/cityLinks.length)+(.31+slot*.618)%1)*a.road.len/n)%a.road.len;
   a.lane=hongkong?-2.65:tokyo?-1.55:2.65;a.v=a.cruise=13+i%6
  }
  a.q=sample(a.l,a.road,a.lane);a.root.visible=false
 }
 for(const a of commuterPool.slice(traffic.length))a.root.visible=false
}
function moveTraffic(dt){
 if(racing())return;
 // One longitudinal queue per lane, plus a local spatial grid for merges.
 const grid=new Map();
 for(const a of traffic){
  const k=urbanCell(a.q.x,a.q.s);
  if(!grid.has(k))grid.set(k,[]);
  grid.get(k).push(a)
 }
 for(const a of traffic){
  const c=cos(a.q.h),s=sin(a.q.h);
  let goal=min(a.cruise,cityPace(a.road,a.l))*(1-.32*vista.rain);
  const follow=(b,v)=>{
   if(abs((a.q.lift||0)-(b.lift||0))>2)return;
   const dx=b.x-a.q.x,ds=b.s-a.q.s,gap=dx*s+ds*c;
   if(gap<=0||gap>48||abs(dx*c-ds*s)>2.16)return;
   goal=min(goal,max(0,(gap-6)*.66+min(v,max(0,gap-8))))
  };
  follow(p,max(0,p.v*cos(p.h-a.q.h)));
  for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
   const cell=grid.get(urbanCell(a.q.x+48*u,a.q.s+48*v));
   if(cell)for(const b of cell)if(b!==a&&cos(b.q.h-a.q.h)>.1)follow(b.q,b.v)
  }
  if(a.road!==main&&a.road!==reverseRing)for(const j of junctions)if(j.signal){
   const x=j.x-a.q.x,z=j.s-a.q.s,d=x*s+z*c;
   if(d>17&&d<82&&abs(x*c-z*s)<12&&!signalGreen(j,abs(c)>.71))
    goal=min(goal,max(0,(d-22)*.62))
  }
  a.v+=clamp(goal-a.v,-12*dt,3*dt);
  a.l=(a.l+a.v*dt)%a.road.len;a.q=sample(a.l,a.road,a.lane);
  const dx=p.x-a.q.x,ds=p.s-a.q.s;
  if(abs(dx)<11&&abs(ds)<11)skills.observe(p,a,a.q,1.97,4.66);
  if(abs(dx)>6||abs(ds)>6||abs((a.q.lift||0)-(p.lift||0))>2)continue;
  const x=dx*cos(a.q.h)-ds*sin(a.q.h),z=dx*sin(a.q.h)+ds*cos(a.q.h);
  if(abs(x)>=1.97||abs(z)>=4.66)continue;
  p.contact=true;
  if(1.97-abs(x)<4.66-abs(z)){
   const push=Math.sign(x||1)*(1.98-abs(x));
   p.x+=push*cos(a.q.h);p.s-=push*sin(a.q.h);p.side*=.6;p.v*=.96
  }else if(z>=0){
   a.v=0;a.l=(a.l-(4.67-z)+a.road.len)%a.road.len;a.q=sample(a.l,a.road,a.lane)
  }else{
   const push=-4.67-z;
   p.x+=push*sin(a.q.h);p.s+=push*cos(a.q.h);p.v=min(p.v,a.v*.95)
  }
 }
}
// Keep following vehicles from covering the player in the two chase cameras.
// Physics and traffic queues are unchanged when a car is between the camera and player.
function cityCarVisible(q,range){
 const x=q.x-p.x,s=q.s-p.s;
 if(hypot(x,s)>range)return false;
 if(camMode>=2||abs((p.lift||0)-(q.lift||0))>3)return true;
 const h=camHeading+glance,back=-x*sin(h)-s*cos(h);
 return back<1.8||back>(camMode===1?14:11)||abs(x*cos(h)-s*sin(h))>2.1
}
function cityFrame(){
 cityHead.value.set(p.x,-p.s,sin(p.h),-cos(p.h));
 if(chongqing)cqTailLights();
 const q=cityMatch(p.x,p.s,p.lift||0),id=q?.street||0;
 let name=avenues[id].title;
 if(hongkong)name=hkRegion(q||p);else if(tokyo){
  const spots=[['新宿',-1120,750],['涩谷',-1080,-280],['皇居',-300,410],['东京站',260,470],['银座',650,220],['上野',760,970],['浅草',1170,1070],['晴空塔',1060,1430],['芝浦',1000,-680],['台场',1810,-850]];
  let nearestSpot=spots[0],distance=Infinity;
  for(const spot of spots){const d=hypot(p.x-spot[1],p.s-spot[2]);if(d<distance){distance=d;nearestSpot=spot}}
  if(distance<560)name=nearestSpot[0]+' · '+name
 }else if(chongqing)name=cqRegion(q||p);else{
 if(!id){
  const d=((q?.l||0)+190)%L;
  for(const [at,title] of districts)if(d>=at)name=title
 }
 if(id===6&&p.s>1880)name='奥林匹克公园';
 if(id===1&&abs(p.x)<330)name='天安门 · 长安街';
 if(id===7&&p.lift>1)name+='  +'+Math.round(p.lift)+' m';
 }
 if(racing()&&cityEvent){
  const route=cityEvents[cityEvent].route,near=cityProgress();
  const cue=route.turns.find(t=>t.l>near.l-12&&t.l<near.l+325);
  if(!near.p||near.d>21)name+='　偏离路线 · R 复位';
  else if(cue)name+='　'+(cue.side==='右转'?'↱':'↰')+' '+cue.side+' '+Math.max(0,Math.round(cue.l-near.l))+' m　'+cue.name
 }
 $('region').textContent='◆  '+name;
 for(const {j,north,face,red} of citySignals){
  const green=racing()||signalGreen(j,north);
  face.material.color.setHex(red===green?0x23303a:green?0x38ff99:0xff3923)
 }
 for(const {root,q} of traffic){
  root.visible=!racing()&&cityCarVisible(q,330);
  if(!root.visible)continue;
  root.position.copy(pos(q,0,0,.08));root.rotation.y=-q.h;
  root.rotation.x=atan2(pos(q,0,2).y-pos(q,0,-2).y,4)
 }
}
if(cityMode)buildCity();
