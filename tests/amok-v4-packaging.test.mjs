import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, mkdirSync, copyFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, join, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';

test('dated release is repeatable and refuses a future recipe without overwriting it', () => {
  const root = resolve('.');
  // The byte-exact release fixture is built from its pinned source revision in CI.
  const fixtureDist = resolve(process.env.AMOK_V4_FIXTURE_DIST || join(root, 'dist'));
  const manifest = JSON.parse(readFileSync('releases/amok-trey-v4/manifest.json', 'utf8'));
  const directory = mkdtempSync(join(tmpdir(), 'cdc-amok-packaging-'));
  const run = () => spawnSync(process.execPath, [join(root, 'scripts/package-amok-v4-release.mjs'), directory], { encoding:'utf8' });
  try {
    for (const file of manifest.files) {
      const target = join(directory, file.path);
      mkdirSync(dirname(target), { recursive:true });
      // The dated Amok package keeps its approved sitemap as the live catalogue grows.
      const source = file.path === 'sitemap.xml'
        ? join(root, 'releases/amok-trey-v4/sitemap.xml')
        : join(fixtureDist, file.path);
      copyFileSync(source, target);
    }
    const first = run();
    assert.equal(first.status, 0, 'An unchanged release must package again: ' + first.stderr);
    assert.match(first.stdout, /AMOK_V4_REPRODUCTION_PASS 5\/5/);
    const second = run();
    assert.equal(second.status, 0, 'A second packaging must produce the same bytes: ' + second.stderr);
    assert.equal(second.stdout, first.stdout, 'Both runs must report identical verified digests');
    const recipe = join(directory, 'recettes/amok-trey/index.html');
    const newerRecipe = Buffer.concat([readFileSync(recipe), Buffer.from('\n<!-- Future reviewed recipe -->')]);
    writeFileSync(recipe, newerRecipe);
    const refused = run();
    assert.equal(refused.status, 1);
    assert.match(refused.stderr, /Source recipe changed/);
    assert.deepEqual(readFileSync(recipe), newerRecipe, 'A newer recipe must survive the refused packaging');
  } finally {
    rmSync(directory, { recursive:true, force:true });
  }
});
