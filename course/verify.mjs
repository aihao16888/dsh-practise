// Compare committed teaching excerpts with a local copy of the referenced upstream tree.
// Read only. A mismatch requires reviewing line references, notes and branches together.
import {readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';

const dir=fileURLToPath(new URL('.',import.meta.url));
const upstream=process.argv[2];
assert.ok(upstream,'Usage: node course/verify.mjs <deepseek-harness-source-directory>');
const read=path=>readFileSync(path,'utf8').replace(/\r\n/g,'\n');
const revision=read(join(dir,'../frontend/learn/site.js')).match(/const sha='([0-9a-f]{40})'/)?.[1];
assert.ok(revision,'Missing reference revision');
const cache=new Map();
let sections=0,glosses=0;
for(const id of readdirSync(dir).filter(name=>/^s\d{2}$/.test(name))){
  const chapter=read(join(dir,id,'README.md'));
  const parts=JSON.parse(read(join(dir,id,'source.json')));
  for(const {path,start,end,code,notes} of parts){
    const key=id+' '+path+'#L'+start+'-L'+end;
    assert.match(path,/^packages\/[a-zA-Z0-9_/-]+\.ts$/);
    assert.ok(chapter.includes('/blob/'+revision+'/'+path+'#L'+start+'-L'+end+')'),key+' missing citation');
    if(!cache.has(path))cache.set(path,read(join(upstream,path)).split('\n'));
    const lines=cache.get(path);
    assert.deepEqual(code,lines.slice(start-1,end),key);
    sections++;
    for(const [line,[token]] of Object.entries(notes)){
      assert.ok(line>=start&&line<=end&&lines[line-1].includes(token),key+' annotation '+line);
      glosses++;
    }
  }
}
console.log('Excerpt comparison against local files · expected '+revision);
console.log(cache.size+' files, '+sections+' excerpts, '+glosses+' annotations matched');

import {checkRoute} from "./mainline/extract.mjs";
checkRoute(upstream);
