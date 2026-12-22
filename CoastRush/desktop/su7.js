'use strict';
// Original SU7 Ultra bodywork in metres. +Z points towards the rear.
function su7Ultra(spec,paint){
 const root=new THREE.Group(),shell=new THREE.Group(),steering=new THREE.Group(),driverHead=new THREE.Group();
 const wheels=[],brakes=[],jets=[],rad=.358,L=spec.length/2,axle=1.5;
 root.add(shell);scene.add(root);shell.add(steering,driverHead);
 const glass=glossy(new THREE.MeshPhongMaterial({color:0x0c1825,shininess:110,transparent:true,opacity:.86,side:THREE.DoubleSide,depthWrite:false}),.22);
 const roof=glossy(new THREE.MeshPhongMaterial({color:0x101721,shininess:93,side:THREE.DoubleSide}),.15);
 const accent=basic(0xffbd0a),ice=basic(0xc9faff),signal=basic(0xff273b);
 const B=(...args)=>rounded(shell,...args),line=(...args)=>pipe(shell,...args);
 const sh=mesh(new THREE.PlaneGeometry(3.03,6.3),carShadow,root);
 sh.rotation.x=-Math.PI/2;sh.position.y=.022;
 // Cross-sections interpolate the shoulder, hood and tail independently.
 const stations=[
  [-L,.765,.622,.586],[-2.47,.86,.695,.645],[-2.27,.93,.77,.696],[-1.94,.97,.825,.74],
  [-1.55,.984,.87,.79],[-1.18,.965,.876,.846],[-.8,.947,.881,.87],
  [0,.935,.907,.899],[.8,.96,.94,.94],[1.47,.985,.999,.967],
  [1.96,.975,1.012,.99],[2.34,.934,.986,.992],[2.49,.89,.937,.959],[L,.79,.89,.913]
 ];
 function section(z){
  let i=1;while(i<stations.length-1&&stations[i][0]<z)i++;
  const a=stations[i-1],b=stations[i],u=(z-a[0])/(b[0]-a[0]);
  return [1,2,3].map(k=>mix(a[k],b[k],u))
 }
 const seq=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
 const belt=z=>section(z)[1];
 // Extra samples close to the vertical edge keep the wheel openings round.
 const track=seq(172,t=>mix(-L,L,t));
 for(const e of [-1,1])for(const sign of [-1,1])for(const d of [.398,.405,.409,.41,.412,.425,.444]){
  track.push(e*axle+sign*d)
 }
 track.sort((a,b)=>a-b);
 B(graphite,0,.184,0,1.61,.125,4.83,.05);
 for(const s of [-1,1]){
  skin(shell,paint,track.map(z=>{
   const [w,h,c]=section(z),x=w*s,d=abs(abs(z)-axle),r=rad+.052;
   const y=d<r?rad+sqrt(r*r-d*d):mix(rad,.157,clamp((d-r)/.05,0,1));
   const outer=max(h-.068,y+.02);
   const center=c-.51*clamp(min(z+1.12,1.99-z)/.15,0,1);
   return [[0,center,z],[x*.35,center-.003,z],[x*.58,mix(center,h,.28),z],[x*.74,h-.012,z],
    [x*.85,h+.009,z],[x*.92,h,z],[x*.967,h-.026,z],[x,outer,z],
    [x*.994,mix(outer,y,.28),z],[x*.974,mix(outer,y,.72),z],[x*.975,y,z],[x*.947,y,z]]
  }));
  for(const e of [-1,1]){
   const z=e*L,[w,h,c]=section(z);
   skin(shell,paint,[[[0,c,z],[s*w*.58,mix(c,h,.28),z],[s*w*.85,h+.009,z],[s*w*.96,h-.026,z],[s*w,h-.068,z]],
    [[0,.16,z],[s*w*.58,.16,z],[s*w*.85,.16,z],[s*w*.96,.16,z],[s*w,.16,z]]]);
   const wheel=makeWheel(false,false,rad,s);
   wheel.position.set(s*.81,rad,e*axle);wheels.push(wheel);root.add(wheel);
   // Calipers stay with the hub while the spokes rotate.
   rounded(root,accent,s*.968,rad,e*axle+.15,.018,.222,.078,.009);
   const ring=mesh(new THREE.TorusGeometry(.249,.007,5,48),graphite,wheel);
   ring.rotation.y=Math.PI/2;ring.position.x=s*.188;
   const hub=mesh(new THREE.CylinderGeometry(.036,.036,.01,24),graphite,wheel);
   hub.rotation.z=Math.PI/2;hub.position.x=s*.202;
   for(let k=0;k<5;k++){
    const a=k*TAU/5;
    rounded(wheel,graphite,s*.19,.15*sin(a),.15*cos(a),.019,.034,.205,.005).rotation.x=-a;
   }
   weldGroup(wheel);
   // Recess the dark liner behind the tire so the opposite wheel cannot show through.
   const well=mesh(new THREE.CircleGeometry(.427,44,-.45,Math.PI+.9),graphite,shell);
   well.position.set(s*.674,rad,e*axle);well.rotation.y=Math.PI/2;
   skin(shell,graphite,seq(52,t=>{
    const z=e*axle+.409*cos(Math.PI*t),y=rad+.409*sin(Math.PI*t);
    return [[s*.67,y,z],[s*section(z)[0]*.959,y,z]]
   }))
  }
  B(graphite,s*.937,.153,0,.09,.071,2.22,.02);
  B(paint,s*.925,.21,0,.075,.078,2.15,.026);
  line(graphite,[[-1.01,.927],[-.35,.913],[.57,.921],[1.06,.953]].map(([z,x])=>[s*x,.232,z]),.006);
  for(const z of [-.98,.21,1.13]){
   line(graphite,seq(12,t=>{
    const d=z+(z>1?.25*t:z<0?.075*t:0);
    return [s*section(d)[0]*(.974+.025*t),mix(.242,belt(d)-.066,t),d]
   }),.004)
  }
  for(const z of [.01,1.08])B(roof,s*section(z)[0],belt(z)-.105,z,.016,.025,.153,.008);
  B(graphite,s*.956,.907,-.7,.269,.035,.058).rotation.z=s*.3;
  B(roof,s*1.054,.96,-.711,.194,.091,.156,.043);
  B(alloyMat,s*1.058,.962,-.632,.146,.063,.012);
  B(ice,s*1.09,.962,-.788,.106,.009,.009)
 }
 // Fastback canopy: one curved roofline with separate windshield, roof and side glazing.
 const cabin=[
  [-1.22,.846,.795],[-1.05,.954,.762],[-.66,1.205,.708],[-.32,1.366,.665],
  [.04,1.427,.643],[.49,1.445,.633],[.88,1.405,.635],[1.2,1.317,.65],
  [1.58,1.176,.675],[1.88,1.064,.703],[2.11,.982,.744]
 ];
 const curve=new THREE.CatmullRomCurve3(cabin.map(row=>new V(...row)));
 const canopy=t=>{const {x:z,y:h,z:w}=curve.getPoint(t);return {z,w,h}};
 for(const s of [-1,1]){
  function edge(t,f){
   const {z,w,h}=canopy(t);
   return [s*mix(w,section(z)[0]*.89,f),mix(h-.042,belt(z)+.003,f),z]
  }
  for(const [from,to,mat] of [[0,.34,glass],[.34,.635,roof],[.635,1,glass]]){
   skin(shell,mat,seq(30,t=>{
    const {z,w,h}=canopy(mix(from,to,t));
    return seq(8,u=>[s*u*w,h-.042*u**3,z])
   }))
  }
  skin(shell,glass,seq(75,t=>seq(8,u=>edge(t*(.685+.085*u),u))));
  line(paint,seq(55,t=>edge(t,0)),.032);
  line(roof,seq(48,t=>edge(t,.988)),.016);
  line(roof,seq(8,t=>edge(.449+.02*t,t)),.036);
  skin(shell,paint,seq(20,t=>seq(8,f=>edge(mix(.685+.085*f,1,t),f))));
  line(roof,seq(20,t=>edge(.685+.085*t,t)),.012);
  // Dark twin stripes with a narrow body-colour gap.
  for(const [a,b] of [[-L,-1.23],[2.12,L]]){
   skin(shell,graphite,seq(35,t=>{
    const z=mix(a,b,t),y=section(z)[2]+.004;
    return [[s*.016,y,z],[s*.131,y-.001,z]]
   }))
  }
 }
 // Wide front splitter and teardrop running lights.
 B(graphite,0,.164,-2.456,1.846,.058,.31,.026);
 B(black,0,.335,-L-.005,1.216,.255,.04,.018);
 for(let k=0;k<4;k++)B(satin,0,.246+k*.052,-L-.029,1.17-k*.042,.009,.009);
 for(const s of [-1,1]){
  B(graphite,s*.725,.37,-2.516,.214,.281,.117,.048).rotation.y=-s*.26;
  for(let i=0;i<3;i++)B(satin,s*.735,.294+i*.065,-2.582,.125,.009,.025).rotation.y=-s*.26;
  B(paint,s*.619,.352,-2.559,.043,.285,.055).rotation.z=-s*.27;
  const head=(z,u,lift=0)=>{
   const [w,h,c]=section(z);
   const profile=[[.58,mix(c,h,.28)],[.74,h-.012],[.85,h+.009],[.92,h],[.967,h-.026]];
   let i=1;while(i<profile.length-1&&profile[i][0]<u)i++;
   const [x0,y0]=profile[i-1],[x1,y1]=profile[i];
   return [s*w*u,mix(y0,y1,(u-x0)/(x1-x0))+.006+lift,z]
  };
  const lamp=(t,k,lift=0)=>{
   const z=-2.486+.453*t,span=.127*max(0,sin(Math.PI*t))**.68;
   return head(z,.73+.136*t+span*k,lift)
  };
  skin(shell,roof,seq(30,t=>seq(8,u=>lamp(t,u*2-1))));
  line(ice,[...seq(16,t=>lamp(.9-.87*t,-.77,.009)),...seq(16,t=>lamp(.03+.87*t,.77,.009))],.012);
  for(const t of [.32,.49])line(ledWhite,[lamp(t,-.56,.011),lamp(t,.55,.011)],.012);
  line(graphite,seq(20,t=>{
   const z=-2.32+t*1.08,[w,h,c]=section(z);
   return [s*w*(.51+.034*t),mix(c,h,.22)+.004,z]
  }),.004)
 }
 // Wraparound tail light, diffuser, endplates and fixed inverted wing.
 B(graphite,0,.785,L+.004,1.64,.116,.048,.023);
 B(signal,0,.806,L+.031,1.44,.021,.015);
 for(const s of [-1,1]){
  const loop=[[s*.63,.806,L+.04],[s*.786,.805,L+.034],[s*.874,.794,2.49],[s*.92,.779,2.366],
   [s*.925,.739,2.367],[s*.892,.721,2.47],[s*.78,.724,L+.026],[s*.52,.745,L+.034]];
  line(lensRed,loop,.029);line(signal,loop.map(([x,y,z])=>[x+s*.01,y,z+.018]),.014);
  brakes.push(flare(shell,s*.68,.795,L+.092,0xff1029,.63,.22));
  B(roof,s*.77,.488,2.51,.147,.314,.146,.06).rotation.y=s*.21;
  B(signal,s*.773,.407,2.59,.025,.116,.012);
  B(graphite,s*.418,1.086,2.236,.047,.245,.132,.016).rotation.x=.39;
  B(graphite,s*.831,1.208,2.308,.029,.119,.346,.014).rotation.x=-.1;
  B(accent,s*.847,1.208,2.309,.005,.018,.271).rotation.x=-.1
 }
 B(roof,0,1.197,2.302,1.673,.048,.288,.022).rotation.x=-.096;
 B(graphite,0,1.229,2.428,1.668,.034,.046);
 B(graphite,0,.242,2.485,1.778,.219,.218,.06);
 for(let i=-3;i<=3;i++)B(satin,i*.211,.186,2.502,.023,.161,.31,.007).rotation.x=-.16;
 B(roof,0,.425,L+.003,.649,.185,.037);
 box(shell,plate,0,.43,L+.028,.508,.121,.013);
 function badge(text,x,y,w,h){
  const label=basic(0xffffff,{transparent:true,map:texture(512,96,(c,W,H)=>{
   c.font='bold 72px Arial';c.fillStyle='#131920';c.textAlign='center';c.fillText(text,W/2,74,W-18)
  })});
  const m=mesh(new THREE.PlaneGeometry(w,h),label,shell);m.position.set(x,y,L+.007)
 }
 badge('X I A O M I',0,.643,.46,.082);badge('SU7  Ultra',.546,.558,.236,.055);
 // Cockpit, seats and panoramic screen.
 B(graphite,0,.514,.34,1.66,.23,2.79,.07);
 for(const s of [-1,1]){
  B(graphite,s*.38,.794,.44,.487,.624,.165,.075).rotation.x=.14;
  B(graphite,s*.38,1.137,.505,.263,.216,.138,.058);
  B(accent,s*.38,1.068,.432,.23,.018,.011);
 }
 B(graphite,0,.767,-.822,1.65,.19,.67,.077);
 B(roof,0,.888,-.527,.438,.245,.035);
 const display=texture(512,256,()=>{}),ctx=display.image.getContext('2d');
 const panel=mesh(new THREE.PlaneGeometry(.407,.216),basic(0xffffff,{map:display}),shell);
 panel.position.set(0,.888,-.507);
 let lastReading='';
 function dashboard(car){
  const speed=Math.round(abs(car.v)*3.6),level=Math.round(car.boost*100);
  const state=car.firing?'BOOST':car.regen>0?'REGEN':'DRIVE',key=speed+' '+level+state;
  if(key===lastReading)return;
  lastReading=key;
  ctx.fillStyle='#0a1523';ctx.fillRect(0,0,512,256);
  ctx.fillStyle='#9fbcd4';ctx.font='bold 21px Arial';ctx.fillText('SU7   /   ULTRA',61,42);
  ctx.fillStyle='white';ctx.font='bold 78px Arial';ctx.fillText(speed,66,132);
  ctx.font='bold 23px Arial';ctx.fillStyle='#93adbf';ctx.fillText('km/h',205,132);
  ctx.fillStyle=car.firing?'#ffcf12':'#45f7ce';ctx.fillText(state,104,174);
  ctx.fillRect(110,189,level*1.5,7);
  ctx.fillStyle='#293f53';ctx.fillRect(110+level*1.5,189,(100-level)*1.5,7);
  display.needsUpdate=true
 }
 dashboard({v:0,boost:1});
 B(black,-.356,.886,-.637,.32,.105,.09);
 B(ice,-.356,.88,-.588,.222,.008,.006);
 steering.position.set(-.356,.842,-.394);steering.rotation.x=-.29;
 mesh(new THREE.TorusGeometry(.16,.018,8,32),graphite,steering);
 rounded(steering,satin,0,0,0,.305,.046,.033);
 rounded(steering,graphite,0,-.023,.019,.143,.123,.04);
 rounded(steering,accent,0,.16,0,.016,.036,.04);
 driverHead.position.set(-.356,spec.eye,.226);
 mesh(new THREE.SphereGeometry(.108,12,10),graphite,driverHead);
 weldGroup(shell);
 return {root,shell,steering,driverHead,wheels,brakes,jets,glass,rad,spec,paint,dashboard}
}
