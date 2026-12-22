'use strict';
// Arcade tuning values. All speeds in km/h except internal physics velocities (m/s).
const fleet=[
 {id:'458',name:'458 Italia',make:'Ferrari',type:'中置跑车',style:'高速均衡',text:'出弯加速快，制动距离短。适合晴湾的长直道。',color:0xe70d0e,limit:302,power:11.7,drag:.082,stop:13.9,steering:1,grip:1,slip:1,dirt:1,rev:1,gears:7,nitro:11,width:1.98,length:4.53,eye:1.032,ride:0},
 {id:'rs',name:'Swift RS',make:'Kestrel',type:'短轴掀背',style:'灵活过弯',text:'转向响应最快，松开手刹后迅速恢复抓地。适合燕园的连续弯。',color:0x0976da,limit:242,power:9.4,drag:.078,stop:13,steering:1.24,grip:1.19,slip:.75,dirt:1.23,rev:1.31,gears:6,nitro:10,width:1.89,length:4.08,eye:1.27,ride:.25},
 {id:'v8',name:'Tempest 8',make:'Orson',type:'V8 肌肉轿跑',style:'动力漂移',text:'起步扭矩大，尾部更容易滑动。用短促的反打控制漂移角度。',color:0xff8b09,limit:321,power:13.35,drag:.091,stop:11.1,steering:.94,grip:.82,slip:1.45,dirt:.88,rev:.71,gears:6,nitro:12,width:2.04,length:4.88,eye:1.135,ride:.10},
 {id:'trx',name:'Terra 4X',make:'Arden',type:'四驱越野',style:'草地抓地',text:'高底盘、长行程悬挂。草地上动力损失小，进弯需要提早刹车。',color:0x81954e,limit:216,power:8.5,drag:.079,stop:10.2,steering:.89,grip:.92,slip:.91,dirt:2.9,rev:.64,gears:5,nitro:9,width:2.05,length:4.65,eye:1.62,ride:.57},
 {id:'a3',name:'A3 Rally #20',make:'Audi',type:'20 号拉力车',style:'砂石四驱',text:'以 A3 Sportback 为原型。短齿比、宽轮距，适合碎石岭连续弯。',color:0xf4f6f7,limit:268,power:12.2,drag:.099,stop:13.55,steering:1.17,grip:1.24,slip:.93,dirt:3.25,rev:1.12,gears:6,nitro:10,width:1.94,length:4.36,eye:1.255,ride:.22},
 {id:'su7-ultra',name:'SU7 Ultra',make:'小米',type:'纯电轿跑',style:'三电机四驱',text:'按住 W 行驶时缓慢回充，松油或制动可加快回收。按住 W 和 Shift 释放电能。',color:0xffcb05,limit:350,power:15.8,drag:.092,stop:14.1,steering:.99,grip:1.13,slip:.94,dirt:.95,electric:true,gears:1,nitro:8,width:1.97,length:5.115,eye:1.142,ride:.115}
];
function savedItem(key,defaultValue){try{return localStorage.getItem(key)??defaultValue}catch{return defaultValue}}
function saveItem(key,value){try{localStorage.setItem(key,value)}catch{}}
let activeIndex=Math.max(0,fleet.findIndex(c=>c.id===savedItem('cr-model','458'))),activeSpec=fleet[activeIndex];
function selectedPaint(spec){return Number(savedItem('cr-paint-'+spec.id,spec.color))}
function gearAt(kmh){return kmh<2?'N':activeSpec.electric?'D':Math.min(activeSpec.gears,1+Math.floor(kmh/(activeSpec.limit/activeSpec.gears*1.07)))}

