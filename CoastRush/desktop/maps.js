'use strict';
// Data shared by the atlas, route construction, physics and saved records.
// All widths are half-widths in metres. Branch order is always south, north.
function yunlingPaths(){
 const start=[[0,0],[120,0],[300,0],[390,0],[420,0]];
 const end=[[11650,0],[11690,0],[11800,0],[11930,0],[12590,0],[12660,0],[12800,27],[12940,0],[13050,0]];
 const south=[[470,-16],[585,-98],[775,-235],[910,-413],[1070,-490],[1310,-450],[1470,-510],[1650,-695],[1840,-765],[2100,-705],[2250,-536],[2280,-315],[2360,-228],[2530,-243],[2690,-370],[2890,-362],[3090,-528],[3250,-553],[3480,-440],[3610,-400],[3720,-400],[4500,-400],[4620,-400],
 [4800,-258],[5030,-181],[5310,-199],[5510,-159],[5690,-173],[5778,-231],[5770,-305],[5670,-354],
 [5460,-343],[5250,-378],[5120,-361],[5030,-407],[5030,-494],[5110,-545],[5270,-541],[5460,-565],
 [5710,-520],[5910,-550],[5980,-624],[5950,-700],[5840,-746],[5680,-769],[5560,-758],[5420,-786],
 [5375,-848],[5440,-895],[5680,-881],[5890,-842],[6120,-854],[6310,-771],[6440,-603],[6610,-502],
 [6740,-521],[6810,-650],[6970,-770],[7180,-718],[7340,-521],[7490,-457],[7680,-503],[7830,-330],[8050,-238],[8300,-330],[8490,-601],[8690,-743],[8930,-739],[9090,-490],[9320,-388],[9570,-512],[9750,-709],[9950,-755],[10140,-683],[10340,-386],[10530,-225],[10770,-260],[11010,-468],[11230,-413],[11400,-230],[11530,-78],[11600,-16]];
 const north=[[470,16],[620,86],[755,99],[854,186],[920,202],[1010,150],[1095,159],[1190,258],[1315,295],[1410,245],[1490,131],[1585,113],[1730,191],[1865,205],[1945,294],[2040,302],[2175,195],[2270,181],[2410,254],[2510,250],[2650,130],[2790,119],[2890,182],[3000,169],[3180,285],[3340,322],[3600,150],[3780,96],[4020,245],[4230,325],[4400,178],[4610,110],[4830,225],[4930,346],[5060,345],[5300,103],[5480,90],[5640,200],[5810,220],[6080,95],[6200,123],[6380,315],[6520,361],[6740,233],[6890,150],[7100,256],[7290,220],[7440,220],[8290,220],[8390,220],[8550,111],[8810,80],[9040,114],[9250,82],[9370,108],[9395,180],[9325,228],
 [9120,203],[8940,234],[8770,202],[8680,243],[8670,319],[8760,369],[8980,345],[9210,382],[9500,356],[9720,282],
 [9810,152],[9950,70],[10110,123],[10200,271],[10310,353],[10460,325],[10590,193],[10720,149],[10960,279],[11110,201],[11260,98],[11410,130],[11500,80],[11600,16]];
 return [south,north].map(path=>[...start,...path,...end])
}

// A compressed, original counter-clockwise circuit, not a navigation map.
const ringScale=1.07;
function thirdRingPath(){
 const route=[[2070,-580],[2070,-260],[2070,20],[2080,360],[2050,630],[2100,940],
 [2050,1240],[1890,1470],[1560,1640],[1210,1690],[940,1640],[750,1670],
 [410,1760],[110,1760],[-240,1760],[-510,1720],[-830,1760],[-1210,1720],
 [-1470,1620],[-1710,1630],[-1930,1490],[-2040,1230],[-2010,890],
 [-2060,620],[-2060,300],[-2060,0],[-2060,-320],[-2010,-670],[-2070,-1040],
 [-2000,-1310],[-1820,-1520],[-1510,-1660],[-1200,-1630],[-990,-1680],
 [-700,-1730],[-310,-1670],[10,-1720],[300,-1700],[570,-1610],[830,-1610],
 [1120,-1720],[1450,-1690],[1730,-1590],[1930,-1430],[2050,-1140],[2070,-840]];
 return [route.map(([x,s])=>[x*ringScale,s*ringScale])]
}
function thirdRingHeight(x,s){
 x/=ringScale;s/=ringScale;
 const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
 const ramp=(d,a,b)=>1-ease((abs(d)-a)/b);
 // Open cut on the west side and two elevated approaches.
 return 1.2+12*ramp(s+1650,190,420)*ramp(x-310,660,410)
  +8*ramp(x-2030,120,320)*ramp(s-860,160,320)
  -9*ramp(x+2060,100,350)*ramp(s-90,260,280)
  +4*ramp(s-1700,100,350)*ramp(x+900,180,260)
}

// Tokyo's compressed night circuit includes the bay crossing and a broad urban grid.
function tokyoNightPath(){
 const route=[[-1280,-520],[-1350,-100],[-1320,380],[-1120,830],[-730,1120],[-230,1270],
  [330,1300],[820,1120],[1190,760],[1380,300],[1390,-180],[1190,-610],[930,-900],
  [420,-1120],[-120,-1100],[-620,-920],[-1030,-760]];
 return [route]
}
function tokyoHeight(x,s){
 return 1.15+1.2*Math.sin(x*.004+s*.003)
}

const stageDefaults={
 kind:'stage',halfWidth:10.8,gravelHalf:10,fork:420,split:490,recovery:359,
 branches:['south','north'],gateInterval:635
};
const mapConfigs=[
 {...stageDefaults,id:'rally',title:'云岭拉力赛',raceName:'云岭拉力赛',label:'云岭拉力赛　 /　竞速',
  previousKey:'cr-ridge-long-best',linePrefix:'cr-ridge-pass-',merge:11650,finish:13050,
  paths:yunlingPaths,height:(x,s)=>ridgeHeight(x,s),gravel:q=>gravelAt(q.x,q.s),
  tunnels:[
 {name:'云杉岭',from:3770,to:4450,s:-400,route:0},
 {name:'赤石峡',from:7510,to:8220,s:220,route:1},
 {name:'风口山',from:11980,to:12540,s:0,route:2}
]},
 {...stageDefaults,id:'muchen',title:'沐尘100',raceName:'沐尘100',label:'沐尘100　 /　单人计时',
  aliases:['muchen100','muchen-north','muchen-south'],solo:true,
  previousKey:'muchen100-timed',linePrefix:'muchen100-stage-v2-',merge:9200,finish:9900,
  paths:()=>[muchenPath(false),muchenPath(true)],height:muchenHeight,gravel:q=>q.l>=3000&&q.l<9800,
  gateDivisions:24,tunnels:[muchenBore]},
 {id:'tianmen',title:'天门山 · 99 道弯',raceName:'天门山爬坡赛',kind:'climb',halfWidth:10.3,
  previousKey:'cr-tianmen-99-v1-wide',recordKey:'cr-tianmen-flight-v2',height:(x,s)=>mountainSurface(x,s)},
 {id:'beijing',title:'北京 · 深夜三环',raceName:'三环竞速',kind:'circuit',
  previousKey:'beijing-third-ring-v1',halfWidth:11.6,gateCount:24,gateWindow:85,
  height:thirdRingHeight,paths:thirdRingPath},
 {id:'chongqing',title:'重庆 · 两江夜驰',raceName:'两江环城赛',kind:'circuit',
  previousKey:'cr-cq-ring-v1',halfWidth:11.6,gateCount:19,gateWindow:85,
  height:(x,s)=>cqHeight(x,s),paths:()=>cqPaths()},
 {id:'tokyo',title:'东京 · 湾岸夜行',raceName:'东京夜行赛',kind:'circuit',
  previousKey:'tokyo-night-bay-v1',halfWidth:7,gateCount:24,gateWindow:85,
  height:tokyoHeight,paths:tokyoNightPath},
 {id:'hongkong',aliases:['hk'],title:'香港 · 维港双隧',raceName:'维港环城赛',kind:'circuit',
  previousKey:'cr-hk-harbour-v1',halfWidth:11.6,gateCount:20,gateWindow:75,
  height:(x,s)=>hkHeight(x,s),paths:()=>hkPaths()},
 {id:'coast',title:'晴湾海岸',raceName:'环岛赛',kind:'circuit',halfWidth:10.4,
  previousKey:'coastrush-best',gateCount:11,gateWindow:90,
  height:(x,s)=>2.2*sin(s*.015)+4*sin(s*.006)+4*sin(x*.012)+0.018*x+1.8*cos(x*.02+s*.022),
  paths:()=>[[[0,0],[0,52],[0,85],[18,174],[140,272],[161,388],[40,502],[4,616],[26,818],[156,952],[380,965],[570,870],[720,900],[878,810],[900,643],[750,475],[732,340],[851,148],[790,-40],[570,-110],[496,-270],[300,-330],[109,-260],[12,-154],[0,-60]],
   [[157,360],[320,415],[447,329],[600,316],[730,370]],
   [[380,965],[325,773],[460,600],[447,329],[400,100],[559,-120]],
   [[0,614],[130,680],[325,773],[587,672],[890,635]],
   [[116,-265],[244,-61],[400,100],[590,115],[850,150]]]},
 {id:'pku',title:'北京大学 · 燕园',raceName:'燕园赛',kind:'circuit',halfWidth:9.2,sideWidth:4.1,
  previousKey:'yanyuan-best',gateCount:9,gateWindow:65,height:()=>0,
  paths:()=>[circuit,...[[[628,540],[625,492],[625,416],[629,360]],[[593,480],[655,481],[724,482],[787,482],[829,479]],[[629,601],[680,602],[724,597],[792,596]],[[518,413],[523,396],[555,395]],[[654,358],[640,375],[641,397],[669,429],[707,442],[741,431],[784,441],[820,449]]].map(survey)]}
];
const mapRegistry=new Map();
for(const config of mapConfigs){
 for(const id of [config.id,...(config.aliases||[])]){
  if(mapRegistry.has(id))throw Error('重复的地图 ID '+id);
  mapRegistry.set(id,config)
 }
}
const stormStart=!location.search && !location.hash && globalThis.document?.documentElement?.dataset.storm==='true';
const requestedMap=stormStart?'chongqing':new URLSearchParams(location.search).get('map')||new URLSearchParams(location.hash.slice(1)).get('map');
const activeMap=mapRegistry.get(requestedMap)||mapRegistry.get('pku');
const {id:mapId,raceName,previousKey:previousRecordKey}=activeMap;
const recordKey=activeMap.recordKey??(previousRecordKey+'-wide');
const mountain=activeMap.kind==='climb';
const hongkong=mapId==='hongkong';
const beijing=mapId==='beijing',chongqing=mapId==='chongqing',tokyo=mapId==='tokyo',cityMode=beijing||chongqing||tokyo||hongkong;
const leftTraffic=tokyo||hongkong;
const cityPrefix=hongkong?'cr-hk-':chongqing?'cr-cq-':tokyo?'cr-tk-':'cr-bj-',cityName=hongkong?'香港':chongqing?'重庆':tokyo?'东京':'北京';
const rally=activeMap.kind==='stage',campus=mapId==='pku',muchen=mapId==='muchen';
