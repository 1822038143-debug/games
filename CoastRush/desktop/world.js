'use strict';
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
document.getElementById('view').append(renderer.domElement);
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(59,1,.12,3300);
scene.fog=new THREE.FogExp2(0xf2d9bd,.00148);
const sun=new V(-.57,.37,-.795).normalize();
let sunlight=new THREE.DirectionalLight(0xffead3,2.22);sunlight.position.copy(sun);
const environmentHemisphere=new THREE.HemisphereLight(0xfffaff,0xc3a596,1.63);
scene.add(environmentHemisphere,sunlight);
const environmentTint={value:new THREE.Color(0xffffff)};
const color=c=>new THREE.Color(c);
function mesh(g,m,parent=scene){let a=new THREE.Mesh(g,m);parent.add(a);return a}
const basic=(c,opts={})=>new THREE.MeshBasicMaterial({color:c,side:THREE.DoubleSide,...opts});
function texture(w,h,draw){
 let c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
 let t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t
}
const loader=new THREE.TextureLoader();
function surface(name,linear=false){
 let t=loader.load(assets[name]);if(!linear)t.colorSpace=THREE.SRGBColorSpace;
 t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t
}
const panorama=surface('sky'),grassMap=surface('grass'),asphalt=surface('road'),asphaltNormal=surface('normal',true);
const reflectionCode=`
 uniform sampler2D panorama;
 vec3 skyColor(vec3 d){
 vec2 uv=vec2(.532-atan(d.x,-d.z)/6.283185,.5+asin(clamp(d.y,-1.,1.))*.25);
 vec3 col=textureLod(panorama,uv,0.65).rgb;
 float r=length(d-normalize(vec3(-.405,.192,-.875)));
 return col*1.16+vec3(1.,.67,.29)*(.31*exp(-6.*r)+1.4*exp(-25.*r)+3.0*exp(-74.*r));
 }`;
const sky=mesh(new THREE.SphereGeometry(2300,40,26),new THREE.ShaderMaterial({
 side:THREE.BackSide,depthWrite:false,uniforms:{panorama:{value:panorama},environmentTint},
 vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);'+(mapId==='rally'?'gl_Position.z=gl_Position.w;':'')+'}',
 fragmentShader:'uniform vec3 environmentTint;'+reflectionCode+`varying vec3 v;
 void main(){gl_FragColor=vec4(skyColor(normalize(v))*environmentTint,1.);
 #include <colorspace_fragment>
 }`
}));
// Draw the sky after solid geometry. Depth testing skips hidden sky pixels.
sky.renderOrder=mapId==='rally'?100:-100;
const P=(x,y,s)=>new V(x,y,-s);
const pos=(p,z=0,d=0,y=0)=>{
 let x=p.x+cos(p.h)*z+sin(p.h)*d,s=p.s-sin(p.h)*z+cos(p.h)*d;
 return P(x,(cityMode?deckY(p,x,s):ground(x,s))+y,s)
};
// Keep the skyline. Reject distant tiles of small static details in the
// main view, the road mirror and all six reflection faces together.
const detailTiles=[];
function limitDetail(tile,range){
 tile.geometry.computeBoundingSphere();
 const {center,radius}=tile.geometry.boundingSphere;
 detailTiles.push({tile,center,limit:(range+radius)**2})
}
function updateDetail(center){
 for(const item of detailTiles)item.tile.visible=item.center.distanceToSquared(center)<item.limit
}
class Batch{
 constructor(){this.xyz=[];this.rgb=[];this.uv=[]}
 tri(a,b,c,col,uv){
  this.xyz.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z);
  for(let i=0;i<3;i++)this.rgb.push(col.r,col.g,col.b);
  if(uv)this.uv.push(...uv)
 }
 quad(a,b,c,d,col,v0=0,v1=1,u0=0,u1=1){
  this.tri(a,b,c,col,[u0,v0,u1,v0,u1,v1]);this.tri(a,c,d,col,[u0,v0,u1,v1,u0,v1])
 }
 finish(mat=basic(0xffffff,{vertexColors:true}),parent=scene){
  // Let the renderer reject map sectors outside the camera frustum.
if(this.xyz.length>45000){
 const group=new THREE.Group(),tiles=new Map();
 parent.add(group);
 const xyz=this.xyz,rgb=this.rgb,uv=this.uv;
 const hasUV=!!mat.map&&uv.length*3===xyz.length*2;
 for(let i=0;i<xyz.length;i+=9){
  const key=Math.floor(xyz[i]/210)*4096+Math.floor(xyz[i+2]/210);
  let tile=tiles.get(key);
  if(!tile){tile=[];tiles.set(key,tile)}
  tile.push(i)
 }
 for(const indices of tiles.values()){
  let geo=new THREE.BufferGeometry();
  for(const [key,array,size] of [['position',xyz,3],['color',rgb,3],['uv',uv,2]]){
   if(size===2&&!hasUV)continue;
   const dst=new Float32Array(indices.length*size*3);
   let j=0;
   for(const i of indices){
    let a=i/3*size;
    for(let k=0;k<size*3;k++)dst[j++]=array[a+k]
   }
   geo.setAttribute(key,new THREE.BufferAttribute(dst,size))
  }
  const tile=mesh(geo,mat,group);
  if(rally||cityMode){
   tile.matrixAutoUpdate=false;
   if(cityMode)limitDetail(tile,mat.userData.detailRange||1350);
   else if(mat.userData.detailRange)limitDetail(tile,mat.userData.detailRange);
   else if(this===wild)limitDetail(tile,340);
   else if(this===env||this===lines)limitDetail(tile,1030);
   else if(mat.alphaTest)limitDetail(tile,1550);
   else if(mat.userData.flat)limitDetail(tile,2650)
  }
 }
 this.xyz=[];this.rgb=[];this.uv=[];return group
}

 let geo=new THREE.BufferGeometry();
  for(let [k,v,n] of [['position',this.xyz,3],['color',this.rgb,3],['uv',this.uv,2]])if(v.length)geo.setAttribute(k,new THREE.Float32BufferAttribute(v,n));
  this.xyz=[];this.rgb=[];this.uv=[];return mesh(geo,mat,parent)
 }
}
const turf=new Batch(),leaves=new Batch(),wild=new Batch(),env=new Batch(),shade=new Batch(),lines=new Batch(),paving=new Batch();
const white=color(0xffffff),dark=color(0x273344),up=(p,y)=>p.clone().add(new V(0,y,0));
function rod(a,b,r,c,r2=r,n=6,batch=env){
 let dir=b.clone().sub(a).normalize(),u=new V(0,0,1).cross(dir);
 if(u.lengthSq()<.001)u.set(1,0,0);
 u.normalize();let v=dir.clone().cross(u),prev,prev2;
 for(let i=0;i<=n;i++){
 let w=u.clone().multiplyScalar(cos(i*TAU/n)).addScaledVector(v,sin(i*TAU/n));
 let x=a.clone().addScaledVector(w,r),y=b.clone().addScaledVector(w,r2);
 if(i){
 let co=color(c).multiplyScalar(.51+.56*max(0,w.dot(sun)));
 batch.tri(prev,x,y,co);batch.tri(prev,y,prev2,co);
 if(r2)batch.tri(prev2,y,b,color(c))
 }
 prev=x;prev2=y
 }
}
function block(p,w,h,d,c,angle=0){
 const pt=(x,z)=>p.clone().add(P(w*x*cos(angle)+d*z*sin(angle),0,d*z*cos(angle)-w*x*sin(angle)));
 let corners=[pt(-.5,-.5),pt(.5,-.5),pt(.5,.5),pt(-.5,.5)];
 corners.forEach((a,i)=>{
 let b=corners[(i+1)%4];env.quad(a,b,up(b,h),up(a,h),color(c).multiplyScalar([.69,.48,1,.91][i]))
 });
 env.quad(...corners.map(a=>up(a,h)),color(c))
}
function shadow(x,s,w,d){let pt=(a,b)=>P(x+w*a,ground(x+w*a,s+d*b)+.029,s+d*b);
 shade.quad(pt(-1,-1),pt(1,-1),pt(1,1),pt(-1,1),white)}
function land(){
 for(let s=-690;s<1370;s+=5){
 function point(i,t){
 let x=i*5+coast(t);
 return P(x,ground(x,t)-(i<0?16:0),t)
 }
 let a=point(-1,s),b=point(-1,s+5);
 for(let i=0;i<=270;i++){
 let c=point(i,s),d=point(i,s+5);
 let k=.84+.075*sin(i*.17+s*.08)+.064*cos(i*.33-s*.096)+rand(-.05,.05);
 let col=color(!i?0xbd8664:i<3?0xebce91:0xffedc8).multiplyScalar(k);
 turf.tri(a,b,c,col);turf.tri(c,d,b,col.clone().multiplyScalar(rand(.96,1.04)));a=c;b=d
 }
 }
 // Ridged highlands beyond the driveable area.
 const ridge=(a,b)=>.5+.26*sin(a*.017+sin(b*.024))+.14*sin(a*.058+b*.029)+.07*cos(a*.094-b*.13)+.042*sin(a*.32+b*.18);
 function landPt(x,s){
 let t=max((x-1130)/400,(-x-510)/400,(s-1170)/400,(-s-535)/400);
 let h=(45+ridge(x,s)*297)*clamp(t,0,1);
 if(x<0)h*=.48;
 return P(x,h-16,s)
 }
 for(let i=0;i<4;i++)for(let j=-1200;j<1900;j+=10)for(let k=0;k<730;k+=10){
 let q=(a,b)=>i===0?landPt(j+a,1170+k+b):i===1?landPt(j+a,-535-k-b):i===2?landPt(1130+k+b,j+a):landPt(-510-k-b,j+a);
 let a=q(0,0),b=q(10,0),c=q(0,10),d=q(10,10);
 let m=color(a.y>156?0x9f9489:0x454749).multiplyScalar(clamp(.81+(a.y-b.y)*.045,.44,1.12));
 env.tri(a,b,c,m);env.tri(c,d,b,m)
 }
 let ocean=mesh(new THREE.PlaneGeometry(3300,3800),new THREE.ShaderMaterial({
 vertexShader:'varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
 fragmentShader:`varying vec3 p;void main(){
 vec3 v=normalize(p-cameraPosition);float h=clamp(length(p-cameraPosition)/850.,0.,1.);
 float shimmer=.5+.24*sin(p.z*5.+sin(p.x*1.7)+cos(p.z*2.))+.23*sin(p.z*3.6+sin(p.x*1.3));
 float k=exp(-9.*abs(v.x+.42))*smoothstep(.58,.99,shimmer);
 gl_FragColor=vec4(mix(vec3(.1,.48,.55),vec3(.34,.55,.62),smoothstep(0.,.3,h))+vec3(.58,.25,.14)*h+(.04+1.3*k)*shimmer,1.);}`
 }));ocean.rotation.x=-Math.PI/2;ocean.position.set(-1650,-9,-300);
}
function pave(arr){
 let w=arr[0].w,major=!arr[0].id;
 for(let i=0;i<arr.length-1;i++){
 let p=arr[i],q=p.next;
 function band(l,r,col,h=.083,b=lines,u0=0,u1=1){
 b.quad(pos(p,l,0,h),pos(p,r,0,h),pos(q,r,0,h),pos(q,l,0,h),color(col),p.l/14,q.l/14,u0,u1)
 }
 // Wide coast roads must follow the cross slope; keep texture UVs continuous.
 const strips=campus?1:4;
 for(let k=0;k<strips;k++){
  const u=k/strips,v=(k+1)/strips;
  band((2*u-1)*w,(2*v-1)*w,major?0xffffff:0xdedce5,major?.062:.04,paving,u,v)
 }
 let crossing=major?roads.slice(1).some(a=>[a[0],a.at(-1)].some(k=>hypot(p.x-k.x,p.s-k.s)<12)):nearest(p.x,p.s,true).d<main[0].w+1;
 for(let j of [-1,1]){
 if(!crossing){
 band(j*(w-.77),j*(w-.56),0xfff8ec);
 band(j*w,j*(w+.55),0xc2ad93,.032);
 if(!campus&&major&&i%4===0)band(j*3.5,j*3.6,0xe8e7df);
 }
 if(campus&&major&&i%3===0)band(-.08,.08,0xffd17b);else if(!campus&&major)band(j*.075,j*.20,0xffce50);
 if(!campus&&!crossing&&i%6===0&&major){
 let a=pos(p,j*(w+1));rod(a,up(a,1),.095,0xf9eee0,.078,4);rod(up(a,.71),up(a,.94),.105,0x252b3a,.105,4)
 }
 }
 if(!major&&i%4<2&&!crossing)band(-.08,.08,0xfff1c8)
 }
}

const shadowAtlas=texture(4096,4096,c=>{
 c.fillStyle='white';c.fillRect(0,0,4096,4096);c.scale(2.25,2.25);c.translate(180,610);
 c.fillStyle=c.strokeStyle='#656276';c.lineCap='round';
});
const brush=shadowAtlas.image.getContext('2d');
function treeShadow(x,s,h,width,kind){
 const dx=h*1.26,ds=-h*2.52,c=brush;
 c.save();c.translate(x,s);
 c.beginPath();c.moveTo(0,0);c.lineTo(dx,ds);c.lineWidth=kind===0?.58:width;c.stroke();
 c.translate(dx,ds);
 if(!kind){
  for(let i=0;i<13;i++){
   let a=i*2.4;
   c.save();c.rotate(a);c.beginPath();c.ellipse(h*.19,0,h*.225,h*.04,0,0,TAU);c.fill();c.restore()
  }
 }else if(kind===2)c.fillRect(-width*.5,-width*.5,width,width);
 c.restore()
}
function shaded(mat,b){mat.userData.flat=b!==env;mat.customProgramCacheKey=()=>b===turf?"grass":b===paving?"asphalt":"stone";
 mat.onBeforeCompile=sh=>{
 Object.assign(sh.uniforms,shadeUniforms,{environmentTint});if(b===paving)Object.assign(sh.uniforms,wetUniforms);sh.uniforms.roadN={value:asphaltNormal};sh.uniforms.grass={value:grassMap};sh.uniforms.atlas={value:shadowAtlas};
 sh.vertexShader='varying vec3 wp;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwp=position;');
 sh.fragmentShader='uniform vec3 environmentTint;'+sunShader+(b===paving?mirrorShader:'')+'\n'+(b===turf?'#define TURF\n':b===paving?'#define ROAD\n':'')+'uniform sampler2D grass;uniform sampler2D roadN;uniform sampler2D atlas;varying vec3 wp;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
 vec2 coord=(vec2(wp.x,-wp.z)+vec2(180.,610.))*2.25/4096.;
 float ht=${campus?"0.":"2.2*sin(-wp.z*.015)+4.*sin(-wp.z*.006)+4.*sin(wp.x*.012)+0.018*wp.x+1.8*cos(wp.x*.02-wp.z*.022)"};
 #ifdef TURF
 vec3 grassTone=texture2D(grass,wp.xz*.212).rgb;
 vec3 patchTone=texture2D(grass,wp.zx*.039).rgb;
 outgoingLight*=mix(grassTone,patchTone,.28)*vec3(2.2,4.1,2.31)+vec3(.05,.068,.022);
 ${muchen?`
 float snowCover=smoothstep(2120.,2380.,wp.x)*(1.-smoothstep(4240.,4500.,wp.x))*smoothstep(50.,85.,-wp.z);
 vec3 snowColor=vec3(.66,.76,.86)*(.76+.5*patchTone.g+.43*grassTone.r);
 outgoingLight=mix(outgoingLight,snowColor,snowCover);
 `:''}
 #endif
 #ifdef ROAD
 vec2 tile=vMapUv*3.5;
${cityMode?' tile.y*= '+(Math.round(L/4)/(L/4)).toFixed(9)+';':''}
 vec3 nor=texture2D(roadN,tile).rgb*2.-1.;
 vec3 asphaltCol=texture2D(map,tile).rgb;
 vec3 eye=normalize(cameraPosition-wp);
 float fres=pow(1.-max(0.,eye.y),6.);
 float glint=pow(max(0.,dot(reflect(-eye,normalize(vec3(nor.x*.26,1.,nor.y*.26))),solarDir)),19.);
 float lane=cos(vMapUv.x*50.26548);
 float wet=smoothstep(.05,.24,texture2D(map,vMapUv*.76).r);
 float speckle=texture2D(roadN,wp.xz*.55).b;
 float tire=pow(.5+.5*cos(vMapUv.x*50.26548),2.);
 vec3 sheen=mix(vec3(.19,.28,.36),vec3(.8,.66,.44),glint);
 outgoingLight=asphaltCol*(.54-.115*tire-.18*wet)+sheen*fres*(.08+.37*wet)*speckle+glint*vec3(.44,.33,.22)*(.36+nor.x*.2);
 // Road-space wear, inset cast-iron covers and sealed joints.
 float roadRange=distance(cameraPosition,wp);
 float wearTint=1.;
 if(detailLevel>.5&&roadRange<74.){
  vec2 m=vec2(vMapUv.x*22.,vMapUv.y*14.);
  float seed=fract(sin(floor(m.y/39.)*17.39)*731.62);
  vec2 local=vec2(m.x-4.-14.*seed,mod(m.y,39.)-13.);
  float joint=abs(local.y-4.*sin(local.x*.4)-.27*sin(local.x*2.)-.064*sin(local.x*13.)-.022*nor.x);
  float seal=(1.-smoothstep(.009,.027+fwidth(joint),joint))*smoothstep(.33,.73,seed);
  vec2 box=abs(local-vec2(1.4,7.))+.04*nor.xy;
  float repairArea=1.-smoothstep(.0,.08,max(box.x-1.05,box.y-1.68));
  float ring=length(local);
  float iron=1.-smoothstep(.34,.36+fwidth(ring),ring);
  float grate=.34+.29*step(0.,sin(local.x*104.)*sin(local.y*104.))+.32*smoothstep(.28,.32,ring);
  float skid=.5+.5*cos((m.x+.18*sin(m.y*.21))*3.8);
  wearTint=mix(1.,mix(1.-.23*repairArea-.53*seal-.14*pow(skid,8.)*smoothstep(.1,.5,seed),grate,iron),1.-smoothstep(18.,72.,roadRange));
 }
 outgoingLight*=.76+.24*smoothstep(.0,.15,min(vMapUv.x,1.-vMapUv.x));
${rally?` // Trail wear follows lateral position and distance through the bend.
 float passMask=${muchen?'1.':'smoothstep(8910.,9010.,vMapUv.y*14.)*(1.-smoothstep(9580.,9670.,vMapUv.y*14.))'};
 float offset=.041*sin(vMapUv.y*.62)+.023*sin(vMapUv.y*1.27);
 float wheel=abs(abs(fract((vMapUv.x+offset)*4.)-.5)-.154);
 float rut=(1.-smoothstep(.025,.105,wheel))*(.32+.68*wet);
 float verge=1.-smoothstep(.01,.09,min(vMapUv.x,1.-vMapUv.x));
 vec2 m=vec2(vMapUv.x*12.,vMapUv.y*.98);
 float repair=(1.-smoothstep(.31,.37,abs(fract(m.x+.13*sin(m.y))-.5)))
              *(1.-smoothstep(.09,.11,abs(fract(m.y)-.5)))*step(.75,fract(sin(dot(floor(m),vec2(17.,39.)))*721.1));
 outgoingLight*=1.-passMask*(.31*rut+.19*repair);
 outgoingLight+=passMask*verge*asphaltCol*vec3(.26,.16,.074);
`:''}
 #endif
 ${campus&&b===env?`
 vec3 norm=normalize(cross(dFdx(wp),dFdy(wp)));
 float lum=.75+.34*max(0.,dot(norm,normalize(vec3(-.6,.8,-.8))));
 float vertical=wp.y/.56, horizontal=(wp.x+.94*wp.z)/1.5;
 float edge=abs(fract(vertical)-.5);
 float v=1.-smoothstep(.01,.035,.5-edge);
 float u=1.-smoothstep(.01,.023,abs(fract(horizontal)-.5));
 outgoingLight*=lum*(1.-.15*max(v,u)*clamp(1.-length(cameraPosition-wp)*.0045,0.,1.));
 outgoingLight*=.71+.29*smoothstep(0.,2.,wp.y);
 `:""}
 float shadow=1.-texture2D(atlas,vec2(coord.x,1.-coord.y)).r;
 float nearShade=shadeAt(wp);
 float baked=shadow*(1.-smoothstep(.15,1.6,abs(wp.y-ht)))*.48;
 outgoingLight*=1.-vec3(.67,.55,.40)*max(nearShade,baked);
 outgoingLight*=vec3(1.07,1.,.92);
 #ifdef ROAD
 float pooled=smoothstep(.062,.26,texture2D(map,vMapUv*vec2(1.92,.61)).r);
 float film=.42+.54*pooled+.13*tire;
 ${rally?'film=mix(film,.22+.42*pooled+.32*rut,passMask);':''}
 outgoingLight=wetSurface(outgoingLight,wp,nor,eye,film);
 float vehicleShade=0.;
 if(dayLight>.05&&roadRange<70.){
  for(int i=0;i<5;i++){
   vec4 car=carFoot[i];vec3 delta=wp-car.xyz;
   if(abs(delta.y)>2.||dot(delta.xz,delta.xz)>121.)continue;
   vec2 axis=vec2(sin(car.w),-cos(car.w));
   vec2 shift=solarDir.xz/max(.18,solarDir.y)*.59;
   vec2 local=delta.xz+shift;
   vec2 crossAxis=vec2(axis.y,-axis.x);
   vec2 ext=vec2(.90,2.07)+abs(vec2(dot(shift,crossAxis),dot(shift,axis)))*.86;
   vec2 offset=abs(vec2(dot(local,crossAxis),dot(local,axis)))-ext;
   vehicleShade=max(vehicleShade,1.-smoothstep(-.19,.22,max(offset.x,offset.y)));
  }
 }
 vec3 ray=reflect(-eye,normalize(vec3(nor.x*.25,1.,nor.y*.27)));
 float streak=pow(max(0.,dot(ray,solarDir)),165.)*duskGlow*(1.-nearShade);
 outgoingLight+=vec3(1.,.54,.18)*streak*(.12+rainGloss*.78)*(.63+nor.x);
 outgoingLight*=wearTint*(1.-.56*vehicleShade*dayLight);
 
 #endif
 ${rally&&(b===paving||b===lines)?tunnels.map(t=>`
 if(wp.x>=${t.from}.&&wp.x<=${t.to}.&&abs(-wp.z-(${t.s.toFixed(3)}))<12.5){
 float pool=pow(.5+.5*cos((wp.x-${t.from}.-2.)*.418879),2.);
 float center=abs(-wp.z-(${t.s.toFixed(3)}));
 float head=1.-smoothstep(8.,55.,distance(wp,cameraPosition));
 float light=.18+.36*pool+.44*head+.12*smoothstep(7.,11.,center);
 outgoingLight=outgoingLight*vec3(.79,.9,1.)*light+vec3(.024,.033,.045)*pool;
 }`).join(''):""}
 ${muchen&&b===lines?`
 vec3 gritDetail=texture2D(map,wp.xz*.36).rgb;
 float rutShade=texture2D(grass,wp.zx*.042).r;
 outgoingLight=mix(outgoingLight,gritDetail*.67,.29)*(.77+rutShade*.68);
 `:''}
 ${b===lines?'outgoingLight*=.67+.25*texture2D(roadN,wp.xz*.72).x;':''}
 // A short headlight pool keeps the lane visible after dark.
 float beam=1.-smoothstep(8.,72.,distance(wp,cameraPosition));
 outgoingLight*=mix(environmentTint,vec3(1.),beam*.57*(1.-environmentTint.r));
 #include <opaque_fragment>`);
 };return mat
}
const frond=texture(256,1024,(c,w,h)=>{
 c.strokeStyle='#b8a565';c.beginPath();c.moveTo(128,1024);c.lineTo(128,0);c.lineWidth=5;c.stroke();
 for(let i=0;i<97;i++)for(let j of [-1,1]){
 let t=i/97,y=h*(1-t),dx=j*Math.pow(sin(t*Math.PI),.54)*rand(91,127),dy=rand(44,128);
 c.fillStyle=['#b0b861','#738439','#526b35','#a1af5e','#859842'][i%5];c.beginPath();c.moveTo(128,y);
 c.quadraticCurveTo(128+dx*.74,y-29,128+dx,y-dy);
 c.quadraticCurveTo(128+dx*.68,y-13,128,y+14);c.fill()
 }
});
const grassTuft=texture(128,128,c=>{
 for(let i=0;i<138;i++){
 let x=rand(15,113),dx=rand(-24,24),h=rand(39,126);
 c.fillStyle=['#cfba67','#94813f','#aa9d56','#867d3a'][i%4];
 c.beginPath();c.moveTo(x,128);c.lineTo(x+dx,128-h);c.lineTo(x+3,128);c.fill()
 }
});
function palm(x,s,h){
 treeShadow(x,s,h,0,0);
 let base=P(x,ground(x,s)-.18,s),tip=base.clone().add(P(rand(-1.6,1.6),h,rand(-1,1)));
 for(let j=0;j<16;j++){
 let pt=t=>base.clone().lerp(tip,t).add(P(sin(t*Math.PI)*.26,0,.16*sin(t*3)));
 rod(pt(j/16),pt((j+1)/16),.28-.12*j/16,j%2?0x886449:0x73523b,.25-.12*j/16,6)
 }
 solid(x,s,.27);shadow(x,s,2.5,2);
 for(let i=0;i<24;i++){
 let t=i*2.4,k=h*rand(.3,.55),lift=rand(-.36,1.17);
 let co=color([0x929f78,0xc0c3ac,0xf3e5c9,0x677350][i%4]);
 function leaf(u,side){
 let wide=k*.159*side;
 return tip.clone().add(P(k*u*sin(t)+wide*cos(t),k*(lift*u+.34*u-.82*u*u)-wide*.18,k*u*cos(t)-wide*sin(t)))
 }
 for(let j=0;j<6;j++){
 let u=j/6,v=(j+1)/6;leaves.quad(leaf(u,-1),leaf(u,1),leaf(v,1),leaf(v,-1),co,u,v)
 }
 }
}
function pine(x,s,h){
 treeShadow(x,s,h,h*.18,1);
 let a=P(x,ground(x,s)-.2,s);solid(x,s,.45);shadow(x,s,2.4,2);
 rod(a,up(a,h*.4),.24,0x493428);rod(up(a,h*.13),up(a,h*.51),h*.106,0x204735,h*.125,6);rod(up(a,h*.5),up(a,h),h*.13,0x326341,.085)
}
function villa(x,s,w){
 let a=P(x,ground(x,s)-1.4,s),h=rand(6,11);
 treeShadow(x,s,h-1.4,w,2);solid(x,s,w*.6);block(a,w,h,w,0xffedd6);block(up(a,h),w+.6,.4,w+.6,0xf7d7b1);
 for(let j=0;j<3;j++){
 let p=up(a,h-3);p.x-=w/2;p.z+=w*(j-1)*.28;
 block(p,.14,1.9,w*.2,0x316077);block(up(p,2),1.25,.22,w*.26,0xeb7951)
 }
 block(up(a,h+.35),w*.65,2.2,w*.63,0xfff6df);
 for(let j=-1;j<=1;j++){
 let p=up(a,h-3.2);p.z+=w*.5+.04;p.x+=w*.29*j;
 block(p,w*.219,2.21,.22,0x273c49);block(up(p,2.26),w*.262,.16,.96,0xf3e4cb);
 block(p,.12,2.21,.25,0xcdb89c);block(up(p,1.77),w*.225,.11,.25,0xfff6e4);
 block(up(p,-3.88),w*.206,2.66,.26,0x694537)
 }
 let rail=up(a,h-3.45);rail.z+=w*.5+.91;
 block(rail,w+.28,.22,2.25,0xede1cc);
 rail.z+=1;block(up(rail,1.15),w+.2,.078,.095,0x263947);
 for(let i=0;i<=16;i++){let at=rail.clone();at.x+=w*(i/16-.5);block(at,.061,1.2,.055,0x3e4552)}
 
}
const rotors=[];
function turbine(x,s){
 let p=P(x,ground(x,s)-1,s),a=up(p,48);
 solid(x,s,1.7);rod(p,a,1.45,0xf8f6ff,.74,10);
 let group=new THREE.Group();group.position.copy(a);group.rotation.y=-.56;scene.add(group);
 let b=new Batch();
 for(let i=0;i<3;i++){
 let t=TAU*i/3;let pt=(r,l)=>P(sin(t)*r+cos(t)*l,cos(t)*r-sin(t)*l,-1.2);
 b.quad(pt(0,-.3),pt(6,-1.45),pt(25,.5),pt(6,.74),white)
 }
 rotors.push(b.finish(undefined,group))
}
function balloon(x,y,s,c){
 let a=P(x,y,s),r=rand(6,10);
 for(let i=0;i<20;i++){
 let at=(j,k)=>a.clone().add(P(sin(j*TAU/20)*r*sin(k),cos(k)*r*(k>1.57?1.42:1),cos(j*TAU/20)*r*sin(k)));
 for(let j=0;j<12;j++){
 let t=j*.243,b=t+.243;
 env.quad(at(i,t),at(i+1,t),at(i+1,b),at(i,b),color((i%5===0||j===8)?0xfff8df:c).multiplyScalar(.72+.22*cos(t)-.24*sin(i*.314)))
 }
 }
 block(up(a,-1.83*r),2.6,2.5,2.6,0x7e412a);
 rod(up(a,-1.64*r),up(a,-1.35*r),.57,0xfca133,1.8)
}
function landscape(){
 land();roads.forEach(pave);
 for(let s=-280;s<1000;s+=rand(11,23)){
 let x=coast(s)+rand(5,14);
 if(nearest(x,s).d>13)palm(x,s,rand(7,14));
 }
 for(let x of [13,19,34,47,65,80]){
 for(let s=16;s<194;s+=rand(20,34)){
 let xx=x+rand(-3,3);if(nearest(xx,s).d<15)continue;
 if(x>30&&rnd()<.64)villa(xx,s,rand(9,14));else palm(xx,s,rand(8,16))
 }}
 for(let i=0;i<1800;i++){
 let x=rand(17,1150),s=rand(-510,1140),d=nearest(x,s).d;
 if(d<15||(x<94&&s>0&&s<200))continue;
 if(i%17===0&&d>18)villa(x,s,rand(9,15));
 else if(i%11===0&&d<35)palm(x,s,rand(7,14));
 else pine(x,s,rand(5,14))
 }
 for(let i=0;i<10;i++)turbine(1010+40*sin(i),i*108);
 for(let i=0;i<6;i++)turbine(80+i*100,1060+60*sin(i));
 for(let [x,h,s,c] of [[-27,37,163,0xff4d37],[52,60,237,0xffae16],[-220,53,357,0x15b4b0],[310,68,580,0xff3446],[552,64,55,0xf04a71],[720,100,720,0xf59a22],[155,57,-365,0x24a5d8]])balloon(x,h,s,c);
 for(let i=0;i<40000;i++){
 let p=sample(rand(0,L),main,(rnd()<.5?-1:1)*rand(11.5,23)),x=p.x,s=p.s;
 if(x<coast(s)||nearest(x,s).d<11)continue;
 let a=pos(p,0,0,.01),b=up(a,rand(.12,.43));b.x+=.12;
 let left=a.clone().add(P(-.65,-.04,.28)),right=a.clone().add(P(.65,-.04,-.28));wild.quad(left,right,up(right,b.y-a.y),up(left,b.y-a.y),color(0xcecf8e))
 }
 for(let s=-240;s<935;s+=4){
 let x=coast(s)+2,a=P(x,ground(x,s),s),xx=coast(s+4)+2,b=P(xx,ground(xx,s+4),s+4);
 rod(a,up(a,.93),.085,0x425268);
 rod(up(a,.8),up(b,.8),.13,0xe7dfd4,.13,4)
 }
 for(let i=0;i<37;i++){
 let x=-rand(85,440),s=rand(-260,970),p=P(x,-9,s);
 rod(p,up(p,rand(2,12)),rand(6,28),0x6a6062,rand(2,6),13)
 }
 shadowAtlas.needsUpdate=true;
 for(let b of [env,lines,paving,turf]){
  const layer=b.finish(shaded(basic(0xffffff,{map:b===paving?asphalt:null,vertexColors:true}),b));
  if(b===turf)layer.name='terrain'
 }
 leaves.finish(basic(0xffffff,{map:frond,vertexColors:true,alphaTest:.42}));
 wild.finish(basic(0xffffff,{map:grassTuft,vertexColors:true,alphaTest:.47}));
 const soft=texture(128,128,c=>{let g=c.createRadialGradient(64,64,8,64,64,64);g.addColorStop(0,'#0009');g.addColorStop(1,'#0000');c.fillStyle=g;c.fillRect(0,0,128,128)});
 shade.finish(basic(0x231832,{map:soft,transparent:true,depthWrite:false}));
}
if(mapId==='coast')landscape();







