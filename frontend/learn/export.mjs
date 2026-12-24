// Build a standalone reader. Hash links still work without scripts.
import {readFileSync,writeFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8');
const template=read('index.html');
const scripts=[...template.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>read(m[1]));
const body=runInNewContext(scripts.join('\n')+`
topics.map((_,i)=>'<section class="plain" id="read/'+id(i+1)+'"><a href="#home">← 首页</a>'+lesson(i+1,true)+'</section>').join('')+
'<section class="plain" id="path">'+path()+'</section><div id="home">'+home()+'</div>'`);
const css=`
.plain{display:none}.plain:target,#path:has(:target){display:block}
.plain:target~#home,#path:has(:target)~#home{display:none}
.plain .stepping,.plain .readingTools,.plain .scale,.plain [aria-pressed="false"]:not(g){display:none}
.plain .trace button,.plain [data-row]{pointer-events:none}
.plain .jump,.plain [data-row]{cursor:default}
.plain .lesson{padding-top:10px}
`;
let pos=0;
const html=template.replace('<link rel="stylesheet" href="site.css">',()=>'<style>'+read('site.css')+css+'</style>')
  .replace(/(<main[^>]*>)[\s\S]*?<\/main>/,(_,open)=>open+body+'</main>')
  .replace(/<script src="[^"]+"><\/script>/g,()=>'<script>'+scripts[pos++].replace(/<\/script/gi,'<\\/script')+'</script>');
if(!process.argv[2] || resolve(process.argv[2])===fileURLToPath(new URL('index.html',import.meta.url)))throw Error('Specify a separate HTML output file');
writeFileSync(process.argv[2],html);
