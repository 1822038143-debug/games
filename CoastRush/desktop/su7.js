'use strict';
// Original SU7 Ultra bodywork in metres. +Z points towards the rear.
function su7Ultra(spec,paint){
 const root=new THREE.Group(),shell=new THREE.Group(),steering=new THREE.Group(),driverHead=new THREE.Group();
 const wheels=[],brakes=[],jets=[],rad=.358,L=spec.length/2,axle=1.5;
 root.add(shell);scene.add(root);shell.add(steering,driverHead);
 const glass=glossy(new THREE.MeshPhysicalMaterial({color:0x0c1825,ior:1.52,roughness:.11,transparent:true,opacity:.86,side:THREE.DoubleSide,depthWrite:false}),.14);
 const roof=glossy(new THREE.MeshPhysicalMaterial({color:0x101721,ior:1.52,roughness:.14,side:THREE.DoubleSide}),.15);
 const accent=basic(0xffbd0a),ice=basic(0xc9faff),signal=basic(0xff273b);
 const B=(...args)=>rounded(shell,...args),line=(...args)=>pipe(shell,...args);
 const sh=mesh(new THREE.PlaneGeometry(3.03,6.3),carShadow,root);
 sh.rotation.x=-Math.PI/2;sh.position.y=.022;
 // Smooth longitudinal stations: plan half-width, fender crown and centre height.
 // End sections bend back round the corners in plan and roll under in elevation.
 const nose=-L+.066,tail=L-.054;
 const stations=[
  [nose,.822,.586,.524],[-2.426,.886,.659,.581],[-2.30,.928,.727,.637],
  [-2.08,.956,.792,.689],[-1.73,.979,.849,.753],[-1.48,.983,.867,.784],
  [-1.15,.966,.866,.835],[-.78,.946,.866,.872],[-.18,.931,.891,.89],
  [.48,.94,.928,.927],[.92,.965,.957,.946],[1.38,.984,.995,.978],
  [1.69,.981,1.004,.984],[1.98,.963,.999,.989],[2.25,.944,.988,.982],
  [2.404,.912,.975,.987],[2.474,.873,.945,.979],[tail,.815,.879,.914]
 ];
 const seq=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
 function ease(a,b,v){
  const t=clamp((v-a)/(b-a),0,1);
  return t*t*(3-2*t)
 }
 function section(z){
  let i=1;while(i<stations.length-1&&stations[i][0]<z)i++;
  const a=stations[i-1],b=stations[i],p=stations[max(0,i-2)],q=stations[min(stations.length-1,i+1)];
  const len=b[0]-a[0],t=clamp((z-a[0])/len,0,1);
  return [1,2,3].map(k=>{
   const m=(b[k]-p[k])/(b[0]-p[0]),n=(q[k]-a[k])/(q[0]-a[0]);
   return mix(a[k],b[k],t*t*(3-2*t))+t*(1-t)*len*((1-t)*m-t*n)
  })
 }
 const belt=z=>section(z)[1];
 function longitudinal(z,u,y){
  const end=ease(1.92,abs(z<0?nose:tail),abs(z));
  const corner=(z<0?.126:.095)*u*u+.094*u**6;
  const tuck=(z<0?.050:.076)*ease(.43,.155,y)+.032*ease(z<0?.45:.83,z<0?.58:.94,y);
  return z-Math.sign(z)*end*(corner+tuck)
 }
 function crown(z,u,sectionAtZ=section(z)){
  const [w,h,c]=sectionAtZ;
  const recess=.49*ease(-1.17,-.98,z)*ease(2.08,1.89,z)*(1-ease(.55,.84,u));
  const flare=ease(.34,.86,u),roll=max(0,(u-.82)/.18);
  const y=mix(c,h,flare)-.079*roll**2.65-.014*sin(Math.PI*u)**2-recess;
  return [w*u,y,longitudinal(z,u,y)]
 }
 // Side surfaces, shut lines, flush handles and the lower decal share a
 // single section function. Preserve the wheel-arch cut through the loft.
 function flank(z,t,profile=section(z)){
  const [w,h]=profile,d=abs(abs(z)-axle),r=rad+.043;
  const bottom=d<r?rad+sqrt(r*r-d*d):mix(rad,.156,ease(r,r+.045,d));
  const y=mix(h-.079,bottom,t);
  const hollow=ease(.48,.95,d);
  const stepIn=.046*ease(.48,.16,y)+.020*hollow*sin(Math.PI*t)**2;
  const shoulder=.008*sin(Math.PI*t*2)*exp(-t*2);
  return [w-stepIn+shoulder,y,longitudinal(z,1,y)]
 }
 function atHeight(z,y){
  const top=flank(z,0)[1],base=flank(z,1)[1];
  return flank(z,clamp((top-y)/(top-base),0,1))
 }
 // The bumper perimeter follows the top and side curves exactly.
 function bumper(e,u,t){
  const z=e<0?nose:tail,profile=section(z);
  const upper=crown(z,u,profile),edge=flank(z,t,profile);
  const y=mix(upper[1],.156,t);
  return [edge[0]*u,y,longitudinal(z,u,y)]
 }
 const track=seq(164,t=>mix(nose,tail,t));
 for(const e of [-1,1]){
  for(const side of [-1,1])for(const d of [.394,.398,.4,.401,.403,.414,.424,.436,.444])track.push(e*axle+side*d);
  for(let k=1;k<10;k++)track.push((e<0?nose:tail)-e*.001*k*k)
 }
 track.sort((a,b)=>a-b);
 const sideGraphic=basic(0xffffff,{transparent:true,depthWrite:false,map:texture(1024,96,c=>{
  c.fillStyle='#181f2b';c.fillRect(0,74,1024,17);
  c.font='italic 900 67px Arial';c.fillText('ULTRA',416,64);
  for(const x of [0,650])for(let j=0;j<6;j++){
   c.fillRect(x,8+j*10,x?374:382,2+j*.6)
  }
 })});
 B(graphite,0,.184,0,1.61,.125,4.43,.05);
 for(const s of [-1,1]){
  const side=([x,y,z])=>[s*x,y,z];
  skin(shell,paint,track.map(z=>{
   const profile=section(z);
   return [...seq(24,u=>side(crown(z,u,profile))),...seq(13,t=>side(flank(z,t,profile))).slice(1)]
  }));
  for(const e of [-1,1]){
   skin(shell,paint,seq(13,t=>seq(24,u=>side(bumper(e,u,t)))));
   const wheel=tire(rad,e<0?.266:.286);
   wheel.position.set(s*.807,rad,e*axle);wheels.push(wheel);root.add(wheel);
   function disc(radius,depth,x,mat){
    const part=mesh(new THREE.CylinderGeometry(radius,radius,depth,48),mat,wheel);
    part.rotation.z=Math.PI/2;part.position.x=s*x
   }
   disc(.272,.02,.132,graphite);
   disc(.207,.012,.147,satin);
   disc(.095,.022,.15,black);
   for(const [radius,width,mat] of [[.263,.01,graphite],[.256,.0035,accent],[.206,.003,alloyMat]]){
    const rim=mesh(new THREE.TorusGeometry(radius,width,6,56),mat,wheel);
    rim.rotation.y=Math.PI/2;rim.position.x=s*(radius>.25?.174:.153)
   }
   // Paired curved spokes meet at the hub. The brake carrier turns with
   // the upright but stays still while the tire rolls.
   const carrier=new THREE.Group();wheel.add(carrier);wheel.carrier=carrier;
   rounded(carrier,accent,s*.162,0,-e*.164,.016,.201,.064,.008);
   for(let k=0;k<5;k++){
    const a=k*TAU/5;
    for(const dir of [-1,1]){
     const point=(r,da,x)=>[s*x,r*sin(a+dir*da),r*cos(a+dir*da)];
     pipe(wheel,graphite,[point(.043,.12,.18),point(.105,.185,.188),point(.244,.314,.174),point(.262,.34,.17)],.015);
     pipe(wheel,alloyMat,[point(.073,.155,.196),point(.139,.224,.199),point(.247,.317,.188)],.003);
    }
    const bolt=mesh(new THREE.CylinderGeometry(.007,.007,.008,6),alloyMat,wheel);
    bolt.rotation.z=Math.PI/2;bolt.position.set(s*.199,.043*sin(a),.043*cos(a))
   }
   disc(.061,.034,.178,graphite);disc(.029,.01,.197,satin);
   weldGroup(wheel);
   // Recess the dark liner behind the tire so the opposite wheel cannot show through.
   const well=mesh(new THREE.CircleGeometry(.427,44,-.45,Math.PI+.9),graphite,shell);
   well.position.set(s*.674,rad,e*axle);well.rotation.y=Math.PI/2;
   skin(shell,graphite,seq(52,t=>{
    const z=e*axle+.401*cos(Math.PI*t),y=rad+.401*sin(Math.PI*t);
    return [[s*.67,y,z],[s*section(z)[0]*.992,y,z]]
   }))
  }
  const graphic=mesh(new THREE.PlaneGeometry(1.94,.102,48,6),sideGraphic,shell);
  const verts=graphic.geometry.attributes.position;
  for(let i=0;i<verts.count;i++){
   const z=-s*verts.getX(i),y=.292+verts.getY(i)+.024*z*z;
   verts.setXYZ(i,s*(atHeight(z,y)[0]+.003),y,z)
  }
  graphic.geometry.computeVertexNormals();
  // Sculpted sill and lower scallop fading into the rear haunch.
  skin(shell,graphite,seq(36,t=>{
   const z=mix(-1.1,1.1,t),x=section(z)[0],rise=.064*(2*t-1)**6;
   return [[s*(x-.047),.215+rise,z],[s*(x+.006),.164+rise*.5,z],
    [s*(x+.009),.131,z],[s*(x-.077),.127,z]]
  }));
  line(graphite,seq(28,t=>{
   const z=mix(-1.025,1.025,t),y=.219+.029*z*z;
   return [s*(atHeight(z,y)[0]+.002),y,z]
  }),.004);
  for(const z of [-.975,.192,1.02]){
   line(graphite,seq(32,t=>{
    const d=z+(z>1?.32*t*t:z<0?.07*t:.026*sin(t*Math.PI));
    const point=flank(d,1-t*.995);
    point[0]+=.002;
    return side(point)
   }),.0033)
  }
  for(const z of [0,1.02]){
   const y=belt(z)-.117;
   B(roof,s*atHeight(z,y)[0],y,z,.013,.023,.146,.006).rotation.y=s*(z?.05:0)
  }
  line(graphite,[[s*.838,.863,-.69],[s*.934,.886,-.71],[s*1.034,.954,-.72]],.021);
  const mirror=mesh(new THREE.SphereGeometry(1,24,12),roof,shell);
  mirror.scale.set(.117,.051,.093);mirror.position.set(s*1.024,.956,-.732);
  B(alloyMat,s*1.026,.955,-.663,.164,.054,.009);
  line(ice,[[s*.973,.963,-.815],[s*1.058,.962,-.823],[s*1.124,.963,-.783]],.004)
 }
 // Fastback canopy: one curved roofline with separate windshield, roof and side glazing.
 const cabin=[
  [-1.21,.834,.787],[-1.025,.966,.766],[-.64,1.222,.699],[-.301,1.372,.651],
  [.045,1.443,.629],[.404,1.457,.621],[.803,1.414,.628],[1.184,1.32,.642],
  [1.554,1.191,.665],[1.895,1.068,.695],[2.108,.985,.728]
 ];
 const curve=new THREE.CatmullRomCurve3(cabin.map(row=>new V(...row)));
 const canopy=t=>{const {x:z,y:h,z:w}=curve.getPoint(t);return {z,w,h}};
 for(const s of [-1,1]){
  function edge(t,f){
   const {z,w,h}=canopy(t);
   return [s*(mix(w,section(z)[0]*.875,f)+.024*sin(f*Math.PI)),mix(h-.067,belt(z)-.005,f),z]
  }
  for(const [from,to,mat] of [[0,.338,glass],[.338,.607,roof],[.607,1,glass]]){
   skin(shell,mat,seq(30,t=>{
    const {z,w,h}=canopy(mix(from,to,t));
    return seq(8,u=>[s*u*w,h-.067*u**2.75,z])
   }))
  }
  skin(shell,glass,seq(75,t=>seq(8,u=>edge(t*(.685+.085*u),u))));
  line(paint,seq(55,t=>edge(t,0)),.025);
  line(roof,seq(48,t=>edge(t,.988)),.016);
  line(roof,seq(8,t=>edge(.449+.02*t,t)),.036);
  skin(shell,paint,seq(20,t=>seq(8,f=>edge(mix(.685+.085*f,1,t),f))));
  line(roof,seq(20,t=>edge(.685+.085*t,t)),.012);
  // Dark twin stripes with a narrow body-colour gap.
  for(const [a,b] of [[nose,-1.21],[2.11,tail]]){
   skin(shell,graphite,seq(35,t=>{
    const z=mix(a,b,t);
    return [.014,.112].map(x=>{
     const pt=crown(z,x/section(z)[0]);pt[0]*=s;pt[1]+=.003;return pt
    })
   }))
  }
 }
 // Roof sensor above the windshield and a recessed leading lens.
 B(roof,0,1.41,-.155,.268,.099,.21,.046).rotation.x=-.16;
 B(black,0,1.411,-.258,.204,.04,.018,.009);
 B(satin,0,1.42,-.269,.15,.007,.004);
 // Project all trim onto the same swept bumper as the body. This keeps
 // intakes, light bars and diffuser flush through the rounded corners.
 function face(e,x,y,out=.008){
  const z=e<0?nose:tail,u=abs(x)/section(z)[0];
  return [x,y,longitudinal(z,u,y)+e*out]
 }
 function ribbon(e,mat,x0,x1,low,high,out=.008){
  skin(shell,mat,seq(42,t=>{
   const x=mix(x0,x1,t);
   return seq(5,u=>face(e,x,mix(low(x),high(x),u),out))
  }))
 }
 ribbon(-1,black,-.6,.6,x=>.157+.056*(x/.6)**6,x=>.453-.072*(x/.6)**4,.013);
 for(let k=0;k<5;k++){
  const y=.226+k*.044;
  line(satin,seq(27,t=>face(-1,(t-.5)*1.097,y-.013*(2*t-1)**2,.02)),.005)
 }
 for(const e of [-1,1]){
  skin(shell,graphite,seq(60,t=>{
   const x=(t-.5)*1.86,u=abs(x)/.93;
   const z=(e<0?nose:tail)-e*(.105*u*u+.22*u**6),rise=.05*u**6;
   return [[x,.179+rise,z-e*.26],[x,.17+rise,z+e*.047],
    [x,.124+rise,z+e*.05],[x,.122,z-e*.29]]
  }))
 }
 const emblem=mesh(new THREE.SphereGeometry(1,20,10),alloyMat,shell);
 emblem.scale.set(.046,.007,.037);emblem.position.set(0,.607,-2.39);emblem.rotation.x=-.48;
 for(const s of [-1,1]){
  const side=([x,y,z])=>[s*x,y,z];
  // C-shaped air curtains and lateral dive planes.
  skin(shell,roof,seq(22,t=>{
   const y=.192+t*.274,a=.621+.041*t,b=.79-.052*t**3;
   return seq(12,u=>side(face(-1,mix(a,b,u),y,.018)))
  }));
  line(graphite,seq(16,t=>side(face(-1,.62+.043*t,.2+.26*t,.025))),.016);
  for(let k=0;k<2;k++){
   const y=.248+k*.087;
   skin(shell,graphite,seq(20,t=>{
    const x=s*(.765+.19*sin(t*1.44)),z=-2.354+.31*t;
    return [[x-s*.073,y+.084*t*t,z],[x+s*.02,y+.084*t*t,z],[x+s*.013,y-.015+.084*t*t,z]]
   }))
  }
  // Swept water-drop lamps with a continuous perimeter and crossed projectors.
  const lamp=(t,k,lift=.006)=>{
   const z=mix(nose+.013,-2.015,t);
   const span=.157*max(0,sin(Math.PI*t))**.69;
   const pt=crown(z,.738+.113*t+span*k);
   pt[1]+=lift;
   return side(pt)
  };
  skin(shell,roof,seq(36,t=>seq(12,u=>lamp(t,u*2-1))));
  line(ice,[...seq(25,t=>lamp(.94-.92*t,-.87,.012)),...seq(25,t=>lamp(.02+.92*t,.87,.012))],.008);
  for(const sign of [-1,1]){
   const beam=u=>lamp(.45+sign*.142*u,u*.73,.015);
   line(satin,seq(12,t=>beam(t*2-1)),.012);
   line(ledWhite,seq(12,t=>{
    const a=beam(t*2-1);a[1]+=.011;return a
   }),.005)
  }
  line(graphite,seq(27,t=>{
   const a=crown(-2.367+t*1.151,.466+.084*t);
   a[1]+=.003;return side(a)
  }),.003);
  // Rear lamp loops taper into the quarters.
  const loop=[face(1,.49,.811,.027),face(1,.71,.809,.028),face(1,.815,.8,.029),
   [.898,.794,2.26],[.926,.776,2.162],[.926,.74,2.194],[.885,.72,2.325],
   face(1,.745,.721,.031),face(1,.597,.742,.033),face(1,.422,.775,.031)];
  skin(shell,lensRed,[loop.slice(0,5).map(side),loop.slice(5).reverse().map(side)]);
  line(lensRed,loop.map(side),.025);
  line(signal,loop.map(([x,y,z])=>[s*(x+.01),y,z+.018]),.011);
  brakes.push(flare(shell,s*.68,.797,tail+.02,0xff1029,.63,.22));
  skin(shell,graphite,seq(22,t=>seq(8,u=>side(face(1,.664+.11*u+.018*t,.234+.36*t,.017)))));
  line(signal,seq(15,t=>side(face(1,.743,.345+.205*t,.028))),.009);
  B(graphite,s*.418,1.086,2.236,.044,.249,.132,.016).rotation.x=.39;
  B(graphite,s*.831,1.208,2.308,.025,.107,.318,.012).rotation.x=-.1;
  B(accent,s*.845,1.208,2.309,.004,.013,.259).rotation.x=-.1
 }
 ribbon(1,lensRed,-.62,.62,x=>.758-.02*x*x,()=>.841,.019);
 line(signal,seq(44,t=>face(1,1.12*(t-.5),.811,.033)),.011);
 skin(shell,roof,seq(52,t=>{
  const x=1.66*(t-.5),y=1.198+.019*(2*t-1)**2,z=2.314-.077*(2*t-1)**2;
  return [[x,y,z-.14],[x,y+.019,z-.08],[x,y+.024,z+.11],[x,y+.039,z+.14],
   [x,y+.01,z+.14],[x,y-.022,z],[x,y,z-.14]]
 }));
 ribbon(1,graphite,-.807,.807,()=>.159,x=>.306+.063*(x/.8)**4,.023);
 for(let i=-3;i<=3;i++){
  const x=i*.204,z=face(1,x,.25)[2];
  B(satin,x,.195,z-.06,.017,.14,.21,.006).rotation.x=-.23
 }
 ribbon(1,roof,-.318,.318,()=>.34,x=>.505-.017*(x/.318)**4,.01);
 box(shell,plate,0,.423,tail+.016,.508,.121,.013);
 function badge(text,x,y,w,h){
  const label=basic(0xffffff,{transparent:true,map:texture(512,96,(c,W,H)=>{
   c.font='bold 72px Arial';c.fillStyle='#131920';c.textAlign='center';c.fillText(text,W/2,74,W-18)
  })});
  const m=mesh(new THREE.PlaneGeometry(w,h,16,1),label,shell);
  const verts=m.geometry.attributes.position;
  for(let i=0;i<verts.count;i++)verts.setXYZ(i,...face(1,x+verts.getX(i),y+verts.getY(i),.006))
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
 const cluster=texture(512,160,()=>{}),meter=cluster.image.getContext('2d');
 const binnacle=mesh(new THREE.PlaneGeometry(.279,.087),basic(0xffffff,{map:cluster}),shell);
 binnacle.position.set(-.356,.886,-.589);
 let lastReading='',lastMeter='';

 function dashboard(car){
  const speed=Math.round(abs(car.v)*3.6),level=Math.round(car.boost*100);
  const state=car.firing?'BOOST':car.regen>0?'REGEN':'DRIVE',key=speed+' '+level+state;
  if(lastMeter!==key){
   meter.fillStyle='#09111d';meter.fillRect(0,0,512,160);
   meter.fillStyle='#d5e6f7';meter.font='bold 29px Arial';meter.textAlign='center';
   meter.fillText(car.v<-.05?'R':car.v>.05?'D':'N',105,84);
   meter.fillText(level+'%',407,84);
   meter.fillStyle='#ffffff';meter.font='bold 84px Arial';meter.fillText(speed,256,90);
   meter.font='bold 20px Arial';meter.fillText('km/h',256,114);
   meter.fillStyle='#213346';meter.fillRect(68,126,376,6);
   meter.fillStyle=car.firing?'#ffca00':'#35edcd';meter.fillRect(68,126,3.76*level,6);
   lastMeter=key;cluster.needsUpdate=true
  }
  if(chongqing && car.x!=null){
   const tick=Math.floor(time*10);
   if(tick===lastReading)return;
   lastReading=tick;
   cqDashboard(ctx,car,speed,level,state);
   display.needsUpdate=true;
   return
  }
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
 steering.position.set(-.356,.842,-.394);steering.rotation.x=-.29;
 const rimPath=new THREE.CatmullRomCurve3([[0,.16],[.102,.131],[.158,.046],[.153,-.061],
  [.095,-.138],[0,-.144],[-.095,-.138],[-.153,-.061],[-.158,.046],[-.102,.131]].map(([x,y])=>new V(x,y,0)),true);
 mesh(new THREE.TubeGeometry(rimPath,64,.018,10,true),graphite,steering);
 rounded(steering,accent,0,.16,0,.014,.038,.04,.007);
 for(const s of [-1,1]){
  pipe(steering,satin,[[s*.015,-.04,0],[s*.029,-.085,0],[s*.06,-.141,0]],.012);
  rounded(steering,satin,s*.094,0,0,.124,.052,.032,.012);
  rounded(steering,black,s*.1,.002,.015,.063,.042,.014,.007);
  rounded(steering,alloyMat,s*.105,.004,.023,.018,.021,.009,.004);
  for(const y of [-.008,.01])box(steering,ice,s*.084,y,.023,.008,.002,.002);
  const key=mesh(new THREE.CylinderGeometry(.014,.014,.009,20),s<0?accent:signal,steering);
  key.rotation.x=Math.PI/2;key.position.set(s*.083,-.034,.017)
 }
 rounded(steering,graphite,0,-.013,.019,.14,.114,.04,.019);
 rounded(steering,satin,0,.003,.04,.039,.032,.005,.002);
 for(const x of [-.011,-.004,.003,.011])box(steering,alloyMat,x,.003,.043,.003,.014,.001);
 box(steering,alloyMat,-.004,.009,.043,.015,.003,.001);
 weldGroup(steering);
 driverHead.position.set(-.356,spec.eye,.226);
 mesh(new THREE.SphereGeometry(.108,12,10),graphite,driverHead);
 weldGroup(shell);
 return {root,shell,steering,driverHead,wheels,brakes,jets,glass,rad,spec,paint,dashboard}
}
