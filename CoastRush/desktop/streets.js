'use strict';
const nearJunction=(a,r)=>junctions.some(j=>abs(j.x-a.x)<r&&abs(j.s-a.s)<r);
function cityReserved(x,s,r){
 if(!chongqing&&(abs(x)<580&&s>1840||abs(x)<580&&s> -950&&s<1400||x>1860&&s> -675&&s<300))return true;
 const n=Math.ceil((r+18)/48);
 for(let i=-n;i<=n;i++)for(let k=-n;k<=n;k++){
  for(const q of urbanIndex.get(urbanCell(x+48*i,s+48*k))||[]){
   if(abs(q.x-x)<q.w+r&&abs(q.s-s)<q.w+r)return true
  }
 }
 return false
}
function streetOpening(a,j){
 if(!nearJunction(a,110))return false;
 if(tokyo&&junctions.some(q=>(q.a===a.street||q.b===a.street)&&hypot(q.x-a.x,q.s-a.s)<34))return true;
 const b=pos(a,j*a.w,1.5),q=cityMatch(b.x,-b.z,a.lift,a.street);
 if(!q||q.edge>2.7)return false;
 const road=avenues[q.street];
 const along=(b.x-q.x)*sin(q.h)+(-b.z-q.s)*cos(q.h);
 return road===main||!((q.l<.1&&along< -3)||(q.l>road.len-.1&&along>3))
}
function signalGreen(j,north){
 return ((time+Math.floor(abs(j.x+j.s)*.01))%24<12)===north
}
function buildStreets(ctx){
 const {walls,light,concrete,trim,tower,facade,glow}=ctx;
 const posts=new Batch(),water=new Batch();
 function arrowBoard(q,text,caption,co=0x126064){
  const tex=texture(768,160,(c,w,h)=>{
   c.fillStyle='#'+color(co).getHexString();c.fillRect(0,0,w,h);
   c.strokeStyle='#c3efeb';c.lineWidth=4;c.strokeRect(6,6,w-12,h-12);
   c.textAlign='center';c.fillStyle='#fff';c.font='bold 63px Microsoft YaHei';c.fillText(text,384,80,706);
   c.font='bold 30px Arial';c.fillStyle='#c8fbff';c.fillText(caption,384,131,710)
  });
  const plate=mesh(new THREE.PlaneGeometry(11.5,2.4),basic(0xffffff,{map:tex}));
  plate.position.copy(pos(q,0,-.28,8.4));plate.rotation.y=-q.h;
  for(const j of [-1,1])rod(pos(q,j*(q.w+.5)),pos(q,j*(q.w+.5),0,8.5),.12,0x6b7690);
  rod(pos(q,-q.w-.5,0,8.4),pos(q,q.w+.5,0,8.4),.15,0x60778c)
 }
 // Tapered barriers terminate outside the crossing envelope. Grade-separated
 // routes retain their rails and have solid undersides, even over a junction.
 for(const road of avenues.slice(1)){
  const id=road.street,bridge=chongqing||id>=7||tokyo&&id===5,ramp=id>=8;
  for(let i=0;i<road.length-1;i++){
   const a=road[i],b=a.next,w=a.w,y=.062+id*.003;
   const band=(batch,x,z,h,c,u=0,v=1)=>batch.quad(pos(a,x,0,h),pos(a,z,0,h),pos(b,z,0,h),pos(b,x,0,h),color(c),a.l/14,b.l/14,u,v);
   const open=nearJunction(a,tokyo?50:21);
   for(let k=0;k<4;k++)band(paving,w*(k*.5-1),w*(k*.5-.5),y,0xffffff,k/4,(k+1)/4);
   if(!open){
    if(!ramp)for(const z of [-.17,.17])band(lines,z-.065,z+.065,.113,0xffbb57);
    if(i%4===0)for(const z of ramp?[0]:[-2*w/3,-w/3,w/3,2*w/3])band(lines,z-.073,z+.073,.111,0xbad5e9)
   }
   if(bridge){
    band(concrete,-w,w,-1.36,0x263244);
    if(!chongqing&&i%13===0&&a.lift>3.5&&!nearJunction(a,72)){
     const q=cityMatch(a.x,a.s,0,id);
     if(!q||q.edge>8){
      block(up(pos(a),-a.lift-15),3.3,a.lift+13.5,3.25,0x47516a,a.h);
      block(up(pos(a),-2.6),w*1.48,1.23,2.9,0x465062,a.h)
     }
    }
   }
   band(turf,-w,w,-.65,0x152032);
   for(const j of [-1,1]){
    if(streetOpening(a,j))continue;
    const p=pos(a,j*w),q=pos(b,j*w);
    const top=bridge?1.02:.48;
    walls.quad(up(p,-1.48),up(q,-1.48),up(q,top),up(p,top),color(bridge?0x586581:0x555e6e),a.l/6,b.l/6,-.37,top/4);
    trim(light,p,q,top-.076,top,bridge?0x3bd6f6:0xd99849);
    if(!open)band(lines,j*(w-.52),j*(w-.68),.109,0xd8e6f6);
    if(!bridge){
     if(nearJunction(a,72)&&cityMatch(pos(a,j*(w+5)).x,-pos(a,j*(w+5)).z,a.lift,id)?.edge<6)continue;
     band(concrete,j*w,j*(w+6),.22,0x354154);
     if(i%3===0)band(concrete,j*w,j*(w+6),.227,0x414c61)
    }else{
     if(i%4===0)trim(light,p,q,.51,.62,0xffaf43);
     if(i%10===0&&!open)band(lines,-.04,.04,.112,0xffd067);
     if(id===7&&a.s> -970&&a.s< -510){
      trim(concrete,p,q,1.02,3.14,0x334965);
      trim(light,p,q,1.42,1.47,0x608fa2);
      rod(p,up(p,3.24),.055,0x7794b3,.055,4)
     }
    }
    if(i%12===0&&!nearJunction(a,tokyo?260:65)){
     const base=pos(a,j*(w+.15)),end=pos(a,j*(w-2.35),0,9.4);
     rod(base,up(base,9),.115,0x4b5771,.087,5);
     rod(up(base,9),end,.083,0x97acc0,.068,4);
     trim(light,end,pos(a,j*(w-3.45),0,9.4),-.18,0,id===1?0xffdb8d:0xffefcd);
     glow(end,7,7,id===1?0xffac4a:0xffc584,a)
    }
   }
  }
 }
 for(const j of junctions.filter(j=>j.signal)){
  const q={...j,h:0};
  for(let k=0;k<4;k++){
   q.h=k*Math.PI/2;
   const w=avenues[k%2?j.a:j.b][0].w;
   const base=pos(q,w+.82,-18),bulb=pos(q,4,-18,6.8);
   rod(base,up(base,6.8),.123,0x43546a);
   rod(up(base,6.8),bulb,.088,0x59647a);
   block(up(bulb,-.54),2.23,1.08,.23,0x121924,q.h);
   const face=mesh(new THREE.CircleGeometry(.29,12),basic(0x40ff99));
   face.position.copy(pos(q,4,-18.16,6.81));face.rotation.y=-q.h;
   citySignals.push({j,north:k%2===0,face});
   for(let z=.52;z<w-.7;z+=1.15){
    const a=pos(q,z,-16,.119),b=pos(q,z+.58,-16,.119);
    lines.quad(a,b,pos(q,z+.58,-13.4,.119),pos(q,z,-13.4,.119),color(0x8596ac))
   }
   const dir=avenues[k%2?j.a:j.b];
   const local=stationOn(dir,j.x,j.s),h=k===0||k===1?1:-1;
   const at=sample(clamp(local.l-92*h,1,dir.len-1),dir);
   if(!nearJunction(at,43)){
    at.h+=h>0?0:Math.PI;
    arrowBoard(at,'↰  '+avenues[k%2?j.b:j.a].title+'  ↱','JUNCTION    /    90 m')
   }
  }
 }
 if(chongqing){cqSigns(arrowBoard);return}
 if(tokyo){
  for(const [id,d,back,name,en] of [
   [1,110,false,'新宿 ↑　中央通り','SHINJUKU / CENTRAL AVE'],
   [2,780,false,'上野 ↑　浅草 →','UENO / ASAKUSA'],
   [3,720,false,'皇居外苑　東京駅 →','IMPERIAL PALACE / TOKYO STATION'],
   [5,avenues[5].len*.22,false,'芝浦 ↑　台場 →','RAINBOW BRIDGE / ODAIBA'],
   [6,avenues[6].len*.45,false,'台場　湾岸線 →','ODAIBA / BAY SHORE']
  ]){
   const q=sample(d,avenues[id]);if(back)q.h+=Math.PI;
   if(!nearJunction(q,40))arrowBoard(q,name,en,id===5?0x12427e:0x075557)
  }
  return
 }
 for(const [id,d,back,name,en] of [
  [0,203,0,'← 长安街   ↑ 东三环','GUOMAO   /   CHANG’AN AVE'],
  [0,4244,0,'↑ 北三环   奥体 →','OLYMPIC PARK'],
  [1,4320,1,'↑ 长安街   东城高架 ↗','ELEVATED ROAD   /   NORTH'],
  [2,3030,0,'↑ 平安大街   高架 ↗','ELEVATED ROAD   /   SOUTH'],
  [7,132,0,'↑ 东城高架   北三环','NORTH   /   VIADUCT'],
  [7,3370,1,'↑ 东城高架   南三环','SOUTH   /   VIADUCT'],
  [7,2230,1,'平安大街 ↗   ↑ 南三环','EXIT   /   PING’AN AVE'],
  [6,3940,0,'↑ 奥体中心','OLYMPIC PARK']
 ]){
  const q=sample(d,avenues[id]);if(back)q.h+=Math.PI;
  if(!nearJunction(q,40))arrowBoard(q,name,en,id===7?0x12427e:0x075557)
 }
 // Drop the city floor with the western cutting. Include it in the tested terrain mesh.
 const floorPt=(x,s)=>P(x,min(.46,ground(x,s)-.85),s);
 for(let x=-2550;x<2550;x+=50)for(let s=-2200;s<2750;s+=50){
  const tone=sin(x*29+s*63);
  turf.quad(floorPt(x,s),floorPt(x+50,s),floorPt(x+50,s+50),floorPt(x,s+50),color(tone>.52?0x233442:0x1b2b37))
 }
 // Low historic blocks give way to office towers near the ring.
 const footprints=[];
 for(const a of avenues.slice(1,7)){
  for(let d=70;d<a.len;d+=58)for(const j of [-1,1]){
   const q=sample(d,a,j*rand(49,62)),{x,s}=q;
   if(cityReserved(x,s,31)||abs(x-470)<255&&abs(s+1370)<262||abs(x+440)<240&&abs(s-150)<504)continue;
   if(footprints.some(b=>abs(b.x-x)<44&&abs(b.s-s)<44))continue;
   footprints.push(q);
   const old=abs(x)<830&&abs(s)<1480;
   const h=old?rand(5,14):rand(19,x>860?128:73);
   tower(x,s,rand(28,44),rand(25,40),h,old?0xcaa282:0x9eb4d2,old?0xffb467:[0x52d7ff,0x80aaff,0xcb89c2,0xffb249][Math.floor(rnd()*4)]);
   if(old)block(P(x,h,s),43,1.2,38,0x423a38)
  }
 }
 // Mid-rise blocks visible from the viaduct, keeping the full ramp envelope clear.
 for(let x=1120;x<1860;x+=89)for(let s=-829;s<1300;s+=105){
  if(cityReserved(x,s,42)||footprints.some(b=>abs(b.x-x)<54&&abs(b.s-s)<49))continue;
  const u=.5+.5*cos(x*381+s*97);
  tower(x,s,38+u*15,39,12+u**3*63,0x9faed1,u>.6?0x8dd4ff:0);
  block(P(x,-5,s),58,14,51,0x273851);
  block(P(x,8,s),59,.44,52,u>.4?0xffbd7b:0x658eac)
 }
 // Tree-lined avenues. Each crown has lobes and a tapered, lit trunk.
 const crowns=new Batch();
 const foliage=texture(256,256,c=>{
  for(let i=0;i<3800;i++){
   const t=rand(0,TAU),r=rand(0,1)**.58*(110+10*sin(t*9));
   const x=128+cos(t)*r,y=128+sin(t)*r;
   c.fillStyle='hsl('+rand(86,147)+', '+rand(22,49)+'%, '+(rand(12,41)+(128-y)*.085)+'%)';
   c.beginPath();c.ellipse(x,y,rand(1.6,6),rand(2.7,9),rand(-2,2),0,TAU);c.fill()
  }
 });
 for(const a of avenues.slice(1,7))for(let l=13;l<a.len;l+=16)for(const side of [-1,1]){
  const q=sample(l,a,side*(a[0].w+3.8));
  if(nearJunction(q,84)||abs(q.x)<340&&abs(q.s+310)<35)continue;
  if(a.street===3&&side===1&&q.x>138&&q.x<550)continue;
  const base=pos(q,0,0,.15),h=rand(3,5.4);
  rod(base,up(base,h),.2,0x392c29,.1,4,posts);
  for(let u=0;u<3;u++){
   const v=up(base,h+1+u*.66).add(P(sin(u*2.1)*1.16,0,cos(u*2.1)*1.3));
   const radius=rand(1.47,2.4);
   rod(up(base,h*.62),v,.124,0x45392d,.04,4,posts);
   for(let k=0;k<3;k++){
    const t=k*Math.PI/3+q.x%3,axis=P(cos(t)*radius*1.32,0,sin(t)*radius*1.32);
    const a=up(v,-radius).sub(axis),b=up(v,-radius).add(axis);
    crowns.quad(a,b,up(b,2.24*radius),up(a,2.24*radius),color([0x567782,0x607885,0x768c90][u]))
   }
  }
 }
 for(const [b,name] of [[posts,'urban-trees'],[crowns,'urban-foliage']]){
  const m=basic(0xffffff,{vertexColors:true,map:b===crowns?foliage:null,alphaTest:b===crowns?.42:0});m.userData.detailRange=560;b.finish(m).name=name
 }
 function palace(x,s,w,levels,plinth=7,style=0){
  const base=ground(x,s),roofColor=style?0x33536d:0xc77719;
  const body=(y,u,h,v,co)=>block(P(x,base+y,s),u,h,v,co);
  body(-14,w,14+plinth,w*.45,0x922f21);
  body(plinth-.35,w+1,.65,w*.46,0xf6d6a1);
  for(let i=-2;i<=2;i++){
   const p=P(x+w*.137*i,base,s-w*.226);
   block(p,w*.063,plinth*.68,.28,0x160e12);
   trim(light,up(p,plinth*.74),up(p,plinth*.74).add(P(.7,0,0)),0,.72,0xffa331)
  }
  let y=plinth;
  for(let level=0;level<levels;level++){
   const r=w*(.43-level*.054),t=w*.064;
   body(y,1.59*r,t,r*.72,0x79291b);
   for(let i=-6;i<=6;i++){
    const a=P(x+i*r*.132,base+y,s-r*.378);
    rod(a,up(a,t),.24,0xd44621,.24,6);
    if(i<6)trim(light,up(a,.62),up(a,.62).add(P(r*.126,0,0)),0,t*.61,0xffb149)
   }
   y+=t;
   for(const side of [-1,1]){
    const pt=(f,k)=>P(x+f*r*(1.07-.31*k),base+y+t*(.75*k*k+.41*abs(f)**6*(1-k)),s+side*r*.52*(1-k));
    for(let u=0;u<24;u++){
     const f=u/12-1,g=f+1/12;
     for(let k=0;k<4;k++)concrete.quad(pt(f,k/4),pt(g,k/4),pt(g,(k+1)/4),pt(f,(k+1)/4),color(roofColor).multiplyScalar(.57+.13*k));
     trim(light,pt(f,0),pt(g,0),-.21,.04,0xffcc63);
     rod(pt(f,0),pt(f,1),.06,0xffb53c,.052,4,light)
    }
    for(const sign of [-1,1])concrete.tri(pt(sign,0),pt(sign,1),pt(sign,0).add(P(0,0,-side*r*1.04)),color(0x883c1c))
   }
   y+=t*.8
  }
 }
 // North to south: bell and drum towers, Jingshan, palace, gate and Qianmen.
 palace(82,1170,61,2,13,1);palace(80,974,76,2,15);
 palace(0,504,58,2,15);palace(0,205,117,2);palace(0,16,96,2);
 for(const side of [-1,1]){
  block(P(side*262,-8,132),5,19,512,0x933d2a);
  block(P(0,-8,132+side*256),525,19,5,0x933d2a);
  for(const z of [-124,388])palace(side*262,z,46,2);
  for(const z of [-4,131,236])palace(side*147,z,62,1)
 }
 palace(0,-215,157,2,12);
 for(const j of [-1,1])block(P(j*163,-6,-215),169,18,9,0xa73d21);
 palace(84,-962,83,2,18,1);palace(-79,-1601,74,2,17,1);
 // Theatre, its ribs, and the shallow reflecting pool west of the square.
 function pool(x,s,w,d){
  const p=(a,b)=>P(x+a*w,.96,s+b*d);
  water.quad(p(-1,-1),p(1,-1),p(1,1),p(-1,1),color(0x173c5c))
 }
 pool(-216,-470,144,111);pool(-287,130,20,270);
 const dome=(t,f)=>P(-216+111*cos(t)*cos(f),1+53*sin(f),-470+84*sin(t)*cos(f));
 for(let i=0;i<76;i++)for(let k=0;k<12;k++){
  const a=i*TAU/76,b=(i+1)*TAU/76,f=k*Math.PI/24,g=f+Math.PI/24;
  const glass=abs(cos(a))<.17;
  concrete.quad(dome(a,f),dome(b,f),dome(b,g),dome(a,g),color(glass?0xe89c48:0x7692b0).multiplyScalar(.43+.54*sin(f)+.14*cos(a*3)));
  rod(dome(a,f),dome(a,g),.16,glass?0xffd468:0x95c0f0,.16,4,light)
 }
 // Light the approach to the temple without placing fixtures in the traffic lanes.
 block(P(438,-1,-1224),212,2,194,0x666667);
 for(let j=-1;j<=1;j+=2){
  block(P(438+j*119,-1,-1101),212,4.1,4,0x9a3927);
  for(let i=0;i<16;i++){
   const foot=P(438+j*(18+13*i),1,-1097);
   rod(foot,up(foot,4.8),.09,0x4b3541);
   rod(up(foot,4),up(foot,4.8),.41,0xff9a42,.41,8,light)
  }
 }
 // Hall of Prayer, stepped marble terraces, colonnades and blue glazed roofs.
 const circle=(i,r,h)=>P(438+r*cos(i*TAU/48),h,-1224+r*sin(i*TAU/48));
 const drum=(y,top,r,r2,tint)=>{for(let i=0;i<48;i++)concrete.quad(circle(i,r,y),circle(i+1,r,y),circle(i+1,r2,top),circle(i,r2,top),color(tint).multiplyScalar(.77+.23*cos(i*.131)))};
 for(let k=0;k<3;k++){
  drum(4*k-4,4*k+1,66-7*k,66-7*k,0xc0bdb5);
  const y=9+16*k,r=37-k*7;
  drum(y,y+10,r*.68,r*.68,0xa33822);
  drum(y+1.3,y+7.5,r*.682,r*.682,0x412429);
  drum(y+7.5,y+9.4,r*.72,r*.72,0x28647c);
  drum(y+9.4,y+10,r*.72,r,0x1b233e);
  drum(y+10,y+16,r,r*.49,0x275691);
  for(let i=0;i<48;i+=2){
   const a=circle(i,r*.69,y),b=circle(i,r*.69,y+9.5);
   rod(a,b,.52,0xc94121,.52,6);
   rod(up(a,7.65),up(b,-1),.7,0xffb753,.7,6,light);
   for(let u=1;u<=3;u++){
    const col=r*.684;
    rod(circle(i+u*.5,col,y+1.3),circle(i+u*.5,col,y+7.5),.11,0xf2a353,.11,4,light)
   }
   const R=66-7*k;
   rod(circle(i,R,4*k+1),circle(i,R,4*k+2.45),.32,0xdacdc1,.32,5);
   rod(circle(i,R,4*k+2.2),circle(i+2,R,4*k+2.2),.15,0xdfc3ae,.15,4)
  }
  for(let i=0;i<48;i++){
   rod(circle(i,r,y+10),circle(i+1,r,y+10),.31,0xffbd43,.31,4,light);
   rod(circle(i,r,y+10),circle(i,r*.49,y+16),.13,0x84caff,.13,4,light)
  }
 }
 drum(57,67,12,.5,0x3878bc);rod(circle(0,0,67),circle(0,0,71),1.8,0xffc446,.35,6,light);
 // National Aquatics Center, west of the stadium.
 const bubbles=texture(1024,320,c=>{
  c.fillStyle='#00639b';c.fillRect(0,0,1024,320);
  for(let y=-32;y<368;y+=48)for(let x=-48;x<1080;x+=58){
   const cx=x+(y%96===-32||y%96===64?29:0),g=c.createRadialGradient(cx, y,2,cx,y,34);
   g.addColorStop(0,'#094688');g.addColorStop(1,'#36dffc');c.fillStyle=g;
   c.beginPath();for(let k=0;k<=6;k++)c.lineTo(cx+33*cos(k*TAU/6+.524),y+32*sin(k*TAU/6+.524));
   c.fill();c.strokeStyle='#83e8ff';c.stroke()
  }
 });
 const cube=new Batch();
 const corners=[[-307,2125],[-76,2125],[-76,2290],[-307,2290]].map(([x,s])=>P(x,-2,s));
 for(let i=0;i<4;i++){const a=corners[i],b=corners[(i+1)%4];cube.quad(a,b,up(b,49),up(a,49),white)}
 cube.finish(basic(0xffffff,{map:bubbles})).name='water-cube';
 water.finish(basic(0xffffff,{vertexColors:true})).name='palace-water'
}
