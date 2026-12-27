'use strict';
// Local light-space depth capture. Only static surfaces enter the caster pass.
const shadowRes=2048,depthTarget=new THREE.WebGLRenderTarget(shadowRes,shadowRes);
depthTarget.depthTexture=new THREE.DepthTexture(shadowRes,shadowRes,THREE.UnsignedIntType);
const sunView=new THREE.OrthographicCamera(-92,92,92,-92,110,480);
const casters=new THREE.Scene(),lightSpace=new THREE.Matrix4();
const shadeUniforms={...skyU,lightSpace:{value:lightSpace},depthField:{value:depthTarget.depthTexture},inStudio:{value:0}};
const sunShader=`
 uniform float detailLevel,shadowStep,duskGlow,dayLight; uniform vec3 solarDir; uniform vec4 carFoot[5];
 uniform sampler2D depthField;uniform mat4 lightSpace;uniform float inStudio;
 float shadeAt(vec3 positionWS){
 vec3 q=(lightSpace*vec4(positionWS,1.)).xyz*.5+.5;
 float edge=max(abs(q.x-.5),abs(q.y-.5));
 if(edge>.498||inStudio>.5)return 0.;
 vec2 d=vec2(shadowStep,0.);
 float z=q.z-.0006;
 float p=step(textureLod(depthField,q.xy,0.).x,z)*.20;
 if(detailLevel<.5)return p*5.*(1.-smoothstep(.35,.498,edge));
 for(int i=0;i<4;i++){
 float a=float(i)*1.5708+.34;
 p+=.125*step(textureLod(depthField,q.xy+vec2(cos(a),sin(a))*d.x,0.).x,z);
 p+=.075*step(textureLod(depthField,q.xy+vec2(cos(a+.65),sin(a+.65))*d.x*2.,0.).x,z);
 }
 return p*(1.-smoothstep(.35,.498,edge));
 }`;
const probeRT=new THREE.WebGLCubeRenderTarget(192,{generateMipmaps:true,minFilter:THREE.LinearMipMapLinearFilter});
const probe=new THREE.CubeCamera(.21,3000,probeRT);
const lastProbe=new V(1e6,0,0),lastShade=lastProbe.clone();
function initLightField(){
 const depth=new Map();
 scene.traverse(o=>{
  if(!o.isMesh||o===sky||o.material.transparent||o.material.isShaderMaterial||o.material.userData.flat||o.material.map===asphalt)return;
  let map=o.material.alphaTest?o.material.map:null;
  if(!depth.has(map))depth.set(map,new THREE.MeshDepthMaterial({map,side:THREE.DoubleSide,alphaTest:map?.48:0}));
  const clone=new THREE.Mesh(o.geometry,depth.get(map));
  o.updateWorldMatrix(true,false);clone.matrixAutoUpdate=false;clone.matrix.copy(o.matrixWorld);
  casters.add(clone)
 });
}
function refreshLightField(){
 let center=player.root.position;
 if(center.distanceToSquared(lastShade)>26*26){
 lastShade.copy(center);sunView.position.copy(center).addScaledVector(sun,256);
 sunView.lookAt(center);sunView.updateMatrixWorld();
 lightSpace.multiplyMatrices(sunView.projectionMatrix,sunView.matrixWorldInverse);
 renderer.setRenderTarget(depthTarget);renderer.render(casters,sunView);renderer.setRenderTarget(null)
 }
 if(panorama.image&&center.distanceToSquared(lastProbe)>vista.probeStep*vista.probeStep){
 lastProbe.copy(center);
 let hide=[...roster.map(a=>a.root),...traffic.map(a=>a.root),gate,marks],visible=hide.map(a=>a.visible);
 hide.forEach(a=>a.visible=false);
 probe.position.copy(center);probe.position.y+=1.22;sky.position.copy(probe.position);
 probe.update(renderer,scene);sky.position.copy(camera.position);
 hide.forEach((a,i)=>a.visible=visible[i])
 }
}
const probeUniforms={...shadeUniforms,street:{value:probeRT.texture}};
const lacquer=`
 uniform samplerCube street;
 varying vec3 worldCar;
 vec3 reflectedPaint(vec3 r){
 if(inStudio>.5){
 float key=smoothstep(.95,.99,dot(r,normalize(vec3(-.38,.75,-.48))));
 float band=smoothstep(.37,.4,r.y)*(1.-smoothstep(.48,.52,r.y));
 float strip=smoothstep(.91,.94,abs(r.x))*.7;
 return vec3(.05,.07,.11)+vec3(.42,.54,.68)*max(r.y,0.)+vec3(1.,.93,.85)*key*1.4+vec3(.82,.91,1.)*(strip+band)*.94;
 }
 return textureCube(street,r,0.45).rgb;
 }`;




// A reflection camera follows the plane tangent to the road below the car.
// Normal and height variation on the asphalt break up the reflected image.
const roadMirror=new THREE.PerspectiveCamera(),roadVP=new THREE.Matrix4();
const mirrorBuffer=new THREE.WebGLRenderTarget(864,486,{minFilter:THREE.LinearFilter});
const wetUniforms={roadView:{value:roadVP},wetFilm:{value:mirrorBuffer.texture},rainGloss:{value:Number(savedItem(cityMode?cityPrefix+'weather':mountain?'cr-mountain-weather':rally?'cr-rally-weather':'cr-weather',(mountain||rally)?'0':'1'))}};
const mirrorShader=`
 uniform sampler2D wetFilm;
 uniform mat4 roadView;
 uniform float rainGloss;
 vec3 wetSurface(vec3 rgb,vec3 wp,vec3 normal,vec3 eye,float mask){
 if(rainGloss<.01)return rgb;
 vec4 clip=roadView*vec4(wp,1.);
 vec2 uv=clip.xy/max(.00001,clip.w)*.5+.5;
 float grain=sin(wp.x*6.+cos(wp.z*16.))*.0014;
 vec2 offset=normal.xy*vec2(.024,.052)+vec2(.002,grain);
 vec3 reflection=vec3(0.);
 for(int i=-2;i<=2;i++)reflection+=.2*textureLod(wetFilm,clamp(uv+offset+vec2(.0015,.004)*float(i),.002,.998),0.).rgb;
 float fres=pow(1.-clamp(eye.y,.0,1.),3.);
 float strength=.12+.69*fres;
 float wet=rainGloss*clamp(mask,.0,1.);
 return mix(rgb,mix(rgb*.54,reflection*vec3(.86,.91,.98),strength),wet);
 }`;
let wetFirst=true;
function updatePavement(){
 if(!wetUniforms.rainGloss.value)return;
 if(!cityMode&&!wetFirst&&!racing()&&abs(p.v)<.015&&!glance&&!input.lookLeft&&!input.lookRight&&roadMirror.userData.h===camera.matrixWorld.elements.join(','))return;
 wetFirst=!panorama.image;roadMirror.userData.h=camera.matrixWorld.elements.join(',');
 const center=pos(p,0,0,.062);
 const y=(dx,ds)=>cityMode?deckY(p,p.x+dx,p.s+ds):ground(p.x+dx,p.s+ds);
 let normal=new V(y(-1,0)-y(1,0),2,y(0,1)-y(0,-1)).normalize();
 let forward=camera.getWorldDirection(new V()).reflect(normal);
 roadMirror.position.copy(camera.position).addScaledVector(normal,-2*normal.dot(camera.position.clone().sub(center)));
 roadMirror.up.set(0,1,0).reflect(normal);
 roadMirror.lookAt(roadMirror.position.clone().add(forward));
 roadMirror.projectionMatrix.copy(camera.projectionMatrix);roadMirror.updateMatrixWorld();
 roadVP.multiplyMatrices(roadMirror.projectionMatrix,roadMirror.matrixWorldInverse);
 let hide=[];scene.traverseVisible(o=>{if(o.isMesh&&o.material.userData.flat){hide.push(o);o.visible=false}});
 sky.position.copy(roadMirror.position);renderer.setRenderTarget(mirrorBuffer);
 renderer.render(scene,roadMirror);renderer.setRenderTarget(null);
 sky.position.copy(camera.position);for(let o of hide)o.visible=true
}
