'use strict';
// A climb made of tangent straights and smooth angular sweeps.
// Each entry in turns is one designed bend, independent of checkpoint spacing.
const skyJump={ramp:260,distance:160,slope:.49,gravity:9.81};
function mountainRoad(){
 const turns=[],points=[[0,0]], pi=Math.PI;
 let x=0,s=0,l=0,h=pi/2;
 function run(length,angle=0,hairpin=false){
  if(angle)turns.push({id:turns.length+1,start:l,end:l+length,angle,hairpin});
  const n=Math.ceil(length/2.5),step=length/n;
  for(let i=0;i<n;i++){
   let t=(i+.5)/n;
   let theta=h+angle*(t-(hairpin?.14:1)*sin(TAU*t)/TAU);
   x+=step*sin(theta);s+=step*cos(theta);l+=step;
   points.push([x,s])
  }
  h+=angle
 }
 // Alternating shelves, with a different rhythm on the forest and summit sections.
 const shelves=[
 // length, pairs of bends, amplitude, following hairpin radius
 [470,2,.41,50],[340,2,.52,41],[310,1,.47,37],[485,2,.48,58],
 [550,3,.59,51],[428,2,.43,42],[325,2,.54,41],[300,1,.55,39],
 [468,2,.46,54],[540,3,.46,53],[448,2,.45,44],[370,2,.49,40],
 [315,1,.51,50],[451,2,.65,49],[524,3,.59,58],[406,2,.59,39],
 [356,2,.57,38],[333,2,.49,47],[454,2,.54,52],[530,2,.42,0]];
 run(78);
 shelves.forEach(([span,pairs,amp,r],i)=>{
  const dir=i%2?-1:1;
  run(22);
  const width=(span-44-10*(pairs-1))/pairs;
  for(let j=0;j<pairs;j++){
   let a=amp*(j%2?1:-1)*dir*(1+.15*sin(i*3+j*4));
   let ratio=.5+.075*sin(i+2*j);
   run(width*ratio,a);run(width*(1-ratio),-a);
   if(j<pairs-1)run(10)
  }
  run(22);
  if(r)run(pi*r,-dir*pi,true)
 });
 run(130);
 const k=10770/l;
 if(turns.length!==99)throw Error('Check Tianmen turn count');
 for(const t of turns){t.start*=k;t.end*=k;t.mid=(t.start+t.end)/2}
 const path=points.map(([x,s])=>[k*x,k*s]);
 const end=path.at(-1);
 for(let d=2;d<=skyJump.ramp;d+=2)path.push([end[0]-d,end[1]]);
 const a=road(path,false,10.3);
 a.climb=a.len-skyJump.ramp;
 a.turns=turns;
 for(let j=0;j<a.length;j++){
  let sweep=abs(delta(a[min(a.length-1,j+9)].h-a[max(0,j-9)].h));
  a[j].w=10.3+clamp((sweep-.27)*1.65,0,1.65)
 }
 return a
}
function mountainZ(l){
 // Match the grade of the last straight, then gradually raise the nose.
 if(l>main.climb){
  const d=l-main.climb;
  return 1300+.135*d+(skyJump.slope-.135)*d*d/(2*skyJump.ramp)
 }
 const u=clamp(l/main.climb,0,1);
 return 200+1100*u+6*sin(8*TAU*u)+2.6*sin(3*TAU*u)
}
function mountainSurface(x,s){
 const n=nearest(x,s);
 if(n.p)return mountainZ(n.l);
 return 200+1100*clamp(s/main.at(-1).s,0,1)
}
function mountainGates(){
 const points=[];
 for(let i=1;i<=16;i++){
  const aim=i*main.climb/17;
  let best=Infinity,d=aim;
  for(let l=aim-148;l<=aim+148;l+=4){
   const q=sample(l),a=sample(l-29),b=sample(l+29);
   const cost=abs(l-aim)*.001+abs(delta(q.h-a.h))+abs(delta(q.h-b.h));
   if(cost<best){best=cost;d=l}
  }
  points.push(sample(d))
 }
 points.push(sample(main.len));return points
}

function setupMountain(){
 const cue=document.createElement('div');cue.id='roadbook';$('hud').append(cue);
 document.title='COAST RUSH · 天门山 99 道弯';
 $('go').childNodes[1].textContent=' 开始天门山爬坡赛 ';
 $('start').textContent='开始天门山爬坡赛'
}
function mountainHUD(){
 const n=nearest(p.x,p.s),d=n.l;
 const t=main.turns.find(q=>d<q.end);
 const area=d<2950?'山麓竹海':d<6050?'绝壁长廊':d<9350?'云间回旋':'天门洞';
 $('info').textContent='天门山　'+(d/1000).toFixed(2)+' / 11.19 KM';
 $('region').textContent=area+'　·　第 '+(t?t.id:99)+' / 99 弯　·　海拔 '+Math.round(mountainZ(d))+' m';
 const cue=$('roadbook');cue.hidden=countdown>0||finished||(!racing()&&d<40);
 if(!racing())$('edgeHint').hidden=!p.scrape||abs(p.v)<2;
 if(!t)cue.textContent=d<main.climb?'跳台入口　'+Math.ceil(main.climb-d)+' m':'冲坡加速　/　距起飞 '+Math.ceil(L-d)+' m';
 else if(!racing()&&abs(p.v)<1)cue.textContent='通天大道　/　飞跃天门洞　/　Tab 分段试驾';
 else{
  const next=main.turns[t.id],target=next?.hairpin&&next.start-d<100?next:t;
  const dist=Math.ceil(target.start-d);
  cue.textContent=(target.angle>0?'↱　右':'↰　左')+(target.hairpin?'发卡弯 · 减速':'弯')+'　'+(dist>0?dist+' m':'入弯')
 }
 if(cos(p.h-sample(d).h)<-.5&&p.v>3)cue.textContent='逆向行驶　/　R 复位';
 if(racing()&&gates[checkpoint].l<d-6)cue.textContent='错过检查门　/　R 复位'
}
function mountainMap(){
 const c=$('overview').getContext('2d');c.save();
 c.fillStyle='#10272c';c.fillRect(0,0,900,900);
 for(let i=0;i<135;i++){
  c.beginPath();for(let x=0;x<=900;x+=6)c.lineTo(x,i*8+32*sin(.013*x+.09*i)+18*sin(.021*x-.06*i)+5*cos(.055*x+.25*i));
  c.strokeStyle='#92dec518';c.lineWidth=1.2;c.stroke()
 }
 const X=q=>204+q.x*.48,Y=q=>829-q.s*.396;
 const label=(txt,x,y,size,col='white')=>{
  c.fillStyle=col;c.font='bold '+size+'px Arial, Microsoft YaHei';c.fillText(txt,x,y)
 };
 const dot=(q,r,col)=>{c.beginPath();c.arc(X(q),Y(q),r,0,TAU);c.fillStyle=col;c.fill()};
 const l=p.flight?L:nearest(p.x,p.s).l;
 for(const [stroke,width,limit] of [['#08151d',14,L],['#ffda28',6,L],['#3befe1',6,l]]){
  c.beginPath();for(const q of main){if(q.l>limit)break;c.lineTo(X(q),Y(q))}
  c.lineCap=c.lineJoin='round';c.lineWidth=width;c.strokeStyle=stroke;c.stroke()
 }
 for(const q of gates)dot(q,4.5,'#fff');
 for(const t of main.turns)if(t.hairpin){
  const q=sample(t.mid);label(t.id,X(q)+(t.angle>0?-32:10),Y(q)+6,17,'#ffe684')
 }
 const end=main.at(-1),exit={x:end.x-skyJump.distance,s:end.s};
 c.beginPath();c.moveTo(X(end),Y(end));c.lineTo(X(exit),Y(exit));c.strokeStyle='#f7f8ff';c.setLineDash([5,5]);c.stroke();c.setLineDash([]);
 label('飞跃终点  /  天门洞',25,42,22);label('起点  /  山麓',186,875,22);
 dot(exit,9,'white');dot(p,13,'#0b1b24');dot(p,9,'#47fff2');
 label('TIANMEN',580,118,46,'#ffda28');label('天门山  /  通天大道',580,165,24);
 for(const [i,[k,v]] of [['全程','11.19 km'],['起飞海拔','1,381 m'],['连续弯道','99 弯'],['发卡弯','19 处'],['检查门','17 道']].entries()){
  label(k,580,265+i*94,20,'#a5c5c8');label(v,580,306+i*94,34)
 }
 label('白点　检查门',580,754,19);label('青色　当前位置与进度',580,791,19,'#47fff2');
 label('数字　发卡弯编号',580,828,19,'#ffe684');
 c.restore()
}

// The gate on the lip releases the car. The timer stops only in clear air
// beyond the rear wall. Use the same takeoff and gravity for AI and player.
function launchCar(car){
 const speed=clamp(car.v,51,96);
 const vx=speed/Math.hypot(1,skyJump.slope);
 car.flight={vx,t:0,y:mountainZ(L),pitch:Math.atan(skyJump.slope),distance:0,hold:0};
 car.x=main.at(-1).x;car.h=-Math.PI/2;car.side=car.steer=car.drift=0;
 car.firing=car.braking=false;car.v=speed
}
function flyCar(car,dt){
 const f=car.flight;
 f.t=min(skyJump.distance/f.vx,f.t+dt);
 f.distance=min(skyJump.distance,f.t*f.vx);
 car.x=main.at(-1).x-f.distance;
 f.y=mountainZ(L)+f.distance*skyJump.slope-.5*skyJump.gravity*f.t*f.t;
 const vy=f.vx*skyJump.slope-skyJump.gravity*f.t;
 car.v=hypot(f.vx,vy);
 f.pitch=Math.atan2(vy,f.vx);
 return f.t>=skyJump.distance/f.vx
}
function flightStep(dt){
 const f=p.flight;
 if(f.cleared){
  f.hold+=dt;
  if(f.hold>=1.35)finish();
  return
 }
 if(racing())time+=dt;
 if(flyCar(p,dt))f.cleared=true
}
function poseFlight(model,car){
 const f=car.flight;
 if(!f)return;
 model.root.position.y=f.y+.094;
 model.root.rotation.set(f.pitch,Math.PI/2,0,'YXZ');
 model.driverHead.visible=true;model.glass.opacity=.87
}
function flightView(){
 const f=p.flight,root=player.root.position;
 const out=f.distance>117;
 const zoom=f.cleared?Math.min(1,f.hold/1.35):0;
 const target=root.clone();
 if(out){
  // The reverse angle only starts once the camera can no longer hit the rock.
  camera.position.copy(root).add(new V(-10-zoom*3,-.8+zoom*.9,1.6+zoom*2.4));
  target.y+=1.05;camera.fov=51
 }else{
  camera.position.copy(root).add(new V(10,2.7-9*sin(f.pitch),1.2));
  target.y+=1.2;camera.fov=62
 }
 camera.lookAt(target);camera.updateProjectionMatrix();camera.updateMatrixWorld();sky.position.copy(camera.position);
 $('marker').hidden=$('edgeHint').hidden=$('prompt').hidden=true;
 $('flash').textContent='';$('message').textContent='';
 $('info').textContent='飞跃天门洞　/　'+((L+f.distance)/1000).toFixed(2)+' KM';
 $('region').textContent='飞行 '+Math.round(f.distance)+' m　·　海拔 '+Math.round(f.y)+' m';
 $('race').textContent=racing()?format(time+penalty):'分段试驾';
 const cue=$('roadbook');cue.hidden=false;cue.textContent=f.cleared?'飞跃成功　 /　 160 m':'腾空　 /　 距终点 '+Math.ceil(skyJump.distance-f.distance)+' m';
 meterDraw()
}
