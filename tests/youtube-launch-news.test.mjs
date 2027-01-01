import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { test } from 'node:test';

const data = readFileSync('src/data/actualites.ts', 'utf8');
const article = data.match(/"slug": "lancement-chaine-youtube",[\s\S]*?\n  \},/)[0];
test('approved V5 is the first launch news and stays outside the social queue', () => {
  assert.match(article, /"date": "2027-01-01"/);
  assert.match(article, /"distribution": "site-only"/);
  assert.match(article, /youtube\.com\/@cuisineducambodge\?sub_confirmation=1/);
  assert.match(readFileSync('src/data/socialCatalog.ts','utf8'), /actualites\.filter\(article => article\.distribution !== 'site-only'\)/);
  assert.equal((data.match(/"slug": "lancement-chaine-youtube"/g) ?? []).length, 1);
});
test('local lightweight media and intentional playback', () => {
  for (const media of ['public/videos/les-minutes-gourmandes-teaser-v5.mp4', 'public/images/actualites/teaser-minutes-gourmandes-480.webp','public/images/actualites/teaser-minutes-gourmandes-960.webp']) assert.ok(existsSync(media),media);
  const video = readFileSync('public/videos/les-minutes-gourmandes-teaser-v5.mp4');
  assert.equal(video.subarray(4,8).toString(),'ftyp');
  assert.ok(video.length < 3_000_000);
  const page = readFileSync('src/pages/actualites/[slug].astro','utf8');
  assert.match(page, /<video controls playsinline preload="none"/);
  assert.match(page, /<source src=\{article\.teaser\.src\} type="video\/mp4"/);
  assert.match(page, /href=\{article\.teaser\.subscriptionUrl\}/);
});
