'use strict';
// All timers run at the physics rate. Pauses and race countdowns consume no time.
class SkillChain {
 constructor(best=0,onRecord=()=>{}){
  this.best=best;
  this.onRecord=onRecord;
  this.window=4;
  this.reset()
 }
 reset(){
  this.total=this.peak=this.clock=0;
  this.cooldowns=new WeakMap();
  this.clearChain();
  this.clearDriving();
  this.feedback=null;
  this.queue=[]
 }
 clearDriving(){
  this.clean=this.slide=this.speedTime=0;
  this.nextSpeed=1.2;
  this.nextSlide=6;
  this.passes=new WeakMap();
  this.touching=false;
  this.pending=[]
 }
 clearChain(){
  this.base=this.count=this.remaining=0;
  this.lastSide=0;
  this.lastPass=-Infinity
 }
 get factor(){return Math.min(50,10+2*Math.max(0,this.count-1))}
 get points(){return Math.round(this.base*this.factor/10)}
 award(name,value,detail=''){
  this.base+=value;
  this.count++;
  this.remaining=this.window;
  const item={kind:'live',name,value,detail,at:this.clock,base:this.base,count:this.count,factor:this.factor};
  // Keep closely spaced awards legible without delaying the actual score.
  if(this.feedback?.kind==='live'&&this.clock-this.feedback.at<.62){
   if(this.queue.length>=3)this.queue.shift();
   this.queue.push(item)
  }
  else this.feedback=item
 }
 bank(){
  if(!this.count)return;
  const value=this.points,record=value>this.best;
  this.total+=value;
  this.peak=Math.max(this.peak,value);
  if(record){this.best=value;this.onRecord(value)}
  this.feedback={kind:'bank',name:record?'连击新纪录':'技术分入账',value,detail:this.count+' 连击',at:this.clock};
  this.queue=[];
  this.clearChain()
 }
 interrupt(reason){
  if(this.count)this.feedback={kind:'lost',name:reason,value:this.points,detail:'连击中断',at:this.clock};
  this.queue=[];
  this.clearChain();
  this.clearDriving()
 }
 // Track the same vehicle from ahead of our front bumper to behind the rear.
 // A close approach on another deck or an aborted pass is not a near miss.
 observe(car,id,other,width,length){
  if(this.touching||car.v*3.6<60||car.grass||Math.abs((other.lift||0)-(car.lift||0))>=2){
   this.passes.delete(id);return
  }
  const dx=other.x-car.x,ds=other.s-car.s;
  if(Math.abs(dx)>11||Math.abs(ds)>11||this.clock<(this.cooldowns.get(id)||0))return;
  const s=Math.sin(car.h),c=Math.cos(car.h),along=dx*s+ds*c,across=dx*c-ds*s;
  let pass=this.passes.get(id);
  if(along>length){
   if(!pass||pass.side){
    pass={gap:Infinity,side:0};
    this.passes.set(id,pass)
   }
   pass.last=this.clock;
   return
  }
  if(!pass||this.clock-pass.last>.05)return;
  pass.last=this.clock;
  if(along>=-length){
   const gap=Math.abs(across)-width;
   if(gap<0||pass.side*across<0){this.passes.delete(id);return}
   pass.side=Math.sign(across);
   pass.gap=Math.min(pass.gap,gap);
   return
  }
  this.passes.delete(id);
  if(pass.gap>1.35)return;
  this.cooldowns.set(id,this.clock+6);
  this.pending.push(pass)
 }
 tick(car,dt){
  this.clock+=dt;
  const age=this.clock-(this.feedback?.at??this.clock);
  if(this.queue.length&&age>=.62){
   this.feedback=this.queue.shift();this.feedback.at=this.clock
  }else if(!this.count&&age>=1.85)this.feedback=null;
  if(car.contact){this.interrupt('发生碰撞');return}
  if(car.bumperTouch){
   this.clean=0;
   this.pending.length=0;
   if(!this.touching)this.passes=new WeakMap()
  }
  this.touching=car.bumperTouch;
  const count=this.count;
  if(car.grass||car.v<=0){
   if(this.clean||this.slide||this.speedTime||this.nextSpeed>1.2||this.pending.length)this.clearDriving();
  }else this.scoreDriving(car,dt);
  if(count&&this.count===count&&(this.remaining-=dt)<1e-9)this.bank()
 }
 scoreDriving(car,dt){
   const kmh=car.v*3.6;
   if(kmh>=55&&!car.bumperTouch){
    this.clean+=car.v*dt;
    if(this.clean>=150){this.clean-=150;this.award('干净利落跑法',150,'150 m')}
   }else this.clean=0;
   const tier=kmh>=260?3:kmh>=200?2:kmh>=135?1:0;
   if(!tier){this.speedTime=0;this.nextSpeed=1.2}
   else{
    this.speedTime+=dt;
    if(this.speedTime+1e-9>=this.nextSpeed){
     this.nextSpeed=3;this.speedTime=0;
     this.award(['','极速','超级极速','极限极速'][tier],[0,100,200,350][tier],Math.floor(kmh)+' km/h')
    }
   }
   // Require real lateral motion, not just a held handbrake.
   if(car.v>=10&&car.drift>.35&&Math.abs(car.side)>Math.max(2,.11*car.v)){
    this.slide+=Math.hypot(car.v,car.side)*dt;
    if(this.slide>=this.nextSlide){
     const level=this.nextSlide>=46?2:this.nextSlide>=26?1:0;
     this.award(['漂移','长距离漂移','极限漂移'][level],[100,200,300][level],Math.floor(this.slide)+' m');
     this.nextSlide+=20
    }
   }else{this.slide=0;this.nextSlide=6}
   for(const pass of this.pending){
    const weave=this.lastSide*pass.side<0&&this.clock-this.lastPass<=2.5;
    this.award(weave?'穿针引线':'险象环生',weave?500:pass.gap<.5?350:250,'间距 '+pass.gap.toFixed(1)+' m');
    this.lastSide=pass.side;this.lastPass=this.clock
   }
   this.pending.length=0
 }
}
