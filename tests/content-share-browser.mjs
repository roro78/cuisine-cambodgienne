import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const base = 'http://127.0.0.1:4337';
const server = spawn(process.execPath, [fileURLToPath(new URL('../node_modules/astro/astro.js', import.meta.url)), 'preview', '--host', '127.0.0.1', '--port', '4337'], { stdio: 'ignore' });
let browser;
try {
  let ready = false;
  for (let i=0; i<65; i++) {
    try { if ((await fetch(base, { signal: AbortSignal.timeout(1000) })).ok) { ready=true; break; } } catch {}
    await new Promise(resolve=>setTimeout(resolve,300));
  }
  assert.ok(ready, 'preview started');
  browser = await chromium.launch({ executablePath: process.env.CHROME_BIN || undefined, headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const context = await browser.newContext();
  await context.addInitScript(() => {
    Object.defineProperty(navigator, 'share', { configurable: true, value: async (data) => { window.__shareData = data; } });
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (url) => {
      if (window.__denyCopy) throw new DOMException('Denied', 'NotAllowedError');
      window.__copiedUrl = url;
    }}});
  });
  const routes = [
    '/recettes/crevettes-ciboulette-poivre-vert/',
    '/apprendre/pratique/kroeung-jaune/',
    '/actualites/lancement-chaine-youtube/',
    '/culture/prahok-fermentation-umami/',
    '/culture/le-riz-symbole-de-vie-au-cambodge/'
  ];
  for (const width of [360, 390, 430, 1440]) {
    const page = await context.newPage();
    await page.setViewportSize({ width, height: 900 });
    for (const route of routes) {
      assert.equal((await page.goto(base+route+'#test-share', { waitUntil: 'domcontentloaded' })).status(), 200, route + ' : HTTP status');
      const panel = page.locator('[data-content-share]');
      assert.equal(await panel.count(), 1);
      const copy=panel.locator('[data-copy-share]');
      await copy.waitFor({state:'visible'});
      const layout = await panel.evaluate(el => {
        const rect=el.getBoundingClientRect();
        const actions=Array.from(el.querySelectorAll('a,button')).filter(x=>!x.hidden).map(x=>x.getBoundingClientRect());
        return { minLeft: Math.min(rect.left,...actions.map(x=>x.left)), maxRight: Math.max(rect.right,...actions.map(x=>x.right)),
          minHeight: Math.min(...actions.map(x=>x.height)), viewport: innerWidth };
      });
      assert.ok(layout.minLeft>=-1 && layout.maxRight<=layout.viewport+1, route+' : share panel does not overflow at '+width);
      assert.ok(layout.minHeight>=44, route+' : touch target');
      const canonical = 'https://www.cuisine-du-cambodge.com'+route;
      await panel.locator('[data-native-share]').click();
      assert.equal(await page.evaluate(()=>window.__shareData.url), canonical);
      await copy.click();
      assert.equal(await page.evaluate(()=>window.__copiedUrl),canonical);
      await page.evaluate(()=>{window.__denyCopy=true});
      await copy.click();
      const manual=panel.locator('[data-share-manual]');
      await manual.waitFor({state:'visible'});
      assert.equal(await manual.inputValue(),canonical);
    }
    await page.close();
  }
  console.log('Content share browser QA: PASS (360, 390, 430 and 1440px; canonical / share / copy / fallback)');
} finally {
  if(browser) await browser.close();
  server.kill();
}
