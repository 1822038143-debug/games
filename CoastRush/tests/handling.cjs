'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),os=require('node:os'),fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const {chromium}=require(require.resolve('playwright',{paths:[__dirname,process.env.COASTRUSH_NODE_MODULES,process.env.USERPROFILE&&path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules')].filter(Boolean)}));
(async()=>{
 const browser=await chromium.launch({headless:true,channel:'chrome',args:['--enable-gpu']});
 try{
 const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
 page.on('pageerror',e=>{console.error(e);errors.push(e.message)});
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-240))});
 const out=process.env.COASTRUSH_OUTPUT||os.tmpdir();
 const shot=name=>page.screenshot({path:path.join(out,'v04-'+name+'.jpg'),quality:92});
 const press=k=>page.keyboard.press(k);
 const go=async id=>{
  await page.goto(pathToFileURL(process.env.COASTRUSH_BUNDLE||path.resolve(__dirname,'../desktop/index.html')).href+'?map='+id);
  await page.waitForFunction(()=>!document.getElementById('loading')&&typeof handlingPanel!=='undefined');
  assert.equal(await page.evaluate(()=>mapId),id);
 };
 await go('chongqing');await shot('start');
 await page.click('#handlingButton',{timeout:7000});
 await shot('panel');
 await page.focus('#driveSteer');await press('ArrowRight');await press('ArrowRight');
 assert.equal(await page.textContent('#steerPct'),'110%');
 assert.equal(await page.evaluate(()=>paused&&handlingPanel.open),true);
 await page.click('[data-drive-mode="2"]');await page.selectOption('#driveTransmission','manual');
 await page.click('#driveTcs');await page.click('#applyDrive');
 assert.deepEqual(await page.evaluate(()=>[paused,drivePrefs.mode,drivePrefs.manual,drivePrefs.tcs]),[false,2,true,false]);
 await press('x');assert.equal(await page.evaluate(()=>p.gear),2);
 await page.waitForFunction(()=>!p.shiftTime);await press('z');assert.equal(await page.evaluate(()=>p.gear),1);
 await press('v');await page.click('#driveDefault');
 assert.equal(await page.inputValue('#driveSteer'),'100');
 await press('Escape');assert.equal(await page.evaluate(()=>drivePrefs.sensitivity),110);
 assert.equal(await page.evaluate(()=>drivePrefs.mode),2);
 await page.keyboard.down('w');await page.waitForFunction(()=>p.v>6);
 await press('v');await page.keyboard.up('w');
 const first=await page.evaluate(()=>[time,p.v]);await shot('moving');
 assert.deepEqual(await page.evaluate(()=>[time,p.v]),first);
 await press('Escape');await press('g');await press('6');await press('Enter');await press('v');
 assert.ok(await page.evaluate(()=>activeSpec.electric&&$('driveTransmission').disabled&&$('driveTransmission').value==='ev'));
 await shot('su7');await press('Escape');
 await go('tokyo');assert.equal(await page.evaluate(()=>drivePrefs.sensitivity),110);assert.deepEqual(await page.evaluate(()=>[activeSpec.electric,drivePrefs.mode,drivePrefs.manual,drivePrefs.tcs]),[true,2,true,false]);
 await page.setViewportSize({width:1280,height:720});await press('v');await page.click('#driveDefault');await page.click('#applyDrive');assert.equal(await page.evaluate(()=>drivePrefs.mode),1);assert.equal(await page.evaluate(()=>drivePrefs.sensitivity),100);await shot('tokyo');
 await press('Enter');await press('Escape');await press('v');await press('Escape');
 assert.ok(await page.evaluate(()=>racing()&&paused&&!$('overlay').hidden));
 await page.click('#resume');await press('b');assert.ok(await page.isVisible('#cityPanel'));await press('Escape');
 if(!process.env.QUICK)for(const id of ['beijing','tianmen','muchen','rally','coast','pku']){
  await go(id);await page.keyboard.down('w');await page.waitForFunction(()=>p.v>2);await page.keyboard.up('w');
  console.log(id,await page.evaluate(()=>[p.chassis.road,p.gear,drivePrefs.mode]));
  await press('v');assert.ok(await page.isVisible('#handlingPanel'));await press('Escape')
 }
 assert.deepEqual(errors,[]);console.log('Driving setup, shift keys, modal isolation, EV and saved preferences passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
