'use strict';
function buildTokyoWorld(ctx){
 const {light,concrete,windows,tower,trim,glow}=ctx;
 const bay=new THREE.Shape();
 bay.moveTo(780,-970);bay.lineTo(900,-780);bay.lineTo(1220,-680);bay.lineTo(1510,-740);
 bay.lineTo(1780,-820);bay.lineTo(2010,-980);bay.lineTo(2110,-1270);bay.lineTo(2050,-1570);
 bay.lineTo(1510,-1670);bay.lineTo(1060,-1580);bay.lineTo(820,-1370);bay.closePath();
 const water=mesh(new THREE.ShapeGeometry(bay,48),new THREE.MeshPhongMaterial({
  color:0x123d59,emissive:0x061523,shininess:110,specular:0x7dbbd3
 }));
 water.rotation.x=-Math.PI/2;water.position.y=-11.3;water.name='tokyo-bay-water';
 function tokyoTower(x,s,height,body=0x8ea6c4,accent=0xffa43b){
  tower(x,s,54,48,height,body,accent,true);
  const base=ground(x,s);
  for(const y of [height*.34,height*.69]){
   const r=28*(1-y/height);
   const a=P(x-r,base+y,s),b=P(x+r,base+y,s);
   trim(light,a,b,-.35,.35,accent)
  }
 }
 // Tokyo Tower, Tokyo Skytree and the station district are separated from roads.
 tokyoTower(-800,80,142,0xff7f43,0xffd477);
 tokyoTower(1060,1080,226,0x9bbbd6,0x55d8ff);
 tower(-630,900,34,33,118,0xc4b9a4,0xffcf84,true);
 tower(-820,750,42,36,82,0x9db4c9,0x69c9f0);
 tower(520,340,46,38,111,0x829cba,0xe4b87c);
 tower(720,450,43,36,89,0xb3bed0,0x70cdeb);
 // A pair of lit pylons and fan cables mark the Rainbow Bridge approach.
 const bridge=avenues[5];
 for(const l of [bridge.len*.38,bridge.len*.67]){
  const q=sample(l,bridge),top=pos(q,0,0,72);
  for(const side of [-1,1]){
   const foot=pos(q,side*15.5,0,0),head=pos(q,side*15.5,0,70);
   rod(foot,head,.74,0xe0e8f2,.64,8,concrete);
   trim(light,head.clone().add(P(-6,0,0)),head.clone().add(P(6,0,0)),-.36,.36,0xffd78b);
   for(let k=-4;k<=4;k++){
    const deck=pos(q,side*(12.4+abs(k)*.32),0,0),cable=pos(q,side*15.5,0,70-abs(k)*6.4);
    rod(deck,cable,.095,0xaac9df,.065,4,light)
   }
  }
  glow(top,24,22,0x48cfff,q)
 }
 // Dense but varied mid-rise blocks with lane-facing sign bands.
 const palette=[0x8799b4,0x9cb4ca,0x9c8ea1,0xb3a58c,0x657f9a,0x7585aa];
 const accents=[0xffa651,0x57c9ec,0xff6986,0xffd987,0x61d7bc];
 let n=0;
 for(let x=-1500;x<=1500;x+=142)for(let s=-1150;s<=1250;s+=151){
  if(avenues.some(a=>a.some(q=>hypot(q.x-x,q.s-s)<70)))continue;
  if(x>1050&&s< -700)continue;
  const seed=Math.sin(x*12.9898+s*78.233)*43758.5453,u=seed-Math.floor(seed);
  const h=22+u*92,w=29+(1-u)*20,d=28+u*17,co=palette[Math.floor(u*palette.length)];
  tower(x,s,w,d,h,co,u>.53?accents[Math.floor(u*accents.length)]:0,false);n++
 }
 // Low canal-side lighting and storefront-like frontage around the bay district.
 for(let i=0;i<16;i++){
  const q=sample((i+.5)*bridge.len/16,bridge);
  if(i%2===0){const p=pos(q,13,0,1);rod(p,up(p,8),.13,0x43536b,.09,5,light);glow(up(p,8),7,7,0xffbf73,q)}
 }
}
