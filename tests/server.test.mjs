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
