import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { courseServer } from '../frontend/learn/serve.mjs';

test('The course site serves the reader and every chapter without a jobs backend', async t => {
  const server = courseServer().listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const origin = 'http://127.0.0.1:' + server.address().port;
  async function read(path) {
    const r = await fetch(new URL(path, origin));
    assert.equal(r.status, 200, path);
    return r.text();
  }
  const html = await read('/');
  assert.match(html, /SDK 主线/);
  assert.equal(await read('/learn/'), html);
  for (const [,file] of html.matchAll(/(?:src|href)="([^"]+\.(?:css|js))"/g))
    assert.ok((await read(file)).length);
  for (let n=1; n<=20; n++) {
    const prefix = '/course/s' + String(n).padStart(2,'0') + '/';
    assert.match(await read(prefix+'README.md'), /^# s/);
    for (const name of ['simulation.json','source.json']) JSON.parse(await read(prefix+name));
  }
  for (const path of ['/config','/search','/.env','/jobs/web.py','/course/../README.md','/runtime/sample.json','/serve.mjs'])
    assert.equal((await fetch(origin+path)).status,404,path);
  assert.equal((await fetch(origin+'/search',{method:'POST'})).status,405);
});

import {firstRun} from '../frontend/learn/first-run.mjs';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {join} from 'node:path';

test('First-run chapter is portable, linked and has matching call and feedback evidence',async t=>{
  const server=courseServer().listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(()=>server.close());
  const origin='http://127.0.0.1:'+server.address().port;
  const page=firstRun();
  assert.equal(await (await fetch(origin+'/first-run')).text(),page);
  assert.match(await (await fetch(origin+'/site.js')).text(),/href="\/first-run"/);
  assert.doesNotMatch(page,/\{\{\w|<script src=|<link rel="stylesheet"/);
  for(const [,id] of page.split('<script>')[0].matchAll(/href="#([^"]+)"/g))assert.ok(page.includes('id="'+id+'"'));
  const scripts=[...page.matchAll(/<script>([\s\S]+?)<\/script>/g)].map(m=>m[1]).join('\n');
  const {runs,stepData,find}=runInNewContext(scripts+'\n;({runs,stepData,find})');
  assert.equal(runs.length,8);
  for(const r of runs){
    assert.equal(r.finish,'completed');
    assert.equal(r.actions.length+1,r.requests);
    for(const [i,a] of r.actions.entries()){
      assert.equal(a.call,a.feedback);
      assert.equal(a.requestNumber,i+2);
      assert.ok(a.output);
      assert.equal(stepData(r,i+1).received,a.output);
    }
    if(r.case==='verify')assert.ok(r.answer.endsWith(r.actions.at(-1).output));
  }
  assert.equal(find('verify').actions[1].tool,'bash');
  assert.equal(find('verify','sdk').actions[1].tool,'read');
  assert.equal(find('verify').actions[0].exit,1);
  assert.equal(find('verify').actions[0].error,false);
  assert.equal(find('bad','sdk').actions[0].error,true);
  assert.equal(find('missing').actions.at(-1).output,'CONFIG_MISSING');
  const elements=new Map([...page.matchAll(/ id="([^"]+)"/g)].map(([,id])=>[id,{id}]));
  let click;
  const document={
    getElementById:id=>elements.get(id),querySelectorAll:()=>[],
    addEventListener:(_,fn)=>{click=d=>fn({target:{closest:()=>d}})}
  };
  runInNewContext(scripts,{document,window:{addEventListener(){}}});
  for(const scenario of ['say','inspect','verify','missing']){
    click({dataset:{case:scenario}});
    const r=find(scenario);
    for(let j=1;j<r.requests;j++)click({id:'next',dataset:{}});
    assert.ok(elements.get('frame').innerHTML.includes(r.answer));
    assert.equal(elements.get('next').disabled,true);
    if(r.requests>1){
      click({id:'prev',dataset:{}});
      assert.equal(elements.get('next').disabled,false);
    }
  }
});

test('Every highlighted excerpt links to the exact upstream file and line range',()=>{
  const {commit,snippets}=JSON.parse(readFileSync(new URL('../course/first-run/excerpts.json',import.meta.url)));
  const page=firstRun();
  for(const {path,start,lines} of Object.values(snippets)){
    assert.ok(page.includes(commit+'/'+path+'#L'+start+'-L'+(start+lines.length-1)));
    if(process.env.DSH_SOURCE){
      const upstream=readFileSync(join(process.env.DSH_SOURCE,path),'utf8').split(/\r?\n/);
      assert.deepEqual(upstream.slice(start-1,start-1+lines.length),lines);
    }
  }
});

