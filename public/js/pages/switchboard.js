'use strict';
buildNavbar('switchboard');
document.getElementById('vessel-strip').innerHTML = buildVesselStrip();

// ── Preferential trip table ──
const PT_LOADS = [
  ['Non-essential AC loads (Group 1)','1','110%'],
  ['Non-essential AC loads (Group 2)','2','115%'],
  ['HVAC / Air Conditioning','3','115%'],
  ['Galley / Electric Cooking','4','120%'],
  ['Cargo equipment (non-essential)','5','120%'],
  ['Workshop machinery','6','120%'],
];
const ptb = document.getElementById('pref-trip-body');
PT_LOADS.forEach(([load, pri, sp], i) => {
  ptb.innerHTML += `<tr>
    <td>${i+1}</td><td>${load}</td><td>${pri}</td><td style="color:var(--teal-br)">${sp}</td>
    <td><input type="text" placeholder="% load at trip"/></td>
    <td><input type="number" placeholder="sec" step="0.1"/></td>
    <td><input type="radio" name="pt${i}" value="pass"/></td>
    <td><input type="radio" name="pt${i}" value="fail"/></td>
    <td><input type="radio" name="pt${i}" value="na"/></td>
  </tr>`;
});

// ── Protection relays ──
const PROT = [
  ['Generator Overcurrent (IDMT)','125% In (time-delayed)'],
  ['Generator Earth Fault Relay','5–10% rated'],
  ['Reverse Power Relay','5% rated kW'],
  ['Under Voltage Relay (UV)','≤ 85% rated V'],
  ['Over Voltage Relay (OV)','≥ 110% rated V'],
  ['Under Frequency Relay','≤ 95% rated Hz'],
  ['Bus-Tie Interlocking','Per design'],
  ['Main Bus Bar MCCB — short circuit','Per design (instantaneous)'],
  ['Feeder MCCBs — overload test (spot check)','Per rating'],
];
const prb = document.getElementById('prot-body');
PROT.forEach(([dev, sp]) => {
  prb.innerHTML += `<tr>
    <td>${dev}</td><td style="color:var(--teal-br)">${sp}</td>
    <td><input type="text" placeholder="Recorded"/></td>
    <td><input type="radio" name="prot_${dev}" value="pass"/></td>
    <td><input type="radio" name="prot_${dev}" value="fail"/></td>
    <td><input type="radio" name="prot_${dev}" value="na"/></td>
    <td><input type="text" placeholder="Remark"/></td>
  </tr>`;
});

// ── General checklist ──
const GEN_ITEMS = [
  'All panel doors closed and latched during operation',
  'Busbars and connections — no signs of overheating',
  'Metering instruments — voltmeters, ammeters, kW meters calibrated',
  'Synchroscope / check synchronisation relay tested',
  'Auto-synchroniser tested (if fitted)',
  'Running hours meters operational',
  'Power factor meter reading correctly',
  'All labelling and circuit identification correct',
  'Insulation resistance of main busbars ≥ 1 MΩ',
  'Emergency stop / blackout buttons tested',
  'Navigation / communication systems on UPS verified',
];
const sgb = document.getElementById('sb-gen-body');
GEN_ITEMS.forEach((item, i) => {
  sgb.innerHTML += `<tr>
    <td>${item}</td>
    <td><input type="radio" name="gen${i}" value="pass"/></td>
    <td><input type="radio" name="gen${i}" value="fail"/></td>
    <td><input type="radio" name="gen${i}" value="na"/></td>
    <td><input type="text" placeholder="Remark"/></td>
  </tr>`;
});

// ── Auto-save ──
['sb-details','sb-bustie','sb-deadbus','sb-shore','sb-protection','sb-general','sb-result'].forEach(id => autoSaveForm(id, id));

function exportSbExcel() {
  const proj = getProject();
  exportExcel([
    { name:'Protection Relays', data: [...document.querySelectorAll('#prot-body tr')].map((tr,i)=>({
        Device: PROT[i][0], SetPoint: PROT[i][1],
        Recorded: tr.cells[2].querySelector('input')?.value||'',
        Result: tr.querySelector('input:checked')?.value||'',
      }))
    },
    { name:'Pref. Trip', data: [...document.querySelectorAll('#pref-trip-body tr')].map((tr,i)=>({
        Load: PT_LOADS[i][0], Priority: PT_LOADS[i][1],
        SetPoint: PT_LOADS[i][2],
        Recorded: tr.cells[4].querySelector('input')?.value||'',
        TimeSec: tr.cells[5].querySelector('input')?.value||'',
        Result: tr.querySelector('input:checked')?.value||'',
      }))
    },
  ], `Switchboard_${proj.vesselName||'vessel'}.xlsx`);
}
