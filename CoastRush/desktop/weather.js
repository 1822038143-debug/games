'use strict';
const weatherNames=['晴天','晴夜','雨后夜晚','暴雨夜晚'];
const stormWet={value:0},rainTime={value:0};
let stormFx,stormNoise,thunder,flashAt=8,echoAt=Infinity;
function setCityWeather(n,persist=true){
 if(racing()&&cityEvent===4&&n!==3){cityControls();tell('暴雨穿城 · 天气固定');return}
 if(persist&&n!==cityWeather)autoSky();
 cityWeather=n;nightMode=n!==0;
 cityGrip=[1,1,.90,.76][n];
 wetUniforms.rainGloss.value=+(n>=2);
 scene.fog.density=n===3?(hongkong?.00164:chongqing?.00194:.00465):hongkong?.00049:chongqing?.00083:.00142;
 applyEnvironment();
 if(persist){
  saveItem(cityPrefix+'sky',n);saveItem(cityPrefix+'weather',+(n>=2))
 }
 document.getElementById('weather').textContent=weatherNames[n]+'　H';
 flashAt=typeof time==='number'?time+7:7;echoAt=Infinity;
 if(typeof cityControls==='function')cityControls()
}
// Periodic world-space rain. The volume follows the camera, but turning
// the car never rotates the falling drops. Both vertices share one seed.
function createStorm(){
 const count=12500,points=new Float32Array(count*6),ends=new Float32Array(count*2);
 for(let i=0;i<count;i++){
  for(let k=0;k<3;k++)points[i*6+k]=points[i*6+k+3]=Math.random();
  ends[i*2+1]=1
 }
 const geo=new THREE.BufferGeometry();
 geo.setAttribute('position',new THREE.BufferAttribute(points,3));
 geo.setAttribute('tip',new THREE.BufferAttribute(ends,1));
 const rain=new THREE.LineSegments(geo,new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  uniforms:{rainTime,cityHead,velocity:{value:new V()},deck:{value:new V()},flash:{value:0}},
  vertexShader:`
   attribute float tip;
   uniform float rainTime,flash;
   uniform vec3 velocity,deck;
   uniform vec4 cityHead;
   varying float opacity;
   void main(){
    float seed=fract(dot(position,vec3(91.7,37.8,51.3)));
    float span=seed<.47?34.:86.;
    float height=seed<.47?12.:23.;
    float fall=8.+seed*6.;
    float t=rainTime;
    vec2 drift=vec2(t*1.8-1.2*cos(t*.83),.7*sin(t*.62));
    vec2 delta=span*(fract(position.xz+(drift-cameraPosition.xz)/span)-.5);
    vec2 xz=cameraPosition.xz+delta;
    vec2 offset=xz-cityHead.xy;
    float y=height*fract(position.y-t*fall/height);
    vec3 drop=vec3(xz.x,deck.x+dot(offset,deck.yz)+y,xz.y);
    vec3 wind=vec3(1.8+sin(t*.83),-fall,.434*cos(t*.62));
    float exposure=.014+.022*fract(seed*57.);
    vec3 trail=(wind-velocity)*exposure;
    float range=length(delta);
    float forward=dot(offset,cityHead.zw);
    float across=abs(dot(offset,vec2(-cityHead.w,cityHead.z)));
    float beam=smoothstep(2.,6.,forward)*(1.-smoothstep(14.,34.,forward))*
     (1.-smoothstep(0.,2.6+max(0.,forward)*.14,across))*(1.-smoothstep(.8,3.,y));
    float fade=smoothstep(1.5,4.,range)*(1.-smoothstep(.31,.5,range/span))*smoothstep(.0,.48,y);
    opacity=fade*(.16+.39*fract(seed*17.)+.38*beam+flash)*mix(.07,.95,tip);
    gl_Position=projectionMatrix*viewMatrix*vec4(drop+trail*(tip-1.),1.);
   }`,
  fragmentShader:`varying float opacity;
   void main(){gl_FragColor=vec4(.69,.81,.96,opacity);}`
 }));
 // Keep airborne particles out of the road and body reflection passes.
 camera.layers.enable(1);
 rain.frustumCulled=false;rain.layers.set(1);scene.add(rain);
 const mist=new Float32Array(760*3),size=new Float32Array(760),sprayGeo=new THREE.BufferGeometry();
 for(const [key,array,n] of [['position',mist,3],['life',size,1]]){
  sprayGeo.setAttribute(key,new THREE.BufferAttribute(array,n).setUsage(THREE.DynamicDrawUsage))
 }
 const spray=new THREE.Points(sprayGeo,new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{scale:{value:0}},
  vertexShader:`attribute float life;uniform float scale;varying float alpha;
   void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    alpha=(1.-life)*.17*smoothstep(1.5,3.,-p.z);
    gl_PointSize=clamp(scale*(.08+.88*life)/max(1.,-p.z),1.,110.);
    gl_Position=projectionMatrix*p;
   }`,
  fragmentShader:`varying float alpha;
   void main(){
    vec2 uv=gl_PointCoord-.5;
    float soft=max(0.,1.-4.*dot(uv,uv));
    gl_FragColor=vec4(.65,.75,.86,alpha*soft*soft);
   }`
 }));
 spray.frustumCulled=false;spray.layers.set(1);scene.add(spray);
 const glass=document.createElement('canvas');glass.width=1360;glass.height=780;glass.id='windshield';
 glass.style.cssText='pointer-events:none;position:absolute;inset:0;width:100%;height:100%';
 $('view').append(glass);
 return {rain,spray,mist,size,glass,drops:[],blade:null}
}

function updateSpray(speed){
 const {spray,mist,size}=stormFx;
 let k=0;
 function splash(a,v){
  if(v<4||k>=size.length||hypot(p.x-a.x,p.s-a.s)>75||cityShelter(a))return;
  const y=deckY(a),c=cos(a.h),s=sin(a.h),count=min(138,Math.floor((v-4)*6));
  for(let i=0;i<count&&k<size.length;i++){
   const life=(rainTime.value*(1.7+.42*cos(i*43))+i*.618034)%1;
   const z=-1.5-life*min(9,v*.23),x=(i%2?1:-1)*(.86+life*(.32+sin(i*18)*.76));
   const lift=life*(1-life)*min(4,v*.095)*(.68+.52*cos(i*8));
   mist[3*k]=a.x+x*c+z*s;
   mist[3*k+1]=y+.18+lift+life*.22+z*(a.rise||0)*cos(a.h-(a.axis??a.h));
   mist[3*k+2]=-a.s+x*s-z*c;
   size[k++]=life
  }
 }
 splash(p,speed);
 if(racing()){for(const r of rivals)if(!r.done)splash(r.point,r.v)}
 else for(const a of traffic)if(a.root.visible)splash(a.q,a.v);
 spray.material.uniforms.scale.value=renderer.domElement.height*.8;
 spray.geometry.setDrawRange(0,k);
 spray.geometry.attributes.position.needsUpdate=spray.geometry.attributes.life.needsUpdate=true
}

// Bake the rim, highlight and dark cap once. The same wet glass and blade
// sweep are used in all cities, independent of the road's weather settings.
function rainBead(){
 const bead=document.createElement('canvas');
 bead.width=bead.height=48;
 const c=bead.getContext('2d');
 const g=c.createRadialGradient(24,29,2,24,24,22);
 for(const [at,tone] of [[0,'#bbcfea18'],[.65,'#06193445'],[.89,'#03132996'],[1,'#98bade18']])g.addColorStop(at,tone);
 c.fillStyle=g;c.fillRect(0,0,48,48);
 c.lineCap='round';
 for(const [r,a,b,w,tone] of [[18,.53,2.38,3,'#cce8ffd0'],[17,3.86,4.29,5,'#ffffffd4'],[14,.93,1.72,2,'#edfaff8c']]){
  c.beginPath();c.strokeStyle=tone;c.lineWidth=w;c.arc(24,24,r,a,b);c.stroke()
 }
 return bead
}
function windshieldFrame(fx,dt,speed){
 const c=fx.glass.getContext('2d'),flow=min(1,speed/50);
 const angle=-2.95+2.4*(.5-.5*cos(rainTime.value*6.7));
 const prev=fx.blade??angle,low=min(prev,angle)-.018,high=max(prev,angle)+.018;
 const pivots=[602,1170],bottom=534;
 c.clearRect(0,0,1360,780);c.save();
 c.beginPath();c.moveTo(116,0);c.lineTo(1360,0);c.lineTo(1360,468);
 c.lineTo(448,485);c.closePath();c.clip();
 if(!fx.bead)fx.bead=rainBead();
 if(!fx.drops.length){
  for(let i=0;i<980;i++)fx.drops.push({age:0})
 }
 c.lineCap='round';
 for(const drop of fx.drops){
  if(drop.age<=0){
   drop.x=Math.random()*1360;drop.y=Math.random()*490;
   drop.size=.85+Math.random()**3*4.4;
   drop.age=1.5+Math.random()*4;
   drop.delay=fx.blade===null?0:.06+Math.random()*.45;
   drop.bias=Math.random()-.5
  }
  if(drop.delay>0){drop.delay-=dt;continue}
  const r=drop.size;
  const dx=flow*(drop.x-680)*.105*r+drop.bias*r;
  const dy=max(0,r*r-3)*(3-10*flow);
  drop.age-=dt;drop.x+=dt*dx;drop.y+=dt*dy;
  for(const x of pivots){
   const a=atan2(drop.y-bottom,drop.x-x),d=hypot(drop.x-x,drop.y-bottom);
   if(a>low&&a<high&&d>104&&d<490)drop.age=0
  }
  if(drop.age<=0)continue;
  c.globalAlpha=min(1,drop.age*4)*(.65+.065*r);
  if(r>3.3){
   c.lineWidth=r*.57;c.strokeStyle='#d5efff31';
   c.beginPath();c.moveTo(drop.x,drop.y);c.lineTo(drop.x-dx*.105,drop.y-dy*.105);c.stroke()
  }
  const stretch=1+.04*r+flow*.16;
  c.drawImage(fx.bead,drop.x-r,drop.y-r*stretch,r*2,r*2*stretch)
 }
 c.globalAlpha=1;
 for(const x of pivots){
  c.save();c.translate(x,bottom);c.rotate(angle);
  for(const [from,to,width,tint] of [[0,317,6,'#16202b'],[105,490,8,'#080f19'],[109,487,1,'#74869a']]){
   const y=width===1?-3:0;
   c.beginPath();c.strokeStyle=tint;c.lineWidth=width;c.moveTo(from,y);c.lineTo(to,y);c.stroke()
  }
  c.restore()
 }
 c.restore();fx.blade=angle
}

function cityShelter(q){
 if(!cityMode)return rally&&!!tubeAt(q.x,q.s);
 const hit=cityMatch(q.x,q.s,q.lift||0);
 if(!hit)return false;
 if(hongkong)return hkTunnel(hit);
 if(tokyo)return false;
 if(chongqing)return !hit.street&&cqTunnel(hit);
 if(!hit.street&&inCut(hit.l))return true;
 if(hit.lift<2&&abs(q.x-1520)<12&&q.s> -1490&&q.s<1470)return true;
 if(!hit.street)return cityBridgeSites.some(d=>{
  const a=sample(d),x=(q.x-a.x)*cos(a.h)-(q.s-a.s)*sin(a.h);
  const z=(q.x-a.x)*sin(a.h)+(q.s-a.s)*cos(a.h);
  const f=(x+180)/360;
  return abs(z-(.06*x+26*cos(f*6)))<6||abs(z-(-62+x*.48+55*sin(f*3)))<6
 });
 return false
}
function stormAudio(active){
 if(!enabled||!ctx||paused)return;
 if(!stormNoise){
  const noise=ctx.createBufferSource(),b=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),data=b.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  noise.buffer=b;noise.loop=true;
  const low=ctx.createBiquadFilter();low.frequency.value=96;
  thunder=ctx.createGain();stormNoise=ctx.createGain();thunder.gain.value=stormNoise.gain.value=0;
  noise.connect(low).connect(thunder).connect(master);noise.connect(stormNoise).connect(master);noise.start()
 }
 const now=ctx.currentTime;
 stormNoise.gain.setTargetAtTime(active?.105:0,now,.13);
 if(active&&time>echoAt){
  thunder.gain.setValueAtTime(2.8,now);thunder.gain.exponentialRampToValueAtTime(.001,now+2.4);echoAt=Infinity
 }
 if(!active)thunder.gain.setTargetAtTime(0,now,.08)
}
function stormFrame(dt){
 if(chongqing)cqCovered=cityShelter(p);
 if(!cityMode)cityHead.value.set(p.x,-p.s,sin(p.h),-cos(p.h));
 const active=vista.rain>.005&&!(chongqing?cqCovered:cityShelter(p));
 stormWet.value=active?vista.rain:0;rainTime.value+=dt;
 stormAudio(active);
 if(!stormFx&&!active)return;
 if(!stormFx)stormFx=createStorm();
 const {rain,spray,glass}=stormFx;
 rain.geometry.setDrawRange(0,2*Math.round(12500*stormWet.value));rain.visible=spray.visible=active;glass.hidden=!active||camMode!==3;
 if(glass.hidden){stormFx.blade=null;stormFx.drops.length=0}
 if(!active){if(cityMode&&nightMode)scene.fog.color.setHex(0x131c36);return}
 if(time>=flashAt){echoAt=time+1.35;flashAt=time+9+Math.random()*9}
 const t=time-echoAt+1.35,f=t>0&&t<.37?(.6+.4*cos(46*t))*exp(-7*t):0;
 if(cityMode)scene.fog.color.setRGB(.014+.47*f,.025+.52*f,.06+.65*f);
 const v=abs(p.v),dx=sin(p.h),ds=cos(p.h),uniforms=rain.material.uniforms;
 const gradeX=(deckY(p,p.x+1,p.s)-deckY(p,p.x-1,p.s))*.5;
 const gradeS=(deckY(p,p.x,p.s+1)-deckY(p,p.x,p.s-1))*.5;
 uniforms.deck.value.set(deckY(p)+.08,gradeX,-gradeS);
 uniforms.velocity.value.set(p.v*dx+p.side*ds,p.v*(gradeX*dx+gradeS*ds),-p.v*ds+p.side*dx);
 uniforms.flash.value=f;
 updateSpray(v);
 if(!glass.hidden)windshieldFrame(stormFx,dt,v)
}
