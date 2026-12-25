'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const vm=require('node:vm'),path=require('node:path'),fs=require('node:fs');
const THREE=require('../vendor/three.min.js');
const sources=['routes','specs','muchen','passes','mountain','chongqing','maps','drive'].map(name=>
 new vm.Script(fs.readFileSync(path.join(__dirname,'../desktop',name+'.js'),'utf8'),{filename:name+'.js'}));
function load(search,hash=''){
 const ctx=vm.createContext({location:{search,hash},THREE,URLSearchParams,assert});
 for(const script of sources)script.runInContext(ctx);
 return code=>vm.runInContext(code,ctx)
}
const cases=[
 ['tianmen',17,'cr-tianmen-flight-v2'],['chongqing',19,'cr-cq-ring-v1-wide'],['beijing',24,'beijing-third-ring-v1-wide'],['pku',9,'yanyuan-best-wide'],['coast',11,'coastrush-best-wide'],
 ['rally',[29,27],'cr-ridge-long-best-wide'],['muchen',[27,28],'muchen100-timed-wide']
];
for(const [id,counts,key] of cases)test(id+' route, timing and gate edges',()=>{
 const run=load('?map='+id);
 assert.equal(run('mapId'),id);assert.equal(run('recordKey'),key);
 assert.deepEqual(JSON.parse(run('JSON.stringify(rally?stageGates.map(a=>a.length):gates.length)')),counts);
 run(`{
  const courses=rally?stageGates:[gates];
  courses.forEach((list,i)=>{
   if(rally)setBranch(i);
   assert.equal(gates,list);
   assert.equal(sample(L+4).l,rally||mountain?L:4);
   for(const g of gates)for(const car of fleet)for(const sign of [-1,1]){
    const x=g.x+sign*(g.w-car.width/2)*cos(g.h),s=g.s-sign*(g.w-car.width/2)*sin(g.h);
    const a={x:x-sin(g.h),s:s-cos(g.h)},b={x:x+sin(g.h),s:s+cos(g.h)};
    assert.ok(crosses(a,b,g));assert.ok(!crosses(b,a,g))
   }
  })
 }`)
});
test('Beijing closes at Guomao with passable ramps above and below ground',()=>{
 load('?map=beijing')(`{
  assert.ok(abs(L-15000)<10);
  const end=main.at(-1);
  assert.ok(hypot(end.x-main[0].x,end.s-main[0].s)<.01);
  assert.ok(abs(delta(end.h-main[0].h))<.01);
  const height=d=>{const a=sample(d);return ground(a.x,a.s)};
  assert.ok(height(8000)<-7&&height(11900)>13);
  for(let d=0;d<L;d+=2)assert.ok(abs(height(d+2)-height(d))<.12)
 }`)
});
test('default, hash, alias and query precedence',()=>{
 assert.equal(load('?map=bogus')('mapId'),'pku');
 assert.equal(load('','#map=muchen-north')('mapId'),'muchen');
 assert.equal(load('?map=coast','#map=rally')('mapId'),'coast')
});
