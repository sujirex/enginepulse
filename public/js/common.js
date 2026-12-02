/* ═══════════════════════════════════════════════════
   EnginePulse — Common Utilities
═══════════════════════════════════════════════════ */

'use strict';

// ── Theme ──────────────────────────────────────────
// The saved choice wins; otherwise follow the device setting.
// A small script in each page <head> applies it before first paint.
const THEME_KEY = 'enginepulse-theme';

function savedTheme() {
  try { const t = localStorage.getItem(THEME_KEY); return (t === 'light' || t === 'dark') ? t : null; } catch { return null; }
}
function systemTheme() { return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; }
function currentTheme() { return document.documentElement.getAttribute('data-theme') || savedTheme() || systemTheme(); }

function applyTheme(t, persist) {
  document.documentElement.setAttribute('data-theme', t);
  if (persist) { try { localStorage.setItem(THEME_KEY, t); } catch {} }
  const btn = document.getElementById('btn-theme');
  if (btn) {
    btn.innerHTML = t === 'dark' ? epIcon('sun') : epIcon('moon');
    btn.setAttribute('aria-label', t === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
  }
  epChartTheme();
}

function initTheme() {
  applyTheme(currentTheme(), false);
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (!savedTheme()) applyTheme(systemTheme(), false);
  });
}

// ── Brand colour tokens (for charts and canvas drawing) ──
// Read from the module wrapper: the legacy colour names are defined there
function cssVar(name) { return getComputedStyle(document.querySelector('.ep') || document.documentElement).getPropertyValue(name).trim(); }
function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

// Chart.js defaults follow the current theme; existing charts are refreshed on toggle.
function epChartTheme() {
  if (typeof Chart === 'undefined') return;
  const muted = cssVar('--muted') || '#4B5263';
  const grid = (currentTheme() === 'dark') ? 'rgba(255,255,255,0.08)' : 'rgba(10,11,18,0.08)';
  Chart.defaults.color = muted;
  Chart.defaults.borderColor = grid;
  Chart.defaults.font.family = "'Geist', system-ui, sans-serif";
  Chart.defaults.font.size = 11;
  Object.values(Chart.instances || {}).forEach(ch => {
    Object.values(ch.options.scales || {}).forEach(sc => {
      if (sc.grid) sc.grid.color = grid;
      if (sc.ticks) sc.ticks.color = muted;
      if (sc.title) sc.title.color = muted;
    });
    if (ch.options.plugins?.legend?.labels) ch.options.plugins.legend.labels.color = muted;
    ch.update('none');
  });
}

// ── Line icons (replace emoji) ─────────────────────
const EP_ICONS = {
  save:'<path d="M5 3h11l3 3v13a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z"/><path d="M8 3v5h7V3M8 21v-7h8v7"/>',
  sheet:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M4 9h16M4 15h16M10 3v18"/>',
  printer:'<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>',
  pen:'<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  file:'<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
  clipboard:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2.5h6V4M9 10h6M9 14h6M9 18h4"/>',
  trash:'<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  alert:'<path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/>',
  wrench:'<path d="M14.7 6.3a4 4 0 0 0-5.4 5.2L3 17.8V21h3.2l6.3-6.3a4 4 0 0 0 5.2-5.4l-2.6 2.6-2.8-2.8z"/>',
  zap:'<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  siren:'<path d="M7 18v-6a5 5 0 0 1 10 0v6"/><path d="M5 18h14v3H5zM12 2v2M4.2 5.2l1.4 1.4M19.8 5.2l-1.4 1.4"/>',
  plug:'<path d="M9 2v6M15 2v6M6 8h12v3a6 6 0 0 1-12 0zM12 17v5"/>',
  ship:'<path d="M3 17l2 4h14l2-4-9-3z"/><path d="M6 15V9h12v6M12 9V4M9 6h6"/>',
  timer:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/>',
  trend:'<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  book:'<path d="M4 4h6a3 3 0 0 1 3 3v14a2 2 0 0 0-2-2H4z"/><path d="M20 4h-6a3 3 0 0 0-3 3v14a2 2 0 0 1 2-2h7z"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  cog:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  nut:'<path d="M12 2l8.7 5v10L12 22l-8.7-5V7z"/><circle cx="12" cy="12" r="3.5"/>',
  hammer:'<path d="M14 6l4 4M3 21l9-9M12 4l6 6-3 3-6-6z"/>',
  crane:'<path d="M4 21V5l10-2v4M4 7h16M18 7v6M16 13h4v3h-4zM2 21h8"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon:'<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',
  close:'<path d="M6 6l12 12M18 6 6 18"/>',
};
function epIcon(name) {
  const d = EP_ICONS[name]; if (!d) return '';
  return `<span class="ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${d}</svg></span>`;
}
function hydrateIcons(root) {
  (root || document).querySelectorAll('i[data-ic]').forEach(el => { el.outerHTML = epIcon(el.dataset.ic); });
}

// ── Storage helpers ────────────────────────────────
const EP = {
  save(key, data) { localStorage.setItem('ep-' + key, JSON.stringify(data)); },
  load(key, def = null) {
    try { const v = localStorage.getItem('ep-' + key); return v ? JSON.parse(v) : def; }
    catch { return def; }
  },
  remove(key) { localStorage.removeItem('ep-' + key); },
};

// Vessel/project info
function getProject() { return EP.load('project', {}); }
function saveProject(data) { EP.save('project', data); }

// Module completion status
function getModuleStatus(mod) { return EP.load('status-' + mod, 'pending'); }
function setModuleStatus(mod, status) {
  const prev = getModuleStatus(mod);
  if (prev === status) return;
  EP.save('status-' + mod, status);
  epAudit('status', `${prev} → ${status}`, mod);
}

// ── Governance: who is working, activity log, lock ──
// Roles record who did what on this device. They are not passwords: anyone using
// this browser can change them, so they attribute work rather than secure it.
const EP_ROLES = { engineer: 'Test engineer', superintendent: "Owner's superintendent", surveyor: 'Class surveyor' };
function epUser() { const u = EP.load('user', null); return u && u.name ? u : null; }
function epAudit(action, detail, module) {
  const log = EP.load('audit', []), u = epUser();
  log.push({ t: new Date().toISOString(), action, detail: detail || '', module: module || '', by: u ? u.name : '', role: u ? u.role : '' });
  while (log.length > 1000) log.shift();
  EP.save('audit', log);
}
function epLocked() { return !!EP.load('signoff-locked'); }

// ── Page start (the app shell draws the header and sidebar) ──
function buildNavbar(activeKey) {
  hydrateIcons();
  epChartTheme();
  if (!window.__epThemeHooked) { document.addEventListener('sp:theme', epChartTheme); window.__epThemeHooked = true; }
  const p = getProject();
  const tag = document.querySelector('[data-vessel-tag]');
  if (tag && p.vesselName) { tag.textContent = p.vesselName; tag.hidden = false; }
}

// ── Inline-handler dispatcher ──
// The pages used onclick="fn(args)". A strict Content-Security-Policy forbids inline code,
// so the attributes are data-on-click / data-on-input / data-on-change and this parser runs them.
// It accepts only calls to global functions with literal or this.value / this.files[0] arguments.
function epArgs(src, el) {
  const out = []; let i = 0;
  const skip = () => { while (src[i] === ' ') i++; };
  while (i < src.length) {
    skip();
    if (i >= src.length) break;
    if (src[i] === "'" || src[i] === '"') {
      const q = src[i]; let j = i + 1, s = '';
      while (j < src.length && src[j] !== q) { s += src[j] === '\\' ? src[++j] : src[j]; j++; }
      out.push(s); i = j + 1;
    } else {
      const m = /^(\+?)(this\.value|this\.checked|this\.files\[0\]|-?\d+(?:\.\d+)?|true|false|null)/.exec(src.slice(i));
      if (!m) throw new Error('Unsupported handler argument: ' + src.slice(i));
      const k = m[2];
      let v = k === 'this.value' ? el.value : k === 'this.checked' ? el.checked : k === 'this.files[0]' ? (el.files && el.files[0])
        : k === 'true' ? true : k === 'false' ? false : k === 'null' ? null : parseFloat(k);
      if (m[1]) v = +v;
      out.push(v); i += m[0].length;
    }
    skip(); if (src[i] === ',') i++;
  }
  return out;
}
function epRun(expr, el) {
  const parts = []; let cur = '', q = null;
  for (const c of expr) {
    if (q) { if (c === q) q = null; }
    else if (c === "'" || c === '"') q = c;
    else if (c === ';') { parts.push(cur); cur = ''; continue; }
    cur += c;
  }
  parts.push(cur);
  for (const stmt of parts.map((s) => s.trim()).filter(Boolean)) {
    const m = /^([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)?)\((.*)\)$/.exec(stmt);
    if (!m) { console.error('EnginePulse: unsupported handler', stmt); continue; }
    const path = m[1].split('.');
    const fn = path.length === 2 ? (path[0] === 'window' ? window[path[1]] : null) : window[path[0]];
    if (typeof fn !== 'function') { console.error('EnginePulse: no function', m[1]); continue; }
    fn.apply(path[0] === 'window' ? window : el, epArgs(m[2], el));
  }
}
['click', 'input', 'change'].forEach((type) => {
  document.addEventListener(type, (e) => {
    const el = e.target && e.target.closest ? e.target.closest('[data-on-' + type + ']') : null;
    if (el) epRun(el.getAttribute('data-on-' + type), el);
  });
});

// ── Vessel header strip ─────────────────────────────
function buildVesselStrip() {
  const p = getProject();
  if (!p.vesselName) return '';
  const item = (k, v) => `<div><span style="color:var(--text-dim)">${k}</span> <strong>${esc(v)}</strong></div>`;
  return `<div class="vessel-strip">
    ${item('Vessel', p.vesselName || '—')}${item('IMO', p.imo || '—')}${item('Flag', p.flag || '—')}${item('Class', p.classSociety || '—')}
    ${item('Engine', `${p.engineMaker || '—'} ${p.engineModel || ''}`)}${item('MCR', `${p.mcr || '—'} kW @ ${p.ratedRpm || '—'} RPM`)}
  </div>`;
}

// ── Auto-save form ──────────────────────────────────
function autoSaveForm(formId, storeKey) {
  const form = document.getElementById(formId);
  if (!form) return;
  // Restore
  const saved = EP.load(storeKey, {});
  Object.entries(saved).forEach(([name, val]) => {
    const el = form.elements[name];
    if (!el) return;
    if (el.type === 'radio') { const r = form.querySelector(`[name="${name}"][value="${val}"]`); if(r) r.checked=true; }
    else if (el.type === 'checkbox') el.checked = !!val;
    else el.value = val;
  });
  // Listen
  form.addEventListener('change', () => {
    const data = {};
    new FormData(form).forEach((v, k) => { data[k] = v; });
    // Also capture checkboxes that are unchecked (not in FormData)
    form.querySelectorAll('input[type=checkbox]').forEach(cb => { if (!cb.checked) data[cb.name] = false; });
    EP.save(storeKey, data);
  });
  form.addEventListener('input', () => form.dispatchEvent(new Event('change')));
}

// ── Number helpers ──────────────────────────────────
function n(val, dec = 2) {
  const v = parseFloat(val);
  return isNaN(v) ? '—' : v.toFixed(dec);
}
function pct(a, b, dec = 1) {
  const va = parseFloat(a), vb = parseFloat(b);
  if (!va || !vb) return '—';
  return (((va - vb) / vb) * 100).toFixed(dec) + '%';
}
function passFailBadge(pass, label) {
  return pass
    ? `<span class="badge badge-pass">✓ ${label||'PASS'}</span>`
    : `<span class="badge badge-fail">✗ ${label||'FAIL'}</span>`;
}
function resultBadge(val, limit, higher='fail') {
  if (val === null || val === undefined || val === '' || isNaN(parseFloat(val))) return '<span class="badge badge-na">—</span>';
  const v = parseFloat(val), l = parseFloat(limit);
  const pass = higher === 'fail' ? v <= l : v >= l;
  return passFailBadge(pass);
}

// ── Date/time helpers ───────────────────────────────
function nowISO() { return new Date().toISOString().slice(0,16); }
function fmtDatetime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleString('en-IN', { dateStyle:'medium', timeStyle:'short' });
}

// ── Table data helpers ──────────────────────────────
function tableToArray(tableId) {
  const rows = [];
  const tbl = document.getElementById(tableId);
  if (!tbl) return rows;
  tbl.querySelectorAll('tbody tr').forEach(tr => {
    const row = {};
    tr.querySelectorAll('td').forEach((td, i) => {
      const inp = td.querySelector('input,select');
      const hdr = tbl.querySelectorAll('thead th')[i];
      const key = hdr ? (hdr.dataset.key || hdr.textContent.trim().toLowerCase().replace(/\s+/g,'_')) : `col${i}`;
      row[key] = inp ? inp.value : td.textContent.trim();
    });
    rows.push(row);
  });
  return rows;
}

// ── Excel export (SheetJS) ──────────────────────────
function exportExcel(sheets, filename) {
  if (typeof XLSX === 'undefined') { alert('SheetJS not loaded'); return; }
  const wb = XLSX.utils.book_new();
  sheets.forEach(({ name, data }) => {
    const ws = XLSX.utils.json_to_sheet(data);
    XLSX.utils.book_append_sheet(wb, ws, name.slice(0,31));
  });
  XLSX.writeFile(wb, filename);
}

// ── PDF export (jsPDF) ──────────────────────────────
function exportPDF(elementId, filename) {
  if (typeof html2canvas === 'undefined' || typeof jspdf === 'undefined') {
    alert('PDF library not loaded. Please check internet connection.');
    return;
  }
  const el = document.getElementById(elementId);
  html2canvas(el, { scale: 2, useCORS: true }).then(canvas => {
    const { jsPDF } = jspdf;
    const pdf = new jsPDF('p', 'mm', 'a4');
    const w = pdf.internal.pageSize.getWidth();
    const h = (canvas.height * w) / canvas.width;
    let pos = 0;
    const pageH = pdf.internal.pageSize.getHeight();
    pdf.addImage(canvas, 'PNG', 0, 0, w, h);
    let remaining = h - pageH;
    while (remaining > 0) {
      pos += pageH;
      pdf.addPage();
      pdf.addImage(canvas, 'PNG', 0, -pos, w, h);
      remaining -= pageH;
    }
    pdf.save(filename);
  });
}

// ── Print ───────────────────────────────────────────
function printSection(id) {
  const el = document.getElementById(id);
  if (!el) return;
  const clone = el.cloneNode(true);
  const win = window.open('', '_blank');
  win.document.write(`<!DOCTYPE html><html><head>
    <style>
      body{font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;font-size:12px;color:#000;background:#fff;padding:20px}
      table{width:100%;border-collapse:collapse}th,td{padding:6px 8px;border:1px solid #ccc;font-size:11px}
      th{background:#F3F4F8;font-weight:600} .no-print{display:none}
    </style></head><body>${clone.innerHTML}</body></html>`);
  win.document.close();
  win.print();
}

// ── Toast ────────────────────────────────────────────
// Pages restore and re-save their data while loading; keep that quiet
let epToastReady = false;
addEventListener('load', () => setTimeout(() => { epToastReady = true; }, 400));
function toast(msg, type = 'info') {
  if (!epToastReady) return;
  const colors = { info:'var(--action)', pass:'var(--pass)', fail:'var(--fail)', warn:'var(--warn)' };
  let box = document.getElementById('ep-toasts');
  if (!box) {
    box = document.createElement('div'); box.id = 'ep-toasts'; box.setAttribute('role', 'status'); box.setAttribute('aria-live', 'polite');
    box.style.cssText = 'position:fixed;bottom:24px;right:24px;z-index:9999;display:flex;flex-direction:column;gap:8px;align-items:flex-end;pointer-events:none';
    document.body.appendChild(box);
  }
  const el = document.createElement('div');
  el.style.cssText = `padding:10px 16px;border-radius:14px;font-size:13px;font-weight:500;background:var(--card);border:1px solid ${colors[type]||'var(--border)'};color:${colors[type]||'var(--ink)'};box-shadow:var(--shadow);max-width:320px;`;
  el.textContent = msg;
  box.appendChild(el);
  while (box.children.length > 3) box.firstChild.remove();
  setTimeout(() => el.remove(), 3500);
}

// ── JSON Backup / Restore (v2.2) ───────────────────
// Which stored records belong to which module (keys without the "ep-" prefix; "x-" = prefix).
const EP_DATA = {
  commissioning: ['comm-form', 'fields-commissioning'],
  dgtest: ['dg-form', 'gov-form-', 'meg-form-', 'dg-active-unit'],
  emergencyGen: ['eg-', 'fields-emergencyGen'],
  switchboard: ['sb-', 'fields-switchboard'],
  seatrial: ['st-', 'fields-seatrial'],
  longtrial: ['lt-', 'fields-longtrial'],
  predictive: ['pred-', 'fields-predictive'],
  signoff: ['signoff'],
  project: ['project'],
};
const EP_TITLES = { commissioning: 'Commissioning', dgtest: 'D.G. Load Test', emergencyGen: 'Emergency Generator', switchboard: 'Main Switchboard', seatrial: 'Sea Trial', longtrial: 'Long Trial', predictive: 'Predictive', signoff: 'Surveyor Sign-off', project: 'Project', all: 'Full backup' };
function epAllKeys() {
  const out = [];
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith('ep-')) out.push(k.slice(3)); }
  return out;
}
/** Records of one module (without "ep-"); the sign-off lock flag is governed separately and never included */
function epKeysOf(mod) {
  const pre = EP_DATA[mod] || [];
  return epAllKeys().filter((k) => k !== 'signoff-locked' && pre.some((p) => k === p || (p.endsWith('-') && k.startsWith(p)) || k.startsWith(p + '-')));
}
function epDownload(obj, filename) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' }));
  a.download = filename; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function epFileName(scope) {
  const v = (getProject().vesselName || 'vessel').replace(/[^\w-]+/g, '_');
  const d = new Date(), p = (x) => String(x).padStart(2, '0');
  return `EnginePulse_${v}_${scope}_${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}.json`;
}
function epPack(scope, keys) {
  const u = epUser(), data = {};
  keys.forEach((k) => { const raw = localStorage.getItem('ep-' + k); try { data['ep-' + k] = JSON.parse(raw); } catch { data['ep-' + k] = raw; } });
  return { _meta: { app: 'EnginePulse', format: 2, scope, exported: new Date().toISOString(), vessel: getProject().vesselName || '', by: u ? u.name : '', role: u ? u.role : '', records: keys.length }, ...data };
}
function exportAllData(silent) {
  const keys = epAllKeys(), name = epFileName('full');
  epDownload(epPack('all', keys), name);
  epAudit('export', `full backup (${keys.length} records) → ${name}`);
  if (!silent) toast('Full backup downloaded', 'pass');
  return name;
}
function epExportModule(mod) {
  const keys = [...epKeysOf(mod), ...(mod in EP_DATA && mod !== 'signoff' && mod !== 'project' ? ['status-' + mod] : [])].filter((k) => localStorage.getItem('ep-' + k) != null);
  if (!keys.length) { toast(`${EP_TITLES[mod]} has no saved data`, 'warn'); return; }
  const name = epFileName(mod);
  epDownload(epPack(mod, keys), name);
  epAudit('export', `${keys.length} records → ${name}`, mod);
  toast(`${EP_TITLES[mod]} exported`, 'pass');
}

function importData(file, input) {
  if (!file) return;
  const done = () => { if (input) input.value = ''; };
  const reader = new FileReader();
  reader.onload = (e) => {
    let data;
    try { data = JSON.parse(e.target.result); } catch { toast('Restore failed: the file is not valid JSON', 'fail'); return done(); }
    if (!data || typeof data !== 'object' || Array.isArray(data)) { toast('Restore failed: not an EnginePulse backup', 'fail'); return done(); }
    const meta = data._meta || { scope: 'all' };                          // v1/v2.1 backups have no _meta: treat as full
    const entries = Object.entries(data).filter(([k]) => k.startsWith('ep-') && k !== 'ep-user');
    if ((meta.app && meta.app !== 'EnginePulse') || !entries.length || !(meta.scope === 'all' || meta.scope in EP_DATA)) { toast('Restore failed: not an EnginePulse backup', 'fail'); return done(); }
    if (epLocked()) { toast('The record is signed and locked. The surveyor unlocks the sign-off before anything is restored.', 'fail'); return done(); }
    const when = meta.exported ? new Date(meta.exported).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'unknown date';
    const from = `${meta.vessel || 'unnamed vessel'}, exported ${when}${meta.by ? ' by ' + meta.by : ''}, ${entries.length} records`;
    const full = meta.scope === 'all';
    if (!confirm(full ? `Restore the full backup (${from})?\n\nAll EnginePulse data on this device is replaced. Your name, role and theme are kept.`
                      : `Restore ${EP_TITLES[meta.scope]} (${from})?\n\nOnly the ${EP_TITLES[meta.scope]} data on this device is replaced.`)) return done();
    if (full) epAllKeys().filter((k) => k !== 'user').forEach((k) => EP.remove(k));
    else epKeysOf(meta.scope).concat(['status-' + meta.scope]).forEach((k) => EP.remove(k));
    // v2.2: always store JSON (v1 wrote text values raw, so statuses were lost on restore)
    entries.forEach(([k, v]) => { if (full || k === 'ep-status-' + meta.scope || epKeysOfName(meta.scope, k.slice(3))) localStorage.setItem(k, JSON.stringify(v)); });
    epAudit('import', `${full ? 'full backup' : 'module file'} restored: ${from}`, full ? '' : meta.scope);
    toast('Restored — reloading…', 'pass');
    setTimeout(() => location.replace(location.pathname), 900);
  };
  reader.readAsText(file);
}
/** Does a stored key name belong to a module? (guards module files from writing other modules' data) */
function epKeysOfName(mod, k) {
  return k !== 'signoff-locked' && (EP_DATA[mod] || []).some((p) => k === p || (p.endsWith('-') && k.startsWith(p)) || k.startsWith(p + '-'));
}

// ── Module status dots for dashboard ────────────────
function statusDot(status) {
  const map = {
    pending: ['badge-pending','Pending'],
    wip:     ['badge-warn','In Progress'],
    done:    ['badge-pass','Complete'],
    signed:  ['badge-done','Signed'],
  };
  const [cls, label] = map[status] || map.pending;
  return `<span class="badge ${cls}">${label}</span>`;
}
