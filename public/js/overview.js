/* EnginePulse v3 overview: reads statuses, progress snapshots from each module, the project and the activity log. Uses js/common.js. */
'use strict';
document.addEventListener('DOMContentLoaded', function () {
  const MODS = [
    ['commissioning', 'Commissioning', '/commissioning/', 'Tests'], ['dgtest', 'D.G. Load Test', '/dg-test/', 'Tests'],
    ['emergencyGen', 'Emergency Generator', '/emergency-generator/', 'Tests'], ['switchboard', 'Main Switchboard', '/switchboard/', 'Tests'],
    ['seatrial', 'Sea Trial', '/sea-trial/', 'Trials'], ['longtrial', 'Long Trial', '/long-trial/', 'Trials'], ['predictive', 'Predictive', '/predictive/', 'Trials'],
  ];
  const $ = (s) => document.querySelector(s);
  const proj = getProject(), user = epUser(), locked = epLocked();
  const fmt = (t) => new Date(t).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  const ago = (t) => {
    const m = Math.round((Date.now() - new Date(t)) / 60000);
    return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : fmt(t);
  };

  /* snapshots (D.G. has one per set) */
  function snap(key) {
    if (key !== 'dgtest') return EP.load('progress-' + key, null);
    const sets = ['dg1', 'dg2', 'dg3'].map((u) => [u, EP.load('progress-dgtest-' + u, null)]).filter(([, v]) => v);
    if (!sets.length) return null;
    const sum = (f) => sets.reduce((a, [, v]) => a + (v[f] || 0), 0);
    const filled = sum('filled'), total = sum('total');
    return {
      t: sets.map(([, v]) => v.t).sort().pop(), filled, total, pct: total ? Math.round((filled / total) * 100) : 0, ok: sum('ok'), fail: sum('fail'), check: sum('check'),
      issues: sets.flatMap(([u, v]) => (v.issues || []).map((i) => `DG${u.slice(2)} · ${i}`)), gate: sets.flatMap(([u, v]) => (v.gate || []).map((g) => `Set ${u.slice(2)}: ${g}`)),
      keys: sets.flatMap(([u, v]) => (v.keys || []).map((k) => ({ ...k, label: `${k.label} (DG${u.slice(2)})` }))), sets: sets.map(([u, v]) => `DG${u.slice(2)} ${v.pct}%`),
    };
  }
  const rows = MODS.map(([key, title, href, group]) => {
    const status = getModuleStatus(key), s = snap(key);
    const pct = status === 'done' || status === 'signed' ? 100 : status === 'pending' ? 0 : Math.min(s ? s.pct : 0, 99);
    return { key, title, href, group, status: status === 'signed' && !locked ? 'done' : status, s, pct, fillPct: status === 'pending' ? 0 : s ? s.pct : status === 'done' || status === 'signed' ? 100 : 0 };
  });

  /* heading */
  if (proj.vesselName) {
    $('[data-ov-vessel]').textContent = proj.vesselName;
    const bits = [proj.imo && 'IMO ' + proj.imo, proj.classSociety, proj.yard || proj.builder, proj.surveyType, proj.engineMaker && `${proj.engineMaker} ${proj.engineModel || ''}`.trim(), proj.mcr && `${proj.mcr} kW MCR`].filter(Boolean);
    $('[data-ov-sub]').textContent = bits.join(' · ') || 'Particulars partly filled: complete them on Project set-up.';
  }
  const overall = Math.round(rows.reduce((a, r) => a + r.pct, 0) / rows.length);
  $('[data-ov-pct]').textContent = overall + '%';
  $('[data-ov-ring]').setAttribute('stroke-dasharray', `${overall} 100`);
  $('[data-ov-ring]').style.opacity = overall ? '1' : '0';

  /* KPIs */
  const done = rows.filter((r) => r.status === 'done' || r.status === 'signed').length, signed = rows.filter((r) => r.status === 'signed').length;
  const fails = rows.reduce((a, r) => a + (r.s?.fail || 0), 0), checks = rows.reduce((a, r) => a + (r.s?.check || 0), 0);
  $('[data-kpi="done"]').textContent = `${done} / ${rows.length}`;
  $('[data-kpi="signed"]').textContent = signed;
  $('[data-kpi="lock"]').textContent = locked ? 'finalised and locked' : 'not finalised';
  const kf = $('[data-kpi="fail"]'), kc = $('[data-kpi="check"]');
  kf.textContent = fails; kc.textContent = checks;
  if (!fails) kf.setAttribute('data-zero', ''); if (!checks) kc.setAttribute('data-zero', '');

  /* module table */
  const ST = { pending: ['Pending', 'st-pending'], wip: ['In progress', 'st-wip'], done: ['Complete', 'st-done'], signed: ['Signed', 'st-signed'] };
  $('[data-ov-rows]').innerHTML = rows.map((r) => {
    const [label, cls] = ST[r.status] || ST.pending, s = r.s;
    const sub = r.status === 'pending' ? (s ? `${s.total} fields · not started` : 'not started') : r.key === 'dgtest' && s?.sets ? s.sets.join(' · ') : s ? `${s.filled} of ${s.total} fields` : 'not opened on this device';
    const n = (v, c) => `<td class="num ${c}${v ? '' : ' z'}">${v || 0}</td>`;
    return `<tr><td class="ov-mod"><a href="${r.href}">${esc(r.title)}</a><small>${esc(sub)}</small></td>
      <td><span class="ov-st ${cls}">${label}</span></td>
      <td class="w-prog"><div class="ov-bar" title="${s ? `${s.filled} of ${s.total} fields filled` : 'Open the module to measure progress'}"><div class="track"><div class="fill ${r.status}" style="width:${r.fillPct}%"></div></div><b>${r.fillPct}%</b></div></td>
      ${n(s?.ok, 'ok')}${n(s?.fail, 'fail')}${n(s?.check, 'check')}<td class="ov-whentd"><span class="ov-when">${s ? esc(ago(s.t)) : '—'}</span></td></tr>`;
  }).join('');

  /* next steps */
  const next = [];
  const add = (cls, html, small) => next.push(`<li class="${cls}"><div>${html}${small ? `<small>${esc(small)}</small>` : ''}</div></li>`);
  if (!user) add('', '<a href="/records/#team">Set your name and role</a>', 'Mark complete and sign-off are refused until the record shows who did the work.');
  if (!proj.vesselName) add('', '<a href="/project/">Fill in Project set-up</a>', 'Rated kW, voltage and frequency set the targets and limit checks in every module.');
  rows.filter((r) => r.status === 'wip').forEach((r) => {
    const g = r.s?.gate?.filter((x) => !/name and role/.test(x)) || [];
    const bad = (r.s?.fail || 0) + (r.s?.check || 0);
    if (bad) add('bad', `<a href="${r.href}">${esc(r.title)}: ${r.s.fail ? r.s.fail + ' failed' : ''}${r.s.fail && r.s.check ? ', ' : ''}${r.s.check ? r.s.check + ' outside limits' : ''}</a>`, (r.s.issues || [])[0] || '');
    if (g.length) add('warn', `<a href="${r.href}">${esc(r.title)}: finish to mark complete</a>`, g.slice(0, 2).join(' · '));
    else if (!bad) add('warn', `<a href="${r.href}">${esc(r.title)}: ready to mark complete</a>`, r.s ? `${r.s.pct}% of fields filled` : 'Open it to check');
  });
  const firstPending = rows.find((r) => r.status === 'pending');
  if (firstPending) add('', `<a href="${firstPending.href}">Start ${esc(firstPending.title)}</a>`, `${rows.filter((r) => r.status === 'pending').length} module(s) not started`);
  if (done && !locked) add(done === rows.length ? 'good' : '', '<a href="/sign-off/">Surveyor sign-off</a>', `${done} module(s) complete and ready to certify. The class surveyor selects, signs and finalises.`);
  if (locked) add('good', '<a href="/sign-off/">Download the signed certificate and combined report</a>', 'Signed and locked. Export a full backup from Records & data to archive it.');
  $('[data-ov-next]').innerHTML = next.slice(0, 7).join('') || '<li class="good">Nothing outstanding.</li>';

  /* key results */
  const keys = rows.flatMap((r) => (r.s?.keys || []).map((k) => ({ ...k, mod: r.title, href: r.href }))).filter((k) => k.value && k.value !== '—');
  $('[data-ov-keys]').innerHTML = keys.length
    ? `<table class="ov-keys">${keys.map((k) => `<tr><td>${esc(k.label)}<small>${esc(k.mod)}${k.lim ? ' · ' + esc(k.lim) : ''}</small></td><td><a href="${k.href}"><strong>${esc(k.value)}</strong></a></td><td>${k.ok === true ? '<span class="v3-chip ok">PASS</span>' : k.ok === false ? '<span class="v3-chip fail">FAIL</span>' : ''}</td></tr>`).join('')}</table>`
    : '<p class="ov-empty">Regulation, blackout-to-power, speed, exhaust deviation, steering and SFOC appear here as they are entered in the D.G., Emergency Generator and Sea Trial modules.</p>';

  /* activity */
  const T = typeof EP_TITLES !== 'undefined' ? EP_TITLES : {};
  const log = EP.load('audit', []).slice(-7).reverse();
  $('[data-ov-feed]').innerHTML = log.length ? log.map((e) => `<li><time>${esc(ago(e.t))}</time><div><b>${esc(e.by || 'Unattributed')}</b> <span>${esc(e.action)}${e.module ? ' · ' + esc(T[e.module] || e.module) : ''}${e.detail ? ': ' + esc(e.detail) : ''}</span></div></li>`).join('')
    : '<li><time>—</time><span>Nothing recorded yet.</span></li>';

  if (typeof buildNavbar === 'function') buildNavbar('dashboard');
});
