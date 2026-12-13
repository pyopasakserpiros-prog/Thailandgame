// tools/dev_server.js — Zero-dependency local dev server with auto-rebuild for THAILAND 2026
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const HTML_PATH = path.join(ROOT, 'index.html');
const BUILD_SCRIPT = path.join(ROOT, 'tools', 'build.js');
const SRC_DIR = path.join(ROOT, 'src');

const HOST = process.env.HOST || '127.0.0.1';
const PORT = Number(process.env.PORT || 8080);

function getLatestSrcMtimeMs() {
  let latest = fs.statSync(BUILD_SCRIPT).mtimeMs;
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
    const reqPath = (req.url || '/').split('?')[0];
    if (reqPath === '/' || reqPath === '/index.html') {
      ensureFreshBuild();
      const html = fs.readFileSync(HTML_PATH);
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      res.end(html);
      return;
    }
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
  } catch (err) {
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(`Build/Server error: ${err.message}`);
  }
});

server.listen(PORT, HOST, () => {
  console.log(`THAILAND 2026 dev server running at http://${HOST}:${PORT}/ (auto-rebuild on src/ change)`);
});
