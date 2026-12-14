import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, statSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
const root = new URL('../assets/', import.meta.url).pathname;
test('all 36 cafe and restaurant merge products have non-empty raster artwork', () => {
  for (const chain of ['wood','farm','decor','nature','kitchen','craft']) for (let level=1; level<=6; level++) {
    const path=join(root,'items',`${chain}_${level}.webp`);
    assert.ok(existsSync(path), path);
    assert.ok(statSync(path).size > 2500, path);
  }
});
test('six named customers have neutral, happy and surprised portraits', () => {
  for (const name of ['narges','arman','rahim','raha','mahtab','bahram']) for (const mood of ['neutral','happy','surprised']) {
    const path=join(root,'npcs',`${name}-${mood}.webp`);
    assert.ok(existsSync(path), path);
    assert.ok(statSync(path).size > 1000, path);
  }
});
test('Ghazamaza logo, cafe stages, six shop icons, music and SFX are packaged', () => {
  for (const size of [192,512]) assert.ok(statSync(join(root,`icon-${size}.png`)).size > 10000);
  for (const name of ['bazaar','garden','mountain','desert','coast','palace']) assert.ok(existsSync(join(root,'regions',`${name}.svg`)));
  assert.ok(statSync(join(root,'regions','welcome-cafe.svg')).size > 1000);
  assert.ok(statSync(join(root,'regions','ghazamaza-interior.svg')).size > 1000);
  for (const name of ['gem','coin','chest','key','pass','cosmetic']) assert.ok(existsSync(join(root,'shop',`${name}.svg`)));
  for (const name of ['starter','crystal','coins','key','season','lantern']) {
    const path = join(root,'shop','2026',`${name}.webp`);
    assert.ok(existsSync(path), path);
    assert.ok(statSync(path).size > 10000, path);
  }
  for (let i=0;i<6;i++) for (let j=0;j<4;j++) assert.ok(statSync(join(root,'audio','music',`region-${i}-${j}.ogg`)).size > 4000);
  for (const name of ['tap','merge','reward','chest','order','levelup','coin','fail','notification']) assert.ok(statSync(join(root,'audio','sfx',`${name}.ogg`)).size > 1000);
  for (let i=1;i<=6;i++) assert.ok(statSync(join(root,'audio','sfx',`merge-${i}.ogg`)).size > 1000);
});
test('offline font files and service worker are bundled for the new brand', () => {
  for (const weight of ['Regular','Medium','SemiBold','Bold']) assert.ok(statSync(join(root,'fonts',`Vazirmatn-${weight}.woff2`)).size > 10000);
  assert.ok(existsSync(join(root,'fonts','OFL-Vazirmatn.txt')));
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.match(sw, /ghazamaza-full-v330/);
  assert.match(sw, /items\/\$\{c\}_\$\{i\+1\}\.webp/);
  assert.match(sw, /Vazirmatn-Regular\.woff2/);
  assert.match(sw, /assets\/shop\/2026\/\$\{x\}\.webp/);
});
test('ten profile portraits remain available offline', () => {
  for (const name of ['boy-child','girl-child','boy-teen','girl-teen','young-man','young-woman','middle-man','middle-woman','elder-man','elder-woman']) {
    const path=join(root,'avatars',`${name}.webp`);
    assert.ok(existsSync(path),path);
    assert.ok(statSync(path).size>5000,path);
  }
});

test('all merge products are documented in the Persian asset map and coffee chain uses dedicated photorealistic art', () => {
  const mapping = readFileSync(join(root, 'items', 'ASSET_MAPPING_FA.md'), 'utf8');
  for (const chain of ['wood','farm','decor','nature','kitchen','craft']) for (let level=1; level<=6; level++) {
    assert.match(mapping, new RegExp(`\\| ${chain}_${level} \\|`));
  }
  for (let level=1; level<=6; level++) {
    const path = join(root, 'items', `wood_${level}.webp`);
    assert.ok(statSync(path).size > 10_000, path);
  }
  assert.match(mapping, /هنوز باید با عکس محصول واقعی جایگزین شود/);
});

test('new real-food item replacements are loaded directly as WebP files in Android WebView', () => {
  const app = readFileSync(join(root, '..', 'app.mjs'), 'utf8');
  for (const key of ['wood_2','wood_5','wood_6','farm_3','farm_5','nature_3','nature_6','decor_1','decor_3','decor_4','decor_5','kitchen_5','kitchen_6']) {
    assert.match(app, new RegExp(`${key}:'assets/items/${key}\\.webp'`));
  }
});


test('customizable cafe room includes an optimized scene image and 74 catalog entries', async () => {
  const { CAFE_CATALOG } = await import('../cafe.mjs');
  const scene = readFileSync(join(root, 'cafe/interior.webp'));
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.equal(CAFE_CATALOG.length, 74);
  assert.ok(scene.length > 50_000);
  assert.match(html, /assets\/cafe\/interior\.webp/);
});
