'use strict';
function buildMountain(){
 scene.fog=new THREE.FogExp2(0xc4d8df,.00092);
 const stone=new Batch(),forest=new Batch(),bridge=new Batch();
 const gray=color(0x465556);
 // Sculpt a steep hillside between successive roads. Pull the mesh below the
 // deck before blending into the next terrace to avoid lifting the asphalt.
 const step=5,ox=-180,os=-185,nx=205,ns=463;
 const grid=new Float32Array(nx*ns),weight=new Float32Array(nx*ns),dist=new Float32Array(nx*ns).fill(50000);
 for(let n=0;n<main.length;n+=2){
  if(main[n].l>main.climb)break;
  const p=main[n],i=Math.round((p.x-ox)/step),j=Math.round((p.s-os)/step),h=mountainZ(p.l);
  for(let v=j-22;v<=j+22;v++)for(let u=i-22;u<=i+22;u++){
   let k=v*nx+u,d2=(ox+u*step-p.x)**2+(os+v*step-p.s)**2;
   if(d2>11500)continue;
   dist[k]=min(dist[k],d2);
   const w=((1-d2/11500)/(225+d2))**2;
   grid[k]+=w*h;weight[k]+=w
  }
 }
 const field=[];
 for(let j=0;j<ns;j++)for(let i=0;i<nx;i++){
  let k=j*nx+i,d=sqrt(dist[k]),x=ox+i*step,s=os+j*step;
  let h=200+s*.58+45*sin(s*.023+x*.008)+27*sin(x*.031)-min(425,2*max(0,65-x,x-558));
  let f=clamp((d-53)/54,0,1);f=f*f*(3-2*f);
  // Taper the bare grid into the valley, leaving the visible rim irregular.
  const rim=min(i,j,nx-1-i,ns-1-j)*step;
  h-=max(0,98+17*sin(s*.049+x*.02)+12*sin(x*.083-s*.01)-rim)*3.1;
  let y=mix(grid[k]/(weight[k]||1),h,f);
  // Expose the outside edge at high altitude, carving out the valley.
  if(s>385&&d>19)y-=max(0,min(1,(d-19)/45))*max(0,abs(x-315)-149)*.84;
  if(d<24){
   const n=nearest(x,s),z=mountainZ(n.l);
   const t=clamp((d-16)/8,0,1);
   y=mix(z-1.65,y,t*t*(3-2*t));
   if(d>17&&s>320&&-0.5<sin(s*.013)){
    const inner=s>n.p.s&&abs(cos(n.p.h))<.76;
    if(inner)y+=min(1,(d-17)/5)*5
   }
  }
  y+=clamp((d-16)/17,0,1)*(5*sin(.12*x+.13*s)+3*cos(.28*s-.09*x)+rand(-1.7,1.7));
  field.push(P(x,y,s))
 }
 function face(a,b,c){
  const norm=b.clone().sub(a).cross(c.clone().sub(a)).normalize();
  if(norm.y<0)norm.negate();
  const t=clamp((norm.y-.11)*1.82+.18*sin(a.x*.12+a.z*.1),0,1);
  const k=.59+.52*max(0,norm.dot(sun));
  let tint=color(0x968974).lerp(color(0x567534),t).multiplyScalar(k);
  stone.tri(a,b,c,tint)
 }
 for(let j=1;j<ns;j++)for(let i=1;i<nx;i++){
  const k=j*nx+i,a=field[k-nx-1],b=field[k-nx],c=field[k-1],d=field[k];
  face(a,c,b);face(b,c,d)
 }
 // Fill the distant slopes down to the fog floor.
 for(let j=0;j<ns-1;j++)for(const i of [0,nx-1]){
  const a=field[j*nx+i],b=field[(j+1)*nx+i];
  stone.quad(a,b,up(b,-980),up(a,-980),gray)
 }
 // Woodland silhouettes drawn into one cutout atlas and reused by crossed quads.
 const canopy=texture(512,512,(c,w,h)=>{
  c.fillStyle='#523e2a';c.fillRect(247,120,18,392);
  for(let i=0;i<100;i++){
   const a=rand(0,TAU),t=sqrt(rnd()),x=256+cos(a)*184*t,y=218+sin(a)*165*t;
   c.strokeStyle='#4c4829';c.lineWidth=6;c.beginPath();c.moveTo(256,381);c.lineTo(x,y);c.stroke()
  }
  for(let i=0;i<175;i++){
   const a=rand(0,TAU),t=sqrt(rnd()),x=256+cos(a)*180*t,y=221+sin(a)*166*t,r=rand(24,68);
   for(let j=0;j<120;j++){
    let a=rand(0,TAU),b=sqrt(rnd())*r;
    const z=sin(a)*b;
    const shade=clamp(39-y*.053-.18*z+rand(-8,8),12,55);
    c.fillStyle='hsl('+(85+rand(-10,12))+',32%,'+shade+'%)';c.beginPath();c.arc(x+cos(a)*b,y+z,rand(2,10),0,TAU);c.fill()
   }
  }
 });
 function tree(p,h){
  const tone=color(rnd()<.09?0xf9c16e:rnd()<.4?0x95bbaa:0xc7e2af).multiplyScalar(rand(.61,1.22));
  const spread=rand(.25,.47);
  for(const a of [.4,1.97]){
   const o=P(cos(a)*h*spread,0,sin(a)*h*spread),left=p.clone().sub(o),right=p.clone().add(o);
   forest.quad(left,right,up(right,h),up(left,h),tone)
  }
 }
 for(let i=0;i<field.length;i++){
  const d=sqrt(dist[i]),q=field[i];
  if(d<18||d>88||rnd()>(q.y>540?.23:.43)||q.x<100&&-q.z>1850)continue;
  const n=nearest(q.x,-q.z);
  if(q.y>505&&n.p&&(-q.z<n.p.s||abs(cos(n.p.h))>.7)&&d<41)continue;
  tree(up(q,-1.6),rand(7,17))
 }
 // Fluted limestone towers, with a narrower vegetated crown.
 function peak(x,s,base,r,h){
  let prev;
  const phase=rand(0,6),n=19;
  for(const [z,w] of [[0,1.47],[.39,1.1],[.74,1],[.88,.94],[.96,.76],[1,.48],[1.01,.01]]){
   const ring=[];
   for(let j=0;j<n;j++){
    let a=j*TAU/n,rho=r*w*(1+.12*sin(5*a+phase)+.095*cos(a*8)+rand(-.065,.065));
    ring.push(P(x+cos(a)*rho+z*r*.16,base+h*(z+rand(-.026,.026)),s+sin(a)*rho))
   }
   if(prev)for(let i=0;i<n;i++){
    const j=(i+1)%n,light=.48+.4*max(0,cos(i*TAU/n+2.3));
    const tint=color(z>.97?0x678043:0xaea597).multiplyScalar(light);
    stone.quad(prev[i],prev[j],ring[j],ring[i],tint);
    if(z===1||z===.96&&i%3===1)tree(up(ring[i],-7),rand(12,23))
   }
   prev=ring
  }
 }
 for(let side of [-1,1])for(let i=0;i<95;i++){
  const s=rand(-500,2720),x=side<0?rand(-1060,-280):rand(890,1670);
  if(side<0&&s>1590&&s<2150&&x>-650)continue;
  const base=clamp(170+s*.54,180,1300)-(side<0&&s>1510&&s<2260?555:0);
  peak(x,s,base-795,rand(53,142),rand(735,1150))
 }
 for(let j=0;j<30;j++)peak(rand(-230,980),rand(-930,-280),-680,rand(65,159),rand(750,1160));
 for(let [x,s,r] of [[-90,511,62],[775,420,78],[785,1120,89],[-80,1110,75],[828,1510,80],[300,2160,140]])
  peak(x,s,s*.55-190,r,rand(540,710));
 // Natural stone gateway above the finishing terrace, 50 m beyond the takeoff lip.
 const top=sample(main.climb),sx=main.at(-1).x-50,ss=top.s;
 let prev;
 for(let j=0;j<=84;j++){
  const a=TAU*j/84,d=1+.045*sin(a*9)+.04*sin(17*a),u=cos(a),v=sin(a);
  const ring=[];
  for(const [x,r,h] of [[-44,236,245],[-45,38,79],[25,38,79],[43,57,108],[31,114,148],[7,231,239]]){
   ring.push(P(sx+x+9*sin(7*a)+rand(-2,2),1434+v*h*d,ss+u*r*d))
  }
  if(prev)for(let i=0;i<ring.length;i++){
   const k=(i+1)%ring.length,tone=color(i===1?0x454541:i===5&&v>.1?0x526b3e:0x9d9488).multiplyScalar(.81+.075*sin(13*a)+rand(-.03,.03));
   stone.quad(prev[i],prev[k],ring[k],ring[i],tone)
  }
  prev=ring
 }
 // Red steel trestles support the rising launch deck.
 for(let d=16;d<skyJump.ramp;d+=32){
  const q=sample(main.climb+d);
  for(const side of [-1,1]){
   const foot=P(q.x,mountainZ(q.l)-5,ss+side*8);
   block(up(foot,-246),2.6,246,2.6,0x983727);
   rod(foot,up(foot,-24).add(P(0,0,-side*16)),.53,0xd85934);
  }
 }
 for(let side of [-1,1])peak(sx-36,ss+side*190,920,107,rand(700,780));
 // Rock strata use world-space UVs to keep their scale across cliff sizes.
 // Tiled multiscale noise for limestone fissures and hanging vegetation.
 const rockMap=texture(512,512,(c,w,h)=>{
  const img=c.createImageData(w,h),val=new Float32Array(w*h);
  for(let n=4;n<=256;n*=2){
   const grid=Float32Array.from({length:n*n},()=>rnd()-.5);
   const read=(x,y)=>grid[(x%n)+n*(y%n)];
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    let i=x*n/w,j=y*n/h,u=Math.floor(i),v=Math.floor(j),a=i-u,b=j-v;
    a=a*a*(3-2*a);b=b*b*(3-2*b);
    val[y*w+x]+=mix(mix(read(u,v),read(u+1,v),a),mix(read(u,v+1),read(u+1,v+1),a),b)*.58*(n/4)**(-.34)
   }
  }
  for(let i=0;i<w*h;i++){
   const g=clamp(180+165*val[i]+rand(-9,9),5,255);
   img.data.set([g,g,g,255],4*i)
  }
  c.putImageData(img,0,0)
 });
 const cliff=basic(0xffffff,{vertexColors:true,map:rockMap});
 cliff.onBeforeCompile=sh=>{
  sh.vertexShader='varying vec3 cliffPos;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncliffPos=position;');
  sh.fragmentShader='varying vec3 cliffPos;\n'+sh.fragmentShader.replace('#include <map_fragment>',`
   vec2 t=vec2(cliffPos.x+cliffPos.z*.82,cliffPos.y*.63+cliffPos.z*.11);
   float n=texture2D(map,t*.021).g;
   float k=texture2D(map,t*.003+vec2(n*.04)).r;
   float seam=texture2D(map,t*vec2(.013,.0023)+k*.07).g;
   float moss=smoothstep(.51,.78,seam*.65+k*.55);
   float fine=texture2D(map,t*.142).r;
   diffuseColor.rgb*=vec3(.93,1.,1.04)*clamp(.24+.54*k+.42*n+.41*seam+.29*fine,.34,1.45);
   diffuseColor.rgb*=mix(vec3(1.),vec3(.31,.53,.24),moss);
  `)
 };
 stone.finish(cliff);
 forest.finish(basic(0xffffff,{map:canopy,alphaTest:.50,vertexColors:true}));


 // Highway furniture. All cross-sections use the centreline elevation.
 const f=(q,z,y=0,d=0)=>P(q.x+cos(q.h)*z+sin(q.h)*d,mountainZ(q.l+(q.l>=main.climb?d:0))+y,q.s-sin(q.h)*z+cos(q.h)*d);
 function arrow(q,j){
  const pt=(x,y,d=0)=>f(q,j*(q.w+1+.84*x),y+2.07,.54*x+d);
  env.quad(pt(-1.38,-.91),pt(1.38,-.91),pt(1.38,.91),pt(-1.38,.91),color(0x112124));
  for(const k of [-.62,.56])for(const side of [-1,1])
   env.quad(pt(k-.63,0,-.04),pt(k+.08,side*.76,-.04),pt(k+.66,side*.76,-.04),pt(k-.05,0,-.04),color(0xffd01b));
  rod(pt(0,-2.15),pt(0,-.83),.078,0x33404a)
 }
 for(let i=0;i<main.length-1;i++){
  const a=main[i],b=a.next;
  const u=(j,z,y)=>f(a,j*(a.w+z),y),v=(j,z,y)=>f(b,j*(b.w+z),y);
  const bend=delta(sample(a.l+25).h-sample(a.l-25).h);
  if(a.l>main.climb){
   for(let j of [-1,1]){
    lines.quad(u(j,-1.9,.101),u(j,-1.45,.101),v(j,-1.45,.101),v(j,-1.9,.101),color(0xffb517));
    if(i%4===0){
     const mid=sample(a.l+1.2);
     lines.quad(f(a,0,.121),f(a,j*6,.121,-2.7),f(mid,j*6,.121,-2.7),f(mid,0,.121),color(0xffdf44));
    }
   }
  }
  paving.quad(f(a,-a.w,.064),f(a,a.w,.064),f(b,b.w,.064),f(b,-b.w,.064),white,a.l/15,b.l/15);
  for(const j of [-1,1]){
   const stripe=(z,w,y,col)=>lines.quad(u(j,z,y),u(j,z+w,y),v(j,z+w,y),v(j,z,y),color(col));
   stripe(-.99,.17,.092,0xfff7e9);stripe(-.03,1.5,.055,0x93928c);
   const sharp=abs(bend)>.56;
   if(sharp)stripe(-.78,.78,.088,i%2?0xe84332:0xfff7de);
   if(sharp&&j*bend<0&&i%4===0)arrow(a,j);
   if(i%3===0)stripe(-5.1,.13,.089,0xf5f4de);
   lines.quad(f(a,j*.09,.099),f(a,j*.25,.099),f(b,j*.25,.099),f(b,j*.09,.099),color(0xffbf33));
   bridge.quad(u(j,1.43,.067),v(j,1.43,.067),v(j,1.43,-6),u(j,1.43,-6),color(0x51514c));
   env.quad(u(j,.71,.43),v(j,.71,.43),v(j,.71,.94),u(j,.71,.94),color(sharp&&i%4<2?0xbf3926:0xc6c9c4));
   env.quad(u(j,.71,.94),v(j,.71,.94),v(j,.92,.94),u(j,.92,.94),white);
   if(i%2===0){
    block(u(j,.81,0),.16,1.14,.17,0x444947,a.h);
    block(u(j,.81,1.02),.19,.19,.20,0xffb513,a.h)
   }
  }
 }
 bridge.finish();
 function placard(q,z,y,w,h,txt,sub){
  const map=texture(1024,256,(c)=>{
   c.fillStyle='#092124';c.fillRect(0,0,1024,256);c.fillStyle='#ffd642';
   c.fillRect(0,0,1024,13);c.fillRect(0,243,1024,13);c.textAlign='center';
   c.font='italic 900 108px Microsoft YaHei';c.fillStyle='#fff';c.fillText(txt,512,142,925);
   c.fillStyle='#ffd642';c.font='bold 43px Arial';c.fillText(sub,512,211,960)
  });
  const sign=mesh(new THREE.PlaneGeometry(w,h),basic(0xffffff,{map}));
  sign.rotation.y=-q.h;sign.position.copy(f(q,z,y))
 }
 for(const q of [sample(33),top]){
  for(const j of [-1,1]){
   block(f(q,j*11.65,-.1),.87,10.45,.88,0x162f37,q.h);
   for(let k=0;k<6;k++)block(f(q,j*11.65,k*.74),.9,.28,.95,0xffce32,q.h)
  }
  placard(q,0,8.4,24.6,4.8,q===top?'飞跃天门洞':'天门山　/　99 道弯',q===top?'LAUNCH RAMP    /    260 M':'TIANMEN     •     HILL CLIMB     11.19 KM');
  for(let i=-20;i<20;i++)for(let j=0;j<3;j++){
   let pt=(x,d)=>f(q,x*.5,.108+(q===top?0:d*.05),d*.5);
   lines.quad(pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1),color((i+j)%2?0xffffff:0x13181d))
  }
 }
 for(const q of [main[0]]){
  let d=q===top?1:-1;
  paving.quad(f(q,-10.3,.064),f(q,10.3,.064),f(q,10.3,.064,d*27),f(q,-10.3,.064,d*27),white,0,1.8)
 }
 for(const t of main.turns.filter(q=>q.id%9===0||q.hairpin)){
  const q=sample(t.start-15),j=-Math.sign(t.angle),z=j*(q.w+2);
  block(f(q,z),.17,2.1,.18,0x404b50,q.h);
  placard(q,z,2.81,5.7,1.58,'第 '+t.id+' 弯',t.hairpin?'HAIRPIN   /   180°':'TIANMEN   /   99')
 }
 // Cableway spanning several turns above the road.
 const cable=t=>P(75+t*490,348+1155*t,30+t*1940);
 for(let i=0;i<5;i++){
  const p=cable(i/4);
  rod(up(p,-305),p,2,0x8a9798,1.24);
  block(up(p,-1),14,1.3,3,0x555755);
  if(i===4)continue;
  for(let j of [-1,1]){
   const pt=t=>cable((i+t)/4).add(P(j*5,-32*t*(1-t),0));
   for(let k=0;k<10;k++)rod(pt(k/10),pt((k+1)/10),.13,0x23272e);
   for(let r of [.23,.68]){
    const o=pt(r+.08*j);
    rod(o,up(o,-4),.12,0x37383a);
    block(up(o,-7.8),4,3.9,5,0xe3342a);block(up(o,-6.7),4.1,2.25,5.1,0x263e49)
   }
  }
 }
 for(const b of [env,lines,paving])b.finish(shaded(basic(0xffffff,{map:b===paving?asphalt:null,vertexColors:true}),b))
}
if(mountain)buildMountain();
