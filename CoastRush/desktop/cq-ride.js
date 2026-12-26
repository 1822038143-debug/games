'use strict';
// Chongqing uses the existing road, traffic and vehicle transforms for every view.
const cqDemo = chongqing && (stormStart || new URLSearchParams(location.search).get('preview') === 'storm');
let cqQuiet = false;
let cqCovered = false;
let cqAdapt = 0;
let cqMirror;
let cqNextMirror = 0;

function cqCamera(spot, target, body) {
 const turn = body.roll;
 const pitch = body.pitch;
 const right = cos(p.h), north = -sin(p.h);
 if (camMode === 3) {
  // The head lags behind the cabin under lateral load and moves forward on braking.
  const dx = -right * turn * .42 - sin(p.h) * pitch;
  const dz = north * turn * .42 + cos(p.h) * pitch;
  spot.x += dx; target.x += dx;
  spot.z += dz; target.z += dz;
  spot.y += body.heave + .12 * pitch;
  target.y += pitch * 7;
 } else if (camMode < 2) {
  target.x += right * turn * 14;
  target.z -= north * turn * 14;
  spot.y += pitch * 3 + body.heave;
 }
}

// A small reverse view mapped to the SU7's driver-side mirror, at most 12 Hz.
// Use the same scene, excluding the player, to avoid a recursive texture read.
function cqRearView() {
 if (camMode !== 3 || player.spec.id !== 'su7-ultra') return;
 if (!cqMirror) {
  const target = new THREE.WebGLRenderTarget(224,96);
  const rear = new THREE.PerspectiveCamera(32,224/96,.25,370);
  target.texture.repeat.x = -1;
  target.texture.offset.x = 1;
  const pane = mesh(new THREE.PlaneGeometry(.145,.062),basic(0xffffff,{map:target.texture}),player.shell);
  pane.position.set(-1.058,.962,-.624);
  cqMirror = {target,rear};
 }
 if (time < cqNextMirror && cqNextMirror - time < .09) return;
 cqNextMirror = time + 1/12;
 const {rear,target} = cqMirror;
 rear.position.copy(player.root.localToWorld(new V(-1.09,1,-.64)));
 rear.lookAt(player.root.localToWorld(new V(-2.7,.78,22)));
 player.root.visible = false;
 sky.position.copy(rear.position);
 renderer.setRenderTarget(target);
 renderer.render(scene,rear);
 renderer.setRenderTarget(null);
 sky.position.copy(camera.position);
 player.root.visible = true;
}

function cqFrame(dt) {
 const immersed = cqQuiet && !racing();
 $('hud').classList.toggle('cqQuiet', immersed);
 $('hud').classList.toggle('cqCockpit', camMode===3);
 const toggle=$('cqToggle');
 if(toggle){
  toggle.hidden=racing();
  const label=immersed?'恢复界面　I':'隐藏仪表　I';
  if(toggle.textContent!==label)toggle.textContent=label
 }
 cqAdapt = mix(cqAdapt, +cqCovered, 1-exp(-dt*3.6));
 // Dark adaptation builds inside the tunnel and fades after the exit.
 const exposure = cqAdapt * (cqCovered ? .12 : .32);
 renderer.domElement.style.filter = exposure > .006 ? 'brightness('+(1+exposure).toFixed(3)+')' : '';
 cqRearView();
}

function cqControls() {
 const hud = $('hud');
 hud.classList.add('cqDrive');
 $('routes').textContent='换地图　Tab';
 const hint = document.createElement('div');
 hint.id = 'cqHint';
 hint.textContent='WASD 驾驶　空格 漂移　Shift 加速　C 视角　M 音效　R 复位';
 hud.append(hint);
 const button = document.createElement('button');
 button.id = 'cqToggle';
 button.textContent = '隐藏仪表　I';
 button.onclick = () => {button.blur();cqToggle()};
 $('sound').before(button);
 document.querySelector('.guide').append(document.createElement('br'),'I 隐藏仪表 / 恢复界面');
 if (cqDemo) {
  activeIndex = fleet.findIndex(spec=>spec.id==='su7-ultra');
  assignGrid();
  begin(false);
  setCityWeather(3,false);
  camMode=3;
  view(0,true)
 }
}
function cqToggle() {
 if (racing()) {
  tell('自由驾驶时可隐藏仪表');
  return
 }
 cqQuiet = !cqQuiet;
 draw(0);
}

// Project the two closest visible tail lights and the player's own pair.
function cqTailLights() {
 const lights = cqLamps.value;
 const set = (light,car) => light.set(car.x,-car.s,sin(car.h),-cos(car.h));
 set(lights[0],p);
 lights[1].set(0,0,0,0);
 lights[2].set(0,0,0,0);
 let first = 85*85, second = first;
 for (const vehicle of racing() ? rivals : traffic) {
  const car = vehicle.point || vehicle.q;
  if (vehicle.done || abs((car.lift||0)-(p.lift||0))>2) continue;
  const x=car.x-p.x, z=car.s-p.s;
  const distance = x*x+z*z;
  if (distance>=second || x*sin(car.h)+z*cos(car.h)<0) continue;
  if (distance<first) {
   second=first;
   first=distance;
   lights[2].copy(lights[1]);
   set(lights[1],car)
  } else {
   second=distance;
   set(lights[2],car)
  }
 }
}

// Separate powertrain, wind and tyre channels keep rain audible at a standstill.
let cqMix;
function cqSoundBank(noise) {
 function layer(type,frequency,q) {
  const filter=ctx.createBiquadFilter(), volume=ctx.createGain();
  filter.type=type;
  filter.frequency.value=frequency;
  filter.Q.value=q;
  volume.gain.value=0;
  noise.connect(filter).connect(volume).connect(master);
  return volume.gain
 }
 const motor=ctx.createGain(), cabin=ctx.createBiquadFilter();
 cabin.type='lowpass';
 motor.connect(cabin).connect(master);
 cqMix={
  motor,cabin,wind:layer('lowpass',440,.6),road:layer('bandpass',710,.7),
  scrub:layer('bandpass',2300,2.3),blade:layer('bandpass',390,1.7),
  joint:layer('lowpass',150,1.4)
 };
}

function cqAudio(now,kmh) {
 const body=p.chassis;
 const cabin=camMode===3;
 const velocity=min(1,kmh/230);
 const rolling=min(1,kmh/28);
 const water=cityWeather>=2 && !cqCovered;
 const load=body?.load||0;
 const update=(param,value,delay=.065)=>param.setTargetAtTime(value,now,delay);
 const bank=cqMix;
 update(master.gain,.17);
 update(bank.cabin.frequency,cabin?1100:5100);
 update(tunnelSend.gain,cqCovered?.54:0,.12);
 update(bank.wind,velocity*velocity*(cabin?.3:.73));
 update(bank.road,rolling*(.09+.17*velocity+(water?.24:0)));
 update(bank.scrub,rolling*max(p.drift,body?.slip||0)*.55);
 update(bank.joint,Math.min(1,abs(body?.heaveRate||0)*9),.014);
 const wiping=cabin && cityWeather===3 && !cqCovered;
 update(bank.blade,wiping?.16*abs(sin(rainTime.value*6.7)):0,.025);
 const gear=Number(gearAt(kmh))||1;
 const fraction=kmh/(activeSpec.limit/activeSpec.gears*1.07);
 const engine=activeSpec.rev*(36+min(65,kmh*1.13)+64*(fraction-gear+1));
 const electric=activeSpec.electric;
 const hz=electric?76+kmh*2.9:engine;
 const level=electric?rolling*(.12+.21*abs(load)+.1*(p.regen||0)):.45+.42*max(0,load);
 update(bank.motor.gain,level);
 osc.forEach((tone,i)=>{
  tone.type=electric?'sine':i?'triangle':'sawtooth';
  const ratio=electric?[1,2.02,3.01]:[1,2.04,.51];
  update(tone.frequency,hz*ratio[i],.045)
 });
}

// Local, heading-up road display. Cache the reading between 10 Hz updates.
function cqDashboard(ctx,car,speed,level,state) {
 ctx.fillStyle='#061322';
 ctx.fillRect(0,0,512,256);
 ctx.fillStyle='#b0cadc';
 ctx.font='bold 19px Arial';
 ctx.fillText('SU7   /   ULTRA',58,39);
 ctx.font='bold 76px Arial';
 ctx.fillStyle='#f3fbff';
 ctx.fillText(speed,57,131,130);
 ctx.fillStyle='#92b0c8';
 ctx.font='bold 20px Arial';
 ctx.fillText('km/h',192,134);
 const accent=car.firing?'#ffce45':'#61f4d7';
 ctx.fillStyle=accent;
 ctx.fillText(car.v<0?'REVERSE':state,91,188,88);
 ctx.fillText(level+'%',188,188);
 ctx.fillStyle='#243951';
 ctx.fillRect(96,207,141,6);
 ctx.fillStyle=accent;
 ctx.fillRect(96,207,1.41*level,6);
 ctx.save();
 ctx.beginPath();ctx.rect(263,0,249,256);ctx.clip();
 ctx.fillStyle='#0f2435';ctx.fillRect(263,0,249,256);
 ctx.translate(386,155);ctx.rotate(-car.h);ctx.scale(.25,.25);
 for(let i=0;i<4;i+=2){
  ctx.beginPath();
  for(let x=car.x-880;x<=car.x+880;x+=40)ctx.lineTo(x-car.x,car.s-cqBanks(x)[i]);
  for(let x=car.x+880;x>=car.x-880;x-=40)ctx.lineTo(x-car.x,car.s-cqBanks(x)[i+1]);
  ctx.fillStyle='#184665';ctx.fill()
 }
 for(const road of avenues) {
  ctx.beginPath();
  for(let i=0;i<road.length;i+=5){
   const q=road[i];
   if(abs(q.x-car.x)>840 || abs(q.s-car.s)>840)continue;
   ctx.moveTo(q.x-car.x,car.s-q.s);
   const next=road[min(road.length-1,i+5)];
   ctx.lineTo(next.x-car.x,car.s-next.s)
  }
  ctx.lineCap='round';
  ctx.lineWidth=road.street===car.street?32:14;
  ctx.strokeStyle=road.street===car.street?'#53ded5':'#547698';
  ctx.stroke()
 }
 ctx.restore();
 ctx.fillStyle='white';ctx.strokeStyle='#06324a';ctx.lineWidth=3;
 ctx.beginPath();ctx.moveTo(386,135);ctx.lineTo(401,169);ctx.lineTo(386,164);ctx.lineTo(371,169);ctx.closePath();
 ctx.fill();ctx.stroke();
 ctx.fillStyle='#081c2eee';ctx.fillRect(263,0,249,52);
 ctx.fillStyle='#cff9ff';ctx.font='bold 19px sans-serif';
 ctx.fillText(cqRegion(car)||'重庆',280,34,218)
}
