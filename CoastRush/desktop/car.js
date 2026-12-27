'use strict';
const paintColors=[0xe70d0e,0xffae09,0x1bb6e6,0xebeef5,0x863cff];
const autoPaint=color=>new THREE.MeshPhysicalMaterial({color,metalness:.28,roughness:.26,clearcoat:1,clearcoatRoughness:.13,side:THREE.DoubleSide});
const bodyMat=autoPaint(paintColors[0]);
function glossy(mat,strength){
 mat.onBeforeCompile=shader=>{
 Object.assign(shader.uniforms,probeUniforms);
 shader.vertexShader='varying vec3 worldCar;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nworldCar=(modelMatrix*vec4(position,1.)).xyz;');
 shader.fragmentShader=sunShader+lacquer+"\n"+shader.fragmentShader.replace('#include <opaque_fragment>',`
 vec3 ref=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
 float fr=pow(1.-abs(dot(normalize(vViewPosition),normal)),3.);
 vec3 light=reflectedPaint(ref);
 float sh=shadeAt(worldCar);
 outgoingLight=outgoingLight*(.72+.19*smoothstep(-.42,.12,ref.y))*(1.-sh*vec3(.58,.52,.41))+light*(${strength.toFixed(2)}+.5*fr);
 outgoingLight=outgoingLight/(vec3(1.)+.18*outgoingLight);
 #include <opaque_fragment>`)
 };mat.customProgramCacheKey=()=>"clearcoat"+strength;return mat
}
glossy(bodyMat,.115);
const windows=glossy(new THREE.MeshPhysicalMaterial({color:0x071226,side:THREE.DoubleSide,roughness:.13,ior:1.52}),.23);
const rubber=basic(0x11111b),carbon=basic(0x1d202b),chrome=basic(0xb6c2cf),black=basic(0x080910),red=basic(0xff2433),light=basic(0xfffadf);
function box(parent,mat,x,y,z,w,h,d){
 let ob=mesh(new THREE.BoxGeometry(w,h,d),mat,parent);ob.position.set(x,y,z);return ob
}
const plate=basic(0xffffff,{map:texture(384,96,c=>{
 c.fillStyle='#0d1627';c.fillRect(0,0,384,96);c.strokeStyle='#bdbdc5';c.lineWidth=4;c.strokeRect(4,4,376,88);
 c.fillStyle='#f8eee1';c.textAlign='center';c.font='italic 900 74px Arial';c.fillText('COAST',192,76);
})});
// Bake a soft contact mask explicitly. Canvas filter blur can be ignored in WebKit.
const carShadow=basic(0x090d16,{map:texture(128,256,(ctx,width,height)=>{
 const pixels=ctx.createImageData(width,height);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const u=abs((x+.5)/width-.5)*2,v=abs((y+.5)/height-.5)*2;
  const edge=hypot(max(0,u-.42),max(0,v-.61)*1.7);
  const body=clamp(1-edge/.56,0,1);
  const contact=exp(-((u-.57)**2*100+(v-.49)**2*145));
  const i=(y*width+x)*4;
  pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=255;
  pixels.data[i+3]=Math.round(255*min(.86,.66*body*body*(3-2*body)+.52*contact))
 }
 ctx.putImageData(pixels,0,0)
}),transparent:true,depthWrite:false,side:THREE.FrontSide});
carShadow.userData.flat=true;
const glowMap=texture(128,128,c=>{
 let g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#ffff');g.addColorStop(.22,'#fff7');g.addColorStop(1,'#fff0');c.fillStyle=g;c.fillRect(0,0,128,128)
});
function flare(parent,x,y,z,col,w,h){
 let sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:glowMap,color:col,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
 sprite.position.set(x,y,z);sprite.scale.set(w,h,1);parent.add(sprite);return sprite
}
function pose(model,p,dt){
 let {root,shell,wheels,brakes,jets}=model;
 if(mountain)for(const child of root.children)if(child.material===carShadow)child.visible=!p.flight;
 if(model!==player){
 let far=hypot(p.x-camera.position.x,p.s+camera.position.z)>45;
 if(far!==model.far){
 model.far=far;
 root.traverse(obj=>{if(obj.isMesh&&obj.name)obj.visible=!far||['body','tire','lights_red','glass','interior_dark','plastic_gray','grills'].includes(obj.name)})
 }
 }
 // Limit visual rotation per frame so the wheel visibly travels through full lock.
 const wheelAngle=-(p.steer||0)*Math.PI*3;
 const handwheel=model.steering.rotation;
 const travel=dt*TAU*3.5;
 handwheel.z=dt>0?handwheel.z+clamp(wheelAngle-handwheel.z,-travel,travel):wheelAngle;
 root.position.copy(pos(p,0,0,.094));
 if(model.dashboard&&model===player&&camMode===3)model.dashboard(p);
 if(model.needles&&model===player){
 const speed=abs(p.v||0)*3.6;
 const rev=p.revs??.12;
 const values=[rev,clamp(speed/model.spec.limit,0,1),p.boost];
 model.needles.forEach((needle,i)=>needle.rotation.z=2.15-4.3*values[i])
 }
 let pitch=(pos(p,0,1).y-pos(p,0,-1).y)/2,roll=(pos(p,1).y-pos(p,-1).y)/2;
 root.rotation.set(pitch,-p.h,roll,'YXZ');
 shell.position.y=(p.grass?.021:.003)*sin(p.s*1.7+p.x)*min(1,abs(p.v||0)*.05);shell.rotation.z=mix(shell.rotation.z,(p.steer||0)*min(.045,abs(p.v||0)*.0017)*(1+model.spec.ride),1-exp(-dt*7));shell.rotation.x=mix(shell.rotation.x,p.braking&&p.v>2?-.025:p.firing?.019:0,1-exp(-dt*8));
 if(model===player){
  const body=p.chassis;
  shell.position.y=body?.heave||0;
  shell.rotation.x=body?.pitch||0;
  shell.rotation.z=body?.roll||0;
  for(const wheel of wheels){
   const index=(wheel.position.z<0?0:2)+(wheel.position.x>0?1:0);
   wheel.userData.restHeight??=wheel.position.y;
   wheel.position.y=wheel.userData.restHeight+(body?.travel[index]||0)
  }
 }
 for(const w of wheels){
  w.rotation.order='YXZ';
  const driven=w.position.z<0?model.spec.frontDrive:1-model.spec.frontDrive;
  w.rotation.x-=(p.v||0)*dt/(model.rad||.36)*(1+driven*2*(p.chassis?.spin||0)-min(1,2*(p.chassis?.lock||0)));
  w.rotation.y=w.position.z<0?-(p.steer||0)*.21:0;
  if(w.carrier)w.carrier.rotation.x=-w.rotation.x
 }
 for(let b of brakes)b.material.opacity=p.braking||p.regen>.8?1:.38;
 for(let j of jets)j.visible=!!p.firing;
}


// Geometry is shared by all four cars.
const decodedParts=new Map();
function sportsCar(paint=bodyMat){
 const root=new THREE.Group(),shell=new THREE.Group(),wheels=[],brakes=[],jets=[];
 root.add(shell);scene.add(root);
 const sh=mesh(new THREE.PlaneGeometry(2.83,5.61),carShadow,root);sh.rotation.x=-Math.PI/2;sh.position.y=.026;
 const enamel=(hex,shine=36,gloss=.045)=>glossy(new THREE.MeshPhongMaterial({color:hex,specular:0x605554,shininess:shine,side:THREE.DoubleSide}),gloss);
 const alloy=enamel(0x9a9795,64,.49),metallic=enamel(0x484545,30,.18),flat=new THREE.MeshPhongMaterial({color:0x15151a,shininess:6,specular:0x151515,side:THREE.DoubleSide});
 const lens=enamel(0x940209,66,.085);lens.emissive.setHex(0x520106);
 const glass=enamel(0x040712,97,.14);glass.transparent=true;glass.opacity=.84;glass.depthWrite=false;
 const materials={body:paint,chrome:alloy,glass,lights_red:lens,brakes:red,lights:light,leds:light,metal:metallic,interior_light:flat,grills:black,trim:flat,tire:flat,wheel:metallic,brake:enamel(0x9b1606),nuts:alloy,centre:bodyMat,yellow_trim:bodyMat};
 function unpack(v,T){
 let raw=atob(v),buffer=new Uint8Array(raw.length);
 for(let i=0;i<raw.length;i++)buffer[i]=raw.charCodeAt(i);
 return new T(buffer.buffer)
 }
 for(let part of sportsCarParts){
 if(paint!==bodyMat&&(/^(steering|carbon|carpet|leather|trim|wiper)/).test(part.name))continue;
 let parent=shell;
 if(part.wheel){
 let wheel=wheels.find(w=>w.position.x===part.wheel[0]);
 if(!wheel){wheel=new THREE.Group();wheel.position.fromArray(part.wheel);wheels.push(wheel);root.add(wheel)}
 parent=wheel
 }
 let geo=decodedParts.get(part);if(!geo){
 geo=new THREE.BufferGeometry();
 geo.setAttribute('position',new THREE.BufferAttribute(Float32Array.from(unpack(part.p,Int16Array),n=>n*.0001),3));
 geo.setAttribute('normal',new THREE.BufferAttribute(unpack(part.n,Int8Array),3,true));
 geo.setIndex(new THREE.BufferAttribute(unpack(part.idx,Uint16Array),1));
 decodedParts.set(part,geo)}
 let component=mesh(geo,part.name.startsWith('rim_')?alloy:materials[part.name]||flat,parent);component.name=part.name;
 }
 box(shell,plate,0,.578,2.266,.46,.115,.018);
 for(let side of [-1,1])brakes.push(flare(shell,side*.771,.864,2.17,0xff1022,.52,.45));
 for(let x of [-.138,0,.138])jets.push(flare(shell,x,.35,2.38,0x49beff,.35,.65));
 const driverHead=new THREE.Group();shell.add(driverHead);driverHead.position.set(-.356,1.039,.316);
 let helmet=mesh(new THREE.SphereGeometry(.136,24,18),enamel(0xf9f8eb),driverHead);helmet.scale.set(1,1.08,1.16);
 let visor=mesh(new THREE.SphereGeometry(.139,22,12),glass,driverHead);visor.scale.set(1.02,.49,1.05);visor.position.set(0,.01,-.033);
 let shoulders=mesh(new THREE.SphereGeometry(.22,18,12),flat,driverHead);shoulders.position.y=-.259;shoulders.scale.set(1.25,1.08,.7);
 let steering=new THREE.Group();steering.position.set(-.352,.79,-.365);shell.add(steering);for(let obj of [...shell.children])if(obj.name.startsWith("steering_"))steering.attach(obj);return {root,shell,brakes,jets,wheels,driverHead,glass,steering}
}




