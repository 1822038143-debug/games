'use strict';
const bridgePreview=chongqing&&!cqDemo&&new URLSearchParams(location.search).get('preview')==='sprint';
// An entry contains one contiguous interleaved track in seconds and game metres.
// No state from playback is handed to drive(), collision detection or the race grid.
const ghost=(()=>{
 const stride=8,limit=20*7200+4096,session=new Map();
 const badge=document.getElementById('ghostBadge'),report=document.getElementById('ghostReport');
 let enabled=savedItem('cr-show-ghost','1')!=='0',run=null,database=null,avatar=null;
 const solo=()=>cityMode&&cityEvents[cityEvent].solo;
 function rules(){
  const w=vista.weather;
  const grip=cityMode&&cityEvent===4?'storm':w===4?'cycle':w===3?'storm':w===2?'wet':w>=0?'dry':
   cityMode?['dry','dry','wet','storm'][cityWeather]:vista.wet?'wet':'dry';
  const {mode,manual,abs,tcs,sensitivity}=drivePrefs;
  return [grip,mode,+manual,+abs,+tcs,sensitivity].join('.')
 }
 function identify(){
  const route=rally?lineKey(branch):cityMode?cityEvents[cityEvent].key:recordKey;
  const version=[route,gates.length,Math.round(gates.at(-1).l),mountain?skyJump.distance:0].join('.');
  return [mapId,version,'drive041',activeSpec.id,run.rules].join('|')
 }
 function valid(entry,key,n){
  if(!entry||entry.key!==key||entry.penalty!==0||!(entry.duration>0&&entry.duration<=7200))return false;
  if(entry.car!==key.split('|')[3]||!fleet.some(m=>m.id===entry.car))return false;
  const a=entry.data,c=entry.splits;
  if(!(a instanceof Float32Array)||a.length%stride||a.length<2*stride||a.length>limit*stride||
   !Array.isArray(c)||c.length!==n||c.at(-1)!==entry.duration||a[0]!==0||Math.abs(a[a.length-stride]-entry.duration)>.001)return false;
  if(!c.every((t,i)=>Number.isFinite(t)&&t>(i?c[i-1]:0)))return false;
  for(let i=0;i<a.length;i+=stride){
   if(!Number.isFinite(a[i]))return false;
   if(i&&(a[i]<=a[i-stride]||a[i]-a[i-stride]>.061))return false;
   for(let j=1;j<stride;j++)if(!Number.isFinite(a[i+j])||Math.abs(a[i+j])>1e6)return false
  }
  return true
 }
 function openDB(){
  if(!database)database=new Promise((ok,fail)=>{
   const req=indexedDB.open('coastrush-time-trials',1);
   req.onupgradeneeded=()=>req.result.createObjectStore('laps',{keyPath:'key'});
   req.onerror=req.onblocked=()=>fail(new Error('storage unavailable'));
   req.onsuccess=()=>{req.result.onversionchange=()=>{req.result.close();database=null};ok(req.result)}
  });
  return database
 }
 // Compare and update in the same transaction. A slower finish in another
 // tab cannot overwrite a faster run, even when both started with an empty DB.
 async function entries(key,n,candidate){
  const db=await openDB();
  return new Promise((ok,fail)=>{
   const tx=db.transaction('laps',candidate?'readwrite':'readonly'),store=tx.objectStore('laps');
   let result=null;
   tx.oncomplete=()=>ok(result);tx.onabort=tx.onerror=()=>fail(tx.error);
   const req=store.get(key);
   req.onsuccess=()=>{
    const old=req.result;
    if(valid(old,key,n))result=old;
    if(candidate&&(!result||candidate.duration<result.duration)){
     result=candidate;store.put(candidate)
    }
   }
  })
 }
 function remember(e){
  const prev=session.get(e.key);
  if(prev&&prev.duration<=e.duration)return prev;
  session.set(e.key,e);
  if(session.size>8)session.delete(session.keys().next().value);
  return e
 }
 function match(){
  const r=run;
  r.key=identify();r.line=rally?branch:null;r.loading=true;
  r.target=session.get(r.key)||(solo()?bridgePace:null);
  entries(r.key,gates.length).then(e=>{
   if(e)r.target=remember(e)
  }).catch(()=>{r.storage=false}).finally(()=>{r.loading=false})
 }
 function hide(){
  if(avatar)avatar.visible=false
 }
 function start(race){
  hide();report.hidden=badge.hidden=true;report.replaceChildren();
  const intro=document.getElementById('sprintIntro');
  if(intro)intro.hidden=race||!solo();
  if(!race){run=null;return}
  if(vista.weather===4&&!(cityMode&&cityEvent===4))vista.cycle=0;
  run={rules:rules(),key:null,target:null,clock:0,frames:new Float32Array(4096*stride),count:0,
   splits:[],line:null,storage:true,index:0,reason:'',closed:false,launch:null,branchTime:null};
  if(!rally)match();
  record()
 }
 function invalidate(reason){if(run&&!run.reason&&!run.closed){run.reason=reason;run.frames=null}}
 function record(){
  const r=run;
  if(r.reason)return;
  if(time>7200||r.count>=limit){invalidate('超过录制时长');return}
  const at=pos(p,0,0,.094),flight=p.flight;
  const pitch=flight?flight.pitch:(pos(p,0,1).y-pos(p,0,-1).y)*.5;
  const bank=flight?0:(pos(p,1).y-pos(p,-1).y)*.5;
  const progress=flight?L+flight.distance:(cityMode?cityProgress():nearest(p.x,p.s,true)).l;
  if(r.count&&Math.abs(r.frames[(r.count-1)*stride]-time)<.0005)r.count--;
  if(r.count*stride>=r.frames.length){
   const a=new Float32Array(Math.min(limit*stride,r.frames.length*2));a.set(r.frames);r.frames=a
  }
  r.frames.set([time,at.x,flight?flight.y+.094:at.y,at.z,p.h,pitch,bank,Number.isFinite(progress)?progress:0],stride*r.count++)
 }
 function tick(){
  const r=run;if(!r||r.closed)return;
  const split=checkpoint>r.splits.length;
  if(split){
   r.splits.push(time+penalty);
   if(rally&&branch>=0&&!r.key){r.branchTime=time;match()}
  }
  const launch=p.flight&&r.launch===null;
  if(launch)r.launch=time;
  const sampleNow=r.clock++%6===0;
  if(sampleNow||split||launch){
   if(r.rules!==rules())invalidate('中途更改了操控或路况');
   if(penalty)invalidate('使用了复位');
   record()
  }
 }
 function toggle(){
  enabled=!enabled;saveItem('cr-show-ghost',+enabled);hide();
  tell(enabled?'幽灵车已开启':'幽灵车已隐藏，仍记录成绩',1.6);
  display()
 }
 badge.onclick=()=>{badge.blur();if(!paused)toggle()};
 const describe=e=>e?.demo?'458 示范':'个人幽灵';
 const gap=t=>Math.abs(t)<.0005?'持平':(t<0?'领先 ':'落后 ')+Math.abs(t).toFixed(3)+' s';
 const tone=t=>Math.abs(t)<.0005?'':t<0?'ahead':'behind';
 function label(){
  const r=run,t=r.target,i=r.splits.length-1;
  if(!enabled)return '幽灵已隐藏';
  if(!r.key)return '选线后匹配幽灵';
  if(r.loading&&!t)return '读取个人轨迹…';
  if(i>=0&&t)return 'CP '+String(i+1).padStart(2,'0')+'　'+gap(r.splits[i]-t.splits[i]);
  if(r.reason)return '本局不更新幽灵';
  if(t)return describe(t)+'　'+format(t.duration);
  return r.storage?'首跑 · 正在录制':'录制中 · 仅本页'
 }
 function display(){
  if(!run||!racing()||finished){hide();badge.hidden=true;return}
  const t=run.target,i=run.splits.length-1;
  badge.hidden=false;
  const title=label();
  if(badge.dataset.label!==title){
   badge.dataset.label=title;badge.textContent=title;
   badge.className=enabled&&t&&i>=0?tone(run.splits[i]-t.splits[i]):'';
   badge.setAttribute('aria-pressed',String(enabled))
  }
  if(!t||!enabled||countdown||time>=t.duration){hide();return}
  replay(t)
 }
 // Share the car's geometry, but give the copy its own translucent material.
 // Layer 2 is visible only to the driver, never in a depth, mirror or probe pass.
 const hologram=new THREE.ShaderMaterial({
  transparent:true,depthWrite:true,uniforms:{fade:{value:.45}},
  vertexShader:`varying float edge;varying vec3 n;
   void main(){
    vec4 q=modelViewMatrix*vec4(position,1.);
    n=normalize(normalMatrix*normal);edge=1.-abs(dot(n,normalize(-q.xyz)));
    gl_Position=projectionMatrix*q;
   }`,
  fragmentShader:`varying float edge;varying vec3 n;uniform float fade;
   void main(){
    float rim=smoothstep(.46,.98,edge);
    vec3 tint=mix(vec3(.006,.27,.46),vec3(.21,.95,1.),clamp(n.y*.6+.27+rim,0.,1.));
    float scan=.075*sin(gl_FragCoord.y*1.57);
    gl_FragColor=vec4(tint+rim*.42,fade*(.54+rim*.46+scan));
    #include <colorspace_fragment>
   }`
 });
 function buildAvatar(id){
  if(avatar)scene.remove(avatar);
  const source=roster.find(m=>m.spec.id===id);
  const root=new THREE.Group();root.name='ghost-'+id;camera.layers.enable(2);
  source.root.updateWorldMatrix(true,true);
  const inv=source.root.matrixWorld.clone().invert();
  source.root.traverse(o=>{
   if(!o.isMesh||o.material===carShadow||source.jets.includes(o)||!o.geometry.attributes.normal)return;
   const part=new THREE.Mesh(o.geometry,hologram);
   part.matrixAutoUpdate=false;part.matrix.multiplyMatrices(inv,o.matrixWorld);
   part.layers.set(2);part.renderOrder=3;root.add(part)
  });
  scene.add(root);avatar=root
 }
 function replay(t){
  const a=t.data;
  let i=run.index;
  while(i+2*stride<a.length&&a[i+stride]<time)i+=stride;
  run.index=i;
  const u=clamp((time-a[i])/(a[i+stride]-a[i]),0,1);
  const component=k=>mix(a[i+k],a[i+stride+k],u);
  const x=component(1),y=component(2),z=component(3);
  const distance=hypot(x-p.x,z+p.s,y-player.root.position.y);
  if(distance<2.2||distance>360){hide();return}
  if(!avatar||avatar.name!=='ghost-'+t.car)buildAvatar(t.car);
  avatar.position.set(x,y,z);
  avatar.rotation.set(component(5),-a[i+4]-delta(a[i+stride+4]-a[i+4])*u,component(6),'YXZ');
  const fade=clamp((distance-2.2)/4,0,1)*clamp((360-distance)/65,0,1)*clamp((t.duration-time)/.35,0,1);
  hologram.uniforms.fade.value=fade*.78;
  avatar.visible=fade>.01
 }
 function pauseInfo(){
  report.hidden=!run;
  if(!run)return;
  const target=run.target;
  report.textContent=(target?describe(target)+'　'+format(target.duration):label())+
   (run.reason?'　·　'+run.reason+'，本局不保存幽灵':'')
 }
 function summary(r){
  const t=r.target;
  report.hidden=false;
  report.innerHTML='<div class="ghostTitle"><strong>分段计时</strong><span id="comparison"></span></div>'+
   '<div id="splitList"><table><thead><tr><th>检查点</th><th>分段</th><th>单段差</th><th>累计</th><th>累计差</th></tr></thead><tbody></tbody></table></div>'+
   '<div id="ghostSave" role="status"></div>';
  document.getElementById('comparison').textContent=t?describe(t)+'　'+format(t.duration):'首次对照';
  const tbody=report.querySelector('tbody');
  r.splits.forEach((value,i)=>{
   const row=tbody.insertRow(),d=t?value-t.splits[i]:0;
   const name=i===r.splits.length-1?'终点':rally&&i===splitGate?'分线':'CP '+String(i+1).padStart(2,'0');
   const segment=value-(r.splits[i-1]||0);
   const change=t?segment-(t.splits[i]-(t.splits[i-1]||0)):0;
   const signed=Math.abs(change)<.0005?'0.000':(change>0?'+':'−')+Math.abs(change).toFixed(3);
   for(const s of [name,format(segment),t?signed:'—',format(value),t?gap(d):'—'])row.insertCell().textContent=s;
   if(t){row.cells[2].className=tone(change);row.lastChild.className=tone(d)}
  });
  const scroll=document.getElementById('splitList');scroll.scrollTop=scroll.scrollHeight;
  const status=document.getElementById('ghostSave');
  return message=>{status.textContent=message}
 }
 async function finish(){
  const r=run;if(!r||r.closed)return;
  hide();badge.hidden=true;
  if(r.rules!==rules())invalidate('中途更改了操控或路况');
  if(penalty)invalidate('使用了复位');
  r.splits.push(time+penalty);record();r.closed=true;
  const status=summary(r);
  if(r.reason){status(r.reason+'，本局不更新个人幽灵');return}
  const candidate={key:r.key,car:activeSpec.id,line:r.line,branchTime:r.branchTime,launch:r.launch,
   duration:time,penalty,splits:r.splits,data:r.frames.slice(0,r.count*stride)};
  r.frames=null;
  if(!r.key||!valid(candidate,r.key,gates.length)){status('轨迹不完整，未替换已有幽灵');return}
  const local=remember(candidate);
  status('正在保存轨迹…');
  try{
   const result=await entries(r.key,gates.length,local);
   remember(result);
   status((result===candidate?'已保存新幽灵':'最佳有效幽灵')+'　'+format(result.duration))
  }catch{
   status('无法写入本地存储，幽灵仅本页可用　'+format(local.duration))
  }
 }
 if(bridgePreview){
  const intro=document.createElement('div');
  intro.id='sprintIntro';intro.textContent='1.50 KM　 /　 幽灵挑战　 /　 Y 显示或隐藏';
  document.getElementById('go').before(intro)
 }
 return {start,tick,display,toggle,finish,invalidate,pauseInfo}
})();
