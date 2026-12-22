'use strict';
// Local replacement for the two rectangular terrain grids at Songyun Pass.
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
 function build(lo,hi,step){
  // Share the interior vertices of each tile. Keep identical samples on the
  // border so frustum culling never opens a crack between adjacent tiles.
  const size=320;
  for(let left=x0;left<x1;left+=size)for(let start=lo;start<hi;start+=size){
   const cols=size/step+1,xyz=[],colors=[],indices=[];
   for(let s=start;s<=min(start+size,hi);s+=step){
    for(let x=left;x<=left+size;x+=step){
     const y=height(x,s);
     if(s>=foot)heights.set(x*4096+s,y);
     const k=s<foot?14:6;
     const n=new V(relief(x-k,s).y-relief(x+k,s).y,2*k,relief(x,s+k).y-relief(x,s-k).y).normalize();
     const grain=noise(x*.023,s*.029),woods=cover(x,s);
     const snow=clamp((y-305+90*(n.y-.66)+68*(grain-.5))/86,0,1);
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
   vec2 slopeUV=vec2(hill.x+.33*hill.z,hill.y*.84+hill.z*.48);
   vec3 fine=texture2D(meadow,hill.xz*.20).rgb;
   vec3 clump=texture2D(meadow,hill.zx*.019).rgb;
   float rock=texture2D(scree,slopeUV*vec2(.012,.008)).r;
   float crack=texture2D(scree,slopeUV.yx*.038).r-.5;
   float cover=smoothstep(.16,.89,vColor.r+crack*.96);
   float snow=smoothstep(255.,328.,hill.y)*smoothstep(.11,.88,vColor.g+crack*.45+(rock-.5)*.71);
   vec3 granite=mix(vec3(.094,.102,.126),vec3(.35,.29,.24),clamp(rock+.59*crack,0.,1.));
   vec3 moss=(fine*.57+clump*.43)*vec3(1.17,1.9,1.1)+vec3(.05,.057,.024);
   moss=mix(moss,vec3(.28,.27,.14),smoothstep(.12,.35,clump.r)*.53);
   vec3 terrain=mix(granite,moss,cover);
   float margin=min(min(hill.x-4000.,7200.-hill.x),hill.z-600.);
   vec3 lowland=(.72*fine+.28*clump)*vec3(1.37,2.45,.55)+vec3(.03,.04,.005);
   terrain=mix(lowland,terrain,smoothstep(0.,78.,margin+max(0.,hill.z-1000.)));
   terrain=mix(terrain,vec3(.8,.91,1.)*(.91+crack*.36),snow);
   outgoingLight=terrain*vColor.b*environmentTint;
   outgoingLight*=1.-vec3(.66,.53,.39)*shadeAt(hill);
   #include <opaque_fragment>`);
 };
 // 5 m beside the road, 10 m along the visible mountain face.
 build(-1880,foot,10);build(foot,-600,5);
 // Interpolate the same triangle that was drawn, even between grid nodes.
 function bed(x,s){
  const i=Math.floor(x/5)*5,j=Math.floor(s/5)*5,u=(x-i)/5,v=(s-j)/5;
  const key=i*4096+j,a=heights.get(key),b=heights.get(key+20480),c=heights.get(key+5),d=heights.get(key+20485);
  return u+v<1?a+(b-a)*u+(c-a)*v:d+(b-d)*(1-v)+(c-d)*(1-u)
 }
 function plant(firs,wild){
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
 return {inside,plant}
}
