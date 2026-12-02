'use strict';
buildNavbar('longtrial');
document.getElementById('vessel-strip').innerHTML = buildVesselStrip();

let readings = EP.load('lt-readings', []);
let ltChart;

function autoStamp() {
  document.getElementById('qe-time').value = nowISO();
}

function addReading() {
  const get = id => document.getElementById(id)?.value||'';
  const row = {
    ts:   get('qe-time') || nowISO(),
    rpm:  get('qe-rpm'),  pwr:  get('qe-pwr'),  spd:  get('qe-spd'),
    fuel: get('qe-fuel'), exh:  get('qe-exh'),  lop:  get('qe-lop'),
    lot:  get('qe-lot'),  cool: get('qe-cool'), tcin: get('qe-tcin'),
    tcout:get('qe-tcout'),ca:   get('qe-ca'),   rem:  get('qe-rem'),
  };
  // Alarm check
  const loLimit  = parseFloat(document.getElementById('lt-lo-limit')?.value)||80;
  const exhLimit = parseFloat(document.getElementById('lt-exh-limit')?.value)||450;
  row.alarm = '';
  if (parseFloat(row.lot) > loLimit)  row.alarm += 'HIGH LO TEMP ';
  if (parseFloat(row.exh) > exhLimit) row.alarm += 'HIGH EXH TEMP ';
  if (row.alarm) toast('ALARM: ' + row.alarm.trim(), 'warn');

  readings.push(row);
  readings.sort((a, b) => String(a.ts).localeCompare(String(b.ts)));   // v2.1: keep time order
  EP.save('lt-readings', readings);
  renderLog();
  renderChart();
  renderSummary();
  updateProgress();
  // Clear quick entry except time
  ['qe-rpm','qe-pwr','qe-spd','qe-fuel','qe-exh','qe-lop','qe-lot','qe-cool','qe-tcin','qe-tcout','qe-ca','qe-rem'].forEach(id => { const el=document.getElementById(id); if(el) el.value=''; });
  autoStamp();
}

function renderLog() {
  document.getElementById('log-body').innerHTML = readings.map((r,i) => `<tr>
    <td>${i+1}</td>
    <td style="white-space:nowrap;font-family:'Roboto Mono',monospace;font-size:11px">${fmtDatetime(r.ts)}</td>
    <td>${esc(r.rpm)}</td><td>${esc(r.pwr)}</td><td>${esc(r.spd)}</td>
    <td>${esc(r.fuel)}</td>
    <td style="${parseFloat(r.exh)>ltLim('lt-exh-limit',450)?'color:var(--fail);font-weight:700':''}">${esc(r.exh)}</td>
    <td>${esc(r.lop)}</td>
    <td style="${parseFloat(r.lot)>ltLim('lt-lo-limit',80)?'color:var(--fail);font-weight:700':''}">${esc(r.lot)}</td>
    <td>${esc(r.cool)}</td><td>${esc(r.tcin)}</td><td>${esc(r.tcout)}</td><td>${esc(r.ca)}</td>
    <td>${r.alarm ? `<span class="badge badge-fail">${esc(r.alarm)}</span>` : ''}</td>
    <td style="max-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${esc(r.rem||'')}">${esc(r.rem||'')}</td>
    <td class="no-print"><button data-on-click="deleteReading(${i})" style="background:none;border:none;cursor:pointer;color:var(--fail)">✕</button></td>
  </tr>`).join('');
  document.getElementById('lt-count').textContent = readings.length;
}

function deleteReading(i) {
  readings.splice(i,1);
  EP.save('lt-readings', readings);
  renderLog(); renderChart(); renderSummary(); updateProgress();
}

function avg(arr) {
  const nums = arr.filter(v=>v!==''&&!isNaN(parseFloat(v))).map(Number);
  return nums.length ? (nums.reduce((a,b)=>a+b,0)/nums.length).toFixed(1) : '—';
}
function maxVal(arr) {
  const nums = arr.filter(v=>v!==''&&!isNaN(parseFloat(v))).map(Number);
  return nums.length ? Math.max(...nums).toFixed(1) : '—';
}
function minVal(arr) {
  const nums = arr.filter(v=>v!==''&&!isNaN(parseFloat(v))).map(Number);
  return nums.length ? Math.min(...nums).toFixed(1) : '—';
}

function renderSummary() {
  if (!readings.length) { document.getElementById('summary-grid').innerHTML=''; return; }
  const params = [
    { label:'Avg RPM',         val:avg(readings.map(r=>r.rpm)) },
    { label:'Avg Power (kW)',  val:avg(readings.map(r=>r.pwr)) },
    { label:'Max LO Temp (°C)',val:maxVal(readings.map(r=>r.lot)), warn: v=>parseFloat(v)>ltLim('lt-lo-limit',80) },
    { label:'Max Exh (°C)',    val:maxVal(readings.map(r=>r.exh)), warn: v=>parseFloat(v)>ltLim('lt-exh-limit',450) },
    { label:'Min LO Press',    val:minVal(readings.map(r=>r.lop)), warn: v=>parseFloat(v)<2 },
    { label:'Avg Coolant (°C)',val:avg(readings.map(r=>r.cool)) },
    { label:'Avg Fuel (kg/h)', val:avg(readings.map(r=>r.fuel)) },
    { label:'Avg Speed (kn)',  val:avg(readings.map(r=>r.spd)) },
  ];
  document.getElementById('summary-grid').innerHTML = params.map(p=>`
    <div class="stat-tile">
      <div class="stat-label">${p.label}</div>
      <div class="stat-value" style="${p.warn&&p.warn(p.val)?'color:var(--fail)':''}">${p.val}</div>
    </div>`).join('');
}

function updateProgress() {
  if (!readings.length) return;
  const first = new Date(readings[0]?.ts);
  const last  = new Date(readings[readings.length-1]?.ts);
  const diff  = (last - first) / 60000;
  const hrs   = Math.floor(diff/60), mins = Math.round(diff%60);
  document.getElementById('lt-elapsed').textContent = `${hrs}h ${mins}m`;
  document.getElementById('lt-avg-rpm').textContent = avg(readings.map(r=>r.rpm));
  document.getElementById('lt-avg-pwr').textContent = avg(readings.map(r=>r.pwr));
}

function renderChart() {
  if (!readings.length) return;
  const labels = readings.map((_,i)=>`R${i+1}`);
  const rpms  = readings.map(r=>parseFloat(r.rpm)||null);
  const pwrs  = readings.map(r=>parseFloat(r.pwr)||null);
  const exhs  = readings.map(r=>parseFloat(r.exh)||null);
  const lots  = readings.map(r=>parseFloat(r.lot)||null);
  if (ltChart) ltChart.destroy();
  const ctx = document.getElementById('lt-chart').getContext('2d');
  ltChart = new Chart(ctx,{
    data:{labels, datasets:[
      {type:'line',label:'RPM',  data:rpms,  borderColor:cssVar('--g1'),tension:.3,yAxisID:'y',  fill:false,pointRadius:3},
      {type:'line',label:'kW',   data:pwrs,  borderColor:cssVar('--g3'),tension:.3,yAxisID:'y',  fill:false,pointRadius:3},
      {type:'line',label:'Exh°C',data:exhs,  borderColor:cssVar('--t-warn'),tension:.3,yAxisID:'y2', fill:false,pointRadius:3},
      {type:'line',label:'LO°C', data:lots,  borderColor:cssVar('--t-danger'),tension:.3,yAxisID:'y2', fill:false,pointRadius:3},
    ]},
    options:{
      responsive:true, interaction:{mode:'index',intersect:false},
      plugins:{legend:{labels:{}}},
      scales:{
        y:  {grid:{},ticks:{},title:{display:true,text:'RPM / kW'}},
        y2: {position:'right',grid:{drawOnChartArea:false},ticks:{},title:{display:true,text:'Temperature °C'}},
        x:  {grid:{},ticks:{}},
      }
    }
  });
}

function updateSchedule() {}

function saveAll() { EP.save('lt-readings', readings); toast('Long trial data saved','pass'); }
function markDone() { saveAll(); setModuleStatus('longtrial','done'); toast('Long Trial marked complete ✓','pass'); }
function clearReadings() {
  if (!confirm('Clear all readings?')) return;
  readings = []; EP.save('lt-readings',[]);
  renderLog(); renderChart(); renderSummary(); updateProgress();
  document.getElementById('lt-elapsed').textContent='0h 0m';
  document.getElementById('lt-count').textContent='0';
}

function exportLTExcel() {
  const data = readings.map((r,i)=>({
    '#':i+1,'Date/Time':r.ts,'RPM':r.rpm,'Power(kW)':r.pwr,'Speed(kn)':r.spd,
    'Fuel(kg/h)':r.fuel,'Exh(°C)':r.exh,'LO Press(bar)':r.lop,'LO Temp(°C)':r.lot,
    'Coolant(°C)':r.cool,'T/C In':r.tcin,'T/C Out':r.tcout,'CA(bar)':r.ca,
    'Alarm':r.alarm,'Remarks':r.rem,
  }));
  exportExcel([{name:'Long Trial Log', data}],`LongTrial_${getProject().vesselName||'vessel'}.xlsx`);
}

// Init
renderLog(); renderChart(); renderSummary(); updateProgress();
autoStamp();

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

function ltLim(id, d) { return parseFloat(document.getElementById(id)?.value) || d; }
epPersist('lt-form', { skip: '#reading-form' });
