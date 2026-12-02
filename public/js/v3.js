/* ═══════════════════════════════════════════════════
   EnginePulse v3 — module page layout.
   Sticky module bar (status, progress, section tabs, actions), collapsible sections with their own
   progress, "All OK" for checklists, failed-row highlighting, a results summary, the procedure drawer,
   and a progress snapshot that the overview page reads. Loaded after workflow.js.
═══════════════════════════════════════════════════ */
'use strict';
(function () {
  const MOD = document.documentElement.dataset.pageKey;
  const IS_TEST = typeof EP_TEST_MODULES !== 'undefined' && EP_TEST_MODULES.includes(MOD);
  const HAS_BAR = IS_TEST || MOD === 'signoff';
  const root = document.querySelector('.ep');
  if (!root) return;
  const store = { get: (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } } };

  /* ---------- drawer: procedure, limits & diagram ---------- */
  const drawer = document.getElementById('ep-drawer');
  const DKEY = 'ep-ui-drawer';
  function setDrawer(open, persist) {
    if (!drawer) return;
    drawer.classList.toggle('open', open);
    drawer.setAttribute('aria-hidden', open ? 'false' : 'true');
    document.body.classList.toggle('drawer-open', open);
    document.querySelectorAll('[data-drawer-toggle]').forEach((b) => b.setAttribute('aria-expanded', String(open)));
    if (persist) store.set(DKEY, open);
    if (open) window.dispatchEvent(new Event('resize'));
  }
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-drawer-toggle]')) setDrawer(!drawer.classList.contains('open'), true);
    else if (e.target.closest('[data-drawer-close]')) setDrawer(false, true);
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && drawer?.classList.contains('open') && innerWidth < 1360) setDrawer(false, true); });


  /* ---------- accessibility: every control gets a name, scroll areas are reachable by keyboard ---------- */
  let fid = 0;
  const txt = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
  const named = (el) => el.getAttribute('aria-label') || el.closest('label') || (el.id && document.querySelector(`label[for="${CSS.escape(el.id)}"]`));
  function colHead(cell) {
    const table = cell.closest('table'), heads = table?.tHead?.rows;
    if (!heads || !heads.length) return '';
    let x = 0; for (const c of cell.parentElement.cells) { if (c === cell) break; x += c.colSpan || 1; }
    const row = heads[heads.length - 1]; let y = 0;
    for (const h of row.cells) { if (x < y + (h.colSpan || 1)) return txt(h); y += h.colSpan || 1; }
    return '';
  }
  function a11y() {
    root.querySelectorAll('.form-group').forEach((g) => {
      const lab = g.querySelector(':scope > label'), ctl = g.querySelector('input:not([type=radio]):not([type=checkbox]), select, textarea');
      if (!lab || !ctl || lab.htmlFor || lab.contains(ctl)) return;
      if (!ctl.id) ctl.id = 'epf-' + ++fid;
      lab.htmlFor = ctl.id;
    });
    root.querySelectorAll('input, select, textarea').forEach((el) => {
      if (['hidden', 'button', 'submit'].includes(el.type) || named(el)) return;
      let name = '';
      const td = el.closest('td'), ci = el.closest('.check-item'), tr = el.closest('tr');
      if (ci) name = txt(ci.querySelector('.check-label'));
      else if (td && tr) { const first = txt(tr.cells[0]); name = [first !== txt(td) ? first : '', colHead(td)].filter(Boolean).join(' — '); }
      if (!name) name = el.placeholder || el.name || el.id || 'value';
      if (el.type === 'radio') name += ': ' + el.value;
      el.setAttribute('aria-label', name.slice(0, 120));
    });
    root.querySelectorAll('.table-wrap, .gi-grid .card').forEach((w) => {
      if (w.hasAttribute('tabindex') || w.scrollWidth <= w.clientWidth + 1) return;
      w.tabIndex = 0; w.setAttribute('role', 'region');
      const base = txt(w.closest('.section, .v3-sec, .card')?.querySelector('.v3-sec-name, .section-title, h2, h3')) || 'Table';
      let lbl = base, k = 2; while (document.querySelector(`[role=region][aria-label="${CSS.escape(lbl)}"]`)) lbl = `${base} (${k++})`;
      w.setAttribute('aria-label', lbl);
    });
    root.querySelectorAll('th').forEach((th) => { if (!txt(th) && !th.querySelector('.sr-only')) th.insertAdjacentHTML('beforeend', '<span class="sr-only">Actions</span>'); });
  }
  let a11yT;
  new MutationObserver(() => { clearTimeout(a11yT); a11yT = setTimeout(a11y, 200); }).observe(root, { childList: true, subtree: true });
  addEventListener('load', () => setTimeout(a11y, 30));

  if (!HAS_BAR) { if (drawer) setDrawer(!!store.get(DKEY, false) && innerWidth >= 1360, false); return; }

  /* ---------- what counts as a field ---------- */
  const SKIP_SECTION = /quick reading entry|summary preview|trend chart|load test chart|summary statistics|regulation results|upcoming events|trial progress|select generator unit|performance trend charts/i;
  const isRemark = (el) => /remark|note|outstanding|comment/i.test(`${el.name || ''} ${el.id || ''} ${el.placeholder || ''}`);
  function units(scope) {
    const out = [], seen = new Set();
    scope.querySelectorAll('input, textarea').forEach((el) => {
      if (el.closest('.v3-skip, #ep-drawer, .v3-bar, .v3-sum')) return;
      if (['button', 'submit', 'file', 'hidden', 'checkbox', 'color', 'range'].includes(el.type) || el.readOnly || isRemark(el)) return;
      if (el.type === 'radio') {
        if (!el.name || seen.has(el.name)) return;
        seen.add(el.name);
        const group = [...scope.querySelectorAll(`input[type=radio][name="${CSS.escape(el.name)}"]`)];
        const on = group.find((r) => r.checked);
        out.push({ el, filled: !!on, value: on ? on.value : '' });
        return;
      }
      // a value printed in the page as a default is not an entry; anything else typed or restored is
      out.push({ el, filled: String(el.value).trim() !== '' && !(el.hasAttribute('data-v3-def') && el.value === el.defaultValue && el.dataset.v3Touched !== '1'), value: el.value });
    });
    return out;
  }
  function labelOf(el) {
    const ci = el.closest('.check-item');
    if (ci) return (ci.querySelector('.check-label')?.textContent || '').trim();
    const tr = el.closest('tr');
    if (tr) {
      for (const c of tr.cells) { const t = c.innerText.replace(/\s+/g, ' ').trim(); if (t && !/^\d+$/.test(t)) return t.slice(0, 80); }
    }
    const fg = el.closest('.form-group');
    const lab = fg?.querySelector('label')?.textContent.trim();
    return (lab || el.name || el.id || 'item').slice(0, 80);
  }
  const visibleFailBadges = (scope) => [...scope.querySelectorAll('.badge-fail')].filter((b) => !b.closest('label') && !b.closest('.v3-sum, .v3-bar, #ep-drawer') && b.offsetParent !== null);

  /* ---------- sections ---------- */
  const COLLAPSE_KEY = 'ep-ui-collapsed-' + MOD;
  const collapsed = new Set(store.get(COLLAPSE_KEY, []));
  const sections = [...root.querySelectorAll('.section')].filter((s) => s.querySelector(':scope > .section-title'));
  const secs = sections.map((s, i) => {
    const titleEl = s.querySelector(':scope > .section-title');
    const raw = titleEl.textContent.replace(/\s+/g, ' ').trim();
    const m = /^([A-Z])\.\s*(.*)$/.exec(raw);
    const letter = m ? m[1] : String(i + 1), name = m ? m[2] : raw;
    s.id = s.id || 'sec-' + letter.toLowerCase();
    s.classList.add('v3-sec');
    if (SKIP_SECTION.test(raw)) s.classList.add('v3-skip');
    const body = document.createElement('div'); body.className = 'v3-sec-body';
    while (titleEl.nextSibling) body.appendChild(titleEl.nextSibling);
    const head = document.createElement('div'); head.className = 'v3-sec-head';
    const hasChecks = !!body.querySelector('.check-item');
    head.innerHTML = `<button type="button" class="v3-sec-toggle" aria-expanded="true"><span class="v3-letter">${esc(letter)}</span><span class="v3-sec-name"></span></button>`
      + `<span class="v3-sec-meta"></span>${hasChecks ? '<button type="button" class="v3-allok" title="Set every unanswered item in this section to OK">All OK</button>' : ''}`;
    head.querySelector('.v3-sec-name').innerHTML = titleEl.innerHTML.replace(/^\s*[A-Z]\.\s*/, '');
    titleEl.replaceWith(head);
    s.appendChild(body);
    const sec = { el: s, head, body, letter, name, id: s.id, skip: s.classList.contains('v3-skip') };
    const toggle = head.querySelector('.v3-sec-toggle');
    const setOpen = (open, persist) => {
      s.classList.toggle('collapsed', !open); toggle.setAttribute('aria-expanded', String(open));
      if (persist) { open ? collapsed.delete(s.id) : collapsed.add(s.id); store.set(COLLAPSE_KEY, [...collapsed]); }
    };
    sec.setOpen = setOpen;
    setOpen(!collapsed.has(s.id), false);
    toggle.addEventListener('click', () => setOpen(s.classList.contains('collapsed'), true));
    head.querySelector('.v3-allok')?.addEventListener('click', () => allOk(sec));
    return sec;
  });

  function touchStatus() {
    const s = getModuleStatus(MOD);
    if (s === 'pending') setModuleStatus(MOD, 'wip');
    else if (s === 'done') { setModuleStatus(MOD, 'wip'); epAudit('reopened', 'edited after completion', MOD); }
  }
  function allOk(sec) {
    if (typeof epModuleLocked === 'function' && epModuleLocked()) { toast('Signed and locked: read-only', 'fail'); return; }
    let n = 0;
    sec.body.querySelectorAll('.check-item').forEach((ci) => {
      const radios = [...ci.querySelectorAll('input[type=radio]')];
      if (radios.some((r) => r.checked)) return;
      const ok = radios.find((r) => /^(pass|ok|yes)$/i.test(r.value));
      if (ok) { ok.checked = true; ok.dispatchEvent(new Event('change', { bubbles: true })); n++; }
    });
    if (!n) { toast('Every item in this section already has an answer', 'info'); return; }
    if (MOD === 'dgtest' && typeof saveDGUnit === 'function') { const r = epToastReady; epToastReady = false; try { saveDGUnit(); } finally { epToastReady = r; } }
    touchStatus();
    epAudit('all ok', `${n} item(s) in section ${sec.letter} set to OK`, MOD);
    toast(`${n} item(s) set to OK. Change any that did not pass.`, 'pass');
    refresh();
  }

  /* ---------- sticky module bar ---------- */
  const btns = [...root.querySelectorAll('button, a.btn')];
  const find = (re) => btns.find((b) => re.test(b.getAttribute('data-on-click') || '') || re.test(b.textContent));
  const legacy = {
    done: find(/markDone\(|'done'\)|finalise\(/),
    excel: find(/Excel\(/),
    print: find(/print\(|printSection/),
    pdf: MOD === 'signoff' ? find(/generateCombinedReport\(/) : null,
  };
  const STATUS = { pending: ['st-pending', 'Pending'], wip: ['st-wip', 'In progress'], done: ['st-done', 'Complete'], signed: ['st-signed', 'Signed · locked'] };
  const bar = document.createElement('div');
  bar.className = 'v3-bar';
  bar.innerHTML = `
    <div class="v3-bar-row">
      <span class="v3-status" data-v3-status></span>
      <div class="v3-prog" title="Fields filled in this module"><div class="v3-prog-fill" data-v3-fill></div></div>
      <span class="v3-pct" data-v3-pct></span>
      <span class="v3-counts" data-v3-counts></span>
      <div class="v3-actions">
        ${drawer ? '<button type="button" class="v3-btn" data-drawer-toggle aria-controls="ep-drawer" aria-expanded="false">Procedure &amp; limits</button>' : ''}
        ${legacy.excel ? '<button type="button" class="v3-btn" data-v3-act="excel">Excel</button>' : ''}
        ${legacy.pdf ? '<button type="button" class="v3-btn" data-v3-act="pdf">Combined report</button>' : ''}
        ${legacy.print ? '<button type="button" class="v3-btn" data-v3-act="print">Print</button>' : ''}
        ${legacy.done ? `<button type="button" class="v3-btn v3-primary" data-v3-act="done">${MOD === 'signoff' ? 'Finalise sign-off' : 'Mark complete'}</button>` : ''}
      </div>
    </div>
    <nav class="v3-tabs" aria-label="Sections">${secs.map((s) => `<a href="#${s.id}" data-tab="${s.id}"><b>${esc(s.letter)}</b><span>${esc(s.name.replace(/\s*\(.*?\)\s*/g, ' ').trim())}</span><i data-tab-meta></i></a>`).join('')}</nav>`;
  const header = root.querySelector('.page-header');
  const strip = document.getElementById('vessel-strip');
  if (header && strip) header.insertAdjacentElement('afterend', strip);   // vessel particulars above the bar
  const anchor = strip && header ? strip : header;
  (anchor || root.firstElementChild).insertAdjacentElement(anchor ? 'afterend' : 'beforebegin', bar);
  bar.addEventListener('click', (e) => {
    const b = e.target.closest('[data-v3-act]');
    if (b) { const t = legacy[b.dataset.v3Act]; if (t) t.click(); setTimeout(refresh, 50); return; }
    const a = e.target.closest('[data-tab]');
    if (a) {
      e.preventDefault();
      const sec = secs.find((s) => s.id === a.dataset.tab);
      sec.setOpen(true, true);
      const y = sec.el.getBoundingClientRect().top + scrollY - bar.offsetHeight - 70;
      scrollTo({ top: y, behavior: 'smooth' });
      history.replaceState(null, '', '#' + sec.id);
    }
  });

  /* ---------- results summary ---------- */
  const KEY_RESULTS = {
    dgtest: [['Voltage regulation', '#vreg-val', '#vreg-badge'], ['Frequency regulation', '#freg-val', '#freg-badge']],
    emergencyGen: [['Blackout to emergency power', '[name="startToPower"]', null, 's', (v) => v <= 45, '≤ 45 s (SOLAS II-1/42)']],
    seatrial: [['Mean speed (mean of means)', '#mean-speed', '#speed-result'], ['Max cylinder exhaust deviation', '#cyl-maxdev', '#cyl-result'], ['Steering gear', null, '#steering-result'], ['SFOC', '#fc-sfoc', null], ['Crash stop time', '#cs-time', null, 's']],
  };
  // modules without OK/Fail items show what they actually record instead
  const LOG_TILE = { longtrial: ['Readings', 'logged so far', () => EP.load('lt-readings', []).length], predictive: ['Log entries', 'running-hours and performance', () => EP.load('pred-hours', []).length + EP.load('pred-perf', []).length] };
  const sum = document.createElement('section');
  sum.className = 'v3-sum';
  sum.innerHTML = `
    <div class="v3-tiles">
      <div class="v3-tile"><span>Filled</span><strong data-sum="filled">—</strong><small data-sum="filled-sub"></small></div>
      ${LOG_TILE[MOD] ? `<div class="v3-tile"><span>${LOG_TILE[MOD][0]}</span><strong data-sum="log">0</strong><small>${LOG_TILE[MOD][1]}</small></div>` : ''}
      <div class="v3-tile ok"><span>OK</span><strong data-sum="ok">0</strong><small>items passed</small></div>
      <div class="v3-tile fail"><span>Fail</span><strong data-sum="fail">0</strong><small>items failed</small></div>
      <div class="v3-tile check"><span>Check</span><strong data-sum="check">0</strong><small>readings outside limits</small></div>
    </div>
    <div class="v3-sum-grid">
      <div class="v3-panel"><h2>Needs attention</h2><ul class="v3-issues" data-sum="issues"></ul></div>
      <div class="v3-panel"><h2 data-sum="gate-title">Before it can be marked complete</h2><ul class="v3-gate" data-sum="gate"></ul><div data-sum="keys"></div></div>
    </div>`;
  if (MOD === 'signoff') sum.classList.add('v3-sum-signoff');
  bar.insertAdjacentElement('afterend', sum);
  sum.addEventListener('click', (e) => {
    const a = e.target.closest('[data-goto]'); if (!a) return;
    e.preventDefault();
    const el = issueEls[+a.dataset.goto]; if (!el) return;
    const sec = secs.find((s) => s.el.contains(el)); sec?.setOpen(true, true);
    const row = el.closest('tr, .check-item, .form-group') || el;
    const y = row.getBoundingClientRect().top + scrollY - bar.offsetHeight - 90;
    scrollTo({ top: y, behavior: 'smooth' });
    row.classList.remove('v3-flash'); void row.offsetWidth; row.classList.add('v3-flash');
  });

  /* ---------- compute and paint ---------- */
  let issueEls = [];
  function compute() {
    const all = { filled: 0, total: 0, ok: 0, fail: 0, check: 0 }, issues = [];
    issueEls = [];
    secs.forEach((s) => {
      const u = s.skip ? [] : units(s.body);
      const f = u.filter((x) => x.filled).length;
      const fails = u.filter((x) => x.value === 'fail');
      const oks = u.filter((x) => /^(pass|ok|yes)$/i.test(x.value)).length;
      const checks = s.skip ? [] : visibleFailBadges(s.body);
      // failed-row highlight
      s.body.querySelectorAll('.v3-fail, .v3-check').forEach((r) => r.classList.remove('v3-fail', 'v3-check'));
      fails.forEach((x) => (x.el.closest('tr, .check-item') || x.el).classList.add('v3-fail'));
      checks.forEach((b) => b.closest('tr')?.classList.add('v3-check'));
      fails.forEach((x) => { issueEls.push(x.el); issues.push({ kind: 'fail', sec: s.letter, text: labelOf(x.el) }); });
      checks.forEach((b) => { issueEls.push(b); const why = (b.getAttribute('title') || b.nextElementSibling?.textContent || '').trim(); issues.push({ kind: 'check', sec: s.letter, text: labelOf(b) + (why ? ' — ' + why : '') }); });
      all.filled += f; all.total += u.length; all.ok += oks; all.fail += fails.length; all.check += checks.length;
      s.stats = { f, t: u.length, fail: fails.length, check: checks.length };
      const meta = [u.length ? `<span class="v3-frac${f === u.length ? ' full' : ''}">${f}/${u.length}</span>` : '', fails.length ? `<span class="v3-chip fail">${fails.length} FAIL</span>` : '', checks.length ? `<span class="v3-chip check">${checks.length} CHECK</span>` : ''].join('');
      s.head.querySelector('.v3-sec-meta').innerHTML = meta;
      const tab = bar.querySelector(`[data-tab="${s.id}"] [data-tab-meta]`);
      if (tab) { tab.className = fails.length || checks.length ? 'bad' : u.length && f === u.length ? 'full' : u.length && f ? 'part' : ''; tab.title = u.length ? `${f}/${u.length}` : ''; }
    });
    return { ...all, issues };
  }
  const KEYS = () => (KEY_RESULTS[MOD] || []).map(([label, valSel, resSel, unit, test, lim]) => {
    const vEl = valSel && document.querySelector(valSel), rEl = resSel && document.querySelector(resSel);
    const raw = vEl ? (vEl.value !== undefined && vEl.tagName !== 'DIV' && vEl.tagName !== 'SPAN' && vEl.tagName !== 'TD' ? vEl.value : vEl.textContent).trim() : '';
    const rText = rEl ? rEl.textContent.replace(/\s+/g, ' ').trim() : '';
    let ok = null;
    if (rEl?.querySelector('.badge-pass') || rEl?.classList.contains('badge-pass')) ok = true;
    if (rEl?.querySelector('.badge-fail') || rEl?.classList.contains('badge-fail')) ok = false;
    const num = parseFloat(raw);
    if (ok === null && test && isFinite(num)) ok = test(num);
    if (!raw && !rText) return null;
    if ((!raw || raw === '—') && (!rText || rText === '—')) return null;
    return { label, value: raw && raw !== '—' ? raw + (unit && isFinite(+raw) ? ' ' + unit : '') : rText.slice(0, 40), ok, lim: lim || '' };
  }).filter(Boolean);

  // radio pairs in tables become one compact segmented group (checklists already have their own)
  function segs() {
    root.querySelectorAll('label > input[type=radio]').forEach((r) => {
      const l = r.parentElement;
      if (l.classList.contains('v3-seg') || l.closest('.check-result, #ep-drawer')) return;
      l.classList.add('v3-seg'); l.parentElement.classList.add('v3-segs');
    });
  }
  function refresh() {
    segs();
    const r = compute(), status = getModuleStatus(MOD);
    const pct = r.total ? Math.round((r.filled / r.total) * 100) : 0;
    const [cls, label] = MOD === 'signoff' ? (epLocked() ? STATUS.signed : ['st-wip', 'Draft']) : STATUS[status] || STATUS.pending;
    const st = bar.querySelector('[data-v3-status]'); st.className = 'v3-status ' + cls; st.textContent = label;
    bar.querySelector('[data-v3-fill]').style.width = pct + '%';
    bar.querySelector('[data-v3-pct]').textContent = pct + '%';
    bar.querySelector('[data-v3-counts]').innerHTML = `<span class="ok">${r.ok} OK</span>${r.fail ? `<span class="fail">${r.fail} FAIL</span>` : ''}${r.check ? `<span class="check">${r.check} CHECK</span>` : ''}`;
    const done = bar.querySelector('[data-v3-act="done"]');
    if (done && MOD !== 'signoff') { done.textContent = status === 'signed' ? 'Signed' : status === 'done' ? 'Completed ✓' : 'Mark complete'; done.classList.toggle('is-done', status === 'done' || status === 'signed'); }
    sum.querySelector('[data-sum="filled"]').textContent = pct + '%';
    sum.querySelector('[data-sum="filled-sub"]').textContent = `${r.filled} of ${r.total} fields`;
    sum.querySelector('[data-sum="ok"]').textContent = r.ok;
    if (LOG_TILE[MOD]) sum.querySelector('[data-sum="log"]').textContent = LOG_TILE[MOD][2]();
    const noItems = !secs.some((s) => !s.skip && s.body.querySelector('input[type=radio]'));
    sum.classList.toggle('v3-noitems', noItems); bar.classList.toggle('v3-noitems', noItems);
    sum.querySelector('[data-sum="fail"]').textContent = r.fail;
    sum.querySelector('[data-sum="check"]').textContent = r.check;
    sum.querySelector('[data-sum="issues"]').innerHTML = r.issues.length
      ? r.issues.slice(0, 12).map((x, i) => `<li><a href="#" data-goto="${i}"><span class="v3-chip ${x.kind}">${x.kind.toUpperCase()}</span><span class="v3-sec-l">${esc(x.sec)}</span>${esc(x.text)}</a></li>`).join('') + (r.issues.length > 12 ? `<li class="more">and ${r.issues.length - 12} more, marked in red below</li>` : '')
      : `<li class="none">${r.filled ? 'No failed items and no readings outside limits.' : 'Nothing entered yet.'}</li>`;
    const gate = MOD === 'signoff' ? [] : epCompleteProblems(MOD);
    sum.querySelector('[data-sum="gate-title"]').textContent = MOD === 'signoff' ? 'Readiness of each test' : status === 'done' ? 'Completed' : status === 'signed' ? 'Signed off' : 'Before it can be marked complete';
    sum.querySelector('[data-sum="gate"]').innerHTML = MOD === 'signoff'
      ? (epLocked() ? '<li class="none">Finalised and locked. Generate the certificate or the combined report.</li>' : '') + EP_TEST_MODULES.map((m) => { const st = getModuleStatus(m); return `<li class="${st === 'done' || st === 'signed' ? 'ready' : ''}">${esc(EP_TITLES[m])}: ${{ pending: 'not started', wip: 'in progress, not ready', done: 'complete, ready to certify', signed: epLocked() ? 'signed' : 'complete, ready to certify' }[st]}</li>`; }).join('')
      : status === 'done' || status === 'signed' ? `<li class="none">${status === 'signed' ? 'Read-only. Export and print still work.' : 'Editing any field moves it back to In progress.'}</li>`
      : gate.length ? gate.map((g) => `<li>${esc(g)}</li>`).join('') : '<li class="ready">Ready: press Mark complete.</li>';
    const keys = KEYS();
    sum.querySelector('[data-sum="keys"]').innerHTML = keys.length ? `<h2 class="mt">Key results</h2><table class="v3-keys">${keys.map((k) => `<tr><td>${esc(k.label)}</td><td><strong>${esc(k.value)}</strong>${k.lim ? `<small>${esc(k.lim)}</small>` : ''}</td><td>${k.ok === true ? '<span class="v3-chip ok">PASS</span>' : k.ok === false ? '<span class="v3-chip fail">FAIL</span>' : ''}</td></tr>`).join('')}</table>` : '';
    snapshot(r, pct, gate, keys);
  }

  /* ---------- snapshot for the overview page ---------- */
  function snapshot(r, pct, gate, keys) {
    if (!IS_TEST) return;
    const k = MOD === 'dgtest' && typeof currentDG !== 'undefined' ? 'progress-dgtest-' + currentDG : 'progress-' + MOD;
    EP.save(k, { t: new Date().toISOString(), filled: r.filled, total: r.total, pct, ok: r.ok, fail: r.fail, check: r.check,
      issues: r.issues.slice(0, 8).map((x) => `${x.kind.toUpperCase()} · ${x.sec} · ${x.text}`), gate, keys,
      sections: secs.filter((s) => !s.skip).map((s) => ({ l: s.letter, n: s.name, f: s.stats.f, t: s.stats.t, bad: s.stats.fail + s.stats.check })) });
  }

  /* ---------- live updates ---------- */
  let timer;
  const later = () => { clearTimeout(timer); timer = setTimeout(refresh, 250); };
  const touch = (e) => { if (e.isTrusted && e.target.dataset) e.target.dataset.v3Touched = '1'; later(); };
  document.addEventListener('input', touch); document.addEventListener('change', touch);
  document.addEventListener('click', (e) => { if (e.target.closest('.ep button, .ep a.btn')) later(); });

  // active tab follows the scroll position
  const tabs = [...bar.querySelectorAll('[data-tab]')];
  const onScroll = () => {
    const y = bar.getBoundingClientRect().bottom + 30;
    let cur = secs[0];
    secs.forEach((s) => { if (s.el.getBoundingClientRect().top <= y) cur = s; });
    tabs.forEach((t) => t.classList.toggle('active', cur && t.dataset.tab === cur.id));
    const act = bar.querySelector('.v3-tabs .active');
    if (act && act.dataset.tab !== bar.dataset.at) { bar.dataset.at = act.dataset.tab; act.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
  };
  addEventListener('scroll', () => requestAnimationFrame(onScroll), { passive: true });

  addEventListener('load', () => {
    setTimeout(() => {
      refresh(); onScroll();
      if (drawer) setDrawer(!!store.get(DKEY, false) && innerWidth >= 1360, false);
      if (location.hash) { const s = secs.find((x) => '#' + x.id === location.hash); if (s) { s.setOpen(true, false); setTimeout(() => scrollTo({ top: s.el.getBoundingClientRect().top + scrollY - bar.offsetHeight - 70 }), 50); } }
    }, 60);
  });
})();
