'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const modules=[process.env.COASTRUSH_NODE_MODULES,__dirname,process.env.USERPROFILE&&path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules')].filter(Boolean);
const {chromium}=require(require.resolve('playwright',{paths:modules}));
const output=process.env.COASTRUSH_OUTPUT||path.join(require('node:os').tmpdir(),'coastrush-tests');
fs.mkdirSync(output,{recursive:true});
const root=path.resolve(__dirname,'..','..');
// Index rendered triangles in 25 m cells. A vertical ray through a triangle
// has the same barycentric weights in the horizontal plane. Compare the actual
// pavement mesh with the ground mesh, not with the analytic height used by cars.
function checkGround(){
 const bins=new Map(),walks=new Map(),cell=x=>Math.floor(x/25);
 const seaWall=tokyo?scene.getObjectByName('terrain').position.y:null;
 scene.updateMatrixWorld(true);
 scene.traverse(o=>{
  if(!o.isMesh)return;
  const vertices=o.geometry.attributes.position?.array;
  if(vertices)for(let i=0;i<vertices.length;i++)if(!Number.isFinite(vertices[i]))throw Error('Non-finite vertex in '+(o.parent.name||o.name||o.uuid));
  const name=o.parent.name||o.name;
  // Tokyo's flat land polygon spans the whole city and has a hole below the bridge.
  // Use its highest elevation for a conservative clearance check over the bay too.
  if(tokyo && name==='terrain')return;
  const bed=name==='ridge-ground'||name==='terrain';
  const pavement=tokyo&&name==='tokyo-pavements';
  if(!bed&&!pavement&&name!=='gravel-surface'&&o.material.map!==asphalt)return;
  const index=pavement?walks:bins;
  const g=o.geometry,attr=g.attributes.position;
  const read=i=>new V().fromBufferAttribute(attr,g.index?g.index.getX(i):i).applyMatrix4(o.matrixWorld);
  for(let i=0;i<(g.index||attr).count;i+=3){
   const a=read(i),b=read(i+1),c=read(i+2);
   const area=(b.x-a.x)*(c.z-a.z)-(c.x-a.x)*(b.z-a.z);
   if(abs(area)<1e-9)continue;
   const tri={a,b,c,area,bed};
   for(let x=cell(min(a.x,b.x,c.x));x<=cell(max(a.x,b.x,c.x));x++){
    for(let z=cell(min(a.z,b.z,c.z));z<=cell(max(a.z,b.z,c.z));z++){
     const key=x*4096+z;
     if(!index.has(key))index.set(key,[]);
     index.get(key).push(tri)
    }
   }
  }
 });
 let samples=0,overlap=0,missing=0,minGap=Infinity;
 const failures=[];
 function inspect(q,id){
  for(const offset of [-q.w+.2,0,q.w-.2]){
   const {x,z,y:expected}=pos(q,offset);
   let terrain=tokyo?seaWall:-Infinity,road=-Infinity;
   for(const {a,b,c,area,bed} of bins.get(cell(x)*4096+cell(z))||[]){
    const u=((x-a.x)*(c.z-a.z)-(z-a.z)*(c.x-a.x))/area;
    const v=((z-a.z)*(b.x-a.x)-(x-a.x)*(b.z-a.z))/area;
    if(u<-.00001||v<-.00001||u+v>1.00001)continue;
    const y=a.y+u*(b.y-a.y)+v*(c.y-a.y);
    if(cityMode&&abs(y-expected)>1.4)continue;
    if(bed)terrain=max(terrain,y);else road=max(road,y)
   }
   const gap=road-terrain;
   if(!Number.isFinite(gap))missing++;
   else {minGap=min(minGap,gap);if(gap<=0)overlap++}
   if(!(gap>0&&isFinite(gap))&&failures.length<6)failures.push({id,l:q.l,offset,x,z,road,terrain});
   samples++
  }
 }
 (cityMode?avenues:roads).forEach((road,id)=>{
  for(let i=0;i<road.length-1;i++){
   const a=road[i],b=road[i+1];
   inspect(sample((a.l+b.l)/2,road),id)
  }
 });
 if(rally)for(let x=startBarrier;x<=endBarrier;x++){
  if(x<=0||x>=finishX)inspect({x,s:0,w:asphaltHalf,h:Math.PI/2,l:x},'runoff')
 }
 // Look beyond the driving line too. A T junction with no sidewalk across
 // the far side used to pass every centreline and road-edge sample.
 let cornerSamples=0;
 if(tokyo)for(const j of junctions)for(let angle=0;angle<360;angle+=5){
  for(let r=3;r<=30;r+=1.5){
   const x=j.x+r*sin(angle*TAU/360),z=-j.s-r*cos(angle*TAU/360);
   const edge=cityMatch(x,-z)?.edge;
   if(edge==null||edge>5||abs(edge)<.6)continue;
   const index=edge>0?walks:bins;
   const covered=index.get(cell(x)*4096+cell(z))?.some(({a,b,c,area})=>{
    const u=((x-a.x)*(c.z-a.z)-(z-a.z)*(c.x-a.x))/area;
    const v=((z-a.z)*(b.x-a.x)-(x-a.x)*(b.z-a.z))/area;
    return u>=-.00001&&v>=-.00001&&u+v<=1.00001
   });
   cornerSamples++;
   if(!covered){
    missing++;
    if(failures.length<6)failures.push({x,z,edge})
   }
  }
 }
 return {samples,cornerSamples,overlap,missing,minGap,failures}
}
// Test the visible structure triangles against the drivable corridor, including
// overhead decks and vertical surfaces missed by downward pavement samples.
function checkClearance(){
 const names=hongkong?['grade-separations','piers-and-streetlights','hongkong-skyline','city-lights','street-bulbs','ring-barriers','Nathan Road neon','Hong Kong Island and Kowloon','Victoria Harbour']:tokyo?['grade-separations','piers-and-streetlights','tokyo-skyline','city-lights','tokyo-shopfronts','tokyo-pavements','street-bulbs']:rally?['pine-trunks',...tunnels.flatMap(t=>['-rock-shell','-portal','-walls','-roof'].map(s=>t.name+s))]:[...(chongqing?['city-lights','terrain']:['urban-trees']),'grade-separations',mapId+'-skyline','piers-and-streetlights','ring-barriers'];
 const boxes=new Map();
 for(const road of (cityMode?avenues:roads))for(let d=0;d<road.len;d+=2){
  const q=sample(d,road),keyName=key(q.x,q.s);
  if(!boxes.has(keyName))boxes.set(keyName,[]);
  boxes.get(keyName).push({q,y:cityMode?deckY(q):ground(q.x,q.s),c:cos(q.h),s:sin(q.h)})
 }
 const zone=new THREE.Box3(new V(-11,.13,-1.04),new V(11,5.5,1.04));
 const tri=new THREE.Triangle(),hits=[];
 let tested=0;
 for(const name of names)scene.getObjectByName(name).traverse(o=>{
  if(!o.isMesh)return;
  const attr=o.geometry.attributes.position;
  for(let i=0;i<attr.count;i+=3){
   const vertices=[0,1,2].map(k=>new V().fromBufferAttribute(attr,i+k).applyMatrix4(o.matrixWorld));
   const bounds=new THREE.Box3().setFromPoints(vertices).expandByScalar(12);
   for(let x=Math.floor(bounds.min.x/32);x<=Math.floor(bounds.max.x/32);x++)
   for(let z=Math.floor(-bounds.max.z/32);z<=Math.floor(-bounds.min.z/32);z++)
   for(const {q,y,c,s} of boxes.get(x*4096+z)||[]){
    if(!bounds.containsPoint(new V(q.x,y,-q.s)))continue;
    for(let k=0;k<3;k++){
     const v=vertices[k],dx=v.x-q.x,ds=-v.z-q.s;
     [tri.a,tri.b,tri.c][k].set(dx*c-ds*s,v.y-y,dx*s+ds*c)
    }
    tested++;
    if(cityMode){zone.max.x=q.w-.64;zone.min.x=-zone.max.x}
    if(zone.intersectsTriangle(tri)&&hits.length<80&&!hits.some(b=>b.name===name&&b.id===q.street&&abs(b.d-q.l)<22))hits.push({name,id:q.street,d:Math.round(q.l),x:Math.round(q.x),s:Math.round(q.s)})
   }
  }
 });
 return {tested,hits}
}
// Steer and brake through the normal fixed-step simulation, including AI and collisions.
function driveRace(side){
 const preview=side==="preview";
 if(!preview)begin(true);
 const road=preview?main:rally?stages[side]:main;
 let distance=preview?9000:0,maxError=0,stuck=0,top=0;
 const length=preview?9600:road.len;
 let nextFrame=distance;
 for(let i=0;i<step**-1*800&&!finished;i++){
  const aim=d=>sample(d,road);
  const speed=Math.abs(p.v);
  const target=aim(distance+Math.min(32,10+speed*.34));
  const angle=delta(Math.atan2(target.x-p.x,target.s-p.s)-p.h);
  const command=clamp(angle*3.6,-1,1);
  input.left=max(0,-command);input.right=max(0,command);
  let limit=activeSpec.limit/3.6;
  for(let d=0;d<190;d+=14){
   const turn=abs(delta(aim(distance+d+21).h-aim(distance+d).h))/21;
   limit=min(limit,sqrt(8.5/max(.0001,turn)+2*8*d))
  }
  input.brake=+(speed>limit+1);
  input.gas=+(speed<limit);
  logic(step);
  if(countdown>0)continue;
  // Project only onto the intended road, even just before the split.
  let next=distance,best=Infinity;
  for(let k=-2;k<=4;k++){
   const d=clamp(distance+k*.5,0,length),q=aim(d);
   const err=hypot(q.x-p.x,q.s-p.s);
   if(err<best){best=err;next=d}
  }
  maxError=max(maxError,best);top=max(top,p.v*3.6);
  if(next===distance)stuck++;else stuck=0;
  distance=next;
  if(preview&&distance>=nextFrame){
   view(0,true);draw(0);nextFrame+=25;
   if(distance>=length)break
  }
  if(stuck>5/step||best>24)break;
 }
 draw(0);
 return {side,branch,finished,length,distance,maxError,top,checkpoint,gates:gates.length,time,penalty,rivals:rivals.length,
  record:preview?0:Number(savedItem(rally?lineKey(side):recordKey,0)),title:$('title').textContent}
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
 let failed=false;
 try{
  for(const map of process.argv.length>2?process.argv.slice(2):['muchen','rally','coast','pku','beijing','chongqing']){
   const page=await browser.newPage({viewport:{width:1280,height:800}});
   page.setDefaultTimeout(60000);
   const errors=[];
   page.on('pageerror',e=>{console.error(e);errors.push(e.message)});
   page.on('console',m=>{if(m.type()==='error'){console.error(m.text().slice(-700));errors.push(m.text().slice(0,100))}});
   const shot=name=>page.screenshot({path:path.join(output,map+'-'+name+'.jpg'),quality:89});
   try{
    if(process.env.COASTRUSH_BUNDLE){
     await page.goto(pathToFileURL(process.env.COASTRUSH_BUNDLE).href+'?map='+map)
    }else{
     await page.goto(pathToFileURL(path.join(root,'index.html')).href);
     await page.locator('a[href$="?map='+map+'"]').click()
    }
    await page.waitForFunction(()=>!document.getElementById('loading'),null,{timeout:50000});
    console.log('loaded',map);
    const terrain=await page.evaluate(checkGround);
    console.log('terrain',terrain);
    assert.ok(terrain.samples>1000&&!terrain.overlap&&!terrain.missing);
    if(process.env.COASTRUSH_TERRAIN_ONLY==='1'){assert.deepEqual(errors,[]);continue}
    await shot('start');
    if(['beijing','chongqing','hongkong','tokyo','muchen','rally'].includes(map)){
     const clearance=await page.evaluate(checkClearance);
     console.log('clearance',clearance);
     assert.ok(clearance.tested>10000&&!clearance.hits.length);
    }
    if(process.env.COASTRUSH_GEOMETRY_ONLY==='1'){assert.deepEqual(errors,[]);continue}
    if(map==='chongqing'){
     assert.ok(await page.evaluate(()=>nightMode&&cityWeather===2&&traffic.length===96));
     await page.keyboard.press('n')
    }
    if(map==='beijing'){
     assert.ok(await page.evaluate(()=>nightMode&&wetUniforms.rainGloss.value===1&&traffic.some(a=>a.root.visible)));
     assert.ok(await page.evaluate(()=>{
      begin(false);
      for(let i=0;i<1/step;i++)logic(step);
      if(traffic[0].l<62)return false;
      p=driver(traffic[0].l-4.72,2);p.v=52;logic(step);
      if(p.v>20)return false;
      for(const d of [150,2090,4100,7900,11500,14860])for(const side of [-1,1]){
       p=driver(d,side*9);p.h+=side*.36;p.v=65;
       for(let i=0;i<.7/step;i++){
        logic(step);
        if(nearest(p.x,p.s).d>10.75)return false
       }
      }
      begin(true);draw(0);
      const hidden=traffic.every(a=>!a.root.visible);
      begin(false);return hidden&&traffic.length===96
     }));
     await page.keyboard.press('n')
    }


    await page.keyboard.press('Tab');
    assert.equal(await page.locator('#atlas').isVisible(),true);
    if(map==='muchen'||map==='beijing')await shot('atlas');
    await page.keyboard.press('Escape');
    await page.keyboard.down('w');
    await page.waitForFunction(()=>p.v>1);
    await page.keyboard.up('w');
    await page.keyboard.press('r');
    await page.keyboard.press('c');
    assert.equal(await page.evaluate(()=>camMode),1);
    for(let i=0;i<3;i++)await page.keyboard.press('c');
    const wet=await page.evaluate(()=>wetUniforms.rainGloss.value);
    await page.keyboard.press('h');
    assert.notEqual(await page.evaluate(()=>wetUniforms.rainGloss.value),wet);
    await page.keyboard.press('h');
    if(['beijing','chongqing'].includes(map))await page.evaluate(()=>setCityWeather(0));
    for(const season of ['秋','冬','春','夏']){
     await page.locator('#environment').click();
     assert.equal(await page.locator('#environment').textContent(),season+'季 · 昼')
    }
    await page.keyboard.press('n');
    assert.equal(await page.locator('#environment').textContent(),'夏季 · 夜');
    if(map==='muchen')await shot('night');
    await page.keyboard.press('n');
    if(map==='beijing'){
     await page.keyboard.press('n');
     for(const [d,label] of [[320,'cbd'],[3970,'stadium'],[7900,'passage'],[12450,'bridge']]){
      await page.evaluate(d=>{p=driver(d);view(0,true);draw(0)},d);await shot(label)
     }
    }
    await page.keyboard.press('Enter');
    await page.keyboard.press('Escape');
    assert.ok(await page.evaluate(()=>paused&&racing()));
    await page.locator('#resume').click();
    assert.equal(await page.evaluate(()=>paused),false);
    await page.evaluate(()=>begin(false));

    if(map==='muchen'){
     assert.ok(await page.evaluate(()=>['muchen-snow-pines','muchen-gravel-shoulders','gravel-surface','九曲岭-walls','九曲岭-roof','九曲岭-rock-shell','pine-trunks','pine-boughs','alpine-snow-boughs'].every(n=>!!scene.getObjectByName(n))));

     for(const [side,d,name] of [[0,310,'fork'],[0,5100,'portal'],[0,5400,'bore'],[1,4600,'snow'],[1,7400,'gravel'],[0,-45,'finish'],[0,-1,'runoff']]){
      await page.evaluate(([side,d])=>{
       p={...driver(),...sample(d<0?stages[side].len+d:d,stages[side])};
       if(d===-1)p.x=finishX+48;
       view(0,true);draw(0)
      },[side,d]);
      await shot(name);
      assert.equal(await page.evaluate(()=>snowFx.flakes.visible),name==='snow')
     }
    }

    const carCount=await page.locator("#choices button").count();
    assert.equal(carCount,6);
    for(let car=1;car<=carCount;car++){
     await page.evaluate(()=>begin(false));
     await page.keyboard.press('g');
     await page.keyboard.press('Digit'+car);
     await page.keyboard.press('Enter');
     assert.equal(await page.evaluate(()=>activeIndex),car-1);
     for(const side of ['muchen','rally'].includes(map)?[0,1]:[0]){
      const r=await page.evaluate(driveRace,side);
      console.log(map,car,side,r.finished,r.checkpoint,r.time.toFixed(2),r.top.toFixed(1),r.title);
      if(r.maxError>8||!r.finished||r.checkpoint!==r.gates-1||r.penalty||!r.record||(map==='muchen'?r.rivals!==0:r.rivals!==4)||(['muchen','rally'].includes(map)&&r.branch!==side)){failed=true;console.error(r)}
     }
     if(map==='muchen')assert.ok(await page.evaluate(()=>lineKey(0)!==lineKey(1)&&[0,1].every(i=>Number(savedItem(lineKey(i),0))>0)));
    }
    if(map==='muchen'){
     for(const [target,button] of [['rally',/云岭拉力赛.*竞速/],['muchen',/沐尘100.*单人计时/]]){
      await page.evaluate(()=>begin(false));
      await page.locator('#routes').click();
      await page.getByText(button).click();
      await page.waitForURL('**?map='+target);
      await page.waitForFunction(id=>typeof atlas!=='undefined'&&mapId===id&&!document.getElementById('loading'),target)
     }
    }
    if(map==='rally'){
     const url=new URL(page.url());
     url.searchParams.set('preview','songyun');
     await page.goto(url.href);
     await page.waitForFunction(()=>typeof atlas!=='undefined'&&!document.getElementById('loading'));
     assert.ok(await page.evaluate(()=>!racing()&&branch===0&&abs(nearest(p.x,p.s).l-9000)<1));
     const run=await page.evaluate(driveRace,'preview');
     console.log('songyun free drive',run.distance,run.maxError);
     assert.ok(run.distance===9600&&run.maxError<8&&!run.finished);
     await shot('preview-exit');
     await page.keyboard.press('Enter');
     assert.ok(await page.evaluate(()=>racing()&&branch===-1&&checkpoint===0&&abs(p.x)<1))
    }
    assert.deepEqual(errors,[]);
   }catch(e){failed=true;console.error(map,e)}
   finally{await page.close()}
  }
 }finally{await browser.close()}
 if(failed)process.exitCode=1
})().catch(e=>{console.error(e);process.exitCode=1});
