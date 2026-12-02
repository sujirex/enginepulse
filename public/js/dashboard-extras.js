/* EnginePulse v2.1 dashboard: workflow counts, team & roles, activity log, reset. Uses js/common.js. */
'use strict';
document.addEventListener('DOMContentLoaded', function () {
  const MODS = ['commissioning', 'dgtest', 'emergencyGen', 'switchboard', 'seatrial', 'longtrial', 'predictive'];
  const TITLES = { commissioning: 'Commissioning', dgtest: 'D.G. Load Test', emergencyGen: 'Emergency Generator', switchboard: 'Main Switchboard', seatrial: 'Sea Trial', longtrial: 'Long Trial', predictive: 'Predictive', signoff: 'Surveyor Sign-off', project: 'Project' };
  const KEYS = {
    commissioning: ['comm-form', 'fields-commissioning'],
    dgtest: ['dg-form', 'gov-form-', 'meg-form-', 'dg-active-unit'],
    emergencyGen: ['eg-', 'fields-emergencyGen'],
    switchboard: ['sb-', 'fields-switchboard'],
    seatrial: ['st-', 'fields-seatrial'],
    longtrial: ['lt-', 'fields-longtrial'],
    predictive: ['pred-', 'fields-predictive'],
    signoff: ['signoff'],
  };
  const epKeys = () => Object.keys(localStorage).filter((k) => k.startsWith('ep-')).map((k) => k.slice(3));
  const keysOf = (mod) => epKeys().filter((k) => KEYS[mod].some((p) => k === p || (p.endsWith('-') && k.startsWith(p)) || k.startsWith(p + '-')));
  const hasData = (mod) => keysOf(mod).some((k) => {
    const v = EP.load(k, null);
    if (v == null || v === '') return false;
    if (Array.isArray(v)) return v.length > 0;
    if (typeof v === 'object') return Object.values(v).some((x) => x !== '' && x !== false && x != null);
    return true;
  });

  // Automation: modules with saved readings but still "Pending" become "In progress"
  MODS.forEach((m) => { if (getModuleStatus(m) === 'pending' && hasData(m)) setModuleStatus(m, 'wip'); });
  if (typeof renderModules === 'function') { renderModules(); renderStats(); }

  // Workflow counts
  const st = MODS.map(getModuleStatus), proj = getProject();
  const counts = { 1: proj.vesselName ? '✓' : '—', 2: st.filter((s) => s === 'wip').length, 3: st.filter((s) => s === 'done').length, 4: st.filter((s) => s === 'done').length, 5: st.filter((s) => s === 'signed').length };
  document.querySelectorAll('[data-stage-count]').forEach((el) => { el.textContent = counts[el.dataset.stageCount]; });

  // Team & roles
  const nameEl = document.getElementById('ep-user-name'), roleEl = document.getElementById('ep-user-role'), badge = document.querySelector('[data-user-badge]');
  const showUser = () => { const u = epUser(); if (u) { nameEl.value = u.name; roleEl.value = u.role; badge.textContent = EP_ROLES[u.role]; badge.className = 'badge badge-pass'; } };
  showUser();
  document.querySelector('[data-user-save]').addEventListener('click', () => {
    const name = nameEl.value.trim();
    if (!name) { toast('Enter your name', 'warn'); return; }
    const prev = epUser();
    EP.save('user', { name, role: roleEl.value });
    epAudit('user', prev ? `changed from ${prev.name} (${EP_ROLES[prev.role]})` : 'set', '');
    showUser(); renderAudit(); toast('Saved', 'pass');
  });

  // Activity log
  const fmt = (t) => new Date(t).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  function renderAudit() {
    const log = EP.load('audit', []).slice().reverse();
    document.querySelector('[data-audit]').innerHTML = log.length ? log.slice(0, 200).map((e) => `<tr><td>${esc(fmt(e.t))}</td><td>${esc(e.by || '—')}${e.role ? `<br><span style="color:var(--faint)">${esc(EP_ROLES[e.role] || e.role)}</span>` : ''}</td><td>${esc(TITLES[e.module] || e.module || '—')}</td><td>${esc(e.action)}: ${esc(e.detail)}</td></tr>`).join('')
      : '<tr><td colspan="4" style="color:var(--muted)">Nothing yet. Status changes, sign-off, resets and imports appear here.</td></tr>';
  }
  renderAudit();
  document.querySelector('[data-audit-csv]').addEventListener('click', () => {
    const q = (s) => `"${String(s ?? '').replace(/"/g, '""')}"`;
    const rows = [['time', 'name', 'role', 'module', 'action', 'detail'], ...EP.load('audit', []).map((e) => [e.t, e.by, EP_ROLES[e.role] || e.role, TITLES[e.module] || e.module, e.action, e.detail])];
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([rows.map((r) => r.map(q).join(',')).join('\n')], { type: 'text/csv' }));
    a.download = `EnginePulse_activity_${(proj.vesselName || 'vessel').replace(/[^\w-]+/g, '_')}.csv`; a.click(); URL.revokeObjectURL(a.href);
  });

  // Reset
  document.querySelector('[data-backup]').addEventListener('click', exportAllData);
  document.querySelector('[data-reset]').addEventListener('click', () => {
    const mod = document.getElementById('ep-reset-mod').value, conf = document.getElementById('ep-reset-confirm');
    if (conf.value.trim() !== 'RESET') { toast('Type RESET in the box to confirm', 'warn'); conf.focus(); return; }
    const targets = mod === '__all' ? [...MODS, 'signoff'] : [mod];
    const signed = targets.filter((m) => getModuleStatus(m) === 'signed');
    if (epLocked() && signed.length) { toast('Signed modules are locked. The surveyor must unlock the sign-off first.', 'fail'); return; }
    let n = 0;
    targets.forEach((m) => { keysOf(m).forEach((k) => { EP.remove(k); n++; }); if (m !== 'signoff') EP.save('status-' + m, 'pending'); });
    if (mod === '__all') { ['project', 'signoff-locked', 'dg-active-unit'].forEach((k) => EP.remove(k)); }
    epAudit('reset', `${mod === '__all' ? 'all data' : TITLES[mod]} cleared (${n} records)`, mod === '__all' ? '' : mod);
    conf.value = '';
    toast('Reset done', 'pass');
    setTimeout(() => location.reload(), 600);
  });
});
