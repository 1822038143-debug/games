'use strict';
// Shared terrain and rock material for Songyun Pass and the Muchen valley.
// Only the visual mesh is refined. Driving still uses the original passHeight.
function songyun(relief,noise,hash){
 const x0=4000,x1=7200,foot=-1000;
 const inside=(x,s)=>x>x0&&x<=x1&&s> -1880&&s<= -600;
 const fade=(x,s)=>clamp(min(x-4800,6250-x,-s-620)/175,0,1);
 const cover=(x,s)=>noise(x*.018,s*.018)*.65+noise(x*.056,s*.056)*.35;
 // Match the coarse grid at the perimeter. Both sides of the foot seam
 // share exactly the same 10 m samples, including at the two end points.
 function height(x,s){
  let step=(x===x0||x===x1)?(s<foot?40:10):0;
  if(step&&s%step){
   let t=Math.floor(s/step)*step;
   return mix(relief(x,t).y,relief(x,t+step).y,(s-t)/step)
  }
  step=s===-1880?40:s===-600||s===foot?10:0;
  if(step&&x%step){
   let t=Math.floor(x/step)*step;
   return mix(relief(t,s).y,relief(t+step,s).y,(x-t)/step)
  }
  return relief(x,s).y
 }
 // R = meadow, G = snow retention, B = baked diffuse illumination.
 const heights=new Map(),patch=new THREE.Group();
 patch.name='ridge-ground';
 scene.add(patch);
 function build(lo,hi,step,west=x0,east=x1){
  // Share the interior vertices of each tile. Keep identical samples on the
  // border so frustum culling never opens a crack between adjacent tiles.
  const size=320;
  for(let left=west;left<east;left+=size)for(let start=lo;start<hi;start+=size){
   const right=min(left+size,east),cols=(right-left)/step+1,xyz=[],colors=[],indices=[];
   for(let s=start;s<=min(start+size,hi);s+=step){
    for(let x=left;x<=right;x+=step){
     let y=muchen?relief(x,s).y:height(x,s);
     if(muchen&&step===10){
      if((s===-1000||s===880)&&x%20)y=(relief(x-10,s).y+relief(x+10,s).y)/2;
      if((x===-80||x===10240)&&s%20)y=(relief(x,s-10).y+relief(x,s+10).y)/2
     }
     if(!muchen&&s>=foot)heights.set(x*4096+s,y);
     const k=muchen?step:s<foot?14:6;
     const n=new V(relief(x-k,s).y-relief(x+k,s).y,2*k,relief(x,s+k).y-relief(x,s-k).y).normalize();
     const grain=noise(x*.023,s*.029),woods=cover(x,s);
     const snow=muchen?clamp((x-2120)/155,0,1)*clamp((4500-x)/155,0,1)*clamp((s-55)/30,0,1)*(.42+.6*n.y):
      clamp((y-305+90*(n.y-.66)+68*(grain-.5))/86,0,1);
     const grass=clamp((n.y-.54)*2.8+(woods-.45)*.8,0,1)*clamp((267-y)/63,0,1);
     const light=(.48+.59*max(0,n.dot(sun))+.16*n.y)*(.83+.29*grain);
     const d=xyz.length/3;
     xyz.push(x,y,-s);
     colors.push(grass,snow,light);
     if(x>left&&s>start)indices.push(d-cols-1,d-cols,d-1,d-1,d-cols,d)
    }
   }
   const geo=new THREE.BufferGeometry();
   geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
   geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
   geo.setIndex(indices);
   mesh(geo,mat,patch)
  }
 }
 // Bake a seamless ridged field once. Two world-space scales break up the
 // snowline and provide finer strata without projecting asphalt cracks.
 const strata=texture(512,512,(ctx,w,h)=>{
  const data=ctx.createImageData(w,h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   let n=0;
   for(let k=4,g=.46;k<=256;k*=2,g*=.64){
    const a=x*k/w,b=y*k/h,i=Math.floor(a),j=Math.floor(b);
    const p=(u,v)=>hash((i+u)%k,(j+v)%k);
    const f=mix(mix(p(0,0),p(1,0),a-i),mix(p(0,1),p(1,1),a-i),b-j);
    n+=g*(1-abs(2*f-1))
   }
   let o=(x+y*w)*4;
   data.data[o]=clamp(136+370*(n-.79),0,255);
   data.data[o+3]=255
  }
  ctx.putImageData(data,0,0)
 });
 strata.colorSpace=THREE.NoColorSpace;
 const mat=basic(0xffffff,{vertexColors:true});
 // The reflected camera sits below the road. Do not let the underside
 // of the valley floor occlude the trees, guard rails and sky.
 mat.userData.flat=true;
 mat.customProgramCacheKey=()=>'songyun';
 mat.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,shadeUniforms,{environmentTint,meadow:{value:grassMap},scree:{value:strata}});
  sh.vertexShader='varying vec3 hill;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nhill=position;');
  sh.fragmentShader=sunShader+'uniform sampler2D meadow,scree; uniform vec3 environmentTint; varying vec3 hill;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 face=abs(normalize(cross(dFdx(hill),dFdy(hill))));
   vec3 axis=pow(face,vec3(3.));
   axis/=max(.001,axis.x+axis.y+axis.z);
   vec2 slopeUV=vec2(hill.x+.33*hill.z,hill.y*.84+hill.z*.48);
   vec3 fine=texture2D(meadow,hill.xz*.20).rgb;
   vec3 clump=texture2D(meadow,hill.zx*.019).rgb;
   float fold=texture2D(scree,slopeUV.yx*.012).r;
   slopeUV+=vec2(fold*2.3,fold*.74);
   // Project each band onto all three faces to keep grain on steep cuts.
   vec3 uv=hill*vec3(.021,.032,.021);
   vec3 coarse=vec3(texture2D(scree,uv.zy).r,texture2D(scree,uv.xz).r,texture2D(scree,uv.xy).r);
   float rock=dot(coarse,axis);
   vec3 grainUV=hill*vec3(.067,.089,.067)+.073*coarse;
   float veining=dot(axis,vec3(texture2D(scree,grainUV.zy).r,texture2D(scree,grainUV.xz).r,texture2D(scree,grainUV.xy).r));
   float crack=veining-.5;
   float cover=smoothstep(.16,.89,vColor.r+crack*.96);
   float snow=${muchen?'smoothstep(.02,.47,vColor.g)':'smoothstep(255.,328.,hill.y)'}*smoothstep(.11,.88,vColor.g+crack*.45+(rock-.5)*.71);
   vec3 granite=mix(vec3(.094,.102,.126),vec3(.35,.29,.24),clamp(rock+.59*crack,0.,1.));
   vec3 moss=(fine*.57+clump*.43)*vec3(1.17,1.9,1.1)+vec3(.05,.057,.024);
   moss=mix(moss,vec3(.28,.27,.14),smoothstep(.12,.35,clump.r)*.53);
   float seams=texture2D(scree,slopeUV*vec2(.084,.23)).r;
   float fault=smoothstep(.045,.12,abs(rock-.42+crack*.31));
   float lamina=hill.y*.63+hill.x*.061-hill.z*.13+rock*2.+crack*.31;
   float layer=smoothstep(.56,.97,cos(lamina*6.283))*(1.-smoothstep(.12,.67,fwidth(lamina)));
   granite*=vec3(.94,.98,1.04)*(.44+.33*seams+.19*fold+.77*veining)*(.73+.27*fault-.2*layer);
   cover*=smoothstep(.16,.67,face.y+.25*crack);
   float chips=texture2D(scree,hill.xz*.58).r;
   moss*=.82+.34*chips;
   vec3 terrain=mix(granite,moss,cover);
   ${muchen?'':`
   float margin=min(min(hill.x-4000.,7200.-hill.x),hill.z-600.);
   vec3 lowland=(.72*fine+.28*clump)*vec3(1.37,2.45,.55)+vec3(.03,.04,.005);
   terrain=mix(lowland,terrain,smoothstep(0.,78.,margin+max(0.,hill.z-1000.)));
   `}
   terrain=mix(terrain,vec3(.8,.91,1.)*(.91+crack*.36),snow);
   outgoingLight=terrain*vColor.b*environmentTint;
   outgoingLight*=1.-vec3(.66,.53,.39)*shadeAt(hill);
   #include <opaque_fragment>`);
 };
 // 5 m beside the road, 10 m along the visible mountain face.
 if(muchen){
  // All perimeter samples coincide with the 10 m valley grid. Keep a
  // continuous surface under the gravel shoulders even at the snow pass.
  build(-1000,880,10,-80,10240);
  for(const [lo,hi,x,z] of [[880,2320,-1520,11680],[-2440,-1000,-1520,11680],[-1000,880,-1520,-80],[-1000,880,10240,11680]]){
   build(lo,hi,20,x,z);
   // Original coarse mountain triangles consumed two snow jitter draws per cell.
   for(let i=0;i<(hi-lo)*(z-x)/800;i++)rnd()
  }
 }else{build(-1880,foot,10);build(foot,-600,5)}
 // Interpolate the same triangle that was drawn, even between grid nodes.
 function bed(x,s){
  if(muchen){
   const i=Math.floor(x/10)*10,j=Math.floor(s/10)*10,u=(x-i)/10,v=(s-j)/10;
   const a=relief(i,j).y,b=relief(i+10,j).y,c=relief(i,j+10).y,d=relief(i+10,j+10).y;
   return u+v<1?a+(b-a)*u+(c-a)*v:d+(b-d)*(1-v)+(c-d)*(1-u)
  }
  const i=Math.floor(x/5)*5,j=Math.floor(s/5)*5,u=(x-i)/5,v=(s-j)/5;
  const key=i*4096+j,a=heights.get(key),b=heights.get(key+20480),c=heights.get(key+5),d=heights.get(key+20485);
  return u+v<1?a+(b-a)*u+(c-a)*v:d+(b-d)*(1-v)+(c-d)*(1-u)
 }
 function plant(firs,wild,icyFirs){
  alpineForest(hash,bed,noise,firs,icyFirs);
  if(muchen)return;
  // Separate stream so the location of existing colliders never changes.
  let id=0;
  const random=()=>hash(++id,9317);
  for(let i=0;i<4100;i++){
   const x=4930+random()*1180,s=-998+random()*360;
   let dense=cover(x,s);
   if(random()>fade(x,s)*clamp((dense-.32)*2.9,0,1))continue;
   const near=nearest(x,s),d=near.d;
   if(d<24||s> -705||x>5980)continue;
   // Keep the inside of the hairpin open from entry to the exit.
   if(x>5375&&x<5680&&s> -877&&s< -770)continue;
   const h=(4+random()*14)*(.64+.61*dense),tilt=random()*Math.PI;
   const base=P(x,bed(x,s)-.55,s),shade=color(0xf3ffed).multiplyScalar(.52+random()*1.14);
   for(let j=0;j<2;j++){
    const t=tilt+j*Math.PI/2,dx=P(.22*h*cos(t),0,.22*h*sin(t));
    const l=base.clone().sub(dx),r=base.clone().add(dx);
    firs.quad(l,r,up(r,h),up(l,h),shade)
   }
  }
  for(let i=0;i<4850;i++){
   const q=sample(8930+random()*740,stages[0],(random()<.5?-1:1)*(14+random()**2*27));
   const {x,s}=q;
   if(nearest(x,s).d<q.w+1.6||s<=foot||s>=-600)continue;
   const h=.27+random()*.69,t=random()*TAU;
   let a=P(x,bed(x,s)-.08,s),b=a.clone().add(P(1.3*cos(t),0,1.3*sin(t)));
   wild.quad(a,b,up(b,h),up(a,h),color(i%3?0x858f59:0xc6b983))
  }
 }
 return {inside,plant,bed,strata,rockMaterial:mat}
}

// The trunk and radial boughs are close-range geometry. Distant trees keep
// their crossed crowns. Both use the same local snow boundary as snowEffects.
function alpineForest(hash,bed,noise,firs,icyFirs){
 const bark=new Batch(),green=new Batch(),whitePines=new Batch();
 const branch=texture(256,128,(c,w,h)=>{
  c.lineCap='round';
  function stroke(x,y,u,v,r,co){
   c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.lineWidth=r;c.strokeStyle=co;c.stroke()
  }
  stroke(127,5,127,123,5,'#73604f');
  for(let i=0;i<260;i++){
   const f=hash(i,1),x=128+(i%2?1:-1)*(14+hash(i,2)*98)*(1-f),y=12+f*105;
   stroke(128,y,x,y+16,3,['#6d7960','#9da98b','#bfcaad','#829572'][i%4]);
   for(let j=0;j<8;j++){
    const a=mix(128,x,j/8);
    stroke(a,y+j*2,a+hash(i,j+17)*21-10,y+j*2+13,2,'#a4b294')
   }
  }
 });
 const ice=texture(256,128,c=>{
  c.drawImage(branch.image,0,0);c.globalCompositeOperation='source-atop';
  for(let i=0;i<490;i++){c.fillStyle=i%2?'#eaf4ff':'#cbdbea';c.fillRect(240*hash(i,1),124*hash(i,9),26,6)}
 });
 const extent=muchen?[550,9150]:[4890,6190];
 for(const road of stages){
  if(!muchen&&road.north)continue;
  for(let i=0;i<road.length;i+=2){
   const q=road[i],id=i+q.id*13007;
   if(q.x<extent[0]||q.x>extent[1]||!muchen&&(q.l<8920||q.l>9680))continue;
   for(let side of [-1,1]){
    if(hash(id,side+7)>.18+.62*noise(q.x*.034,q.s*.034))continue;
    const {x,s}=sample(q.l,road,side*(21+hash(id,side+11)*23));
    if(tubeAt(x,s,75)||nearest(x,s).d<20)continue;
    if(!muchen&&(s>=-605||s<=-995||x>5375&&x<5680&&s> -877&&s< -770))continue;
    const base=P(x,bed(x,s)-.5,s),h=6+hash(id,side+22)*12;
    const snow=muchen&&snowy(x,s),needles=snow?whitePines:green;
    rod(base,up(base,h*.94),h*.013,0x6c5543,.045,5,bark);
    const crowns=snow?icyFirs:firs;
    for(let k=0;k<2;k++){
     const t=id+k*Math.PI/2,v=P(.185*h*cos(t),0,.185*h*sin(t));
     const a=base.clone().sub(v),b=base.clone().add(v);
     crowns.quad(a,b,up(b,h*1.065),up(a,h*1.065),color(0xf2ffe8))
    }
    const tint=snow?0xc1d5db:[0x456949,0x526e44,0x3e6252,0x627443][i/2%4];
    for(let j=0;j<19;j++){
     const t=j/19,a=j*2.39996+id,dx=cos(a),ds=sin(a);
     const start=up(base,h*(.31+.71*t));
     const length=h*(.22-.15*t)*(.7+.39*hash(id,j));
     const end=start.clone().add(P(dx*length,-length*(.51+.58*t),ds*length));
     const width=P(-ds*length*.44,0,dx*length*.44);
     const shade=color(tint).multiplyScalar((.6+.58*t+.54*max(0,dx*sun.x-ds*sun.z))*(.77+.49*hash(id,j+51)));
     const root=width.clone().multiplyScalar(.34);
     needles.quad(end.clone().sub(width),end.clone().add(width),start.clone().add(root),start.clone().sub(root),shade)
    }
   }
  }
 }
 for(const [batch,map,name] of [[bark,null,'pine-trunks'],[green,branch,'pine-boughs'],[whitePines,ice,'alpine-snow-boughs']]){
  if(!batch.xyz.length)continue;
  const mat=basic(0xffffff,{map,vertexColors:true,alphaTest:map?.39:0});
  mat.userData.detailRange=440;
  mat.onBeforeCompile=sh=>{
   sh.uniforms.environmentTint=environmentTint;
   sh.fragmentShader='uniform vec3 environmentTint;\n'+sh.fragmentShader.replace('#include <opaque_fragment>','outgoingLight*=environmentTint;\n#include <opaque_fragment>')
  };
  batch.finish(mat).name=name
 }
}
