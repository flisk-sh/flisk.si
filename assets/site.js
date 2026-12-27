/* The filter: every link is in the HTML, so the page reads without this script. */
(function () {
  const input = document.getElementById('filter');
  const empty = document.getElementById('empty');
  const found = document.getElementById('found');
  const groups = Array.from(document.querySelectorAll('[data-group]'));
  const phases = Array.from(document.querySelectorAll('[data-phase]'));
  const jumps = Array.from(document.querySelectorAll('[data-jump]'));
  if (!input) return;

  // 'all' is everything except the lab; 'lab' is only the early, niche and paused entries, so the main
  // page stays a list of products that answer today.
  let phase = 'all';

  function apply() {
    const words = input.value.toLowerCase().split(/\s+/).filter(Boolean);
    let shown = 0;
    const counts = {};
    groups.forEach((group) => {
      let inGroup = 0;
      group.querySelectorAll('[data-row]').forEach((row) => {
        // Browsing follows the switch; a search looks at everything, so typing "games" finds the lab item
        // instead of an empty page that never mentions where it went.
        const inPhase = words.length > 0 || (phase === 'lab' ? row.dataset.lab === '1' : row.dataset.lab !== '1');
        const match = inPhase && words.every((word) => row.dataset.text.includes(word));
        row.hidden = !match;
        if (match) inGroup += 1;
      });
      group.hidden = inGroup === 0;
      shown += inGroup;
      counts[group.id] = inGroup;
    });
    // The section links say what the list shows now, and a section with nothing in it has no link.
    jumps.forEach((link) => {
      const count = counts[link.dataset.jump] || 0;
      link.hidden = count === 0;
      link.querySelector('span').textContent = String(count);
    });
    empty.hidden = shown > 0;
    if (empty.dataset[phase]) empty.textContent = empty.dataset[phase];
    phases.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.phase === phase)));
    return shown;
  }

  // A shorter list can leave a reader below its first result, looking at the footer: go back to the top of the list.
  function update() {
    const shown = apply();
    // Tell a screen reader what the list shows now.
    if (found && found.dataset.label) found.textContent = shown ? `${found.dataset.label}: ${shown}` : empty.textContent;
    const list = empty.parentElement;
    if (list && list.getBoundingClientRect().top < 0) list.scrollIntoView({ behavior: 'instant', block: 'start' });
  }

  phases.forEach((button) => button.addEventListener('click', () => {
    phase = button.dataset.phase === 'lab' ? 'lab' : 'all';
    update();
  }));
  input.addEventListener('input', update);
  document.addEventListener('keydown', (event) => {
    // Ctrl+/ and Cmd+/ belong to the browser and its extensions. AltGr, which some keyboards need for "/", sets Ctrl and Alt.
    const shortcut = event.metaKey || (event.ctrlKey && !event.altKey);
    if (event.key === '/' && !shortcut && document.activeElement !== input) {
      event.preventDefault();
      input.focus();
    } else if (event.key === 'Escape' && document.activeElement === input) {
      input.value = '';
      update();
    }
  });
  apply();
})();

/* Header language picker: a details/summary. Escape (with focus on it) and a click outside close it. */
(function () {
  document.querySelectorAll('.lang-pill').forEach((pill) => {
    pill.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && pill.open) {
        pill.open = false;
        pill.querySelector('summary').focus();
      }
    });
    document.addEventListener('click', (event) => {
      if (pill.open && !pill.contains(event.target)) pill.open = false;
    });
  });
})();

/* Language: picking one in the header or the footer is remembered in a cookie, one for every
   flisk.si site (flisk-sh/.github ADR 0017), so the next visit to the English home page goes to it.
   The edge Worker already answers in that language, or the browser's, without a redirect (docs/adr/0006). The forward below is for
   when the Worker is skipped: past its daily limit visitors reach the static pages directly. */
(function () {
  const LANGS = ['en', 'nl', 'de', 'uk', 'hi'];
  // An old cookie of flisk.si alone and the shared one can both be there: the newer, shared one comes last.
  const read = () => ([...document.cookie.matchAll(/(?:^|;\s*)flisk_lang=([a-z]{2})/g)].pop() || [])[1];
  const shared = /(^|\.)flisk\.si$/.test(location.hostname);
  const write = (lang) => {
    try {
      if (shared) document.cookie = 'flisk_lang=; Path=/; Max-Age=0'; // the old one
      document.cookie = `flisk_lang=${lang}; Path=/; Max-Age=31536000; SameSite=Lax${shared ? '; Domain=.flisk.si' : ''}${location.protocol === 'https:' ? '; Secure' : ''}`;
    } catch (e) { /* cookies blocked: the choice is just not remembered */ }
  };
  // Picking a language in the header or the footer remembers it, so the English home page does not send the visitor back.
  document.querySelectorAll('.foot .lang a[data-lang], .lang-pill .lang-menu a[data-lang]').forEach((a) => {
    a.addEventListener('click', () => write(a.dataset.lang));
  });
  const wanted = read();
  const here = document.documentElement.lang;
  const isHome = location.pathname === '/' || location.pathname === '/index.html';
  if (isHome && !location.search.includes('lang=') && LANGS.includes(wanted) && wanted !== 'en' && here === 'en') {
    location.replace(`/${wanted}/${location.search}${location.hash}`);
    return;
  }
  // The list moved from the first page to /everything/. Old links to a section (flisk.si/#publish) follow it there.
  const main = document.querySelector && document.querySelector('main[data-moved]');
  if (main && main.dataset.moved.split(' ').includes(location.hash.slice(1))) {
    location.replace(`${here === 'en' ? '' : `/${here}`}/everything/${location.search}${location.hash}`);
  }
})();
