'use strict';
// One solar clock feeds the sky, light-space camera, paint probe and road pass.
const vista={
 level:2,hour:null,run:false,weather:-1,cycle:0,rain:0,clock:0,blur:true,
 stamp:'',locked:false,density:0,wet:0,probeStep:14
};
const skyU={
 solarDir:{value:new V()},skyEdge:{value:new THREE.Color()},skyTop:{value:new THREE.Color()},
 duskGlow:{value:0},dayLight:{value:1},overcast:{value:0},cloudClock:{value:0},
 detailLevel:{value:2},shadowStep:{value:1/2048},
 carFoot:{value:Array.from({length:5},()=>new THREE.Vector4(0,-999,0,0))}
};
const skyCode=`
varying vec3 v;
uniform sampler2D panorama,cloudField;
uniform float dayLight,duskGlow,overcast,cloudClock;
uniform vec3 solarDir,skyEdge,skyTop;
void main(){
 vec3 ray=normalize(v);
 float h=max(0.,ray.y),r=distance(ray,solarDir);
 float glow=exp(-r*3.4),rim=exp(-h*7.);
 vec2 uv=vec2(.532-atan(ray.x,-ray.z)/6.283185,.5+asin(clamp(ray.y,-1.,1.))*.25);
 vec3 day=textureLod(panorama,uv,.65).rgb;
 vec3 col=mix(skyTop,skyEdge,exp(-h*(4.9+2.9*duskGlow)));
 col=mix(col,day,.77*dayLight*(1.-duskGlow)*(1.-overcast));
 vec3 fire=vec3(1.,.30,.052);
 col+=fire*duskGlow*(.38*rim+glow*.82);
 vec2 q=ray.xz/(.105+h)*vec2(.16,.23)+vec2(cloudClock*.0013,.37);
 float n=texture2D(cloudField,q).r*.78+.22*texture2D(cloudField,q*3.1+cloudClock*.0009).r;
 float veil=smoothstep(.47,.68,n+.21*overcast)*smoothstep(.002,.12,h);
 vec3 cloud=mix(skyTop,skyEdge,.37)+dayLight*.18+fire*duskGlow*(.32+glow*.57);
 cloud*=1.38-.91*smoothstep(.49,.78,n);
 col=mix(col,cloud,veil*(.28+.59*max(duskGlow,overcast)));
 col=mix(col,vec3(.42,.49,.58)*(.10+.9*dayLight)*(.39+.7*rim+.37*n),overcast*.77);
 float disc=1.-smoothstep(.023,.025,r);
 vec3 core=mix(vec3(1.),vec3(1.,.75,.4),duskGlow);
 col+=core*(disc*5.+exp(-r*35.)*1.6+glow*.28)*(1.-.86*veil)*(1.-overcast)*smoothstep(-.05,.02,solarDir.y);
 vec2 stars=uv*vec2(1120.,1820.);
 float seed=fract(sin(dot(floor(stars),vec2(23.7,61.1)))*1289.3);
 col+=smoothstep(.995,1.,seed)*(1.-smoothstep(.0,.46,length(fract(stars)-.5)))*smoothstep(.05,.42,h)*(1.-dayLight)*(1.-overcast)*.55;
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
}`;
function initSky(){
 // Tileable value noise octaves keep cloud cost independent of viewing distance.
 let seed=7251;
 const values=new Float32Array(256*256);
 for(let k=4;k<=128;k*=2){
  const grid=Float32Array.from({length:k*k},()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296);
  const at=(i,j)=>grid[(j%k)*k+i%k],ease=t=>t*t*(3-2*t);
  for(let n=0;n<values.length;n++){
   let x=(n%256)*k/256,y=(n>>8)*k/256,i=x|0,j=y|0,u=ease(x-i);
   values[n]+=mix(mix(at(i,j),at(i+1,j),u),mix(at(i,j+1),at(i+1,j+1),u),ease(y-j))*Math.pow(4/k,.65)
  }
 }
 const tex=new THREE.DataTexture(Uint8Array.from(values,n=>clamp(n*101,0,255)),256,256,THREE.RedFormat);
 tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.magFilter=THREE.LinearFilter;tex.minFilter=THREE.LinearMipMapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;
 Object.assign(sky.material.uniforms,skyU,{cloudField:{value:tex}});
 sky.material.fragmentShader=skyCode;sky.material.needsUpdate=true;
 vista.baseNight=nightMode;vista.density=scene.fog.density;vista.wet=wetUniforms.rainGloss.value
}
const skyNames=['晴朗','多云','雨后','暴雨','天气循环'];
function hourLabel(h){return [Math.floor(h),Math.floor(h*60+.00001)%60].map(i=>String(i).padStart(2,'0')).join(':')}
function autoSky(){
 vista.run=false;vista.hour=null;vista.weather=-1;vista.stamp='';
 if(!cityMode){nightMode=vista.baseNight;wetUniforms.rainGloss.value=vista.wet;scene.fog.density=vista.density;applyEnvironment()}
}
function weatherStep(dt){
 const locked=cityMode&&racing()&&cityEvent===4;
 vista.locked=locked;vista.clock+=dt;
 if(!locked&&vista.run)vista.hour=(vista.hour+dt/25)%24;
 const w=locked?-1:vista.weather;
 let rain=+(cityMode&&cityWeather===3),cloud=rain,wet=cityMode?+(cityWeather>=2):vista.wet;
 if(w>=0){
  rain=+(w===3);cloud=[0,.79,.22,1,0][w];wet=+(w>=2);
  if(w===4){
   vista.cycle=(vista.cycle+dt)%180;
   const ramp=(a,b)=>{const t=clamp((vista.cycle-a)/(b-a),0,1);return t*t*(3-2*t)};
   cloud=ramp(16,63)-ramp(98,151);rain=ramp(57,78)-ramp(93,119);wet=ramp(57,82)-ramp(114,175)
  }
 }
 vista.rain=rain;skyU.overcast.value=cloud;skyU.cloudClock.value=vista.clock;
 if(cityMode||w>=0)wetUniforms.rainGloss.value=wet;
 if(cityMode)cityGrip=1-.10*wet-.14*rain;
 if(!rally)scene.fog.density=cityMode?mix(hongkong?.00049:chongqing?.00083:.00142,hongkong?.00164:chongqing?.00194:.00465,rain):vista.density*(1+rain*1.2);
 const text=w<0?(cityMode?weatherNames[cityWeather]:wet?'雨后':'干燥'):skyNames[w];
 if($('weather').textContent!==text+'　H')$('weather').textContent=text+'　H'
}
function lightStep(){
 const u=skyU,cloud=u.overcast.value;
 const hour=(!vista.locked?vista.hour:null)??(nightMode?22:12);
 const a=(hour-6)*Math.PI/12,alt=sin(a),day=clamp((alt+.19)/.48,0,1);
 const gold=Math.exp(-Math.pow((alt-.09)/.183,2))*(1-cloud*.87);
 const blue=Math.exp(-Math.pow((alt+.115)/.11,2));
 const direct=u.solarDir.value.set(.13*sin(a*2+.9)-.085,alt*1.29,-cos(a)).normalize();
 if(vista.hour===null||vista.locked)direct.set(-.57,nightMode?-.37:.37,-.795).normalize();
 u.duskGlow.value=gold;u.dayLight.value=day;
 u.skyTop.value.setHex(0x08112b).lerp(color(0x347cc2),day).lerp(color(0x354378),gold*.86).lerp(color(0x203480),blue*.75);
 u.skyEdge.value.setHex(0x374a73).lerp(color(0xc6deea),day).lerp(color(0xff8543),gold*.95).lerp(color(0xad7299),blue*.67);
 const key=[Math.floor(hour*30),Math.round(cloud*20),seasonIndex,vista.locked,vista.hour===null].join('/');
 if(key!==vista.stamp){
  vista.stamp=key;lastProbe.setScalar(1e6);lastShade.setScalar(1e6);wetFirst=true;
  sun.copy(direct);sun.y=max(.17,abs(sun.y));sun.normalize();sunlight.position.copy(sun);
 }
 const label=seasons[seasonIndex].name+'季 · '+(vista.hour===null||vista.locked?(nightMode?'夜':'昼'):hourLabel(hour));
 if($('environment').textContent!==label)$('environment').textContent=label;
 if(!vista.locked&&(vista.hour!==null||vista.weather>=0)){
  const season=seasons[seasonIndex],dark=1-day;
  nightMode=day<.43;
  if(cityMode){
   cityLight.value=clamp(dark+gold*.46+cloud*.18,0,1);
   streetBulbs.color.setHex(cityLight.value>.32?0xffffff:0x626d7c);streetHalos.visible=cityLight.value>.32
  }
  const fade=rally?clamp((scene.fog.density-.00092)/.0016,0,1):0;
  scene.fog.color.setHex(cityMode?0x131c36:0x101a2b).lerp(color(season.fog),day).lerp(color(0xf79b71),gold*.82).lerp(color(0x796c99),blue*.68).lerp(color(0x8b98ac),cloud*day*.76).lerp(color(0x405267),fade);
  if(stormWet.value&&stormFx)scene.fog.color.addScalar(stormFx.rain.material.uniforms.flash.value*.42);
  environmentTint.value.setHex(0x465c86).lerp(color(season.tint),day).lerp(color(0xffb384),gold*.70).multiplyScalar(1-.31*cloud);
  environmentHemisphere.color.setHex(0x536887).lerp(color(0xe7efff),day).lerp(color(0xa7abef),gold*.75);
  environmentHemisphere.groundColor.setHex(0x182131).lerp(color(0xc3a596),day);
  environmentHemisphere.intensity=(.65+day)*(1-.55*fade);
  sunlight.color.setHex(0x7898ce).lerp(color(season.sun),day).lerp(color(0xffa353),gold);
  sunlight.intensity=(.7+day*1.54+gold*.97)*(1-.79*cloud)*(1-fade*.95)
 }
 for(let i=0;i<5;i++){
  const q=i===0?p:racing()&&!rivals[i-1]?.done?rivals[i-1]?.point:null;
  if(q&&!q.flight)u.carFoot.value[i].set(q.x,deckY(q),-q.s,q.h);
  else u.carFoot.value[i].y=-999
 }
}
function skylineGlass(mat){
 mat.customProgramCacheKey=()=> 'glazed-towers';
 mat.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,skyU);
  sh.vertexShader='varying vec3 facade;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfacade=position;');
  sh.fragmentShader='varying vec3 facade;uniform vec3 solarDir,skyEdge,skyTop;uniform float dayLight,duskGlow;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 n=normalize(cross(dFdx(facade),dFdy(facade)));
   vec3 r=reflect(normalize(facade-cameraPosition),n);
   float gleam=pow(max(0.,dot(r,solarDir)),47.);
   vec3 pane=mix(skyEdge,skyTop,smoothstep(-.45,.2,r.y));
   outgoingLight+=dayLight*pane*(.09+.17*abs(n.x))+(vec3(1.,.58,.24)*duskGlow*gleam*.51);
   #include <opaque_fragment>`)
 };
 return mat
}
function tuneGraphics(level){
 vista.level=skyU.detailLevel.value=level;resize();
 const dim=[1024,1536,2048,3072][level],width=[384,608,864,1280][level];
 depthTarget.setSize(dim,dim);skyU.shadowStep.value=1/dim;
 mirrorBuffer.setSize(width,Math.round(width*9/16));
 vista.probeStep=[38,24,14,10][level];
 lastShade.setScalar(1e6);lastProbe.setScalar(1e6);wetFirst=true;
 if(vista.post){vista.post.dispose();vista.post=null}
}
function filmPass(){
 const hdr=renderer.extensions.has('EXT_color_buffer_float');
 const target=new THREE.WebGLRenderTarget(1,1,{type:hdr?THREE.HalfFloatType:THREE.UnsignedByteType,
  depthTexture:new THREE.DepthTexture(1,1),samples:vista.level===3?4:vista.level===2?2:0});
 const bloom=new THREE.WebGLRenderTarget(1,1,{depthBuffer:false});
 const quad=new THREE.PlaneGeometry(2,2),ortho=new THREE.OrthographicCamera(-1,1,1,-1,0,1),layer=new THREE.Scene();
 const u={...skyU,pixels:{value:target.texture},depthMap:{value:target.depthTexture},lightMap:{value:bloom.texture},
  fogRGB:{value:scene.fog.color},stepUV:{value:new THREE.Vector2()},cam:{value:camera.matrixWorld},proj:{value:camera.projectionMatrixInverse},
  speedFX:{value:0},mist:{value:0}};
 const shader=fragmentShader=>new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:u,
  vertexShader:'varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:'varying vec2 coord; uniform vec2 stepUV;uniform sampler2D pixels;\n'+fragmentShader});
 const halo=shader(`
  void main(){
   vec3 acc=vec3(0.);
   for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){
    vec3 c=texture2D(pixels,coord+vec2(float(x),float(y))*stepUV*2.).rgb;
    acc+=min(vec3(2.),c)*smoothstep(.47,1.1,max(c.r,max(c.g,c.b)));
   }
   gl_FragColor=vec4(acc/9.,1.);
  }`);
 const film=shader(`
  uniform sampler2D depthMap,lightMap;
  uniform mat4 cam,proj;
  uniform float speedFX,duskGlow,dayLight,mist,overcast,detailLevel;
  uniform vec3 fogRGB,solarDir;
  void main(){
   vec2 off=coord-.5;
   vec3 c=texture2D(pixels,coord).rgb;
   if(speedFX>.001){
    vec2 delta=off*speedFX*smoothstep(.12,.55,length(off))*.013;
    c=.4*c+.2*(texture2D(pixels,coord-delta).rgb+texture2D(pixels,coord-delta*2.).rgb+texture2D(pixels,coord+delta).rgb);
   }
   vec4 eye=proj*vec4(off*2.,texture2D(depthMap,coord).x*2.-1.,1.);
   vec3 ray=mat3(cam)*eye.xyz/max(.00001,eye.w);
   float len=length(ray);
   float sunbeam=pow(max(dot(normalize(ray),solarDir),0.),8.)*duskGlow;
   if(len<2000.){
    // Integral of an exponential density along the visible part of the ray.
    float dh=clamp(ray.y*.011,-1.8,6.);
    float column=abs(dh)<.001?1.:(1.-exp(-dh))/dh;
    float haze=(1.-exp(-len*mist*column))*(1.-smoothstep(950.,1950.,len));
    c=mix(c,fogRGB*.85+sunbeam*vec3(.31,.11,.011),haze);
   }
   vec2 d=stepUV*6.;
   vec3 g=texture2D(lightMap,coord).rgb*.4;
   g+=.15*(texture2D(lightMap,coord+d).rgb+texture2D(lightMap,coord-d).rgb+texture2D(lightMap,coord+vec2(d.x,-d.y)).rgb+texture2D(lightMap,coord+vec2(-d.x,d.y)).rgb);
   c+=g*(.23+.19*duskGlow);
   c*=1.04-.43*dot(off,off);
   c=mix(c,pow(max(c,vec3(0.)),vec3(1.14)),duskGlow*.77);
   c=max(vec3(0.),c);
   vec3 hot=max(vec3(0.),c-.63);
   c=min(vec3(.63),c)+hot/(1.+hot*2.71);
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
  }`);
 const screen=new THREE.Mesh(quad,halo);screen.frustumCulled=false;layer.add(screen);
 return {dispose(){for(const obj of [quad,halo,film,bloom,target])obj.dispose()},draw(){
  const {width:w,height:h}=renderer.domElement;
  target.setSize(w,h);bloom.setSize(Math.ceil(w/4),Math.ceil(h/4));
  u.stepUV.value.set(1/w,1/h);
  u.speedFX.value=vista.blur?clamp((abs(p.v)-30)/48,0,1):0;
  u.mist.value=.00019+.00029*skyU.duskGlow.value+.00066*skyU.overcast.value;
  renderer.setRenderTarget(target);renderer.render(scene,camera);
  screen.material=halo;renderer.setRenderTarget(bloom);renderer.render(layer,ortho);
  screen.material=film;renderer.setRenderTarget(null);renderer.render(layer,ortho)
 }}
}
function presentFrame(){
 if(vista.level<1)return renderer.render(scene,camera);
 (vista.post??=filmPass()).draw()
}

