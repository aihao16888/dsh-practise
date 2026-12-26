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


test('Serve the same self-contained page as the exported first chapter',async t=>{
  const server=courseServer().listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(()=>server.close());
  const page=firstRun();
  const live=await fetch('http://127.0.0.1:'+server.address().port+'/first-run');
  assert.equal(live.status,200);
  assert.equal(await live.text(),page);
  assert.doesNotMatch(page,/<script src|<link rel="stylesheet"|{{\w+/);
  for(const [,id] of page.matchAll(/href="#([^"]+)"/g))assert.ok(page.includes('id="'+id+'"'),id);
  const site=readFileSync(new URL('../frontend/learn/site.js',import.meta.url),'utf8');
  const routes=site.slice(0,site.indexOf('function home()'))+'\n;[topicURL(1),topicURL(2),sampleLink()]';
  const [first,second,link]=runInNewContext(routes,{location:{protocol:'http:'}});
  assert.equal(first,'/first-run');
  assert.equal(second,'#read/s02');
  assert.match(link,/href="\/first-run"/);
  assert.equal(runInNewContext(routes,{location:{protocol:'file:'}})[0],'#read/s01');
});

test('Replay every SDK fixture, event pair, return path, and application verdict',()=>{
  const page=firstRun();
  const elements=new Map();
  const el=id=>elements.get(id);
  function register(html){
    for(const [,id] of html.matchAll(/ id="([^"]+)"/g)){
      const classes=new Set();
      elements.set(id,{id,classes,classList:{toggle:(k,on)=>on?classes.add(k):classes.delete(k)},
        setAttribute(k,v){this[k]=String(v)},
        set innerHTML(value){this.content=value;register(value)},get innerHTML(){return this.content},
        insertAdjacentHTML(_,value){register(value)}});
    }
  }
  register(page.split('<script>')[0]);
  const script=page.match(/<script>([\s\S]+?)<\/script>/)[1];
  const {flags,lab,assess}=runInNewContext(script+'\n;({flags,lab,assess})',{
    document:{getElementById:el},location:{protocol:'http:',pathname:'/first-run'}
  });
  const click=id=>el(id).onclick();
  assert.equal(el('next').href,'/#read/s02');
  assert.equal(el('tools').textContent,'零个');
  click('guide');assert.equal(el('tools').textContent,'read');
  click('guide');assert.equal(el('tools').textContent,'bash、read');
  click('guide');assert.equal(el('tools').textContent,'bash');
  click('guide');assert.match(el('decision').textContent,/CONFIG_MISSING/);
  click('reset');assert.equal(el('tools').textContent,'零个');
  const seen=new Set();
  for(const r of lab.runs.filter(r=>!r.partial)){
    for(const key of Object.keys(flags))if(flags[key]!== (key==='missing'?!r.present:r[key]))click(key);
    seen.add(JSON.stringify(flags));
    assert.equal(el('patch').textContent,r.patch.trim());
    assert.equal(el('tools').textContent,r.tools.join('、')||'零个');
    assert.equal(el('fileCat').classes.has('off'),r.read||!r.bash);
    assert.equal(el('execute').classes.has('off'),!r.bash);
    assert.equal(el('loop').classes.has('off'),!r.bash&&!r.read);
    assert.equal(assess(r),!r.bash?'未执行':r.present?'通过':'失败');
    assert.equal(r.requests,r.steps.length+1);
    assert.equal(r.frames.length,r.requests);
    for(const [i,f] of r.frames.entries()){
      assert.deepEqual(f.tools,r.tools);
      assert.equal(f.messages.length,2*i);
      for(const [j,step] of r.steps.slice(0,i).entries()){
        const use=f.messages[j*2],reply=f.messages[j*2+1];
        assert.equal(use.id,step.call);
        assert.equal(reply.tool_use_id,use.id);
        assert.equal(use.name,step.name);
        assert.deepEqual(use.input,step.args);
        assert.ok(reply.content.some(b=>b.text.includes(step.output)));
      }
    }
    if(r.bash)assert.equal(r.without_file,'无法核实。');
    assert.equal(r.finish,'completed');
    click('f0');
    for(const step of r.steps){
      assert.equal(step.call,step.returned);
      assert.ok(el('detail').innerHTML.includes(step.args.command||step.args.file_path));
      click('advance');
      assert.ok(el('detail').innerHTML.includes(step.output));
    }
    assert.ok(el('detail').innerHTML.includes(r.answer));
    if(r.bash){
      const step=r.steps[1];
      assert.equal(step.args.command,r.renamed?'npm run verify':'npm run check');
      assert.equal(step.exit,r.present?0:1);
      assert.equal(step.error,false);
      for(const diff of [{returned:'wrong'},{output:'fake'},{error:true},{exit:1}]){
        assert.equal(assess({...r,steps:[r.steps[0],{...step,...diff}]}),'失败');
      }
    }
  }
  assert.equal(seen.size,16);
  assert.match(el('pitfall').innerHTML,/5 个工具[\s\S]+apply_patch/);
  assert.match(el('pitfall').innerHTML,/1 个工具<\/small><strong>read<\/strong>/);
  const original=JSON.stringify(flags);
  click('failure');assert.match(el('failedPair').innerHTML,/CONFIG_MISSING/);
  click('compareNames');assert.equal(el('picked').textContent,'npm run verify');
  assert.equal(JSON.stringify(flags),original);
  click('full');click('f2');assert.match(el('stages').innerHTML,/结束本轮/);
  for(const k of ['choiceRead','choiceShell','choiceService']){click(k);assert.equal(el(k)['aria-pressed'],'true')}
});
