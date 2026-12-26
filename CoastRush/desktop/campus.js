'use strict';
let renderLake=(force=false)=>{};
function leafTexture(){
 return texture(384,384,c=>{
 for(let k=0;k<138;k++){
 let t=rand(0,TAU),r=(119+32*sin(t*5)+16*cos(t*9))*sqrt(rnd()),cx=192+cos(t)*r,cy=192+sin(t)*r;
 for(let j=0;j<82;j++){
 let x=cx+rand(-37,37),y=cy+rand(-37,37);
 let f=clamp(Math.floor(rand(95,260)-.21*y+38),45,255);
 c.fillStyle='rgb('+f+','+f+','+f+')';c.beginPath();c.ellipse(x,y,rand(1,6),rand(1,3.4),rand(0,TAU),0,TAU);c.fill()
 }
 }
 });
}
function paintCampusMap(c){
 for(let [poly,col] of [[shore,'#4fbbce'],[island,'#86924c']]){
 c.beginPath();for(let [x,s] of poly)c.lineTo(x,-s);c.closePath();c.fillStyle=col;c.fill()
 }
}
function showRegion(car){
 let closest=landmarks.map(l=>[l,hypot(car.x-l.x,car.s-l.s)]).sort((a,b)=>a[1]-b[1])[0];
 $('region').textContent=closest[1]<153?'◆  '+closest[0].name:''
}
if(campus)buildYanyuan();
function buildYanyuan(){
 scene.fog=new THREE.FogExp2(0xffe7ca,.00172);
 const stone=0xe6cfb6,slate=0x535561,ink=0x272e37,ivory=0xf9e9d0,bronze=0xc9a263,redwood=0xa23322;
 const windowsBatch=new Batch(),canopy=new Batch();
 const glassGrid=texture(512,512,(c,w,h)=>{
 const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#8da9c2');g.addColorStop(.55,'#4f6b81');g.addColorStop(1,'#273f4c');
 c.fillStyle=g;c.fillRect(0,0,w,h);
 for(let i=0;i<90;i++){
 c.fillStyle='rgba(13,29,37,.18)';c.beginPath();c.arc(rand(0,512),rand(336,650),rand(14,64),0,TAU);c.fill()
 }
 for(let i=0;i<8;i++){
 c.fillStyle='#203345';c.fillRect(i*64,0,i%2?4:9,h);c.fillRect(0,[0,46,128,423,504][i],512,7);
 c.fillStyle='#bfd6d7';c.fillRect(i*64+7,0,2,h);
 }
 });
 function frame(u,v,angle=0){
 let x=X(u),s=S(v),c=cos(angle),a=sin(angle);
 function pt(i,y,f){return P(x+i*c-f*a,y,s-i*a-f*c)}
 function box(i,y,f,w,h,d,col){block(pt(i,y,f),w,h,d,col,angle)}
 function fence(i,f,w,d){let t=pt(i,0,f);structures.push([t.x,-t.z,w/2,d/2,angle])}
 function pane(i,y,f,w,h,col=0xffffff){
 windowsBatch.quad(pt(i-w/2,y,f),pt(i+w/2,y,f),pt(i+w/2,y+h,f),pt(i-w/2,y+h,f),color(col))
 }
 function sign(i,y,f,w,h,name,bg='#14272e',fg='#ffce62'){
 let map=texture(1024,192,(c,W,H)=>{
 c.fillStyle=bg;c.fillRect(0,0,W,H);c.lineWidth=6;c.strokeStyle=fg;c.strokeRect(8,8,W-16,H-16);
 c.fillStyle=fg;c.textBaseline='middle';c.textAlign='center';c.font='bold 138px KaiTi, STKaiti, serif';c.fillText(name,W/2,102,W-56)
 });
 let ob=mesh(new THREE.PlaneGeometry(w,h),basic(0xffffff,{map}));ob.position.copy(pt(i,y,f));ob.rotation.y=-angle
 }
 function roof(i,y,f,w,d,rise,flip=.5){
 // Flared corners over a curved tile field, with individual rolls and a raised ridge.
 let span=max(.09,(w-d)*.46);
 function vertex(t,b,side){
 let half=mix(w*.5,span,b);
 return pt(i+t*half,y+rise*(.36*b+.64*b*b)+flip*Math.pow(abs(t),7)*(1-b),f+side*(1-b)*d*.5)
 }
 for(let side of [-1,1]){
 let seg=Math.ceil(w/.78);
 for(let k=0;k<seg;k++){
 let t=k*2/seg-1,n=t+2/seg;
 for(let j=0;j<5;j++){
 let low=j/5,high=(j+1)/5,one=vertex(t,low,side),two=vertex(n,low,side);
 env.quad(one,two,vertex(n,high,side),vertex(t,high,side),color(k%2?0x51555c:0x62656a).multiplyScalar((side>0?.93:.7)+.04*j));
 if(!j)env.quad(one,two,up(two,-.42),up(one,-.42),color(0x27272f))
 }
 }
 let a=vertex(side,0,1),b=vertex(side,0,-1),mid=vertex(side,1,1);
 env.tri(a,b,mid,color(slate));rod(a,mid,.19,0x767675);rod(b,mid,.19,0x767675);
 rod(mid,up(mid,flip*.86),.29,0x807a68,.14)
 }
 box(i,y+rise,f,span*2,.46,.57,0x818078);
 box(i,y-.47,f,w-2,.35,d-2,ink)
 }
 return {pt,box,fence,pane,sign,roof}
 }
 function library(){
 const {pt,box,fence,pane,roof,sign}=frame(738,550,-Math.PI/2);
 box(0,0,-14,115,19.6,83,stone);fence(0,-14,115,83);
 box(0,19,-4,82,5,59,stone);
 box(0,0,29,55,24,6,0x766e68);
 for(let j=0;j<5;j++){
 for(let k=-2;k<=2;k++){
 pane(k*9.45,1+j*4.53,32.12,8.74,3.57);
 box(k*9.45,.65+j*4.53,32.24,9.25,.42,.93,ivory)
 }
 }
 for(let i of [-1,1]){
 box(i*40.7,0,28,31.6,19.6,16,stone);box(i*40.7,18.9,28,32.8,.65,17,ivory);
 fence(i*40.7,28,32,16);
 for(let j=0;j<4;j++)for(let k=0;k<5;k++){
 let u=i*(28.5+6.13*k);pane(u,1.26+j*4.57,36.1,5.1,3.16);
 box(u,1+j*4.57,36.1,5.65,.24,.46,ivory);
 box(u+i*2.84,0,36.2,.54,19,.54,0xefe1cc)
 }
 }
 for(let k=-3;k<=3;k++){
 box(k*8,0,32.58,.89,24.36,1.05,ivory);
 box(k*8,22.7,32.58,1.75,.8,2,0x88755d);
 for(let j of [-1,1])rod(pt(k*8,22.75,33),pt(k*8+j*2.15,24.7,33),.15,stone)
 }
 roof(0,25,17,66,37,4.1,1.95);
 sign(0,23.2,33.35,13,2.05,'北京大学图书馆');
 for(let j=0;j<7;j++)box(0,j*.125,42-j*.64,30,.14,1.45,ivory);
 for(let i of [-1,1])box(i*8,.3,38,1,5.8,1,0x6a7478);
 for(let k=-15;k<15;k++){
 const edge=(n,f)=>pt(n*.71,6.5+1.76*cos(n*.102),f);
 env.quad(edge(k,32.3),edge(k+1,32.3),edge(k+1,41),edge(k,41),color(0xa3c6d7));
 rod(edge(k,41),edge(k+1,41),.17,ivory);if(k%3===0)rod(edge(k,32),edge(k,41),.095,0xe2eaee)
 }
 box(0,0,77,32,.021,73,0xd4c5af)
 }
 function hall(){
 const {pt,box,fence,pane,sign,roof}=frame(752,657,-Math.PI/4);
 const cladding=0xd7aa8e;
 box(0,0,-6,68,16,44,cladding);fence(0,-6,68,44);
 box(0,12,-3,25,12,30,0xe0b69c);roof(0,24,-3,27,31,3,.12);
 for(let x of [-10,-7,7,10])box(x,13,12.16,1.04,9,.47,0x68483a);
 for(let i=0;i<18;i++)box(0,13+i*.61,12.04,23,.048,.06,0xb78f7f);
 rod(pt(0,18.7,12.25),pt(0,18.7,12.53),1.67,0x8d6e56,1.67,32);
 rod(pt(0,18.7,12.54),pt(0,18.7,12.6),1.41,0x58748b,1.41,28);
 box(0,18.7,12.64,.11,2.7,.05,ink);box(0,18.7,12.64,2.7,.11,.05,ink);
 for(let j of [-1,1]){
 box(j*36,0,-2,13,17,36,cladding);roof(j*36,17,-2,14,29,2,.18);
 pane(j*36,14.55,16.05,11,1.85);fence(j*36,-2,13,36)
 }
 box(0,0,16.04,67,11,.2,0x59443f);
 for(let k=-6;k<=6;k++){
 let x=k*5.14;pane(x,.18,16.24,4.6,4);pane(x,6.15,16.24,4.73,3.55);
 for(let offset of [-2.18,2.18])box(x+offset,.1,20.82,.47,10.9,.59,ivory);
 }
 for(let y of [4.58,9.8,11])box(0,y,18.66,68,y===11?.58:1.29,5.55,stone);
 sign(0,5.29,21.53,12.4,1.6,'百周年纪念讲堂','#d9baa1','#7e3c2a');
 box(0,.001,44,87,.021,53,0xe2d3c2);
 for(let i=-6;i<=6;i++){
 box(i*6,.024,43,.15,.004,47,0x8d8179);box(0,.024,43+i*3.8,77,.004,.12,0x8d8179)
 }
 box(0,.04,39,13,.66,9,ink);box(0,.71,39,12.53,.05,8.51,0x688493);fence(0,39,13,9)
 }
 function gatehouse(){
 let {pt,box,sign,roof,fence}=frame(493,395,Math.PI/2);
 box(0,0,0,27,5,4,redwood);
 for(let side of [-1,1]){
 box(side*22,0,-1,18,3.6,2,0xc0402d);box(side*22,3.6,-1,18,.44,2.6,slate)
 }
 for(let j=-1;j<=1;j++){
 box(j*7.7,.12,2.08,6.8,4.25,.12,0x681e16);
 for(let k=-5;k<=5;k++)for(let l=0;l<6;l++)rod(pt(7.7*j+k*.52,.65+l*.54,2.15),pt(7.7*j+k*.52,.65+l*.54,2.25),.087,bronze);
 }
 for(let x of [-12,-4,4,12])rod(pt(x,0,3.05),pt(x,5.6,3.05),.39,redwood,.35,12);
 box(0,4.62,2.76,27,1.55,2,0x195556);
 for(let j=-17;j<=17;j++)box(j*.765,5.34,3.95,.39,.71,.9,0x217685);
 box(0,5.09,3.92,26,.12,.15,bronze);roof(0,6.56,0,30,10,2.5,.78);
 sign(0,5.48,4.58,6.24,2.04,'北京大学');fence(0,0,27,6);
 for(let j of [-1,1]){let a=pt(j*7,4.42,4.1);rod(a,up(a,1.28),.69,0xe63a1f,.65,16);rod(up(a,-.16),a,.34,bronze)}
 }
 function tower(){
 let base=P(X(801),0,S(443));
 function ring(y,h,r,b,c){rod(up(base,y),up(base,y+h),r,c,b,8)}
 ring(0,.85,7.3,7.3,0xab9682);ring(.85,.76,6.75,6.43,0xbca18b);
 ring(1.61,6,4.91,4.88,0x898177);solid(base.x,-base.z,7);
 for(let i=0;i<13;i++){
 let y=7.58+i*2.08,r=4.88-i*.108;
 ring(y-.45,.45,r+.19,r+.53,0x6c6055);ring(y,.22,r+.83,r+.83,0x3f3f42);
 ring(y+.22,.21,r+1.16,r+1.16,0x22272b);
 ring(y+.43,.58,r+1.12,r-.075,0x515364);
 if(i<12)ring(y+1.01,1.09,r-.08,r-.118,0x97897d);
 for(let j=0;j<8;j++){
 let t=(j+.5)*TAU/8,a=up(base,y-.12);a.x+=cos(t)*r*.922;a.z+=sin(t)*r*.922;
 let dx=cos(t),dz=sin(t);a.x+=dx*.14;a.z+=dz*.14;
 a.y=y-.97;block(a,.49,.61,.12,0x302c27,t-Math.PI/2);
 if(!i){
 let off=up(a,-4.6);block(off,1.14,3.47,.17,0x453830,t-Math.PI/2);
 for(let d of [-1,1]){let k=off.clone();k.x+=dz*d*1.61;k.z-=dx*d*1.61;rod(k,up(k,4.79),.18,0x867364)}
 }
 for(let q of [-1,0,1]){
 let k=up(a,.57);k.x+=q*dz;k.z-=q*dx;
 let b=k.clone();b.x+=dx*.76;b.z+=dz*.76;b.y+=.5;
 rod(k,b,.13,0x645846,.21,4)
 }
 let end=up(base,y+.43);end.x+=cos(j*TAU/8)*(r+1.28);end.z+=sin(j*TAU/8)*(r+1.28);
 rod(end,up(end,.39),.1,0x363638,.036,5)
 }
 }
 ring(33.3,1.63,4.16,.68,slate);ring(34.93,.88,.78,.27,bronze);ring(35.81,1.19,.21,.04,0xb88849)
 }
 library();hall();tower();gatehouse();

 const filled=[];
 function school(u,v,w,d,h,traditional=false){
 let {pt,box,roof,fence,pane}=frame(u,v);
 box(0,0,0,w,h,d,traditional?0xaf563a:0xccad90);fence(0,0,w,d);
 box(0,0,0,w+.48,1,d+.42,0x999185);
 if(traditional)roof(0,h+.58,0,w+3.5,d+3.2,3,.91);else box(0,h,0,w+.75,.55,d+.86,ivory);
 for(let side of [-1,1])for(let j=1.45;j<h-1.7;j+=3.65){
 for(let x=-w/2+2.5;x<w/2-1;x+=4.45){
 pane(x,j,side*(d*.5+.055),2.79,2.08,0xdfdcbe)
 }
 box(0,j-.35,side*d*.5,w+.25,.23,.54,stone);
 for(let z=-d/2+2;z<d/2-1;z+=4.33)box(side*w*.5,j,z,.12,2.1,2.75,0x414f5e)
 }
 treeShadow(X(u),S(v),h,Math.min(w,d)*.63,2)
 }
 for(let [u,v,w,d,h] of [[573,395,22,61,10],[546,372,42,16,7],[548,423,39,17,7],[609,335,57,22,8],[669,333,46,17,9],[724,308,58,18,9],[749,454,22,17,7],[766,454,22,17,7],[782,454,20,17,7],[682,451,27,18,9],[625,475,21,13,6],[550,447,33,15,8]]){
 if(nearest(X(u),S(v)).d>w/2+5)school(u,v,w,d,h,true)
 }
 for(let [u,v,w,d,h] of [[692,550,20,78,19],[660,550,31,78,14],[609,556,35,82,16],[813,563,42,18,18],[813,586,39,17,14],[817,629,42,19,19],[821,657,35,29,16],[820,681,35,23,16],[755,615,49,19,15],[665,645,113,21,21],[817,342,24,98,11],[861,411,45,26,14],[796,504,28,23,11],[734,494,52,16,11],[612,695,70,22,17],[693,685,39,24,18],[858,610,44,51,24]])school(u,v,w,d,h);
 // Micro-textured foliage on crossed branch clusters. Preserve open views of the facades.
 const leaf=leafTexture();
 const tones=[0x819935,0xc48727,0xe9aa21,0xc56520,0x657629,0x2c543a,0xde8f27,0x8d391c];
 function tree(x,s,h,col){
 let a=P(x,0,s);solid(x,s,.26);rod(a,up(a,h*.87),h*.027,0x694432,.085,6);
 treeShadow(x,s,h*.66,.62,1);
 brush.save();brush.translate(x+h*.82,s-h*1.62);brush.rotate(.49);brush.beginPath();brush.ellipse(0,0,h*.39,h*.73,0,0,TAU);brush.fill();brush.restore();
 let tone=color(col??tones[Math.floor(rand(0,tones.length))]);
 for(let j=0;j<6;j++){
 let t=j*2.4,r=j?(.2+.086*sin(x*j))*h:0;
 let u=up(a,h*(j?rand(.43,.84):.92));u.x+=r*cos(t);u.z+=r*sin(t);
 if(j<4)rod(up(a,h*.34),u,h*.012,0x5d4330,.042,4);
 let sz=h*rand(.185,.345),shade=tone.clone().multiplyScalar(j===0?1.41:rand(.75,1.19));
 for(let k=0;k<3;k++){
 let an=t+k*1.047,vec=P(sz*cos(an),0,sz*sin(an));
 let l=u.clone().sub(vec),b=u.clone().add(vec);
 canopy.quad(up(l,-sz*.85),up(b,-sz*1.02),up(b,sz*.86),up(l,sz),shade)
 }
 }
 }
 function clear(x,s){
 if(insideArea(x,s,shore)||nearest(x,s).d<11.8)return false;
 let u=x/2.15+475,v=620-s/2.15;
 if((u>751&&u<824&&v>522&&v<586)||(u>744&&u<797&&v>650&&v<705)||(u<544&&v>384&&v<409)||(u>754&&u<814&&v>326&&v<440))return false;
 for(let [a,b,w,d,h] of structures)if(abs((x-a)*cos(h)-(s-b)*sin(h))<w+3&&abs((x-a)*sin(h)+(s-b)*cos(h))<d+3)return false;
 return true
 }
 for(let d=0;d<L;d+=rand(10,17))for(let side of [-1,1]){
 let a=sample(d,main,side*rand(11.4,14.5));if(clear(a.x,a.s))tree(a.x,a.s,rand(8,16))
 }
 for(let k=0;k<1180;k++){
 let x=rand(-80,945),s=rand(-257,739);if(clear(x,s))tree(x,s,rand(8,19))
 }
 for(let k=0;k<19;k++){
 let x=X(rand(690,721)),s=S(rand(376,404));if(insideArea(x,s,island))tree(x,s,rand(6,13))
 }
 // Lakeside gardens, low foliage and weeping willow sprays.
 for(let [u,v] of [[765,340],[776,345],[783,436],[754,433],[721,402],[697,381],[687,433],[669,425],[661,386],[709,343],[803,436]]){
 let x=X(u),s=S(v);if(nearest(x,s).d<11.8)continue;
 let h=rand(7.3,10.2);tree(x,s,h,0xb5b542);
 for(let j=0;j<36;j++){
 let t=j*2.4,r=h*rand(.24,.43),a=P(x+cos(t)*r,h*.77,s+sin(t)*r),b=P(x+cos(t)*r*1.1,rand(.3,4.5),s+sin(t)*r*1.1);
 rod(a,b,.078,0x7c8830,.023,3)
 }
 }
 for(let [u,v] of [[794,441],[797,448],[804,444],[809,445],[793,435],[783,437],[797,432],[805,450],[797,461],[776,431],[787,429],[782,440],[786,352],[797,358],[804,367],[809,374],[821,399],[831,410]]){
 if(nearest(X(u),S(v )).d>11.8)tree(X(u),S(v),rand(6,11))
 }
 for(let i=0;i<shore.length;i++){
 let [x,s]=shore[i],[a,b]=shore[(i+1)%shore.length],n=Math.ceil(hypot(a-x,b-s)/2.6);
 for(let j=0;j<n;j++){
 let u=mix(x,a,j/n),v=mix(s,b,j/n);if(nearest(u,v,true).d<activeMap.halfWidth+2.2)continue;solid(u,v,1.52);
 rod(P(u,.006,v),P(u,rand(.22,.89),v),1.84,0x817565,rand(.39,1.44),6)
 }
 }
 for(let d=7;d<L;d+=29){
 let p=sample(d,main,-activeMap.halfWidth-1.3);
 if(insideArea(p.x,p.s,shore)||nearest(p.x,p.s).d<6)continue;
 if(p.s<S(641)&&p.s>S(704)&&p.x>X(722))continue;
 if(abs(p.s-S(550))<25&&p.x>X(764))continue;
 let a=pos(p);rod(a,up(a,5.16),.099,0x303640,.064);rod(up(a,4.97),up(a,5.82),.29,0xffe1a6,.38,6);
 rod(up(a,5.82),up(a,6.1),.57,0x263038,.08);rod(a,up(a,.68),.225,0x333835,.165);
 solid(p.x,p.s,.18)
 }
 for(let j=0;j<3;j++)for(let i=0;i<18;i++){
 let x=-270+i*92,s=850+j*90,h=rand(95,201);
 rod(P(x,0,s),P(x+rand(-60,60),h,s),190,0x697588,rand(13,49),10)
 }
 for(let i=0;i<main.length-1;i++){
 let a=main[i],b=main[i+1];for(let side of [-1,1]){
 let r=side*(activeMap.halfWidth+.34);
 let pt=pos(a,r);if(roads.slice(1).some(arr=>arr.some(v=>hypot(v.x-pt.x,v.s+pt.z)<5)))continue;
 let q=(p,r,y)=>pos(p,r*side,0,y);
 for(let j=0;j<3;j++){
 let f=j/3,u=(j+1)/3-.006;
 const l=(x,y,t)=>q(a,x,y).lerp(q(b,x,y),t);
 env.quad(l((activeMap.halfWidth+.02),.09,f),l((activeMap.halfWidth+.02),.21,f),l((activeMap.halfWidth+.02),.21,u),l((activeMap.halfWidth+.02),.09,u),color(0x857d73));
 env.quad(l((activeMap.halfWidth+.02),.21,f),l((activeMap.halfWidth+.34),.21,f),l((activeMap.halfWidth+.34),.21,u),l((activeMap.halfWidth+.02),.21,u),color(0xd2c4b2));
 }
 }
 }
 for(let k=0;k<17000;k++){
 let pt=sample(rand(0,L),main,(k%2?1:-1)*rand(9,25));
 if(!clear(pt.x,pt.s))continue;
 let a=P(pt.x-.55,.008,pt.s+.12),b=P(pt.x+.55,.008,pt.s-.12),h=rand(.09,.47);
 wild.quad(a,b,up(b,h),up(a,h),color(0xe5ce78));
 }
 wild.finish(basic(0xffffff,{map:grassTuft,vertexColors:true,alphaTest:.45}));
 turf.quad(P(-780,0,-700),P(1690,0,-700),P(1690,0,1300),P(-780,0,1300),white);
 roads.forEach(pave);shadowAtlas.needsUpdate=true;
 const groundMeshes=[];
 for(let batch of [turf,lines,paving,env]){
 let m=batch.finish(shaded(basic(0xffffff,{map:batch===paving?asphalt:null,vertexColors:true}),batch));
 if(batch===turf)m.name='terrain';
 if(batch!==env)groundMeshes.push(m)
 }
 windowsBatch.finish(basic(0xffffff,{vertexColors:true,map:glassGrid}));
 canopy.finish(basic(0xffffff,{vertexColors:true,map:leaf,alphaTest:.46,alphaToCoverage:true}));
 const rt=new THREE.WebGLRenderTarget(768,432),mirror=new THREE.PerspectiveCamera(),vp=new THREE.Matrix4();
 const path=pts=>pts.map(([x,s])=>new THREE.Vector2(x,s));
 let shape=new THREE.Shape(path(shore));shape.holes.push(new THREE.Path(path(island)));
 let water=mesh(new THREE.ShapeGeometry(shape),new THREE.ShaderMaterial({
 uniforms:{vp:{value:vp},reflected:{value:rt.texture},clock:{value:0}},side:THREE.DoubleSide,
 vertexShader:`varying vec4 projected;varying vec3 world;uniform mat4 vp;
 void main(){vec4 p=modelMatrix*vec4(position,1.);world=p.xyz;projected=vp*p;gl_Position=projectionMatrix*viewMatrix*p;}`,
 fragmentShader:`varying vec4 projected;varying vec3 world;uniform sampler2D reflected;uniform float clock;
 void main(){vec2 uv=projected.xy/projected.w*.5+.5;
 float n=sin(world.z*6.+sin(world.x*2.3)+clock*.53)+.6*cos(world.x*3.6+world.z*12.-clock)+.43*sin(world.x*11.+world.z*16.);
 uv.y+=n*.003;uv.x+=.001*n;
 vec3 reflection=texture2D(reflected,clamp(uv,.001,.999)).rgb;
 gl_FragColor=vec4(mix(vec3(.031,.14,.135),reflection,.58)+n*.012,1.);
 #include <colorspace_fragment>
 }`
 }));
 water.rotation.x=-Math.PI/2;water.position.y=.032;
 let frames=0;
 renderLake=(force=false)=>{
 if(hypot(camera.position.x-X(722),camera.position.z+S(390))>480)return;
 if(!force&&frames++%2&&abs(p.v)<.1)return;
 let forward=camera.getWorldDirection(new V());forward.y*=-1;
 mirror.position.copy(camera.position);mirror.position.y=.064-camera.position.y;
 mirror.lookAt(mirror.position.clone().add(forward));mirror.projectionMatrix.copy(camera.projectionMatrix);mirror.updateMatrixWorld();
 vp.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
 water.material.uniforms.clock.value=time;water.visible=false;
 for(let m of groundMeshes)m.visible=false;
 sky.position.copy(mirror.position);
 renderer.setRenderTarget(rt);renderer.render(scene,mirror);renderer.setRenderTarget(null);
 sky.position.copy(camera.position);water.visible=true;
 for(let m of groundMeshes)m.visible=true
 }
}


