import { readFile, writeFile, mkdir, rm, copyFile, cp } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createHash } from 'node:crypto';

const root = fileURLToPath(new URL('../', import.meta.url));
const data = JSON.parse(await readFile(path.join(root, 'src/data.json'), 'utf8'));
const out = path.join(root, 'public');
const byId = new Map(data.characters.map(c => [c.id, c]));
const teamById = new Map(data.teams.map(t => [t.id, t]));
const e = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
const star = '<span aria-hidden="true">✦</span>';
const arrow = '<span aria-hidden="true">↗</span>';
const link = (prefix, destination) => prefix + destination;
const assetVersions = Object.fromEntries(await Promise.all(['styles.css', 'app.js'].map(async file => [file, createHash('sha256').update(await readFile(path.join(root, 'src', file))).digest('hex').slice(0, 12)])));

await rm(out, { recursive: true, force: true });
await mkdir(path.join(out, 'assets'), { recursive: true });
await Promise.all(['styles.css', 'app.js', 'favicon.svg'].map(f => copyFile(path.join(root, 'src', f), path.join(out, 'assets', f))));
await cp(path.join(root, 'src/assets'), path.join(out, 'assets'), { recursive: true });
await writeFile(path.join(out, '.nojekyll'), '');

function shell({ title, description, content, prefix = './', section = '', canonical = '' }) {
  return `<!doctype html>
<html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#121018"><meta name="color-scheme" content="dark"><meta name="description" content="${e(description)}">
<meta property="og:type" content="website"><meta property="og:site_name" content="JODOL OFFICIAL"><meta property="og:title" content="${e(title)}"><meta property="og:description" content="${e(description)}"><meta property="og:url" content="https://ginghum.github.io/JODOL/${canonical}"><meta property="og:locale" content="ja_JP">
<link rel="canonical" href="https://ginghum.github.io/JODOL/${canonical}"><title>${e(title)}</title>
<link rel="icon" href="${prefix}assets/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="${prefix}assets/styles.css?v=${assetVersions['styles.css']}"><script src="${prefix}assets/app.js?v=${assetVersions['app.js']}" defer></script></head>
<body><a class="skip-link" href="#main">本文へ</a>
<header class="site-header"><a class="brand" href="${prefix}" aria-label="JODOL トップ"><span class="brand-mark" aria-hidden="true">✦</span>JODOL<span class="brand-sub">OFFICIAL</span></a>
<button class="menu-toggle" type="button" aria-controls="global-nav" aria-expanded="false" data-menu-toggle><span>MENU</span><i aria-hidden="true"></i></button>
<nav id="global-nav" aria-label="メインナビゲーション"><a href="${prefix}" ${section === 'home' ? 'aria-current="page"' : ''}>TOP</a><a href="${prefix}idols/" ${section === 'idols' ? 'aria-current="page"' : ''}>IDOLS</a><a href="${prefix}teams/" ${section === 'teams' ? 'aria-current="page"' : ''}>TEAMS</a><a href="${prefix}#about">ABOUT</a><a class="nav-game" href="https://ginghum.github.io/IDOL/" target="_blank" rel="noopener noreferrer">CARD GAME ${arrow}<span class="sr-only">（新しいタブ）</span></a></nav></header>
<main id="main">${content}</main>
<footer class="site-footer"><a class="brand" href="${prefix}">${star} JODOL</a><p>54 COLORS. EACH ONE, A STAR.</p><div><a href="${prefix}idols/">アイドル一覧</a><a href="${prefix}teams/">チーム一覧</a><a href="https://ginghum.github.io/IDOL/" target="_blank" rel="noopener noreferrer">カードゲーム IDOL ${arrow}<span class="sr-only">（新しいタブ）</span></a></div><small>© JODOL</small></footer>
</body></html>`.replace(/src="(https:\/\/raw\.githubusercontent\.com\/ginghum\/IDOL\/[a-f0-9]{40}\/(assets\/art\/[^"?]+))"/g, (_, source, asset) => `src="${source}" data-fallback="https://ginghum.github.io/IDOL/${asset}"`);
}

function card(c, prefix, { featured = false } = {}) {
  const t = teamById.get(c.team);
  const search = `${c.name} ${c.short} ${c.id} ${t.name} ${t.reading} ${t.agency}`;
  return `<article class="idol-card${featured ? ' featured-card' : ''}" data-idol="${c.id}" data-team="${c.team}" data-agency="${e(t.agency)}" data-search="${e(search)}" style="--member:${c.color};--team:${t.color}"><a href="${prefix}idols/${c.id}/"><div class="card-art"><span class="card-number">${String(c.number).padStart(2, '0')}</span><img src="${c.image}" alt="${e(c.name)}のステージ衣装" loading="lazy" decoding="async" width="733" height="1100"><span class="card-open" aria-hidden="true">↗</span></div><div class="card-caption"><small>${e(t.name)}</small><h3>${e(c.short)}</h3><p>${e(c.tagline)}</p></div></a></article>`;
}

function teamCard(t, prefix, n) {
  return `<a class="team-card team-${t.id}" style="--team:${t.color}" href="${prefix}teams/${t.id}/"><span class="team-index">TEAM ${String(n + 1).padStart(2, '0')}</span><div class="team-wordmark">${e(t.name)}</div><p>${e(t.tagline)}</p><div class="team-card-footer"><span>${e(t.agency)}</span><span>${t.members.length} MEMBERS ${arrow}</span></div></a>`;
}

const hero = ['shio', 'kayo', 'haru'].map((id, i) => {
  const c = byId.get(id), t = teamById.get(c.team);
  return `<a class="hero-portrait hero-portrait-${i}" href="./idols/${id}/" style="--spot:${t.color}" aria-label="${c.name}のプロフィール"><img src="${c.image}" alt="${c.name}の立ち絵" width="733" height="1100" fetchpriority="${i === 1 ? 'high' : 'auto'}" decoding="async"><span class="hero-name"><small>${e(t.name)}</small>${e(c.name)} ${arrow}</span></a>`;
}).join('');

const home = `<section class="hero"><div class="hero-grid" aria-hidden="true"></div><div class="hero-copy"><p class="eyebrow"><span class="live-dot"></span> JODOL OFFICIAL CHARACTER SITE</p><h1>まだ知らない、<br><em>きらめき</em>へ。</h1><p class="hero-description">54人の個性。12のチーム。<br>あなたの「好き」が、きっと見つかる。</p><a class="button button-light" href="./idols/">アイドルに会いにいく ${arrow}</a><p class="hero-counter"><b>54</b><span>IDOLS</span><i></i><b>12</b><span>TEAMS</span></p></div><div class="hero-stage">${hero}<span class="orbit orbit-one" aria-hidden="true"></span><span class="orbit orbit-two" aria-hidden="true"></span><span class="hero-spark" aria-hidden="true">✦</span></div><div class="hero-bottom"><span>FIND YOUR OWN STAR</span><a href="#discover">SCROLL <span aria-hidden="true">↓</span></a><span>OFFICIAL / JODOL</span></div></section>
<div class="marquee" aria-hidden="true"><span>EVERY COLOR HAS A STORY ✦ EVERY COLOR HAS A STORY ✦ EVERY COLOR HAS A STORY ✦</span></div>
<section class="section discover" id="discover"><div class="section-heading"><div><p class="eyebrow">MEET THE IDOLS</p><h2>ひと目から、<br>気になるあの子。</h2></div><p>見つけてほしい、ひとりひとりの輝き。<br>まずは、気になる顔から。</p></div><div class="idol-grid home-idols">${['kayo','machi','natsume','shio','rai','ageha'].map(id => card(byId.get(id), './', { featured: true })).join('')}</div><a class="text-link" href="./idols/">54人のアイドルを見る <span>VIEW ALL IDOLS ${arrow}</span></a></section>
<section class="section teams-section" id="teams"><div class="section-heading"><div><p class="eyebrow">OUR TEAMS</p><h2>12の色。<br>12のステージ。</h2></div><a class="round-link" href="./teams/" aria-label="チーム一覧へ">${arrow}</a></div><div class="team-grid">${data.teams.map((t, i) => teamCard(t, './', i)).join('')}</div></section>
<section class="section about-section" id="about"><div class="about-monogram" aria-hidden="true">J<span>✦</span></div><div><p class="eyebrow">ABOUT JODOL</p><h2>一人ひとりの輝きが、<br>ステージを変えていく。</h2><p>気まぐれな笑顔も、まっすぐな言葉も。<br>好きなものも、ちょっと苦手なことも。</p><p>個性豊かな54人が、それぞれのチームで届ける、<br class="desktop-only">とっておきのステージ。<br>あなたの気になるアイドルを、ここから見つけてください。</p><a class="text-link inline-link" href="https://ginghum.github.io/IDOL/" target="_blank" rel="noopener noreferrer">カードゲーム「IDOL」で遊ぶ ${arrow}<span class="sr-only">（新しいタブ）</span></a></div></section>`;
await writeFile(path.join(out, 'index.html'), shell({ title: 'JODOL OFFICIAL｜54人のきらめきに出会う', description: 'JODOL公式キャラクターサイト。12チーム・54人のアイドルを、立ち絵、プロフィール、ひとこととともに紹介します。', content: home, section: 'home' }));

const agencies = [...new Set(data.teams.map(t => t.agency))];
const roster = `<section class="page-heading"><p class="eyebrow">FIND YOUR OWN STAR</p><h1>IDOLS<span>アイドル</span></h1><p>気になるあの子を、見つけよう。</p><span class="heading-number" aria-hidden="true">54</span></section>
<section class="section roster-section" aria-label="アイドル一覧"><form class="filters" role="search" data-idol-filters><div class="search-row"><label class="search-box"><span>名前・チーム名で探す</span><input id="idol-search" name="q" type="search" placeholder="例：ジュリエット、ラピス" autocomplete="off" aria-controls="idol-list"></label><label class="agency-field"><span>所属事務所</span><select name="agency" id="agency-select" aria-controls="idol-list"><option value="all">すべての事務所</option>${agencies.map(a => `<option value="${e(a)}">${e(a)}</option>`).join('')}</select></label></div><fieldset class="team-filters"><legend>チームで探す</legend><div><button class="filter-chip" type="button" data-filter-team="all" aria-pressed="true">すべて</button>${data.teams.map(t => `<button class="filter-chip" type="button" data-filter-team="${t.id}" aria-pressed="false" style="--chip:${t.color}">${e(t.name)}</button>`).join('')}</div></fieldset><div class="filter-bottom"><p id="result-count" role="status" aria-live="polite"><strong>54</strong> IDOLS</p><button class="reset-filter" type="reset">絞り込みをリセット <span aria-hidden="true">↺</span></button></div></form>
<div class="idol-grid" id="idol-list">${data.characters.map(c => card(c, '../')).join('')}</div><div class="empty-state" id="empty-state" hidden><span aria-hidden="true">✧</span><h2>条件に合うアイドルが見つかりませんでした。</h2><p>名前やチームを変えて、もう一度探してみてください。</p><button class="button" type="button" data-reset-filters>すべてのアイドルを表示</button></div><noscript><p>すべてのアイドルを表示しています。各プロフィールをご覧いただけます。</p></noscript></section>`;
await mkdir(path.join(out, 'idols'), { recursive: true });
await writeFile(path.join(out, 'idols/index.html'), shell({ title: 'IDOLS｜JODOL OFFICIAL', description: 'JODOLの54人のアイドルを紹介。チーム・所属事務所・名前から、気になるアイドルを探してみてください。', content: roster, prefix: '../', section: 'idols', canonical: 'idols/' }));

const teamsPage = `<section class="page-heading"><p class="eyebrow">TWELVE COLORS, TWELVE STAGES</p><h1>TEAMS<span>チーム</span></h1><p>違う色だから、一緒に輝ける。</p><span class="heading-number" aria-hidden="true">12</span></section><section class="section teams-directory">${agencies.map((a, i) => `<section class="agency-section"><div class="agency-title"><span>PRODUCTION 0${i + 1}</span><h2>${e(a)}</h2></div><div class="team-grid">${data.teams.filter(t => t.agency === a).map(t => teamCard(t, '../', data.teams.indexOf(t))).join('')}</div></section>`).join('')}</section>`;
await mkdir(path.join(out, 'teams'), { recursive: true });
await writeFile(path.join(out, 'teams/index.html'), shell({ title: 'TEAMS｜JODOL OFFICIAL', description: 'JODOLの12チームと3つの所属事務所をご紹介。各チームの世界観とメンバーに出会えます。', content: teamsPage, prefix: '../', section: 'teams', canonical: 'teams/' }));

for (const c of data.characters) {
  const t = teamById.get(c.team), members = t.members.map(id => byId.get(id));
  const idx = members.indexOf(c), previous = members[(idx + members.length - 1) % members.length], next = members[(idx + 1) % members.length];
  const costumes = [{ id: 'stage', label: 'ステージ衣装', image: c.image }, ...(c.costumes || [])];
  const portrait = `<div class="profile-visual" data-costume-viewer><div class="profile-art"><div class="profile-orbit" aria-hidden="true"></div><span class="profile-number" aria-hidden="true">${String(c.number).padStart(2, '0')}</span>${costumes.map((costume, i) => `<img id="portrait-${costume.id}" src="${i ? '../../' + costume.image : costume.image}" alt="${e(c.name)}・${e(costume.label)}の全身立ち絵" data-costume-image="${costume.id}" width="${i ? 800 : 733}" height="${i ? 1200 : 1100}" ${i ? 'hidden loading="lazy"' : 'fetchpriority="high"'}>`).join('')}<span class="art-label" data-costume-label role="status" aria-live="polite">ステージ衣装</span></div><div class="costume-switcher" role="group" aria-label="${e(c.name)}の衣装切り替え" hidden>${costumes.map((costume, i) => `<button type="button" data-costume="${costume.id}" data-costume-label="${e(costume.label)}" aria-controls="portrait-${costume.id}" aria-pressed="${!i}">${e(costume.label)}</button>`).join('')}</div></div>`;
  const content = `<div class="breadcrumb"><a href="../../">TOP</a><span>/</span><a href="../">IDOLS</a><span>/</span><span>${e(c.short)}</span></div><section class="profile" style="--member:${c.color};--team:${t.color}">${portrait}<div class="profile-content"><a class="profile-team" href="../../teams/${t.id}/">${e(t.name)} ${arrow}</a><p class="profile-tagline">${e(c.tagline)}</p><h1>${e(c.name)}</h1>${c.name !== c.short ? `<p class="profile-alias">${e(c.short)}</p>` : ''}<blockquote>${e(c.quote)}</blockquote><p class="profile-bio">${e(c.bio)}</p><dl class="profile-data"><div><dt>身長</dt><dd>${c.height}<small>cm</small></dd></div><div><dt>カップ</dt><dd>${c.cup}</dd></div><div class="agency-data"><dt>所属事務所</dt><dd>${e(t.agency)}</dd></div></dl></div></section>
<nav class="profile-navigation" aria-label="同じチームの前後のメンバー"><a href="../${previous.id}/"><span>← PREV</span>${e(previous.short)}</a><a class="back-index" href="../?team=${t.id}">チームの一覧へ <span aria-hidden="true">▦</span></a><a href="../${next.id}/">${e(next.short)}<span>NEXT →</span></a></nav>
<section class="section related-section"><div class="section-heading"><div><p class="eyebrow">TEAM MEMBERS</p><h2>${e(t.name)}</h2></div><a class="text-link" href="../../teams/${t.id}/">チームを見る ${arrow}</a></div><div class="idol-grid related-grid">${members.filter(m => m.id !== c.id).map(m => card(m, '../../')).join('')}</div></section>`;
  await mkdir(path.join(out, 'idols', c.id), { recursive: true });
  await writeFile(path.join(out, 'idols', c.id, 'index.html'), shell({ title: `${c.name}｜${t.name}｜JODOL OFFICIAL`, description: c.bio, content, prefix: '../../', section: 'idols', canonical: `idols/${c.id}/` }));
}

for (const t of data.teams) {
  const members = t.members.map(id => byId.get(id));
  const content = `<div class="breadcrumb"><a href="../../">TOP</a><span>/</span><a href="../">TEAMS</a><span>/</span><span>${e(t.name)}</span></div><section class="unit-heading team-${t.id}" style="--team:${t.color}"><p class="eyebrow">${e(t.agency)} / ${members.length} MEMBERS</p><h1 class="team-wordmark">${e(t.name)}</h1><p class="unit-reading">${e(t.reading)}</p><h2>${e(t.tagline)}</h2><p class="unit-intro">${e(t.intro)}</p><div class="unit-art-line" style="--count:${members.length}">${members.map(c => `<a href="../../idols/${c.id}/" aria-label="${e(c.name)}のプロフィール"><img src="${c.image}" alt="${e(c.name)}" width="733" height="1100" decoding="async"><span>${e(c.short)}</span></a>`).join('')}</div></section><section class="section unit-members"><div class="section-heading"><div><p class="eyebrow">MEET THE MEMBERS</p><h2>メンバー</h2></div><span class="member-total">${members.length} MEMBERS</span></div><div class="idol-grid">${members.map(c => card(c, '../../')).join('')}</div><a class="text-link" href="../">すべてのチームを見る <span>ALL TEAMS ${arrow}</span></a></section>`;
  await mkdir(path.join(out, 'teams', t.id), { recursive: true });
  await writeFile(path.join(out, 'teams', t.id, 'index.html'), shell({ title: `${t.name}｜TEAMS｜JODOL OFFICIAL`, description: t.intro, content, prefix: '../../', section: 'teams', canonical: `teams/${t.id}/` }));
}

const urls = ['', 'idols/', 'teams/', ...data.characters.map(c => `idols/${c.id}/`), ...data.teams.map(t => `teams/${t.id}/`)];
await writeFile(path.join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(u => `<url><loc>https://ginghum.github.io/JODOL/${u}</loc></url>`).join('')}</urlset>`);
await writeFile(path.join(out, 'robots.txt'), 'User-agent: *\nAllow: /\nSitemap: https://ginghum.github.io/JODOL/sitemap.xml\n');
await writeFile(path.join(out, '404.html'), shell({ title: 'ページが見つかりません｜JODOL OFFICIAL', description: 'JODOL公式サイト', content: '<section class="section not-found"><p class="eyebrow">404 / PAGE NOT FOUND</p><h1>少し、道に迷ったみたい。</h1><p>気になるアイドルに、もう一度会いにいこう。</p><a class="button" href="/JODOL/">トップページへ ↗</a></section>', prefix: '/JODOL/' }));
console.log(`Built ${urls.length} pages + 404; ${data.characters.length} idols / ${data.teams.length} teams.`);
