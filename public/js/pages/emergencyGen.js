'use strict';
buildNavbar('emergencyGen');
document.getElementById('vessel-strip').innerHTML = buildVesselStrip();

// ── Pre-start items ──
const PRE_ITEMS = [
  'Fuel level in service tank checked and adequate',
  'Lube oil level in sump at correct level',
  'Coolant level in header tank correct',
  'Battery charge level checked (starting batteries)',
  'Fuel system vented and free of air',
  'Starting air pressure adequate (if air start)',
  'Engine room ventilation dampers — emergency position checked',
  'Control panel: no fault alarms present',
  'AVR (Automatic Voltage Regulator) in AUTO mode',
  'Governor in AUTO mode',
  'Electrical connections checked and tight',
  'Overcurrent / earth fault relay settings verified',
];
const prb = document.getElementById('eg-prestart-body');
PRE_ITEMS.forEach((item, i) => {
  prb.innerHTML += `<tr>
    <td>${item}</td>
    <td><input type="radio" name="pre${i}" value="pass"/></td>
    <td><input type="radio" name="pre${i}" value="fail"/></td>
    <td><input type="radio" name="pre${i}" value="na"/></td>
    <td><input type="text" placeholder="Remark"/></td>
  </tr>`;
});

// ── Safety devices ──
const SAFETY = [
  ['Overspeed trip','≤ 115% rated RPM (IACS M3.2.5)'],
  ['Low lube oil pressure trip','≤ 2.0 bar'],
  ['High coolant temp trip','≥ 95°C'],
  ['High exhaust temp alarm',"Maker's limit"],
  ['Earth fault indication','Per design'],
  ['Overcurrent trip (MCCB)','125% In'],
  ['Reverse power relay','5% rated kW'],
  ['Under voltage relay','85% rated V'],
  ['Loss of excitation relay','Per design'],
];
const sfb = document.getElementById('eg-safety-body');
SAFETY.forEach(([dev, sp]) => {
  sfb.innerHTML += `<tr>
    <td>${dev}</td><td>${sp}</td>
    <td><input type="text" placeholder="Recorded"/></td>
    <td><input type="radio" name="sf_${dev}" value="pass"/></td>
    <td><input type="radio" name="sf_${dev}" value="fail"/></td>
    <td><input type="radio" name="sf_${dev}" value="na"/></td>
    <td><input type="text" placeholder="Remark"/></td>
  </tr>`;
});

// ── Megger points ──
const MEG_POINTS = [
  ['Stator Winding (Ph-E)','≥ 1 MΩ'],
  ['Field Winding (Ph-E)','≥ 0.5 MΩ'],
  ['Main Bus Bar (Ph-E)','≥ 1 MΩ'],
  ['Main Bus Bar (Ph-Ph)','≥ 1 MΩ'],
  ['Feeder Cables to E. Switchboard','≥ 1 MΩ'],
  ['Starting Battery Circuit','≥ 0.5 MΩ'],
];
const mgb = document.getElementById('eg-megger-body');
MEG_POINTS.forEach(([pt, lim]) => {
  mgb.innerHTML += `<tr>
    <td>${pt}</td>
    <td><input type="number" placeholder="MΩ" step="0.01"/></td>
    <td style="color:var(--teal-br)">${lim}</td>
    <td>—</td>
    <td><input type="text" placeholder="Remark"/></td>
  </tr>`;
});
// Megger result badges
document.getElementById('eg-megger-body').querySelectorAll('tr').forEach(tr => {
  const inp = tr.cells[1].querySelector('input');
  const lim = parseFloat(tr.cells[2].textContent);
  if (inp) inp.addEventListener('input', () => {
    const v = parseFloat(inp.value);
    tr.cells[3].innerHTML = isNaN(v) ? '—' : v >= lim
      ? '<span class="badge badge-pass">PASS</span>'
      : '<span class="badge badge-fail">FAIL</span>';
  });
});

// ── Aux tests ──
const AUX = [
  'Manual start test performed',
  'Auto-start battery charger operation verified',
  'Emergency lighting circuits tested on E.G. supply',
  'Fire pump operation on E.G. supply verified',
  'Emergency bilge pump on E.G. supply verified',
  'GMDSS / navigation lights on E.G. supply verified',
  'Automatic transfer back to main power after restoration tested',
  'Running hour meter and gauges operational',
];
const axb = document.getElementById('eg-aux-body');
AUX.forEach((item, i) => {
  axb.innerHTML += `<tr>
    <td>${item}</td>
    <td><input type="radio" name="aux${i}" value="pass"/></td>
    <td><input type="radio" name="aux${i}" value="fail"/></td>
    <td><input type="radio" name="aux${i}" value="na"/></td>
    <td><input type="text" placeholder="Remark"/></td>
  </tr>`;
});

// ── Auto-save all forms ──
autoSaveForm('eg-particulars','eg-particulars');
autoSaveForm('eg-prestart','eg-prestart');
autoSaveForm('eg-blackout','eg-blackout');
autoSaveForm('eg-governor','eg-governor');
autoSaveForm('eg-result','eg-result');
autoSaveForm('eg-megger','eg-megger');
autoSaveForm('eg-aux','eg-aux');

// ── SOLAS badge (≤45 sec) ──
document.getElementById('stp').addEventListener('input', function() {
  const v = parseFloat(this.value);
  document.getElementById('solas-badge').innerHTML = isNaN(v) ? '—'
    : v <= 45 ? '<span class="badge badge-pass">✓ PASS ≤45 sec</span>'
               : '<span class="badge badge-fail">✗ FAIL &gt;45 sec</span>';
});

// ── Load table: auto kVA ──
const ratedKw = () => parseFloat(document.querySelector('[name="egKw"]')?.value) || 0;
const ratedPf = () => parseFloat(document.querySelector('[name="egPf"]')?.value) || 0.8;
const noLoadV  = () => parseFloat(document.querySelector('.eg-v')?.value) || 0;
const fullLoadV = () => {
  const vInputs = document.querySelectorAll('.eg-v');
  return parseFloat(vInputs[vInputs.length-2]?.value) || 0; // 100% step (index 4)
};
const noLoadHz  = () => parseFloat(document.querySelector('.eg-hz')?.value) || 0;
const fullLoadHz = () => {
  const hInputs = document.querySelectorAll('.eg-hz');
  return parseFloat(hInputs[hInputs.length-2]?.value) || 0;
};

document.querySelectorAll('.eg-kw').forEach(inp => {
  inp.addEventListener('input', () => {
    const row = inp.closest('tr');
    const kw = parseFloat(inp.value);
    const pf = parseFloat(row.querySelector('.eg-pf')?.value) || ratedPf();
    row.querySelector('.eg-kva').textContent = (!isNaN(kw) && pf) ? (kw/pf).toFixed(1) : '—';
    updateReg();
  });
});
document.querySelectorAll('.eg-pf').forEach(inp => inp.addEventListener('input', updateReg));
document.querySelectorAll('.eg-v, .eg-hz').forEach(inp => inp.addEventListener('input', updateReg));

// Target kW cells
document.querySelectorAll('.eg-tgt').forEach(td => {
  const pct = parseInt(td.dataset.pct);
  const kw = ratedKw();
  if (kw) td.textContent = (kw * pct / 100).toFixed(1);
});
document.querySelector('[name="egKw"]')?.addEventListener('input', function() {
  document.querySelectorAll('.eg-tgt').forEach(td => {
    const pct = parseInt(td.dataset.pct);
    const v = parseFloat(this.value)||0; td.textContent = v ? (v * pct / 100).toFixed(1) : '—';
  });
});

function updateReg() {
  const vInputs = [...document.querySelectorAll('.eg-v')];
  const hInputs = [...document.querySelectorAll('.eg-hz')];
  const nlV = parseFloat(vInputs[0]?.value);
  const flV = parseFloat(vInputs[4]?.value);
  const nlH = parseFloat(hInputs[0]?.value);
  const flH = parseFloat(hInputs[4]?.value);
  if (!isNaN(nlV) && !isNaN(flV) && flV) {
    const vr = ((nlV - flV) / flV * 100).toFixed(2);
    document.getElementById('eg-vr').innerHTML = `<strong>${vr}%</strong>`;
    const fr = (!isNaN(nlH) && !isNaN(flH) && flH) ? ((nlH - flH) / flH * 100).toFixed(2) : null;
    if (fr) document.getElementById('eg-fr').innerHTML = `<strong>${fr}%</strong>`;
    // IACS UR E13: emergency sets within ±3.5 % of rated voltage (v1 used ±5 %)
    const ratedV = parseFloat(document.querySelector('[name="egVoltage"]')?.value) || 0;
    const vrPass = ratedV ? (Math.abs(nlV-ratedV)/ratedV*100 <= 3.5 && Math.abs(flV-ratedV)/ratedV*100 <= 3.5) : Math.abs(parseFloat(vr)) <= 5;
    const frPass = fr ? Math.abs(parseFloat(fr)) <= 5 : true;
    epEgRows(ratedV);
    document.getElementById('eg-reg-badge').innerHTML = (vrPass && frPass)
      ? '<span class="badge badge-pass">✓ PASS</span>'
      : '<span class="badge badge-fail">✗ FAIL</span>';
  }
}

function exportEgExcel() {
  const proj = getProject();
  exportExcel([
    { name:'Pre-Start', data: [...document.querySelectorAll('#eg-prestart-body tr')].map((tr,i)=>({
        Item: PRE_ITEMS[i], Result: tr.querySelector('input:checked')?.value||'', Remarks: tr.querySelectorAll('input[type=text]')[0]?.value||''
      }))
    },
    { name:'Blackout Test', data:[{
        Date: document.querySelector('[name="blackoutDate"]')?.value||'',
        'Start-to-Power (sec)': document.querySelector('[name="startToPower"]')?.value||'',
        'Voltage at Pickup': document.querySelector('[name="pickupV"]')?.value||'',
        'Hz at Pickup': document.querySelector('[name="pickupHz"]')?.value||'',
        Observations: document.querySelector('[name="blackoutObs"]')?.value||'',
      }]
    },
    { name:'Load Test', data: [...document.querySelectorAll('#eg-load-table tbody tr')].map(tr=>{
        const cells = tr.querySelectorAll('td,input');
        return {
          Step: tr.cells[0].textContent, 'kW Target': tr.cells[1].textContent,
          'kW Actual': tr.cells[2].querySelector('input')?.value||'',
          'Voltage': tr.cells[4].querySelector('input')?.value||'',
          'Hz': tr.cells[5].querySelector('input')?.value||'',
        };
      })
    },
  ], `EmergencyGen_${proj.vesselName||'vessel'}.xlsx`);
}

// ── v2: save this page's other fields as you type (v1 dropped them on reload) ──
function epPersist(KEY, opts) {
  opts = opts || {};
  const skip = (el) => (opts.skip && el.closest(opts.skip)) || (opts.prefix && opts.prefix.test(el.name || ''));
  const all = () => [...document.querySelectorAll('.ep input, .ep select, .ep textarea')].filter((el) => el.type !== 'file' && el.type !== 'button' && !skip(el));
  const keyOf = (el, i) => el.name || el.id || (opts.anon ? '#' + i : null);
  const save = () => {
    const d = EP.load(KEY, {});
    all().forEach((el, i) => {
      const k = keyOf(el, i); if (!k) return;
      if (el.type === 'radio') { if (el.checked) d[k] = el.value; }
      else if (el.type === 'checkbox') d[k] = el.checked;
      else d[k] = el.value;
    });
    EP.save(KEY, d);
  };
  const restore = () => {
    const d = EP.load(KEY, {});
    all().forEach((el, i) => {
      const k = keyOf(el, i); if (!k || !(k in d)) return;
      if (el.type === 'radio') el.checked = el.value === d[k];
      else if (el.type === 'checkbox') el.checked = !!d[k];
      else el.value = d[k];
    });
  };
  restore();
  if (opts.after) { opts.after(); restore(); }
  if (opts.recalc) opts.recalc();
  let t; const later = () => { clearTimeout(t); t = setTimeout(save, 150); };
  document.addEventListener('input', later); document.addEventListener('change', later);
}

document.addEventListener('input', (e) => { if (e.target.closest('#eg-load-table') || /^(egKw|egVoltage|egHz)$/.test(e.target.name || '')) epEgRows(parseFloat(document.querySelector('[name="egVoltage"]')?.value) || 0); });
// v2.1: per-step check of the load table (kW near target, V within ±3.5 %, Hz within ±5 %)
function epEgRows(ratedV) {
  const rKW = parseFloat(document.querySelector('[name="egKw"]')?.value) || 0, rHz = parseFloat(document.querySelector('[name="egHz"]')?.value) || 0;
  document.querySelectorAll('#eg-load-table tbody tr').forEach((tr) => {
    const pct = parseInt(tr.querySelector('.eg-tgt')?.dataset.pct ?? '0', 10), kw = parseFloat(tr.querySelector('.eg-kw')?.value), v = parseFloat(tr.querySelector('.eg-v')?.value), hz = parseFloat(tr.querySelector('.eg-hz')?.value);
    const cell = tr.querySelector('.eg-res'); if (!cell) return;
    if (isNaN(kw) && isNaN(v) && isNaN(hz)) { cell.textContent = '—'; return; }
    const why = [];
    if (rKW && !isNaN(kw) && pct > 0 && Math.abs(kw - rKW * pct / 100) > rKW * 0.05) why.push('kW off target');
    if (ratedV && !isNaN(v) && Math.abs(v - ratedV) / ratedV * 100 > 3.5) why.push('V outside ±3.5 %');
    if (rHz && !isNaN(hz) && Math.abs(hz - rHz) / rHz * 100 > 5) why.push('Hz outside ±5 %');
    cell.innerHTML = why.length ? '<span class="badge badge-fail">CHECK</span><div style="font-size:11px;color:var(--fail)">' + why.join('<br>') + '</div>' : (rKW && ratedV) ? '<span class="badge badge-pass">OK</span>' : '<span class="badge badge-na">no rated data</span>';
  });
}
// load-step, megger and other table inputs without names are kept by position
epPersist('eg-tables', { anon: true, prefix: /./, skip: 'form' });
