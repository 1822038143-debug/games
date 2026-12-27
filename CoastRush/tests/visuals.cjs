'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,process.env.COASTRUSH_NODE_MODULES,process.env.USERPROFILE&&path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules')].filter(Boolean)}));
(async()=>{
 const b=await chromium.launch({headless:true,channel:'chrome',args:['--enable-gpu']});
 try{
  const page=await b.newPage({viewport:{width:1280,height:720}});
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e)});
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(-640));console.error(errors.at(-1))}});
  const root=pathToFileURL(process.env.COASTRUSH_BUNDLE||path.resolve(__dirname,'../desktop/index.html')).href;
  for(const id of ['chongqing','rally','pku','muchen','tianmen','coast','beijing','hongkong','tokyo']){
   await page.goto(root+'?map='+id+(id==='chongqing'?'&preview=sunset':''),{timeout:90000});
   await page.waitForFunction(()=>!document.getElementById('loading')&&typeof vista!=='undefined',null,{timeout:60000});
   assert.equal(await page.evaluate(()=>mapId),id);
   await page.keyboard.press('l');
   assert.ok(await page.evaluate(()=>paused&&$('visualPanel').open));
   if(id==='chongqing'){
    assert.deepEqual(await page.evaluate(()=>[vista.hour,vista.weather,Math.round(p.s)]),[17.5,2,790]);
    for(const k of [0,3,1,2]){
     await page.click('[data-level="'+k+'"]');
     assert.equal(await page.evaluate(()=>vista.level),k);
     assert.equal(await page.evaluate(()=>renderer.getContext().getError()),0);
    }
    await page.click('#sunRun');
    const report=await page.evaluate(()=>{
     vista.weather=4;
     return [0,88,130,178].map(t=>{
      vista.cycle=t;draw(.016);
      return [vista.rain,wetUniforms.rainGloss.value,cityGrip,vista.hour]
     })
    });
    assert.ok(report[0][3]>17.5&&report[0][2]===1&&report[1][0]===1&&report[1][2]===.76&&report[2][0]===0&&report[2][1]>0&&report[3][1]===0);
    await page.click('#sunRun')
   }
   await page.click('[data-hour="17.5"]');
   await page.selectOption('#skyMood','3');
   assert.ok(await page.evaluate(()=>vista.rain===1&&wetUniforms.rainGloss.value===1));
   await page.click('[data-hour="23"]');
   assert.ok(await page.evaluate(()=>nightMode));
   await page.click('#resetSky');
   assert.ok(await page.evaluate(()=>vista.hour===null&&vista.weather===-1&&nightMode===cityMode));
   await page.keyboard.press('Escape');
   await page.keyboard.down('w');await page.waitForFunction(()=>p.v>2);await page.keyboard.up('w');
   if(id==='chongqing'){
    assert.ok(await page.evaluate(()=>{
     cityEvent=4;begin(true);draw(0);toggleDayNight();changeWeather();
     return vista.locked&&nightMode&&cityWeather===3&&cityGrip===.76
    }))
   }
   assert.deepEqual(errors,[]);console.log(id,'OK')
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
