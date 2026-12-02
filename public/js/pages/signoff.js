'use strict';
buildNavbar('signoff');
document.getElementById('vessel-strip').innerHTML = buildVesselStrip();

const MODULES = [
  { key:'commissioning', title:'Commissioning Test',        href:'/commissioning/' },
  { key:'dgtest',        title:'D.G. Load Test',            href:'/dg-test/' },
  { key:'emergencyGen',  title:'Emergency Generator Test',  href:'/emergency-generator/' },
  { key:'switchboard',   title:'Main Switchboard Test',     href:'/switchboard/' },
  { key:'seatrial',      title:'Sea Trial',                 href:'/sea-trial/' },
  { key:'longtrial',     title:'Long Trial / Endurance',    href:'/long-trial/' },
  { key:'predictive',    title:'Predictive Analysis',       href:'/predictive/' },
];

// Render module checkboxes
const saved = EP.load('signoff', {});
document.getElementById('module-checks').innerHTML = MODULES.map(m=>{
  const status = getModuleStatus(m.key);
  const checked = saved[`check_${m.key}`] ? 'checked' : '';
  return `<div class="module-check">
    <label>
      <input type="checkbox" name="check_${m.key}" ${checked} data-on-change="updatePreview()"/>
      <span style="flex:1"><strong>${m.title}</strong></span>
    </label>
    ${statusDot(status)}
    <a href="${m.href}" style="font-size:11px;color:var(--teal);text-decoration:none">View →</a>
  </div>`;
}).join('');

// Restore fields
['so-name','so-class','so-cert','so-date','so-location','so-remarks',
 'w-name','w-designation','w-company'].forEach(id=>{
  const el = document.getElementById(id);
  if (el && saved[id]) el.value = saved[id];
});
['so-name','so-class','so-cert','so-date','so-location','so-remarks',
 'w-name','w-designation','w-company'].forEach(id=>{
  document.getElementById(id)?.addEventListener('input', updatePreview);
});

// ── Signature pad ──
function makePad(canvasId, hintId) {
  const canvas = document.getElementById(canvasId);
  const hint   = document.getElementById(hintId);
  const ctx    = canvas.getContext('2d');
  let drawing  = false;
  let hasSig   = false;

  function getPos(e) {
    const r = canvas.getBoundingClientRect();
    const src = e.touches ? e.touches[0] : e;
    return { x: (src.clientX - r.left) * canvas.width / r.width, y: (src.clientY - r.top) * canvas.height / r.height };  // canvas may be scaled down on phones
  }
  canvas.addEventListener('mousedown', e => { drawing=true; const p=getPos(e); ctx.beginPath(); ctx.moveTo(p.x,p.y); hint.style.display='none'; hasSig=true; });
  canvas.addEventListener('mousemove', e => { if(!drawing) return; const p=getPos(e); ctx.lineWidth=2; ctx.lineCap='round'; ctx.strokeStyle='#0A3636'; ctx.lineTo(p.x,p.y); ctx.stroke(); });
  canvas.addEventListener('mouseup',   () => { drawing=false; });
  canvas.addEventListener('mouseleave',() => { drawing=false; });
  canvas.addEventListener('touchstart', e => { e.preventDefault(); drawing=true; const p=getPos(e); ctx.beginPath(); ctx.moveTo(p.x,p.y); hint.style.display='none'; hasSig=true; });
  canvas.addEventListener('touchmove',  e => { e.preventDefault(); if(!drawing) return; const p=getPos(e); ctx.lineWidth=2; ctx.lineCap='round'; ctx.strokeStyle='#0A3636'; ctx.lineTo(p.x,p.y); ctx.stroke(); });
  canvas.addEventListener('touchend',   () => { drawing=false; });
  return { clear: () => { ctx.clearRect(0,0,canvas.width,canvas.height); hint.style.display='block'; hasSig=false; }, hasData: () => hasSig, toDataURL: () => canvas.toDataURL() };
}

const sigPad = makePad('sig-canvas','sig-hint');
const witPad = makePad('wit-canvas','wit-hint');

function clearSig() { sigPad.clear(); }
function clearWit() { witPad.clear(); }
function saveSig()  { toast('Signature saved','pass'); updatePreview(); }

// Restore saved signature
if (saved.sigData) {
  const img = new Image();
  img.onload = () => { document.getElementById('sig-canvas').getContext('2d').drawImage(img,0,0); };
  img.src = saved.sigData;
  document.getElementById('sig-hint').style.display='none';
}

function getCheckedModules() {
  return MODULES.filter(m => document.querySelector(`[name="check_${m.key}"]`)?.checked);
}

function updatePreview() {
  const checked  = getCheckedModules();
  const proj     = getProject();
  // v2.1: everything typed is escaped before it is shown
  const V = (id, d) => esc(document.getElementById(id)?.value || d);
  const name = V('so-name','—'), cls = V('so-class','—'), cert = V('so-cert','—'), date = V('so-date','—'), location = V('so-location','—');
  const remarks = V('so-remarks',''), wName = V('w-name',''), wDesig = V('w-designation','');
  const P = Object.fromEntries(Object.entries(proj).map(([k, v]) => [k, esc(v)]));
  const sigImg = (c) => { const el = document.getElementById(c); return el ? `<img src="${el.toDataURL()}" alt="" style="height:60px;max-width:100%;display:block;background:#fff;border-radius:4px">` : ''; };

  document.getElementById('signoff-preview').innerHTML = `
    <div style="border:2px solid var(--teal);border-radius:10px;padding:20px;font-size:12px">
      <div style="text-align:center;margin-bottom:16px">
        <div style="font-size:18px;font-weight:700;color:var(--teal-br)">ENGINE TEST CERTIFICATE</div>
        <div style="font-size:11px;color:var(--text-muted);margin-top:4px">EnginePulse · ${new Date().toLocaleDateString('en-IN',{year:'numeric',month:'long',day:'numeric'})}</div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px 20px;margin-bottom:14px">
        <div><span style="color:var(--text-dim)">Vessel:</span> <strong>${P.vesselName||'—'}</strong></div>
        <div><span style="color:var(--text-dim)">IMO:</span> <strong>${P.imo||'—'}</strong></div>
        <div><span style="color:var(--text-dim)">Flag:</span> <strong>${P.flag||'—'}</strong></div>
        <div><span style="color:var(--text-dim)">Class:</span> <strong>${P.classSociety||'—'}</strong></div>
        <div><span style="color:var(--text-dim)">Engine:</span> <strong>${P.engineMaker||'—'} ${P.engineModel||''}</strong></div>
        <div><span style="color:var(--text-dim)">MCR:</span> <strong>${P.mcr||'—'} kW @ ${P.ratedRpm||'—'} RPM</strong></div>
      </div>
      <div style="margin-bottom:12px">
        <div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:var(--text-dim);margin-bottom:6px">Tests Certified</div>
        ${checked.map(m=>`<div style="padding:4px 8px;background:color-mix(in srgb, var(--pass) 8%, transparent);border:1px solid color-mix(in srgb, var(--pass) 25%, var(--border));border-radius:5px;margin-bottom:4px;font-weight:500">✓ ${m.title}</div>`).join('')}
        ${!checked.length?'<div style="color:var(--text-dim)">No tests selected</div>':''}
      </div>
      ${remarks?`<div style="margin-bottom:12px;padding:8px;background:var(--bg-raised);border-radius:6px"><strong>Remarks:</strong> ${remarks}</div>`:''}
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:16px">
        <div>
          <div style="font-size:10px;color:var(--text-dim);text-transform:uppercase;letter-spacing:.07em;margin-bottom:8px">Surveyor</div>
          ${sigImg('sig-canvas')}
          <div style="font-size:11px"><strong>${name}</strong><br/>${cls} · ${cert}<br/>${date} · ${location}</div>
        </div>
        <div>
          <div style="font-size:10px;color:var(--text-dim);text-transform:uppercase;letter-spacing:.07em;margin-bottom:8px">Witness</div>
          ${sigImg('wit-canvas')}
          <div style="font-size:11px"><strong>${wName}</strong><br/>${wDesig}</div>
        </div>
      </div>
    </div>`;
}

function saveSignoff() {
  const data = {};
  ['so-name','so-class','so-cert','so-date','so-location','so-remarks',
   'w-name','w-designation','w-company'].forEach(id=>{ data[id]=document.getElementById(id)?.value||''; });
  MODULES.forEach(m=>{ data[`check_${m.key}`]=document.querySelector(`[name="check_${m.key}"]`)?.checked||false; });
  if (sigPad.hasData()) data.sigData = sigPad.toDataURL();
  if (witPad.hasData()) data.witData = witPad.toDataURL();   // v2.1: the witness signature was not kept
  EP.save('signoff', data);
  toast('Sign-off saved','pass');
}

function finalise() {
  // v2.1: only a surveyor can finalise, with name, date, signature, and every selected test complete
  const u = epUser(), problems = [];
  if (!u || u.role !== 'surveyor') problems.push('Set your role to Class surveyor under Records & data → Team & roles.');
  if (!document.getElementById('so-name')?.value.trim()) problems.push('Enter the surveyor name.');
  if (!document.getElementById('so-date')?.value) problems.push('Enter the survey date.');
  if (!sigPad.hasData() && !EP.load('signoff', {}).sigData) problems.push('Sign in the surveyor signature box.');
  const sel = getCheckedModules();
  if (!sel.length) problems.push('Select at least one test to certify.');
  sel.filter(m => !['done','signed'].includes(getModuleStatus(m.key))).forEach(m => problems.push(`${m.title} is not marked complete yet.`));
  if (problems.length) { epNotice('<strong>Cannot finalise yet:</strong><ul>' + problems.map(p => '<li>' + esc(p) + '</li>').join('') + '</ul>', 'warn'); return; }
  saveSignoff();
  sel.forEach(m=>setModuleStatus(m.key,'signed'));
  epAudit('finalise', `signed off: ${sel.map(m => m.title).join(', ')}`, 'signoff');
  EP.save('signoff-locked', true);
  document.getElementById('locked-banner').style.display='block';
  toast('Sign-off finalised and locked ✓','pass');
}
function unlockSignoff() {
  // v2.1: surveyor only, with a reason kept in the activity log; signed tests go back to complete
  const u = epUser();
  if (!u || u.role !== 'surveyor') { epNotice('Only a Class surveyor can unlock a finalised sign-off. Set the role under Records & data → Team & roles.', 'warn'); return; }
  const reason = prompt('Reason for unlocking (kept in the activity log):');
  if (!reason || !reason.trim()) return;
  EP.remove('signoff-locked');
  MODULES.forEach(m => { if (getModuleStatus(m.key) === 'signed') setModuleStatus(m.key, 'done'); });
  epAudit('unlock', reason.trim(), 'signoff');
  document.getElementById('locked-banner').style.display='none';
  toast('Unlocked — finalise again after the corrections', 'warn');
}

async function generatePDF() {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF('p','mm','a4');
  const proj     = getProject();
  const name     = document.getElementById('so-name')?.value||'';
  const cls      = document.getElementById('so-class')?.value||'';
  const cert     = document.getElementById('so-cert')?.value||'';
  const date     = document.getElementById('so-date')?.value||'';
  const location = document.getElementById('so-location')?.value||'';
  const remarks  = document.getElementById('so-remarks')?.value||'';
  const checked  = getCheckedModules();
  const saved2   = EP.load('signoff',{});

  doc.setFont('helvetica');
  // Header
  doc.setFontSize(18); doc.setTextColor(10,150,150);
  doc.text('ENGINE TEST CERTIFICATE', 105, 20, {align:'center'});
  doc.setFontSize(10); doc.setTextColor(100);
  doc.text('Generated by EnginePulse · '+new Date().toLocaleDateString('en-IN',{year:'numeric',month:'long',day:'numeric'}), 105, 27, {align:'center'});

  // Vessel info box
  doc.setDrawColor(10,150,150); doc.setLineWidth(0.5);
  doc.rect(14, 32, 182, 38);
  doc.setFontSize(9); doc.setTextColor(60);
  const vInfo = [
    ['Vessel:', proj.vesselName||'—', 'IMO:', proj.imo||'—'],
    ['Flag:', proj.flag||'—', 'Class Society:', proj.classSociety||'—'],
    ['Engine Maker:', proj.engineMaker||'—', 'Engine Model:', proj.engineModel||'—'],
    ['MCR:', (proj.mcr||'—')+' kW', 'Rated RPM:', proj.ratedRpm||'—'],
  ];
  vInfo.forEach((row,i)=>{
    doc.setFont('helvetica','bold'); doc.text(row[0], 18, 40+i*8);
    doc.setFont('helvetica','normal'); doc.text(row[1], 45, 40+i*8);
    doc.setFont('helvetica','bold'); doc.text(row[2], 110, 40+i*8);
    doc.setFont('helvetica','normal'); doc.text(row[3], 145, 40+i*8);
  });

  // Tests table
  doc.setFontSize(10); doc.setTextColor(10,150,150); doc.setFont('helvetica','bold');
  doc.text('TESTS CERTIFIED', 14, 80);
  doc.setDrawColor(200);
  let y = 85;
  checked.forEach(m=>{
    doc.setFillColor(240,255,250); doc.rect(14, y, 182, 8, 'FD');
    doc.setFontSize(9); doc.setTextColor(40); doc.setFont('helvetica','normal');
    doc.text('✓  '+m.title, 18, y+5.5);
    y += 10;
  });

  // Remarks
  if (remarks) {
    y += 4;
    doc.setFont('helvetica','bold'); doc.setFontSize(9); doc.setTextColor(10,150,150);
    doc.text('REMARKS', 14, y);
    y += 5;
    doc.setFont('helvetica','normal'); doc.setTextColor(60);
    const lines = doc.splitTextToSize(remarks, 180);
    doc.text(lines, 14, y);
    y += lines.length*5 + 4;
  }

  // Signatures
  y = Math.max(y+10, 200);
  doc.setLineWidth(0.3); doc.setDrawColor(150);
  // Surveyor signature
  doc.line(14, y+30, 95, y+30);
  doc.setFont('helvetica','bold'); doc.setFontSize(9); doc.setTextColor(10,150,150);
  doc.text('SURVEYOR', 14, y+35);
  doc.setFont('helvetica','normal'); doc.setTextColor(60);
  doc.text(name, 14, y+40);
  doc.text(cls + (cert?' · Cert: '+cert:''), 14, y+45);
  doc.text('Date: '+date+'  Location: '+location, 14, y+50);
  // Surveyor sig image
  if (saved2.sigData) { try { doc.addImage(saved2.sigData,'PNG',14,y+2,80,25); } catch(e){} }

  // Witness signature
  doc.line(110, y+30, 196, y+30);
  doc.setFont('helvetica','bold'); doc.setFontSize(9); doc.setTextColor(10,150,150);
  doc.text('WITNESS', 110, y+35);
  doc.setFont('helvetica','normal'); doc.setTextColor(60);
  doc.text(document.getElementById('w-name')?.value||'', 110, y+40);
  doc.text(document.getElementById('w-designation')?.value||'', 110, y+45);

  doc.save(`SignedCertificate_${proj.vesselName||'vessel'}_${date||'date'}.pdf`);
  toast('PDF generated','pass');
}

// ── Combined Full Trial Report ────────────────────────
async function generateCombinedReport() {
  const { jsPDF } = window.jspdf;
  const doc  = new jsPDF('p','mm','a4');
  const proj = getProject();
  const so   = EP.load('signoff', {});
  const W    = 182, ML = 14;

  function hdr(title) {
    doc.setFontSize(9); doc.setFont('helvetica','bold'); doc.setTextColor(10,150,150);
    doc.text(title.toUpperCase(), ML, cursor); cursor += 5;
    doc.setDrawColor(10,150,150); doc.setLineWidth(0.3);
    doc.line(ML, cursor, ML+W, cursor); cursor += 4;
    doc.setFont('helvetica','normal'); doc.setTextColor(60); doc.setFontSize(8);
  }
  function row2(label, val, label2='', val2='') {
    doc.setFont('helvetica','bold'); doc.text(label+':', ML, cursor);
    doc.setFont('helvetica','normal'); doc.text(String(val||'—'), ML+40, cursor);
    if (label2) { doc.setFont('helvetica','bold'); doc.text(label2+':', 110, cursor); doc.setFont('helvetica','normal'); doc.text(String(val2||'—'), 150, cursor); }
    cursor += 5;
  }
  function checkPage(needed=12) {
    if (cursor + needed > 275) { doc.addPage(); cursor = 14; }
  }

  let cursor = 14;

  // ── Title Page ──
  doc.setFontSize(20); doc.setFont('helvetica','bold'); doc.setTextColor(10,150,150);
  doc.text('FULL TRIAL REPORT', 105, 40, {align:'center'});
  doc.setFontSize(11); doc.setTextColor(80);
  doc.text('Engine & Electrical Test Summary', 105, 50, {align:'center'});
  doc.setFontSize(9); doc.setTextColor(130);
  doc.text('Generated by EnginePulse · '+new Date().toLocaleDateString('en-IN',{year:'numeric',month:'long',day:'numeric'}), 105, 57, {align:'center'});

  doc.setDrawColor(10,150,150); doc.setLineWidth(0.5);
  doc.rect(ML, 65, W, 60);
  cursor = 72;
  doc.setFontSize(9); doc.setFont('helvetica','normal'); doc.setTextColor(60);
  row2('Vessel', proj.vesselName, 'IMO', proj.imo);
  row2('Flag', proj.flag, 'Class Society', proj.classSociety);
  row2('Yard / Hull', (proj.yard||'—')+' / '+(proj.hullNo||'—'), 'Build Year', proj.buildYear);
  row2('Engine', (proj.engineMaker||'—')+' '+( proj.engineModel||''), 'MCR', (proj.mcr||'—')+' kW @ '+(proj.ratedRpm||'—')+' RPM');
  row2('D.G. Sets', (proj.dgCount||'—')+' × '+(proj.dgKva||'—')+' kVA', 'Survey Type', proj.surveyType||'—');
  row2('Surveyor', so['so-name']||'—', 'Class', so['so-class']||'—');
  row2('Survey Date', so['so-date']||'—', 'Location', so['so-location']||'—');

  // Module status table
  doc.addPage(); cursor = 14;
  hdr('MODULE STATUS SUMMARY');
  MODULES.forEach(m => {
    checkPage(6);
    const status = getModuleStatus(m.key);
    const checked = document.querySelector(`[name="check_${m.key}"]`)?.checked;
    const col = status==='signed'?[10,150,150]:status==='done'?[34,197,94]:status==='wip'?[234,179,8]:[150,150,150];
    doc.setFont('helvetica','bold'); doc.text(m.title, ML, cursor);
    doc.setTextColor(...col); doc.text(status.toUpperCase(), ML+W-20, cursor, {align:'right'});
    doc.setTextColor(60); doc.setFont('helvetica','normal');
    if (checked) { doc.setTextColor(10,150,150); doc.text('✓ Certified', ML+W-50, cursor); doc.setTextColor(60); }
    cursor += 5;
  });

  // ── Per-module data sections ──
  // Commissioning
  checkPage(20);
  doc.addPage(); cursor = 14;
  hdr('1. COMMISSIONING TEST');
  const comm = EP.load('comm-form', {});
  row2('First Fire Date', comm.firstFireDate, 'Start Method', comm.startMethod);
  row2('Initial RPM', comm.initRpm, 'Air Pressure', (comm.airPressure||'—')+' bar');
  row2('LO Pressure', (comm.initLoPres||'—')+' bar', 'Exhaust Colour', comm.exhaustColour);
  row2('Idle Run Duration', (comm.idleDuration||'—')+' min', 'Overall Result', comm.overallResult||'—');
  row2('Fuel Changeover', comm.fcDirection||'—', 'F/C Result', comm.fcResult||'—');
  if (comm.finalRemarks) { checkPage(8); doc.setFont('helvetica','italic'); doc.text('Remarks: '+comm.finalRemarks, ML, cursor, {maxWidth:W}); cursor += 8; doc.setFont('helvetica','normal'); }

  // D.G. Load Test
  checkPage(20);
  doc.addPage(); cursor = 14;
  hdr('2. D.G. LOAD TEST (ALL UNITS)');
  ['dg1','dg2','dg3'].forEach(unit => {
    const dg = EP.load('dg-form-'+unit, {});
    if (!dg['rated-kva'] && !dg.ls_4_kw && !dg['dg-overall']) return;
    checkPage(12);
    doc.setFont('helvetica','bold'); doc.text('Unit: '+unit.toUpperCase(), ML, cursor); cursor += 5;
    doc.setFont('helvetica','normal');
    const vr = (dg.ls_0_v && dg.ls_4_v) ? ((dg.ls_0_v - dg.ls_4_v) / dg.ls_4_v * 100).toFixed(2) : '—';
    const fr = (dg.ls_0_hz && dg.ls_4_hz) ? ((dg.ls_0_hz - dg.ls_4_hz) / dg.ls_4_hz * 100).toFixed(2) : '—';
    row2('Set', dg['dg-set']||unit.toUpperCase(), 'Rated', (dg['rated-kva']||'—')+' kVA / '+(dg['rated-kw']||'—')+' kW');
    row2('100% load kW', dg.ls_4_kw||'—', 'Voltage at 100%', (dg.ls_4_v||'—')+' V');
    row2('V change NL to FL (%)', vr, 'Hz change NL to FL (%)', fr);
    row2('Overall Result', dg['dg-overall']||'—', 'Test date', dg['dg-date']||'—');
  });

  // Emergency Gen
  checkPage(20);
  const eg = { ...EP.load('eg-particulars', {}), ...EP.load('eg-blackout', {}), ...EP.load('eg-result', {}) };
  if (eg.egMaker || eg.egKva) {
    hdr('3. EMERGENCY GENERATOR TEST');
    row2('Maker', eg.egMaker, 'kVA', eg.egKva);
    row2('Start-to-power', (eg.startToPower||'—')+' sec', 'SOLAS <= 45 s', eg.startToPower ? (parseFloat(eg.startToPower)<=45?'PASS':'FAIL') : '—');
    row2('Overall Result', eg.egOverall||'—', '', '');
  }

  // Switchboard
  checkPage(20);
  const sb = EP.load('sb-details', {});
  if (sb.sbMaker) {
    hdr('4. MAIN SWITCHBOARD TEST');
    row2('Maker', sb.sbMaker, 'Rated Voltage', (sb.sbVoltage||'—')+' V');
    const sbR = EP.load('sb-result', {});
    row2('Overall Result', sbR.sbOverall||'—', '', '');
  }

  // Sea Trial
  checkPage(20);
  const st = EP.load('st-form', {});
  if (st['st-date'] || st['st-overall'] || st['cs-time']) {
    hdr('5. SEA TRIAL');
    row2('Trial Date', st['st-date']||'—', 'Sea State', st['st-sea']||'—');
    row2('Crash Stop Reach', (st['cs-dist']||'—')+' L', 'Crash Stop Time', (st['cs-time']||'—')+' (min:s)');
    const steer = EP.load('st-steering', {});
    row2('35° to 30° time', (steer.stHardOver||'—')+' sec', 'SOLAS <= 28 s', steer.stHardOver ? (parseFloat(steer.stHardOver)<=28?'PASS':'FAIL') : '—');
    row2('Overall Result', st['st-overall']||'—', '', '');
  }

  // Long Trial
  checkPage(20);
  const lt = EP.load('lt-form', {}); const ltR = EP.load('lt-readings', []);
  if (ltR.length || lt['lt-result']) {
    hdr('6. LONG TRIAL / ENDURANCE');
    row2('Duration', lt['lt-duration']||'—', 'Readings', String(ltR.length));
    row2('Target load', lt['lt-load']||'—', 'Average power', ltR.length ? (ltR.reduce((a,r)=>a+(+r.pwr||0),0)/ltR.length).toFixed(0)+' kW' : '—');
    row2('Overall Result', lt['lt-result']||'—', '', '');
  }

  // Remarks & Signature
  doc.addPage(); cursor = 14;
  hdr('SURVEYOR REMARKS & SIGN-OFF');
  if (so['so-remarks']) {
    const lines = doc.splitTextToSize(so['so-remarks'], W);
    doc.text(lines, ML, cursor); cursor += lines.length*5+6;
  }

  checkPage(60);
  doc.setLineWidth(0.3); doc.setDrawColor(150);
  doc.line(ML, cursor+30, ML+80, cursor+30);
  if (so.sigData) { try { doc.addImage(so.sigData,'PNG',ML,cursor,80,25); } catch(e){} }
  doc.setFont('helvetica','bold'); doc.setFontSize(9); doc.setTextColor(10,150,150);
  doc.text('SURVEYOR', ML, cursor+35);
  doc.setFont('helvetica','normal'); doc.setTextColor(60);
  doc.text((so['so-name']||'')+'  |  '+(so['so-class']||'')+'  ·  '+(so['so-cert']||''), ML, cursor+40);
  doc.text('Date: '+(so['so-date']||'—')+'  |  Location: '+(so['so-location']||'—'), ML, cursor+45);

  doc.line(110, cursor+30, 196, cursor+30);
  doc.setFont('helvetica','bold'); doc.setTextColor(10,150,150);
  doc.text('WITNESS', 110, cursor+35);
  doc.setFont('helvetica','normal'); doc.setTextColor(60);
  doc.text(so['w-name']||'', 110, cursor+40);
  doc.text(so['w-designation']||'', 110, cursor+45);

  doc.save(`FullTrialReport_${proj.vesselName||'vessel'}_${so['so-date']||'date'}.pdf`);
  toast('Combined report generated','pass');
}

// Init
updatePreview();
if (EP.load('signoff-locked')) { document.getElementById('locked-banner').style.display='block'; }

// v2.1: restore the witness signature, refresh the preview after drawing
if (saved.witData) { const im = new Image(); im.onload = () => document.getElementById('wit-canvas').getContext('2d').drawImage(im, 0, 0); im.src = saved.witData; const h = document.getElementById('wit-hint'); if (h) h.style.display = 'none'; }
['sig-canvas', 'wit-canvas'].forEach((id) => { const c = document.getElementById(id); ['mouseup', 'touchend'].forEach((ev) => c?.addEventListener(ev, () => setTimeout(updatePreview, 0))); });
