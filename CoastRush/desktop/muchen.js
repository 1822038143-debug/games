'use strict';
// Local Muchen layout, rotated eastbound to use the shared stage gates.
// Both lines run in the same world. Keep the tunnel approaches collinear.
const muchenSouth=[
 [470,-16],[585,-98],[780,-295],[932,-602],[1180,-735],[1400,-638],[1570,-315],
 [1740,-145],[1950,-148],[2140,-351],[2270,-670],[2500,-812],[2740,-634],
 [2890,-273],[3110,-110],[3320,-218],[3460,-484],[3630,-575],
 [3760,-575],[4310,-575],[4450,-575],[4650,-432],[4810,-190],[5020,-144],
 [5230,-322],[5390,-670],[5620,-797],[5820,-540],[5980,-195],[6210,-145],
 [6380,-378],[6530,-700],[6790,-767],[7030,-498],[7250,-184],[7480,-161],
 [7710,-422],[7890,-685],[8120,-726],[8330,-512],[8550,-213],[8740,-178],
 [8990,-109],[9150,-16]
];
const muchenNorth=[
 [470,16],[620,86],[900,430],[1110,710],[1380,655],[1600,392],[1870,250],
 [2240,341],[2430,512],[2350,668],[2040,703],[1930,731],[1910,761],[1905,805],[1912,851],[1934,885],[2060,908],
 [2540,850],[2790,685],[2910,392],[3100,172],[3340,212],[3600,465],
 [3980,544],[4300,397],[4430,210],[4670,155],[4870,331],[5060,675],
 [5260,754],[5400,664],[5350,500],[5160,296],[5200,160],[5400,111],
 [5690,244],[6010,587],[6240,717],[6460,656],[6740,340],[6950,161],
 [7220,195],[7460,445],[7740,735],[8110,786],[8450,519],[8690,273],
 [8960,123],[9150,16]
];
function muchenPath(north){
 const points=north?muchenNorth:muchenSouth;
 // Preserve the fork width while fitting the timed distances.
 const branchPoints=points.map(([x,s])=>[x,s*(x<600||x>9000?1:north?.661:.952)]);
 return [[0,0],[120,0],[300,0],[390,0],[420,0],...branchPoints,[9200,0],[9240,0],[9370,0],[9810,0],[9900,0]]
}

// Shared by the road mesh, free driving and timed contacts.
const muchenRailOffset=3.95;
function hasMuchenRail(x,s){
 return x>490&&x<mergeX-65&&!tubeAt(x,s,6)
}
const muchenBore={name:'九曲岭',from:3810,to:4260,s:-575*.952,route:0};
const snowPass={name:'雪峰垭口'},forestPass={name:'九连弯'};
function snowy(x,s){return s>55&&x>=2120&&x<=4500}
function muchenHeight(x,s){
 // A single continuous height field covers both roads and the valley between.
 // Blend only in the median. Never switch heights at a spatial index boundary.
 const blend=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
 const north=blend((s+60)/120);
 const hill=(start,top,end)=>blend((x-start)/(top-start))*blend((end-x)/(end-top));
 const ridge=225*hill(500,3230,5350)+147*hill(5350,7320,9100);
 const south=53*hill(500,2130,3690)+76*hill(4360,6100,7650)+51*hill(7620,8370,9140);
 const base=5*sin(x*.0011)+7*sin(s*.0008+x*.00055)+3*sin(s*.0021-x*.0012)+1.2*cos(x*.004+s*.002);
 const t=muchenBore;
 const lining=blend(1-max(t.from-x,x-t.to,0)/260)*blend(1-max(0,abs(s-t.s)-22)/110);
 return mix(base+mix(south,ridge,north),tubeSlope(t,x),lining)
}
