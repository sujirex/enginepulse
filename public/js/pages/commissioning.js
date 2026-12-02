'use strict';
buildNavbar('commissioning');
document.getElementById('vessel-strip').innerHTML = buildVesselStrip();

// ── Checklist data ──
const PRE_START = [
  'Lube oil level checked and topped up to operating mark',
  'Lube oil sample taken and inspected (colour, viscosity, no water)',
  'Jacket cooling water level checked, inhibitor concentration verified',
  'Fuel system primed and vented, filters checked',
  'Air start system pressure adequate (≥25 bar)',
  'Starting air bottles fully charged',
  'All indicator / test cocks closed',
  'All drain cocks on manifolds and jackets closed',
  'Turbocharger lube oil level checked',
  'Fuel injection pumps and injectors inspected and fitted',
  'Fuel supply and return valves open',
  'Cooling water inlet and outlet valves open',
  'Exhaust system clear and unobstructed',
  'All guards, covers and couplings properly secured',
  'Turning gear disengaged and secured',
  'Engine room bilges dry and pumps operational',
  'All instruments, gauges and sensors connected and calibrated',
  'Fire detection and suppression system operational',
  'Engine room ventilation operational',
  'Emergency stop device tested and reset',
  'Governor oil level checked',
  'Intercooler water flow verified',
  'All clamps and fasteners torqued to specification',
  'Alignment of shaft / coupling verified',
];

const ALARM_ITEMS = [
  'Low lube oil pressure alarm (engine stops below set point)',
  'High jacket water temperature alarm',
  'High exhaust temperature alarm (common)',
  'Low cooling water flow alarm',
  'High crankcase pressure alarm / mist detector',
  'Low fuel pressure alarm',
  'Overspeed trip (mechanical and electronic)',
  'Bearing temperature high alarm (main / thrust)',
  'Charge air high temperature alarm',
  'Turbocharger surge alarm',
  'Emergency stop from engine room station',
  'Emergency stop from bridge',
  'Remote stop from control room',
  'Auto start on blackout (for generators)',
  'Preferential trip / load shedding (for generators)',
];

const SAFETY_DEVICES = [
  { name:'Overspeed Trip (Mechanical)', unit:'RPM', setPoint:'≥115% rated' },
  { name:'Overspeed Trip (Electronic)', unit:'RPM', setPoint:'≥115% rated' },
  { name:'Low Lube Oil Pressure Shutdown', unit:'bar', setPoint:'< 1.5' },
  { name:'High Jacket Water Temp Shutdown', unit:'°C', setPoint:'> 95' },
  { name:'High Exhaust Temp Shutdown', unit:'°C', setPoint:'> 450' },
  { name:'High Crankcase Pressure Trip', unit:'mmH₂O', setPoint:'> 20' },
  { name:'Low Lube Oil Pressure Alarm', unit:'bar', setPoint:'< 2.0' },
  { name:'High LO Temperature Alarm', unit:'°C', setPoint:'> 75' },
  { name:'Emergency Stop (Local)', unit:'—', setPoint:'Manual' },
  { name:'Emergency Stop (Remote)', unit:'—', setPoint:'Manual' },
];

function renderChecklist(containerId, items, prefix) {
  const el = document.getElementById(containerId);
  const saved = EP.load('comm-form', {});
  el.innerHTML = items.map((item, i) => {
    const key = `${prefix}_${i}`;
    const val = saved[key] || '';
    return `<div class="check-item">
      <span class="check-label">${i+1}. ${item}</span>
      <div class="check-result">
        <label class="r-pass"><input type="radio" name="${key}" value="pass" ${val==='pass'?'checked':''}/> <span>✓ OK</span></label>
        <label class="r-fail"><input type="radio" name="${key}" value="fail" ${val==='fail'?'checked':''}/> <span>✗ Fail</span></label>
        <label class="r-na"><input type="radio" name="${key}" value="na"   ${val==='na'?'checked':''}/> <span>N/A</span></label>
      </div>
    </div>`;
  }).join('');
}

function renderSafetyTable() {
  const saved = EP.load('comm-form', {});
  document.getElementById('safety-body').innerHTML = SAFETY_DEVICES.map((d,i) => {
    return `<tr>
      <td>${d.name}</td>
      <td><span style="color:var(--teal-br);font-family:'Roboto Mono',monospace">${d.setPoint}</span></td>
      <td><input type="number" name="st_val_${i}" value="${saved['st_val_'+i]||''}" step="0.1" placeholder="Recorded"/></td>
      <td>${d.unit}</td>
      <td>
        <label style="margin:0"><input type="radio" name="st_res_${i}" value="pass" ${saved['st_res_'+i]==='pass'?'checked':''}/> <span class="badge badge-pass">Pass</span></label>&nbsp;
        <label style="margin:0"><input type="radio" name="st_res_${i}" value="fail" ${saved['st_res_'+i]==='fail'?'checked':''}/> <span class="badge badge-fail">Fail</span></label>
      </td>
      <td><input type="text" name="st_rem_${i}" value="${saved['st_rem_'+i]||''}" placeholder="Remark"/></td>
    </tr>`;
  }).join('');
}

renderChecklist('prestart-list', PRE_START, 'ps');
renderChecklist('alarm-list', ALARM_ITEMS, 'al');
renderSafetyTable();
autoSaveForm('comm-form', 'comm-form');

function saveComm() {
  const form = document.getElementById('comm-form');
  const data = {};
  new FormData(form).forEach((v,k) => data[k]=v);
  form.querySelectorAll('input[type=radio]:checked').forEach(r => data[r.name]=r.value);
  EP.save('comm-form', data);
  toast('Commissioning data saved', 'pass');
}

function markDone() {
  saveComm();
  setModuleStatus('commissioning', 'done');
  toast('Commissioning marked complete ✓', 'pass');
}

function exportCommExcel() {
  const saved = EP.load('comm-form', {});
  const preRows = PRE_START.map((item,i) => ({ 'Item': item, 'Result': saved[`ps_${i}`]||'—' }));
  const safeRows = SAFETY_DEVICES.map((d,i) => ({
    'Safety Device': d.name, 'Set Point': d.setPoint, 'Recorded': saved[`st_val_${i}`]||'',
    'Unit': d.unit, 'Result': saved[`st_res_${i}`]||'—', 'Remark': saved[`st_rem_${i}`]||''
  }));
  const alarmRows = ALARM_ITEMS.map((item,i) => ({ 'Alarm/Shutdown': item, 'Result': saved[`al_${i}`]||'—' }));
  const fuelRows = [{
    'Direction': saved['fcDirection']||'',
    'Load (%)': saved['fcLoad']||'',
    'Duration (min)': saved['fcDuration']||'',
    'HFO Temp (°C)': saved['fcHfoTemp']||'',
    'HFO Viscosity (cSt)': saved['fcHfoVisc']||'',
    'MDO Temp (°C)': saved['fcMdoTemp']||'',
    'MDO Viscosity (cSt)': saved['fcMdoVisc']||'',
    'RPM Before': saved['fcRpmBefore']||'',
    'RPM After': saved['fcRpmAfter']||'',
    'Exh Temp Before (°C)': saved['fcExhBefore']||'',
    'Exh Temp After (°C)': saved['fcExhAfter']||'',
    'Fuel Pres (bar)': saved['fcFuelPres']||'',
    'Alarms': saved['fcAlarms']||'',
    'Result': saved['fcResult']||'',
    'Remarks': saved['fcRemarks']||'',
  }];
  exportExcel([
    { name:'Pre-Start Checks', data: preRows },
    { name:'Safety Device Trips', data: safeRows },
    { name:'Alarm Tests', data: alarmRows },
    { name:'Fuel Changeover', data: fuelRows },
  ], `Commissioning_${getProject().vesselName||'vessel'}.xlsx`);
}
