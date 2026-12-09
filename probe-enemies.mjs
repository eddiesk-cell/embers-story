import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';

const MIME = { '.html': 'text/html', '.js': 'text/javascript' };
const server = createServer((req, res) => {
  const file = join(process.cwd(), req.url.split('?')[0] === '/' ? 'index.html' : req.url.split('?')[0]);
  try {
    res.writeHead(200, { 'Content-Type': MIME[file.split('.').pop()] || 'text/plain' });
    res.end(readFileSync(file));
  } catch { res.writeHead(404); res.end('nf'); }
});
await new Promise(r => server.listen(0, r));
const port = server.address().port;

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
page.on('console', m => console.log('[page]', m.text()));
page.on('pageerror', e => console.log('[err]', e.message));
await page.goto(`http://localhost:${port}/?scene=sandbox-probe-enemies`);
await page.waitForTimeout(2000);
const out = await page.evaluate(() => window.__probe?.result || 'NOT DONE');
console.log(out);
await browser.close();
server.close();