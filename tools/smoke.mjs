import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const MIME = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.json': 'application/json',
};

function serve(dir, port) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const file = path.join(dir, req.url.split('?')[0] === '/' ? 'index.html' : req.url.split('?')[0]);
      fs.readFile(file, (err, data) => {
        if (err) { res.writeHead(404); res.end('Not found'); return; }
        res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
        res.end(data);
      });
    });
    server.listen(port, () => resolve(server));
  });
}

async function freePort() {
  return new Promise((resolve) => {
    const s = http.createServer();
    s.listen(0, () => { const p = s.address().port; s.close(() => resolve(p)); });
  });
}

async function main() {
  const args = process.argv.slice(2);
  const dir = process.cwd();

  if (args[0] === '--serve') {
    const server = await serve(dir, 5173);
    console.log('http://localhost:5173');
    process.stdin.resume();
    return;
  }

  const scene = args[0] || 'sandbox';
  const extra = args[1] || '';
  const port = await freePort();
  const server = await serve(dir, port);

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  const errors = [];

  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('pageerror', err => errors.push(err.message));

  try {
    await page.goto(`http://localhost:${port}/?scene=${scene}${extra ? '&' + extra : ''}`, { waitUntil: 'networkidle' });

    const timeout = Date.now() + 30000;
    while (Date.now() < timeout) {
      const ready = await page.evaluate(() => window.__ember?.ready);
      if (ready) break;
      await new Promise(r => setTimeout(r, 100));
    }

    await new Promise(r => setTimeout(r, 1000));

    const shotDir = path.join(dir, 'shots');
    if (!fs.existsSync(shotDir)) fs.mkdirSync(shotDir);
    await page.screenshot({ path: path.join(shotDir, `${scene}.png`) });

    const ready = await page.evaluate(() => window.__ember?.ready);

    if (ready && errors.length === 0) {
      process.exitCode = 0;
    } else {
      if (!ready) console.error('Scene did not become ready');
      errors.forEach(e => console.error(e));
      process.exitCode = 1;
    }
  } finally {
    await browser.close();
    server.close();
  }
}

main();