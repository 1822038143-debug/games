'use strict';
// Vehicle axes: +Y up, -Z forward. Wheel groups rotate independently of the suspended shell.
const paintFinish=hex=>glossy(new THREE.MeshPhongMaterial({color:hex,side:THREE.DoubleSide,specular:0xffffff,shininess:108}),.088);
const graphite=new THREE.MeshPhongMaterial({color:0x171c25,shininess:24,side:THREE.DoubleSide});
const satin=new THREE.MeshPhongMaterial({color:0x363d46,shininess:32,side:THREE.DoubleSide});
const alloyMat=glossy(new THREE.MeshPhongMaterial({color:0xabb2bc,shininess:92,side:THREE.DoubleSide}),.38);
const tread=new THREE.MeshPhongMaterial({color:0x101115,shininess:4,specular:0x0b0b0b,side:THREE.DoubleSide});
const scarlet=basic(0xff1727),ledWhite=basic(0xfff8dc),amber=basic(0xff9032),lensRed=basic(0x810719);
const roundCache=new Map();
function rounded(group,material,x,y,z,w,h,d,r=.018){
 r=min(w*.49,h*.49,d*.49,r);
 let key=[w,h,d,r].join(':'),geo=roundCache.get(key);
 if(!geo){
 geo=new THREE.BoxGeometry(w,h,d,4,4,4);
 let pos=geo.attributes.position,n=geo.attributes.normal;
 for(let i=0;i<pos.count;i++){
 let v=new V().fromBufferAttribute(pos,i);
 for(let [k,length] of [['x',w],['y',h],['z',d]])if(abs(v[k])>.001&&abs(v[k])<length*.4)v[k]=Math.sign(v[k])*(length/2-r);
 let inner=new V(clamp(v.x,-w/2+r,w/2-r),clamp(v.y,-h/2+r,h/2-r),clamp(v.z,-d/2+r,d/2-r));
 let normal=v.sub(inner).normalize();inner.addScaledVector(normal,r);
 pos.setXYZ(i,inner.x,inner.y,inner.z);n.setXYZ(i,normal.x,normal.y,normal.z)
 }
 roundCache.set(key,geo)
 }
 let m=mesh(geo,material,group);m.position.set(x,y,z);return m
}
function pipe(group,mat,pts,r=.015){
 let path=new THREE.CatmullRomCurve3(pts.map(t=>new V(...t)));
 return mesh(new THREE.TubeGeometry(path,max(2,(pts.length-1)*4),r,7,false),mat,group)
}
function skin(group,mat,rows){
 let pos=[],idx=[],n=rows[0].length;
 rows.forEach((row,i)=>row.forEach((v,j)=>{
 pos.push(...v);
 if(i&&j){let k=i*n+j;idx.push(k-n-1,k-n,k,k-n-1,k,k-1)}
 }));
 let geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();
 return mesh(geo,mat,group)
}
// Batch rigid parts sharing the same material without baking wheel or steering transforms.
function weldGroup(group){
 const sets=new Map();
 for(const ob of group.children){
 if(!ob.isMesh||ob.material.map||ob.material.transparent)continue;
 let list=sets.get(ob.material)||[];list.push(ob);sets.set(ob.material,list)
 }
 for(let [mat,list] of sets){
 if(list.length<2)continue;
 const xyz=[],norms=[],idx=[];
 for(let m of list){
 m.updateMatrix();
 let g=m.geometry,v=new V(),off=xyz.length/3,pt=g.attributes.position,n=g.attributes.normal;
 for(let i=0;i<pt.count;i++){
 v.fromBufferAttribute(pt,i).applyMatrix4(m.matrix);xyz.push(v.x,v.y,v.z);
 v.fromBufferAttribute(n,i).transformDirection(m.matrix);norms.push(v.x,v.y,v.z)
 }
 if(g.index)for(let j of g.index.array)idx.push(off+j);else for(let i=0;i<pt.count;i++)idx.push(i+off);
 group.remove(m)
 }
 let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(norms,3));g.setIndex(idx);
 mesh(g,mat,group)
 }
}
function tire(r,width){
 const g=new THREE.Group();
 const rubber=mesh(new THREE.CylinderGeometry(r*.977,r*.977,width*.91,48),tread,g);
 rubber.rotation.z=Math.PI/2;
 for(const side of [-1,1]){
  const ring=mesh(new THREE.TorusGeometry(r*.873,r*.122,10,44),tread,g);
  ring.rotation.y=Math.PI/2;ring.position.x=side*width*.356
 }
 return g
}
function makeWheel(truck,muscle,r,sign){
 const width=truck?.322:.268,g=tire(r,width);
 function disc(radius,w,x,m){
 let obj=mesh(new THREE.CylinderGeometry(radius,radius,w,48),m,g);
 obj.rotation.z=Math.PI/2;obj.position.x=sign*x;return obj
 }
 let rim=r*(truck?.562:.728);
 disc(rim+.014,.028,width*.477,graphite);disc(rim,.018,width*.55,alloyMat);
 disc(rim-.014,.026,width*.56,black);disc(rim*.73,.017,width*.591,satin);
 disc(.066,.055,width*.619,graphite);disc(.032,.062,width*.627,alloyMat);
 for(let i=0;i<(truck?6:muscle?5:10);i++){
 let a=i*TAU/(truck?6:muscle?5:10);
 let bar=rounded(g,truck?graphite:alloyMat,sign*width*.632,sin(a)*rim*.55,cos(a)*rim*.55,.034,muscle?.069:.036,rim*.80,.009);bar.rotation.x=-a;
 if(truck)for(let j=0;j<6;j++){
 let u=a+j*TAU/36;
 rounded(g,tread,0,r*sin(u),r*cos(u),.28,.026,.049,.007).rotation.x=-u;
 }
 }
 weldGroup(g);return g
}
function coachbuilt(spec,paint){
 const root=new THREE.Group(),shell=new THREE.Group(),wheels=[],jets=[],brakes=[],needles=[];
 root.add(shell);scene.add(root);
 const sport=spec.id==='a3',truck=spec.id==='trx',muscle=spec.id==='v8',hatch=spec.id==='rs';
 const glass=glossy(new THREE.MeshPhongMaterial({color:0x07111c,shininess:82,transparent:true,opacity:.89,side:THREE.DoubleSide,depthWrite:false}),.25);
 const w=spec.width/2,L=spec.length/2,rad=truck?.445:muscle?.36:sport?.355:.34,base=truck?.355:sport?.197:.17;
 const axle=truck?1.465:muscle?1.493:sport?1.34:1.283;
 const belt=truck?1.28:muscle?.914:sport?.99:1.025,top=truck?1.965:muscle?1.331:sport?1.475:1.50;
 const nose=truck?-1.03:muscle?-.785:sport?-1.07:-1.145,front=truck?-.625:muscle?-.12:sport?-.352:-.455;
 const back=truck?1.875:muscle?.74:sport?1.46:1.322,tail=truck?2.042:muscle?1.645:sport?2.026:1.88;
 const roofWidth=w*(truck?.87:muscle?.715:.775);
 const B=(...args)=>rounded(shell,...args),line=(...args)=>pipe(shell,...args);
 const sh=mesh(new THREE.PlaneGeometry(spec.width+1,spec.length+1.19),carShadow,root);
 sh.rotation.x=-Math.PI/2;sh.position.y=.023;
 B(graphite,0,base+.05,0,w*1.66,.15,L*1.87,.047);
 function level(z){
 let t=z/L;
 return belt-(truck?.065:muscle?.173:.266)*Math.pow(max(-t,0),3)-(muscle?.044:.027)*Math.pow(max(t,0),4)
 }
 function widthAt(z){return w*(1-.104*Math.pow(abs(z/L),10)+(sport?.065:.025)*Math.exp(-((abs(z)-axle)**2)/.142))}
 let cap=[];
 for(let side of [-1,1]){
 let rows=[];
 for(let j=0;j<=126;j++){
 let z=-L+2*L*j/126,y=level(z),x=side*widthAt(z);
 let gap=abs(abs(z)-axle),R=rad+.068;
 let floor=gap<=R?rad+sqrt(max(0,R*R-gap*gap)):mix(rad,base,clamp((gap-R)/.048,0,1));
 let archY=min(y-.066,floor),flare=min(1,max(0,(floor-base)*3));
 const cabinY=y-.48*clamp(min(z-nose-.064,tail-z-.062)/.105,0,1);
 rows.push([[0,cabinY,z],[x*.56,cabinY-.004,z],[x*.82,cabinY+.006,z],[x*.933,y-.005,z],[x*.981,y-.039,z],[x,y-.101,z],[x*.997,mix(y-.101,archY,.36),z],[x*(.98+flare*.025),mix(y-.101,archY,.88),z],[x*(.96+.037*flare),archY,z],[x*.83,archY-.01,z]]);
 }
 skin(shell,paint,rows);
 for(let end of [-1,1]){
 let z=end*L,x=side*widthAt(z);
 skin(shell,paint,[[[0,level(z),z],[x*.87,level(z),z],[x*.971,level(z)-.038,z]],[[0,base+.016,z],[x*.87,base+.016,z],[x*.971,base+.041,z]]])
 }
 for(let end of [-1,1]){
 let z=end*axle,rr=rad+.058;
 let wheel=makeWheel(truck,muscle,rad,side);if(sport)wheel.traverse(o=>{if(o.material===alloyMat)o.material=graphite});
 wheel.position.set(side*(w-(truck?.158:sport?.098:.144)),rad,z);wheels.push(wheel);root.add(wheel);
 let points=[];
 for(let k=0;k<=24;k++){
 let a=Math.PI*k/24,z1=z+rr*cos(a);
 points.push([side*widthAt(z1),rad+rr*sin(a),z1])
 }
 line(truck||sport?graphite:paint,points,truck?.058:sport?.035:.022);
 let inner=mesh(new THREE.CylinderGeometry(rr,.96*rr,.06,40),black,shell);inner.rotation.z=Math.PI/2;inner.position.set(side*(w-.323),rad,z)
 }
 B(graphite,side*(w-.03),base+.041,0,.093,.106,axle*2-2*rad-.15,.028);
 if(truck)B(alloyMat,side*w,base-.048,0,.17,.055,1.97,.017);
 const lower=side*w*.913,upper=side*roofWidth;
 const sill=[[lower,belt-.021,nose],[lower,belt-.021,tail]];
 const rail=[[upper,top-.027,front],[upper,top-.027,back]];
 skin(shell,glass,[sill,rail]);
 line(paint,[sill[0],rail[0]],truck?.068:.045);
 line(paint,[rail[1],sill[1]],muscle?.099:.069);
 line(graphite,[sill[0],sill[1]],.024);
 line(graphite,[[lower,belt,.23],[upper,top-.015,.32]],.046);
 if(!muscle)line(paint,[[lower,belt,tail-.22],[upper,top-.02,back-.12]],.049);
 for(let k of (muscle?[.02]:[.07,1.01])){
 B(graphite,side*(widthAt(k)+.003),belt-.153,k,.027,.039,.206,.01);
 B(alloyMat,side*(widthAt(k)+.012),belt-.142,k,.033,.022,.178,.01)
 }
 B(graphite,side*w,belt+.048,nose+.28,.235,.056,.12);
 B(muscle?alloyMat:graphite,side*(w+.122),belt+.106,nose+.295,.215,.142,.192,.058);
 B(alloyMat,side*(w+.123),belt+.106,nose+.392,.169,.091,.012);
 const stripe=muscle?graphite:paint;
 // Door gaps, sill lines and the intake in the front valance.
 const seam=(z0,z1)=>line(graphite,[[side*(widthAt(z0)+.006),belt-.107,z0],[side*widthAt(z0)*.995,belt-.23,z0],[side*w*.977,base+.16,z1],[side*w*.96,base+.105,z1]],.005);
 seam(muscle?.29:.206,muscle?.295:.203);
 seam(muscle?-.932:-.783,muscle?-.937:-.768);
 if(!muscle)seam(.791,.765);
 B(graphite,side*.583,base+.147,-L-.029,.336,.144,.042,.021);
 for(let j=0;j<3;j++)B(satin,side*.583,base+.103+j*.039,-L-.053,.309,.012,.017);
 if(!sport)B(amber,side*.841,belt-(truck?.196:muscle?.246:.329),-L-.051,.046,.067,.038);
 if(truck){
  B(graphite,side*.557,belt-.451,-L-.096,.055,.638,.095);
  B(graphite,side*.49,belt-.225,L+.032,.071,.104,.053)
 }
 let hood=[];for(let i=0;i<=18;i++){let z=mix(-L+.026,nose-.035,i/18);hood.push([[side*.019,level(z)+.011,z],[side*.192,level(z)+.012,z]])}
 if(muscle){
 skin(shell,stripe,hood);
 B(graphite,side*.355,belt-.026,-1.12,.206,.035,.328,.015).rotation.x=-.057;
 for(let j=0;j<6;j++)B(satin,side*.355,belt-.016,-1.225+j*.045,.197,.022,.015);
 B(graphite,side*.108,belt-.128,L-.39,.171,.013,.708);
 }
 if(hatch){
 line(graphite,[[side*.797,level(tail)+.021,tail],[side*.676,top+.017,back]],.064)
 }
 if(truck)B(graphite,side*.716,top+.113,.62,.068,.107,2.48,.028)
 }
 for(let [a,b] of [[nose,front],[tail,back]]){
 let glassRows=[];
 for(let j=0;j<=10;j++){
 let t=j/10,span=mix(w*.912,roofWidth,t);
 glassRows.push(Array.from({length:17},(_,k)=>{
 let u=k/8-1;return [u*span,mix(level(a)-.005,top-.019,t)+.043*(1-u*u),mix(a,b,t)+(a<0?-.073:.063)*(1-u*u)*sin(Math.PI*t)]
 }))
 }
 skin(shell,glass,glassRows)
 }
 B(truck?graphite:paint,0,top,(front+back)/2,roofWidth*2+.085,.12,back-front+.135,.056);
 if(muscle)for(let s of [-1,1])B(graphite,s*.109,top+.061,.312,.178,.01,.89);
 if(truck)for(let i=0;i<5;i++)B(graphite,0,top+.167,-.465+i*.54,1.61,.072,.07);
 // Cabin: seats, dash, steering wheel and illuminated instruments.
 B(graphite,0,top-.061,(front+back)/2,roofWidth*2,.019,back-front+.09,.009);
 B(graphite,0,belt-.053,nose+.119,1.66,.153,.495,.064);
 B(graphite,0,belt-.154,nose+.236,w*1.76,.292,.26,.032);
 B(satin,0,belt-.06,nose+.369,1.62,.012,.012,.004);
 B(graphite,0,belt-.433,(nose+tail)*.5,w*1.78,.165,tail-nose-.15,.041);
 B(satin,.012,belt-.244,nose+.633,.301,.24,.612,.045);
 B(graphite,.067,belt+.068,nose+.339,.337,.109,.07,.027);
 for(let i=-2;i<=2;i++)B(satin,.067,belt+.069+i*.014,nose+.375,.281,.005,.012,.002);
 for(let i of [-1,1]){
 B(graphite,i*.409,belt-.121,.473,.594,.82,.19,.075).rotation.x=.13;
 B(satin,i*.409,belt+.19,.529,.282,.216,.136,.052)
 }
 const steering=new THREE.Group();shell.add(steering);
 steering.position.set(-.36,belt+.007,nose+.486);steering.rotation.x=-.31;
 mesh(new THREE.TorusGeometry(.178,.018,10,36),graphite,steering);
 rounded(steering,alloyMat,0,.178,0,.012,.037,.038,.005);
 rounded(steering,satin,0,0,0,.339,.045,.04);
 rounded(steering,graphite,0,-.058,0,.075,.207,.052);
 rounded(steering,graphite,0,0,.016,.146,.106,.054,.025);
 rounded(steering,alloyMat,0,0,.046,.042,.011,.005,.002);
 for(let k=-1;k<=1;k++){
 let m=mesh(new THREE.CylinderGeometry(.065,.065,.06,30),black,shell);m.rotation.x=Math.PI/2;m.position.set(-.356+.143*k,belt+.035,nose+.291);
 let glow=mesh(new THREE.TorusGeometry(.053,.004,6,22),ledWhite,shell);glow.position.copy(m.position);glow.position.z+=.035
 for(let j=-5;j<=5;j++){
 let a=j*.43;
 B(j>3?scarlet:ledWhite,m.position.x+.043*sin(a),m.position.y+.043*cos(a),glow.position.z,.002,.009,.002).rotation.z=-a
 }
 const needle=new THREE.Group();needle.position.copy(glow.position);needle.position.z+=.006;
 rounded(needle,scarlet,0,.019,0,.003,.046,.003,.001);needle.rotation.z=2.15;
 shell.add(needle);needles.push(needle);
 }
 const driverHead=new THREE.Group();shell.add(driverHead);driverHead.position.set(-.36,spec.eye,.25);
 mesh(new THREE.SphereGeometry(.116,16,14),graphite,driverHead);
 // Rear bumper and vehicle-specific lamp signatures.
 B(paint,0,(base+level(L))*.5,L-.051,widthAt(L)*2.01,level(L)-base-.021,.094,.031);B(paint,0,(base+level(-L))*.5,-L+.051,widthAt(-L)*2.01,level(-L)-base-.021,.094,.031);B(graphite,0,base+.112,L-.055,w*1.88,.235,.239,.058);
 B(graphite,0,base+.073,-L+.055,w*1.92,.195,.245,.04);
 if(!sport)B(black,0,belt-.308,-L-.007,w*1.59,.28,.064);
 if(!sport)for(let i=0;i<7;i++)B(satin,0,belt-.417+i*.035,-L-.043,w*1.52,.011,.015);
 for(let s of [-1,1]){
 if(!sport)B(ledWhite,s*w*.679,belt-(truck?.19:muscle?.264:.339),-L-.037,.375,.093,.062,.024);
 let lamp=belt-.166;
 if(truck){
 B(graphite,s*.79,lamp-.15,L+.03,.196,.395,.084,.035);
 for(let j=0;j<3;j++)B(j===2?ledWhite:scarlet,s*.79,lamp-j*.116,L+.073,.146,.074,.018)
 }else if(muscle){
 B(graphite,0,lamp,L+.009,1.81,.225,.051,.028);
 for(let j=0;j<3;j++){
 let x=s*(.435+j*.158);
 B(lensRed,x,lamp,L+.041,.127,.176,.046);
 B(scarlet,x,lamp,L+.07,.077,.151,.024).rotation.z=-s*.14
 }
 }else{
 B(lensRed,s*.63,lamp,L+.028,.488,.146,.059,.046);
 B(scarlet,s*.595,lamp+.038,L+.063,.426,.035,.019);
 B(scarlet,s*.802,lamp-.021,L+.063,.046,.117,.021);
 B(scarlet,s*.72,lamp-.068,L+.063,.185,.022,.026)
 }
 brakes.push(flare(shell,s*(truck?.79:.649),lamp,L+.109,0xff101c,.58,.29));
 if(!truck){
 for(let j=0;j<(muscle?2:1);j++){
 let x=s*(.686-j*.141);
 for(let k=0;k<2;k++){
 let r=(hatch?.084:.064)-k*.011;
 let tip=mesh(new THREE.CylinderGeometry(r,r,.226,24),k?black:alloyMat,shell);tip.position.set(x,base+.107,L-.005+k*.007);tip.rotation.x=Math.PI/2
 }
 jets.push(flare(shell,x,base+.106,L+.19,0x3aaeff,.43,.6))
 }
 }
 }
 if(truck){
 B(graphite,0,belt-.25,-L-.153,1.26,.056,.074);
 B(alloyMat,0,belt-.57,-L-.13,1.21,.067,.083);
 for(let j=0;j<4;j++)B(ledWhite,.165*j-.247,top+.112,-.607,.132,.08,.07)
 }
 if(sport){
 sportback(shell,{paint,w,L,top,belt,axle,level,widthAt,roofWidth,front,back,tail,B,line})
 }else if(hatch){
 B(graphite,0,top+.039,back+.132,1.67,.066,.312,.017);
 B(scarlet,0,top+.031,back+.294,.67,.025,.015);
 B(graphite,0,belt-.094,L+.022,.97,.026,.019);
 }else if(muscle){
 B(graphite,0,belt+.018,L-.037,1.864,.062,.182);
 for(let s of [-1,1])B(graphite,s*.109,belt-.461,L+.016,.176,.202,.012)
 }else{
 let spare=makeWheel(true,false,.397,1);spare.position.set(.079,1.044,L+.17);spare.rotation.y=-Math.PI/2;shell.add(spare);
 B(scarlet,0,top-.114,tail+.03,.466,.042,.05);
 B(alloyMat,0,base+.16,L+.08,.854,.074,.062)
 }
 if(!truck)for(let k=-2;k<=2;k++)B(graphite,k*.156,base+.043,L+.031,.028,.139,.188);
 if(!sport)box(shell,plate,truck?-.592:0,belt-(truck?.568:.393),L+.05,truck?.35:.46,.12,.023);
 weldGroup(shell);return {root,shell,steering,driverHead,wheels,brakes,jets,glass,rad,spec,paint,needles}
}
function createModel(spec,paint){
 let model=spec.id==='458'?sportsCar(paint):spec.id==='su7-ultra'?su7Ultra(spec,paint):coachbuilt(spec,paint);
 model.spec=spec;model.paint=paint;return model
}

