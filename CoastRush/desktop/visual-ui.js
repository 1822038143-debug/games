'use strict';
(()=>{
 const sunset=chongqing&&!cqDemo&&new URLSearchParams(location.search).get('preview')==='sunset';
 const level=Number(savedItem('cr-v05-quality',2));
 tuneGraphics([0,1,2,3].includes(level)?level:2);
 vista.blur=savedItem('cr-v05-blur','1')==='1';
 const panel=document.createElement('dialog'),button=document.createElement('button');
 button.id='visualButton';button.innerHTML='光影设置　<kbd>L</kbd>';
 $('region').after(button);
 panel.id='visualPanel';panel.setAttribute('aria-label','画面与光影');
 panel.innerHTML=`
  <small>COAST RUSH　 /　 07</small><h2>画面与光影</h2>
  <b>画质</b>
  <div class="presets">${['低','中','高','极致'].map((v,i)=>'<button data-level="'+i+'">'+v+'</button>').join('')}</div>
  <p id="renderNote"></p>
  <label><input id="fxSpeed" type="checkbox"> 高速动态模糊</label>
  <fieldset><legend>时段 <output id="timeRead"></output></legend>
   <input id="sunHour" type="range" min="0" max="1439" step="1" aria-label="时间">
   <div class="presets">${['日出','正午','落日','蓝调','深夜'].map((v,i)=>'<button data-hour="'+[6.4,12,17.5,18.5,23][i]+'">'+v+'</button>').join('')}</div>
   <label><input type="checkbox" id="sunRun"> 昼夜流转　·　10 分钟一天</label>
   <label>天气 <select id="skyMood">${['跟随地图',...skyNames].map((s,i)=>'<option value="'+(i-1)+'">'+s+'</option>').join('')}</select></label>
  </fieldset>
  <p id="skyNote"></p>
  <div class="presets"><button id="resetSky">还原地图天气</button><button id="backDrive">继续驾驶　L</button></div>`;
 document.body.append(panel);
 let prior=false;
 function sync(){
  panel.querySelectorAll('[data-level]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.level)===vista.level));
  const hour=(!vista.locked?vista.hour:null)??(nightMode?22:12);
  $('sunHour').value=Math.floor(hour*60);$('timeRead').textContent=hourLabel(hour);
  $('sunRun').checked=vista.run;$('fxSpeed').checked=vista.blur;$('fxSpeed').disabled=!vista.level;
  $('skyMood').value=vista.locked?-1:vista.weather;
  panel.querySelector('fieldset').disabled=$('resetSky').disabled=vista.locked;
  $('renderNote').textContent=['精简阴影，关闭后期处理','标准分辨率，开启泛光与薄雾','抗锯齿与高清反射','高精度阴影与 4× 抗锯齿'][vista.level];
  $('skyNote').textContent=vista.locked?'暴雨穿城赛事固定为暴雨夜。':vista.weather===4?'3 分钟一轮，雨停后路面逐渐干燥。':'时段和天气仅本次有效，画质自动保存。'
 }
 function update(){vista.stamp='';draw(0);silence();sync()}
 function toggle(){
  clearKeys();
  if(panel.open){panel.close();paused=prior;button.blur();return}
  if(p.flight||finished||document.querySelector('dialog[open]')||!$('overlay').hidden||!atlas.hidden||!garage.hidden||$('cityPanel')?.hidden===false)return;
  prior=paused;paused=true;silence();sync();panel.showModal();$('backDrive').focus()
 }
 button.onclick=toggle;panel.oncancel=e=>{e.preventDefault();toggle()};
 $('backDrive').onclick=toggle;
 panel.querySelectorAll('[data-level]').forEach(b=>b.onclick=()=>{
  tuneGraphics(+b.dataset.level);saveItem('cr-v05-quality',vista.level);update()
 });
 panel.querySelectorAll('[data-hour]').forEach(b=>b.onclick=()=>{vista.hour=+b.dataset.hour;update()});
 $('sunHour').oninput=e=>{vista.hour=+e.target.value/60;update()};
 $('sunRun').onchange=e=>{vista.run=e.target.checked;vista.hour=+$('sunHour').value/60;update()};
 $('fxSpeed').onchange=e=>{vista.blur=e.target.checked;saveItem('cr-v05-blur',+vista.blur);update()};
 $('skyMood').onchange=e=>{
  vista.weather=+e.target.value;vista.cycle=0;
  if(vista.hour===null)vista.hour=nightMode?22:12;
  update()
 };
 $('resetSky').onclick=()=>{autoSky();if(cityMode)setCityWeather(cityWeather,false);update()};
 window.addEventListener('keydown',e=>{
  if(!panel.open&&e.code!=='KeyL')return;
  if(!panel.open&&document.querySelector('dialog[open]'))return;
  e.stopImmediatePropagation();
  if(e.code==='KeyL'||e.code==='Escape'){e.preventDefault();if(!e.repeat)toggle()}
 },true);
 document.addEventListener('DOMContentLoaded',()=>{
  if(!sunset&&!bridgePreview)return;
  Object.assign(vista,{hour:17.5,weather:2});
  Object.assign(p,sample(1750,main,-2));p.h+=Math.PI;
  for(const a of traffic)if(hypot(a.q.x-p.x,a.q.s-p.s)<18){a.l=(a.l+55)%a.road.len;a.q=sample(a.l,a.road,a.lane)}
  view(0,true)
 })
})();
