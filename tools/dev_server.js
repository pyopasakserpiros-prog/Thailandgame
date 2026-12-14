// tools/dev_server.js — Zero-dependency local dev server with auto-rebuild for THAILAND 2026
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const HTML_PATH = path.join(ROOT, 'index.html');
const BUILD_SCRIPT = path.join(ROOT, 'tools', 'build.js');
const PKG_JSON = path.join(ROOT, 'package.json');
const SRC_DIR = path.join(ROOT, 'src');

const HOST = process.env.HOST || '127.0.0.1';
const PORT = Number(process.env.PORT || 8080);

function getLatestSrcMtimeMs() {
  let latest = Math.max(
    fs.statSync(BUILD_SCRIPT).mtimeMs,
    fs.existsSync(PKG_JSON) ? fs.statSync(PKG_JSON).mtimeMs : 0
  );
  const stack = [SRC_DIR];
  while (stack.length > 0) {
    const dir = stack.pop();
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) stack.push(full);
      else if (entry.name.endsWith('.js')) {
        const mt = fs.statSync(full).mtimeMs;
        if (mt > latest) latest = mt;
      }
    }
  }
  return latest;
}

function ensureFreshBuild() {
  const htmlMtime = fs.existsSync(HTML_PATH) ? fs.statSync(HTML_PATH).mtimeMs : 0;
  if (getLatestSrcMtimeMs() > htmlMtime) {
    execFileSync(process.execPath, [BUILD_SCRIPT], { cwd: ROOT, stdio: 'inherit' });
  }
}

ensureFreshBuild();

const server = http.createServer((req, res) => {
  try {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { 'Allow': 'GET, HEAD', 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Method Not Allowed');
      return;
    }
    const reqPath = (req.url || '/').split('?')[0];
    if (reqPath === '/' || reqPath === '/index.html') {
      ensureFreshBuild();
      const html = fs.readFileSync(HTML_PATH);
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Length': Buffer.byteLength(html),
        'Cache-Control': 'no-store'
      });
      if (req.method === 'HEAD') res.end();
      else res.end(html);
      return;
    }
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
  } catch (err) {
    console.error('dev_server error:', err);
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Internal Server Error');
  }
});

server.listen(PORT, HOST, () => {
  console.log(`THAILAND 2026 dev server running at http://${HOST}:${PORT}/ (auto-rebuild on src/ change)`);
});
