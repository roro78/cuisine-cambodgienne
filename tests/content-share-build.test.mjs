import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

function pages(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? pages(path) : entry.name === 'index.html' ? [path] : [];
  });
}
const unescape = (str) => str.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const families = ['recettes', 'apprendre', 'culture', 'actualites'];

test('public detail pages have exactly one share panel with canonical link', () => {
  for (const family of families) {
    const details = pages(join('dist', family)).filter((file) => file !== join('dist', family, 'index.html'));
    assert.ok(details.length > 0, family + ' detail pages');
    let published = 0;
    for (const file of details) {
      const html = readFileSync(file, 'utf8');
      if (/name="robots" content="noindex/.test(html)) {
        assert.doesNotMatch(html, /data-content-share(?:\s|=)/, file + ' noindex must not be shared');
        continue;
      }
      published += 1;
      const panels = [...html.matchAll(/data-content-share(?:=""|="")?(?=\s|>)/g)];
      assert.equal(panels.length, 1, file);
      const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
      assert.ok(canonical, file + ' canonical');
      assert.equal(unescape(html.match(/data-share-url="([^"]+)"/)?.[1] ?? ''), canonical, file);
      const fb = html.match(/href="(https:\/\/www\.facebook\.com\/sharer\/sharer\.php\?[^"]+)"/)?.[1];
      const wa = html.match(/href="(https:\/\/wa\.me\/\?[^"]+)"/)?.[1];
      assert.ok(fb && wa, file);
      assert.equal(new URL(unescape(fb)).searchParams.get('u'), canonical, file);
      assert.ok(new URL(unescape(wa)).searchParams.get('text')?.endsWith(canonical), file);
      assert.match(html, /data-copy-share/, file);
      assert.match(html, /role="status" aria-live="polite"/, file);
    }
    assert.ok(published > 0, family + ' published details');
  }
});
