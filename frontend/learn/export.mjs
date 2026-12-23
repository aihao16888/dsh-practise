// Usage: node frontend/learn/export.mjs /path/to/Learn-DeepSeek-Harness.html
import {readFileSync,writeFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const read=name=>readFileSync(new URL(name,import.meta.url),'utf8');
const template=read('index.html');
const scripts=[...template.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>read(m[1]));
// Build all 20 static chapters from the same data as the interactive reader.
// Hash links still work when a preview or content policy blocks scripting.
const plain=runInNewContext(scripts.join('\n')+`
topics.map((t,i)=>{
  const c=lessons[i],route=href('read',i+1);
  return '<article class="plainLesson" id="'+route.slice(1)+'"><a href="#path">← 学习路径</a>'+
    heading(t.name,c.title)+diagram(i+1)+'<p>'+esc(c.intro)+'</p>'+
    c.parts.map(p=>'<h2>'+esc(p.h)+'</h2><p>'+esc(p.desc)+'</p>'+code(p)).join('')+
    '<blockquote>'+esc(c.lesson)+'</blockquote><div class="endnav">'+
    (i?'<a href="'+href('read',i)+'">← 上一篇</a>':'')+
    (i+1<topics.length?'<a href="'+href('read',i+2)+'">下一篇 →</a>':'')+'</div></article>'
}).join('')+'<div class="plainIndex" id="path"><h1>学习路径</h1>'+overview()+
 topics.map((t,i)=>'<p><a href="'+href('read',i+1)+'">'+id(i+1)+'　'+t.cn+'</a>　'+esc(t.q)+'</p>').join('')+
 '<div id="compare"><h2>版本对比</h2>'+compare(2)+'</div><div id="layers"><h2>架构层</h2>'+
 layers.map(([title,list])=>'<h3>'+title+'</h3>'+list.map(k=>'<a href="'+href('read',k)+'">'+topics[k-1].cn+'</a>').join(' · ')).join('')+
 '</div><details><summary>源码许可 · MIT</summary><pre>'+esc(notice)+'</pre></details></div>'`);
let pos=0;
const html=template.replace('<link rel="stylesheet" href="site.css">',()=>'<style>'+read('site.css')+
  ' .plainIndex #switch{display:none} .layout:has(.plainIndex){display:block} .layout:has(.plainIndex) aside{display:none}</style>')
  .replace(/(<main[^>]*>)[\s\S]*?<\/main>/,(_,open)=>open+plain+'</main>')
  .replace(/<script src="[^"]+"><\/script>/g,()=>'<script>'+scripts[pos++].replace(/<\/script/gi,'<\\/script')+'</script>');
if(!process.argv[2] || resolve(process.argv[2])===fileURLToPath(new URL('index.html',import.meta.url)))throw Error('Specify a separate HTML output file');
writeFileSync(process.argv[2],html);
