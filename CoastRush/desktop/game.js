'use strict';
const $=id=>document.getElementById(id);
function resize(){
 renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(min(devicePixelRatio,[.75,1,1.5,2][vista.level]));
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
}
onresize=resize;resize();
initLightField();
 const roster=fleet.map((spec,i)=>createModel(spec,i===0?bodyMat:paintFinish(selectedPaint(spec))));
 let player=roster[activeIndex];
let glance=0;
let p=driver(0,1.8),camHeading=0,camMode=0;
function view(dt,reset=false){
 let h=p.h+.36*atan2(p.side,max(8,abs(p.v)));
 camHeading+=delta(h-camHeading)*(reset?1:1-exp(-dt*8.7));
 let d=[7.88,10.9,-.82,0][camMode],height=[2.51,4.45,1.36,1.1][camMode];
 let speed=abs(p.v)/78;
 if(camMode<2){height+=activeSpec.ride;d+=activeSpec.ride*1.45}
 if(camMode===2)height+=activeSpec.ride;
 camera.fov=mix(camera.fov,55+speed*13+(p.firing?10:0),1-exp(-dt*5));
 camera.updateProjectionMatrix();
 let point={...p,h:camMode===2?p.h:camHeading}; glance=mix(glance,1.24*((input.lookRight||0)-(input.lookLeft||0)),reset?1:1-exp(-dt*6));
 if(camMode<2)point.h+=glance;
 let y=pos(point).y;
 let spot=pos(point,0,-d),target=pos(point,0,15);
 spot.y=max(spot.y+.95,y+height+(spot.y-y)*.65);
 target.y=y+activeSpec.ride*.55+[-.23,.32,.96,.68][camMode]+(target.y-y)*.68;
 spot.y+=speed*(p.gravel?.048:p.grass?.068:.011)*sin(time*71);
 $('hud').classList.toggle('inCabin',camMode===3);
 player.driverHead.visible=camMode!==3;player.glass.opacity=camMode===3?.028:.84;
 if(camMode===3){
 const seatX=player.steering.position.x,seatZ=activeSpec.id==='su7-ultra'?.212:.113;
 spot.copy(player.root.localToWorld(new V(seatX,activeSpec.eye,seatZ)));
 // Align the optical axis with the chassis heading, independent of body roll.
 target.set(spot.x+19*sin(p.h),spot.y+19*Math.tan(player.root.rotation.x)-.88,spot.z-19*cos(p.h));
 camera.fov=66+speed*7;camera.updateProjectionMatrix();
 }
 if(p.chassis)cqCamera(spot,target,p.chassis);
 camera.position.copy(spot);camera.lookAt(target);
 if(camMode>=2)camera.rotateY(-glance);

 camera.updateMatrixWorld();sky.position.copy(spot);
}
const banner=basic(0xffffff,{map:texture(128,768,(c,w,h)=>{
 c.fillStyle='#ffda13';c.fillRect(0,0,w,h);c.fillStyle='#111929';c.fillRect(0,0,w,78);
 c.translate(64,710);c.rotate(-Math.PI/2);c.font='italic 1000 71px Arial';c.fillText('CHECKPOINT',0,25);
 for(let i=0;i<4;i++){c.fillStyle='#fff';c.fillRect(639+16*(i%2),i*32-64,16,32)}
})});
const gate=new THREE.Group();scene.add(gate);
for(let j of [-1,1]){
 let a=new THREE.Group();gate.add(a);
 box(a,carbon,0,2.9,0,.16,5.8,.16);
 let flag=mesh(new THREE.PlaneGeometry(.97,5.72),banner,a);flag.position.set(.47*j,3,.1);
 flag.rotation.y=-j*.18;
 box(a,carbon,.28*j,.23,0,1,.48,.7)
}
function placeGate(g,group=gate){
 if(rally)for(let side of group.children)side.children[1].material=g.l===activeMap.split?lineBanners[+(g.s>0)]:banner;
 group.position.copy(pos(g));group.rotation.y=-g.h;
 group.children.forEach((c,i)=>{let x=(i?1:-1)*(g.w+.75);c.position.set(x,pos(g,x).y-group.position.y,0)})
}
let input={gas:0,brake:0,left:0,right:0,slide:0,boost:0},mode='free',paused=false,checkpoint=0,time=0,countdown=0,penalty=0,notice=0,best=0,finished=false;
try{best=+localStorage.getItem(recordKey)||0}catch{}
// The starting grid has four opponent slots, independent of garage size.
const gridSlots=hongkong?[{lane:2,d:0,pace:.985},{lane:-5,d:8,pace:.965},{lane:5,d:9,pace:.94},{lane:0,d:16,pace:.91}]:tokyo?[
 {lane:1.55,d:0,pace:.985},{lane:-1.55,d:8,pace:.965},
 {lane:1.55,d:8,pace:.94},{lane:-1.55,d:16,pace:.91}
]:[
 {lane:-1.8,d:0,pace:.985,rally:.88},{lane:4.8,d:7,pace:.965,rally:.81},
 {lane:-4.7,d:9,pace:.94,rally:.74},{lane:0,d:16,pace:.91,rally:.91}
];
let rivals=[];
 function assignGrid(){
 player=roster[activeIndex];activeSpec=player.spec;
 for(let model of roster){
 model.root.visible=model===player;
 model.paint.color.setHex(selectedPaint(model.spec));
 model.glass.opacity=.87;model.driverHead.visible=true;
 model.root.traverse(o=>{if(o.isMesh&&o.name)o.visible=true});model.far=false
 }
 const opponents=roster.filter(m=>m!==player);
 // Give the new car a grid slot in road races, retaining the rally specialist on gravel.
 if(!rally)opponents.sort((a,b)=>Number(a.spec.id==='trx')-Number(b.spec.id==='trx'));
 rivals=activeMap.solo||(cityMode&&cityEvents[cityEvent].solo)?[]:opponents.slice(0,gridSlots.length).map((model,i)=>{
  const slot=gridSlots[i];
  return {model,lane:slot.lane,pace:rally?slot.rally:slot.pace}
 });
 for(const label of document.querySelectorAll('.boostName'))label.textContent=activeSpec.electric?'电能加速':'氮气';
 $('currentModel').textContent=activeSpec.make+' '+activeSpec.name
 }
 assignGrid();
const racing=()=>mode==='race';
function clearKeys(){for(let k in input)input[k]=0;document.querySelectorAll('.pressed').forEach(e=>e.classList.remove('pressed'))}
function format(t){let ms=Math.floor(t*1000);return Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0')}
function tell(str,duration=1.45){$('message').textContent=str;notice=duration}
const skillKey='cr-skills-best-'+mapId;
const skills=new SkillChain(Number(savedItem(skillKey,0))||0,value=>saveItem(skillKey,value));
const scoreText=n=>n.toLocaleString('en-US');
let shownSkill=null;
function skillHUD(){
 const panel=$('skills'),item=skills.feedback;
 panel.hidden=!item;
 if(!item)return;
 if(shownSkill!==item){
  shownSkill=item;
  const live=item.kind==='live',lost=item.kind==='lost';
  panel.dataset.state=item.kind;
  $('skillBase').textContent=live?scoreText(item.base):lost?'连击中断':'+'+scoreText(item.value);
  $('multiplier').textContent=live?'× '+(item.factor/10).toFixed(1):'';
  $('skillName').textContent=item.name;
  $('skillValue').textContent=live?'+'+item.value:lost?'−'+scoreText(item.value):item.detail;
  $('skillDetail').textContent=live?item.count+' 连击　·　'+item.detail:lost?'未结算积分已清零':'本次技术分　'+scoreText(skills.total);
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
   panel.animate([{opacity:.7,scale:'.88'},{opacity:1,scale:'1.06',offset:.45},{scale:'1'}],{duration:240})
 }
 $('skillTime').style.transform='scaleX('+skills.remaining/skills.window+')'
}
function skillSummary(){
 $('skillStats').textContent='本次技术分　'+scoreText(skills.total)+'　·　最佳连击　'+scoreText(skills.peak)+
  '\n本图连击纪录　'+scoreText(skills.best)+(skills.count?'　·　待结算　'+scoreText(skills.points):'')
}
function begin(race){
 skills.reset();skillHUD();
 if(mountain)$('hud').classList.remove('flying');
 if(rally)stageStart();
 if(cityMode){
  if(!!cityEvents[cityEvent].solo!==(rivals.length===0))assignGrid();
  if(chongqing){cqAdapt=0;cqNextMirror=0;if(race)cqQuiet=false}
  gates=race?cityEvents[cityEvent].gates:ringGates;resetTraffic();
  if(race&&cityEvent===4)setCityWeather(3,false);
  flashAt=7;echoAt=Infinity;
  best=Number(savedItem(cityEvents[cityEvent].key,0));
 }
 if(muchen)best=0;
 mode=race?'race':'free';paused=finished=false;
 time=checkpoint=penalty=notice=0;countdown=race?3:0;
 const startLane=hongkong?-2:tokyo?-1.55:1.8;
 p=driver(0,startLane);if(cityMode&&race)Object.assign(p,sample(0,cityEvents[cityEvent].route,startLane));clearKeys();view(0,true);pose(player,p,0);
 for(let [i,r] of rivals.entries()){
 r.model.root.visible=race;r.d=gridSlots[i].d;r.v=0;r.done=false;r.push=0;
 r.route=rally?stages[i%2]:cityMode?cityEvents[cityEvent].route:main;
 r.point=sample(r.d,r.route,r.lane);pose(r.model,r.point,0)
 }
 $('overlay').hidden=true;$('mode').textContent=race?(rally?(muchen?'单人计时':'云岭拉力'):activeMap.raceName):'自由驾驶';
 $('info').textContent=muchen?'沐尘100 · 南北双线':rally?'高原 · 南北双线':activeMap.title+(race?'  /  '+(L/1000).toFixed(2)+' KM':'');
 if(cityMode&&race){
  $('mode').textContent=cityEvents[cityEvent].name;
  $('info').textContent=cityName+'  /  '+(cityEvents[cityEvent].route.len/1000).toFixed(2)+' KM';
 }
 $('race').innerHTML='';$('message').textContent='';
 $('edgeHint').hidden=true;$('prompt').hidden=race;$('flash').textContent='';
 placeGate(gates[0]);gate.visible=race||mapId==="coast";clearTrails();
 ghost.start(race);
}
function resume(){
 if(finished){begin(false);return}
 paused=false;$('overlay').hidden=true;clearKeys()
}
function menu(){
 ghost.pauseInfo();
 paused=true;clearKeys();skillSummary();$('overlay').hidden=false;
 $('title').textContent='已暂停';$('result').textContent=raceName+'个人最佳　'+(best?format(best):'暂无成绩');
 const old=Number(savedItem(previousRecordKey,0));
 if(cityMode)$('result').textContent=cityEvents[cityEvent].name+'　个人最佳　'+(best?format(best):'暂无成绩');
 if(muchen)$('result').textContent=[0,1].map(i=>{
  const t=Number(savedItem(lineKey(i),0));
  return stageName(i)+'最佳　'+(t?format(t):'暂无成绩')
 }).join('　');
 if(old)$('result').innerHTML+='<br>旧版最佳　'+format(old);
 $('resume').textContent='继续驾驶';$('resume').hidden=false;$('start').textContent=(racing()?'重新开始':'开始')+(cityMode?cityEvents[cityEvent].name:raceName);silence()
}
function finish(){
 finished=paused=true;clearKeys();silence();skills.bank();skillSummary();
 if(mountain&&!racing()){
  $('title').textContent='飞跃天门洞';
  $('result').textContent='试驾完成　/　飞行 160 m　·　未计入比赛成绩';
  $('overlay').hidden=false;$('resume').hidden=true;$('start').textContent='从山脚开赛';return
 }
 let rank=1+rivals.filter(r=>r.done).length,record=!best||time+penalty<best;
 if(record){best=time+penalty;saveItem(muchen?lineKey(branch):cityMode?cityEvents[cityEvent].key:recordKey,best)}
 $('title').textContent=muchen?'沐尘100 · '+stageName(branch)+'完赛':'完赛　'+rank+' / '+(rivals.length+1);
 $('result').innerHTML='用时　'+format(time+penalty)+(record?'　新纪录！':'')+'<br>复位罚时　+'+penalty+' 秒　　个人最佳　'+format(best);
 $('overlay').hidden=false;$('resume').hidden=true;$('start').textContent=mountain?'重新爬坡':cityMode&&cityEvent?'重新挑战':'再赛一圈';if(rally)stageFinish();
 if(cityMode&&cityEvents[cityEvent].solo)$('title').textContent=cityEvents[cityEvent].name+' · 完赛';
 ghost.finish()
}
function recover(){
 if(countdown>0||p.flight?.cleared)return;
 if(racing())ghost.invalidate('使用了复位');
 skills.interrupt('车辆复位');
 if(p.flight){
  $('hud').classList.remove('flying');p=driver(L-96);
  if(racing()){gate.visible=true;penalty+=3;tell('已返回跳台　+3 秒')}
  clearTrails();view(0,true);return
 }
 if(cityMode){
  const q=racing()?cityProgress():cityMatch(p.x,p.s,p.lift||0);
  const a=racing()?cityEvents[cityEvent].route:avenues[q?.street||0];
  const low=checkpoint?gates[checkpoint-1].l:0;
  const l=racing()?clamp(q.p?q.l:low,low,gates[checkpoint].l-17):q?.l||0;
  const old=p;p={...driver(),...sample(l,a),boost:old.boost};
  if(!racing()&&cos(p.h-old.h)<0)p.h+=Math.PI;
  if(racing())penalty+=3;
  tell(racing()?'已复位　+3 秒':'已回到当前道路');clearTrails();view(0,true);return
 }
 let d;
 if(racing()){
 let {l, p:roadPt}=nearest(p.x,p.s,true);
 let low=checkpoint?gates[checkpoint-1].l:0,high=gates[checkpoint].l-24;
 d=roadPt&&l>=low&&l<=high?l:low;
 if(roadPt&&l>high&&l<high+120)d=high;
 if(!mountain&&!rally&&checkpoint===gates.length-1&&l<120)d=high;
 if(rally&&checkpoint===splitGate)d=activeMap.recovery;
 if(rally&&checkpoint===splitGate+1)d=max(d,gates[splitGate].l);
 penalty+=3;tell('已复位　+3 秒')
 }else{
 if(rally||mountain){let n=nearest(p.x,p.s);p=driver();if(n.p)Object.assign(p,sample(n.l,roads[n.p.id]));view(0,true);clearTrails();return}
 let best=Infinity;
 for(let k of main){let d2=(k.x-p.x)**2+(k.s-p.s)**2;if(d2<best){best=d2;d=k.l}}
 tell('已回到环线')
 }
 let charge=p.boost;p=driver(d,1.8);p.boost=charge;view(0,true);clearTrails()
}
function logic(dt){
 raceStep(dt);
 if(racing()&&!finished&&countdown===0&&!p.flight?.cleared)ghost.tick()
}
function raceStep(dt){
 if(notice>0&&(notice-=dt)<=0)$('message').textContent='';
 if(countdown>0){countdown=max(0,countdown-dt);return}
 if(p.flight?.cleared){flightStep(dt);return}
 const before={x:p.x,s:p.s};
 if(!p.flight){
 time+=dt;
 drive(p,input,dt);if(cityMode)moveTraffic(dt);p.braking=input.brake||input.slide;
 if(!racing()){
 if(mountain)raceEdge(p,activeSpec,dt);
 skills.tick(p,dt);
 if(mountain){
  if(crosses(before,p,gates.at(-1)))launchCar(p);
  return
 }
 if(rally||cityMode)return;
 let near=nearest(p.x,p.s,true);
 if(near.p){
 let idx=gates.findIndex(g=>g.l>near.l+1);
 if(idx<0)idx=0;
 if(idx!==checkpoint){checkpoint=idx;placeGate(gates[checkpoint])}
 }
 gate.visible=mapId==='coast'&&!!near.p&&near.d<22;return
 }
 }
 if(racing())for(let r of rivals){
 if(r.done)continue;
 if(r.point.flight){
  r.done=flyCar(r.point,dt);r.d=L+r.point.flight.distance;
  continue
 }
 let h=sample(r.d,r.route).h,turn=abs(delta(sample(r.d+68,r.route).h-h));
 let spec=r.model.spec;let goal=min(spec.limit/3.6,(.88+.12*spec.steering)*r.pace*(campus?clamp(46-turn*29,16,42):clamp(61-turn*44,21,58)));
 if(rally){
 let dirt=r.route.north&&gravelAt(r.point.x,r.point.s);
 goal=(.99-.053*rivals.indexOf(r))*clamp((dirt?48:57)-turn*31,18,dirt?44:54)
 }
 if(mountain){
  const next=abs(delta(sample(r.d+36).h-h));
  goal=r.pace*clamp(47-31*max(turn,next),16,43);
 }
 if(cityMode){
  if(cityEvent)goal=min(goal,cityPace(r.route,r.d));
  goal*=sqrt(cityGrip)
 }
 r.v+=clamp(goal-r.v,-spec.stop*dt,spec.power*.79*dt*r.pace);
 r.d+=r.v*dt;const lateral=r.lane+.36*sin(r.d*.036)+r.push;
 r.point=sample(r.d,r.route,cityMode&&cityEvent?lateral*cityLaneFactor(r.route,r.d):lateral);r.point.v=r.v;
 if(r.d>=r.route.len){
  if(mountain){launchCar(r.point);r.d=L;continue}
  r.done=true
 }
 if(p.flight)continue;
 // Resolve side contact and bumper impacts in the rival's moving frame.
 r.push*=exp(-dt*1.8);
 let dx=p.x-r.point.x,ds=p.s-r.point.s;
 if(abs(dx)<11&&abs(ds)<11&&(!cityMode||abs((p.lift||0)-(r.point.lift||0))<2)){
 let c=cos(r.point.h),s=sin(r.point.h),a=dx*c-ds*s,b=dx*s+ds*c;
 let gap=delta(p.h-r.point.h),width=.5*(spec.width+activeSpec.width)+.08+.69*abs(sin(gap)),length=.5*(spec.length+activeSpec.length)-.73*abs(sin(gap));
 skills.observe(p,r,r.point,width,length);
 if(abs(a)<width&&abs(b)<length){
 let lateral=width-abs(a)<length-abs(b);
 if(lateral){
 p.contact=true;
 let correction=(width-abs(a))*Math.sign(a||1);
 p.x+=c*correction*.65;p.s-=s*correction*.65;
 r.push=clamp(r.push-.35*correction,-1.5,1.5);
 p.side+=correction*4
 }else{
 let correction=(length-abs(b))*Math.sign(b||1);
 p.x+=s*correction*.5;p.s+=c*correction*.5;r.d-=correction*.5;
 let dv=p.v*cos(gap)-r.v;
 // Matched-speed rivals may need a few millimetres of separation every tick.
 // Disqualify a clean run without treating solver jitter as a fresh impact.
 if(abs(correction)>.015||abs(dv)>1.5)p.contact=true;
 else p.bumperTouch=true;
 if(dv*b<0){p.v-=dv*cos(gap)*.55;r.v=max(0,r.v+.55*dv)}
 }
 }
 }
 }
 if(p.flight){flightStep(dt);return}
 raceEdge(p,activeSpec,dt);
 skills.tick(p,dt);
 if(rally&&stageChoose(before))return;
 let g=gates[checkpoint];
 if(crosses(before,p,g)&&(!cityMode||abs((p.lift||0)-(g.lift||0))<1.9)){
 if(checkpoint===gates.length-1){
  if(mountain){launchCar(p);gate.visible=false}
  else finish();
  return
 }
 checkpoint++;placeGate(gates[checkpoint]);
 if(rally&&checkpoint===splitGate){placeGate(stageGates[1][splitGate],secondGate);secondGate.visible=true}
 tell(rally&&branch<0?(checkpoint===splitGate?'左北右南　穿门选线':'即将分线'):'通过检查点　'+checkpoint+' / '+gates.length,.83)
 }
}
const map=$('map').getContext('2d'),dial=$('dial').getContext('2d');
function mapDraw(){
 let c=map,scale=mountain?1.66:1.12;
 c.clearRect(0,0,500,500);c.save();c.translate(250,250);
 function disc(x,y,r,col){c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=col;c.fill()}
 disc(0,0,221,'#102239ba');c.strokeStyle='#ffffffe0';c.lineWidth=4;c.stroke();c.clip();
 c.save();c.rotate(-p.h);c.scale(scale,scale);c.translate(-p.x,p.s);
 if(campus)paintCampusMap(c);else if(mapId==='coast'){c.beginPath();for(let s=p.s-240;s<=p.s+245;s+=6)c.lineTo(coast(s),-s);
 c.lineTo(-500,-p.s-250);c.lineTo(-500,-p.s+250);c.fillStyle='#259bb790';c.fill()}
 function route(arr,col,w){
 c.beginPath();for(let i=0;i<arr.length;i+=2){let pt=arr[i];c.lineTo(pt.x,-pt.s)}
 c.lineWidth=w;c.strokeStyle=col;c.stroke()
 }
 if(cityMode){
  if(hongkong)hkHarbourMap(c,x=>x,s=>-s);
   if(chongqing)cqWaterMap(c,x=>x,s=>-s,p.x-250,p.x+250);
  for(let a of avenues)route(a,(chongqing||leftTraffic?a.street===5:a.street>=7)?'#51dcee':'#a3b9cc',a===main?14:9);
  if(racing())route(cityEvents[cityEvent].route,'#ffce28',8)
 }else for(let a of roads)route(a,'#fafbff98',a===main?13:7);
 if(rally){
 for(let i of [0,1])if(branch===-1||branch===i)route(stages[i],trailColors[i],8);
 if(branch===-1)route(stages[0].filter(a=>a.x<420),'#ffe346',8);
 }else if(mountain){
 const n=nearest(p.x,p.s);
 route(main.slice(max(0,Math.floor(n.l/3)-2),Math.ceil(n.l/3)+108),'#ffcf1a',9)
 }else if(!cityMode)route(main,'#ffcf1a',8);if(campus)for(let site of landmarks){disc(site.x,-site.s,7,'#fff');disc(site.x,-site.s,5,'#c83f38')}
 let g=gates[checkpoint];
 if(rally&&secondGate.visible){const alt=stageGates[1][splitGate];disc(alt.x,-alt.s,10,trailColors[1])}
 if(gate.visible){disc(g.x,-g.s,11,'white');disc(g.x,-g.s,7,'#f7ae02')}
 if(racing())for(let r of rivals)disc(r.point.x,-r.point.s,7,'#ff6076');
 c.restore();
 c.fillStyle='#fff';c.font='bold 24px Arial';c.textAlign='center';
 c.fillText('N',-188*sin(p.h),-188*cos(p.h)+8);
 c.beginPath();c.moveTo(0,-32);c.lineTo(21,23);c.lineTo(0,13);c.lineTo(-21,23);c.closePath();
 c.lineWidth=7;c.strokeStyle='#122338';c.stroke();c.fillStyle='#5afaff';c.fill();c.restore()
}
function meterDraw(){
 let c=dial,v=Math.round(abs(p.v)*3.6),gear=driveGear(p,activeSpec);
 $('speed').innerHTML='<span>'+'0'.repeat(max(0,3-String(v).length))+'</span>'+v;
 $('gear').textContent=gear;if(typeof handlingHUD==='function')handlingHUD();$('energy').style.width=p.boost*100+'%';
 c.clearRect(0,0,560,520);c.save();c.translate(280,264);
 let g=c.createRadialGradient(0,0,0,0,0,255);g.addColorStop(0,'#0b172eaa');g.addColorStop(.8,'#0b172e66');g.addColorStop(1,'#0b172e00');
 c.fillStyle=g;c.fillRect(-260,-260,520,520);
 let start=Math.PI*.78,sweep=Math.PI*1.44;
 function arc(r,w,col,a,b){c.beginPath();c.strokeStyle=col;c.lineWidth=w;c.arc(0,0,r,start+a*sweep,start+b*sweep);c.stroke()}
 arc(222,9,'#ffffff59',0,1);arc(222,9,'#ff4345',.82,1);
 if(!activeSpec.electric){
  const rev=p.revs||.125;
  arc(201,5,'#ffffff38',0,1);
  arc(201,6,rev>.93?'#ff5847':'#6af6e4',0,rev);
 }
 arc(222,12,p.firing?'#5fffff':'#ffde26',0,min(1,.036+v/346));
 for(let i=0;i<=48;i++)arc(i%4?239:245,i%4?10:22,i>39?'#ff5750':'white',i/48,i/48+.002);
 c.restore()
}
function hud(){
 skillHUD();
 mapDraw();meterDraw();if(campus)showRegion(p);
 const marker=$('marker'),g=gates[checkpoint],d=hypot(g.x-p.x,g.s-p.s);
 let v=pos(g,0,0,6.6).project(camera);
 const near=racing()?(cityMode?cityProgress():nearest(p.x,p.s,true)):null;
 const along=near?.p?g.l-near.l:d;
 // Distant gates can sit behind a mountain or beside an adjacent hairpin.
 // Suppress the floating target until it is on the current approach.
 const far=racing()&&((mountain&&(along>88||22+along<d||d+18<along||along>0&&v.z>1))||along>205||along< -18||d>215);
 marker.hidden=far||(racing()&&(countdown>0||time<.8))||!gate.visible||(d<14&&!racing());
 if(!marker.hidden){
 let away=v.z>1||abs(v.x)>.92;
 marker.style.left=(away?(sin(atan2(g.x-p.x,g.s-p.s)-p.h)>0?91:9):50+v.x*50)+'%';
 marker.style.top=(away?45:clamp(50-v.y*50,skills.feedback?38:22,65))+'%';
 $('gateName').textContent=away?'返回路线':checkpoint===gates.length-1?(mountain?'起飞':'终点'):'检查点';
 $('distance').textContent=Math.round(d)+' m';
 marker.lastElementChild.style.transform='rotate('+(away?(marker.style.left==='91%'?-45:135):45)+'deg)'
 }
 if(racing()){
 let missed=(p.x-g.x)*sin(g.h)+(p.s-g.s)*cos(g.h)>4;
 if(!far&&missed&&d<95){$('gateName').textContent='漏门 · 按 R 复位';marker.hidden=false}
 let lower=checkpoint?gates[checkpoint-1].l:0;
 let {l,p:rp}=near;
 let progress=rp&&l>=lower-5&&l<g.l+12?l:lower;
 let rank=1+rivals.filter(r=>rally?stageProgress(r.route,r.d)>stageProgress(main,progress):r.d>progress).length;
 $('race').innerHTML=(muchen||cityMode&&cityEvents[cityEvent].solo?'计时　':'<b>'+rank+'</b> / '+(rivals.length+1)+'　　')+format(time+penalty)+'<br>检查点　'+checkpoint+' / '+(rally&&branch<0?'待选线':gates.length)+(far&&along>0?'　·　'+Math.round(along)+' m':'');
 $('edgeHint').hidden=!p.scrape||abs(p.v)<2;
 $('flash').textContent=countdown>0?Math.ceil(countdown):time<.72?'GO!':''
 }else{
 $('prompt').hidden=abs(p.v)>1;
 }
}
const trailPositions=new Float32Array(6*660),trailGeo=new THREE.BufferGeometry(),trailAttr=new THREE.BufferAttribute(trailPositions,3);
trailGeo.setAttribute('position',trailAttr);
const marks=new THREE.LineSegments(trailGeo,new THREE.LineBasicMaterial({color:0x100e17,transparent:true,opacity:.67}));
marks.frustumCulled=false;scene.add(marks);
let trace=[],markIndex=0;
function clearTrails(){trace=[];markIndex=0;trailPositions.fill(0);trailAttr.needsUpdate=true}
function effects(dt){
 if(cityMode)cityFrame();
 if(rally)stageDust(dt);
 if(muchen)snowEffects(dt);
 if((p.drift>.22||p.braking&&p.v>23)&&!p.grass){
 let i=0;
 for(let off of [-1.05,-.99,-.93,.93,.99,1.05]){
 let a=pos(p,off,-1.4,.108);
 if(trace[i]){trace[i].toArray(trailPositions,markIndex);a.toArray(trailPositions,markIndex+3);markIndex=(markIndex+6)%trailPositions.length}
 trace[i++]=a
 }
 trailAttr.needsUpdate=true
 }else trace=[];
 for(let r of rotors)r.rotation.z+=dt*.67
}
let electricAudio=false,ctx,master,osc=[],noiseGain,tunnelSend,enabled=false;
function silence(){if(ctx)master.gain.setTargetAtTime(0,ctx.currentTime,.035)}
function sound(){
 if(!ctx){
 ctx=new AudioContext();master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination);
 if(rally||chongqing){
 const echo=ctx.createDelay(.5),repeat=ctx.createGain(),muffle=ctx.createBiquadFilter();
 echo.delayTime.value=.116;repeat.gain.value=.29;muffle.frequency.value=2500;
 tunnelSend=ctx.createGain();tunnelSend.gain.value=0;
 master.connect(tunnelSend).connect(echo).connect(muffle).connect(ctx.destination);
 muffle.connect(repeat).connect(echo)
 }
 const data=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),buffer=data.getChannelData(0);
 for(let i=0;i<buffer.length;i++)buffer[i]=Math.random()*2-1;
 const noise=ctx.createBufferSource();noise.buffer=data;noise.loop=true;
 if(chongqing)cqSoundBank(noise);
 else{
  const filter=ctx.createBiquadFilter();filter.type='bandpass';filter.frequency.value=1340;
  noiseGain=ctx.createGain();noise.connect(filter).connect(noiseGain).connect(master)
 }
 noise.start();
 for(let i=0;i<3;i++){
 let o=ctx.createOscillator(),gain=ctx.createGain();o.type=i?'triangle':'sawtooth';
 gain.gain.value=[.29,.35,.16][i];o.connect(gain);gain.connect(chongqing?cqMix.motor:master);o.start();osc.push(o)
 }
 }
 ctx.resume();enabled=!enabled;$('wave').setAttribute('d',enabled?'M16 8q4 4 0 8M19 5q7 7 0 14':'m16 9 6 6m0-6-6 6');if(!enabled)silence()
}
function audio(){
 if(!enabled||paused)return;
 if(chongqing)return cqAudio(ctx.currentTime,abs(p.v)*3.6);
 let v=abs(p.v)*3.6,rpm=activeSpec.electric?66+v*2.4:activeSpec.rev*(34+122*(p.revs||0)),now=ctx.currentTime;
 if(tunnelSend)tunnelSend.gain.setTargetAtTime(tubeAt(p.x,p.s)?.34:0,now,.09);
 if(electricAudio!==!!activeSpec.electric){
  electricAudio=!!activeSpec.electric;
  osc.forEach((o,i)=>o.type=electricAudio?'sine':i?'triangle':'sawtooth')
 }
 const level=electricAudio?min(1,v/12)*(p.firing?.11:input.gas?.076:.041):input.gas?.17:.091;
 master.gain.setTargetAtTime(level,now,.061);
 noiseGain.gain.setTargetAtTime(p.drift*.91+v*(p.gravel?.003:.0008)+(p.firing?.4:0),now,.05);
 osc.forEach((o,i)=>o.frequency.setTargetAtTime(rpm*[1,2.04,.51][i],now,.08))
}
function changeWeather(){
 if(cityMode&&racing()&&cityEvent===4){tell('暴雨穿城 · 天气固定');return}
 autoSky();
 if(cityMode){setCityWeather([2,0,3,1][cityWeather]);return}
 wetUniforms.rainGloss.value=1-wetUniforms.rainGloss.value;vista.wet=wetUniforms.rainGloss.value;wetFirst=true;
 saveItem(mountain?'cr-mountain-weather':rally?'cr-rally-weather':'cr-weather',wetUniforms.rainGloss.value);
 $('weather').textContent=wetUniforms.rainGloss.value?'雨后　H':'干燥　H';
 tell(wetUniforms.rainGloss.value?'雨后路面':'干燥路面')
 }
 $('weather').textContent=wetUniforms.rainGloss.value?'雨后　H':'干燥　H';$('weather').onclick=changeWeather;
 const controls={KeyQ:"lookLeft",KeyE:"lookRight",KeyW:'gas',ArrowUp:'gas',KeyS:'brake',ArrowDown:'brake',ArrowLeft:'left',KeyA:'left',KeyD:'right',ArrowRight:'right',Space:'slide',ShiftLeft:'boost',ShiftRight:'boost'};
onkeydown=e=>{
 let k=e.code;
 if(controls[k]||k==='Enter')e.preventDefault();
 if(e.repeat)return;
 if(k==='Escape'||k==='KeyP'){if(paused)resume();else menu();return}
 if(k==='Enter'&&(!racing()||paused)){begin(true);return}
 if(k==='KeyM')sound();
 if(paused)return;
 if(k==='KeyY'){ghost.toggle();return}
 if(k==='KeyN'){toggleDayNight();return}
 if(k==='KeyH'){changeWeather();return}
 if(chongqing && k==='KeyI'){cqToggle();return}
 if(k==='KeyC'){camMode=(camMode+1)%4;view(0,true)}
 if(k==='KeyR')recover();
 if(k==='KeyZ'||k==='KeyX')requestShift(k==='KeyX'?1:-1);
 if(controls[k])input[controls[k]]=1
};
onkeyup=e=>{if(controls[e.code])input[controls[e.code]]=0};
onblur=()=>{clearKeys();if(!paused&&(racing()||abs(p.v)>1))menu()};
$('pause').onclick=menu;$('sound').onclick=sound;$('resume').onclick=resume;$('start').onclick=$('go').onclick=()=>begin(true);$('free').onclick=()=>begin(false);
for(let [i,c] of paintColors.entries()){
 let btn=document.createElement('button');$('colors').append(btn);btn.style.background='#'+color(c).getHexString();btn.ariaLabel=['红色','金黄','蓝色','银白','紫色'][i];
 btn.onclick=()=>{player.paint.color.setHex(c);saveItem("cr-paint-"+activeSpec.id,c);for(let b of $('colors').children)b.classList.toggle('active',btn===b);btn.blur()};
 if(selectedPaint(activeSpec)===c)btn.classList.add("active")
}
for(let b of document.querySelectorAll('[data-control]')){
 let key=b.dataset.control;
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);input[key]=1;b.classList.add('pressed')};
 b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>{input[key]=0;b.classList.remove('pressed')}
}
oncontextmenu=e=>e.preventDefault();
let previous=performance.now(),accum=0;
function draw(dt){
 pose(player,p,dt);ghost.display();
 if(racing())for(let r of rivals){r.model.root.visible=!r.done&&(cityMode?cityCarVisible(r.point,290):hypot(r.point.x-p.x,r.point.s-p.s)<290);if(r.model.root.visible){pose(r.model,r.point,dt);if(r.point.flight)poseFlight(r.model,r.point)}}
 if(p.flight){
  $('hud').classList.add('flying');
  poseFlight(player,p);flightView();audio();presentFrame(dt);return
 }
 effects(dt);view(dt);
 weatherStep(dt);
 if(cityMode||vista.rain||stormFx)stormFrame(dt);
 if(rally||cityMode)updateDetail(player.root.position);
 if(rally)tunnelLighting();
 lightStep();refreshLightField();
 if(!cqQuiet || racing())hud();
 if(mountain)mountainHUD();
 if(rally)stageHUD();
 audio();
 if(campus)renderLake();
 updatePavement();
 if(chongqing)cqFrame(dt);
 presentFrame(dt)
}
function frame(now){
 requestAnimationFrame(frame);
 let dt=clamp((now-previous)*.001,0,.12);previous=now;
 if(paused)return;
 accum+=dt;
 while(accum>=step&&!paused){logic(step);accum-=step}
 draw(dt)
}
const edgeHint=document.createElement('div');edgeHint.id='edgeHint';edgeHint.hidden=true;edgeHint.textContent='擦边减速';$('hud').append(edgeHint);
if(mountain)setupMountain();
if(cityMode){
 document.title='COAST RUSH · '+activeMap.title;
 $('go').childNodes[1].textContent=' 开始'+raceName+' ';
 $('start').textContent='开始'+raceName
}
if(bridgePreview)cityEvent=cityEvents.findIndex(e=>e.solo);
if(rally)setupRally();if(campus)$("go").childNodes[1].textContent=" 开始燕园赛 ";begin(false);
// Only reposition the initial free drive. Enter and race restarts still use the grid.
if(bridgePreview){Object.assign(p,sample(0,cityEvents[cityEvent].route,1.8));view(0,true)}
if(mapId==='rally'&&new URLSearchParams(location.search).get('preview')==='songyun'){
 setBranch(0);p=driver(9000);view(0,true);
 tell('松云垭口 · 南线 9.00 km',2)
}
document.addEventListener('DOMContentLoaded',()=>{
 if($('loadStatus').dataset.failed)return;
 $('loadStatus').textContent='正在绘制'+activeMap.title+'…';
 requestAnimationFrame(()=>{
  draw(0);
  previous=performance.now();
  $('loading').remove();
  window.removeEventListener('error',showLoadError,true);
  requestAnimationFrame(frame)
 })
},{once:true});







