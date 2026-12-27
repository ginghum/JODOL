document.documentElement.classList.add('js');

for (const viewer of document.querySelectorAll('[data-costume-viewer]')) {
  const controls = viewer.querySelector('.costume-switcher');
  const images = [...viewer.querySelectorAll('[data-costume-image]')];
  const buttons = [...viewer.querySelectorAll('button[data-costume]')];
  const label = viewer.querySelector('[data-costume-label][role="status"]');
  controls.hidden = false;
  for (const button of buttons) button.addEventListener('click', () => {
    for (const image of images) image.hidden = image.dataset.costumeImage !== button.dataset.costume;
    for (const choice of buttons) choice.setAttribute('aria-pressed', String(choice === button));
    label.textContent = button.dataset.costumeLabel;
  });
}

// Preserve the adopted portrait; use the same owned game asset if the raw host
// has a transient outage. Each image gets at most one fallback attempt.
for (const image of document.querySelectorAll('img[data-fallback]')) {
  const fallback = () => {
    if (!image.dataset.fallback) return;
    const source = image.dataset.fallback;
    delete image.dataset.fallback;
    image.src = source;
  };
  image.addEventListener('error', fallback);
  if (image.complete && image.naturalWidth === 0) fallback();
}

const toggle = document.querySelector('[data-menu-toggle]');
const nav = document.querySelector('#global-nav');
function closeMenu(returnFocus = false) {
  if (!toggle || !nav) return;
  toggle.setAttribute('aria-expanded', 'false');
  document.body.classList.remove('menu-open');
  if (returnFocus) toggle.focus();
}
toggle?.addEventListener('click', () => {
  const open = toggle.getAttribute('aria-expanded') !== 'true';
  toggle.setAttribute('aria-expanded', String(open));
  document.body.classList.toggle('menu-open', open);
});
nav?.addEventListener('click', event => { if (event.target.closest('a')) closeMenu(); });
document.addEventListener('keydown', event => { if (event.key === 'Escape' && document.body.classList.contains('menu-open')) closeMenu(true); });
window.matchMedia('(min-width: 801px)').addEventListener('change', event => { if (event.matches) closeMenu(); });

const filters = document.querySelector('[data-idol-filters]');
if (filters) {
  const search = filters.querySelector('#idol-search');
  const agency = filters.querySelector('#agency-select');
  const chips = [...filters.querySelectorAll('[data-filter-team]')];
  const cards = [...document.querySelectorAll('[data-idol]')];
  const count = document.querySelector('#result-count');
  const empty = document.querySelector('#empty-state');
  const params = new URLSearchParams(location.search);
  let team = chips.some(b => b.dataset.filterTeam === params.get('team')) ? params.get('team') : 'all';
  if ([...agency.options].some(o => o.value === params.get('agency'))) agency.value = params.get('agency');
  search.value = params.get('q') || '';
  const normalize = text => text.normalize('NFKC').toLocaleLowerCase('ja').trim();

  function update(writeHistory = true) {
    const query = normalize(search.value);
    const words = query.split(/\s+/u).filter(Boolean);
    let total = 0;
    for (const card of cards) {
      const matches = (team === 'all' || card.dataset.team === team) && (agency.value === 'all' || card.dataset.agency === agency.value) && words.every(word => normalize(card.dataset.search).includes(word));
      card.hidden = !matches;
      if (matches) total++;
    }
    for (const chip of chips) chip.setAttribute('aria-pressed', String(chip.dataset.filterTeam === team));
    count.textContent = `${total} / ${cards.length} IDOLS`;
    empty.hidden = total > 0;
    if (writeHistory) {
      const url = new URL(location.href);
      url.search = '';
      if (team !== 'all') url.searchParams.set('team', team);
      if (agency.value !== 'all') url.searchParams.set('agency', agency.value);
      if (search.value.trim()) url.searchParams.set('q', search.value.trim());
      history.replaceState(null, '', url);
    }
  }
  filters.addEventListener('submit', event => { event.preventDefault(); update(); });
  search.addEventListener('input', () => update());
  agency.addEventListener('change', () => {
    if (team !== 'all' && !cards.some(c => c.dataset.team === team && (agency.value === 'all' || c.dataset.agency === agency.value))) team = 'all';
    update();
  });
  chips.forEach(chip => chip.addEventListener('click', () => {
    team = chip.dataset.filterTeam;
    if (team !== 'all' && !cards.some(c => c.dataset.team === team && (agency.value === 'all' || c.dataset.agency === agency.value))) agency.value = 'all';
    update();
  }));
  function reset() { search.value = ''; agency.value = 'all'; team = 'all'; update(); }
  filters.addEventListener('reset', event => { event.preventDefault(); reset(); });
  document.querySelector('[data-reset-filters]')?.addEventListener('click', () => { reset(); search.focus(); });
  window.addEventListener('pageshow', () => update(false));
  update(false);
}
