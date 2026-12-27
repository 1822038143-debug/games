'use strict';
const seasons=[
 {name:'春',fog:0xc9d5c7,sun:0xfff0d5,tint:0xf1ffef},
 {name:'夏',fog:scene.fog.color.getHex(),sun:0xffead3,tint:0xffffff},
 {name:'秋',fog:0xd2b995,sun:0xffd5a0,tint:0xffe0b4},
 {name:'冬',fog:0xb9c8d4,sun:0xd7e7ff,tint:0xdbeaff}
];
let seasonIndex=1,nightMode=cityMode;
function applyEnvironment(){
 const season=seasons[seasonIndex];
 scene.fog.color.setHex(nightMode?(cityMode?0x131c36:0x101a2b):season.fog);
 if(cityMode){
  cityLight.value=+nightMode;
  streetBulbs.color.setHex(nightMode?0xffffff:0x626d7c);
  streetHalos.visible=nightMode
 }
 environmentTint.value.setHex(nightMode?0x465c86:season.tint);
 environmentHemisphere.color.setHex(nightMode?0x536887:(seasonIndex===3?0xdce9ff:0xfffaff));
 environmentHemisphere.groundColor.setHex(nightMode?0x182131:(seasonIndex===3?0x8998a8:0xc3a596));
 environmentHemisphere.intensity=nightMode?.65:1.63;
 sunlight.color.setHex(nightMode?0x7898ce:season.sun);
 sunlight.intensity=nightMode?.7:2.22;
 lastProbe.setScalar(1e6);wetFirst=true;
 document.getElementById('environment').textContent=season.name+'季 · '+(nightMode?'夜':'昼')
}
function toggleDayNight(){
 if(cityMode&&racing()&&cityEvent===4){tell('暴雨穿城 · 天气固定');return}
 const next=!nightMode;autoSky();
 if(cityMode){setCityWeather(next?1:0);return}
 nightMode=next;vista.baseNight=nightMode;applyEnvironment();tell(nightMode?'夜间驾驶':'日间驾驶')
}
document.getElementById('environment').onclick=e=>{
 if(e.shiftKey)return toggleDayNight();
 seasonIndex=(seasonIndex+1)%seasons.length;
 applyEnvironment();tell('切换到'+seasons[seasonIndex].name+'季')
};
applyEnvironment();initSky();

const snowFx=muchen?(()=>{
 const geo=new THREE.BufferGeometry(),points=new Float32Array(220*3);
 for(let i=0;i<220;i++){points[i*3]=(Math.random()-.5)*150;points[i*3+1]=4+Math.random()*34;points[i*3+2]=(Math.random()-.5)*220}
 geo.setAttribute('position',new THREE.BufferAttribute(points,3));
 const flakes=new THREE.Points(geo,new THREE.PointsMaterial({color:0xf5fbff,size:.62,transparent:true,opacity:.72,depthWrite:false,sizeAttenuation:true}));
 flakes.frustumCulled=false;scene.add(flakes);return {flakes,points,geo}
})():null;
function snowEffects(dt){
 if(!snowFx)return;
 const {flakes,points,geo}=snowFx;
 flakes.visible=snowy(p.x,p.s);
 if(!flakes.visible)return;
 flakes.position.set(p.x,ground(p.x,p.s),-p.s);
 for(let i=0;i<points.length;i+=3){
  points[i]+=.8*dt;points[i+1]-=(3.2+(i%7)*.19)*dt;points[i+2]+=.45*dt;
  if(points[i+1]<0)points[i+1]+=38;
  if(points[i]>75)points[i]-=150;
  if(points[i+2]>110)points[i+2]-=220
 }
 geo.attributes.position.needsUpdate=true
}
