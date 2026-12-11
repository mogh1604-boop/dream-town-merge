import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, statSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
const root = new URL('../assets/', import.meta.url).pathname;
test('all 24 merge item illustrations exist and are non-empty SVG assets', () => {
  for (const chain of ['wood','farm','decor','nature']) for (let level=1; level<=6; level++) {
    const path=join(root,'items',`${chain}_${level}.svg`);
    assert.ok(existsSync(path), path);
    assert.ok(statSync(path).size > 500, path);
  }
});
test('six named NPCs have neutral, happy and surprised portraits', () => {
  for (const name of ['narges','arman','rahim','raha','mahtab','bahram']) for (const mood of ['neutral','happy','surprised']) {
    const path=join(root,'npcs',`${name}-${mood}.webp`);
    assert.ok(existsSync(path), path);
    assert.ok(statSync(path).size > 1000, path);
  }
});
test('all six regional backgrounds, six shop icons, six music loops and eight SFX are packaged', () => {
  for (const name of ['bazaar','garden','mountain','desert','coast','palace']) assert.ok(existsSync(join(root,'regions',`${name}.svg`)));
  for (const name of ['gem','coin','chest','key','pass','cosmetic']) assert.ok(existsSync(join(root,'shop',`${name}.svg`)));
  assert.ok(statSync(join(root,'items','merge-atlas-1x.webp')).size > 10000);
  assert.ok(statSync(join(root,'items','merge-atlas-2x.webp')).size > 20000);
  for (let i=0;i<6;i++) for (let j=0;j<4;j++) assert.ok(statSync(join(root,'audio','music',`region-${i}-${j}.ogg`)).size > 4000);
  for (const name of ['tap','merge','reward','chest','order','levelup','coin','fail','notification']) assert.ok(statSync(join(root,'audio','sfx',`${name}.ogg`)).size > 1000);
  for (let i=1;i<=6;i++) assert.ok(statSync(join(root,'audio','sfx',`merge-${i}.ogg`)).size > 1000);
});

test('0.8.0 welcome illustration and new instrumental theme are packaged', () => {
  assert.ok(statSync(join(root,'regions','welcome-town.svg')).size > 1500);
  assert.ok(statSync(join(root,'audio','music','dream-town-theme.ogg')).size > 10000);
});


test('bundled Vazirmatn fonts are licensed, loaded and precached', () => {
  for (const weight of ['Regular', 'Medium', 'SemiBold', 'Bold']) {
    const file = join(root, 'fonts', `Vazirmatn-${weight}.woff2`);
    assert.ok(existsSync(file), file);
    assert.ok(statSync(file).size > 10000, file);
  }

  assert.ok(existsSync(join(root, 'fonts', 'OFL-Vazirmatn.txt')));
  assert.ok(existsSync(join(root, 'icon-512.png')));
  assert.ok(existsSync(join(root, 'regions', 'villashahr-build.webp')));

  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  assert.ok(css.includes('DreamTownVazirmatn'));

  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  for (const weight of ['Regular', 'Medium', 'SemiBold', 'Bold']) {
    assert.ok(sw.includes(`Vazirmatn-${weight}.woff2`));
  }
  assert.ok(sw.includes('villashahr-full-v16'));
});

test('ten player profile portraits are bundled for offline selection', () => {
  for (const name of ['boy-child','girl-child','boy-teen','girl-teen','young-man','young-woman','middle-man','middle-woman','elder-man','elder-woman']) {
    const path = join(root, 'avatars', `${name}.webp`);
    assert.ok(existsSync(path), path);
    assert.ok(statSync(path).size > 5000, path);
  }
});

test('kitchen and handicraft chains have dedicated matching vector item artwork', () => {
  for (const chain of ['kitchen','craft']) {
    for (let level = 1; level <= 6; level += 1) {
      const path = join(root, 'items', `${chain}_${level}.svg`);
      assert.ok(existsSync(path), path);
      assert.ok(readFileSync(path, 'utf8').includes('<svg'), path);
    }
  }
  const sw = readFileSync(join(root, '..', 'sw.js'), 'utf8');
  assert.match(sw, /'kitchen','craft'/);
});
