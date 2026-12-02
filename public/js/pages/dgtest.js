'use strict';
buildNavbar('dgtest');
document.getElementById('vessel-strip').innerHTML = buildVesselStrip();

const STEPS = [
  { pct:0,   label:'No Load (0%)' },
  { pct:25,  label:'25% Load' },
  { pct:50,  label:'50% Load' },
  { pct:75,  label:'75% Load' },
  { pct:100, label:'100% (Full Load)' },
  { pct:110, label:'110% (Overload)' },
];

const PARALLEL = [
  'Synchronising by synchroscope — voltage match',
  'Synchronising — frequency match',
  'Synchronising — phase match (check sync lamp / scope)',
  'Breaker closed at correct synchronisation point',
  'Load sharing between two generators (50/50 at equal load)',
  'AVR cross-current compensation operative',
  'Load transfer from one generator to another without trip',
  'Blackout recovery — auto start and close of breaker',
];
const ADDL = [
  'Governor speed control response test (load step 0→50%)',
  'AVR automatic voltage regulation verified (±1% band)',
  'Droop setting verified (4–5%)',
  'Short circuit protection (overcurrent relay) tested',
  'Reverse power protection relay tested',
  'Earth fault relay tested',
  'Emergency stop (local) function tested',
  'Emergency stop (remote / bridge) function tested',
  'Transfer to shore power / blackout board tested',
  'Load shedding / preferential trip relay sequence verified',
  'Space heater (anti-condensation) tested',
  'Battery charger / starting system verified',
];

const saved = EP.load('dg-form', {});
// v2.1: megger inputs had no names, so their readings were never saved
document.querySelectorAll('#meg-form .meg-val').forEach((el, i) => { if (!el.name) el.name = 'meg_' + i; });

function renderChecklist(containerId, items, prefix) {
  document.getElementById(containerId).innerHTML = items.map((item,i) => {
    const v = saved[`${prefix}_${i}`]||'';
    return `<div class="check-item">
      <span class="check-label">${i+1}. ${item}</span>
      <div class="check-result">
        <label class="r-pass"><input type="radio" name="${prefix}_${i}" value="pass" ${v==='pass'?'checked':''}/> <span>✓ OK</span></label>
        <label class="r-fail"><input type="radio" name="${prefix}_${i}" value="fail" ${v==='fail'?'checked':''}/> <span>✗ Fail</span></label>
        <label class="r-na"><input type="radio" name="${prefix}_${i}" value="na"   ${v==='na'?'checked':''}/> <span>N/A</span></label>
      </div>
    </div>`;
  }).join('');
}
renderChecklist('parallel-list', PARALLEL, 'par');
renderChecklist('addl-list', ADDL, 'add');

// v2.1: the load table is per set; v1 always refilled it from the shared record, so set readings vanished on reload
function epUnitSaved() {
  const u = EP.load('dg-active-unit', 'dg1'), rec = EP.load('dg-form-' + u, null);
  if (rec) return rec;
  // v2.2: v1 kept one shared record; use it only for set No.1, and only before any set has its own record
  return u === 'dg1' && !['dg1', 'dg2', 'dg3'].some((x) => EP.load('dg-form-' + x, null)) ? saved : {};
}
function renderLoadTable() {
  const us = epUnitSaved();
  document.getElementById('load-body').innerHTML = STEPS.map((s,i) => {
    const p = k => us[`ls_${i}_${k}`]||'';
    return `<tr>
      <td><strong>${i+1}</strong></td>
      <td><strong style="color:var(--teal-br)">${s.pct}%</strong><br><span style="font-size:10px;color:var(--text-dim)">${s.label}</span></td>
      <td><input type="number" name="ls_${i}_dur" value="${p('dur')}" placeholder="30" data-on-input="recalc()"/></td>
      <td><input type="number" name="ls_${i}_kw"  value="${p('kw')}"  placeholder="" data-on-input="recalc()"/></td>
      <td><input type="number" name="ls_${i}_kvar" value="${p('kvar')}" placeholder="" data-on-input="recalc()"/></td>
      <td class="calc" id="kva_${i}">—</td>
      <td class="calc" id="pfc_${i}">—</td>
      <td><input type="number" name="ls_${i}_v"   value="${p('v')}"   placeholder="440" data-on-input="recalc()"/></td>
      <td><input type="number" name="ls_${i}_hz"  value="${p('hz')}"  placeholder="50"  data-on-input="recalc()"/></td>
      <td><input type="number" name="ls_${i}_rpm" value="${p('rpm')}" placeholder=""/></td>
      <td><input type="number" name="ls_${i}_exh" value="${p('exh')}" placeholder=""/></td>
      <td><input type="number" name="ls_${i}_lo"  value="${p('lo')}"  placeholder="" step="0.1"/></td>
      <td><input type="number" name="ls_${i}_cool" value="${p('cool')}" placeholder=""/></td>
      <td id="res_${i}"><span class="badge badge-pending">—</span></td>
    </tr>`;
  }).join('');
  recalc();
}
renderLoadTable();

var dgChart; // var: renderLoadTable() above draws the chart before this line runs
function recalc() {
  const kvas=[], kws=[], freqs=[], volts=[];
  STEPS.forEach((s,i) => {
    const kw  = parseFloat(document.querySelector(`[name="ls_${i}_kw"]`)?.value)||0;
    const kvar = parseFloat(document.querySelector(`[name="ls_${i}_kvar"]`)?.value)||0;
    const v   = parseFloat(document.querySelector(`[name="ls_${i}_v"]`)?.value)||0;
    const hz  = parseFloat(document.querySelector(`[name="ls_${i}_hz"]`)?.value)||0;
    const kva = kw||kvar ? Math.sqrt(kw**2+kvar**2) : 0;
    const pf  = kva ? (kw/kva) : 0;
    document.getElementById(`kva_${i}`).textContent = kva ? kva.toFixed(1) : '—';
    document.getElementById(`pfc_${i}`).textContent = pf  ? pf.toFixed(3)  : '—';
    // v2.1: a real check per step: kW near target, voltage and frequency inside the class bands
    const rKW = parseFloat(document.getElementById('rated-kw')?.value)||0;
    const rV  = parseFloat(document.getElementById('rated-v')?.value)||0;
    const rHz = parseFloat(document.getElementById('rated-hz')?.value)||0;
    const why = [];
    if (rKW && kw && s.pct > 0 && Math.abs(kw - rKW*s.pct/100) > rKW*0.05) why.push(`kW off target ${(rKW*s.pct/100).toFixed(0)}`);
    if (rV && v && Math.abs(v - rV)/rV*100 > 2.5) why.push('V outside ±2.5 %');
    if (rHz && hz && Math.abs(hz - rHz)/rHz*100 > 5) why.push('Hz outside ±5 %');
    const res = !(kw || v || hz) ? `<span class="badge badge-pending">—</span>`
      : why.length ? `<span class="badge badge-fail" title="${why.join(', ')}">CHECK</span><div style="font-size:11px;color:var(--fail);margin-top:3px">${why.join('<br>')}</div>`
      : (rKW && rV) ? `<span class="badge badge-pass">OK</span>` : `<span class="badge badge-na" title="Enter rated kW and V to check">no rated data</span>`;
    document.getElementById(`res_${i}`).innerHTML = res;
    kvas.push(kva.toFixed(1)); kws.push(kw); freqs.push(hz); volts.push(v);
  });

  // Regulation
  const nlV  = parseFloat(document.querySelector('[name="ls_0_v"]')?.value)||0;
  const flV  = parseFloat(document.querySelector('[name="ls_4_v"]')?.value)||0;
  const nlHz = parseFloat(document.querySelector('[name="ls_0_hz"]')?.value)||0;
  const flHz = parseFloat(document.querySelector('[name="ls_4_hz"]')?.value)||0;

  const vReg = (nlV && flV) ? ((nlV-flV)/flV*100) : null;
  const fReg = (nlHz && flHz) ? ((nlHz-flHz)/flHz*100) : null;

  document.getElementById('vreg-val').textContent = vReg!==null ? vReg.toFixed(2)+'%' : '—';
  document.getElementById('freg-val').textContent = fReg!==null ? fReg.toFixed(2)+'%' : '—';
  // IACS UR E13: every reading within ±2.5 % of rated voltage (v1 used ±5 %)
  const ratedV = parseFloat(document.getElementById('rated-v')?.value) || 0;
  const vOk = ratedV ? (Math.abs(nlV-ratedV)/ratedV*100 <= 2.5 && Math.abs(flV-ratedV)/ratedV*100 <= 2.5) : Math.abs(vReg) <= 5;
  document.getElementById('vreg-badge').innerHTML = vReg!==null ? passFailBadge(vOk) : '';
  document.getElementById('freg-badge').innerHTML = fReg!==null ? passFailBadge(Math.abs(fReg)<=5) : '';

  // KVA tiles
  const nlKW = parseFloat(document.querySelector('[name="ls_0_kw"]')?.value)||0;
  const nlKVAR = parseFloat(document.querySelector('[name="ls_0_kvar"]')?.value)||0;
  const flKW = parseFloat(document.querySelector('[name="ls_4_kw"]')?.value)||0;
  const flKVAR = parseFloat(document.querySelector('[name="ls_4_kvar"]')?.value)||0;
  const olKW = parseFloat(document.querySelector('[name="ls_5_kw"]')?.value)||0;
  const olKVAR = parseFloat(document.querySelector('[name="ls_5_kvar"]')?.value)||0;
  const nlKVA = Math.sqrt(nlKW**2+nlKVAR**2);
  const flKVA = Math.sqrt(flKW**2+flKVAR**2);
  const olKVA = Math.sqrt(olKW**2+olKVAR**2);
  document.getElementById('nl-kva').textContent = nlKVA ? nlKVA.toFixed(1) : '—';
  document.getElementById('fl-kva').textContent = flKVA ? flKVA.toFixed(1) : '—';
  document.getElementById('ol-kva').textContent = olKVA ? olKVA.toFixed(1) : '—';
  const rKVA = parseFloat(document.getElementById('rated-kva')?.value)||0;
  // v2.1: overload is 110 % of rated power (kW), held for the stated time
  const rKWo = parseFloat(document.getElementById('rated-kw')?.value)||0;
  document.getElementById('ol-badge').innerHTML = (olKW && rKWo) ? passFailBadge(olKW >= rKWo*1.1*0.98, olKW >= rKWo*1.1*0.98 ? '110 % reached' : 'below 110 %') : (olKVA && rKVA) ? passFailBadge(olKVA >= rKVA*1.1*0.98, '110 % kVA') : '';

  // Chart
  const labels = STEPS.map(s=>s.pct+'%');
  if (dgChart) dgChart.destroy();
  const ctx = document.getElementById('dg-chart').getContext('2d');
  dgChart = new Chart(ctx, {
    data: {
      labels,
      datasets: [
        { type:'bar',  label:'kW',  data:kws,  backgroundColor:cssVar('--g1')+'4D', borderColor:cssVar('--g1'), borderWidth:1, yAxisID:'y' },
        { type:'line', label:'V',   data:volts, borderColor:cssVar('--t-warn'), tension:.3, yAxisID:'y2', fill:false },
        { type:'line', label:'Hz',  data:freqs, borderColor:cssVar('--ok'), tension:.3, yAxisID:'y2', fill:false },
      ]
    },
    options: {
      responsive:true, interaction:{mode:'index',intersect:false},
      plugins:{ legend:{labels:{}} },
      scales:{
        y:  { grid:{}, ticks:{}, title:{display:true,text:'kW'} },
        y2: { position:'right', grid:{drawOnChartArea:false}, ticks:{}, title:{display:true,text:'V / Hz'} },
        x:  { grid:{}, ticks:{} },
      }
    }
  });
}

function updateRated() { recalc(); }

function saveDG() {
  const data = { ...saved };
  document.querySelectorAll('#load-body input, #load-body select').forEach(el => { if(el.name) data[el.name]=el.value; });
  document.querySelectorAll('input[type=radio]:checked').forEach(r => data[r.name]=r.value);
  data['dg-set'] = document.getElementById('dg-set')?.value;
  data['dg-date'] = document.getElementById('dg-date')?.value;
  data['dg-location'] = document.getElementById('dg-location')?.value;
  data['dg-remarks'] = document.getElementById('dg-remarks')?.value;
  EP.save('dg-form', data);
  toast('D.G. test data saved', 'pass');
}

function markDone() { saveDG(); setModuleStatus('dgtest','done'); toast('D.G. Test marked complete ✓','pass'); }

// ── Per-DG unit switching ──────────────────────────
let currentDG = EP.load('dg-active-unit','dg1');
let epDgLoaded = false;   // v2.2: on page open the screen is still empty; saving it first wiped the set's megger, governor and remarks
function switchDG(unit) {
  if (epDgLoaded) saveDGUnit(); // v2.1: save the open set to its own record (v1 saved it to the shared one)
  currentDG = unit;
  EP.save('dg-active-unit', unit);
  document.querySelectorAll('.dg-tab').forEach(b => {
    b.className = b.dataset.unit === unit ? 'btn btn-primary dg-tab' : 'btn btn-outline dg-tab';
  });
  const labels = { dg1:'DG No.1', dg2:'DG No.2', dg3:'DG No.3' };
  document.getElementById('dg-unit-label').textContent = `(${labels[unit]||unit})`;
  // reload saved data for this unit
  const unitSaved = epUnitSaved();
  // v2.2: clear the previous set's readings first; v1 left them on screen and the next save copied them into this set
  document.querySelectorAll('.ep input[type=radio]').forEach(r => { if (!r.closest('.ep-help')) r.checked = false; });
  ['dg-date','dg-location','dg-remarks','dg-ambient','parallel-remarks','dg-completionDt'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
  document.querySelectorAll('#gov-form [name], #meg-form [name]').forEach(el => { el.value = ''; });
  Object.entries(unitSaved).forEach(([k,v]) => {
    const el = document.getElementById(k) || document.querySelector(`[name="${k}"]`);
    if (!el) return;
    if (el.type==='radio') { const r = document.querySelector(`[name="${k}"][value="${v}"]`); if(r) r.checked=true; }
    else el.value = v;
  });
  // reload gov + megger
  const govSaved = EP.load('gov-form-'+unit, {});
  document.querySelectorAll('#gov-form [name]').forEach(el => { if(govSaved[el.name]) el.value=govSaved[el.name]; });
  const megSaved = EP.load('meg-form-'+unit, {});
  document.querySelectorAll('#meg-form [name]').forEach(el => { if(megSaved[el.name]) el.value=megSaved[el.name]; });
  renderLoadTable(); recalc();
  epDgLoaded = true;
  toast(`Switched to ${labels[unit]}`, 'info');
}
// Override saveDG to save per-unit
const _saveDG = saveDG;
function saveDGUnit() {
  const data = { ...EP.load('dg-form-'+currentDG,{}) };
  document.querySelectorAll('#load-body input, #load-body select').forEach(el => { if(el.name) data[el.name]=el.value; });
  document.querySelectorAll('input[type=radio]:checked').forEach(r => data[r.name]=r.value);
  ['dg-set','dg-date','dg-location','dg-remarks','dg-ambient','rated-kva','rated-kw','rated-v','rated-hz','rated-pf','rated-rpm','load-type','parallel-remarks','dg-completionDt'].forEach(id => {
    const el = document.getElementById(id); if(el) data[id]=el.value;
  });
  EP.save('dg-form-'+currentDG, data);
  // Gov form
  const govData = {};
  document.querySelectorAll('#gov-form [name]').forEach(el => govData[el.name]=el.value);
  EP.save('gov-form-'+currentDG, govData);
  // Meg form
  const megData = {};
  document.querySelectorAll('#meg-form [name]').forEach(el => megData[el.name]=el.value);
  EP.save('meg-form-'+currentDG, megData);
  toast('D.G. test data saved', 'pass');
}
// Rebind saveDG button
document.querySelector('[data-on-click="saveDG()"]')?.setAttribute('data-on-click','saveDGUnit()');
document.querySelector('[data-on-click="markDone()"]')?.setAttribute('data-on-click',"saveDGUnit();setModuleStatus('dgtest','done');toast('D.G. Test marked complete ✓','pass')");

// Governor recovery badges
['gov-off-rec','gov-on-rec'].forEach((id, idx) => {
  document.getElementById(id)?.addEventListener('input', function() {
    const v = parseFloat(this.value);
    const badgeId = idx===0 ? 'gov-off-badge' : 'gov-on-badge';
    document.getElementById(badgeId).innerHTML = isNaN(v) ? '—'
      : v <= 5 ? '<span class="badge badge-pass">✓ PASS ≤5 sec</span>'
               : '<span class="badge badge-fail">✗ FAIL &gt;5 sec</span>';
  });
});

// Megger auto-result
document.querySelectorAll('.meg-val').forEach(inp => {
  inp.addEventListener('input', function() {
    const v = parseFloat(this.value);
    const lim = parseFloat(this.dataset.limit);
    const res = this.closest('tr').querySelector('.meg-res');
    res.innerHTML = isNaN(v) ? '—'
      : v >= lim ? '<span class="badge badge-pass">PASS</span>'
                 : '<span class="badge badge-fail">FAIL</span>';
  });
});

// Init tab
switchDG(currentDG);

function exportDGExcel() {
  const rows = STEPS.map((s,i) => ({
    'Step': s.label,
    'kW': document.querySelector(`[name="ls_${i}_kw"]`)?.value||'',
    'kVAR': document.querySelector(`[name="ls_${i}_kvar"]`)?.value||'',
    'kVA': document.getElementById(`kva_${i}`)?.textContent||'',
    'PF': document.getElementById(`pfc_${i}`)?.textContent||'',
    'Voltage(V)': document.querySelector(`[name="ls_${i}_v"]`)?.value||'',
    'Frequency(Hz)': document.querySelector(`[name="ls_${i}_hz"]`)?.value||'',
    'RPM': document.querySelector(`[name="ls_${i}_rpm"]`)?.value||'',
    'Exhaust(°C)': document.querySelector(`[name="ls_${i}_exh"]`)?.value||'',
    'LO Press(bar)': document.querySelector(`[name="ls_${i}_lo"]`)?.value||'',
    'Coolant(°C)': document.querySelector(`[name="ls_${i}_cool"]`)?.value||'',
    'Duration(min)': document.querySelector(`[name="ls_${i}_dur"]`)?.value||'',
  }));
  exportExcel([{ name:'DG Load Test', data: rows }], `DGTest_${getProject().vesselName||'vessel'}.xlsx`);
}
