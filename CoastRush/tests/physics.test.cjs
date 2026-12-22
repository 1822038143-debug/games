'use strict';
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const test=require('node:test');
const THREE=require('../vendor/three.min.js');
const ctx=vm.createContext({THREE,URLSearchParams,location:{search:'?map=muchen',hash:''},assert});
const run=source=>vm.runInContext(source,ctx);
for(const file of ['routes','specs','muchen','passes','maps','drive']){
 run(fs.readFileSync(path.join(__dirname,'../desktop',file+'.js'),'utf8'))
}

test('Both branches start, split and merge in the same world',()=>run(`{
 assert.equal(stages.length,2);
 const [south,north]=stages;
 assert.ok(abs(south.len-13333)<5&&abs(north.len-13000)<5);
 for(const d of [0,120,300,9900]){
  const points=stages.map(a=>sample(d===9900?a.len:d,a));
  assert.ok(hypot(points[0].x-points[1].x,points[0].s-points[1].s)<.1)
 }
 for(const a of stages){
  assert.ok(stageGates[+a.north].every((q,i,all)=>!i||q.l>all[i-1].l));
  for(const q of a){
   if(q.x>=490&&q.x<=mergeX-70)assert.ok((a.north?1:-1)*q.s>20);
   assert.equal(q.gravel,a.north&&q.l>=3000&&q.l<9800);
   // Non-adjacent road sections must not touch or cross.
   for(const other of cells.get(key(q.x,q.s))||[]){
    if(other.id===q.id&&abs(other.l-q.l)>60)
     assert.ok(hypot(other.x-q.x,other.s-q.s)>q.w+other.w+6)
   }
  }
 }
}`));
test('Slope, road curvature, snow zone and tunnel height',()=>run(`{
 for(const a of stages){
  let climb=0,descent=0,peak=0,snow=0;
  for(const q of a){
   const slope=stageGrade(a,q.l),h=ground(q.x,q.s);
   assert.ok(Number.isFinite(h)&&abs(slope)<.16);
   climb=max(climb,slope);descent=min(descent,slope);peak=max(peak,h);
   if(snowy(q.x,q.s))snow++;
   assert.ok(abs(delta(sample(q.l+6,a).h-q.h))*q.w<6);
   const t=tubeAt(q.x,q.s);
   if(t){
    assert.ok(!a.north&&abs(q.s-t.s)<.001);
    assert.ok(abs(h-tubeSlope(t,q.x))<.001)
   }
  }
  assert.ok(climb>.06&&descent<-.06);
  if(a.north)assert.ok(peak>220&&snow>300&&snow<a.length/2);
  else assert.equal(snow,0)
 }
}`));
test('All cars stay inside tunnel walls and mountain rails in free driving',()=>run(`{
 const idle={gas:0,brake:0,left:0,right:0,slide:0,boost:0};
 for(const spec of fleet)for(const sign of [-1,1]){
  for(const [side,d] of [[0,5400],[1,4600]]){
   const a=stages[side],q=sample(d,a),p={...driver(),...q,v:60,h:q.h+sign*Math.PI/2};
   let gap=Infinity;
   for(let i=0;i<90;i++){
    drive(p,idle,step,spec);
    const n=nearest(p.x,p.s),center=sample(n.l,a);
    const clearance=(side?center.w+3.95:8.19*1.38)-carClearance(spec,p.h-center.h)-n.d;
    gap=min(gap,clearance);
    assert.ok(n.p&&clearance>=-.001,spec.id+' side '+side+' step '+i+' gap '+clearance)
   }
   assert.ok(gap<.01&&p.v<0,'expected contact followed by rebound')
  }
 }
}`));
test('Gravel, shoulders and speed recovery for all five cars',()=>run(`{
 const keys={gas:1,brake:0,right:0,left:0,slide:0,boost:0};
 assert.equal(fleet.length,5);
 for(const spec of fleet){
  const road=driver(150),shoulder=driver(150,13);
  road.v=shoulder.v=45;
  drive(road,keys,step,spec);drive(shoulder,keys,step,spec);
  assert.ok(shoulder.grass&&road.v>shoulder.v);
  const loose={...driver(),...sample(4600,stages[1]),v:45};
  drive(loose,keys,step,spec);assert.ok(loose.gravel&&loose.v<road.v);
  activeSpec=spec;
  for(let i=0;i<40/step;i++)drive(shoulder,keys,step,spec,'asphalt');
  assert.equal(gearAt(shoulder.v*3.6),spec.gears)
 }
}`));

test('Finish remains clear and the paved run-off ends at a visible barrier',()=>run(`{
 const keys={gas:1,brake:0,right:0,left:0,slide:0,boost:0};
 for(const side of [0,1]){
  setBranch(side);
  for(const spec of fleet){
   const car=driver(L-60);car.v=55;
   for(let i=0;i<240;i++)drive(car,keys,step,spec);
   assert.ok(!car.grass&&car.x>finishX+40&&car.v>=55);
   for(let i=0;i<180&&car.v>0;i++)drive(car,keys,step,spec);
   assert.ok(car.x+spec.length/2<=endBarrier&&car.x>endBarrier-3&&car.v<0)
  }
 }
 setBranch(-1)
}`));
