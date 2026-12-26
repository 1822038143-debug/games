'use strict';
function cqSigns(board){
 for(const [id,x,s,name,en,reverse] of [
 [0,0,-825,'东水门大桥　↑ 江北嘴','DONGSHUIMEN  /  JIANGBEI'],
 [0,0,-315,'渝中隧道　↑ 千厮门','YUZHONG TUNNEL  /  410 m'],
 [0,0,285,'千厮门大桥　↑ 江北嘴','QIANSIMEN BRIDGE'],
 [0,0,887,'北滨路 ↑　朝天门大桥 →','BEIBIN RD  /  CHAOTIANMEN'],
 [0,-2070,560,'← 洪崖洞　↑ 两路口','HONGYADONG  /  LIANG LUKOU'],
 [0,-2070,116,'← 解放碑　↑ 南岸','JIEFANGBEI  /  NAN AN'],
 [0,-1200,-1512,'南滨路 ↑　南山 →','NANBIN RD  /  NANSHAN'],
 [1,-514,260,'洪崖洞　↑ 朝天门','HONGYADONG  /  CHAOTIANMEN'],
 [4,1510,905,'朝天门大桥　↑ 南岸','CHAOTIANMEN BRIDGE'],
 [5,-1044,-1640,'南山盘山路　连续弯道','NANSHAN  /  WINDING ROAD'],
 [0,0,810,'千厮门大桥　↑ 渝中','QIANSIMEN  /  YUZHONG',1],
 [0,0,309,'渝中隧道　↑ 南岸','YUZHONG TUNNEL',1]
 ]){
  const q=stationOn(avenues[id],x,s);if(reverse)q.h+=Math.PI;
  board(q,name,en,id===5?0x95531b:0x105462)
 }
}
function buildCQWorld(ctx){
 const {light,concrete,trim,tower,facade,glow}=ctx;
 cqRivers(ctx);cqBridges(ctx);cqDowntown(ctx);cqHills(ctx);
 // Bridge foundations and cantilever caps. Keep piers clear of lower roads.
 for(const a of avenues)for(let i=6;i<a.length;i+=19){
  const q=a[i],b=cqBanks(q.x);
  if(cqTunnel(q)||nearJunction(q,20)||cityMatch(q.x,q.s,0,q.street)?.edge<12)continue;
  if((q.s>b[0]&&q.s<b[1]||q.s>b[2]&&q.s<b[3])&&abs(q.x)<1600)continue;
  const base=pos(q);
  block(up(base,-base.y-17),4.5,base.y+14.6,4,0x434761,q.h);
  block(up(base,-2.5),20,1.65,4,0x525e75,q.h)
 }
}

// The same four bank coordinates drive the 3D quays, building setbacks and maps.
function cqRivers({concrete,light,trim}){
 const water=basic(0xffffff);
 water.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,{cityLight,rainTime});
  sh.vertexShader='varying vec3 river;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nriver=(modelMatrix*vec4(position,1.)).xyz;');
  sh.fragmentShader='varying vec3 river; uniform float cityLight, rainTime;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
    vec2 v=river.xz-cameraPosition.xz;
    float dist=length(v), angle=atan(v.y,v.x);
    float ripple=sin(river.z*2.8+rainTime*1.8+sin(0.57*river.x))+sin(river.x*0.43+river.z*1.42-rainTime);
    float cell=(angle+0.013*ripple)*33.;
    float seed=fract(sin(floor(cell)*9.54)*4262.72);
    float strip=pow(1.-abs(fract(cell)*2.-1.),2.)*(.04+.96*step(.59,seed));
    vec3 tint=mix(vec3(.07,.64,.98),vec3(1.,.43,.09),step(.78,seed));
    outgoingLight=mix(vec3(.07,.21,.29),vec3(.006,.021,.066),cityLight)*(1.+.18*ripple)
       +tint*strip*(.32+.12*ripple)*cityLight*smoothstep(20.,160.,dist);
    #include <opaque_fragment>`)
 };
 const surface=mesh(new THREE.PlaneGeometry(9600,9600),water);
 surface.position.y=-14;surface.rotation.x=-Math.PI/2;
 function quay(x,i){
  const s=cqBanks(x)[i];
  return P(x,ground(x,s)-7,s)
 }
 for(let x=-4000;x<4000;x+=40){
  for(const [south,north] of [[-1,0],[1,2],[3,4]]){
   if(south===1&&x>=1000)continue;
   function pt(u,t){
    const s=mix(south<0?-4400:cqBanks(u)[south],north>3?4400:cqBanks(u)[north],t);
    return P(u,ground(u,s)-7,s)
   }
   const n=south===1?14:34;
   for(let k=0;k<n;k++)turf.quad(pt(x,k/n),pt(x+40,k/n),pt(x+40,(k+1)/n),pt(x,(k+1)/n),color(south===1?0x222433:0x172a2c))
  }
  for(let i=0;i<4;i++){
   if(x>=1000&&(i===1||i===2))continue;
   const a=quay(x,i),b=quay(x+40,i);
   trim(turf,a,b,-70,0,0x343348);trim(light,a,b,-1.1,-.35,i<2?0xffb04a:0x57cce6);
   trim(light,a,b,-3,-2.83,0xffc381);
   // Stepped embankments with warm pools of light above the waterline.
   const dir=i%2?-1:1,lo=a.clone().add(P(0,0,dir*2)),hi=b.clone().add(P(0,0,dir*2));
   for(const h of [-6,-13,-20,-27]){
    trim(concrete,lo,hi,h,h+2.4,0x141c32);
    trim(light,lo,hi,h-.36,h,i%2?0xffc26c:0x58b5ce)
   }
   for(let k=0;k<4;k++){
    const t=lo.clone().lerp(hi,k/4);
    const foot=P(t.x,-14,t.z*-1);
    rod(foot,t,.65,0x465269,.65,4);
    rod(up(t,-4.7),up(t,-1.35),.74,0xffb55b,.74,4,light)
   }
  }
 }
 // Cruise boats, with three illuminated promenade decks.
 for(const [x,i] of [[215,0],[-390,2],[687,2],[1185,0],[-1120,0],[-1530,2]]){
  const b=cqBanks(x),s=(b[i]+b[i+1])/2;
  block(P(x,-14,s),54,3,13,0x19253c);
  for(let n=0;n<3;n++){
   const y=-11+3*n,w=49-6*n;
   block(P(x,y,s),w,3,11,0xffc995);block(P(x,y+.5,s),w+.1,1.8,11.2,0x294868);
   block(P(x,y+2.5,s),w+1,.44,12,0xffa835);
   for(let k=-w/2;k<w/2;k+=3)block(P(x+k,y,s),.4,3,11.5,0xffecad)
  }
 }
}
function cqBridges({light,trim}){
 const beam=(a,b,r,c)=>rod(a,b,r,c,r,6,light);
 // Twin spindle legs and two fans of stays. Leave the centre clear for the chase camera.
 function pylon(s,height,span){
  const y=ground(0,s),red=0xff4821;
  for(const j of [-1,1]){
   const point=(w,h,d=0)=>P(j*w,y+h,s+d);
   const profile=[[7,-y-17],[16,-7],[17,4],[19,height*.27],[16,height*.51],[6,height*.77],[1,height*.85],[0,height]];
   for(let i=1;i<profile.length;i++){
    const [w,h]=profile[i-1],[v,k]=profile[i];
    beam(point(w,h),point(v,k),i===1?4:3.35,red);
    for(const dir of [-1,1]){
     beam(point(w,h,3.05*dir),point(v,k,3.05*dir),.39,0xffb83f);
     beam(point(w-1.55,h,2.8*dir),point(v-1.55,k,2.8*dir),.23,0xff7934)
    }
   }
   for(let k=1;k<=15;k++)for(const dir of [-1,1]){
    const t=k/15,d=s+dir*(24+(span-24)*t);
    const a=point(2,height*(.59+.39*t)),b=P(j*13.5,ground(0,d)+.35,d);
    beam(a,b,.145,k%3?0xffcb87:0xfff0c4)
   }
  }
  beam(P(0,y+height,s),P(0,y+height+2,s),.84,0xff3434)
 }
 pylon(-680,103,156);pylon(-390,103,156);pylon(525,137,237);
 // Twin tied steel arches over the confluence.
 const X=1510;
 function arch(j,i,h=0){
  const t=i/36,s=-118+t*878;
  const axis=stationOn(avenues[4],X,s);
  return P(axis.x+17*j,ground(axis.x,s)+5+146*4*t*(1-t)+h,s)
 }
 for(let j of [-1,1])for(let i=0;i<36;i++){
  for(const h of [0,10])beam(arch(j,i,h),arch(j,i+1,h),1.78,0xff5427);
  beam(arch(j,i,i%2?0:10),arch(j,i+1,i%2?10:0),.72,0xe94122);
  const a=arch(j,i);
  beam(a,P(a.x,ground(a.x,-a.z)-2,-a.z),.31,0xffc881);
  if(i>0&&i%2===0)beam(arch(-1,i,9),arch(1,i,9),.85,0xdf3919)
 }
 for(const road of [main,avenues[4]])for(const q of road){
  if(!q.next||!(abs(q.x)<5&&abs(q.s)>209&&abs(q.s)<865||abs(q.x-X)<11&&abs(q.s-320)<485))continue;
  for(const j of [-1,1]){
   const a=pos(q,j*13),b=pos(q.next,j*13);
   trim(light,a,b,-3,.26,0xa42e23);trim(light,a,b,-.8,-.26,0xffaa40)
  }
 }
}

function cqDowntown({concrete,light,trim,tower,facade,glow}){
 const accents=[0xffaa4a,0x47eaff,0xff5667,0x9194ff,0xffdf88,0xe660ae];
 for(let x=-2580;x<2330;x+=77)for(let s=-2040;s<2420;s+=77){
  const u=x+rand(-9,9),v=s+rand(-9,9),[a,b,c,d]=cqBanks(u);
  if(v>a-42&&v<b+42||v>c-42&&v<d+42||cityReserved(u,v,38))continue;
  if(v< -1180&&u> -1350||u< -60&&u> -490&&v>130&&v<390||u>615&&v<300&&v> -180||
   abs(u+700)<70&&abs(v+43)<80||u>70&&u<360&&v>670&&v<956)continue;
  const core=(v>b&&v<c||v>d&&v<1350)&&abs(u)<1180;
  if(rnd()>(core?.91:.53))continue;
  const h=rand(52,core?242:133)*(rnd()<.13?1.42:1);
  tower(u,v,rand(31,55),rand(32,54),h,rnd()<.3?0xffd6aa:0x9bc4f3,rnd()<.52?accents[Math.floor(rnd()*6)]:0)
 }
 // Raffles City: bowed sails with a bright glazed sky corridor along their crowns.
 for(let i=-2;i<=2;i++){
  const s=48+i*30,h=i===0?292:abs(i)===1?256:224;
  const at=(k,j,t)=>P(712+18*k+47*t*t,6+(h-6)*t,s+12*j);
  for(let k=0;k<14;k++){
   const lo=k/14,hi=(k+1)/14;
   for(const j of [-1,1]){
    facade(at(-1,j,lo),at(1,j,lo),at(1,j,hi),at(-1,j,hi),h/14,0xe0e9fa);
    facade(at(j,-1,lo),at(j,1,lo),at(j,1,hi),at(j,-1,hi),h/14,0x97c7e2);
    for(let n of [-1,1])rod(at(n,j,lo),at(n,j,hi),1.3,0xffefbf,1.3,4,light)
   }
  }
 }
 block(P(740,195,48),54,15,198,0x488da9);
 for(let j of [-1,1])trim(light,P(740+j*27.2,195,-51),P(740+j*27.2,195,147),0,2.8,0xffcf76);
 for(let t=-50;t<147;t+=7)block(P(740,197,t),55,14,.92,0xbffbff);
 // Hongya stilt houses. Recess each upper floor, then sweep up the eaves at both ends.
 for(let i=0;i<10;i++){
  const x=-389+32*i,s=310-.28*(x+389),y0=32;
  const levels=5+Math.round(2*cos(i*1.58))+i%2;
  block(P(x,-12,s),31.5,44,30,0x422631);
  for(let k=0;k<levels;k++){
   const y=y0+9*k,z=s+k*2.35;
   block(P(x,y,z),30.6,8.8,22,0x7e391f);
   for(const j of [-1,1]){
    const face=z+j*11.14;
    const side=(u,v)=>P(x+j*15.44,y+v,z+u);
    trim(light,side(-10,0),side(10,0),2.2,6.5,0xff9b2b);
    for(let n=-10;n<=10;n+=2)block(side(n,1),.48,6.6,.35,0x59261b);
    for(let v of [1,6.4])trim(light,side(-11.5,0),side(11.5,0),v,v+.43,0xffdc71);
    for(const n of [-1,1]){
     const edge=P(x+j*16.8,y+7,z+n*14),ridge=P(x+j*16.8,y+11,z);
     concrete.quad(edge,ridge,up(ridge,-1.3),up(edge,-1.3),color(0x5b2a22));
     rod(edge,ridge,.32,0xffce55,.32,5,light)
    }
    trim(light,P(x-15,y,face),P(x+15,y,face),1.7,6.72,0xffac38);
    for(let n=-14;n<=14;n+=3.5)block(P(x+n,y,face),.64,7.4,.58,0x62241c);
    for(const t of [1,5.6,7])trim(light,P(x-15,y,face+j*.4),P(x+15,y,face+j*.4),t,t+.29,0xffea8b);
    const roof=u=>P(x+u*16,y+7+2.4*u**6,z+j*15);
    for(let n=-4;n<4;n++){
     const a=roof(n/4),b=roof((n+1)/4);
     concrete.quad(a,b,P(b.x,y+11,z),P(a.x,y+11,z),color(0x482535));
     trim(light,a,b,-.52,.18,0xffcf4d)
    }
    for(const dir of [-1,1]){
     const q=P(x+dir*13,y+4.5,z+j*13);
     rod(up(q,-1.6),up(q,1.6),1.14,0xff3912,1.14,8,light);
     glow(q,9,9,0xff7619,{h:0})
    }
   }
  }
 }
 // The liberation monument and four clock faces.
 const cx=-705,cs=-34;
 for(const [y,w,h] of [[-8,23,57],[49,18,7],[56,11,31],[87,14,14],[101,9,7],[108,4,7]]){
  block(P(cx,y,cs),w,h,w,0xe5c899);block(P(cx,y+h-1,cs),w+1.5,1,w+1.5,0xffd966)
 }
 const clockFace=texture(256,256,c=>{
  c.fillStyle='#ffefb4';c.fillRect(0,0,256,256);c.translate(128,128);c.fillStyle='#3a2927';
  for(let i=0;i<12;i++){c.fillRect(-4,-121,8,20);c.rotate(TAU/12)}
  c.rotate(-1.05);c.fillRect(-6,-67,12,72);c.rotate(2.1);c.fillRect(-4,-92,8,99)
 });
 for(let i=0;i<4;i++){
  const m=mesh(new THREE.CircleGeometry(5.9,32),basic(0xffffff,{map:clockFace}));
  m.rotation.y=i*TAU/4;m.position.copy(P(cx+7.14*sin(m.rotation.y),94,cs-7.14*cos(m.rotation.y)))
 }
 // Faceted opera house facing Qiansimen.
 for(let i=0;i<6;i++){
  const u=129+31*i,h=67+28*sin(i*.9);
  const a=P(u,9,770),b=P(u+32,9,770),c=P(u+32,h+8,802),d=P(u-15,h,790);
  for(const [v,w] of [[a,b],[b,c],[c,d],[d,a]])rod(v,w,.55,0x82ffe5,.55,5,light);
  concrete.quad(a,b,c,d,color(i%2?0x459f9f:0x347995));
  concrete.quad(d,c,up(b,117),up(a,119),color(0x73bcbe));
  for(let k=0;k<=6;k++){
   const f=k/6,g=a.clone().lerp(d,f),h=b.clone().lerp(c,f);
   rod(g,h,.25,0x92ffea,.25,4,light);
   rod(a.clone().lerp(b,f),d.clone().lerp(c,f),.32,0x195568,.32,4)
  }
  block(P(u,1,851),33,h,97,0x3e7f90)
 }
 // Cable cars between the peninsula and the south bank.
 for(const j of [-1,1]){
  const point=t=>P(296+11*j,140-47*4*t*(1-t),-100-830*t);
  for(let n=0;n<36;n++)rod(point(n/36),point((n+1)/36),.14,0xaebad1,.14,4);
  const a=point(j<0?.34:.66);
  rod(a,up(a,-5),.32,0xaaaaba);block(up(a,-11),5.2,6,10.8,0xff4226);
  block(up(a,-9),5.36,3.33,11,0xffecb3);
  for(let i=-4;i<=4;i+=2)block(up(a,-9).add(P(0,0,i)),5.5,3.5,.15,0x302436)
 }
}
function cqHills({concrete,light,trim}){
 // Ridges around the basin, with closer wooded retaining slopes beside the switchbacks.
 const ring=(i,k)=>{
  const a=TAU*i/220,r=2950+k*237+94*sin(7*a)+70*cos(11*a);
  return P(r*cos(a),-45+k*(148+44*sin(a*19)+38*sin(a*8)+23*sin(a*35)),r*sin(a))
 };
 for(let k=0;k<4;k++)for(let i=0;i<220;i++){
  turf.quad(ring(i,k),ring(i+1,k),ring(i+1,k+1),ring(i,k+1),color(k<2?0x102d37:0x203448))
 }
 const hill=avenues[5];
 for(let i=0;i<hill.length-1;i++){
  const a=hill[i],b=a.next;
  for(const j of [-1,1]){
   const at=(q,z,h)=>pos(q,j*z,0,h);
   const peak=q=>j===1?mix(-7,min(24,q.lift)*(.48+.39*sin(q.l/66)),clamp((min(q.l,hill.len-q.l)-65)/70,0,1)):-6;
   turf.quad(at(a,10,-1),at(b,10,-1),at(b,35,peak(b)),at(a,35,peak(a)),color(0x233630));
   turf.quad(at(a,35,peak(a)),at(b,35,peak(b)),at(b,70,-b.lift-12),at(a,70,-a.lift-12),color(0x1d302c));
   if(i%3===0&&a.lift>1&&(j>0||i%12===0)){
    const foot=at(a,32,peak(a)-3),h=rand(7,16);
    rod(foot,up(foot,h),4.5,0x205043,.1,6);
    rod(up(foot,h*.45),up(foot,h+4),3.4,0x295d50,.1,6)
   }
   if(i%4===0&&abs(delta(b.h-a.h))>.028&&j*(b.h-a.h)<0){
    const front=(x,y)=>pos(a,j*11.6+x,0,y);
    concrete.quad(front(-1,1),front(1,1),front(1,2.6),front(-1,2.6),color(0x141e2c));
    for(let n of [-1,1])rod(front(j*.45,1.8+n*.7),front(-j*.51,1.8),.19,0xffc744,.19,4,light)
   }
  }
 }
}

// Traffic shares geometry and paint across ten variants, including the lamps.
const cqFleet = [];
function cqCommuter(index) {
 const variant = index % 10;
 if (!cqFleet[variant]) {
  const car = new THREE.Group(), suv = variant >= 5;
  const tint = [0xe3e7ef,0x23679a,0xe6a627,0x9e3041,0x838996][variant%5];
  const paint = new THREE.MeshPhongMaterial({color:tint,envMap:probeRT.texture,reflectivity:.27});
  const glass = basic(0x142233,{envMap:probeRT.texture,reflectivity:.45});
  const roof = suv ? 1.68 : 1.42;
  const top = suv ? 1.53 : 1.04;
  rounded(car,paint,0,.62,0,1.89,.68,4.55,.19);
  rounded(car,paint,0,roof,.24,1.49,.095,top*2,.04);
  const section = (z,width,height) => [
   [-width,.89,z],[-width+.11,height,z],[width-.11,height,z],[width,.89,z]
  ];
  skin(car,glass,[section(-1.49,.87,.94),section(.24-top,.84,roof),
   section(.24+top,.84,roof),section(2,.86,.94)]).material.side=THREE.DoubleSide;
  box(car,black,0,.44,2.25,1.68,.14,.035);
  box(car,black,0,.54,-2.26,1.41,.2,.035);
  box(car,ledWhite,0,.6,2.28,.4,.105,.016);
  box(car,lensRed,0,.82,2.266,1.65,.086,.04);
  for(const side of [-1,1]){
   box(car,scarlet,side*.62,.84,2.29,.49,.057,.035);
   box(car,scarlet,side*.821,.79,2.284,.065,.135,.03);
   box(car,ledWhite,side*.647,.78,-2.268,.46,.064,.035);
   box(car,paint,side*.79,(roof+.89)/2,.13,.116,roof-.89,.12);
   box(car,paint,side*.94,1.01,-.82,.21,.11,.16);
   for(const z of [-1.44,1.44]){
    const wheel=mesh(new THREE.CylinderGeometry(.344,.344,.21,16),black,car);
    wheel.rotation.z=Math.PI/2;wheel.position.set(side*.87,.344,z);
    const rim=mesh(new THREE.CylinderGeometry(.218,.218,.021,12),satin,car);
    rim.rotation.z=Math.PI/2;rim.position.set(side*.976,.344,z)
   }
  }
  weldGroup(car);
  const shade=mesh(new THREE.PlaneGeometry(2.9,5.7),carShadow,car);
  shade.rotation.x=-Math.PI/2;shade.position.y=.018;
  cqFleet[variant]=car
 }
 const copy=cqFleet[variant].clone();
 copy.rotation.order='YXZ';
 scene.add(copy);
 return copy
}
