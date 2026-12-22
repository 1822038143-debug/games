'use strict';
// A3 Sportback-inspired competition variant. Decals are drawn locally and
// projected onto the body sections so the graphics follow the panel curvature.
function sportback(shell,{paint,w,L,top,belt,axle,level,widthAt,roofWidth,front,back,tail,B,line}){
 const red=new THREE.MeshPhongMaterial({color:0xcd0a22,shininess:97,side:THREE.DoubleSide});
 const ink='#141a21',carmine='#d20e27';
 function decal(map,point,cols=18,rows=6){
 let g=new THREE.PlaneGeometry(1,1,cols,rows),pos=g.attributes.position;
 for(let i=0;i<pos.count;i++)pos.setXYZ(i,...point(g.attributes.uv.getX(i),g.attributes.uv.getY(i)));
 g.computeVertexNormals();
 const m=mesh(g,new THREE.MeshPhongMaterial({map,side:THREE.FrontSide,shininess:18,transparent:true,depthWrite:false,alphaTest:.22,polygonOffset:true,polygonOffsetFactor:-1}),shell);
 m.renderOrder=2;return m
 }
 function poly(c,col,...xy){
 c.fillStyle=col;c.beginPath();for(let j=0;j<xy.length;j+=2)c.lineTo(xy[j],xy[j+1]);c.closePath();c.fill()
 }
 function print(c,txt,x,y,size,col='white'){
 c.fillStyle=col;c.font='italic 1000 '+size+'px Arial';c.textAlign='center';c.fillText(txt,x,y)
 }
 const door=texture(1024,384,c=>{
 poly(c,carmine,0,30,463,275,1024,320,1024,384,443,384,0,183);
 poly(c,ink,0,196,342,384,0,384);
 poly(c,carmine,0,0,288,0,460,160);
 poly(c,ink,654,33,992,33,941,279,603,279);
 print(c,'20',790,228,223);
 print(c,'SKYLINE  RALLY',340,260,50);
 print(c,'quattro',847,357,48);
 poly(c,carmine,483,44,505,111,576,111,519,153,541,217,483,179,425,217,447,153,390,111,461,111)
 });
 const glassMark=texture(768,240,c=>{
 print(c,'20',178,198,227,'#ff521c');print(c,'C R   /   2 0',511,101,55);
 print(c,'RALLY   SPORT',512,173,48)
 });
 const hood=texture(768,512,c=>{
 poly(c,carmine,0,0,178,0,384,445,590,0,768,0,530,512,238,512);
 poly(c,ink,0,60,211,512,150,512,0,256);
 poly(c,ink,768,60,557,512,618,512,768,256);
 print(c,'20',384,216,170,ink)
 });
 decal(hood,(u,v)=>{
 let z=-L+.06+v*.98;
 return [(.5-u)*1.54,level(z)+.016,z]
 },12,26);
 const roofMark=texture(768,512,c=>{
 poly(c,carmine,0,0,114,0,114,512,0,512);
 poly(c,carmine,654,0,768,0,768,512,654,512);
 print(c,'20',384,397,431,ink)
 });
 decal(roofMark,(u,v)=>[(u-.5)*1.46,top+.063,1.32-v*1.06]);
 B(paint,0,top+.1,-.093,.546,.096,.382,.039);
 B(graphite,0,top+.098,-.284,.444,.054,.018);
 for(let j of [-1,1]){
 decal(door,(u,v)=>{
 let z=j*(.5-u)*1.74;
 return [j*widthAt(z)*(.977+.031*v),.249+v*.615,z]
 });
 decal(glassMark,(u,v)=>{
 let f=.09+v*.73;
 return [j*(mix(w*.913,roofWidth,f)+.009),mix(belt-.021,top-.027,f),.868+j*(.5-u)*.968]
 });
 B(graphite,j*.985,.224,0,.126,.093,1.96);
 B(red,j*1.041,.214,0,.02,.043,1.87);
 for(let k of [-1,1]){
 let rows=[];
 for(let r=0;r<=30;r++){
 let a=Math.PI*r/30,z=k*axle+.418*cos(a),y=.355+.418*sin(a),x=widthAt(z);
 rows.push([[j*(x+.029),y,z],[j*(x+.034),y+.082,z],[j*(x+.017),max(y+.096,.878),z],[j*(x-.029),level(z)-.015,z]])
 }
 skin(shell,k===1?red:paint,rows);
 B(graphite,j*.914,.241,k*axle+.429,.237,.29,.048);
 B(red,j*.914,.122,k*axle+.456,.232,.044,.015)
 }
 // Rear aerofoil, upright supports and end plates.
 B(graphite,j*.61,1.402,1.844,.068,.46,.26,.019).rotation.x=-.44;
 B(graphite,j*.932,1.585,1.912,.055,.295,.482,.026);
 B(red,j*.953,1.615,1.93,.022,.162,.424,.009);
 B(red,j*.815,.56,L+.004,.128,.38,.018);
 B(graphite,j*.73,.402,-L-.061,.272,.226,.07);
 for(let k=0;k<4;k++)B(satin,j*.73,.349+k*.047,-L-.102,.225,.015,.026);
 B(black,j*.693,.656,-L-.061,.405,.126,.037);
 B(ledWhite,j*.69,.682,-L-.087,.358,.018,.016).rotation.z=.081*j;
 B(ledWhite,j*.827,.658,-L-.085,.025,.057,.012).rotation.z=-.28*j;
 for(let n=0;n<5;n++)B(ledWhite,j*(.624+.034*n),.638,-L-.084,.015,.027,.009).rotation.z=-.25*j;
 B(black,j*.864,.48,-L-.027,.069,.232,.059);
 B(red,j*.847,.463,-L-.063,.018,.194,.016).rotation.z=-.12*j;
 for(let m=0;m<5;m++){
 let z=-1.31-.068*m;
 B(graphite,j*.425,level(z)+.034,z,.246,.032,.049,.009).rotation.x=-.13
 }
 line(red,[[j*.72,1.35,.316],[j*.736,1.377,1.315],[-j*.682,.984,1.904]],.024);
 line(graphite,[[j*.707,1.36,.35],[j*.74,.98,.34]],.032)
 }
 B(graphite,0,1.614,1.917,1.89,.075,.409,.027).rotation.x=-.096;
 B(graphite,0,1.497,1.943,1.85,.035,.251);
 B(scarlet,0,1.477,2.071,.52,.019,.017);
 const wing=texture(1024,112,c=>print(c,'q u a t t r o',512,91,102));
 decal(wing,(u,v)=>[(u-.5)*1.51,1.606+v*.062,2.128]);
 const rearMark=texture(1024,256,c=>{
 poly(c,carmine,0,0,276,0,360,256,0,256);
 poly(c,carmine,1024,0,748,0,664,256,1024,256);
 print(c,'20',510,202,214,ink);
 print(c,'RALLY',160,147,76);print(c,'SPORT',866,147,72)
 });
 decal(rearMark,(u,v)=>[(u-.5)*1.47,.386+.338*v,L+.031]);
 B(graphite,0,.271,-L-.056,1.951,.065,.215,.018);
 B(red,0,.277,-L-.166,1.886,.028,.017);
 // Chamfered grille and a fine mesh insert.
 const grille=texture(768,384,c=>{
 poly(c,ink,0,120,106,0,662,0,768,120,660,384,108,384);
 c.strokeStyle='#4c5357';c.lineWidth=3;c.save();c.clip();
 for(let i=-400;i<780;i+=28){c.beginPath();c.moveTo(i,0);c.lineTo(i+384,384);c.moveTo(i,384);c.lineTo(i+384,0);c.stroke()}
 c.restore();print(c,'quattro',384,353,52)
 });
 decal(grille,(u,v)=>[(.5-u)*1.135,.295+v*.422,-L-.122]);
 for(let k=0;k<4;k++)for(let j of [-1,1]){
 let o=mesh(new THREE.TorusGeometry(.054,.007,7,25),alloyMat,shell);
 o.position.set((k-1.5)*.085,j<0?.586:.862,j<0?-L-.14:L+.044)
 }
}

