'use strict';
function trial(spec){
 const test=driver(),throttle={left:0,right:0,gas:1,brake:0,slide:0,boost:0};
 let t=0;
 while(test.v<100/3.6&&t<25){drive(test,throttle,step,spec,'asphalt');t+=step}
 let brake=driver();brake.v=100/3.6;
 for(let i=0;i<960&&brake.v>.01;i++)drive(brake,{...throttle,gas:0,brake:1},step,spec,'asphalt');
 let grass=driver();for(let i=0;i<4800;i++)drive(grass,throttle,step,spec,'grass');
 return [spec.limit,t.toFixed(2),hypot(brake.x-testStart.x,brake.s-testStart.s).toFixed(1),Math.round(grass.v*3.6)]
}
const testStart=driver(),results=fleet.map(trial);
const studio=new THREE.Scene(),lens=new THREE.PerspectiveCamera(36,innerWidth/innerHeight,.05,88);
studio.background=color(0x111f2b);
studio.add(new THREE.HemisphereLight(0xe1efff,0xa68d86,1.75));
for(let [x,y,z,intensity,col] of [[4,8,5,2.55,0xffecd9],[-6,3,-6,2.6,0xa8dfff],[-3,4,3,.64,0xffffff]]){
 let l=new THREE.DirectionalLight(col,intensity);l.position.set(x,y,z);studio.add(l)
}
let floor=mesh(new THREE.PlaneGeometry(120,120),new THREE.ShaderMaterial({
 vertexShader:'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
 fragmentShader:`varying vec3 w;
 void main(){float d=length(w.xz);
 vec3 c=mix(vec3(.088,.116,.144),vec3(.0056,.0137,.0241),smoothstep(1.,12.,d));
 float grid=step(.995,max(fract(w.x*.65),fract(w.z*.65)));
 c*=1.-grid*.2;
 c+=vec3(.02,.03,.045)*smoothstep(2.8,3.,d)*exp(-.46*abs(d-3.));
 float stripe=1.-smoothstep(.009,.022,abs(d-3.18));
 c+=stripe*vec3(.25,.285,.33);
 c+=vec3(.6,.43,.024)*(1.-smoothstep(.018,.036,abs(d-3.08)))*step(.97,cos(atan(w.z,w.x)*8.));
 c*=1.-.92*exp(-.55*dot(w.xz*vec2(1.4,.75),w.xz*vec2(1.4,.75)));
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`
}),studio);floor.rotation.x=-Math.PI/2;
const garage=document.createElement('div');garage.id='garage';garage.hidden=true;document.body.append(garage);
garage.innerHTML=`<div class="gTop"><div class="brand"><i></i>COAST<span>RUSH</span></div><span>我的车库</span><button id="leave">返回　Esc</button></div>
<div id="spin"></div>
<div class="gPanel"><div id="gClass"></div><h2 id="gName"></h2><div id="gDesc"></div><div id="stats"></div>
<div id="gPaint"></div><button id="applyCar"></button></div>
<div id="gHint">按住拖动旋转　 /　 ← → 切换车型</div><div id="choices"></div>`;
let preview=0,angle=.79,drag=null,comingFromMenu=false,paintDraft=[];
$('choices').style.setProperty('--cars',fleet.length);
const choices=fleet.map((s,i)=>{
 let b=document.createElement('button');
 b.innerHTML='<span>0'+(i+1)+'　'+s.type+'</span><strong>'+s.name+'</strong>';
 b.onclick=()=>selectModel(i);$('choices').append(b);return b
});
function renderStudio(){
 if(garage.hidden)return;
 let model=roster[preview],a=innerWidth/innerHeight;
 let dist=max(9.15,model.spec.length*1.95,model.spec.id==='trx'?9.6:0)*max(.94,1.58/a);
 lens.aspect=a;lens.position.set(dist*sin(angle),2.53+model.spec.ride,dist*cos(angle));
 lens.lookAt(0,.69+model.spec.ride*.55,0);
 lens.setViewOffset(innerWidth,innerHeight,innerWidth*.156,innerHeight*.034,innerWidth,innerHeight);
 shadeUniforms.inStudio.value=1;renderer.render(studio,lens);shadeUniforms.inStudio.value=0
}
function selectModel(i){
 if(roster[preview].root.parent===studio)scene.add(roster[preview].root);
 preview=(i+fleet.length)%fleet.length;
 let model=roster[preview],spec=model.spec;
 results[preview]=trial(spec);
 model.root.traverse(o=>{if(o.isMesh)o.visible=true});
 model.far=false;model.root.visible=true;studio.add(model.root);
 model.root.position.set(0,0,0);model.root.rotation.set(0,0,0);model.shell.rotation.set(0,0,0);model.shell.position.y=0;
 model.driverHead.visible=false;model.glass.opacity=.87;model.steering.rotation.z=0;
 for(let w of model.wheels){w.rotation.set(0,0,0);if(w.carrier)w.carrier.rotation.x=0}
 for(let j of model.jets)j.visible=false;
 for(let light of model.brakes)light.material.opacity=.29;
 choices.forEach((c,k)=>c.classList.toggle('selected',k===preview));
 $('gClass').textContent=spec.make.toUpperCase()+'　/　'+spec.layout+' · '+spec.style;
 $('gName').textContent=spec.name;$('gDesc').textContent=spec.text;
 $('stats').innerHTML=['公路极速','0–100 km/h','百公里时速刹停','草地极速'].map((label,k)=>'<div><span>'+label+'</span><b>'+results[preview][k]+' <small>'+['km/h','s','m','km/h'][k]+'</small></b></div>').join('');
 $('applyCar').textContent=preview===activeIndex?'确认并返回　↵':racing()&&!finished?'换车并重新开赛　↵':'驾驶这辆车　↵';
 let colors=[...new Set([spec.color,...paintColors,0x242a36,0x17bc9f])];
 $('gPaint').replaceChildren();
 for(let c of colors){
 let b=document.createElement('button');b.style.background='#'+color(c).getHexString();b.title='车漆 '+b.style.background;
 b.classList.toggle('active',paintDraft[preview]===c);
 b.onclick=()=>{paintDraft[preview]=c;selectModel(preview)};
 $('gPaint').append(b)
 }
 model.paint.color.setHex(paintDraft[preview]);renderStudio()
}
function openGarage(){
 if(!atlas.hidden||activeSite>=0||!garage.hidden)return;
 comingFromMenu=paused;paused=true;clearKeys();silence();
 $('overlay').hidden=true;$('hud').hidden=true;garage.hidden=false;
 paintDraft=fleet.map(selectedPaint);angle=.79;selectModel(activeIndex)
}
function exitGarage(save){
 if(garage.hidden)return;
 let change=save&&preview!==activeIndex;wetFirst=true;
 scene.add(roster[preview].root);garage.hidden=true;$('hud').hidden=false;
 if(save){
 activeIndex=preview;saveItem('cr-model',fleet[activeIndex].id);
 saveItem('cr-paint-'+fleet[activeIndex].id,paintDraft[activeIndex])
 }
 // Reusing the current grid preserves the position and progress of every rival.
 const previousGrid=rivals;
 assignGrid();clearKeys();
 if(!change)rivals=previousGrid;
 Array.from($('colors').children).forEach((c,i)=>c.classList.toggle('active',paintColors[i]===selectedPaint(activeSpec)));
 if(change){setRoadGear(p,activeSpec);p.chassis=undefined;p.revs=0}
 if(change&&racing()){begin(!finished);draw(0);return}
 paused=finished||(!save&&comingFromMenu);$('overlay').hidden=!paused;
 pose(player,p,0);view(0,true);draw(0);
 if(save)tell(activeSpec.make+'　'+activeSpec.name,1.25)
}
$('spin').onpointerdown=e=>{drag=e.clientX;e.target.setPointerCapture(e.pointerId)};
$('spin').onpointermove=e=>{if(drag===null)return;angle-=(e.clientX-drag)*.009;drag=e.clientX;renderStudio()};
$('spin').onlostpointercapture=()=>drag=null;
$('garagePause').onclick=$('garageKey').onclick=openGarage;
$('leave').onclick=()=>exitGarage(false);$('applyCar').onclick=()=>exitGarage(true);
window.addEventListener('resize',renderStudio);
window.addEventListener('keydown',e=>{
 if(cityMode&&document.getElementById('cityPanel')?.hidden===false)return;
 if(garage.hidden){
 if(e.code!=='KeyG')return;
 e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)openGarage();return
 }
 e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;
 if(e.code==='Escape'||e.code==='KeyG')exitGarage(false);
 if(e.code==='Enter')exitGarage(true);
 if(e.code==='ArrowLeft'||e.code==='ArrowRight')selectModel(preview+(e.code==='ArrowLeft'?-1:1));
 if(/^Digit[1-9]$/.test(e.code)&&+e.code.at(-1)<=fleet.length)selectModel(+e.code.at(-1)-1)
},true)
