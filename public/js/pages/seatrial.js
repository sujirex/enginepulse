'use strict';
buildNavbar('seatrial');
document.getElementById('vessel-strip').innerHTML = buildVesselStrip();

const MANEUVER = [
  'Ahead — Dead slow, Slow, Half, Full ordered and verified',
  'Astern — Dead slow, Slow, Half, Full ordered and verified',
  'Bridge control of engine verified (all telegraph positions)',
  'Engine room manual control verified',
  'Steering gear — 35° one side to 30° the other side in ≤ 28 s (SOLAS II-1/29)',
  'Emergency steering from steering gear room verified',
  'Anchor drop and recovery test',
  'Bow thruster (if fitted) — full port and starboard thrust',
  'Stern thruster (if fitted) — full port and starboard thrust',
  'Stabilisers (if fitted) — deployed and retracted',
];

// Speed table
function renderSpeedTable() {
  const saved = EP.load('st-speed', []);
  const tbody = document.getElementById('speed-body');
  const RUNS = 6;
  tbody.innerHTML = '';
  for (let i=0; i<RUNS; i++) {
    const r = saved[i]||{};
    const dir = i%2===0 ? 'North/Port' : 'South/Stbd';
    tbody.innerHTML += `<tr>
      <td><strong>${i+1}</strong></td>
      <td><input type="text" name="sp_dir_${i}" value="${r.dir||dir}" style="width:100px"/></td>
      <td><input type="text" name="sp_time_${i}" value="${r.time||''}" placeholder="10:30" data-on-input="calcMeanSpeed()"/></td>
      <td><input type="number" name="sp_dist_${i}" value="${r.dist||1}" step="0.001" data-on-input="calcMeanSpeed()"/></td>
      <td style="color:var(--teal-br);font-family:'Roboto Mono',monospace;font-weight:600" id="sp_spd_${i}">—</td>
      <td><input type="number" name="sp_rpm_${i}" value="${r.rpm||''}"/></td>
      <td><input type="number" name="sp_pwr_${i}" value="${r.pwr||''}"/></td>
      <td><input type="text" name="sp_rem_${i}" value="${r.rem||''}" placeholder=""/></td>
    </tr>`;
  }
}

function timeToMin(t) {
  if (!t) return null;
  const parts = t.split(':');
  if (parts.length===2) return parseInt(parts[0])+(parseInt(parts[1])/60);
  return parseFloat(t)||null;
}

function calcMeanSpeed() {
  const speeds = [];
  for (let i=0; i<6; i++) {
    const time = document.querySelector(`[name="sp_time_${i}"]`)?.value;
    const dist = parseFloat(document.querySelector(`[name="sp_dist_${i}"]`)?.value)||1;
    const mins = timeToMin(time);
    if (mins) {
      const spd = (dist/mins)*60;
      document.getElementById(`sp_spd_${i}`).textContent = spd.toFixed(2);
      speeds.push(spd);
    } else { document.getElementById(`sp_spd_${i}`).textContent = '—'; }
  }
  // v2.1: mean of means of consecutive runs (alternating directions) cancels the current; v1 used a plain average
  let mm = speeds.slice(); while (mm.length > 1) mm = mm.slice(1).map((x, k) => (x + mm[k]) / 2);
  const mean = speeds.length ? mm[0] : null;
  document.getElementById('mean-speed').textContent = mean ? mean.toFixed(2) : '—';
  const contract = parseFloat(document.getElementById('contract-speed')?.value)||0;
  if (mean && contract) {
    const pass = mean >= contract;
    document.getElementById('speed-result').innerHTML = passFailBadge(pass, mean.toFixed(2)+' kn');
  }
}
document.getElementById('contract-speed')?.addEventListener('input', calcMeanSpeed);
document.getElementById('fc-duration')?.addEventListener('input', calcSFOC);

// Performance table RPM steps
function renderPerfTable() {
  const saved = EP.load('st-perf', []);
  const proj = getProject();
  const mcr = parseFloat(proj.mcr)||0;
  const ratedRpm = parseFloat(proj.ratedRpm)||0;
  const STEPS = [50,60,70,75,80,85,90,95,100];
  document.getElementById('perf-body').innerHTML = STEPS.map((pct,i) => {
    const r = saved[i]||{};
    const rpm = ratedRpm ? (ratedRpm*Math.cbrt(pct/100)).toFixed(0) : '';
    return `<tr>
      <td><input type="number" name="pf_rpm_${i}" value="${r.rpm||rpm}" data-on-input="calcSFOCRow(${i})"/></td>
      <td style="color:var(--text-muted)">${pct}%</td>
      <td><input type="number" name="pf_pwr_${i}" value="${r.pwr||''}" data-on-input="calcSFOCRow(${i})"/></td>
      <td><input type="number" name="pf_spd_${i}" value="${r.spd||''}" step="0.1"/></td>
      <td><input type="number" name="pf_fuel_${i}" value="${r.fuel||''}" step="0.1" data-on-input="calcSFOCRow(${i})"/></td>
      <td style="color:var(--teal-br);font-family:'Roboto Mono',monospace;font-weight:600" id="sfoc_${i}">—</td>
      <td><input type="number" name="pf_msfoc_${i}" value="${r.msfoc||''}" placeholder="Maker" step="0.1" style="color:var(--warn);font-weight:600"/></td>
      <td><input type="number" name="pf_tcin_${i}"  value="${r.tcin||''}"/></td>
      <td><input type="number" name="pf_tcout_${i}" value="${r.tcout||''}"/></td>
      <td><input type="number" name="pf_exh_${i}"   value="${r.exh||''}"/></td>
      <td><input type="number" name="pf_ca_${i}"    value="${r.ca||''}" step="0.01"/></td>
      <td><input type="number" name="pf_lo_${i}"    value="${r.lo||''}" step="0.1"/></td>
      <td><input type="number" name="pf_lot_${i}"   value="${r.lot||''}"/></td>
      <td><input type="number" name="pf_cool_${i}"  value="${r.cool||''}"/></td>
      <td><input type="text"  name="pf_rem_${i}"   value="${r.rem||''}"/></td>
    </tr>`;
  }).join('');
}

function calcSFOCRow(i) {
  const pwr  = parseFloat(document.querySelector(`[name="pf_pwr_${i}"]`)?.value)||0;
  const fuel = parseFloat(document.querySelector(`[name="pf_fuel_${i}"]`)?.value)||0;
  const el   = document.getElementById(`sfoc_${i}`);
  if (pwr && fuel) { el.textContent = (fuel*1000/pwr).toFixed(1); }
  else el.textContent = '—';
}

function calcSFOC() {
  const dur  = parseFloat(document.getElementById('fc-duration')?.value)||0;
  const fuel = parseFloat(document.getElementById('fc-fuel')?.value)||0;  // tonnes
  const pwr  = parseFloat(document.getElementById('fc-power')?.value)||0;
  if (dur && fuel && pwr) {
    const sfoc = (fuel*1e6)/(pwr*dur);
    document.getElementById('fc-sfoc').value = sfoc.toFixed(1);
  }
}

function renderChecklist(id, items, prefix) {
  const saved = EP.load('st-form',{});
  document.getElementById(id).innerHTML = items.map((item,i)=>{
    const v=saved[`${prefix}_${i}`]||'';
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

renderSpeedTable();
renderPerfTable();
renderChecklist('maneuver-list', MANEUVER, 'mv');

// ── Cylinder Exhaust Table ──────────────────────────
function renderCylTable() {
  const n = parseInt(document.getElementById('cyl-count').value)||6;
  const hdr = document.getElementById('cyl-header');
  const row = document.getElementById('cyl-row');
  hdr.innerHTML = '<th>Cyl No.</th>' + Array.from({length:n},(_,i)=>`<th>Cyl ${i+1}</th>`).join('');
  row.innerHTML = '<td style="font-weight:600;color:var(--teal-br)">Exh Temp (°C)</td>' +
    Array.from({length:n},(_,i)=>`<td><input type="number" class="cyl-temp" id="cyl-t${i}" placeholder="°C" data-on-input="calcCylStats()"/></td>`).join('');
}
function calcCylStats() {
  const n = parseInt(document.getElementById('cyl-count').value)||6;
  const vals = Array.from({length:n},(_,i)=>parseFloat(document.getElementById(`cyl-t${i}`)?.value)).filter(v=>!isNaN(v));
  if (!vals.length) return;
  const mean = vals.reduce((a,b)=>a+b,0)/vals.length;
  const maxDev = Math.max(...vals.map(v=>Math.abs(v-mean)));
  const limit = parseFloat(document.getElementById('cyl-dev-limit').value)||30;
  document.getElementById('cyl-mean').textContent = mean.toFixed(1) + ' °C';
  document.getElementById('cyl-maxdev').textContent = maxDev.toFixed(1) + ' °C';
  document.getElementById('cyl-result').innerHTML = maxDev <= limit
    ? '<span class="badge badge-pass">✓ BALANCED</span>'
    : '<span class="badge badge-fail">✗ UNBALANCED</span>';
}
document.getElementById('cyl-count').addEventListener('change', renderCylTable);
document.getElementById('cyl-dev-limit').addEventListener('input', calcCylStats);
renderCylTable();

// ── Steering gear auto-result ───────────────────────
document.querySelector('[name="stHardOver"]')?.addEventListener('input', function() {
  const v = parseFloat(this.value);
  document.getElementById('steering-result').innerHTML = isNaN(v) ? '—'
    : v <= 28 ? '<span class="badge badge-pass">✓ PASS ≤28 sec</span>'
              : '<span class="badge badge-fail">✗ FAIL &gt;28 sec</span>';
});
autoSaveForm('steering-form','st-steering');
autoSaveForm('vibration-form','st-vibration');

// ── Vibration table ─────────────────────────────────
const VIB_LOCATIONS = [
  ['Bridge / Wheelhouse (crew)','4'],
  ['Accommodation (crew)','4'],
  ['Engine Control Room','6'],
  ['Main Engine top platform','6'],
  ['Stern area (above propeller)','6'],
  ['Bow thruster room (if fitted)','6'],
];
const vibb = document.getElementById('vib-body');
VIB_LOCATIONS.forEach(([loc, lim]) => {
  vibb.innerHTML += `<tr>
    <td>${loc}</td>
    <td><input type="number" class="vib-val" placeholder="mm/s" step="0.01" data-limit="${lim}"/></td>
    <td><input type="number" class="vib-val" placeholder="mm/s" step="0.01" data-limit="${lim}"/></td>
    <td><input type="number" class="vib-val" placeholder="mm/s" step="0.01" data-limit="${lim}"/></td>
    <td style="color:var(--teal-br)">≤ ${lim} mm/s</td>
    <td class="vib-res">—</td>
  </tr>`;
});
document.querySelectorAll('.vib-val').forEach(inp => {
  inp.addEventListener('input', () => {
    const row = inp.closest('tr');
    const vals = [...row.querySelectorAll('.vib-val')].map(i=>parseFloat(i.value)).filter(v=>!isNaN(v));
    const lim = parseFloat(inp.dataset.limit);
    const fail = vals.some(v => v > lim);
    row.querySelector('.vib-res').innerHTML = vals.length
      ? fail ? '<span class="badge badge-fail">EXCEED</span>' : '<span class="badge badge-pass">OK</span>'
      : '—';
  });
});

function saveST() { toast('Sea trial data saved','pass'); }
function markDone() { saveST(); setModuleStatus('seatrial','done'); toast('Sea Trial marked complete ✓','pass'); }

function exportSTExcel() {
  const speedRows=[], perfRows=[];
  for(let i=0;i<6;i++){
    speedRows.push({
      Run:i+1,
      Direction: document.querySelector(`[name="sp_dir_${i}"]`)?.value||'',
      'Time(mm:ss)': document.querySelector(`[name="sp_time_${i}"]`)?.value||'',
      'Distance(NM)': document.querySelector(`[name="sp_dist_${i}"]`)?.value||'',
      'Speed(kn)': document.getElementById(`sp_spd_${i}`)?.textContent||'',
      RPM: document.querySelector(`[name="sp_rpm_${i}"]`)?.value||'',
    });
  }
  for(let i=0;i<9;i++){
    perfRows.push({
      RPM: document.querySelector(`[name="pf_rpm_${i}"]`)?.value||'',
      'Power(kW)': document.querySelector(`[name="pf_pwr_${i}"]`)?.value||'',
      'Speed(kn)': document.querySelector(`[name="pf_spd_${i}"]`)?.value||'',
      'Fuel(kg/h)': document.querySelector(`[name="pf_fuel_${i}"]`)?.value||'',
      'SFOC(g/kWh)': document.getElementById(`sfoc_${i}`)?.textContent||'',
    });
  }
  exportExcel([
    {name:'Speed Trial', data:speedRows},
    {name:'Performance Table', data:perfRows},
  ],`SeaTrial_${getProject().vesselName||'vessel'}.xlsx`);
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

function epSaveTables() {
  const v = (n) => document.querySelector(`[name="${n}"]`)?.value || '';
  const speed = [], perf = [];
  for (let i = 0; i < 6; i++) speed.push({ dir: v(`sp_dir_${i}`), time: v(`sp_time_${i}`), dist: v(`sp_dist_${i}`), rpm: v(`sp_rpm_${i}`), pwr: v(`sp_pwr_${i}`), rem: v(`sp_rem_${i}`) });
  for (let i = 0; i < 9; i++) perf.push({ rpm: v(`pf_rpm_${i}`), pwr: v(`pf_pwr_${i}`), spd: v(`pf_spd_${i}`), fuel: v(`pf_fuel_${i}`), msfoc: v(`pf_msfoc_${i}`), tcin: v(`pf_tcin_${i}`), tcout: v(`pf_tcout_${i}`), exh: v(`pf_exh_${i}`), ca: v(`pf_ca_${i}`), lo: v(`pf_lo_${i}`), lot: v(`pf_lot_${i}`), cool: v(`pf_cool_${i}`), rem: v(`pf_rem_${i}`) });
  EP.save('st-speed', speed); EP.save('st-perf', perf);
}
document.addEventListener('input', (e) => { if (/^(sp_|pf_)/.test(e.target.name || '')) epSaveTables(); });
epPersist('st-form', {
  skip: '#steering-form, #vibration-form', prefix: /^(sp_|pf_)/,
  after: () => { if (typeof renderCylTable === 'function') renderCylTable(); },
  recalc: () => {
    calcMeanSpeed(); for (let i = 0; i < 9; i++) calcSFOCRow(i);
    if (typeof calcCylStats === 'function') calcCylStats();
  },
});
