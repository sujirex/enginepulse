/* EnginePulse v2.2 dashboard: workflow counts, lifecycle diagram, team & roles, activity log, data management. Uses js/common.js. */
'use strict';
document.addEventListener('DOMContentLoaded', function () {
  const MODS = ['commissioning', 'dgtest', 'emergencyGen', 'switchboard', 'seatrial', 'longtrial', 'predictive'];
  const ROUTE = { commissioning: '/commissioning/', dgtest: '/dg-test/', emergencyGen: '/emergency-generator/', switchboard: '/switchboard/', seatrial: '/sea-trial/', longtrial: '/long-trial/', predictive: '/predictive/', signoff: '/sign-off/', project: '/project/' };
  const T = EP_TITLES;
  const filled = (v) => v != null && v !== '' && (Array.isArray(v) ? v.length > 0 : typeof v === 'object' ? Object.values(v).some((x) => x !== '' && x !== false && x != null) : true);
  const hasData = (mod) => epKeysOf(mod).some((k) => k !== 'dg-active-unit' && filled(EP.load(k, null)));
  const DG_SET = (u) => ['dg-form-' + u, 'gov-form-' + u, 'meg-form-' + u];

  // Automation: modules with saved readings but still "Pending" become "In progress"
  MODS.forEach((m) => { if (getModuleStatus(m) === 'pending' && hasData(m)) setModuleStatus(m, 'wip'); });
  const redrawLegacy = () => { if (typeof renderModules === 'function') { renderModules(); renderStats(); } };
  redrawLegacy();

  // Workflow strip and lifecycle counts
  function renderCounts() {
    const st = MODS.map(getModuleStatus), proj = getProject();
    const c = (s) => st.filter((x) => x === s).length;
    const counts = { 1: proj.vesselName ? '✓' : '—', 2: c('wip'), 3: c('done'), 4: c('done'), 5: c('signed') };
    document.querySelectorAll('[data-stage-count]').forEach((el) => { el.textContent = counts[el.dataset.stageCount]; });
    document.querySelectorAll('[data-lc-count]').forEach((el) => { el.textContent = c(el.dataset.lcCount); });
  }
  renderCounts();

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
    showUser(); renderAll(); toast('Saved', 'pass');
  });

  // Activity log
  const fmt = (t) => new Date(t).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  function renderAudit() {
    const log = EP.load('audit', []).slice().reverse();
    document.querySelector('[data-audit]').innerHTML = log.length ? log.slice(0, 200).map((e) => `<tr><td>${esc(fmt(e.t))}</td><td>${esc(e.by || '—')}${e.role ? `<br><span style="color:var(--faint)">${esc(EP_ROLES[e.role] || e.role)}</span>` : ''}</td><td>${esc(T[e.module] || e.module || '—')}</td><td>${esc(e.action)}: ${esc(e.detail)}</td></tr>`).join('')
      : '<tr><td colspan="4" style="color:var(--muted)">Nothing yet. Status changes, sign-off, resets, exports and restores appear here.</td></tr>';
  }
  document.querySelector('[data-audit-csv]').addEventListener('click', () => {
    const q = (s) => `"${String(s ?? '').replace(/"/g, '""')}"`;
    const rows = [['time', 'name', 'role', 'module', 'action', 'detail'], ...EP.load('audit', []).map((e) => [e.t, e.by, EP_ROLES[e.role] || e.role, T[e.module] || e.module, e.action, e.detail])];
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([rows.map((r) => r.map(q).join(',')).join('\n')], { type: 'text/csv' }));
    a.download = `EnginePulse_activity_${(getProject().vesselName || 'vessel').replace(/[^\w-]+/g, '_')}.csv`; document.body.appendChild(a); a.click(); a.remove();
    epAudit('export', 'activity log CSV'); renderAudit();
  });

  // ── Data management table ──
  const STATUS = { pending: ['badge-pending', 'Pending'], wip: ['badge-warn', 'In progress'], done: ['badge-pass', 'Complete'], signed: ['badge-info', 'Signed · locked'] };
  const size = (keys) => keys.reduce((a, k) => a + (localStorage.getItem('ep-' + k) || '').length, 0);
  const kb = (b) => (b < 1024 ? b + ' B' : (b / 1024).toFixed(1) + ' kB');
  function lastChange(mod) {
    const log = EP.load('audit', []);
    for (let i = log.length - 1; i >= 0; i--) if (log[i].module === mod) return fmt(log[i].t);
    return '—';
  }
  function statusOf(mod) {
    if (MODS.includes(mod)) { const s = getModuleStatus(mod); return s === 'signed' && !epLocked() ? STATUS.done : STATUS[s] || STATUS.pending; }
    if (mod === 'signoff') return epLocked() ? STATUS.signed : hasData('signoff') ? ['badge-warn', 'Draft'] : STATUS.pending;
    return getProject().vesselName ? ['badge-pass', 'Set'] : STATUS.pending;
  }
  function renderTable() {
    const locked = epLocked();
    const lk = document.querySelector('[data-dm-lock]');
    lk.textContent = locked ? 'signed and locked' : 'not locked';
    lk.className = 'badge ' + (locked ? 'badge-info' : 'badge-na');
    document.querySelector('[data-dm-rows]').innerHTML = [...MODS, 'signoff', 'project'].map((m) => {
      const keys = epKeysOf(m), [cls, label] = statusOf(m);
      const isLocked = locked && (m === 'signoff' || m === 'project' || getModuleStatus(m) === 'signed');
      const canReopen = MODS.includes(m) && getModuleStatus(m) === 'done';
      const acts = [
        `<a class="btn btn-outline" href="${ROUTE[m]}">Open</a>`,
        `<button class="btn btn-outline" type="button" data-dm-export="${m}"${keys.length ? '' : ' disabled'}>Export</button>`,
        canReopen ? `<button class="btn btn-outline" type="button" data-dm-reopen="${m}">Reopen</button>` : '',
        m !== 'project' ? `<button class="btn btn-outline dm-del" type="button" data-dm-reset="${m}"${isLocked ? ' disabled title="Locked: the surveyor unlocks the sign-off first"' : !keys.length && (!MODS.includes(m) || getModuleStatus(m) === 'pending') ? ' disabled title="Nothing saved"' : ''}>Reset…</button>` : '',
      ].join('');
      return `<tr><td><strong>${esc(T[m])}</strong></td><td><span class="badge ${cls}">${label}</span></td><td>${keys.length} record${keys.length === 1 ? "" : "s"} · ${kb(size(keys))}</td><td>${esc(lastChange(m))}</td><td><div class="acts">${acts}</div></td></tr>`;
    }).join('');
  }
  document.querySelector('[data-dm-rows]').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    if (b.dataset.dmExport) { epExportModule(b.dataset.dmExport); renderAll(); }
    else if (b.dataset.dmReopen) {
      const m = b.dataset.dmReopen;
      setModuleStatus(m, 'wip'); epAudit('reopened', 'reopened from the dashboard for corrections', m);
      toast(`${T[m]} is In progress again`, 'info'); renderAll(); redrawLegacy();
    } else if (b.dataset.dmReset) {
      const sel = document.getElementById('ep-reset-mod'); sel.value = b.dataset.dmReset; previewReset();
      document.getElementById('reset').scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => document.getElementById('ep-reset-confirm').focus({ preventScroll: true }), 350);
    }
  });

  // ── Reset ──
  const resetSel = document.getElementById('ep-reset-mod'), resetConf = document.getElementById('ep-reset-confirm'), preview = document.querySelector('[data-reset-preview]');
  function resetPlan(v) {
    if (v === '__all') return { keys: [...MODS, 'signoff', 'project'].flatMap(epKeysOf).concat(['dg-active-unit']), mods: [...MODS], label: 'all modules and project data', blocked: epLocked() && 'The record is signed and locked. The surveyor unlocks the sign-off first.' };
    if (v.startsWith('dg:')) {
      const u = v.slice(3);
      return { keys: DG_SET(u).filter((k) => localStorage.getItem('ep-' + k) != null), mods: [], dgSet: u, label: `D.G. set No.${u.slice(2)}`, blocked: epLocked() && getModuleStatus('dgtest') === 'signed' && 'D.G. Load Test is signed and locked. The surveyor unlocks the sign-off first.' };
    }
    return { keys: epKeysOf(v), mods: MODS.includes(v) ? [v] : [], label: T[v], blocked: epLocked() && (v === 'signoff' || getModuleStatus(v) === 'signed') && `${T[v]} is signed and locked. The surveyor unlocks the sign-off first.` };
  }
  function previewReset() {
    const p = resetPlan(resetSel.value);
    preview.textContent = p.blocked ? p.blocked : `Clears ${p.keys.length} saved record${p.keys.length === 1 ? '' : 's'} (${kb(size(p.keys))}) from ${p.label}.${p.mods.length ? ' Status returns to Pending.' : ''}`;
    preview.style.color = p.blocked ? 'var(--fail-ink)' : '';
  }
  resetSel.addEventListener('change', previewReset);
  document.querySelector('[data-reset]').addEventListener('click', () => {
    const v = resetSel.value, p = resetPlan(v);
    if (p.blocked) { toast(p.blocked, 'fail'); return; }
    if (resetConf.value.trim() !== 'RESET') { toast('Type RESET in the box to confirm', 'warn'); resetConf.focus(); return; }
    p.keys.forEach((k) => EP.remove(k));
    // v3: drop the progress snapshots of what was cleared so the overview and sidebar start again
    const prog = epAllKeys().filter((k) => k.startsWith('progress-'));
    prog.filter((k) => v === '__all' || (p.dgSet ? k === 'progress-dgtest-' + p.dgSet : p.mods.some((m) => k === 'progress-' + m || k.startsWith('progress-' + m + '-')))).forEach((k) => EP.remove(k));
    p.mods.forEach((m) => EP.save('status-' + m, 'pending'));
    if (p.dgSet) {
      const left = ['dg1', 'dg2', 'dg3'].some((u) => DG_SET(u).some((k) => filled(EP.load(k, null))));
      const s = getModuleStatus('dgtest');
      if (s !== 'pending') setModuleStatus('dgtest', left ? 'wip' : 'pending');
    }
    epAudit('reset', `${p.label} cleared (${p.keys.length} records)`, v === '__all' ? '' : p.dgSet ? 'dgtest' : v);
    resetConf.value = '';
    toast('Reset done', 'pass');
    setTimeout(() => location.replace(location.pathname), 600);
  });

  // ── Export and restore ──
  document.querySelector('[data-backup]').addEventListener('click', () => { exportAllData(); renderAll(); });
  document.querySelector('[data-restore]').addEventListener('change', (e) => importData(e.target.files[0], e.target));

  // ── Start a new project ──
  const newConf = document.getElementById('ep-new-confirm'), newBtn = document.querySelector('[data-new-start]');
  let archived = '';
  document.querySelector('[data-new-archive]').addEventListener('click', () => {
    archived = exportAllData(true);
    newConf.disabled = false; newBtn.disabled = false; newConf.focus();
    toast(`Archive downloaded: ${archived}. Check it is in your downloads folder.`, 'pass');
    renderAll();
  });
  newBtn.addEventListener('click', () => {
    if (!archived) { toast('Download the archive first (step 1)', 'warn'); return; }
    if (newConf.value.trim() !== 'NEW') { toast('Type NEW in the box to confirm', 'warn'); newConf.focus(); return; }
    const prev = getProject().vesselName || 'unnamed vessel';
    epAllKeys().filter((k) => k !== 'user').forEach((k) => EP.remove(k));
    epAudit('new project', `started; previous project "${prev}" archived to ${archived}`);
    toast('New project started', 'pass');
    setTimeout(() => location.replace(location.pathname), 600);
  });

  function renderAll() { renderCounts(); renderAudit(); renderTable(); previewReset(); }
  renderAll();
});
