'use strict';
buildNavbar('dashboard');

const MODULES = [
  { key:'commissioning', icon:'wrench', title:'Commissioning',       href:'/commissioning/',  desc:'Pre-start checklists, safety device trips, alarm tests, fuel changeover, first fire' },
  { key:'dgtest',        icon:'zap', title:'D.G. Load Test',      href:'/dg-test/',         desc:'Per-DG step load 0–110%, governor test, megger, voltage/freq regulation' },
  { key:'emergencyGen',  icon:'siren', title:'Emergency Generator', href:'/emergency-generator/',   desc:'Auto-start blackout test, step load, safety trips, SOLAS ≤45 sec compliance' },
  { key:'switchboard',   icon:'plug', title:'Main Switchboard',    href:'/switchboard/',    desc:'Bus-tie, preferential trip, shore connection, protection relay tests' },
  { key:'seatrial',      icon:'ship', title:'Sea Trial',           href:'/sea-trial/',       desc:'Speed trial, crash stop, cylinder temps, steering, vibration, fuel consumption' },
  { key:'longtrial',     icon:'timer', title:'Long Trial',          href:'/long-trial/',      desc:'4/8/12-hr endurance, periodic readings, live trend chart' },
  { key:'predictive',    icon:'trend', title:'Predictive',          href:'/predictive/',     desc:'Running hours, maintenance schedule, performance trends, RUL estimator' },
  { key:'signoff',       icon:'pen', title:'Surveyor Sign-off',   href:'/sign-off/',        desc:'Digital signature, witness, generate class-ready signed PDF' },
];

function renderModules() {
  const grid = document.getElementById('module-grid');
  if (!grid) return;   // v3: module tiles live on the overview page
  grid.innerHTML = MODULES.map(m => {
    const status = getModuleStatus(m.key);
    return `<a class="module-card status-${status}" href="${m.href}">
      <div class="mc-icon">${epIcon(m.icon)}</div>
      <div class="mc-title">${m.title}</div>
      <div class="mc-desc">${m.desc}</div>
      ${statusDot(status)}
    </a>`;
  }).join('');
}

function renderStats() {
  if (!document.getElementById('stats-row')) return;
  const statuses = MODULES.map(m => getModuleStatus(m.key));
  const done    = statuses.filter(s => s === 'done' || s === 'signed').length;
  const signed  = statuses.filter(s => s === 'signed').length;
  const wip     = statuses.filter(s => s === 'wip').length;
  const pending = statuses.filter(s => s === 'pending').length;
  document.getElementById('stats-row').innerHTML = `
    <div class="stat-tile"><div class="stat-label">Total Modules</div><div class="stat-value">${MODULES.length}</div></div>
    <div class="stat-tile"><div class="stat-label">Completed</div><div class="stat-value" style="color:var(--pass)">${done}</div></div>
    <div class="stat-tile"><div class="stat-label">Signed Off</div><div class="stat-value" style="color:var(--teal-br)">${signed}</div></div>
    <div class="stat-tile"><div class="stat-label">In Progress</div><div class="stat-value" style="color:var(--warn)">${wip}</div></div>
  `;
}

function saveProj() {
  if (epLocked()) { toast('Signed and locked: the project particulars are part of the signed record', 'fail'); return; }
  const form = document.getElementById('project-form');
  const data = {};
  new FormData(form).forEach((v,k) => data[k]=v);
  saveProject(data);
  epAudit('project', 'project details saved', 'project');
  document.getElementById('vessel-strip').innerHTML = buildVesselStrip();
  buildNavbar('dashboard');
  toast('Project saved', 'pass');
}

function clearProj() {
  if (epLocked()) { toast('Signed and locked: the project particulars are part of the signed record', 'fail'); return; }
  if (!confirm('Clear all project data?')) return;
  EP.remove('project');
  epAudit('reset', 'project details cleared', 'project');
  document.getElementById('project-form').reset();
  document.getElementById('vessel-strip').innerHTML = '';
  toast('Project cleared');
}

// Boot
autoSaveForm('project-form', 'project');
document.getElementById('vessel-strip').innerHTML = buildVesselStrip();
renderModules();
renderStats();
