import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

/**
 * Removal smoke (2026-12-20): the Expériences / Grand Dîner Khmer section
 * was withdrawn (concept never launched). This browser check replaces the
 * former dinner-journey QA: the three withdrawn routes must answer 404 in
 * the built site, and the homepage must keep loading cleanly (desktop and
 * mobile, no JavaScript errors, no horizontal overflow).
 */
const port = 4325;
const base = 'http://127.0.0.1:' + port;
const astroCli = fileURLToPath(new URL('../node_modules/astro/astro.js', import.meta.url));
const server = spawn(process.execPath, [astroCli, 'preview', '--host', '127.0.0.1', '--port', String(port)], {
  stdio: ['ignore', 'pipe', 'pipe'],
  detached: process.platform !== 'win32',
  env: process.env
});
let logs = '';
for (const stream of [server.stdout, server.stderr]) stream.on('data', (data) => { logs += data.toString(); });
let browser;

async function waitForServer() {
  for (let attempt = 0; attempt < 65; attempt++) {
    if (server.exitCode !== null) throw new Error('Astro preview terminated early: ' + logs);
    try {
      const response = await fetch(base + '/', { signal: AbortSignal.timeout(1800) });
      if (response.ok) return;
    } catch { /* Boot is not complete yet. */ }
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  throw new Error('Astro preview did not start: ' + logs);
}

function observeErrors(page, label, errors) {
  page.on('pageerror', (error) => errors.push(label + ': ' + error.message));
}

const withdrawnRoutes = [
  '/experiences/',
  '/experiences/grand-diner-khmer/',
  '/experiences/grand-diner-khmer/carnet-de-reception/'
];

async function run() {
  await waitForServer();
  browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN || undefined,
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage']
  });
  const errors = [];
  console.log('Removal smoke: preview running; checking withdrawn routes on desktop');
  const desktop = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  observeErrors(desktop, 'desktop', errors);
  desktop.setDefaultTimeout(12000);
  desktop.setDefaultNavigationTimeout(20000);

  for (const route of withdrawnRoutes) {
    const response = await desktop.goto(base + route, { waitUntil: 'domcontentloaded' });
    assert.equal(response.status(), 404, 'Withdrawn route must answer 404: ' + route);
  }

  console.log('Removal smoke: withdrawn routes 404; loading homepage');
  const home = await desktop.goto(base + '/', { waitUntil: 'domcontentloaded' });
  assert.equal(home.status(), 200, 'Homepage must load');

  console.log('Removal smoke: desktop passed; loading mobile');
  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  observeErrors(mobile, 'mobile', errors);
  mobile.setDefaultTimeout(12000);
  mobile.setDefaultNavigationTimeout(20000);
  const mobileHome = await mobile.goto(base + '/', { waitUntil: 'domcontentloaded' });
  await mobile.waitForTimeout(1500);
  assert.equal(mobileHome.status(), 200, 'Homepage must load on mobile');
  const mobileWithdrawn = await mobile.goto(base + withdrawnRoutes[1], { waitUntil: 'domcontentloaded' });
  assert.equal(mobileWithdrawn.status(), 404, 'Withdrawn route must answer 404 on mobile');
  await mobile.goto(base + '/', { waitUntil: 'domcontentloaded' });
  const horizontalOverflow = await mobile.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.ok(horizontalOverflow <= 3, 'Mobile homepage must not overflow viewport: ' + horizontalOverflow + 'px');

  assert.deepEqual(errors, [], 'No browser JavaScript errors should occur');
  console.log('Experiences removal browser QA: PASS — withdrawn routes 404, homepage clean on desktop and mobile');
}

try {
  await run();
} catch (error) {
  console.error('Experiences removal browser QA: FAIL — ' + (error?.stack || error));
  process.exitCode = 1;
} finally {
  if (browser) await browser.close();
  if (server.pid && process.platform !== 'win32') {
    try { process.kill(-server.pid, 'SIGTERM'); }
    catch { server.kill('SIGTERM'); }
  } else {
    server.kill('SIGTERM');
  }
}
