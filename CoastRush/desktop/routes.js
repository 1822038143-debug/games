'use strict';
const mountain=new URLSearchParams(location.search).get('map')==='tianmen';
const rally=new URLSearchParams(location.search).get('map')==='rally';
const campus=!mountain&&!rally&&new URLSearchParams(location.search).get('map')!=='coast';
const previousRecordKey=mountain?'cr-tianmen-99-v1-wide':rally?'cr-ridge-long-best':campus?'yanyuan-best':'coastrush-best';
const recordKey=mountain?'cr-tianmen-flight-v2':previousRecordKey+'-wide';
const raceName=mountain?'天门山爬坡赛':rally?'云岭拉力赛':campus?'燕园赛':'环岛赛';
// Digitized against the 1650 px wide PKU main campus plan, north up.
// One map unit is assigned 2.15 game metres, with generous curve radii.
const X=u=>(u-475)*2.15,S=v=>(620-v)*2.15;
const survey=pts=>pts.map(([u,v])=>[X(u),S(v)]);
const circuit=survey([[795,365],[799,377],[802,399],[811,421],[820,449],[829,479],[824,505],[799,535],[790,559],[792,610],[795,649],[786,674],[763,696],[738,699],[724,681],[721,650],[703,632],[659,622],[632,601],[628,545],[620,499],[593,480],[551,467],[526,446],[518,413],[527,377],[558,363],[611,361],[654,358],[698,343],[737,328],[771,333],[789,353]]);
const shore=survey([[638,388],[658,391],[679,376],[690,356],[716,346],[748,343],[770,346],[785,364],[793,393],[789,426],[779,434],[756,426],[743,416],[717,433],[692,434],[670,425],[655,411]]);
const island=survey([[686,386],[698,374],[719,367],[726,375],[721,391],[724,402],[712,407],[701,399]]);
const landmarks=[
 ['未名湖',733,385,727,346,789,445,3],
 ['博雅塔',801,443,796,371,801,443,17],
 ['北京大学图书馆',735,550,814,551,754,551,13],
 ['百周年纪念讲堂',752,657,788,693,752,657,11],
 ['西校门',493,395,469,395,493,395,4]
].map(([name,u,v,a,b,c,d,y])=>({name,x:X(u),s:S(v),eye:[X(a),S(b)],target:[X(c),S(d),y]}));
function insideArea(x,s,poly){
 let hit=false;
 for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  let [a,b]=poly[i],[c,d]=poly[j];
  if((b>s)!==(d>s)&&x<(c-a)*(s-b)/(d-b)+a)hit=!hit
 }
 return hit
}
const structures=[];
function campusCollision(p,bump){
 for(let [x,s,w,d,t] of structures){
 let c=Math.cos(t),a=Math.sin(t),u=(p.x-x)*c-(p.s-s)*a,v=(p.x-x)*a+(p.s-s)*c;
 let dx=w+1-Math.abs(u),ds=d+1-Math.abs(v);
 if(dx>0&&ds>0){
 let side=Math.sign((dx<ds?u:v)||1);
 if(dx<ds)bump(c*side,-a*side,dx);else bump(a*side,c*side,ds)
 }
 }
 if(p.x<X(463))bump(1,0,X(463)-p.x);
 if(p.x>X(872))bump(-1,0,p.x-X(872));
 if(p.s>S(293))bump(0,-1,p.s-S(293));
 if(p.s<S(738))bump(0,1,S(738)-p.s)
}

