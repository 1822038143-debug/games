'use strict';
const stageName=i=>i===1?'北线':'南线',lineKey=i=>(muchen?'muchen100-stage-v2-':'cr-ridge-pass-')+(i?'north':'south');
let secondGate,dustCloud;
const lineBanners=rally?trailColors.map((col,i)=>basic(0xffffff,{map:texture(128,768,(c,w,h)=>{
 c.fillStyle=col;c.fillRect(0,0,w,h);c.fillStyle='#0a1a28';c.fillRect(0,0,w,66);
 c.translate(86,711);c.rotate(-Math.PI/2);c.font='900 68px Microsoft YaHei';
 c.fillText(i?'北线   NORTH':'南线   SOUTH',0,0)
})})):[];
function stageStart(){
 setBranch(-1);
 if(!secondGate){secondGate=gate.clone();scene.add(secondGate)}
 secondGate.visible=false;
 if(dustCloud){dustCloud.forEach(a=>a.visible=false)}
}
function stageChoose(before){
 if(checkpoint!==splitGate)return false;
 for(let i of [0,1]){
 const g=stageGates[i][splitGate];
 if(!crosses(before,p,g))continue;
 setBranch(i);secondGate.visible=false;
 if(muchen)best=Number(savedItem(lineKey(i),0));
 $('info').textContent=(muchen?'沐尘100 · ':'云岭 · ')+stageName(i)+'  /  '+stageKm(i)+' KM';
 tell(stageName(i)+(i?'　砂石山道 · 提前制动':'　柏油公路 · 高速弯'),2);
 checkpoint++;placeGate(gates[checkpoint]);return true
 }
 return true
}
function stageFinish(){
 if(!muchen){
  const key=lineKey(branch),pb=Number(savedItem(key,0)),t=time+penalty;
  if(!pb||t<pb)saveItem(key,t);
  $('result').innerHTML+='<br>'+stageName(branch)+'最佳　'+format(!pb||t<pb?t:pb)
 }
 $('start').textContent='重新出发 · 可改线'
}
function stageHUD(){
 const n=nearest(p.x,p.s),choice=racing()&&checkpoint===splitGate;
 const surface=p.grass?'路肩':p.gravel?'砂石':'柏油';
 let msg='';
 if(choice&&p.x>=420)msg='穿过任一分线门';
 else if(p.x<420)msg='距分岔 '+Math.ceil(420-p.x)+' m　 /　左北右南';
 else if(p.x<mergeX)msg=(muchen?(p.s>0?'北线 · 雪岭':'南线 · 九连弯'):(p.s>0?'北线 · 碎石岭':'南线 · 松林谷'))+'　/　'+surface;
 else msg='风口戈壁　/　终点直道';
 const road=n.p?stages[n.p.id]:null;
 const mountain=road&&climbAt(road,n.l);
 if(mountain){
 const slope=Math.round(100*stageGrade(road,n.l));
 msg=(muchen&&road.north&&!snowy(p.x,p.s)?'北线山道':mountain.name)+'　·　'+(slope>0?'上坡 '+slope+'%':slope<0?'下坡 '+(-slope)+'%':'平坡')+'　/　海拔 '+Math.round(3180+ground(p.x,p.s))+' m'
 }
 const bore=tubeAt(p.x,p.s);
 const approach=tunnels.find(t=>t.from>p.x&&t.from-p.x<245&&(t.route===2||t.route===(p.s>0?1:0)));
 if(racing()&&branch>=0&&n.p){
 const progress=nearest(p.x,p.s,true);
 if(progress.p)$('info').textContent=(muchen?'沐尘100 · ':'云岭 · ')+stageName(branch)+'  /  '+(progress.l/1000).toFixed(2)+' / '+stageKm(branch)+' KM'
 }
 if(bore)msg=bore.name+'隧道　/　距出口 '+Math.ceil(bore.to-p.x)+' m';
 else if(approach)msg=approach.name+'隧道　/　前方 '+Math.ceil(approach.from-p.x)+' m';
 $('region').textContent=msg;
 const cue=$('roadbook');
 cue.hidden=racing()&&(finished||countdown>0);
 if((p.x<475&&p.x>202&&branch<0)||choice){
 cue.hidden=false;cue.className='fork';
 cue.innerHTML='<span>↖　北线 · 砂石　'+stageKm(1)+' km</span><span>南线 · 柏油　'+stageKm(0)+' km　↗</span>';
 if(choice&&p.x>497){cue.className='';cue.textContent='错过分线门　按 R 返回岔口'}
 if(choice)$('marker').hidden=true;
 }else if(!racing()&&abs(p.v)<1&&p.x<202){
 cue.className='';cue.textContent='共同发车　 /　 岔口自由选线　 /　 戈壁汇合'
 }else if(n.p){
 const arr=stages[n.p.id],d=n.l,remain=arr.len-d;
 let note='';
 if(p.x>mergeX-230&&p.x<mergeX)note='两线汇合　'+Math.ceil(arr.merge-d)+' m';
 else if(p.x>=mergeX&&remain>160)note='终点　'+Math.ceil(remain)+' m';
 else if(p.x>475){
 for(let i=0;i<210;i+=12){
 let turn=delta(sample(d+i+58,arr).h-sample(d+i,arr).h);
 if(abs(turn)>.31){
 let sweep=abs(delta(sample(d+i+129,arr).h-sample(d+i,arr).h));
 note=(turn>0?'↱　右':'↰　左')+(sweep>1.28?'发卡弯 · 减速':abs(turn)>.59?'急弯':'弯')+'　'+(i?i+' m':'入弯');break}
 }
 }
 cue.className='';cue.textContent=note;cue.hidden=cue.hidden||!note
 }else cue.hidden=true
}
function stageDust(dt){
 if(!dustCloud){
 const tex=texture(64,64,c=>{let g=c.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#fff');g.addColorStop(1,'#fff0');c.fillStyle=g;c.fillRect(0,0,64,64)});
 dustCloud=Array.from({length:64},()=>{let o=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,color:0xf5c897,depthWrite:false,transparent:true}));scene.add(o);o.visible=false;return o})
 }
 for(let o of dustCloud)if(o.visible){
 o.material.opacity-=dt*.38;o.scale.addScalar(dt*3.9);o.position.y+=dt*.76;
 if(o.material.opacity<=0)o.visible=false
 }
 const cars=[p];if(racing())for(let r of rivals)if(r.model.root.visible)cars.push(r.point);
 for(let car of cars){
 if(car.v<7||!(car===p?car.gravel:gravelAt(car.x,car.s)))continue;
 for(let j of [-1,1]){
 let o=dustCloud.find(q=>!q.visible);if(!o)break;
 o.visible=true;o.material.opacity=.27;o.position.copy(pos(car,j*rand(.55,1.3),-2.23,.34));o.scale.setScalar(1.6)
 }
 }
}
function setupRally(){
 let cue=document.createElement('div');cue.id='roadbook';$('hud').append(cue);
 document.title='COAST RUSH · '+raceName;
 $('go').childNodes[1].textContent=' 开始'+raceName+(muchen?' 计时赛 ':' ');
 $('start').textContent='开始'+raceName
}
