'use strict';
function requestShift(direction){
 if(activeSpec.electric){tell('单速电驱 · 无需换挡');return}
 if(!drivePrefs.manual){tell('按 V 选择手动挡');return}
 if(p.flight||p.v<-.5||p.shiftTime>0||countdown>0)return;
 const next=(p.gear||1)+direction;
 if(next<1||next>activeSpec.gears)return;
 if(!shiftTo(p,activeSpec,next,driveModes[drivePrefs.mode]))tell('降挡保护 · 请先减速')
}
const handlingButton=document.createElement('button');
handlingButton.id='handlingButton';handlingButton.title='驾驶设置 · V';
handlingButton.innerHTML='<span id="driveBadge"></span><span id="driveRoad"></span><b id="driveSignal"></b><kbd>V</kbd>';
$('region').after(handlingButton);
const handlingPanel=document.createElement('dialog');
handlingPanel.id='handlingPanel';handlingPanel.setAttribute('aria-labelledby','handlingTitle');
handlingPanel.innerHTML=`<div class="driveWrap">
 <section class="driveReadout">
  <small>COAST RUSH　 /　 0.4.1</small>
  <h2 id="driveModel"></h2><div id="driveLayout"></div>
  <svg viewBox="0 0 240 245" role="img" aria-label="车辆前后轴和各轮载荷" id="driveDiagram">
   <defs>
    <pattern id="driveGrid" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M16 0H0V16" fill="none" stroke="#85c6da" opacity=".11"/></pattern>
    <linearGradient id="driveGlass" x2=".8" y2="1"><stop stop-color="#5b94b4" stop-opacity=".4"/><stop offset="1" stop-color="#548aa9" stop-opacity=".07"/></linearGradient>
   </defs>
   <rect width="240" height="245" fill="url(#driveGrid)"/>
   <path d="M120 13Q80 13 74 26L68 50 71 129 67 190 73 223Q82 232 120 232Q158 232 167 223L173 190 169 129 172 50 166 26Q160 13 120 13Z" fill="#112f43" stroke="#85bad6" stroke-width="1.5"/>
   <path d="M76 32L92 23M164 32L148 23" stroke="#c9faff" stroke-width="4"/>
   <path d="M82 75Q120 59 158 75L150 104Q120 96 90 104ZM90 159H150L157 188Q120 200 83 188ZM78 91L86 108V153L77 174ZM162 91L154 108V153L163 174Z" fill="url(#driveGlass)" stroke="#5387a5"/>
   <path d="M80 214L100 219H140L160 214" stroke="#fd6c65" stroke-width="3" fill="none"/>
   <path id="driveShaft" d="M120 56V184" stroke="#54dccf" stroke-dasharray="3 4" stroke-width="2"/>
   ${[56,184].map((y,i)=>`<g id="axle${i}"><path d="M70 ${y}H170" stroke="currentColor" stroke-width="3"/>
   <rect x="109" y="${y-7}" width="22" height="14" fill="currentColor" rx="4"/>
   ${[70,170].map((x,j)=>`<rect x="${x-8}" y="${y-18}" width="16" height="36" fill="#081829" stroke="currentColor" rx="4"/><rect id="loadBar${i*2+j}" x="${x-5}" width="10" rx="2" fill="currentColor"/><text id="loadPct${i*2+j}" x="${j?209:31}" y="${y+5}" text-anchor="middle" fill="#d9edf5" font-size="13" font-weight="700"></text>`).join('')}</g>`).join('')}
   <path d="M120 109V149M100 129H140" stroke="#6990a6" opacity=".55"/><circle id="loadDot" r="4" fill="#ffdb38"/>
  </svg>
  <div id="driveTelemetry"></div><div class="loadCaption">四轮载荷估算　 /　 打开时读数</div>
 </section>
 <section class="driveAdjust">
  <div class="driveTitle"><h2 id="handlingTitle">驾驶设置</h2><button id="driveDefault">恢复默认</button></div>
  <div class="modePicks">${driveModes.map((m,i)=>`<button data-drive-mode="${i}">${m.name}</button>`).join('')}</div>
  <p id="modeNotes"></p>
  <label class="steerTune" for="driveSteer"><span>转向灵敏度<small>调节转向和反打速度</small></span>
   <input type="range" id="driveSteer" min="75" max="135" step="5" value="100">
   <output id="steerPct" for="driveSteer">100%</output>
  </label>
  <label>变速箱<select id="driveTransmission"><option value="auto">自动挡</option><option value="manual">手动挡</option><option disabled value="ev">单速电驱</option></select></label>
  <small id="shiftNotes"></small>
  <label><span>ABS　防抱死制动<small>重刹时保持转向能力</small></span><input type="checkbox" id="driveAbs" role="switch"></label>
  <label><span>TCS　牵引力控制<small>减少驱动轮在出弯时的空转</small></span><input type="checkbox" id="driveTcs" role="switch"></label>
  <div class="driveActions"><button id="cancelDrive">取消　Esc</button><button id="applyDrive">应用设置　↵</button></div>
 </section></div>`;
document.body.append(handlingPanel);
let driveDraft,drivePaused=false;
function handlingHUD(){
 const b=p.chassis,mode=driveModes[drivePrefs.mode];
 const road=b?.road||surfaceAt(p,!!p.grass,!!p.gravel,null);
 const name=activeSpec.electric?'EV':drivePrefs.manual?'MT':'AT';
 const label=mode.name+' · '+activeSpec.layout+' '+name;
 const prompt=drivePrefs.manual&&!activeSpec.electric&&p.v>1;
 const upshift=prompt&&p.revs>.93&&p.gear<activeSpec.gears;
 const downshift=prompt&&p.revs<.48&&p.gear>1;
 $('gear').classList.toggle('revLimit',!!upshift);
 const state=b?.abs?'ABS':b?.tcs?'TCS':b?.lock>.065?'抱死':b?.spin>.08?'打滑':p.shiftTime>0?'换挡':upshift?'X ↑':downshift?'Z ↓':'';
 for(const [id,value] of [['driveBadge',label],['driveRoad',roadNames[road]],['driveSignal',state]]){
  if($(id).textContent!==value)$(id).textContent=value
 }
}
function showSteering(){
 const slider=$('driveSteer');
 slider.value=driveDraft.sensitivity;
 $('steerPct').textContent=slider.value+'%';
 slider.setAttribute('aria-valuetext',slider.value+'%');
 slider.style.setProperty('--fill',100*(slider.value-75)/60+'%')
}
$('driveSteer').oninput=e=>{driveDraft.sensitivity=+e.target.value;showSteering()};
function modeDisplay(){
 showSteering();
 for(const b of handlingPanel.querySelectorAll('[data-drive-mode]'))b.setAttribute('aria-pressed',+b.dataset.driveMode===driveDraft.mode);
 $('modeNotes').textContent=['循迹稳定，湿地更宽容。适合熟悉路线和自由探索。','短按空格收紧弯线，松开后反打回正。','更早到达抓地极限。入弯前减速，回正方向后逐渐加油。'][driveDraft.mode];
 $('driveAbs').checked=driveDraft.abs;$('driveTcs').checked=driveDraft.tcs;
 $('driveTransmission').disabled=!!activeSpec.electric;
 $('driveTransmission').value=activeSpec.electric?'ev':driveDraft.manual?'manual':'auto';
 $('shiftNotes').textContent=activeSpec.electric?'电机直接驱动，松油或制动回收能量。':driveDraft.manual?'Z 降挡　 X 升挡　 /　 超转时禁止降挡':'自动升降挡，按住 S 刹停后可倒车。'
}
function openHandling(){
 if(p.flight||finished||!garage.hidden||!atlas.hidden||$('cityPanel')?.hidden===false)return;
 drivePaused=paused;paused=true;clearKeys();silence();driveDraft={...drivePrefs};
 const b=p.chassis,front=b?.front??activeSpec.frontWeight,left=b?.left??.5;
 $('driveModel').textContent=activeSpec.name;
 $('driveLayout').textContent=activeSpec.layout+'　/　'+({FWD:'前轮驱动',RWD:'后轮驱动',AWD:'四轮驱动'})[activeSpec.layout];
 $('driveShaft').style.visibility=activeSpec.layout==='AWD'?'visible':'hidden';
 [activeSpec.frontDrive,1-activeSpec.frontDrive].forEach((drive,i)=>$('axle'+i).style.color=drive?'#59f5de':'#88a3b7');
 const loads=[front*left,front*(1-left),(1-front)*left,(1-front)*(1-left)];
 const pct=loads.map(v=>Math.floor(v*100));
 const order=loads.map((_,i)=>i).sort((i,j)=>loads[j]*100-pct[j]-(loads[i]*100-pct[i]));
 for(let i=0;pct.reduce((s,v)=>s+v,0)<100;i++)pct[order[i]]++;
 loads.forEach((value,i)=>{
  const h=min(30,value*58);
  $('loadPct'+i).textContent=pct[i]+'%';
  $('loadBar'+i).setAttribute('height',h);$('loadBar'+i).setAttribute('y',(i<2?56:184)+15-h)
 });
 $('loadDot').setAttribute('cx',120+(.5-left)*51);$('loadDot').setAttribute('cy',129+(.5-front)*53);
 handlingHUD();
 $('driveTelemetry').textContent=$('driveRoad').textContent+'　 /　 '+Math.round(abs(p.v)*3.6)+' km/h';
 modeDisplay();handlingPanel.showModal();$('applyDrive').focus()
}
function closeHandling(apply){
 if(apply){
  if(driveDraft.manual!==drivePrefs.manual)setRoadGear(p,activeSpec);
  Object.assign(drivePrefs,driveDraft);saveItem('cr-v04-handling',JSON.stringify(drivePrefs));handlingHUD()
 }
 handlingPanel.close();paused=drivePaused;clearKeys();handlingButton.blur()
}
handlingButton.onclick=openHandling;
$('driveDefault').onclick=()=>{driveDraft={...driveDefaults};modeDisplay()};
$('driveTransmission').onchange=e=>{driveDraft.manual=e.target.value==='manual';modeDisplay()};
$('driveAbs').onchange=e=>driveDraft.abs=e.target.checked;
$('driveTcs').onchange=e=>driveDraft.tcs=e.target.checked;
for(const b of handlingPanel.querySelectorAll('[data-drive-mode]'))b.onclick=()=>{driveDraft.mode=+b.dataset.driveMode;modeDisplay()};
$('applyDrive').onclick=()=>closeHandling(true);
$('cancelDrive').onclick=()=>closeHandling(false);
handlingPanel.oncancel=e=>{e.preventDefault();closeHandling(false)};
window.addEventListener('keydown',e=>{
 if(handlingPanel.open){
  e.stopImmediatePropagation();
  if(e.repeat){if(e.code==='Enter')e.preventDefault();return;}
  if(e.code==='Enter'&&e.target.tagName==='BUTTON'&&e.target.id!=='applyDrive'&&e.target.id!=='cancelDrive')return;
  if(e.code==='Escape'||e.code==='KeyV'||e.code==='Enter'&&e.target.tagName!=='SELECT'){
   e.preventDefault();closeHandling(e.code!=='Escape'&&e.target!==$('cancelDrive'))
  }
 }else if(e.code==='KeyV'&&!e.repeat){e.preventDefault();openHandling()}
},true);


