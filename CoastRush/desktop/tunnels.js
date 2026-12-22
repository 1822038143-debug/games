'use strict';
// Each concrete liner follows the local grade. The rock shell leaves an actual open bore.
function buildTunnels(rockMaterial,noise,strata){
 for(const [id,t] of tunnels.entries()){
 const len=t.to-t.from,roof=new Batch(),cladding=new Batch(),fixtures=new Batch(),mass=new Batch();
 const pt=(d,z,y)=>P(t.from+d,tubeSlope(t,t.from+d)+y,t.s+z*1.38);
 const trim=[0x32c8cf,0xfa8b35,0x98cb5d][id];
 const arch=(d,k,r=8.65)=>pt(d,r*cos(k*Math.PI/20),4.2+.65*r*sin(k*Math.PI/20));
 function strip(b,a,c,z,y,h,col){
 b.quad(pt(a,z,y),pt(c,z,y),pt(c,z,h),pt(a,z,h),color(col))
 }
 for(let d=0;d<len;d+=5){
 let e=min(d+5,len);
 for(let k=0;k<20;k++){
 let co=color(k%5===0?0x263344:0x364351).multiplyScalar(.58+.3*cos(d*.43));
 roof.quad(arch(d,k),arch(e,k),arch(e,k+1),arch(d,k+1),co)
 }
 for(let j of [-1,1]){
 strip(cladding,d,e,j*8.63,-.65,4.24,0x737d8b);
 strip(roof,d,e,j*8.59,1.26,1.86,trim);
 strip(roof,d,e,j*8.58,1.08,1.24,0xf0e5c4);
 strip(roof,d,e,j*8.6,3.78,4.22,0x26313e);
 strip(roof,d,e,j*8.19,-.1,.71,0x283140);
 roof.quad(pt(d,j*8.19,.71),pt(e,j*8.19,.71),pt(e,j*8.67,.71),pt(d,j*8.67,.71),color(0x74828a));
 strip(fixtures,d,d+1.54,j*8.17,.39,.5,id===1?0xffbc52:0x90ecff);
 if(d%15===0){
 let x=j*3.94;
 for(let [w,y,col] of [[.77,8.44,0x0a101c],[.45,8.36,0xfff5d5]]){
 fixtures.quad(pt(d,x-w*.5,y),pt(d+4,x-w*.5,y),pt(d+4,x+w*.5,y),pt(d,x+w*.5,y),color(col))
 }
 }
 if(d%90===35){
 strip(roof,d,d+1.2,j*8.51,.71,2.73,0xd84323);
 strip(fixtures,d-.17,d+1.37,j*8.45,2.78,3.28,0x38e1b0)
 }
 }
 }
 const tile=texture(512,384,c=>{
 c.fillStyle='#a5b0bb';c.fillRect(0,0,512,384);
 for(let j=0;j<384;j+=32)for(let k=0;k<512;k+=64){
 c.fillStyle='rgba(18,25,33,'+rand(.05,.22)+')';c.fillRect(k,j,63,31)
 }
 let g=c.createLinearGradient(0,0,0,384);g.addColorStop(0,'#0614289a');g.addColorStop(.56,'#08182923');g.addColorStop(1,'#06121add');c.fillStyle=g;c.fillRect(0,0,512,384)
 });
 const tiles=basic(0xffffff,{map:tile,vertexColors:true});
 tiles.onBeforeCompile=sh=>{
 sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight*=.54+.37*cos(6.283185*vMapUv.x/3.);\n#include <opaque_fragment>')
 };
 // Five-metre wall modules, lit by the paired lamps.
 for(let k=1;k<cladding.uv.length;k+=12){
 let n=Math.floor(k/24);for(let u of [0,2,4,6,8,10])cladding.uv[k+u-1]+=n;
 }
 roof.finish().name=t.name+'-roof';cladding.finish(tiles).name=t.name+'-walls';fixtures.finish();
 for(let sign of [1,-1]){
 const base=sign===1?0:len;
 for(let k=0;k<20;k++){
 let a=arch(base,k),b=arch(base,k+1);
 let u=pt(base,8.65*cos(k*Math.PI/20),14),v=pt(base,8.65*cos((k+1)*Math.PI/20),14);
 mass.quad(a,b,v,u,color(0x909190));
 mass.quad(a,b,arch(base-sign*.3,k+1,9.17),arch(base-sign*.3,k,9.17),color(0x212b38))
 }
 for(let j of [-1,1]){
 let u=pt(base+sign*2,j*12.3,-1);
 block(u,4.1,15,10.14,0x8f9294);
 const column=(z,h)=>pt(base-sign*.06,j*z,h);
 mass.quad(column(8.63,-1),column(15.98,-1),column(15.98,14),column(8.63,14),color(0x8f9294));
 for(let k=0;k<6;k++)block(pt(base-sign*.14,j*9.24,k*.77),.24,.74,1.64,k%2?0x161c24:0xffb636);
 }
 block(pt(base+sign*2,0,13.97),4.7,.55,45.54,0x58626e);
 const plate=texture(1024,192,(c,w,h)=>{
 c.fillStyle='#14232d';c.fillRect(0,0,w,h);c.fillStyle='#'+color(trim).getHexString();c.fillRect(0,0,19,h);
 c.textAlign='center';c.fillStyle='#fff';c.font='bold 98px Microsoft YaHei';c.fillText(t.name+'隧道   '+len+' m',512,130)
 });
 const face=mesh(new THREE.PlaneGeometry(12.5,2.35),basic(0xffffff,{map:plate}));
 face.position.copy(pt(base-sign*.46,0,12.04));face.rotation.y=-sign*Math.PI/2;
 }
 // Build a continuous shell over the liner. Its centre stays above the
 // concrete lintel. Both ends share the exact edge vertices with the wings.
 const facing=basic(0xffffff,{vertexColors:true});
 facing.customProgramCacheKey=()=>'concrete-portal';
 facing.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,{environmentTint,aggregate:{value:strata}});
  sh.vertexShader='varying vec3 entrance;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nentrance=position;');
  sh.fragmentShader='varying vec3 entrance;uniform vec3 environmentTint;uniform sampler2D aggregate;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 uv=entrance.zy;
   vec2 joint=abs(fract(uv/vec2(2.8,1.3))-.5);
   float line=smoothstep(.475,.496,max(joint.x,joint.y));
   float grit=texture2D(aggregate,uv*.32).r;
   float streak=texture2D(aggregate,uv*vec2(.067,.011)).r;
   outgoingLight*=environmentTint*(.55+.49*grit+.35*streak-.22*line);
   #include <opaque_fragment>`)
 };
 mass.finish(facing).name=t.name+'-portal';
 const shell=new Batch(),steps=Math.ceil((len-4)/4);
 function lobe(d,z){
  const edge=min(d,len-d),u=clamp((edge-2)/82,0,1),v=clamp((147-abs(z))/131,0,1);
  const crest=noise((t.from+d)*.024,z*.035)+.42*noise(d*.078,z*.076);
  const ridge=36+22*cos(d*.031)+10*sin(z*.067)+30*crest;
  const crown=1.2+4.4*noise(z*.052,d*.08);
  return pt(d,z,-4+v*(18.2+crown+u*ridge))
 }
 let last;
 for(let n=0;n<=steps;n++){
  const d=mix(2,len-2,n/steps),row=[];
  for(let z=-150;z<=150;z+=5)row.push(lobe(d,z));
  for(let k=1;k<row.length;k++){
   const a=row[k-1],b=row[k],z=k*5-150;
   if(last){
    const slope=b.clone().sub(a).cross(a.clone().sub(last[k-1])).normalize();
    if(slope.y<0)slope.negate();
    const tint=new THREE.Color().setRGB(.18+.61*max(0,slope.y-.53),0,.63+.43*max(0,slope.dot(sun)));
    shell.quad(last[k-1],last[k],b,a,tint)
   }
   if((n===0||n===steps)&&(z<=-10||z>=15)){
    shell.quad(pt(d,z-5,-4),pt(d,z,-4),b,a,new THREE.Color().setRGB(.04,0,.74))
   }
  }
  last=row
 }
 shell.finish(rockMaterial).name=t.name+'-rock-shell'
 }
}
function tunnelLighting(){
 const t=tubeAt(p.x,p.s);
 let fade=t?clamp(min(p.x-t.from,t.to-p.x)/20,0,1):0;
 sunlight.intensity=(nightMode?.7:2.22)*(1-fade*.95);
 environmentHemisphere.intensity=(nightMode?.65:1.63)*(1-fade*.55);
 scene.fog.color.setHex(nightMode?0x101a2b:seasons[seasonIndex].fog).lerp(color(0x405267),fade);
 scene.fog.density=.00092+.0016*fade
}

