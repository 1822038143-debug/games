const fs=require('node:fs'),path=require('node:path');
process.chdir(__dirname);
const read=file=>fs.readFileSync(file,'utf8');
const html=read('index.html').replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+read('style.css')+'</style>')
.replace(/<script src="([^"]+)"><\/script>/g,(_,name)=>'<script>\n'+read(name).replace(/<\/script/ig,'<\\/script')+'\n</script>')
.replace('</body>',()=>'<template id="credits"><pre>'+read('../CREDITS.txt')+read('../vendor/LICENSE')+'</pre></template></body>');
fs.writeFileSync('../CoastRush.html',html);
