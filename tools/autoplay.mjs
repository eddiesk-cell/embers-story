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
  const battles = args.length > 0 ? args : ['1', '2', '3', '4', '5'];
  const dir = process.cwd();
  const port = await freePort();
  const server = await serve(dir, port);

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  const errors = [];

  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('pageerror', err => errors.push(err.message));

  try {
    const shotDir = path.join(dir, 'shots');
    if (!fs.existsSync(shotDir)) fs.mkdirSync(shotDir);

    let hasError = false;

    for (const n of battles) {
      errors.length = 0;

      await page.goto(`http://localhost:${port}/?scene=battle&battle=${n}&autoplay=1&seed=${n}`, { waitUntil: 'networkidle' });

      let lastScreenshot = Date.now();
      const startTime = Date.now();
      let finished = false;

      while (Date.now() - startTime < 180000) {
        const battle = await page.evaluate(() => window.__ember?.battle);
        if (!battle) {
          await new Promise(r => setTimeout(r, 500));
          continue;
        }

        if (Date.now() - lastScreenshot > 15000) {
          await page.screenshot({ path: path.join(shotDir, `autoplay-b${n}.png`) });
          lastScreenshot = Date.now();
        }

        if (battle.result === 'victory' || battle.result === 'defeat') {
          const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
          console.log(`B${n}: ${battle.result} in ${battle.turn} turns, ${elapsed} s`);
          await page.screenshot({ path: path.join(shotDir, `autoplay-b${n}.png`) });
          finished = true;
          break;
        }

        await new Promise(r => setTimeout(r, 500));
      }

      if (!finished) {
        console.error(`B${n}: timeout after 180 s`);
        hasError = true;
      }

      if (errors.length > 0) {
        errors.forEach(e => console.error(`B${n}: ${e}`));
        hasError = true;
      }
    }

    process.exitCode = hasError ? 1 : 0;
  } finally {
    await browser.close();
    server.close();
  }
}

main();