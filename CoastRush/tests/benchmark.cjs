'use strict';
const fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,process.env.COASTRUSH_NODE_MODULES,process.env.USERPROFILE&&path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules')].filter(Boolean)}));
const out=path.resolve(process.argv[2]||'work/bench/current');
const file=path.resolve(process.env.COASTRUSH_SOURCE||path.join(__dirname,'../desktop/index.html'));
const full=process.argv.includes('--full');
const cameras={
 rally:[['approach',0,9000],['entry',0,9190],['pass',0,9260],['apex',0,9307],['exit',0,9400],['crest',0,9600],['wet',0,9260,true],
 ['tunnel-in',0,4395],['tunnel-out',0,5190],['tunnel-end',0,5372],['gravel',1,10860]],
 pku:[['lake',0,2309,true,.53]],coast:[['coast',0,1350,true]]
};
async function capture(page,scene){
 await page.evaluate(scene=>{
  const [,side,d,wet,look=0]=scene;
  input.lookRight=look;
  paused=true;
  if(rally)setBranch(side);
  p=driver(d,0);p.v=30;p.gravel=!!main[Math.floor(d/L*(main.length-1))].gravel;
  wetUniforms.rainGloss.value=+!!wet;wetFirst=true;
  lastShade.setScalar(1e6);lastProbe.setScalar(1e6);
  camMode=0;camera.fov=60;time=0;
  view(0,true);draw(0);
 },scene);
 await page.screenshot({path:path.join(out,scene[0]+'.jpg'),quality:95});
}
// The car and camera follow an identical, time-indexed 600 m path every 20 seconds.
// This isolates rendering cost. Full physics and gameplay are covered in desktop.cjs.
async function measure(){
 const next=()=>new Promise(resolve=>requestAnimationFrame(()=>resolve(performance.now())));
 const info=renderer.info;
 info.autoReset=false;
 const runs=[],memory=[];
 const percentile=(a,p)=>[...a].sort((x,y)=>x-y)[Math.ceil(a.length*p)-1];
 function replay(seconds,dt){
  p=driver(9000+30*(seconds%20));p.v=30;time=seconds;
  view(0,true);info.reset();draw(dt);
  if(renderer.getContext().isContextLost())throw Error('WebGL context lost')
 }
 setBranch(0);wetUniforms.rainGloss.value=0;camMode=0;camera.fov=60;
 for(let n=0;n<3;n++){
  let start=await next(),prev=start;
  while(prev-start<15000){replay((prev-start)/1000,1/60);prev=await next()}
  const frames=[],calls=[],triangles=[];
  start=prev;
  while(prev-start<60000){
   replay((prev-start)/1000,(frames.at(-1)||16.67)/1000);
   const end=await next();
   frames.push(end-prev);calls.push(info.render.calls);triangles.push(info.render.triangles);prev=end
  }
  runs.push({fps:frames.length*1000/(prev-start),p50:percentile(frames,.5),p95:percentile(frames,.95),
   calls50:percentile(calls,.5),calls95:percentile(calls,.95),triangles50:percentile(triangles,.5),frames,calls})
 }
 for(let i=0;i<5;i++){
  begin(true);paused=true;draw(0);await next();memory.push({...info.memory})
 }
 const summary={};
 for(const k of ['fps','p50','p95','calls50','calls95','triangles50'])summary[k]=percentile(runs.map(r=>r[k]),.5);
 return {runs,summary,memory}
}
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu']});
 try{
  const errors=[];
  for(const [map,views] of Object.entries(cameras)){
   if(process.env.COASTRUSH_MAP&&map!==process.env.COASTRUSH_MAP)continue;
   const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1});
   page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
   page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(-500))}});
   await page.addInitScript(()=>localStorage.setItem('cr-model','a3'));
   await page.goto(pathToFileURL(file).href+'?map='+map);
   await page.waitForFunction(()=>typeof atlas!=='undefined'&&!document.getElementById('loading')&&panorama.image&&asphalt.image);
   const config=await page.evaluate(()=>{
    paused=true;
    const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
    return {gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown',model:activeSpec.id,
      dpr:devicePixelRatio,pixels:[gl.drawingBufferWidth,gl.drawingBufferHeight],camera:0,quality:'default'}
   });
   if(config.model!=='a3')throw Error('A3 was not selected');
   console.log(map,config.gpu);
   for(const scene of views)await capture(page,scene);
   const meta={...config,browser:browser.version(),views};
   if(map==='rally'&&full){
    const result=await page.evaluate(measure);
    console.log(result.summary,result.memory);
    Object.assign(meta,result);
   }
   fs.writeFileSync(path.join(out,map+'.json'),JSON.stringify(meta,null,1));
   await page.close();
   if(errors.length)throw Error(errors.join('\n').slice(-1200))
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
