'use strict';
// All signage and buildings are drawn locally. No map tiles or photo textures.
function hkSigns(board){
 for(const [street,x,s,back,zh,en] of [
  [0,-640,570,0,'西九龍　↑　西區海底隧道','WEST KOWLOON    /    WESTERN HARBOUR CROSSING'],
  [0,-2048,939,0,'西區海底隧道　　香港島','WESTERN HARBOUR CROSSING   /   HK ISLAND'],
  [0,-2020,-904,1,'西區海底隧道　　九龍','WESTERN HARBOUR CROSSING   /   KOWLOON'],
  [0,-1030,-655,0,'中環　　灣仔　↑','CENTRAL     /     WAN CHAI'],
  [0,758,-695,0,'銅鑼灣　　紅磡　↑','CAUSEWAY BAY     /     HUNG HOM'],
  [0,1810,-912,0,'海底隧道　　九龍','CROSS-HARBOUR TUNNEL    /    KOWLOON'],
  [0,1810,927,1,'海底隧道　　香港島','CROSS-HARBOUR TUNNEL    /    HK ISLAND'],
  [0,1250,1210,0,'尖沙咀　　天星碼頭　↑','TSIM SHA TSUI    /    STAR FERRY'],
  [1,-140,1130,0,'佐敦　↑　旺角','JORDAN     /     MONG KOK'],
  [1,-140,1700,1,'尖沙咀　　梳士巴利道','TSIM SHA TSUI    /    SALISBURY ROAD'],
  [3,-940,1520,0,'油麻地　↑','YAU MA TEI'],
  [4,-515,-1040,1,'山頂　　上環　↑','THE PEAK     /     SHEUNG WAN'],
  [5,-1110,-1230,0,'山頂道　　連續彎路','PEAK ROAD   /   BENDS AHEAD']
 ]){
  const a=avenues[street],q=sample(stationOn(a,x,s).l,a);
  if(back)q.h+=Math.PI;
  board(q,zh,en,street===5?0x74442c:street?0x155594:0x126351)
 }
}
function buildHKWorld(ctx){
 const {concrete,light,trim,tower,facade}=ctx;
 const neon=(a,b,r,c)=>rod(a,b,r,c,r,5,light);
 const zone=(x,s)=>P(x,ground(x,s)-(s< -1100?7.5:1.5),s);
 // Shoreline, retaining walls and the waterproof ceiling above each bore.
 const bay=new Batch(),land=new Batch();
 for(let i=1;i<hkCoast.length;i++){
  const [a,b,d]=hkCoast[i-1],[e,f,g]=hkCoast[i];
  bay.quad(P(a,4,b),P(e,4,f),P(e,4,g),P(a,4,d),white);
  for(const [z,w,j] of [[b,f,1],[d,g,-1]]){
   const A=P(a,8.5,z),B=P(e,8.5,w);
   trim(concrete,A,B,-10,0,0x394463);trim(light,A,B,-.48,-.23,0xffb25c);
   const limit=a< -1700||a>1600?584:780;
   land.quad(A,B,P(e,8.5,limit*j),P(a,8.5,limit*j),color(0x182839));
   for(let t=0;t<1;t+=32/A.distanceTo(B)){
    const foot=A.clone().lerp(B,t);
    rod(foot,up(foot,1.35),.2,0x546481);rod(up(foot,1.35),up(foot,1.67),.26,0xffd579,.26,5,light)
   }
  }
 }
 const water=basic(0xffffff);
 water.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,{cityLight,rainTime});
  sh.vertexShader='varying vec3 wp;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwp=position;');
  sh.fragmentShader='varying vec3 wp;uniform float cityLight,rainTime;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 q=wp.xz;
   float wave=sin(q.y*1.7+.7*sin(q.x*.42)+rainTime*1.5)+.6*cos(q.x*.57+q.y*4.4-rainTime);
   vec3 ray=normalize(wp-cameraPosition);
   float strip=(q.x+ray.x*abs(q.y+550.)/max(.25,abs(ray.z)))*.035+wave*.59;
   float glints=smoothstep(.57,.99,sin(strip)*.5+.5)*pow(.5+.5*sin(q.y*1.44+wave+rainTime),3.);
   vec3 glimmer=mix(vec3(.08,.59,1.),vec3(1.,.27,.16),.5+.5*sin(strip*.43));
   outgoingLight=mix(vec3(.03,.24,.37),vec3(.004,.033,.084),cityLight)*(.94+.23*wave)+glimmer*glints*.61;
   #include <opaque_fragment>`)
 };
 water.userData.flat=true;bay.finish(water).name='Victoria Harbour';
 // Ground is discontinuous at the tunnel mouths. Never stretch a top surface across an approach.
 for(const sign of [-1,1]){
  for(let x=-3250;x<3250;x+=25)for(let s=780;s<2940;s+=20){
   if(s<900&&(abs(x-1840)<175||abs(x+2050)<175))continue;
   const pt=(dx,ds)=>zone(x+dx,sign*(s+ds));
   const c=sign===-1&&s>1200?0x133535:0x172233;
   land.quad(pt(0,0),pt(25,0),pt(25,20),pt(0,20),color(c))
  }
 }
 const bed=basic(0xffffff,{vertexColors:true});bed.userData.flat=true;land.finish(bed).name='Hong Kong Island and Kowloon';
 hkTowers(ctx,neon);
 hkWaterfront(ctx,neon);
 hkHills(ctx,neon);
 hkShops(ctx);
 hkDetails(ctx,neon);
 // Residential blocks behind the two waterfronts. Leave the two skyline sightlines open.
 const accents=[0x56c6ff,0xffb569,0x9e92ff,0xff5386,0x27f8d3];
 for(const side of [-1,1])for(let i=-26;i<=26;i++)for(let k=0;k<(side>0?15:6);k++){
  const x=i*94+rand(-23,23),s=side*(754+k*96+rand(-25,25));
  const w=rand(37,70),d=rand(34,66);
  if(cityReserved(x,s,Math.max(w,d)*.59+7))continue;
  if(side===1&&(abs(x+1235)<142&&abs(s-1080)<137||x>120&&x<885&&s<984||abs(x+140)<100))continue;
  if(side===-1&&((x> -910&&x<840&&s> -995)||x> -1390&&x<1100&&s< -1150))continue;
  const h=rand(39,154)*(side>0?1:1.37);
  tower(x,s,w,d,h,[0x959cc4,0x8498af,0xc4a299,0x7680a5][i*i%3+k%2],rnd()<.33?accents[Math.floor(rnd()*5)]:0);
  if(rnd()<.4)block(P(x,h,s),w*.61,rand(3,14),d*.72,0x344054)
 }
 // Direction-specific overhead chevrons and escape alcoves in both crossings.
 for(const a of main){
  if(!hkTunnel(a)||Math.floor(a.l/54)===Math.floor(a.next.l/54))continue;
  const shade=a.x<0?0x32ffb0:0xff6444;
  for(const j of [-1,1]){
   const A=pos(a,j*3,0,6.28);
   neon(A,pos(a,j*3-.58,0,6.84),.09,shade);neon(A,pos(a,j*3+.58,0,6.84),.09,shade);
   trim(light,pos(a,j*11.45,-.85),pos(a,j*11.45,.85),.28,2.8,shade)
  }
 }
}
function hkTowers({tower,facade,light,trim},neon){
 // Two International Finance Centre. Octagonal sections converge into a split crown.
 const X=-566,S=-757;
 const ring=(y,w)=>Array.from({length:12},(_,i)=>P(X+w*cos(i*TAU/12),y,S+w*.81*sin(i*TAU/12)));
 let lower=ring(7,58);
 for(const [h,w] of [[186,56],[309,53],[376,48],[398,39],[413,31]]){
  const upper=ring(h,w);
  for(let i=0;i<12;i++){
   const j=(i+1)%12;
   facade(lower[i],lower[j],upper[j],upper[i],h-lower[i].y,0x8cddff);
   neon(lower[i],upper[i],i%2?.55:1,0x7edaff);
   trim(light,upper[i],upper[j],h>375?-5:-1,.2,h>375?0xe5fbff:0x36a8ff);
   if(h===413)neon(upper[i],up(upper[i],i%3?4:12),1.9,0xeaffff)
  }
  lower=upper
 }
 tower(-855,-783,74,67,216,0x89cadc,0xd5faff);
 // Diagonal structural braces and asymmetric triangular faces of the Bank of China.
 const bx=-192,bs=-883;
 for(let i=0;i<4;i++){
  const j=(i+1)%4,a=i*Math.PI/2+Math.PI*.25,b=a+Math.PI/2;
  const at=(theta,y)=>P(bx+62*cos(theta),y,bs+62*sin(theta));
  const h=[315,252,186,252];
  for(let y=9;y<min(h[i],h[j]);y+=61){
   const z=min(y+61,h[i],h[j]);
   facade(at(a,y),at(b,y),at(b,z),at(a,z),z-y,0x79a6dd);
   neon(at(a,y),at(b,z),1.02,0xd4f9ff);neon(at(b,y),at(a,z),1.02,0xd4f9ff)
  }
  neon(at(a,9),at(a,h[i]),1.24,0xcdfdff);
  neon(at(a,h[i]),at(b,h[j]),1.24,0xcbfaff);
  const bottom=min(h[i],h[j]);
  light.tri(at(a,h[i]),at(b,h[j]),at(h[i]>h[j]?a:b,bottom),color(0x253d68))
 }
 for(const x of [bx+30,bx+43])neon(P(x,298,bs+38),P(x,363,bs+38),1,0xcbecff);
 // ICC on the West Kowloon side, tiers and narrow strips of programmable light.
 for(const [h,w,co] of [[455,100,0x72d9ff],[470,88,0x93daff],[481,72,0xffd88e]])tower(-1235,1080,w,w,h,0x91c5f6,co);
 for(let k=-4;k<=4;k++)neon(P(-1235+k*9,80,1029),P(-1235+k*9,450,1029),.72,0x75cbff);
 for(const [x,s,h,t] of [[-390,-840,212,0xff9b56],[0,-794,207,0x8c7cff],[275,-848,270,0xff5292],[525,-896,333,0xffc461],[690,-805,192,0x62e6ff],[809,-892,232,0xfd71ae]]){
  tower(x,s,72,66,h,0x9ab4d4,t);
  for(let y=33;y<h;y+=16)neon(P(x-27,y,s+34),P(x+27,y,s+34),.63,t);
  if(h>300){
   rod(P(x,h,s),P(x,h+44,s),34,0xffca72,1,4,light);
   neon(P(x,h+40,s),P(x,h+62,s),.85,0xff8080)
  }
 }
}
function hkWaterfront({light,concrete,trim},neon){
 // Waterfront clock tower with four luminous dials and a copper roof.
 const X=-344,S=481;
 for(const [y,w,h,c] of [[8,15,5,0xdbc1a2],[13,10,31,0xb46d4c],[43,12,1,0xffdbb3],[44,10.6,11,0x894b3b],[55,13,1,0xf6dcb4],[56,9,4,0xe5be8c]])block(P(X,y,S),w,h,w,c);
 for(const j of [-1,1])for(const k of [-1,1]){
  neon(P(X+5*j,13,S+5*k),P(X+5*j,54,S+5*k),.31,0xffd192)
 }
 const dial=texture(256,256,c=>{
  c.fillStyle='#ffe5b3';c.fillRect(0,0,256,256);c.translate(128,128);c.fillStyle='#2b1830';
  for(let i=0;i<12;i++){c.fillRect(-4,-118,8,22);c.rotate(TAU/12)}
  c.rotate(.64);c.fillRect(-5,-91,10,97);c.rotate(-1.68);c.fillRect(-7,-65,14,70)
 });
 for(let i=0;i<4;i++){
  const a=i*TAU/4,clock=mesh(new THREE.CircleGeometry(3.8,40),basic(0xffffff,{map:dial}));
  clock.position.copy(P(X+5.35*sin(a),49.6,S-5.35*cos(a)));clock.rotation.y=a
 }
 rod(P(X,60,S),P(X,67,S),7.5,0x32927f,.75,4);neon(P(X,67,S),P(X,74,S),.18,0xfff0db);
 // Observation wheel facing Kowloon.
 const hub=P(-296,47,-584);
 for(const j of [-1,1])rod(P(-296+j*23,8,-584),hub,1.6,0xd8c9c2,.9);
 const wheel=a=>hub.clone().add(new V(36*cos(a),36*sin(a),0));
 for(let k=0;k<64;k++){
  const a=wheel(k*TAU/64),b=wheel((k+1)*TAU/64);
  neon(a,b,.72,0xff2146);
  if(k%2===0){
   neon(hub,a,.22,0xff577c);block(up(a,-1),2.2,2.3,2,0xffd4b6)
  }
 }
 // Low curved, overlapping roof shells of the Wan Chai waterfront venue.
 for(let k=0;k<3;k++){
  const centre=411+k*46;
  block(P(centre,7,-609),57,29,71,0x436b86);
  const v=(t,j)=>P(centre+t*41,43+20*cos(t*1.56)+11*j,-602+52*j);
  for(let i=-16;i<16;i++){
   const t=i/16,u=(i+1)/16;
   concrete.quad(v(t,-1),v(u,-1),v(u,1),v(t,1),color(0x9ebad8));
   neon(v(t,1),v(u,1),.94,0x94faff)
  }
 }
 // Two-deck ferries, a red-sailed junk and mooring pontoons.
 for(const [x,s] of [[55,341],[-672,218],[874,-278],[-1210,-46]]){
  block(P(x,4,s),46,3,12,0x125441);block(P(x,7,s),42,4,10,0xdde2d5);
  block(P(x,11,s),44,.55,12,0xfdf0c6);block(P(x,11.5,s),15,2.2,6,0x246553);
  for(let j of [-1,1]){
   for(let i=-6;i<=6;i++)block(P(x+3*i,8.2,s+j*5.1),2.42,1.8,.22,0xffc077);
   neon(P(x-21,11,s+j*6),P(x+21,11,s+j*6),.24,0xffd38f)
  }
 }
 block(P(255,4,284),47,3,11,0x411925);
 for(const x of [244,263]){
  const h=x===244?35:26;
  rod(P(x,7,284),P(x,h+8,284),.32,0x974531);
  for(let k=0;k<6;k++){
   const corner=(i,j)=>P(x+j*(8-i*.4)-i*.32,9+h*i/6+j*1.5,284+sin(i*.5)*2);
   light.quad(corner(k,-1),corner(k,1),corner(k+1,1),corner(k+1,-1),color(k%2?0xf0442d:0xd32231))
  }
 }
}
function hkHills({concrete,light,trim},neon){
 for(let j of [-1,1]){
  for(let layer=0;layer<2;layer++){
   const node=x=>P(x,230+56*layer+67*sin(x*.004)+39*cos(x*.008+layer)+14*sin(x*.023)+163*exp(-((x+840)**2)/350000),j*(2570+330*layer));
   for(let x=-3800;x<3800;x+=45){
    const a=node(x),b=node(x+45);
    concrete.quad(P(x,0,-a.z),P(x+45,0,-b.z),b,a,color(layer?0x293b63:0x152841))
   }
  }
 }
 // Flared Peak lookout and summit mast, outside the guardrail.
 const x=-580,s=-2254,y=ground(x,s);
 block(P(x,y-16,s),61,46,45,0x637480);
 for(let k=-15;k<15;k++){
  const lip=(i,j)=>P(x+i*4,y+40+.074*i*i,s+j*25);
  concrete.quad(lip(k,1),lip(k+1,1),lip(k+1,-1),lip(k,-1),color(0x96b4c9));
  trim(concrete,lip(k,1),lip(k+1,1),-11,0,0x3c5469);
  neon(lip(k,1),lip(k+1,1),.9,0x57f5ff)
 }
 rod(P(x-155,y-20,s),P(x-155,y+113,s),2.7,0x788aaa,.46);
 for(let h=26;h<122;h+=22)rod(P(x-155,y+h,s),P(x-155,y+h+2,s),1.85,0xff2233,1.85,5,light);
 const hill=avenues[5];
 for(let i=0;i<hill.length-1;i+=4){
  const a=hill[i],b=hill[min(hill.length-1,i+4)];
  for(let j of [-1,1]){
   const base=pos(a,j*10.9);
   trim(concrete,base,pos(b,j*10.9),-8,-.18,0x233c43);
   if(!nearJunction(a,60)&&abs(delta(a.h-b.h))>.064){
    const c=up(base,1.54);
    neon(c,pos(a,j*10.9,1.15,2.13),.11,0xffcb37);
    neon(c,pos(a,j*10.9,1.15,.99),.11,0xffcb37)
   }
   const bank=pos(a,j*rand(17,33));
   if(rnd()<.35||cityReserved(bank.x,-bank.z,4))continue;
   const h=rand(6,16);rod(up(bank,-4),up(bank,h*.62),.37,0x303330,.2,4);
   rod(up(bank,h*.4),up(bank,h),h*.32,0x18554e,.35,6);
   rod(up(bank,h*.58),up(bank,h+1),h*.25,0x286454,.14,5)
  }
 }
}
function hkShops({tower,light,trim,facade}){
 // Bilingual neon signs use one atlas, with individual shopfronts below.
 const boards=new Batch();
 const names=['九龍茶餐廳','金龍冰室','港灣酒店','彌敦電器','海景大酒樓','霓虹唱片','旺角影城','深夜糖水','銀河珠寶','星光旅店','龍鳳餅家','皇后咖啡'];
 const hues=['#ff416a','#37ffed','#ffc841','#c987ff','#7fe5ff','#ff7337'];
 const atlas=texture(1024,1536,c=>{
  for(let i=0;i<12;i++){
   const x=i%4*256,y=Math.floor(i/4)*512,word=names[i],ink=hues[i%6];
   c.fillStyle='#110e24';c.fillRect(x,y,256,512);c.strokeStyle=ink;c.shadowColor=ink;c.shadowBlur=15;c.lineWidth=6;
   c.strokeRect(x+12,y+12,232,488);c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle';c.font='900 82px Microsoft YaHei';
   [...word].forEach((ch,k)=>c.fillText(ch,x+128,y+25+(k+.5)*460/word.length));
   c.shadowBlur=0
  }
 });
 for(const id of [1,2,3,4,7]){
  const a=avenues[id];
  for(let i=10;i<a.length-10;i+=10){
   const q=a[i];if(nearJunction(q,51)||abs(delta(q.h-a[i+8].h))>.07)continue;
   for(const j of [-1,1]){
    const anchor=pos(q,j*(q.w+18));
    if(cityMatch(anchor.x,-anchor.z,0,id)?.edge<17)continue;
    const h=rand(43,112),offset=j*(q.w+6.35);
    block(anchor,23,h,29.8,0x283253,q.h);
    const pt=(z,y)=>pos(q,offset,z,y);
    facade(pt(-14.92,8),pt(14.92,8),pt(14.92,h),pt(-14.92,h),h-8,0xdab5a2);
    const index=Math.floor(rnd()*12),ink=parseInt(hues[index%6].slice(1),16);
    trim(light,pt(-14,0),pt(14,0),5.2,6,ink);
    for(let n=-13;n<13;n+=4)trim(light,pt(n,0),pt(n+3.6,0),.4,4.65,n%3?0xb68762:0x406475);
    const point=(u,y)=>pos(q,j*(q.w+1.7+u),0,y);
    const l=index%4/4,t=1-Math.floor(index/4)/3;
    boards.quad(point(0,7),point(4.5,7),point(4.5,16),point(0,16),white,t-1/3,t,l,l+.25);
    boards.quad(point(4.5,7),point(0,7),point(0,16),point(4.5,16),white,t-1/3,t,l,l+.25);
    for(let y of [6.88,16.12])rod(point(0,y),point(4.65,y),.117,ink,.117,5,light)
   }
  }
 }
 boards.finish(basic(0xffffff,{map:atlas,side:THREE.FrontSide})).name='Nathan Road neon'
}
// Red taxis share the same footprint and traffic controller as the other saloons.
let hkCab;
function hkTaxi(){
 if(hkCab){const copy=hkCab.clone();scene.add(copy);return copy}
 const cab=cqCommuter(3);
 box(cab,basic(0xdbdede),0,1.465,.24,1.51,.06,2.09);
 box(cab,basic(0xfff0c2),0,1.605,0,.79,.21,.32);
 box(cab,basic(0xffc332),0,.59,2.296,.5,.116,.02);
 const panel=texture(128,32,c=>{
  c.fillStyle='#fff0ba';c.fillRect(0,0,128,32);c.fillStyle='#c12123';c.textAlign='center';c.font='900 30px Arial';c.fillText('TAXI',64,27)
 });
 box(cab,basic(0xffffff,{map:panel}),0,1.61,0,.78,.205,.327);
 hkCab=cab;return cab
}
function hkDetails({tower,light,trim,concrete,facade},neon){
 // Continuous waterfront promenade with individual lamp bays and railings.
 for(const a of main){
  if(!a.next||abs(a.x)>1450||abs(a.s)>1150||nearJunction(a,55))continue;
  const b=a.next;
  for(const side of [-1,1]){
   const edge=side*17,foot=pos(a,edge);
   const other=cityMatch(foot.x,-foot.z,0,0);
   if(other?.edge<9||streetOpening(a,side))continue;
   const band=(l,r,height,co)=>concrete.quad(pos(a,side*l,0,height),pos(a,side*r,0,height),pos(b,side*r,0,height),pos(b,side*l,0,height),color(co));
   band(11.6,17,.03,0x454f68);band(14.5,14.85,.04,0xbd864c);
   trim(concrete,foot,pos(b,edge),-2.3,.12,0x323c55);
   trim(light,foot,pos(b,edge),.78,.84,0x89bed0);
   if(Math.floor(a.l/9)!==Math.floor(b.l/9))rod(foot,up(foot,.97),.063,0x80a2b9,.05,4);
   if(side===1&&Math.floor(a.l/24)!==Math.floor(b.l/24)){
    const p=pos(a,19.3);
    rod(up(p,-2),up(p,5.6),.23,0x514235,.14,5);
    for(let k=0;k<3;k++){
     const f=up(p,4.6+k*.97);
     rod(f,up(f,2.45),2.7-.44*k,0x184838+k*0x060604,.6,7)
    }
    neon(up(p,.32),up(p,2.4),.245,0xfca866)
   }
  }
 }
 // Shorter waterfront office blocks fill out the view below the major towers.
 for(const [x,s,h] of [[-1270,-922,129],[-1100,-806,175],[-991,-802,116],[-714,-825,181],[-479,-716,97],[-280,-747,88],[-115,-749,115],[207,-781,134],[382,-835,158],[608,-807,147],[906,-826,117],[1012,-760,137]]){
  if(cityReserved(x,s,39))continue;
  tower(x,s,65,62,h,0xb6c2d8,0x9acbfa);
  for(let z=23;z<h;z+=9)neon(P(x-21,z,s+31.7),P(x+21,z,s+31.7),.52,0xffbe75)
 }
 for(const [x,s,w,d,h] of [[438,801,73,67,115],[320,775,92,82,92],[191,759,55,74,124],[109,743,58,62,72],[399,931,76,66,180]]){
  if(!cityReserved(x,s,max(w,d)/2+10))tower(x,s,w,d,h,0xc9b7b0,0xffb957)
 }
 // Bays outside the ring carriageway for parked double-deck buses.
 const sign=texture(512,96,c=>{
  c.fillStyle='#100e10';c.fillRect(0,0,512,96);c.font='bold 58px Microsoft YaHei';c.textAlign='center';c.fillStyle='#ffb537';c.fillText('尖沙咀　 1A',256,69)
 });
 for(const [x,s] of [[478,613],[180,510],[-751,582],[645,-713]]){
  const q=sample(stationOn(main,x,s).l);
  if(nearJunction(q,35))continue;
  const pt=(u,v,z)=>pos(q,15+u,v,z);
  const part=(y,w,h,d,c)=>block(pt(0,0,y),w,h,d,c,q.h);
  part(.41,2.5,3.85,11.4,0xbe242c);
  part(1.18,2.55,1.06,11.44,0x172238);
  part(2.74,2.55,1.19,11.44,0x172238);
  part(4.26,2.49,.15,11.44,0xeae3d3);
  for(let v=-5.5;v<=5.6;v+=1.38)block(pt(0,v,1.15),2.58,2.84,.086,0x932431,q.h);
  for(const side of [-1,1]){
   for(const z of [1.98,3.76])trim(light,pt(side*1.3,-5.47,0),pt(side*1.3,5.47,0),z,z+.09,0xffdc99);
   for(const v of [-3.8,-2.36,3.85])rod(pt(1.31*side,v,.55),pt(.98*side,v,.55),.55,0x101522,.55,10);
   neon(pt(.98*side,-5.76,.74),pt(.98*side,-5.76,1.12),.1,0xff3221)
  }
  const label=mesh(new THREE.PlaneGeometry(2.15,.44),basic(0xffffff,{map:sign}));
  label.position.copy(pt(0,-5.77,3.88));label.rotation.y=-q.h
 }
}
