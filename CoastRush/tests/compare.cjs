'use strict';
// Build a static, offline viewer beside the two benchmark folders.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||'work/bench');
const read=(dir,map)=>JSON.parse(fs.readFileSync(path.join(root,dir,map+'.json'),'utf8'));
function pair(map){
 const a=read('before',map),b=read('final',map);
 for(const key of ['browser','gpu','pixels','dpr','model','quality','camera','views'])assert.deepEqual(b[key],a[key],map+' '+key);
 return [a,b]
}
const [a,b]=pair('rally');
pair('pku');pair('coast');
assert.ok(a.summary&&b.summary,'Re-run both benchmark folders with --full');
const labels={
 approach:'9.00 · 起坡',entry:'9.19 · 进弯',pass:'9.26 · 发卡弯',apex:'9.307 · 弯心',
 exit:'9.40 · 出弯',crest:'9.60 · 上坡',wet:'9.26 · 雨后',
 'tunnel-in':'云杉岭入口','tunnel-out':'云杉岭出口','tunnel-end':'出洞后',
 gravel:'北线砂石',lake:'未名湖畔',coast:'晴湾海岸'
};
for(const name in labels)for(const dir of ['before','final']){
 assert.ok(fs.statSync(path.join(root,dir,name+'.jpg')).size>10000)
}
const metrics=[['fps','平均帧率',' FPS'],['p50','帧时间 P50',' ms'],['p95','帧时间 P95',' ms'],
 ['calls50','绘制次数 P50',''],['calls95','绘制次数 P95',''],['triangles50','三角形 P50','']];
const table=metrics.map(([k,l,u])=>{
 const x=a.summary[k],y=b.summary[k],d=(y/x-1)*100;
 return '<tr><th>'+l+'</th>'+[x,y].map(v=>'<td>'+v.toLocaleString('zh-CN',{maximumFractionDigits:1})+u+'</td>').join('')+
 '<td>'+(d>0?'+':'')+d.toFixed(1)+'%</td></tr>'
}).join('');
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const preview=path.relative(root,path.join(__dirname,'../desktop/index.html')).split(path.sep).join('/')+'?map=rally&preview=songyun';
const html=`<!doctype html><html lang="zh"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>松云垭口 · 同机位对照</title>
<style>
*{box-sizing:border-box}body{background:#0c151b;color:#f3f6f5;font:15px/1.6 'Microsoft YaHei',sans-serif;max-width:1220px;margin:0 auto;padding:22px 4vw}
header,nav,section{display:flex;align-items:center;gap:10px;flex-wrap:wrap}header{justify-content:space-between}small{color:#a1b6c3;letter-spacing:2px}h1{font-size:clamp(23px,3vw,36px);margin:2px 0 10px}h2{font-size:20px}a,button,select{color:inherit;border:1px solid #41525e;background:#17262e;border-radius:5px;text-decoration:none;padding:7px 13px;cursor:pointer;font:inherit}a,button[aria-pressed=true]{background:#ffcf39;color:#14212b;border-color:#ffcf39;font-weight:bold}nav{margin:6px 0 14px;gap:6px}
figure{margin:0;position:relative;aspect-ratio:1.6;overflow:hidden;border-radius:6px;background:#19262e;--cut:45%}
img{position:absolute;width:100%;height:100%;object-fit:contain}#old{clip-path:inset(0 calc(100% - var(--cut)) 0 0)}
i{position:absolute;left:var(--cut);top:0;bottom:0;width:2px;background:white;box-shadow:0 0 6px #0009}
i:after{content:'↔';position:absolute;top:50%;transform:translate(-48%,-50%);color:#111;background:#fff;border-radius:50%;padding:4px 9px;font:700 20px/1.4 sans-serif}
input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:ew-resize}
figure:focus-within{outline:2px solid #ffcf39}section{justify-content:space-between;padding:10px 0;color:#bacad2}table{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums}th,td{padding:8px;border-bottom:1px solid #31414b;text-align:right}th:first-child{text-align:left}p{color:#b2c4cf}b{color:#ffcf39}
</style>
<header><div><small>COAST RUSH　/　云岭南线　9.00 – 9.60 KM</small><h1>松云垭口 · 同机位对照</h1></div>
<a href="${esc(preview)}">从 9 公里处试玩　↗</a></header>
<nav>${Object.entries(labels).slice(0,7).map(([id,title])=>'<button data-id="'+id+'">'+title+'</button>').join('')}
<select id="other" aria-label="其他机位"><option value="">其他机位</option>${Object.entries(labels).slice(7).map(([id,title])=>'<option value="'+id+'">'+title+'</option>').join('')}</select></nav>
<figure><img id="latest" alt="改造后"><img id="old" alt="改造前"><i></i><input type="range" aria-label="改造前所占百分比" value="45"></figure>
<section><button id="left">← 原版</button><span>在图上左右拖动，或点击两边按钮查看整张图</span><button id="right">改造后 →</button></section>
<h2>干燥路面 · 三轮中位数</h2>
<table><thead><tr><th>指标</th><th>改造前</th><th>改造后</th><th>变化</th></tr></thead><tbody>${table}</tbody></table>
<p>A3 Rally #20　·　${b.pixels.join(' × ')}　·　Chrome ${esc(b.browser)}　·　${esc(b.gpu)}</p>
<p>固定追车镜头沿路线以 108 km/h 循环采样，含阴影、反射与主镜头。每轮预热 15 秒、记录 60 秒。性能采样与车辆物理完赛测试分开进行。建议目标为 60 FPS、P95 ≤ 20 ms。</p>
<p>三轮 P95（毫秒）　原版 ${a.runs.map(r=>r.p95.toFixed(1)).join(' / ')}　　改造后 ${b.runs.map(r=>r.p95.toFixed(1)).join(' / ')}</p>
<p>五次重开后的几何体数量为 ${b.memory.map(r=>r.geometries).join(' / ')}，纹理数量为 ${b.memory.map(r=>r.textures).join(' / ')}。</p>
<script>
const get=s=>document.querySelector(s),range=get('input'),other=get('select');
function show(id){
 get('#old').src='before/'+id+'.jpg';
 get('#latest').src='final/'+id+'.jpg';
 for(const b of document.querySelectorAll('[data-id]'))b.setAttribute('aria-pressed',String(b.dataset.id===id));
 if(!other.querySelector('option[value="'+id+'"]'))other.value=''
}
function cut(value){range.value=value;get('figure').style.setProperty('--cut',value+'%')}
for(const b of document.querySelectorAll('[data-id]'))b.onclick=()=>show(b.dataset.id);
other.onchange=()=>show(other.value||'pass');
range.oninput=()=>cut(range.value);
get('#left').onclick=()=>cut(100);
get('#right').onclick=()=>cut(0);
show('pass');
</script></html>`;
fs.writeFileSync(path.join(root,'compare.html'),html);
fs.writeFileSync(path.join(root,'play.html'),'<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url='+esc(preview)+'"><a href="'+esc(preview)+'">松云垭口试玩</a>');
