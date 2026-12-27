'use strict';
const tokyoStarts=[
 ['东京站',1,1560],['涩谷',4,230],['新宿',1,200],['皇居外苑',3,1050],
 ['浅草',2,1950],['芝浦',5,0],['彩虹大桥',5,560],['台场',6,520]
];
const cityStarts=hongkong?hkStarts:tokyo?tokyoStarts:chongqing?cqStarts:[
 ['国贸',0,0],['长安街',1,1810],['东城高架',7,320],['国贸匝道',1,4318,1],
 ['奥体中心',6,3980],['中轴景观路',6,1980],['前门',3,2010],['天坛',3,2380]
];
function cityMap(target=$('overview'),selected=racing()?cityEvent:-1){
 const c=target.getContext('2d'),x=u=>450+u*.169,y=s=>(hongkong?433:chongqing?416:496)-s*.169;
 c.fillStyle='#081729';c.fillRect(0,0,900,900);
 c.strokeStyle='#14283e';c.lineWidth=1.4;
 for(let i=0;i<=900;i+=36){c.beginPath();c.moveTo(i,0);c.lineTo(i,900);c.moveTo(0,i);c.lineTo(900,i);c.stroke()}
 if(hongkong)hkHarbourMap(c,x,y);
 if(chongqing)cqWaterMap(c,x,y);
 if(tokyo){c.fillStyle='#0b3550';c.beginPath();for(const [u,v] of tokyoBay)c.lineTo(x(u),y(v));c.closePath();c.fill()}
 function label(txt,u,v,size,co){
  c.font='bold '+size+'px Microsoft YaHei';c.textAlign='center';c.lineWidth=5;c.strokeStyle='#081729';
  c.strokeText(txt,u,v);c.fillStyle=co;c.fillText(txt,u,v)
 }
 function dot(u,v,r,co){c.fillStyle=co;c.beginPath();c.arc(u,v,r,0,TAU);c.fill()}
 function path(a,w,co){
  c.beginPath();for(const q of a)c.lineTo(x(q.x),y(q.s));c.strokeStyle=co;c.lineWidth=w;c.stroke()
 }
 c.lineJoin='round';c.lineCap='round';
 for(const a of avenues){
  path(a,a===main?20:14,'#0c243b');
  path(a,a===main?10:6,(leftTraffic?a.street===5:chongqing?a.street===5:a.street>=7)?'#3fddfa':a===main?'#709bc7':'#66819e')
 }
 if(hongkong)for(const j of [-1,1]){
  const bore=main.filter(q=>hkTunnel(q)&&q.x*j>0);
  path(bore,14,'#081729');c.setLineDash([8,7]);path(bore,6,'#98eeff');c.setLineDash([])
 }
 if(chongqing){
  const tunnel=main.filter(cqTunnel);
  path(tunnel,14,'#081729');c.setLineDash([7,8]);path(tunnel,5,'#b3e2f3');c.setLineDash([])
 }
 for(const q of junctions)dot(x(q.x),y(q.s),5,q.signal?'#afc8dc':'#e2edff');
 if(selected>=0){
  const e=cityEvents[selected];path(e.route,7,'#ffcb39');
  for(const q of e.gates)dot(x(q.x),y(q.s),3.4,'#fff');
  const first=e.route[0],last=e.route.at(-1);
  dot(x(first.x),y(first.s),11,'#54efb0');dot(x(last.x),y(last.s),8,'#ff6b6b');
  if(racing()&&selected===cityEvent){const g=gates[checkpoint];dot(x(g.x),y(g.s),10,'#fff')}
 }
 const cityLabels=hongkong?hkLabels:tokyo?[
  ['新宿',-1120,750],['涩谷',-1080,-280],['皇居',-300,410],['东京站',260,470],
  ['银座',650,220],['上野',760,970],['浅草',1170,1070],['晴空塔',1060,1430],
  ['芝浦',1000,-680],['彩虹大桥',1430,-1130],['台场',1810,-850]
 ]:chongqing?cqLabels:[['水立方',-352,2110],['鸟巢',240,2120],['钟鼓楼',305,1080],['天安门',44,-185],['故宫',50,149],['国家大剧院',-90,-531],['天坛',451,-1260],['前门',260,-936],['国贸',2005,-480],['央视',2010,178],['西单',-1280,30],['东城高架',1752,1070],['平安大街',-1430,859],['长安街',-1540,-480],['永定门',-292,-1600],['西三环下穿',-1830,136]];
 for(const [name,u,v] of cityLabels){
  label(name,x(u),y(v),21,'#d4e7f8')
 }
 if(hongkong&&selected>=0){
  const road=cityEvents[selected].route;
  const heights=Array.from({length:241},(_,k)=>deckY(sample(road.len*k/240,road)));
  const low=min(...heights),high=max(...heights);
  c.fillStyle='#0d2840';c.fillRect(22,14,708,61);
  label('海拔  '+Math.round(low)+' 至 '+Math.round(high)+' m',147,52,21,'#94ddfd');
  c.beginPath();
  heights.forEach((h,i)=>c.lineTo(275+i*1.82,62-(h-low)*35/max(1,high-low)));
  c.strokeStyle='#ffda3a';c.lineWidth=3;c.stroke()
 }
 label('↑ N',816,69,26,'#accde3');
 label(hongkong?'维港环线':tokyo?'湾岸环线':chongqing?'两江环线':'三环主路',128,873,21,'#83abd6');label(hongkong?'山顶道':tokyo?'彩虹大桥':chongqing?'南山盘山路':'高架及匝道',320,873,21,'#3fddfa');
 label(selected<0?'自由驾驶':'赛事路线',557,873,21,'#ffcb39');label('当前位置',757,873,21,'#51efc1');
 c.save();c.translate(x(p.x),y(p.s));c.rotate(p.h);
 c.beginPath();c.moveTo(0,-18);c.lineTo(12,13);c.lineTo(0,7);c.lineTo(-12,13);c.closePath();
 c.strokeStyle='#041520';c.lineWidth=6;c.stroke();c.fillStyle='#51efc1';c.fill();c.restore()
}
function cityControls(){
 if(!$('cityPanel'))return;
 $('skyOptions').value=cityWeather;$('trafficOptions').value=cityDensity;
 $('go').childNodes[1].textContent=' 开始'+cityEvents[cityEvent].name+' ';
}
if(cityMode){
 const control=document.createElement('button');control.id='cityButton';control.textContent=cityName+'路网　B';
 $('weather').after(control);
 const panel=document.createElement('section');panel.id='cityPanel';panel.hidden=true;
 panel.innerHTML=`<div class="cityShell"><article>
 <div class="cityTag">${hongkong?'HONG KONG':tokyo?'TOKYO':chongqing?'CHONGQING':'BEIJING'}　/　${(avenues.reduce((sum,a)=>sum+a.len,0)/1000).toFixed(2)} KM</div>
 <h2>${activeMap.title}</h2>
 <div class="cityChoices"><label>天气 <select id="skyOptions">${weatherNames.map((name,i)=>'<option value="'+i+'">'+name+'</option>').join('')}</select></label>
 <label>车流 <select id="trafficOptions"><option value="0">稀疏</option><option value="1">适中</option><option value="2">密集</option></select></label></div>
 <h3>${hongkong?'维港赛事 · 靠左行驶':tokyo?'东京夜行赛事':'环城赛事'}</h3><div id="eventList"></div>
 <p id="courseInfo"></p>
 <button id="goCity">开始比赛</button>
 <h3>自由驾驶 · 选择出发地</h3><div id="citySpots"></div>
 <button id="backCity">返回驾驶　Esc</button></article>
 <canvas id="cityPreview" width="900" height="900"></canvas></div>`;
 document.body.append(panel);
 let sel=0,wasPaused=false;
 function preview(i){
  sel=i;const e=cityEvents[i],t=Number(savedItem(e.key,0));
  for(const btn of $('eventList').children)btn.classList.toggle('chosen',+btn.dataset.race===i);
  $('courseInfo').textContent=e.gates.length+' 道检查门　·　'+(t?'最佳 '+format(t):'暂无纪录')+(i===4?'　·　强制暴雨':e.solo?'　·　个人计时 / 幽灵车':'');
  $('goCity').textContent='开始 '+e.name+'　→';cityMap($('cityPreview'),i)
 }
 function toggle(){
  if(!panel.hidden){panel.hidden=true;paused=wasPaused;return}
  if(!atlas.hidden||!garage.hidden)return;
  wasPaused=paused;paused=true;silence();clearKeys();cityControls();panel.hidden=false;preview(cityEvent)
 }
 control.onclick=toggle;$('backCity').onclick=toggle;
 for(const [i,e] of cityEvents.entries()){
  const b=document.createElement('button');b.dataset.race=i;
  b.innerHTML=e.name+'<span>'+(e.route.len/1000).toFixed(2)+' km</span>';b.onclick=()=>preview(i);$('eventList').append(b)
 }
 function launch(race){
  const sky=+$('skyOptions').value;
  if(race)cityEvent=sel;
  panel.hidden=true;begin(race);
  if(!race||sel!==4)setCityWeather(sky);
  cityControls()
 }
 $('goCity').onclick=()=>{launch(true);draw(0)};
 for(const [name,id,d,reverse] of cityStarts){
  const b=document.createElement('button');b.textContent=name;
  b.onclick=()=>{
   launch(false);Object.assign(p,sample(d,avenues[id],hongkong?(reverse?2:-2):tokyo?-1.55:reverse?-3:3));
   if(reverse)p.h+=Math.PI;
   for(const a of traffic)if(hypot(a.q.x-p.x,a.q.s-p.s)<14){a.l=(a.l+42)%a.road.len;a.q=sample(a.l,a.road,a.lane)}
   view(0,true);draw(0);cityControls()
  };
  $('citySpots').append(b)
 }
 $('skyOptions').onchange=e=>{
  if(racing()&&cityEvent===4)return;
  setCityWeather(+e.target.value);draw(0)
 };
 $('trafficOptions').onchange=e=>{cityDensity=+e.target.value;saveItem(cityPrefix+'density',cityDensity);resetTraffic();draw(0)};
 document.addEventListener('keydown',e=>{
  if(panel.hidden&&e.code!=='KeyB')return;
  if(panel.hidden&&(!atlas.hidden||!garage.hidden||!$('overlay').hidden))return;
  e.stopImmediatePropagation();
  if(e.code==='KeyB'||e.code==='Escape'){e.preventDefault();if(!e.repeat)toggle()}
 },true);
 cityDensity=clamp(parseInt(savedItem(cityPrefix+'density','1'))||0,0,2);
 const skyChoice=Number(savedItem(cityPrefix+'sky',tokyo?1:wetUniforms.rainGloss.value?2:1));
 setCityWeather(weatherNames[skyChoice]?skyChoice:2,false);resetTraffic();
 if(chongqing)cqControls();
}
