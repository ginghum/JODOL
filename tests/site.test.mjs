import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const data = JSON.parse(await readFile(path.join(root, 'src/data.json'), 'utf8'));
const out = path.join(root, 'public');
async function files(dir) {
  const list = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) list.push(...await files(p)); else list.push(p);
  }
  return list;
}
const htmlFiles = (await files(out)).filter(p => p.endsWith('.html'));

test('54 unique characters are assigned exactly once across 12 teams', () => {
  assert.equal(data.characters.length, 54);
  assert.equal(new Set(data.characters.map(c => c.id)).size, 54);
  assert.equal(data.teams.length, 12);
  const roster = data.teams.flatMap(t => t.members);
  assert.equal(roster.length, 54);
  assert.equal(new Set(roster).size, 54);
  for (const c of data.characters) assert(data.teams.some(t => t.id === c.team && t.members.includes(c.id)));
});

test('public profiles retain specified heights/cups and latest editorial traits', () => {
  for (const c of data.characters) {
    assert(Number.isFinite(c.height));
    assert(/^(AA|A|B|C|D|E|F|G|H|J)$/.test(c.cup));
    assert(c.bio.length >= 35, c.id);
    assert(c.quote.length > 0, c.id);
    assert.equal(c.tags.length, 2);
    assert(!('age' in c));
  }
  const byId = Object.fromEntries(data.characters.map(c => [c.id, c]));
  assert.equal(byId.yuu.cup, 'A'); assert.equal(byId.chris.cup, 'A'); assert.equal(byId.iehime.cup, 'AA');
  assert.match(byId.juliet.bio, /脱線/); assert.match(byId.minerva.bio, /ティータイム/);
  assert.match(byId.miyabi.bio, /薙刀/); assert.match(byId.chie.bio, /手芸/);
  assert.match(byId.shio.quote, /千詠姉/); assert.match(byId.misa.quote, /かしら/);
  assert.doesNotMatch(byId.hikari.bio, /怖がり|ビビリ/);
});

test('every portrait is a JODOL image pinned to the adopted game source', () => {
  assert.match(data.assetSource.commit, /^[a-f0-9]{40}$/);
  for (const c of data.characters) {
    assert.match(c.image, new RegExp('^https://raw\\.githubusercontent\\.com/ginghum/IDOL/' + data.assetSource.commit + '/assets/art/idol-'));
    assert(!c.image.includes('/dandol/'));
    assert(!c.image.includes('event-'));
  }
  assert(data.characters.find(c => c.id === 'misa').image.endsWith('/idol-misa-v2.webp'));
});

test('all 70 HTML files have one h1, descriptions, keyboard skip links and unique IDs', async () => {
  assert.equal(htmlFiles.length, 70);
  for (const f of htmlFiles) {
    const s = await readFile(f, 'utf8');
    assert.equal((s.match(/<h1(?:\s|>)/g) || []).length, 1, f);
    assert.match(s, /<html lang="ja">/, f);
    assert.match(s, /name="description"/, f);
    assert.match(s, /class="skip-link" href="#main"/, f);
    const ids = [...s.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
    assert.equal(new Set(ids).size, ids.length, f);
    for (const img of s.matchAll(/<img\s[^>]*>/g)) assert.match(img[0], /alt="[^"]+"/, f);
    for (const a of s.matchAll(/<a\s[^>]*target="_blank"[^>]*>/g)) assert.match(a[0], /rel="noopener noreferrer"/, f);
  }
});

test('all generated internal links, scripts, stylesheets and hash targets resolve', async () => {
  for (const file of htmlFiles) {
    const s = await readFile(file, 'utf8');
    for (const m of s.matchAll(/(?:href|src)="([^"]+)"/g)) {
      let u = m[1].replaceAll('&amp;', '&');
      if (/^(?:https?:|data:|mailto:)/.test(u)) continue;
      const [pathname, hash] = u.split('#');
      let clean = pathname.split('?')[0];
      const target = clean.startsWith('/JODOL/') ? path.join(out, clean.slice('/JODOL/'.length)) : path.resolve(path.dirname(file), clean || '.');
      let destination = target;
      if (!clean) destination = file;
      const st = await stat(destination).catch(() => null);
      assert(st, `${file}: ${u}`);
      if (st.isDirectory()) destination = path.join(destination, 'index.html');
      assert(await stat(destination).catch(() => null), `${file}: ${u}`);
      if (hash) assert((await readFile(destination, 'utf8')).includes(`id="${hash}"`), `${file}: missing #${hash}`);
    }
  }
});

test('author-only history, secrets, numeric ages and romance diagrams never enter public copy', async () => {
  const forbidden = /研究所|虐待|洗脳|暗殺|クローン|監禁|放火|刺され|殺害|呪い|記憶リセット|元恋人|人間恐怖症|サイコパス|恋愛感情|自分を見捨て|幼少期|幼い頃|(?:\d+\s*[歳才])|推定胸囲/;
  assert.doesNotMatch(JSON.stringify(data), forbidden);
  for (const file of htmlFiles) assert.doesNotMatch(await readFile(file, 'utf8'), forbidden, file);
});

test('list is complete without JavaScript and exposes accessible filtering controls', async () => {
  const s = await readFile(path.join(out, 'idols/index.html'), 'utf8');
  assert.equal((s.match(/data-idol="/g) || []).length, 54);
  assert.equal((s.match(/data-filter-team="/g) || []).length, 13);
  assert.match(s, /role="status" aria-live="polite"/);
  assert.match(s, /type="search"/);
  assert.match(s, /<noscript>/);
});

test('individual pages include the correct full portrait and neutral profile facts', async () => {
  for (const c of data.characters) {
    const s = await readFile(path.join(out, 'idols', c.id, 'index.html'), 'utf8');
    assert(s.includes(`src="${c.image}"`), c.id);
    assert(s.includes(`<dd>${c.height}<small>cm</small></dd>`), c.id);
    assert(s.includes(`<dd>${c.cup}</dd>`), c.id);
    assert.match(s, /ステージ衣装の全身立ち絵/);
    assert(s.includes(`idols/${c.id}/`));
  }
});

test('CSS supports narrow screens, full-body profile images and reduced motion', async () => {
  const css = await readFile(path.join(out, 'assets/styles.css'), 'utf8');
  assert(css.includes('@media(max-width:540px)'));
  assert(css.includes('@media(prefers-reduced-motion:reduce)'));
  assert.match(css, /\.profile-art>img\{[^}]*object-fit:contain/);
  assert.match(css, /\[hidden\]\{display:none!important\}/);
});
