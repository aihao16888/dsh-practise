// Read the course directly from the checkout, without starting the SDK or exposing the repo.
import { firstRun } from './first-run.mjs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const host = '127.0.0.1';
const types = {html: 'text/html', css: 'text/css', js: 'text/javascript',
  md: 'text/plain', json: 'application/json'};

function asset(path) {
  if (path === '/') return 'index.html';
  if (/^\/(?:index\.html|site\.css|[a-z-]+\.js)$/.test(path)) return path.slice(1);
  if (/^\/course\/(?:s\d\d\/(?:README\.md|source\.json|simulation\.json)|s01\/loop\.js|mainline\/(?:trace|sources|build)\.js)$/.test(path))
    return '../..' + path;
}

export function courseServer() {
  return createServer(async (request, response) => {
    const end = (status, headers = {}) => response.writeHead(status, headers).end();
    if (request.headers.host !== host + ':' + request.socket.localPort) return end(403);
    if (!['GET', 'HEAD'].includes(request.method)) return end(405, {Allow: 'GET, HEAD'});
    const path = request.url.split('?')[0];
    if (path === '/learn' || path === '/learn/') return end(302, {Location: '/'});
    const sample = path === '/first-run' || path === '/first-run/';
    const file = sample ? 'first-run.html' : asset(path);
    if (!file) return end(404);
    try {
      const data = sample ? Buffer.from(firstRun()) : await readFile(new URL(file, import.meta.url));
      response.writeHead(200, {
        'Content-Type': types[file.split('.').pop()] + '; charset=utf-8',
        'Content-Length': data.length,
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'no-store'
      });
      response.end(request.method === 'HEAD' ? undefined : data);
    } catch (error) {
      end(error.code === 'ENOENT' ? 404 : 500);
    }
  });
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const index = process.argv.indexOf('--port');
  const port = Number(index < 0 ? (process.env.PORT ?? 5173) : process.argv[index+1]);
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw Error('PORT 应为 0 到 65535 的整数');
  const server = courseServer();
  server.on('error', error => {
    console.error(error.code === 'EADDRINUSE' ? '端口被占用。可运行 PORT=0 npm run dev 自动选择空闲端口。' : error.message);
    process.exitCode = 1;
  });
  server.listen(port, host, () => {
    console.log('Learn DeepSeek Harness  http://' + host + ':' + server.address().port + '/  按 Ctrl+C 停止');
  });
}
