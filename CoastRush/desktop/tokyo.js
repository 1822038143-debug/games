'use strict';
// The waterfront outline is shared with the route map.
const tokyoBay=[[993,-996],[1100,-840],[1340,-775],[1660,-844],[1830,-1000],
 [1800,-1180],[1610,-1470],[1220,-1450],[1010,-1220]];

function tokyoStreets({bulbs,light,concrete,trim,glow}){
 tokyoPavements();
 const crowns=new Batch();
 for(const road of avenues){
  const bridge=road.street===5,wide=road.halfWidth>5;
  const deck=.062+road.street*.003;
  for(let i=0;i<road.length-1;i++){
   const a=road[i],b=a.next;
   const distance=min(a.toJunction,b.toJunction);
   const junction=distance<14;
   function band(batch,x,z,height,tint){
    batch.quad(pos(a,x,0,height),pos(a,z,0,height),pos(b,z,0,height),pos(b,x,0,height),color(tint))
   }
   // Each end uses its own sampled width, including flared junction approaches.
   for(let k=0;k<4;k++){
    const u=k/4,v=(k+1)/4;
    paving.quad(pos(a,a.w*(2*u-1),0,deck),pos(a,a.w*(2*v-1),0,deck),
     pos(b,b.w*(2*v-1),0,deck),pos(b,b.w*(2*u-1),0,deck),white,a.l/14,b.l/14,u,v)
   }
   if(!junction)band(lines,-.066,.066,.109,0xffaa34);
   for(const side of [-1,1]){
    const w=side*road.halfWidth;
    const edge=pos(a,side*a.w),end=pos(b,side*b.w);
    // Stop edge paint at the merge on acute forks.
    if(!junction && (distance>30 || ![edge,end].some(pt=>cityMatch(pt.x,-pt.z,a.lift,road.street)?.edge<.4))){
     if(wide && i%3===0)band(lines,w*.5-.068,w*.5+.068,.11,0xe0e5ea);
     band(lines,w-side*.4,w-side*.54,.108,0xf4f5f5)
    }
    if(distance<30)continue;
    if([edge,end].some(pt=>cityMatch(pt.x,-pt.z,a.lift,road.street)?.edge<7))continue;
    if(bridge){
     trim(concrete,edge,end,-1.65,.48,0x43526b);
     trim(light,edge,end,.45,.51,0xc7dbff);
     trim(concrete,edge,end,.91,1.02,0x8595ab);
     rod(edge,up(edge,1),.045,0x8691a6,.045,4,concrete);
    }else{
     trim(concrete,edge,end,-.65,.2,0x69707a);
     band(concrete,w,w+side*3.3,.2,i%3===0?0x444c59:0x394351);
     band(light,w+side*.74,w+side*1.01,.211,0xb99b48);
     band(concrete,w+side*3.3,w+side*6,.14,0x232a37);
    }
    if(!bridge && i%10===5 && (road.street===3||road.street===6||rnd()<.24)){
     // Ginkgo trees in narrow planting beds leave the tactile path clear.
     const foot=pos(a,w+side*1.81,0,.2);
     block(foot,1.3,.27,2.35,0x5c6874,a.h);
     rod(foot,up(foot,4.6),.132,0x59413b,.078,6,concrete);
     const ht=rand(4.15,5.6);
     for(const j of [-1,0,1]){
      const base=pos(a,w+side*1.81,j*.82,ht-abs(j)*.84);
      const span=j?1.68:2.19;
      const tint=color(j?0x4c8547:0x8db652);
      rod(up(foot,2.5),base,.073,0x51403c,.027,5,concrete);
      for(let k=0;k<3;k++){
       const t=a.h+k*Math.PI/3+j*.6,v=P(span*cos(t),0,-span*sin(t));
       const left=base.clone().sub(v),right=base.clone().add(v);
       crowns.quad(up(left,-span),up(right,-span),up(right,span),up(left,span),tint)
      }
     }
    }
    if(i%10===0){
     const base=pos(a,w+side*(bridge?.12:.48)),bulb=pos(a,w-side*1.6,0,7.9);
     rod(base,up(base,7.6),.084,0x647387,.052,6,concrete);
     rod(up(base,7.6),bulb,.05,0x8292a6,.04,5,concrete);
     trim(bulbs,bulb,pos(a,w-side*2.42,0,7.9),-.085,.035,0xfff5db);
     glow(bulb,5,4,0xffd9a3,a)
    }
   }
   if(bridge){
    band(concrete,-a.w,a.w,-1.62,0x354561);
    if(i%21===0 && a.lift>2)block(up(pos(a),-a.lift-15),4,a.lift+13.5,3.2,0x505f76,a.h)
   }
  }
 }
 const foliage=basic(0xffffff,{vertexColors:true,map:leafTexture(),alphaTest:.46,alphaToCoverage:true});
 foliage.userData.detailRange=420;
 crowns.finish(foliage).name='tokyo-trees';
 for(const j of junctions){
  // The bridge and bay road terminate at an angle. Cap the exposed wedge
  // at shared ends, just below the two overlapping strips of asphalt.
  if([...j.roads].every(id=>id && [avenues[id][0],avenues[id].at(-1)].some(q=>hypot(q.x-j.x,q.s-j.s)<.1))){
   const center=P(j.x,ground(j.x,j.s)+.055,j.s);
   const radius=stationOn(avenues[j.a],j.x,j.s).w;
   const rim=t=>{
    const x=j.x+radius*cos(t),s=j.s+radius*sin(t);
    return P(x,ground(x,s)+.055,s)
   };
   for(let i=0;i<48;i++){
    const u=rim(i*TAU/48),v=rim((i+1)*TAU/48);
    paving.tri(center,u,v,white,[.5,.5,.5+(u.x-j.x)/18,.5+(u.z+j.s)/14,.5+(v.x-j.x)/18,.5+(v.z+j.s)/14])
   }
  }
  for(const id of j.roads){
   const road=avenues[id],center=stationOn(road,j.x,j.s);
   for(const direction of [-1,1]){
    const d=center.l+direction*17;
    if(id && (d<1 || d>road.len-1))continue;
    const q=sample(d,road);
    if(direction>0)q.h+=Math.PI;
    const width=road.halfWidth;
    // Check the entire approach before adding a crossing or signal pole.
    const other=cityMatch(q.x,q.s,q.lift,id);
    if(other && other.edge<width)continue;
    for(let x=-width+.38;x<width-.73;x+=.95){
     lines.quad(pos(q,x,0,.122),pos(q,x+.46,0,.122),pos(q,x+.46,3,.122),pos(q,x,3,.122),color(0xd5dbe2))
    }
    lines.quad(pos(q,-width+.45,-2,.123),pos(q,-.15,-2,.123),pos(q,-.15,-1.62,.123),pos(q,-width+.45,-1.62,.123),white);
    if(!j.signal)continue;
    const pole=pos(q,-width-.62,-2.8),head=pos(q,-2,-2.8,6.1);
    rod(pole,up(pole,6.1),.09,0x8296a4);
    rod(up(pole,6.1),head,.07,0x697584);
    block(up(head,-.32),1.62,.64,.24,0x121b26,q.h);
    for(const x of [-.49,0,.49]){
     const face=mesh(new THREE.CircleGeometry(.176,16),basic(0x23303a));
     face.position.copy(pos(q,-2+x,-2.94,6.1));face.rotation.y=-q.h;
     if(x)citySignals.push({j,north:abs(cos(q.h))>.71,face,red:x>0})
    }
   }
  }
 }
 // Fade the road-specific lamp pattern into a common light level where
 // strips overlap. The asphalt shader reads the weight from vertex red.
 for(const j of junctions){
  for(let i=0;i<paving.xyz.length;i+=3){
   const dx=paving.xyz[i]-j.x;
   if(abs(dx)>30)continue;
   const ds=paving.xyz[i+2]+j.s;
   if(abs(ds)<=30)paving.rgb[i]=clamp((hypot(dx,ds)-15)/15,0,1)
  }
 }
}

function tokyoWaterfront({concrete,light,trim}){
 const outline=tokyoBay.map(([x,s])=>new THREE.Vector2(x,s));
 const land=new THREE.Shape([[-3600,-3100],[3600,-3100],[3600,3100],[-3600,3100]].map(([x,s])=>new THREE.Vector2(x,s)));
 land.holes.push(new THREE.Path(outline));
 const base=mesh(new THREE.ShapeGeometry(land),basic(0x192435));
 base.name='terrain';base.rotation.x=-Math.PI/2;base.position.y=-.4;base.material.userData.flat=true;
 const water=mesh(new THREE.ShapeGeometry(new THREE.Shape(outline)),new THREE.ShaderMaterial({
  side:THREE.DoubleSide,uniforms:{rainTime,cityLight},
  vertexShader:'varying vec3 point;void main(){vec4 p=modelMatrix*vec4(position,1.);point=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader:`varying vec3 point;uniform float rainTime,cityLight;
  void main(){
   vec2 d=point.xz-cameraPosition.xz;
   float ripple=sin(point.z*1.5+rainTime*1.6)+sin(point.x*.27+point.z*3.1-rainTime);
   float lane=atan(d.y,d.x)*17.+ripple*.15;
   float shine=pow(1.-abs(fract(lane)*2.-1.),5.)*fract(sin(floor(lane)*33.)*137.8);
   vec3 col=mix(vec3(.055,.22,.29),vec3(.005,.031,.075),cityLight);
   gl_FragColor=vec4(col*(1.+.09*ripple)+shine*vec3(.39,.56,.74),1.);
   #include <colorspace_fragment>
  }`
 }));
 water.rotation.x=-Math.PI/2;water.position.y=-7;water.name='tokyo-bay-water';
 for(let i=0;i<outline.length;i++){
  const a=outline[i],b=outline[(i+1)%outline.length];
  const start=P(a.x,0,a.y),end=P(b.x,0,b.y);
  trim(concrete,start,end,-8,-.25,0x424c58);
  trim(light,start,end,-.95,-.73,0xffc477)
 }
}

// Suspension cables follow the curved deck. The hangers land beyond the curb.
function rainbowBridge({light,concrete,trim,glow}){
 const road=avenues[5],first=road.len*.28,last=road.len*.71;
 for(const d of [first,last]){
  const q=sample(d,road);
  for(const side of [-1,1]){
   const foot=pos(q,side*9),head=up(foot,66);
   rod(up(foot,-36),head,1.12,0xb4cbe1,.77,8,concrete);
   rod(foot,head,.29,0xe8faff,.22,5,light);
   glow(head,8,7,0x56bcff,q)
  }
  for(const y of [18,55,63])trim(concrete,pos(q,-9),pos(q,9),y,y+2,0xd0deed);
  trim(light,pos(q,-9),pos(q,9),62,62.37,0xd3fbff)
 }
 for(const side of [-1,1]){
  for(const [start,end,y0,y1] of [[56,first,2,65],[first,last,65,65],[last,road.len-46,65,2]]){
   const count=Math.ceil((end-start)/11);
   let prev;
   for(let k=0;k<=count;k++){
    const t=k/count,q=sample(mix(start,end,t),road);
    const y=mix(y0,y1,t)-(y0===y1?55:14)*4*t*(1-t);
    const anchor=pos(q,side*8.2),top=up(anchor,y);
    if(prev)rod(prev,top,.16,0xffefbc,.16,5,light);
    rod(anchor,top,.055,0x9aafc7,.055,4,concrete);
    prev=top
   }
  }
 }
}

function buildTokyoWorld(ctx){
 tokyoWaterfront(ctx);
 rainbowBridge(ctx);
 tokyoBlocks(ctx);
 tokyoLandmarks(ctx)
}

function tokyoBlocks(ctx){
 const {facade,tower,trim,light,concrete,glow}=ctx;
 const signs=new Batch();
 const names=['青山書店','コーヒー','銀座薬局','焼き鳥','東京文具','ラーメン','東都銀行','カメラ','喫茶  月','花と緑','青空酒店','さくら','寿司','山手電器','そば処','ホテル'];
 const inks=['#843045','#176779','#dce9f6','#d15127','#223766','#e6b342','#27776c','#4c316b'];
 const atlas=texture(1024,2048,c=>{
  c.textAlign='center';c.textBaseline='middle';
  names.forEach((title,i)=>{
   const y=i*128;
   c.fillStyle=inks[i%8];c.fillRect(0,y,1024,128);
   c.fillStyle=[2,5].includes(i%8)?'#162038':'#fff6df';
   c.font='bold 80px sans-serif';c.fillText(title,384,y+64,718);
   c.font='bold 48px sans-serif';
   [...title.replace(/ /g,'')].forEach((letter,k)=>{
    c.save();c.translate(794+k*45,y+64);c.rotate(-Math.PI/2);c.scale(1.85,.9);
    c.fillText(letter,0,0,45);c.restore()
   })
  })
 });
 function sign(a,b,c,d,i,vertical,flip){
  const lo=1-(i+1)/16+.001,hi=1-i/16-.001;
  if(vertical)signs.quad(d,a,b,c,white,flip?hi:lo,flip?lo:hi,.75,.995);
  else signs.quad(a,b,c,d,white,lo,hi,flip?.747:.002,flip?.002:.747)
 }
 tokyoCornerShops(ctx,sign);
 const shades=[0x657489,0x997f76,0xaeb7c3,0x79696f,0x536580,0x8d9498];
 // Build continuous street frontage parallel to each road. Check all lots
 // against the spatial road index before placing the facade or its canopy.
 for(const road of avenues){
  if(road.street===5)continue;
  // Leave 30 m along each arm for the fitted corner parcels. Distribute
  // the remaining frontage evenly to avoid cutting off a block mid-shop.
  const stops=junctions.filter(j=>j.roads.has(road.street)).map(j=>stationOn(road,j.x,j.s).l).sort((a,b)=>a-b);
  if(road===main)stops.push(stops[0]+road.len);
  for(let i=1;i<stops.length;i++){
   const length=stops[i]-stops[i-1]-60,count=Math.round(length/22);
   for(let n=0;n<count;n++){
    const q=sample(stops[i-1]+30+(n+.5)*length/count,road);
    for(const side of [-1,1]){
     const setback=rand(0,1.9);
     const center=pos(q,side*(q.w+11.5+setback));
     if(cityMatch(center.x,-center.z,q.lift,road.street)?.edge<14)continue;
     const h=rand(11,road.street===1?64:39),half=length/(2*count)-rand(.2,1.35);
     const tint=shades[Math.floor(rnd()*shades.length)];
     const at=(z,y,out=0)=>pos(q,side*(q.w+3.75+setback+out),z,y);
     block(up(center,-2),15.3,h+2,half*2,tint,q.h);
     const pane=(z1,z2,y1,y2,c,offset=0)=>trim(concrete,at(z1,0,offset),at(z2,0,offset),y1,y2,c);
     const front=(z1,z2,y1,y2,tone)=>facade(at(z1,y1),at(z2,y1),at(z2,y2),at(z1,y2),y2-y1,tone,rnd());
     front(-half+.35,half-.35,4.8,h-.8,rnd()<.7?0xc9ddff:0xffe6cb);
     for(const j of [-1,1]){
      const z=j*(half+.08);
      facade(at(z,1,1),at(z,1,14),at(z,h-1,14),at(z,h-1,1),h-2,0x94a9bd,rnd())
     }
     if(road.street===3||road.street===7){
      for(let y=6;y<h-2;y+=3.5){
       block(at(0,y,-.55),1.24,.21,half*1.81,0x53606f,q.h);
       pane(-half*.9,half*.9,y+.17,y+1.12,0x394e67,-1.14)
      }
     }
     pane(-half,half,h-.68,h-.4,0xb6c5cd,-.05);
     for(let y=8;y<h-1;y+=6.8)pane(-half,half,y,y+.24,tint,-.08);
     block(at(1,h,7),4,2.4,6,0x475366,q.h);
     const store=Math.floor(rnd()*names.length);
     for(let k=0;k<2;k++){
      const z=k?half*.5:-half*.5;
      const left=z-half*.48,right=z+half*.48;
      front(left,right,.32,3.28,k?0xffd59e:0xb5dafe);
      for(let x=left;x<right;x+=2.3)pane(x,x+.09,.22,3.31,0x223149,-.12);
      sign(at(left,3.36,-.16),at(right,3.36,-.16),at(right,4.62,-.16),at(left,4.62,-.16),(store+k)%16,false,side>0);
      block(at(z,3.15,-.27),.88,.15,half*.98,0x283444,q.h);
      trim(light,at(left,0,-.72),at(right,0,-.72),3.06,3.14,0xffdea0)
     }
     if(rnd()<.18){
      // Illuminated drink dispenser recessed against the shopfront.
      const z=-half+1;
      block(at(z,.2,-.55),.77,1.87,1.26,rnd()<.5?0xc92838:0xe6e8eb,q.h);
      for(let k=0;k<3;k++){
       const y=1.24+k*.237;
       trim(light,at(z-.56,0,-.95),at(z+.56,0,-.95),y,y+.208,0xf5f7eb);
       for(let i=0;i<8;i++){
        const x=z-.53+i*.135;
        pane(x,x+.094,y+.024,y+.173,[0x3865a6,0xc14846,0xd09313,0x319467][(i+k)%4],-.965)
       }
      }
      pane(z-.4,z+.38,.38,.62,0x192533,-.96)
     }
     if(rnd()<.58){
      const z=half-1;
      block(at(z,5,-.84),1.45,5.7,.25,0x29333f,q.h);
      for(const dir of [-1,1]){
       const a=z+.14*dir;
       sign(at(a,5,-1.54),at(a,5,-.16),at(a,10.64,-.16),at(a,10.64,-1.54),store,true,side===dir)
      }
      glow(at(z,6,-1.45),3,7,0xffba81,q)
     }
    }
   }
  }
 }
 const ad=basic(0xffffff,{map:atlas});
 ad.userData.detailRange=360;
 signs.finish(ad).name='tokyo-shopfronts';
 for(let x=-2030;x<2200;x+=84)for(let s=-1680;s<1800;s+=88){
  if((x>930&&s< -720)||cityReserved(x,s,46)||hypot(x+800,s-80)<72||hypot(x-1060,s-1080)<55)continue;
  const h=rand(24,118)*(abs(x)<600?1.32:1);
  tower(x,s,rand(31,54),rand(28,49),h,0x9aaecc,rnd()<.36?0xffc486:0)
 }
}

function tokyoLandmarks({light,concrete,glow}){
 const truss=(a,b,r,tint)=>rod(a,b,r,tint,r,5,light);
 const tower=P(-800,0,80);
 for(const side of [-1,1])for(const axis of [-1,1]){
  const leg=(t,s=side)=>tower.clone().add(P(s*(2+30*(1-t)**2),t*136,axis*(2+30*(1-t)**2)));
  for(let k=0;k<14;k++){
   const a=k/14,b=(k+1)/14,co=k>8&&k%2?0xfff3cf:0xff6827;
   truss(leg(a),leg(b),1.18,co);
   truss(leg(a),leg(a,-side),.42,co);
   truss(leg(a),leg(b,-side),.36,co)
  }
 }
 for(const [y,w] of [[67,31],[108,16]]){
  block(up(tower,y),w,6,w,0xffab54);
  block(up(tower,y+1),w+.4,3.6,w+.4,0x564038)
 }
 truss(up(tower,136),up(tower,162),.9,0xfff7e0);
 const tree=P(1060,0,1080);
 rod(tree,up(tree,187),15,0x7289aa,4,16,concrete);
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6,offset=P(15*cos(a),0,15*sin(a));
  truss(tree.clone().add(offset),up(tree,187).addScaledVector(offset,.28),.44,0x60cbff)
 }
 for(const y of [131,158]){
  rod(up(tree,y),up(tree,y+10),10,0xa4d3ed,18,24,concrete);
  rod(up(tree,y+10),up(tree,y+12),18,0x77edff,18,24,light)
 }
 truss(up(tree,187),up(tree,238),1.6,0xffeeee);
 glow(up(tree,238),18,18,0xff7766,{h:0})
}

// A single pavement around the union of all approaches, including the far
// side of T junctions. The centreline samples include the intersection flares.
function tokyoPavements(){
 const tiles=new Batch();
 const bands=[
  [-.25,.025,0x343946],[.14,.185,0x939eae],[.35,.185,0x8794a4],
  [.74,.185,0x505b69],[1.01,.185,0xd5a83f],[3.3,.185,0x495565],
  [6,.13,0x384251],[60,.13,0x293240]
 ].map(([edge,y,tint])=>({edge,y,tint:color(tint)}));
 // Split only triangles crossing a strip boundary, so the curb and tactile
 // strip meet the adjoining pavement even on oblique streets.
 function surface(a,b,c){
  let poly=[a,b,c];
  if(max(a.d,b.d,c.d)<bands[0].edge)return;
  for(let i=0;i<bands.length;i++){
   const {edge,y,tint}=bands[i],inside=[],outside=[];
   let last=poly.at(-1);
   for(const v of poly){
    if((v.d<=edge)!==(last.d<=edge)){
     const t=(edge-last.d)/(v.d-last.d);
     const cut={x:mix(last.x,v.x,t),s:mix(last.s,v.s,t),d:edge};
     inside.push(cut);outside.push(cut)
    }
    (v.d<=edge?inside:outside).push(v);
    last=v
   }
   if(i && inside.length>=3){
    const lo=bands[i-1];
    const pts=inside.map(({x,s,d})=>P(x,ground(x,s)+mix(lo.y,y,(d-lo.edge)/(edge-lo.edge)),s));
    for(let k=2;k<pts.length;k++){
     const u=pts[0],v=pts[k-1],w=pts[k];
     tiles.tri(u,v,w,tint,[u.x/4,u.z/4,v.x/4,v.z/4,w.x/4,w.z/4])
    }
   }
   if(outside.length<3)break;
   poly=outside
  }
 }
 for(const j of junctions){
  const local=[...j.roads].map(id=>avenues[id].filter(q=>q.next&&hypot(q.x-j.x,q.s-j.s)<68));
  function vertex(x,s){
   let d=60;
   for(const road of local){
    let nearest=Infinity,width=0;
    for(const a of road){
     const b=a.next,u=b.x-a.x,v=b.s-a.s,dx=x-a.x,ds=s-a.s;
     const t=clamp((dx*u+ds*v)/(u*u+v*v),0,1);
     const r=(dx-u*t)**2+(ds-v*t)**2;
     if(r<nearest){nearest=r;width=mix(a.w,b.w,t)}
    }
    d=min(d,sqrt(nearest)-width)
   }
   return {x,s,d}
  }
  let prev;
  for(let z=-28;z<=28;z++){
   const row=[];
   for(let k=-28;k<=28;k++){
    const pt=vertex(j.x+1.5*k,j.s+1.5*z),n=row.length;
    if(prev && n){
     surface(prev[n-1],prev[n],pt);
     surface(prev[n-1],pt,row[n-1])
    }
    row.push(pt)
   }
   prev=row
  }
 }
 const pavers=texture(256,256,c=>{
  c.fillStyle='#adb3ba';c.fillRect(0,0,256,256);
  for(let x=0;x<8;x++)for(let y=0;y<8;y++){
   const v=236+(x*13+y*31)%19;
   c.fillStyle='rgb('+v+','+v+','+v+')';c.fillRect(x*32,y*32,31,31)
  }
 });
 const mat=basic(0xffffff,{map:pavers,vertexColors:true});
 mat.userData.detailRange=480;
 tiles.finish(mat).name='tokyo-pavements'
}

// One parcel per gap between successive arms. The two street setbacks
// cut the sides of the parcel and a chamfer faces the crossing itself.
function tokyoCornerShops({facade,bulbs,light,concrete,trim,glow},sign){
 for(const [index,j] of junctions.entries()){
  const arms=[];
  for(const id of j.roads){
   const road=avenues[id],at=stationOn(road,j.x,j.s).l;
   for(const dir of [-1,1]){
    const l=at+dir*22;
    if(id && (l<0||l>road.len))continue;
    const q=sample(l,road),h=atan2(q.x-j.x,q.s-j.s);
    arms.push({h,w:road.halfWidth,axis:new THREE.Vector2(sin(h),cos(h)),right:new THREE.Vector2(cos(h),-sin(h))})
   }
  }
  arms.sort((a,b)=>a.h-b.h);
  for(let k=0;k<arms.length;k++){
   const a=arms[k],b=arms[(k+1)%arms.length];
   const span=(b.h-a.h+TAU)%TAU,h=a.h+span/2;
   const along=new THREE.Vector2(sin(h),cos(h)),right=new THREE.Vector2(cos(h),-sin(h));
   const point=(x,z)=>along.clone().multiplyScalar(z).addScaledVector(right,x);
   const front=max(13.6,((a.w+b.w)*.5+4.4)/sin(span/2)+3.6);
   let lot=[point(-32,front),point(32,front),point(32,38),point(-32,38)];
   function clip(normal,limit){
    const next=[];
    let prev=lot.at(-1);
    for(const v of lot){
     const u=prev.dot(normal)-limit,w=v.dot(normal)-limit;
     if((u>=0)!==(w>=0))next.push(prev.clone().lerp(v,u/(u-w)));
     if(w>=0)next.push(v);
     prev=v
    }
    lot=next
   }
   clip(a.right,a.w+4.45);clip(b.right.clone().negate(),b.w+4.45);
   for(const arm of [a,b])clip(arm.axis.clone().negate(),-30);
   if(lot.length<3 || Math.abs(THREE.ShapeUtils.area(lot))<22)continue;
   const height=16+((index*5+k*11)%7)*3.3,base=ground(j.x,j.s);
   const world=(v,y)=>P(j.x+v.x,base+y,j.s+v.y);
   for(let i=2;i<lot.length;i++)concrete.tri(world(lot[0],height),world(lot[i-1],height),world(lot[i],height),color(0x364556));
   for(let i=0;i<lot.length;i++){
    const u=lot[i],v=lot[(i+1)%lot.length],len=u.distanceTo(v);
    if(len<.01)continue;
    const normal=new THREE.Vector2(v.y-u.y,u.x-v.x).normalize();
    const posAt=(d,out=0)=>world(u.clone().lerp(v,d/len).addScaledVector(normal,out),0);
    const panel=(from,to,lo,hi,tint,out=.04,batch=concrete)=>trim(batch,posAt(from,out),posAt(to,out),lo,hi,tint);
    const glazing=(from,to,lo,hi,tint)=>{
     const l=posAt(from,.06),r=posAt(to,.06);
     facade(up(l,lo),up(r,lo),up(r,hi),up(l,hi),hi-lo,tint,.06*i)
    };
    panel(0,len,-2,height,0x465368,0);
    if(u.dot(normal)>0||len<1)continue;
    const corner=normal.dot(along)<-.98;
    glazing(.16,len-.16,4.7,height-.56,corner?0xf6dfc6:0xb4cef2);
    for(let y=4.7;y<height-.75;y+=3.3)panel(0,len,y,y+.24,0x697684,.09);
    panel(0,len,height-.38,height-.26,corner?0xffb650:0xc3eaff,.08,light);
    // Small lamps and planting beds along the wider pavement opposite
    // side streets. Keep crossings and the yellow guidance strip clear.
    if(len>7){
     const count=Math.ceil(len/17);
     for(let r=0;r<count;r++){
      const d=(r+.5)*len/count,foot=posAt(d,1.94);
      const gap=cityMatch(foot.x,-foot.z)?.edge;
      if(!(gap>2.1))continue;
      foot.y=ground(foot.x,-foot.z)+.16;
      const angle=atan2(-normal.x,-normal.y);
      const top=up(foot,4.15);
      rod(foot,top,.066,0x536778,.046,6,concrete);
      rod(top,up(top,.34),.14,0xffe0a9,.17,8,bulbs);
      rod(up(top,.34),up(top,.43),.21,0x263342,.1,8,concrete);
      glow(up(top,.17),3.5,3.5,0xffd69c,{h:angle});
      if(len/count<9)continue;
      for(const t of [-1,1]){
       const planter=posAt(d+1.85*t,1.94);
       if(cityMatch(planter.x,-planter.z)?.edge<2.2)continue;
       planter.y=ground(planter.x,-planter.z)+.14;
       block(planter,2.55,.48,.8,0x6c7889,angle);
       block(up(planter,.48),2.38,.41,.7,0x295340,angle);
       for(let m=-2;m<=2;m++){
        const tip=posAt(d+1.85*t+m*.43,1.94);
        tip.y=planter.y+.85;
        rod(tip,up(tip,.25+.075*cos(m*2)),.38,0x49814e,.21,6,concrete)
       }
      }
     }
    }
    const bays=Math.max(1,Math.round(len/8));
    for(let n=0;n<bays;n++){
     const l=len*n/bays,r=len*(n+1)/bays,mid=(l+r)*.5;
     const id=(index*3+k*5+i*7+n)%16;
     glazing(l+.13,r-.13,.32,3.36,id%2?0xffd299:0xfff2d6);
     for(let x=l+.16;x<r-.2;x+=1.33)panel(x,x+.07,.25,3.4,0x1b2937,.1);
     panel(l+.1,r-.1,.25,.39,0x778691,.11);
     panel(mid-.8,mid+.8,.27,2.65,0x172838,.12);
     panel(mid-.72,mid+.72,.48,2.54,id%2?0x4b5360:0x364457,.14);
     panel(mid-.03,mid+.03,.34,2.65,0x172231,.16);
     for(const t of [-.12,.12])panel(mid+t-.024,mid+t+.024,1.05,1.55,0xc3d2e3,.17);
     const left=posAt(l+.04,.15),end=posAt(r-.04,.15);
     sign(up(left,3.42),up(end,3.42),up(end,4.63),up(left,4.63),id,false,false);
     panel(l,r,3.22,3.41,0x1b2937,.55);
     panel(l,r,3.17,3.23,0xffe6af,.56,light);
     concrete.quad(up(left,3.39),up(end,3.39),up(posAt(r,.55),3.39),up(posAt(l,.55),3.39),color(0x546074));
     if(corner)glow(up(posAt(mid,.7),3.12),5,3,0xffcf8d,{h})
    }
   }
  }
 }
}
