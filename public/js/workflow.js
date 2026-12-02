/* ═══════════════════════════════════════════════════
   EnginePulse v2.1 — workflow, roles, audit trail, locking and field persistence.
   Loaded after each module's own script.
═══════════════════════════════════════════════════ */
'use strict';

const EP_MODULE = document.documentElement.dataset.pageKey;   // e.g. 'dgtest'
const EP_TEST_MODULES = ['commissioning', 'dgtest', 'emergencyGen', 'switchboard', 'seatrial', 'longtrial', 'predictive'];

/* ---------- what "complete" means for each module ---------- */
const EP_RULES = {
  commissioning: { result: '[name="overallResult"]', remarks: '[name="finalRemarks"]', label: 'Overall result (section G)' },
  dgtest:        { result: '[name="dg-overall"]', remarks: '#dg-remarks', label: 'Overall result for this set' },
  emergencyGen:  { result: '[name="egOverall"]', remarks: '[name="egOutstanding"]', label: 'Overall result', also: [['[name="startToPower"]', 'Start-to-power time (blackout test)']] },
  switchboard:   { result: '[name="sbOverall"]', remarks: '[name="sbOutstanding"]', label: 'Overall result' },
  seatrial:      { result: '[name="st-overall"]', remarks: '#st-remarks', label: 'Overall result' },
  longtrial:     { result: '[name="lt-result"]', remarks: '#lt-remarks', label: 'Overall result', readings: true },
  predictive:    { also: [['#cur-hours', 'Current running hours']] },
};

function epFilled(sel) {
  const els = [...document.querySelectorAll(sel)];
  if (!els.length) return true;                                  // field not on this page: do not block
  if (els[0].type === 'radio') return els.some((e) => e.checked);
  return els.some((e) => String(e.value).trim() !== '');
}
function epResultValue(sel) {
  const els = [...document.querySelectorAll(sel)];
  if (!els.length) return '';
  if (els[0].type === 'radio') return (els.find((e) => e.checked) || {}).value || '';
  return els[0].value || '';
}
function epFailCount() {
  return [...document.querySelectorAll('.ep input[type=radio][value=fail]:checked')].length
    + [...document.querySelectorAll('.ep .badge-fail')].filter((b) => b.offsetParent !== null && !b.closest('label')).length;
}

/** Problems that stop a module being marked complete (empty list = OK) */
function epCompleteProblems(mod) {
  const r = EP_RULES[mod] || {}, out = [];
  if (!epUser()) out.push('Set your name and role first (Records & data → Team & roles), so the record shows who completed it.');
  if (r.result && !epFilled(r.result)) out.push(r.label + ' is not selected.');
  (r.also || []).forEach(([sel, label]) => { if (!epFilled(sel)) out.push(label + ' is empty.'); });
  if (r.readings && !(EP.load('lt-readings', []) || []).length) out.push('No long-trial readings have been logged.');
  const fails = epFailCount(), res = r.result ? epResultValue(r.result) : '';
  if (fails && /pass|satisf/i.test(res) && r.remarks && !epFilled(r.remarks))
    out.push(`${fails} item(s) are marked FAIL but the overall result is a pass: explain them in the remarks.`);
  return out;
}

/* ---------- messages ---------- */
function epNotice(html, kind) {
  let box = document.getElementById('ep-notice');
  if (!box) {
    box = document.createElement('div'); box.id = 'ep-notice'; box.setAttribute('role', 'alert');
    const host = document.querySelector('.ep .page-header') || document.querySelector('.ep');
    host.insertAdjacentElement(host.classList.contains('page-header') ? 'afterend' : 'afterbegin', box);
  }
  box.className = 'ep-notice ' + (kind || 'warn');
  box.innerHTML = html;
  box.scrollIntoView({ block: 'center', behavior: 'smooth' });
}

/* ---------- gate "Mark complete" (runs before the click dispatcher) ---------- */
document.addEventListener('click', (e) => {
  const el = e.target.closest && e.target.closest('[data-on-click]');
  if (!el || !EP_TEST_MODULES.includes(EP_MODULE)) return;
  const expr = el.getAttribute('data-on-click');
  if (!/markDone\(|'done'/.test(expr)) return;
  if (epModuleLocked()) { e.stopImmediatePropagation(); epNotice('This module is signed off and locked. A surveyor can unlock it from <a href="/sign-off/">Surveyor Sign-off</a>.', 'fail'); return; }
  const problems = epCompleteProblems(EP_MODULE);
  if (problems.length) {
    e.stopImmediatePropagation();
    epNotice('<strong>Not marked complete yet:</strong><ul>' + problems.map((p) => '<li>' + esc(p) + '</li>').join('') + '</ul>', 'warn');
    return;
  }
  const fails = epFailCount();
  setTimeout(() => epAudit('complete', fails ? `marked complete with ${fails} failed item(s)` : 'marked complete', EP_MODULE), 0);
}, true);

/* ---------- pending → in progress on the first real edit; completed → in progress if edited ---------- */
document.addEventListener('input', (e) => {
  if (!e.isTrusted || !EP_TEST_MODULES.includes(EP_MODULE) || !e.target.closest('.ep')) return;
  const s = getModuleStatus(EP_MODULE);
  if (s === 'pending') setModuleStatus(EP_MODULE, 'wip');
  else if (s === 'done') { setModuleStatus(EP_MODULE, 'wip'); epAudit('reopened', 'edited after completion', EP_MODULE); epNotice('You changed a completed module, so it is back to <strong>In progress</strong>. Mark it complete again when you are done.', 'info'); }
}, true);

/* ---------- locking after sign-off ---------- */
function epModuleLocked() { return epLocked() && getModuleStatus(EP_MODULE) === 'signed'; }
function epApplyLock() {
  if (!epModuleLocked()) return;
  const so = EP.load('signoff', {});
  document.querySelectorAll('.ep input, .ep select, .ep textarea, .ep button').forEach((el) => {
    if (el.closest('.ep-help') || /print|export|Excel|PDF/i.test(el.getAttribute('data-on-click') || el.textContent)) return;
    el.disabled = true;
  });
  document.querySelector('.ep')?.classList.add('ep-locked');
  epNotice(`<strong>Signed off${so['so-name'] ? ' by ' + esc(so['so-name']) : ''}${so['so-date'] ? ' on ' + esc(so['so-date']) : ''}.</strong> This record is read-only. Export and print still work. A surveyor can unlock it from <a href="/sign-off/">Surveyor Sign-off</a>, giving a reason that is kept in the activity log.`, 'lock');
}

/* ---------- keep every field (v1 lost fields without a name) ---------- */
function epPersistAll() {
  if (!EP_TEST_MODULES.includes(EP_MODULE) || EP_MODULE === 'dgtest') return;
  const KEY = 'fields-' + EP_MODULE;
  const list = () => [...document.querySelectorAll('.ep input, .ep select, .ep textarea')].filter((el) => el.type !== 'file' && el.type !== 'button' && !el.closest('.ep-help'));
  const keyOf = (el, anonIndex) => (el.type === 'radio' ? (el.name ? 'r:' + el.name : null) : el.name ? 'n:' + el.name : el.id ? 'i:' + el.id : '#' + anonIndex);
  const each = (fn) => { let a = 0; list().forEach((el) => { const isAnon = !el.name && !el.id; const k = keyOf(el, isAnon ? a++ : -1); if (k) fn(el, k); }); };
  const d0 = EP.load(KEY, {});
  each((el, k) => {
    if (!(k in d0)) return;
    if (el.type === 'radio') { if (!document.querySelector(`[name="${CSS.escape(el.name)}"]:checked`)) el.checked = el.value === d0[k]; }
    else if (el.type === 'checkbox') { if (!el.checked) el.checked = !!d0[k]; }
    else if (String(el.value) === '' || el.value === el.defaultValue) el.value = d0[k];
  });
  let t;
  const save = () => {
    const d = {};
    each((el, k) => { if (el.type === 'radio') { if (el.checked) d[k] = el.value; } else if (el.type === 'checkbox') d[k] = el.checked; else if (String(el.value) !== '') d[k] = el.value; });
    EP.save(KEY, d);
  };
  document.addEventListener('input', () => { clearTimeout(t); t = setTimeout(save, 200); });
  document.addEventListener('change', () => { clearTimeout(t); t = setTimeout(save, 200); });
}

/* ---------- D.G.: save the open set as you type (v1 needed the Save button) ---------- */
function epDgAutosave() {
  if (EP_MODULE !== 'dgtest' || typeof saveDGUnit !== 'function') return;
  let t;
  document.addEventListener('input', (e) => {
    if (!e.isTrusted || !e.target.closest('.ep') || epModuleLocked()) return;
    clearTimeout(t);
    t = setTimeout(() => { const r = epToastReady; epToastReady = false; try { saveDGUnit(); } finally { epToastReady = r; } }, 400);
  });
}

/* ---------- recalculate every badge from restored values (v1 showed them only after typing) ---------- */
function epRecalcAll() {
  if (!EP_TEST_MODULES.includes(EP_MODULE)) return;   // v2.2: on the dashboard this re-saved values the browser restored after a reset
  const r = epToastReady; epToastReady = false;
  try {
    document.querySelectorAll('.ep input, .ep select, .ep textarea').forEach((el) => {
      if (el.type === 'radio' || el.type === 'checkbox' || el.type === 'file' || String(el.value) === '') return;
      el.dispatchEvent(new Event('input', { bubbles: true }));
    });
  } finally { epToastReady = r; }
}

/* ---------- who is working ---------- */
function epUserBanner() {
  if (!EP_TEST_MODULES.includes(EP_MODULE) && EP_MODULE !== 'signoff') return;
  const u = epUser();
  const tag = document.querySelector('[data-vessel-tag]');
  if (tag && u) tag.title = `${u.name} · ${EP_ROLES[u.role] || u.role}`;
  if (!u) epNotice('Entries are not attributed to anyone yet. Set your name and role under <a href="/records/#team">Records &amp; data → Team &amp; roles</a>; the activity log then records who did what.', 'info');
}

/* ---------- boot ---------- */
addEventListener('load', () => {
  epPersistAll();
  epDgAutosave();
  epRecalcAll();
  epApplyLock();
  epUserBanner();
});
