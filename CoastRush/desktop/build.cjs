const fs=require('node:fs');
process.chdir(__dirname);
const read=file=>fs.readFileSync(file,'utf8');
const storm=process.argv.includes('--storm');
const html=read('index.html')
.replace('<html lang="zh-CN">',storm?'<html lang="zh-CN" data-storm="true">':'<html lang="zh-CN">')
.replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+read('style.css')+'</style>')
.replace(/<script src="([^"]+)"><\/script>/g,(_,name)=>'<script>\n'+read(name).replace(/<\/script/ig,'<\\/script')+'\n</script>')
.replace('</body>',()=>'<template id="credits"><pre>'+read('../CREDITS.txt')+read('../vendor/LICENSE')+'</pre></template></body>');
fs.writeFileSync('../CoastRush.html',html);
