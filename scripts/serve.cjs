const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../docs');
const port = Number(process.env.PORT || 4173);
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
};
const server = http.createServer((request, response) => {
  const fail = (n) => {
    response.writeHead(n);
    response.end();
  };
  if (!['GET', 'HEAD'].includes(request.method)) return fail(405);
  let url;
  try {
    url = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
  } catch {
    return fail(400);
  }
  if (url === '/') url = '/index.html';
  if (url === '/favicon.ico') url = '/assets/pet-192.png';
  if (!/^\/(?:[a-zA-Z0-9_-]+\/)*[.a-zA-Z0-9_-]+$/.test(url)) return fail(404);
  const name = path.resolve(root, '.' + url);
  const type = types[path.extname(name)];
  if (!name.startsWith(root + path.sep) || !type) return fail(404);
  fs.readFile(name, (err, buffer) => {
    if (err) return fail(404);
    response.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-cache' });
    response.end(request.method === 'HEAD' ? undefined : buffer);
  });
});
server.listen(port, '127.0.0.1', () =>
  console.log('草木之间  http://127.0.0.1:' + server.address().port + '/'),
);
