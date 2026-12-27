import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const data = JSON.parse(await readFile(path.join(root, 'src/data.json'), 'utf8'));

test('all 54 profiles provide their own casual portraits and four also provide kimono', async () => {
  let total = 0;
  for (const character of data.characters) {
    const html = await readFile(path.join(root, 'public/idols', character.id, 'index.html'), 'utf8');
    assert.equal(character.costumes[0].id, 'casual');
    assert.equal((html.match(/data-costume="/g) || []).length, 1 + character.costumes.length);
    assert.match(html, /data-costume="stage"[^>]*aria-pressed="true"/);
    assert.match(html, /role="group" aria-label="[^\"]+の衣装切り替え"/);
    for (const costume of character.costumes) {
      const expected = `assets/costumes/${character.id}${costume.id === 'kimono' ? '-kimono' : ''}.webp`;
      assert.equal(costume.image, expected);
      assert(html.includes(`src="../../${expected}"`));
      assert(html.includes(`aria-controls="portrait-${costume.id}" aria-pressed="false"`));
      const file = path.join(root, 'public', costume.image);
      assert((await stat(file)).size < 200_000, file);
      assert.deepEqual(await readFile(file), await readFile(path.join(root, 'src', costume.image)));
      total++;
    }
    assert.equal(character.costumes.length, ['shio', 'miyabi', 'kono', 'chie'].includes(character.id) ? 2 : 1);
  }
  assert.equal(total, 58);
});
