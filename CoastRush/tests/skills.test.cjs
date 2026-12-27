'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const SkillChain=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../desktop/skills.js'),'utf8')+'\nSkillChain');
const step=1/120;
const car={x:0,s:0,h:0,v:24,side:0,drift:0};
function drive(chain,seconds,settings={}){
 const p={...car,...settings};
 for(let i=0;i<Math.round(seconds/step);i++)chain.tick(p,step)
}

test('Clean driving requires continuous road distance and sufficient forward speed',()=>{
 const chain=new SkillChain();
 drive(chain,6);
 drive(chain,1,{grass:true});
 drive(chain,1);
 drive(chain,12,{v:14});
 drive(chain,6,{v:-30});
 assert.equal(chain.count,0);
 drive(chain,6.3);
 assert.equal(chain.feedback.name,'干净利落跑法');
 assert.equal(chain.base,150)
});

test('Speed tiers take sustained speed and do not fire every frame',()=>{
 for(const [v,value] of [[38,100],[56,200],[75,350]]){
  const chain=new SkillChain();
  drive(chain,1.1,{v});assert.equal(chain.count,0);
  drive(chain,.1,{v});assert.equal(chain.base,value);
  drive(chain,.5,{v});assert.equal(chain.count,1)
 }
});

test('Drifting requires sideways slip, awards progress and restarts after straightening',()=>{
 const chain=new SkillChain();
 drive(chain,1,{drift:1});
 drive(chain,1,{side:6});
 assert.equal(chain.count,0);
 drive(chain,1.2,{side:6,drift:1});
 assert.equal(chain.base,300);
 assert.equal(chain.feedback.name,'长距离漂移');
 drive(chain,.1);
 drive(chain,.3,{side:5,drift:1});
 assert.equal(chain.base,400)
});

function pass(chain,id,x,lift=0,stop=-6){
 for(let i=0;i<=48;i++){
  const s=6-i*.25;
  if(s<stop)break;
  chain.observe(car,id,{x,s,lift},2,4.6);
  chain.tick(car,step)
 }
}
test('A near miss requires a full pass, same deck, adequate clearance and no contact',()=>{
 const chain=new SkillChain();
 pass(chain,{},2.3,4);
 pass(chain,{},2.3,0,0);
 pass(chain,{},1.8);
 pass(chain,{},4);
 assert.equal(chain.count,0);
 const other={};
 pass(chain,other,2.9);
 assert.equal(chain.feedback.name,'险象环生');
 pass(chain,other,2.9);
 assert.equal(chain.count,1);
 pass(chain,{},-2.5);
 assert.equal(chain.feedback.name,'穿针引线');
 assert.equal(chain.points,(250+500)*1.2)
});

test('A collision on the last frame of a pass cancels all unbanked awards',()=>{
 const chain=new SkillChain(),id={};
 chain.award('极速',100);
 pass(chain,id,2.4,0,-4.5);
 chain.observe(car,id,{x:2.4,s:-4.75},2,4.6);
 chain.tick({...car,contact:true},step);
 assert.equal(chain.feedback.kind,'lost');
 assert.equal(chain.count,0);
 assert.equal(chain.total,0);
 drive(chain,5,{v:0});
 assert.equal(chain.feedback,null)
});

test('Bank after four seconds, cap at 5x, preserve records across reset and bank once at finish',()=>{
 const writes=[],chain=new SkillChain(50,n=>writes.push(n));
 for(let i=0;i<25;i++)chain.award('极速',100);
 assert.equal(chain.factor,50);
 drive(chain,3.99,{v:0});
 assert.equal(chain.total,0);
 chain.tick({...car,v:0},step);
 assert.equal(chain.total,12500);
 assert.equal(chain.peak,12500);
 chain.award('漂移',100);
 chain.interrupt('车辆复位');
 assert.equal(chain.total,12500);
 chain.award('极速',100);chain.bank();chain.bank();
 assert.equal(chain.total,12600);
 chain.reset();
 assert.equal(chain.total,0);
 assert.equal(chain.best,12500);
 assert.deepEqual(writes,[12500])
});

test('Tiny bumper corrections keep speed awards but do not count as clean distance',()=>{
 const chain=new SkillChain();
 drive(chain,4,{v:45,bumperTouch:true});
 assert.equal(chain.clean,0);
 assert.equal(chain.base,100);
 chain.tick({...car,contact:true},step);
 assert.equal(chain.count,0)
});
