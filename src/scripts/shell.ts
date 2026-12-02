/** App shell behaviour: theme toggle, mobile menu, collapsible sidebar groups, search, scroll memory. */
export function initShell() {
  const root = document.documentElement;
  const store = {
    get(k: string) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k: string, v: string) { try { localStorage.setItem(k, v); } catch { /* storage unavailable */ } },
  };

  // Theme (same key as the legacy pages so the choice carries across)
  document.querySelector('[data-theme-toggle]')?.addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    store.set('enginepulse-theme', next);
    document.dispatchEvent(new CustomEvent('sp:theme'));
  });

  // Mobile menu
  const menuBtn = document.querySelector<HTMLButtonElement>('[data-menu]');
  const setMenu = (open: boolean) => {
    document.body.classList.toggle('nav-open', open);
    menuBtn?.setAttribute('aria-expanded', String(open));
  };
  menuBtn?.addEventListener('click', () => setMenu(!document.body.classList.contains('nav-open')));
  document.querySelector('[data-menu-close]')?.addEventListener('click', () => setMenu(false));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

  // Scrollable areas outside module pages (tables, diagrams, logs) can be reached and scrolled by keyboard
  addEventListener('load', () => {
    const seen = new Set<string>();
    document.querySelectorAll<HTMLElement>('.table-wrap, .scroll, .lc, .audit, .ov-table-wrap, .gi-grid .card').forEach((w) => {
      if (w.hasAttribute('tabindex') || w.closest('.ep-drawer') || (w.scrollWidth <= w.clientWidth + 1 && w.scrollHeight <= w.clientHeight + 1)) return;
      const base = (w.closest('section, .card, .section, figure')?.querySelector('h2, h3, .section-title, figcaption')?.textContent || 'Scrollable area').replace(/\s+/g, ' ').trim().slice(0, 60);
      let lbl = base, k = 2; while (seen.has(lbl)) lbl = `${base} (${k++})`;
      seen.add(lbl); w.tabIndex = 0; if (w.tagName !== 'FIGURE') w.setAttribute('role', 'region'); w.setAttribute('aria-label', lbl);
    });
  });

  const sb = document.querySelector<HTMLElement>('.sidebar');
  if (!sb) return;

  // Module status and progress next to each test link (from the module's last progress snapshot)
  const load = (k: string) => { try { const v = store.get('ep-' + k); return v ? JSON.parse(v) : null; } catch { return null; } };
  const locked = !!load('signoff-locked');
  sb.querySelectorAll<HTMLElement>('[data-nav-st]').forEach((el) => {
    const key = el.dataset.navSt!;
    if (key === 'signoff') { el.className = 'nav-st' + (locked ? ' signed' : ''); el.title = locked ? 'Finalised and locked' : 'Not finalised'; return; }
    let st = load('status-' + key) || 'pending';
    if (st === 'signed' && !locked) st = 'done';
    const snaps = key === 'dgtest' ? ['dg1', 'dg2', 'dg3'].map((u) => load('progress-dgtest-' + u)).filter(Boolean) : [load('progress-' + key)].filter(Boolean);
    const filled = snaps.reduce((a, s) => a + (s.filled || 0), 0), total = snaps.reduce((a, s) => a + (s.total || 0), 0);
    const bad = snaps.reduce((a, s) => a + (s.fail || 0) + (s.check || 0), 0);
    const pct = st === 'done' || st === 'signed' ? 100 : st === 'pending' ? 0 : total ? Math.round((filled / total) * 100) : 0;
    el.className = `nav-st ${st}${bad ? ' bad' : ''}`;
    el.textContent = st === 'pending' && !pct ? '' : `${pct}%`;
    el.title = `${{ pending: 'Pending', wip: 'In progress', done: 'Complete', signed: 'Signed' }[st as string] || st}${bad ? ` · ${bad} to check` : ''}`;
  });

  // Collapsible groups, remembered (active group always opens)
  let saved: Record<string, boolean> = {};
  try { saved = JSON.parse(store.get('ep-ui-nav-open') || '{}'); } catch { saved = {}; }
  const groups = [...sb.querySelectorAll<HTMLElement>('.group[data-group]')];
  groups.forEach((g) => {
    const head = g.querySelector<HTMLButtonElement>('.group-head');
    if (saved[g.dataset.group!] && !g.classList.contains('open')) { g.classList.add('open'); head?.setAttribute('aria-expanded', 'true'); }
    head?.addEventListener('click', () => {
      const open = !g.classList.contains('open');
      g.classList.toggle('open', open); head.setAttribute('aria-expanded', String(open));
      const st: Record<string, boolean> = {};
      groups.forEach((x) => { st[x.dataset.group!] = x.classList.contains('open'); });
      store.set('ep-ui-nav-open', JSON.stringify(st));
    });
  });

  // Search (header box filters the sidebar; Enter opens the first match)
  const q = document.querySelector<HTMLInputElement>('#tool-search');
  const links = [...sb.querySelectorAll<HTMLAnchorElement>('.nav-link[data-label]')];
  q?.addEventListener('input', () => {
    const t = q.value.trim().toLowerCase();
    sb.classList.toggle('searching', !!t);
    links.forEach((a) => a.classList.toggle('is-hidden', !!t && !a.dataset.label!.includes(t)));
    groups.forEach((g) => {
      const any = g.querySelector('.nav-link:not(.is-hidden)');
      g.classList.toggle('is-hidden', !!t && !any);
      g.classList.toggle('match', !!t && !!any);
    });
    if (t && window.innerWidth <= 900) setMenu(true);
  });
  q?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { const first = links.find((a) => !a.classList.contains('is-hidden') && a.getAttribute('href') !== '/'); if (first) location.href = first.href; }
    if (e.key === 'Escape') { q.value = ''; q.dispatchEvent(new Event('input')); q.blur(); }
  });
  document.addEventListener('keydown', (e) => {
    const tag = (document.activeElement as HTMLElement | null)?.tagName ?? '';
    if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(tag)) { e.preventDefault(); q?.focus(); }
  });

  // Keep the sidebar scroll position between pages
  const y = sessionStorage.getItem('ep-ui-nav-scroll');
  if (y !== null) sb.scrollTop = parseInt(y, 10) || 0;
  sb.querySelector('.nav-link.active')?.scrollIntoView({ block: 'nearest' });
  addEventListener('pagehide', () => { try { sessionStorage.setItem('ep-ui-nav-scroll', String(sb.scrollTop)); } catch { /* ignore */ } });
}
