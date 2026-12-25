'use strict';
const atlas=document.createElement('div');
atlas.id='atlas';atlas.hidden=true;document.body.append(atlas);
atlas.innerHTML=`<section><div class="atlasBody"><div><small>COAST RUSH　 /　 赛 道 选 择</small><h2>${activeMap.title}</h2>
<p>${(L/1000).toFixed(2)} 公里　·　${gates.length} 道检查门　·　${best?format(best):'暂无纪录'}</p></div>
<div id="destinations"></div>
<button id="returnDrive">返回驾驶　Esc</button>
<small>${cityMode?'B 打开城市路网，可选赛事、天气与出发地。自由驾驶有双向车流，比赛封路。':campus?'据燕园校区图改编的虚拟赛道，弯道及路宽有调整。':'沿海岸公路和山间支路自由驾驶。'}</small></div><canvas width="900" height="900" id="overview"></canvas></section>`;
const postcard=document.createElement('aside');postcard.hidden=true;postcard.id='postcard';document.body.append(postcard);
let prior=false,activeSite=-1;
function drawOverview(){
 if(cityMode){
  $('destinations').parentNode.querySelector('p').textContent=racing()?cityEvents[cityEvent].name+'　·　'+gates.length+' 道检查门':(avenues.reduce((n,a)=>n+a.len,0)/1000).toFixed(2)+' 公里　·　'+cityEvents.length+' 项赛事　·　B 选择出发地';
  return cityMap()
 }
 if(mountain)return mountainMap();
 if(rally){
 $('destinations').parentElement.querySelector('p').textContent='起跑 420 米后左北右南，穿门选线。';
 return ridgeMap()
 }
 let ctx=$('overview').getContext('2d');ctx.save();ctx.clearRect(0,0,900,900);
 let k=campus?.895:.55;
 ctx.translate(450,450);ctx.scale(k,k);ctx.translate(campus?-407:-445,campus?224:314);
 if(campus){
 paintCampusMap(ctx);
 ctx.fillStyle='#c5d9ce49';
 for(let [x,s,w,d,a] of structures){ctx.save();ctx.translate(x,-s);ctx.rotate(a);ctx.fillRect(-w,-d,w*2,d*2);ctx.restore()}
 }
 for(let arr of roads){
 ctx.beginPath();for(let pt of arr)ctx.lineTo(pt.x,-pt.s);
 ctx.lineWidth=arr===main?8:3;ctx.strokeStyle=arr===main?'#ffda31':'#ffffff57';ctx.stroke()
 }
 function dot(x,y,col,r){ctx.beginPath();ctx.arc(x,y,r/k,0,TAU);ctx.fillStyle=col;ctx.fill()}
 for(let g of gates)dot(g.x,-g.s,'#fff',6);
 if(campus)landmarks.forEach(({x,s,name},i)=>{
 dot(x,-s,'#132637',23);dot(x,-s,'#ffdb36',18);
 ctx.font='bold 22px Arial';ctx.fillStyle='#152739';ctx.textAlign='center';ctx.fillText(i+1,x,8-s);
 ctx.fillStyle='white';ctx.font='bold 23px Microsoft Yahei';
 ctx.lineWidth=5;ctx.strokeStyle='#142636';let side=i===4?1:-1;ctx.textAlign=side===1?'left':'right';
 ctx.strokeText(name,x+side*28,8-s);ctx.fillText(name,x+side*28,8-s)
 });
 dot(p.x,-p.s,'#15303e',14);dot(p.x,-p.s,'#3bfffc',10);
 ctx.restore();ctx.font='bold 22px Arial';ctx.fillStyle='#fff';ctx.fillText('↑ N',36,55)
}
function openAtlas(){
 if(campus||mountain)$('destinations').parentNode.querySelector('p').textContent=((L+(mountain?skyJump.distance:0))/1000).toFixed(2)+' 公里　·　'+gates.length+' 道检查门　·　'+(best?format(best):'暂无纪录');
 if(!atlas.hidden){closeAtlas();return}
 prior=paused;paused=true;silence();clearKeys();$('overlay').hidden=true;
 atlas.hidden=false;postcard.hidden=true;drawOverview()
}
function closeAtlas(){
 atlas.hidden=true;activeSite=-1;postcard.hidden=true;$('hud').hidden=false;
 camera.fov=55;paused=prior;$('overlay').hidden=!prior;clearKeys();if(!prior)draw(0)
}
const mountainViews=[
 {name:'通天大道',eye:[-125,790,1100],target:[340,1260,944],fov:56},
 {name:'云间索道',eye:[561,775,1098],target:[284,1055,825],fov:59},
 {name:'天门洞',eye:[377,1770,1444],target:[-171,1902,1390],fov:54}
];
function tour(i){
 const sites=mountain?mountainViews:landmarks;
 activeSite=(i+sites.length)%sites.length;
 let spot=sites[activeSite],{eye,target}=spot;
 atlas.hidden=true;$('hud').hidden=true;postcard.hidden=false;
 postcard.innerHTML='<div><small>'+(mountain?'天门山　/　俯瞰赛道':'北京大学　/　燕园秋色')+'　0'+(activeSite+1)+'</small><h2>'+spot.name+'</h2></div><section><button id="prevSpot">←</button><button id="nextSpot">→</button><button id="tourMap">返回地图</button><button id="tourExit">退出观景</button></section>';
 $('prevSpot').onclick=()=>tour(activeSite-1);$('nextSpot').onclick=()=>tour(activeSite+1);
 $('tourMap').onclick=()=>{activeSite=-1;postcard.hidden=true;atlas.hidden=false};$('tourExit').onclick=closeAtlas;
 camera.position.set(eye[0],eye[2]??[6.5,4.8,3.9,4,2.5][activeSite],-eye[1]);
 camera.lookAt(target[0],target[2],-target[1]);camera.fov=spot.fov??[28,32,39,43,32][activeSite];camera.updateProjectionMatrix();
 camera.updateMatrixWorld();sky.position.copy(camera.position);
 let hide=[player.root,gate,...rivals.map(r=>r.model.root)],state=hide.map(o=>o.visible);
 hide.forEach(o=>o.visible=false);if(campus)renderLake(true);renderer.render(scene,camera);hide.forEach((o,j)=>o.visible=state[j])
}
if(campus)landmarks.forEach((l,i)=>{
 let btn=document.createElement('button');btn.innerHTML='<b>0'+(i+1)+'</b>　'+l.name+'<span>观景　›</span>';btn.onclick=()=>tour(i);
 $('destinations').append(btn)
});
$('routes').onclick=$('change').onclick=openAtlas;

$('returnDrive').onclick=closeAtlas;
addEventListener('keydown',e=>{
 if(cityMode&&document.getElementById('cityPanel')?.hidden===false)return;
 if(document.getElementById('garage')?.hidden===false)return;
 if(e.code==='Tab'||!atlas.hidden||activeSite>=0){
 e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;
 if(activeSite>=0&&['ArrowLeft','ArrowRight'].includes(e.code))tour(activeSite+(e.code==='ArrowRight'?1:-1));
 else if(['Escape','Tab'].includes(e.code))activeSite>=0?closeAtlas():openAtlas()
 }
},true);
addEventListener('resize',()=>{if(activeSite>=0)tour(activeSite)});

function ridgeMap(){
 const c=$('overview').getContext('2d');c.save();c.clearRect(0,0,900,900);
 c.fillStyle='#102530';c.fillRect(0,0,900,900);
 c.strokeStyle='#47617244';c.lineWidth=1.4;
 for(let i=0;i<900;i+=45){c.beginPath();c.moveTo(0,i);c.lineTo(900,i);c.moveTo(i,0);c.lineTo(i,900);c.stroke()}
 for(let i=0;i<70;i++){
 c.beginPath();for(let x=0;x<=900;x+=6)c.lineTo(x,i*15+39*sin(x*.012+i*.08)+11*sin(x*.036+i*.23)+21*cos(x*.014-i*.07));c.strokeStyle='#87b49714';c.stroke()
 }
 const tx=x=>68+x*764/finishX,ty=s=>407-s*(muchen?.158:.185);
 function label(text,x,y,size,col='#ffffff',align='center'){
 c.font='bold '+size+'px Microsoft YaHei';c.textAlign=align;c.fillStyle=col;c.fillText(text,x,y)
 }
 label(muchen?'SS  02     /     MUCHEN 100':'SS  01     /     SKYLINE   RALLY',47,64,23,'#ffde38','left');
 label('路线示意图    ·    虚线为隧道',47,105,18,'#bdd1db','left');label('↑  N',818,64,24);
 function path(arr,col){
 c.beginPath();for(let v of arr)c.lineTo(tx(v.x),ty(v.s));
 c.lineCap=c.lineJoin='round';c.lineWidth=18;c.strokeStyle='#0a1a26';c.stroke();c.lineWidth=9;c.strokeStyle=col;c.stroke()
 }
 for(let i of [0,1])path(stages[i].filter(v=>v.x>417&&v.x<mergeX+3),trailColors[i]);
 path(main.filter(v=>v.x<422),'#ffdb2e');path(main.filter(v=>v.x>mergeX-4),'#ffdb2e');
 function circle(x,y,col,r){c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=col;c.fill()}
 for(let [v,l,h] of [[0,'起点',-40],[420,'分岔',62],[mergeX,'合流',62],[finishX,'终点',-40]]){
 circle(tx(v),407,'#0e1724',15);circle(tx(v),407,'#fff',9);label(l,tx(v),407+h,25)
 }
 label(muchen?'北线    /    雪山盘山路':'北线    /    碎石岭',412,231,31,trailColors[1]);
 label(muchen?'南线    /    九连弯':'南线    /    松林谷',412,667,31,trailColors[0]);
 label('砂石弯道　 ·　'+stageKm(1)+' km',412,276,24);
 label('全程柏油　 ·　'+stageKm(0)+' km',412,708,24);
 for(let t of tunnels){
 let x=tx((t.from+t.to)/2),y=ty(t.s),w=tx(t.to)-tx(t.from);
 c.fillStyle='#101b2e';c.fillRect(x-w/2,y-10,w,20);
 c.fillStyle='#ffdd7c';for(let dx=0;dx<w;dx+=9)c.fillRect(x-w/2+dx,y-3,5,6);
 label(t.name+'隧道',x,y+(t.route===0?118:-44),18,'#ffe8a1')
 }
 circle(tx(p.x),ty(p.s),'#101822',15);circle(tx(p.x),ty(p.s),'#6ffde0',10);
 for(let i of [0,1]){
 let pb=Number(savedItem(lineKey(i),0));
 label(stageName(i)+'最佳   '+(pb?format(pb):'— : —'),232+i*430,823,24,trailColors[i])
 }
 c.restore()
}
const alternatives=mapConfigs.filter(config=>config!==activeMap);
alternatives.forEach((config,i)=>{
 const button=document.createElement('button');
 if(config.id===(mountain?'coast':'tianmen'))button.id='mountainRoute';
 else if(i===alternatives.length-1)button.id='otherRoute';
 else if(i===0)button.id='newRoute';
 button.textContent=(config.label||'切换至'+config.title)+'　↗';
 button.dataset.map=config.id;
 button.onclick=()=>{location.search='?map='+encodeURIComponent(config.id)};
 $('returnDrive').before(button)
});
if(rally){
 let body=$('destinations').parentElement;
 body.querySelector('h2').textContent=raceName;
 body.lastElementChild.textContent=muchen?'无 AI 单人计时，南北线成绩分别保存。':'每线经过两座隧道，长赛段成绩独立保存。';
 $('destinations').innerHTML='<div class="routeCard north">↖　北线　 /　'+stageKm(1)+' km<br><small>'+(muchen?'雪山盘山路 · 中段砂石，注意长下坡。':'砂石短线 · 连续弯多，建议提前刹车。')+'</small></div><div class="routeCard">↘　南线　 /　'+stageKm(0)+' km<br><small>'+(muchen?'林间九连弯 · 穿越九曲岭隧道。':'柏油长线 · 路面抓地好，适合高速过弯。')+'</small></div>'
}

if(mountain){
 const body=$('destinations').parentElement;
 const aerial=document.createElement('button');aerial.textContent='俯瞰赛道　/　3 处观景点　↗';aerial.id='aerial';aerial.onclick=()=>tour(0);
 $('destinations').after(aerial);
 body.querySelector('h2').textContent='天门山 · 99 道弯';
 body.lastElementChild.textContent='通天大道改编赛道。分段试驾会退出当前比赛，按 Enter 从山脚开赛。';
 for(const [id,title] of [[1,'山脚出发'],[38,'绝壁长廊'],[75,'云间回旋'],[95,'天门洞冲刺'],[99,'跳台直达']]){
  const btn=document.createElement('button'),d=id===99?main.climb-124:max(0,main.turns[id-1].start-126);
  btn.innerHTML='<b>'+String(id).padStart(2,'0')+'</b>　'+title+'<span>试驾　›</span>';
  btn.onclick=()=>{
   begin(false);p=driver(d);pose(player,p,0);view(0,true);
   prior=false;closeAtlas()
  };
  $('destinations').append(btn)
 }
}
