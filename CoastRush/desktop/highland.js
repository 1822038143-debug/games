'use strict';
const trailColors=['#39d6f2','#ff9646'];
const stageKm=i=>(stages[i].len/1000).toFixed(2);
function buildRidge(){
 scene.fog=new THREE.FogExp2(0xcad8df,.00092);
 // Ridged noise, with a high snow line around the open valley.
 const hash=(a,b)=>{
 let n=Math.imul(a,1597334677)^Math.imul(b,3812015801);
 n=Math.imul(n^(n>>>16),2246822519);return ((n^(n>>>13))>>>0)/4294967296
 };
 function noise(x,y){
 let a=Math.floor(x),b=Math.floor(y),t=x-a,u=y-b;
 t*=t*(3-2*t);u*=u*(3-2*u);
 return mix(mix(hash(a,b),hash(a+1,b),t),mix(hash(a,b+1),hash(a+1,b+1),t),u)
 }
 // Extend the distance field past the physics lookup radius for continuous banks.
 const vergeDistance=new Map();
 if(muchen)for(const route of stages)for(let i=0;i<route.length;i+=2){
  const q=route[i],cx=Math.round(q.x/10)*10,cs=Math.round(q.s/10)*10;
  for(let x=cx-70;x<=cx+70;x+=10)for(let s=cs-70;s<=cs+70;s+=10){
   const k=x*4096+s,ds=(x-q.x)**2+(s-q.s)**2;
   if(ds<(vergeDistance.get(k)??4356))vergeDistance.set(k,ds)
  }
 }
 function relief(x,s){
 let rim=max(s-(muchen?800:423),-s-955,-x-55,x-finishX-110);
 let f=clamp(rim/690,0,1),crag=0;
 for(let i=0,k=260;i<6;i++,k*=.487)crag+=k*(1-abs(noise((x+s*.36)/k,(s-x*.36)/k)*2-1));
 // The timing spline ends before the paved run-off. Extend the road bed
 // through both barriers so that distant relief cannot rise through the car.
 const roadDistance=x<=0||x>=finishX?abs(s):nearest(x,s).d;
 let y=ground(x,s)-.29;
 // Leave a bed beneath the shoulder strips, including the hairpin crests.
 if(muchen){
  if(roadDistance<31)y-=.56;
  // Rock cuts grow only beyond the drivable shoulder and roll off at the tunnel.
  const bank=clamp((sqrt(vergeDistance.get(x*4096+s)??4356)-31)/35,0,1);
  const safe=clamp((abs(s-muchenBore.s)+max(0,muchenBore.from-x,x-muchenBore.to)-44)/112,0,1);
  const zone=clamp(min((x-550)/320,(mergeX-x-200)/320,(1000-abs(s))/200),0,1);
  y+=zone*safe*bank*bank*(3-2*bank)*max(0,noise(x*.007,s*.009)-.34)*(57+42*noise(x*.05,s*.05))
 }
 if(rim>0){
  // Keep the horizon open behind the finish, framing the valley with ridges.
  const valley=clamp((x-finishX-100)/680,0,1);
  const rimScale=x>finishX?.11*valley+.89*clamp((abs(s)-180)/780,0,1):1;
  y+=f*rimScale*(crag*1.53+16)
 }
 else{
 let edge=clamp((roadDistance-24)/30,0,1);
 y+=edge*edge*(.4+noise(x*.021,s*.021)*7+max(0,1-abs(s+95)/205)*clamp((x-600)/440,0,1)*clamp((mergeX-120-x)/740,0,1)*(crag*.34))
 }
 return P(x,y,s)
 }
 const passDetail=songyun(relief,noise,hash);
 const rock=new Batch(),stone=color(0x88796d),snow=color(0xe6f5ff);
 function triangle(a,b,c){
 const n=b.clone().sub(a).cross(c.clone().sub(a)).normalize();if(n.y<0)n.negate();
 let h=(a.y+b.y+c.y)/3;
 const lit=.48+.75*max(0,n.dot(sun))+.16*n.y;
 let col=stone.clone().lerp(color(0x49505b),clamp(h/260,0,1)).lerp(snow,clamp((h-293+92*(n.y-.6)+rand(-10,10))/48,0,1));
 rock.tri(a,b,c,col.multiplyScalar(lit))
 }
 function grid(x0,x1,s0,s1,step,outer){
 let row=[];
 for(let s=s0;s<=s1;s+=step){
 let prev=row;row=[];
 for(let x=x0,i=0;x<=x1;x+=step,i++){
 let d=relief(x,s);row.push(d);if(!i||!prev.length)continue;
 let a=prev[i-1],b=prev[i],c=row[i-1];
 if(passDetail?.inside(x,s)){if(outer){rnd();rnd()}continue} // preserve both snow jitter draws
 if(outer){triangle(a,b,c);triangle(c,b,d);continue}
 let arid=clamp((s+175)/370+(x-mergeX)/600*clamp((x-mergeX)/100,0,1)+noise(x*.01,s*.01)*.55,0,1);
 let col=color(0xc7ce90).lerp(color(0xedc59d),arid).multiplyScalar(.88+.24*noise(x*.04,s*.04));
 turf.tri(a,b,c,col);turf.tri(c,b,d,col);
 }
 }
 }
 // Flush terrain in strips to limit the peak size of geometry buffers.
 if(!muchen){
 const landMat=shaded(basic(0xffffff,{vertexColors:true}),turf);
 const east=muchen?10240:13200,north=muchen?880:480;
 for(let x=-80;x<east;x+=1660){
 grid(x,min(x+1660,east),-1000,north,10,false);
 turf.finish(landMat).name='ridge-ground'
 }
 for(let area of [[-1520,east+1440,north,north+1440],[-1520,east+1440,-2440,-1000],[-1520,-80,-1000,north],[east,east+1440,-1000,north]]){
 grid(...area,40,true);rock.finish()
 }
 }
 const gravel=new Batch(),shoulders=new Batch(),grit=texture(768,768,(c,w,h)=>{
 c.fillStyle='#af8967';c.fillRect(0,0,w,h);
 for(let i=0;i<48000;i++){
 let x=rand(0,w),z=rand(0,h),r=rand(.55,3.2);
 c.fillStyle=i%2?'#ffdda364':'#3425275c';c.fillRect(x,z,r,r*.79)
 }
 for(let i=0;i<1550;i++){
 let x=rand(0,w),r=rand(.4,2);
 c.fillStyle=i%2?'#ffdea90b':'#2612100a';c.fillRect(x,0,r,h)
 }
 for(let x of [176,298,471,595]){
 let g=c.createLinearGradient(x-55,0,x+55,0);g.addColorStop(0,'#33211000');g.addColorStop(.5,'#38251564');g.addColorStop(1,'#33211000');c.fillStyle=g;c.fillRect(x-55,0,110,h)
 }
 });
 function turnBoard(q,outside,w){
 let z=outside*(w+(muchen?muchenRailOffset+1.1:1.43)),base=pos(q,z);
 rod(base,up(base,2.13),.066,0x303940);
 // The outside chevron faces approaching drivers and points into the bend.
 const corner=(u,y)=>pos(q,z+outside*u*.93,u*.37,1.83+y);
 env.quad(corner(-1.26,-.78),corner(1.26,-.78),corner(1.26,.78),corner(-1.26,.78),color(0x17202b));
 for(let k of [-.54,.54])for(let side of [-1,1])
 env.quad(up(corner(k-.57,0),0).add(P(-sin(q.h)*.05,0,-cos(q.h)*.05)),corner(k+.04,side*.66).add(P(-sin(q.h)*.05,0,-cos(q.h)*.05)),corner(k+.56,side*.66).add(P(-sin(q.h)*.05,0,-cos(q.h)*.05)),corner(k-.05,0).add(P(-sin(q.h)*.05,0,-cos(q.h)*.05)),color(0xffc416))
 }
 function ribbons(arr){
 for(let i=0;i<arr.length-1;i++){
 let a=arr[i],b=a.next,soil=a.gravel;
 // The Catmull-Rom tangents already diverge before the split and after
 // the merge. Cover both outer edges, but draw the common markings once.
 if(arr.north&&(a.x<activeMap.fork-38||a.x>mergeX+46))continue;
 let split=a.x>401&&a.x<473||a.x>mergeX-61&&a.x<mergeX+20;
 let width=a.w,wide=b.w;
 let pass=climbAt(arr,a.l);
 
 const band=(l,r,batch,h,col,u=0,v=1)=>{
 const scale=x=>x*wide/width;
 batch.quad(pos(a,l,0,h),pos(a,r,0,h),pos(b,scale(r),0,h),pos(b,scale(l),0,h),color(col),a.l/14,b.l/14,u,v)
 };
 // Match the pavement to the slope across the entire road, including on crests.
 for(let k=0;k<4;k++)band(width*(k*.5-1),width*(k*.5-.5),soil?gravel:paving,arr.north?.073:.062,0xffffff,k/4,(k+1)/4);
 if(arr.north&&(a.x<activeMap.fork-3||a.x>mergeX+1))continue;
 if(!soil&&!split&&i%4===1)band(-.087,.087,lines,.094,0xffedbe);
 if(split||tubeAt(a.x,a.s,6))continue;
 for(let j of [-1,1]){
 if(!soil)band(j*(width-.38),j*(width-.21),lines,.096,0xffffff);
 if(muchen){
  // Thin textured gravel meets the asphalt and folds down into the soil.
  const edge=(q,d,h)=>pos(q,j*(q.w+d),0,h);
  for(const [lo,hi,y,z] of [[-.04,5.6,.044,.026],[5.6,9,.026,-1.6]]){
   shoulders.quad(edge(a,lo,y),edge(a,hi,z),edge(b,hi,z),edge(b,lo,y),
    color(snowy(a.x,a.s)?0xd7e3ed:0xe8c59e),a.l/9,b.l/9)
  }
 }else band(j*(width-.01),j*(width+rand(.55,1.08)),gravel,.046,soil?0xb9926b:0x917665);
 if(i%5===0){
 let u=pos(a,j*(width+(muchen?muchenRailOffset:.97)));
 rod(u,up(u,1.22),.105,0xf4ede1,.085,5);
 rod(up(u,.79),up(u,1.11),.105,soil?0xff551c:0x122032,.101,5)
 }
 if(muchen?hasMuchenRail(a.x,a.s):pass){
 const rail=muchen?muchenRailOffset:.79;
 const t=pos(a,j*(width+rail)),v=pos(b,j*(wide+rail));
 env.quad(up(t,.45),up(t,.85),up(v,.85),up(v,.45),color(0x9aa7ae));
 env.quad(up(t,.85),up(t,.94),up(v,.94),up(v,.85),color(0xfff7d4));
 if(i%2===0)rod(t,up(t,.87),.09,0x4e5861);
 const bend=delta(sample(a.l+27,arr).h-sample(a.l-27,arr).h);
 if(abs(bend)>.43&&bend*j<0){
 band(j*(width-.84),j*(width-.11),lines,.105,i%2?0xf43429:0xfff7eb);
 if(i%5===0)turnBoard(a,j,width)
 }
 }else if(!muchen&&!soil&&a.s< -65&&j===1){
 let t=pos(a,width+1.45),v=pos(b,wide+1.45);
 env.quad(up(t,.51),up(t,.81),up(v,.81),up(v,.51),color(0xa7afb5));
 if(i%2===0)rod(t,up(t,.84),.095,0x737d8b)
 }
 }
 }
 }
 stages.forEach(ribbons);
 // Paved run-off beyond both timing lines.
 for(let [a,b] of [[-50,1],[finishX-1,finishX+100]]){
 for(let x=a;x<b;x+=3){
 let pt=(x,s)=>P(x,ground(x,s)+.054,s);
 paving.quad(pt(x,asphaltHalf),pt(x,-asphaltHalf),pt(x+3,-asphaltHalf),pt(x+3,asphaltHalf),white,x/14,(x+3)/14)
 }
 }
 // Show the end of the paved run-off where free-drive collision begins.
 for(const x of [startBarrier,endBarrier]){
  for(let j=-6;j<=6;j++){
   const s=j*1.85;
   block(P(x+(x<0?-.5:.5),ground(x,s)-.08,s),1,1.42,1.85,j%2?0xffcb25:0x142236)
  }
 }
 const gravelMaterial=shaded(basic(0xffffff,{map:grit,vertexColors:true}),lines);
 gravel.finish(gravelMaterial).name='gravel-surface';
 if(muchen)shoulders.finish(gravelMaterial).name='muchen-gravel-shoulders';
 // High contrast chevrons mark the choice before the roads separate.
 for(let i of [0,1]){
 let side=i?-1:1;
 for(let d of [402,416,432,450,465,478]){
 let a=sample(d,stages[i],d<=432?side*3.3:0);
 let at=(u,v)=>pos(a,u+side*(d<=416?.39:.04)*v,v,.113);
 for(let j of [-1,1])lines.quad(at(0,3),at(j*1.65,-.78),at(j*1.65,-2.46),at(0,1.24),color(trailColors[i]));
 }
 }
 const icyFirs=new Batch(),firs=new Batch(),spruce=texture(512,1024,c=>{
 c.lineCap='round';
 function twig(x,y,u,v,w,col){
 c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=col;c.lineWidth=w;c.stroke()
 }
 twig(255,1020,256,28,11,'#382d21');
 for(let j=0;j<285;j++){
 let y=rand(8,865),t=y/865,x=256,r=(rnd()<.5?-1:1)*rand(.32,1)*Math.pow(t,.69)*264,dy=rand(6,68);
 let shade=['#1b312d','#152a28','#223929','#355139','#304336'][j%5];
 twig(x,y,x+r,y+dy,3,shade);
 for(let k=0;k<38;k++){
 let u=k/38,v=rand(-.49,.96)*47*(1.07-u)*(.24+t),a=x+r*u,b=y+dy*u;
 let co=rnd()<.2?'#53653c':shade;
 twig(a,b,a+Math.sign(r)*16,b+v,5,co);
 for(let q=0;q<4;q++)twig(a+q*4*Math.sign(r),b+q*v/4,a+rand(-6,8)+q*4*Math.sign(r),b+q*v/4+rand(-14,9),2.1,co)
 }
 }
 });
 const outcrops=new Batch();
 function boulder(center,h){
 const tint=color(rnd()>.5?0x988372:0x79695d);
 let rx=h*rand(.72,1.39),rz=h*rand(.61,1.36),a=[],b=[],top=up(center,h);
 top.x+=rx*rand(-.35,.35);top.z+=rz*rand(-.35,.35);
 for(let j=0;j<6;j++){
 let v=j*TAU/6+rand(-.19,.19),dx=rx*cos(v),dz=rz*sin(v),k=rand(.52,.93);
 a.push(center.clone().add(P(dx,-h*.47,dz)));
 b.push(center.clone().add(P(k*dx,h*rand(.29,.79),k*dz)))
 }
 for(let j=0;j<6;j++){
 let k=(j+1)%6,lum=.6+.36*cos(.94+j*TAU/6);
 outcrops.quad(a[j],b[j],b[k],a[k],tint.clone().multiplyScalar(lum));
 outcrops.tri(b[j],top,b[k],tint.clone().multiplyScalar(lum+.35))
 }
 }
 // Roadside vegetation and exposed boulders.
 for(let a of stages){
 for(let i=0;i<7200;i++){
 let q=sample(rand(0,a.len),a,(rnd()>.5?1:-1)*rand(17,103));
 let {x,s}=q;if(a.north&&(x<440||x>mergeX-30)||tubeAt(x,s,10)||nearest(x,s).d<16.9)continue;
 let base=muchen?P(x,passDetail.bed(x,s),s):relief(x,s);base.y-=.34;
 const icy=muchen&&snowy(x,s);
 if((!a.north||icy||muchen&&i%2)&&x<mergeX-70&&i%3===1){
 let h=rand(5,19);
 let tilt=rand(0,TAU),shade=white.clone().multiplyScalar(rand(.64,1.32));
 for(let k=0;k<3;k++){
 let t=tilt+k*TAU/6,w=h*.245,dx=P(w*cos(t),0,w*sin(t));
 let l=base.clone().sub(dx),r=base.clone().add(dx);
 (icy?icyFirs:firs).quad(l,r,up(r,h),up(l,h),shade)
 }
 if(nearest(x,s).d<20)solid(x,s,.38)
 }else{
 let h=.36+Math.pow(rnd(),2)*(a.north?3.8:1.55);
 boulder(base,h);
 if(h>1.6&&nearest(x,s).d<18)solid(x,s,h*.64)
 }
 }
 }
 const basalt=shaded(basic(0xffffff,{vertexColors:true}),env);
 const compileStone=basalt.onBeforeCompile;
 basalt.customProgramCacheKey=()=>'basalt';
 basalt.userData.detailRange=550;
 basalt.onBeforeCompile=sh=>{
  compileStone(sh);sh.uniforms.stoneMap={value:passDetail.strata};
  sh.fragmentShader='uniform sampler2D stoneMap;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 uvRock=vec2(wp.x-.49*wp.z,wp.y+.55*wp.z);
   float textureRock=texture2D(stoneMap,uvRock*.4).r;
   outgoingLight*=vec3(.83,.9,1.)*(.49+.76*textureRock+.31*texture2D(stoneMap,wp.xz*.83).r);
   #include <opaque_fragment>`)
 };
 outcrops.finish(basalt).name='rock-faces';
 passDetail.plant(firs,wild,icyFirs);
 firs.finish(basic(0xffffff,{map:spruce,vertexColors:true,alphaTest:.43}));
 if(muchen){
  const frosted=texture(512,1024,c=>{
   c.drawImage(spruce.image,0,0);
   c.globalCompositeOperation='source-atop';
   for(let i=0;i<850;i++){
    c.fillStyle=i%3?'#d6e5f1a6':'#f7fcffcc';
    c.beginPath();c.ellipse(rand(-50,512),rand(0,940),rand(17,90)*.46,rand(2,10),sin(i*2.4)*.42,0,TAU);c.fill()
   }
  });
  icyFirs.finish(basic(0xffffff,{map:frosted,vertexColors:true,alphaTest:.43})).name='muchen-snow-pines'
 }
 for(let i=0;i<9;i++)turbine(mergeX+100+137*i,-128-65*sin(i*.93));
 for(let i=0;i<6;i++)turbine(mergeX-70+233*i,215+74*sin(i));
 for(let i=0;i<43000;i++){
 let a=stages[i%2],q=sample(rand(0,a.len),a,(rnd()<.5?-1:1)*rand(12,29));
 if((muchen&&snowy(q.x,q.s))||tubeAt(q.x,q.s,3)||nearest(q.x,q.s).d<13.4)continue;
 let u=muchen?P(q.x,passDetail.bed(q.x,q.s),q.s):relief(q.x,q.s),v=u.clone().add(P(.93,0,.37)),h=rand(.22,.86);
 wild.quad(u,v,up(v,h),up(u,h),color(i%2?0xd4bc8c:0xf7dc95))
 }
 wild.finish(basic(0xffffff,{map:grassTuft,vertexColors:true,alphaTest:.47}));
 function portal(x,label,accent,sub){
 let h=5.65;
 for(let j of [-1,1]){
 let u=P(x,ground(x,j*12.4)-.24,j*12.4);
 block(u,.76,h+4.2,.85,0x112638);block(up(u,.36),.85,1.4,1.13,accent);
 for(let k=0;k<6;k++)block(up(u,1.95+k*.54),.84,.16,.93,accent)
 }
 let panel=texture(1536,256,(c,w,h)=>{
 c.fillStyle='#0a1c2b';c.fillRect(0,0,w,h);
 let hex='#'+color(accent).getHexString();c.fillStyle=hex;c.fillRect(0,0,w,13);c.fillRect(0,h-13,w,13);
 c.textAlign='center';c.font='italic 900 112px Microsoft YaHei';c.fillStyle='white';c.fillText(label,w/2,143,1090);
 c.font='bold 44px Arial';c.fillStyle=hex;c.fillText(sub,w/2,211);
 for(let j of [0,1])for(let i=0;i<5;i++)for(let k=0;k<5;k++)if((i+k)%2)c.fillRect(28+j*(w-243)+i*37,35+k*37,37,37)
 });
 let o=mesh(new THREE.PlaneGeometry(25.62,4.27),basic(0xffffff,{map:panel}));
 o.position.copy(P(x,ground(x,0)+h+2.1,0));o.rotation.y=-Math.PI/2;
 }
 portal(30,muchen?'沐 尘 100    /    起 点':'云 岭    /    起 点',0xffce25,muchen?'MUCHEN   •   TIME TRIAL':'SKYLINE   •   RALLY     01');
 portal(392,'↖   北线  砂石       南线  柏油   ↗',0xffcf24,'NORTH    /    GRAVEL                        SOUTH    /    TARMAC');
 portal(mergeX+58,'合 流    /    冲 刺',0x57dbef,'FINAL   SECTOR');
 portal(finishX,'终 点    /    FINISH',0xffcf24,muchen?'MUCHEN   •   100':'SKYLINE   •   RALLY');
 for(let x of [0,finishX]){
 let point=(a,b)=>P(x+a,ground(x+a,b)+.099,b);
 for(let i=-21;i<21;i++)for(let j=0;j<3;j++)
 lines.quad(point(j*.5,i*.5),point(j*.5+.5,i*.5),point(j*.5+.5,i*.5+.5),point(j*.5,i*.5+.5),color((i+j)%2?0xffffff:0x191f25))
 }
 for(let x0 of [0,410,mergeX,finishX-50])for(let j of [-1,1])for(let i=0;i<14;i++){
 let x=x0+(x0===410?-1:1)*(i*5+10),s=j*13.8;
 let u=P(x,ground(x,s),s),co=x0===410||x0===mergeX?(j>0?0xff8532:0x16c6ed):i%2?0xffcf24:0x152139;
 block(u,4.85,1.1,.7,co);
 if(i%2===0){rod(u,up(u,6),.065,0x212b35);block(up(u,2.3),.18,3.8,1.16,co)}
 }
 buildTunnels(passDetail.rockMaterial,noise,passDetail.strata);
 for(let b of [env,lines,paving])b.finish(shaded(basic(0xffffff,{map:b===paving?asphalt:null,vertexColors:true}),b))
}
if(rally)buildRidge();

