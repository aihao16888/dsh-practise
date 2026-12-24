// Only the downloadable reader bundles every chapter. Server pages fetch one at a time.
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8');
export function assemble(template){
  const scripts=[...template.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>({file:m[1],js:read(m[1])}));
  const count=runInNewContext(scripts.find(s=>s.file==='topics.js').js+'\n;topics.length');
  const data=scripts.find(s=>s.file==='course.js');
  for(let n=1;n<=count;n++){
    const dir='../../course/s'+String(n).padStart(2,'0')+'/';
    const chapter=[n,read(dir+'README.md'),JSON.parse(read(dir+'simulation.json')),JSON.parse(read(dir+'source.json'))];
    data.js+='\ninstallChapter(...'+JSON.stringify(chapter)+');\n';
  }
  return scripts.map(s=>s.js);
}
