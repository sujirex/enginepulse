'use strict';
buildNavbar('predictive');
document.getElementById('vessel-strip').innerHTML = buildVesselStrip();

let perfLog  = EP.load('pred-perf', []);
let hoursLog = EP.load('pred-hours', []);

const INTERVALS = [
  { label:'Daily Check',         hours:24,    icon:'clipboard', items:'LO level, fuel, cooling water, bilges, alarms' },
  { label:'Weekly Check',        hours:168,   icon:'calendar', items:'Filters inspection, battery check, belts/hoses, bearing lubrication' },
  { label:'250-Hour Service',    hours:250,   icon:'nut', items:'LO & filters change, injector cleaning, governor oil, V-belt tension' },
  { label:'500-Hour Service',    hours:500,   icon:'wrench', items:'Air filter, fuel filter, coolant treatment, coupling inspection' },
  { label:'1,000-Hour Major',    hours:1000,  icon:'cog', items:'Valve clearance, injector testing, T/C inspection, LO sample analysis' },
  { label:'2,000-Hour Overhaul', hours:2000,  icon:'crane', items:'Piston & liner inspection, bearing check, fuel pump overhaul' },
  { label:'4,000-Hour Overhaul', hours:4000,  icon:'hammer', items:'Top overhaul — head removal, valve seat grinding, piston ring renewal' },
  { label:'8,000-Hour Major',    hours:8000,  icon:'zap', items:'Major overhaul — crank bearing, T/C rebuild, full inspection' },
  { label:'Dry Dock (5-year)',   hours:43800, icon:'ship', items:'Underwater inspection, shaft seal, propeller, sea chests, class renewal' },
];

function updateSchedule() {
  const cur = parseFloat(document.getElementById('cur-hours')?.value)||0;
  const daily = parseFloat(document.getElementById('daily-hrs')?.value)||20;
  document.getElementById('maint-grid').innerHTML = INTERVALS.map(s => {
    // v2.1: next service is the next multiple above the current hours (v1 showed every passed interval as "Due")
    const next  = (Math.floor(cur/s.hours)+1)*s.hours;
    const rem   = next - cur;
    const done  = false;
    const days  = daily ? Math.ceil(rem/daily) : '?';
    const dueDate = new Date(Date.now() + days*86400000);
    const pct   = Math.min(100, (cur % s.hours) / s.hours * 100);
    const urgent = rem < s.hours*0.1;
    return `<div class="card" style="border-color:${urgent?'color-mix(in srgb, var(--warn) 50%, var(--border))':done?'color-mix(in srgb, var(--pass) 30%, var(--border))':'var(--border)'}">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:6px">
        <span style="font-size:18px;color:var(--action)">${epIcon(s.icon)}</span>
        ${urgent?'<span class="badge badge-warn">Due Soon</span>':done?'<span class="badge badge-pass">Due</span>':''}
      </div>
      <div style="font-size:12px;font-weight:700;margin-bottom:3px">${s.label}</div>
      <div style="font-size:10px;color:var(--text-dim);margin-bottom:8px">${s.items}</div>
      <div style="background:var(--bg-raised);border-radius:4px;height:4px;margin-bottom:6px">
        <div style="background:${urgent?'var(--warn)':'var(--teal)'};width:${pct}%;height:4px;border-radius:4px;transition:width .5s"></div>
      </div>
      <div style="font-size:11px;color:var(--text-muted)">
        Next at <strong>${next.toLocaleString()} hrs</strong> · Remaining: <strong>${rem.toLocaleString()} hrs</strong>
        ${days!=='?'?`<br>Est. date: <strong>${dueDate.toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'})}</strong>`:''}
      </div>
    </div>`;
  }).join('');

  // Forecast
  const upcoming = cur ? INTERVALS.filter(s => {
    const next = (Math.floor(cur/s.hours)+1)*s.hours;
    return (next - cur) <= s.hours * 0.15;
  }).slice(0,6) : [];
  document.getElementById('forecast-grid').innerHTML = upcoming.length
    ? upcoming.map(s=>{
        const next = (Math.floor(cur/s.hours)+1)*s.hours;
        const rem  = next-cur;
        const daily2 = daily||20;
        const dueDate2 = new Date(Date.now()+(rem/daily2)*86400000);
        return `<div class="stat-tile" style="border-color:color-mix(in srgb, var(--warn) 45%, var(--border))">
          <div class="stat-label">${epIcon(s.icon)} ${s.label}</div>
          <div class="stat-value" style="font-size:16px;color:var(--warn)">${rem.toLocaleString()} hrs</div>
          <div class="stat-sub">${dueDate2.toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'})}</div>
        </div>`;
      }).join('')
    : '<div class="callout">Enter running hours above to see upcoming maintenance events.</div>';

  calcRUL();
}

function calcRUL() {
  const cur     = parseFloat(document.getElementById('cur-hours')?.value)||0;
  const design  = parseFloat(document.getElementById('rul-design')?.value)||80000;
  const clampF  = (x) => Math.min(1, Math.max(0.5, x));   // v2.1: factors are 0.5–1.0
  const cond    = clampF(parseFloat(document.getElementById('rul-condition')?.value)||1);
  const maint   = clampF(parseFloat(document.getElementById('rul-maint')?.value)||1);
  const adjLife = design * cond * maint;
  const rul     = Math.max(0, adjLife - cur);
  const daily   = parseFloat(document.getElementById('daily-hrs')?.value)||20;
  const days    = Math.ceil(rul/daily);
  const pct     = Math.min(100,(cur/adjLife)*100);
  const el      = document.getElementById('rul-result');
  el.innerHTML  = `
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-top:10px">
      <div class="stat-tile"><div class="stat-label">Adjusted Life</div><div class="stat-value" style="font-size:18px">${adjLife.toLocaleString()}</div><div class="stat-sub">hours</div></div>
      <div class="stat-tile"><div class="stat-label">Hours Used</div><div class="stat-value" style="font-size:18px;color:var(--warn)">${cur.toLocaleString()}</div><div class="stat-sub">${pct.toFixed(1)}% of life</div></div>
      <div class="stat-tile"><div class="stat-label">RUL</div><div class="stat-value" style="font-size:18px;color:${rul<5000?'var(--fail)':'var(--pass)'}">${rul.toLocaleString()}</div><div class="stat-sub">hours remaining</div></div>
      <div class="stat-tile"><div class="stat-label">Est. Overhaul</div><div class="stat-value" style="font-size:16px">${new Date(Date.now()+days*86400000).getFullYear()}</div><div class="stat-sub">~${days.toLocaleString()} days</div></div>
    </div>
    <div style="background:var(--bg-raised);border-radius:6px;height:10px;margin-top:12px;overflow:hidden">
      <div style="background:${pct>80?'var(--fail)':pct>60?'var(--warn)':'var(--teal)'};width:${pct}%;height:10px;border-radius:6px;transition:width .5s"></div>
    </div>
    <div style="font-size:11px;color:var(--text-dim);margin-top:4px">${pct.toFixed(1)}% of adjusted useful life consumed</div>`;
}

function addHoursEntry() {
  const entry = {
    date:  new Date().toISOString().slice(0,10),
    start: parseFloat(document.getElementById('cur-hours')?.value)||0,
    stop:  0, run:0, rem:''
  };
  hoursLog.push(entry);
  EP.save('pred-hours', hoursLog);
  renderHoursLog();
}

function renderHoursLog() {
  document.getElementById('hours-log-body').innerHTML = hoursLog.map((r,i)=>`<tr>
    <td><input type="date" value="${r.date}" data-on-change="epSetHours(${i},'date',this.value)" style="width:130px"/></td>
    <td><input type="number" value="${r.start}" data-on-change="epSetHours(${i},'start',+this.value)" style="width:90px"/></td>
    <td><input type="number" value="${r.stop||''}"  data-on-change="epSetHours(${i},'stop',+this.value)" style="width:90px"/></td>
    <td style="font-family:'Roboto Mono',monospace;color:var(--teal-br)" id="hl-run-${i}">${r.run||'—'}</td>
    <td><input type="text" value="${r.rem||''}" data-on-change="epSetHours(${i},'rem',this.value)" placeholder="Remarks"/></td>
    <td class="no-print"><button data-on-click="epDelHours(${i})" style="background:none;border:none;cursor:pointer;color:var(--fail)">✕</button></td>
  </tr>`).join('');
}
function calcRun(i) {
  const run = hoursLog[i].stop - hoursLog[i].start;
  if (hoursLog[i].stop && run < 0) { toast('Stop hours are below start hours — check the entry', 'fail'); hoursLog[i].run = ''; EP.save('pred-hours', hoursLog); document.getElementById(`hl-run-${i}`).textContent = '—'; return; }
  hoursLog[i].run = hoursLog[i].stop ? run.toFixed(2) : '';
  EP.save('pred-hours', hoursLog);
  document.getElementById(`hl-run-${i}`).textContent = hoursLog[i].run;
}

function addPerfEntry() {
  const get = id => document.getElementById(id)?.value||'';
  perfLog.push({
    date:get('pt-date'), hrs:get('pt-hrs'), rpm:get('pt-rpm'), pwr:get('pt-pwr'),
    sfoc:get('pt-sfoc'), exh:get('pt-exh'), loc:get('pt-loc'), vib:get('pt-vib'), rem:get('pt-rem'),
  });
  EP.save('pred-perf', perfLog);
  renderPerfLog();
  renderPerfCharts();
  ['pt-rpm','pt-pwr','pt-sfoc','pt-exh','pt-loc','pt-vib','pt-rem'].forEach(id=>{const el=document.getElementById(id);if(el)el.value='';});
}

function renderPerfLog() {
  document.getElementById('perf-log-body').innerHTML = perfLog.map((r,i)=>`<tr>
    <td>${r.date||'—'}</td><td>${r.hrs||'—'}</td><td>${r.rpm||'—'}</td><td>${r.pwr||'—'}</td>
    <td style="color:var(--teal-br)">${r.sfoc||'—'}</td><td>${r.exh||'—'}</td>
    <td>${r.loc||'—'}</td><td>${r.vib||'—'}</td>
    <td>${r.rem||''}</td>
    <td class="no-print"><button data-on-click="epDelPerf(${i})" style="background:none;border:none;cursor:pointer;color:var(--fail)">✕</button></td>
  </tr>`).join('');
}

const charts = {};
function makeChart(id, label, color, data, labels) {
  if (charts[id]) charts[id].destroy();
  const ctx = document.getElementById(id)?.getContext('2d');
  if (!ctx) return;
  charts[id] = new Chart(ctx,{
    type:'line',
    data:{labels, datasets:[{label, data, borderColor:color, backgroundColor:color+'22', fill:true, tension:.3, pointRadius:3}]},
    options:{
      responsive:true,
      plugins:{legend:{labels:{}}},
      scales:{
        y:{grid:{},ticks:{}},
        x:{grid:{},ticks:{maxTicksLimit:8}},
      }
    }
  });
}

function renderPerfCharts() {
  if (!perfLog.length) return;
  const labels = perfLog.map(r=>r.date||r.hrs||'');
  makeChart('sfoc-chart', 'SFOC g/kWh', cssVar('--g1'), perfLog.map(r=>parseFloat(r.sfoc)||null), labels);
  makeChart('exh-chart',  'Exh Avg °C', cssVar('--t-warn'), perfLog.map(r=>parseFloat(r.exh)||null),  labels);
  makeChart('lo-chart',   'LO L/day',   cssVar('--g3'), perfLog.map(r=>parseFloat(r.loc)||null),  labels);
  makeChart('vib-chart',  'Vibration',  cssVar('--t-danger'), perfLog.map(r=>parseFloat(r.vib)||null),  labels);
}

function savePred() { EP.save('pred-perf',perfLog); EP.save('pred-hours',hoursLog); toast('Predictive data saved','pass'); }
function markDone() { savePred(); setModuleStatus('predictive','done'); toast('Predictive marked complete ✓','pass'); }

function exportPredExcel() {
  exportExcel([
    {name:'Performance Log', data:perfLog.map(r=>({Date:r.date,Hours:r.hrs,RPM:r.rpm,'kW':r.pwr,'SFOC':r.sfoc,'Exh°C':r.exh,'LO L/d':r.loc,'Vib':r.vib,Remarks:r.rem}))},
    {name:'Hours Log', data:hoursLog.map(r=>({Date:r.date,Start:r.start,Stop:r.stop,Run:r.run,Remarks:r.rem}))},
  ],`Predictive_${getProject().vesselName||'vessel'}.xlsx`);
}

// Init
renderHoursLog();
renderPerfLog();
renderPerfCharts();
updateSchedule();
document.getElementById('cur-hours')?.addEventListener('input', updateSchedule);
document.getElementById('daily-hrs')?.addEventListener('input', updateSchedule);

// Named handlers (replace the old inline statements; strict CSP allows no inline code)
function epDelPerf(i) { perfLog.splice(i, 1); EP.save('pred-perf', perfLog); renderPerfLog(); renderPerfCharts(); }
function epDelHours(i) { hoursLog.splice(i, 1); EP.save('pred-hours', hoursLog); renderHoursLog(); }
function epSetHours(i, k, v) { hoursLog[i][k] = v; if (k === 'start' || k === 'stop') calcRun(i); else EP.save('pred-hours', hoursLog); }
