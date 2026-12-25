'use strict';
const weatherNames=['晴天','晴夜','雨后夜晚','暴雨夜晚'];
const stormWet={value:0},rainTime={value:0};
let stormFx,stormNoise,thunder,flashAt=8,echoAt=Infinity;
function setCityWeather(n,persist=true){
 if(racing()&&cityEvent===4&&n!==3){cityControls();tell('暴雨穿城 · 天气固定');return}
 cityWeather=n;nightMode=n!==0;
 cityGrip=[1,1,.90,.76][n];
 wetUniforms.rainGloss.value=+(n>=2);
 scene.fog.density=n===3?.00465:chongqing?.00083:.00142;
 applyEnvironment();
 if(persist){
  saveItem(cityPrefix+'sky',n);saveItem(cityPrefix+'weather',+(n>=2))
 }
 document.getElementById('weather').textContent=weatherNames[n]+'　H';
 flashAt=typeof time==='number'?time+7:7;echoAt=Infinity;
 if(typeof cityControls==='function')cityControls()
}
function createStorm(){
 const points=new Float32Array(2400*6),geo=new THREE.BufferGeometry();
 geo.setAttribute('position',new THREE.BufferAttribute(points,3).setUsage(THREE.DynamicDrawUsage));
 const rain=new THREE.LineSegments(geo,new THREE.LineBasicMaterial({color:0xb7d7ff,transparent:true,opacity:.33,depthWrite:false}));
 rain.frustumCulled=false;scene.add(rain);
 const mist=new Float32Array(680*3),sprayGeo=new THREE.BufferGeometry();
 sprayGeo.setAttribute('position',new THREE.BufferAttribute(mist,3));
 const map=texture(64,64,c=>{
  const g=c.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#ffffffa0');g.addColorStop(1,'#fff0');
  c.fillStyle=g;c.fillRect(0,0,64,64)
 });
 const spray=new THREE.Points(sprayGeo,new THREE.PointsMaterial({color:0xb4d7ee,size:.68,map,transparent:true,opacity:.39,depthWrite:false}));
 spray.frustumCulled=false;scene.add(spray);
 const glass=document.createElement('canvas');glass.width=1360;glass.height=780;glass.id='windshield';
 glass.style.cssText='pointer-events:none;position:absolute;inset:0;width:100%;height:100%';
 $('view').append(glass);
 return {rain,points,mist,spray,glass,age:0}
}
function cityShelter(q){
 const hit=cityMatch(q.x,q.s,q.lift||0);
 if(!hit)return false;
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
 const active=cityWeather===3&&!cityShelter(p);
 stormWet.value=+active;rainTime.value=time;
 stormAudio(active);
 if(!stormFx&&!active)return;
 if(!stormFx)stormFx=createStorm();
 const {rain,points,spray,mist,glass}=stormFx;
 rain.visible=spray.visible=active;glass.hidden=!active||camMode!==3;
 if(!active){if(nightMode)scene.fog.color.setHex(0x131c36);return}
 if(time>=flashAt){echoAt=time+1.35;flashAt=time+9+Math.random()*9}
 const t=time-echoAt+1.35,f=t>0&&t<.37?(.6+.4*cos(46*t))*exp(-7*t):0;
 scene.fog.color.setRGB(.014+.47*f,.025+.52*f,.06+.65*f);
 const v=abs(p.v),dx=sin(p.h),ds=cos(p.h),base=deckY(p);
 stormFx.age=(stormFx.age+dt*v/89)%1;
 for(let i=0;i<points.length;i+=6){
  const a=((i*.618034+time*.031)%1-.5)*62,b=((i*.071489+12000-stormFx.age)%1)*89-14;
  points[i]=p.x+a*ds+b*dx;
  points[i+1]=base+((i*.74831+3000-time*1.29)%1)*29;
  points[i+2]=-p.s+a*dx-b*ds;
  points[i+3]=points[i]+.09-dx*v*.008;points[i+4]=points[i+1]-.62;points[i+5]=points[i+2]+ds*v*.008
 }
 rain.geometry.attributes.position.needsUpdate=true;
 let k=0;
 function splash(a,speed){
  if(speed<5||k>=mist.length||hypot(p.x-a.x,p.s-a.s)>85)return;
  const y=deckY(a);
  for(let i=0;i<110&&k<mist.length;i++){
   const life=(time*2.5+i*.618)%1,z=-1.5-life*min(6,speed*.16),x=(i%2?1:-1)*(.9+life*sin(i*18)*.72);
   mist[k++]=a.x+x*cos(a.h)+z*sin(a.h);mist[k++]=y+.14+life*(.61+.49*cos(i*8));mist[k++]=-a.s+x*sin(a.h)-z*cos(a.h)
  }
 }
 splash(p,v);
 if(racing()){for(const r of rivals)if(!r.done)splash(r.point,r.v)}
 else for(const a of traffic)if(a.root.visible)splash(a.q,a.v);
 spray.geometry.setDrawRange(0,k/3);spray.geometry.attributes.position.needsUpdate=true;
 if(!glass.hidden){
  const c=glass.getContext('2d');c.clearRect(0,0,1360,780);
  c.save();c.beginPath();c.moveTo(284,238);c.lineTo(1130,173);c.lineTo(1340,449);c.lineTo(1091,483);c.lineTo(354,503);c.closePath();c.clip();
  const angle=-2.83+2.25*(.5-.5*cos(time*7));
  for(let i=0;i<450;i++){
   const x=(.5+.5*sin(i*23.42)*cos(i*.0047))*1360,y=(sin(i*871.48)*3700+4200+time*(31+i%9))%700;
   if(x>128&&x<1230&&y>125&&abs(atan2(y-706,x-(x<680?526:1024))-angle)<.52)continue;
   c.strokeStyle='#bfdfff88';c.lineWidth=1.15;c.beginPath();c.ellipse(x,y,1+i%3,2+i%5,.23,0,TAU);c.stroke()
  }
  for(const x of [526,1024]){
   c.strokeStyle='#091222';c.lineWidth=10;c.lineCap='round';c.beginPath();c.moveTo(x,721);c.lineTo(x+cos(angle)*493,721+sin(angle)*493);c.stroke()
  }
  c.restore()
 }
}
