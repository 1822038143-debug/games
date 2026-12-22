'use strict';
// Altitude is parameterized by distance travelled, so the return legs of a
// switchback can climb even when they head back west. The interpolated hillside
// continues the same surface away from the road.
const passes=[
 {name:'松云垭口',route:0,entry:4640,crest:6400,exit:7940,lift:160},
 {name:'鹰背岭',route:1,entry:8410,crest:9720,exit:11330,lift:130}
];
function preparePasses(){
 for(const pass of passes){
 const a=stages[pass.route];
 const [lo,hi,end]=[pass.entry,pass.crest,pass.exit].map(x=>a.find(q=>q.x>=x).l);
 Object.assign(pass,{lo,hi,end});
 const rise=(l)=>pass.lift*.5*(1-cos(Math.PI*clamp(l<hi?(l-lo)/(hi-lo):(end-l)/(end-hi),0,1)));
 pass.rise=rise;
 const x0=pass.entry-380,s0=pass.route?-230:-1110,w=Math.ceil((pass.exit-pass.entry+760)/10)+1,h=119;
 const field=new Float32Array(w*h),weight=new Float32Array(w*h);
 // Weighted elevation samples blend the space between hairpins without steps.
 for(let l=lo-310;l<end+310;l+=12){
 let q=sample(l,a),x=(q.x-x0)/10,z=(q.s-s0)/10,height=rise(l);
 for(let j=max(0,Math.ceil(z-31));j<=min(h-1,z+31);j++){
 for(let i=max(0,Math.ceil(x-31));i<=min(w-1,x+31);i++){
 let d2=(i-x)**2+(j-z)**2;
 if(d2>=961)continue;
 let k=j*w+i,f=((1-d2/961)/(d2+7))**2;
 field[k]+=height*f;weight[k]+=f
 }}
 }
 for(let k=0;k<field.length;k++)field[k]/=weight[k]+.0000018;
 pass.terrain=(x,s)=>{
 let u=(x-x0)/10,v=(s-s0)/10,i=Math.floor(u),j=Math.floor(v),k=i+j*w;
 if(i<0||j<0||i>=w-1||j>=h-1)return 0;
 return mix(mix(field[k],field[k+1],u-i),mix(field[k+w],field[k+w+1],u-i),v-j)
 }
 }
}
function passHeight(x,s,base){
 const pass=x<8200?passes[0]:passes[1];
 if(x<pass.entry-320||x>pass.exit+320||s<(pass.route?-220:-1100)||s>(pass.route?930:55))return base;
 const n=nearest(x,s);
 let rise=pass.terrain(x,s);
 if(n.p){
 let edge=clamp((n.d-18)/13,0,1);
 let height=n.p.id===pass.route?pass.rise(n.l):0;
 rise=mix(height,rise,edge*edge*(3-2*edge))
 }
 return base+rise
}
function climbAt(a,l){
 if(muchen){
  const x=sample(l,a).x;
  return a.north?(x>950&&x<8700?snowPass:null):(x>600&&x<8850&&!tubeAt(x,muchenBore.s,35)?forestPass:null)
 }
 const pass=passes[+a.north];
 return l>=pass.lo&&l<=pass.end?pass:null
}
function stageGrade(a,d){
 const q=sample(d-9,a),r=sample(d+9,a);
 return (ground(r.x,r.s)-ground(q.x,q.s))/18
}
