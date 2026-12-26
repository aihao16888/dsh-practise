import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const directory='../../course/first-run/';
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
export function firstRun(){
  const {commit,snippets}=JSON.parse(read(directory+'excerpts.json'));
  function listing(id,numbers){
    const {path,start,lines}=snippets[id];
    const end=start+lines.length-1;
    const focus=numbers.split(',').map(Number);
    const link=`https://github.com/deepseek-ai/deepseek-harness/blob/${commit}/${path}#L${start}-L${end}`;
    const indent=Math.min(...lines.filter(l=>l.trim()).map(l=>l.search(/\S/)));
    const parts=lines.map((line,i)=>`<span class="${focus.includes(start+i)?'hit':''}"><i>${start+i}</i>${escape(line.slice(indent))}</span>`);
    return `<div class="listing"><a href="${link}" target="_blank" rel="noopener">${path.split('/').pop()} · L${start}–${end} ↗</a><pre>${parts.join('')}</pre></div>`;
  }
  const tokens={example:escape(read('../../examples/first_agent.py').trim()),css:read('first-run.css'),js:read('first-run.js'),license:escape(read(directory+'../LICENSE-DeepSeek.txt')),
    runs:JSON.stringify(JSON.parse(read(directory+'runs.json'))).replaceAll('<','\\u003c')};
  return read(directory+'lesson.html').replace(/\{\{(\w+)(?::([\d,]+))?\}\}/g,
    (_,key,lines)=>lines?listing(key,lines):tokens[key]);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  if(!process.argv[2])throw Error('Provide the destination HTML file');
  writeFileSync(process.argv[2],firstRun());
}
