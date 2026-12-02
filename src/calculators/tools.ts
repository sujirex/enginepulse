import type { CalculatorSpec, Status } from './types';
import { f, num } from '../lib/format';
import { svg, tag, text, line as ln, circle, arc, esc } from '../lib/svg';
import { axes, plot, sx, sy, nice, type Axes } from '../lib/charts';
import { loadShare, irTo40, sfoc, propPower, admiralty, admiraltyPower, meanOfMeans, runSpeed, egFuel } from '../lib/ep-calc';

const T = 'Tools';
const empty = (W: number, H: number, label: string, msg: string) => svg(W, H, label, text(W / 2, H / 2, msg, 'cap mid'));

/* ================================================================== */
/* Load sharing & droop                                                 */
/* ================================================================== */
export const loadShareSpec: CalculatorSpec = {
  key: 'load-sharing', base: 'tools', title: 'Load Sharing & Droop', section: T,
  summary: 'Two generators in parallel on speed droop · kW each set takes · bus frequency · IACS M3 sharing check',
  description: 'Generator load sharing calculator for two diesel generators in parallel on governor droop: kW per set, bus frequency, deviation from proportional share against the IACS UR M3.2.6 limit, with a droop-line diagram.',
  valueCount: 10, stepCount: 4, hasSide: true, hasMeter: true,
  inputs: [
    { kind: 'chips', id: 'fr', label: 'Rated frequency', default: '50', options: [{ value: '50', label: '50 Hz' }, { value: '60', label: '60 Hz' }] },
    { kind: 'number', id: 'load', label: 'Total bus load', unit: 'kW', default: 900, min: 0, step: 10, callout: 3 },
    { kind: 'number', id: 'p1', label: 'DG1 rating', unit: 'kW', default: 800, min: 1, step: 10, callout: 1 },
    { kind: 'number', id: 'd1', label: 'DG1 droop', unit: '%', default: 4, min: 0.5, max: 10, step: 0.1, callout: 1 },
    { kind: 'number', id: 'f1', label: 'DG1 no-load set frequency', unit: 'Hz', default: 52, min: 40, max: 70, step: 0.05, callout: 1, hint: 'Speed setting: frequency the set would run at with no load' },
    { kind: 'number', id: 'p2', label: 'DG2 rating', unit: 'kW', default: 800, min: 1, step: 10, callout: 2 },
    { kind: 'number', id: 'd2', label: 'DG2 droop', unit: '%', default: 5, min: 0.5, max: 10, step: 0.1, callout: 2 },
    { kind: 'number', id: 'f2', label: 'DG2 no-load set frequency', unit: 'Hz', default: 52.5, min: 40, max: 70, step: 0.05, callout: 2 },
  ],
  compute(v) {
    const fr = parseFloat(String(v.fr)) || 50, load = num(v.load);
    const s = [{ rated: num(v.p1), droop: num(v.d1), f0: num(v.f1) }, { rated: num(v.p2), droop: num(v.d2), f0: num(v.f2) }];
    if (load === null || s.some((x) => !x.rated || !x.droop || !x.f0)) return { error: 'Enter the load and both sets\' rating, droop and set frequency' };
    const sets = s as { rated: number; droop: number; f0: number }[];
    const r = loadShare(sets, load, fr);
    const over = r.rows.find((x) => x.pct > 100), neg = r.rows.find((x) => x.p < 0);
    const inRange = r.loadPct >= 20 && r.loadPct <= 100;
    const worst = r.rows.reduce((a, b) => (Math.abs(b.dev) / b.lim > Math.abs(a.dev) / a.lim ? b : a));
    const allOk = r.rows.every((x) => x.ok);
    const status: Status = neg || over ? 'fail' : allOk ? 'pass' : 'fail';
    const df = ((r.f - fr) / fr) * 100;
    return {
      status,
      verdict: neg ? 'A set is motoring (negative kW): reverse-power trip risk' : over ? `DG${r.rows.indexOf(over) + 1} is overloaded at ${f(over.pct, 0)} %` : allOk ? 'Sets share within the IACS limit' : `Uneven sharing: DG${r.rows.indexOf(worst) + 1} is ${f(Math.abs(worst.dev), 0)} kW off its share`,
      detail: `Bus at ${f(r.f, 2)} Hz (${df >= 0 ? '+' : ''}${f(df, 1)} % of rated) · total load ${f(r.loadPct, 0)} % of installed${inRange ? '' : ' (IACS check applies between 20 % and 100 %)'}`,
      hero: { label: 'DG1 / DG2', value: `${f(r.rows[0].p, 0)} / ${f(r.rows[1].p, 0)}`, unit: 'kW', sub: `${f(r.rows[0].pct, 0)} % / ${f(r.rows[1].pct, 0)} % of rating` },
      side: { label: 'Bus frequency', value: f(r.f, 2), sub: 'Hz' },
      meter: { label: 'Worst deviation vs IACS limit', ratio: Math.abs(worst.dev) / worst.lim, text: `${f(Math.abs(worst.dev), 0)} of ${f(worst.lim, 0)} kW allowed`, warnAt: 0.8 },
      values: r.rows.flatMap((x, i) => [
        { group: `DG${i + 1}`, label: 'Load', value: f(x.p, 0), unit: 'kW' },
        { group: `DG${i + 1}`, label: 'Proportional share', value: f(x.prop, 0), unit: 'kW' },
        { group: `DG${i + 1}`, label: 'Deviation', value: `${x.dev >= 0 ? '+' : ''}${f(x.dev, 0)}`, unit: 'kW' },
        { group: `DG${i + 1}`, label: 'Allowed deviation', value: f(x.lim, 0), unit: 'kW' },
      ]).concat([{ group: 'Bus', label: 'Frequency', value: f(r.f, 3), unit: 'Hz' }, { group: 'Bus', label: 'Load on installed', value: f(r.loadPct, 1), unit: '%' }]),
      steps: [
        { expr: 'each set: f = f₀ − (droop/100)·f_r·(P/P_rated)  →  P = (f₀ − f)·k,  k = P_rated / (droop/100 · f_r)', result: `k₁ = ${f(sets[0].rated / ((sets[0].droop / 100) * fr), 1)}, k₂ = ${f(sets[1].rated / ((sets[1].droop / 100) * fr), 1)} kW/Hz` },
        { expr: 'common bus frequency f = (Σ f₀·k − P_load) / Σ k', result: `${f(r.f, 3)} Hz` },
        { expr: 'proportional share = P_load · P_rated / Σ P_rated', result: `${f(r.rows[0].prop, 0)} / ${f(r.rows[1].prop, 0)} kW` },
        { expr: 'IACS UR M3.2.6: |deviation| ≤ min(15 % of largest rating, 25 % of the set\'s rating)', result: allOk ? 'met' : 'not met' },
      ],
      data: { sets, r, fr, load },
    };
  },
  diagram(_v, res) {
    const W = 680, H = 330;
    if (!res) return empty(W, H, 'Droop lines', 'Enter both sets');
    const d = res.data as { sets: { rated: number; droop: number; f0: number }[]; r: ReturnType<typeof loadShare>; fr: number };
    const fmin = Math.min(d.r.f, ...d.sets.map((s) => s.f0 - (s.droop / 100) * d.fr)) - 0.5, fmax = Math.max(...d.sets.map((s) => s.f0)) + 0.5;
    const pmax = nice(Math.max(...d.sets.map((s) => s.rated)) * 1.15);
    const a: Axes = { x0: 64, y0: 28, w: 420, h: 250, xmin: 0, xmax: pmax, ymin: fmin, ymax: fmax };
    let b = axes(a, 'kW', 'Hz', (x) => f(x, 0), (y) => f(y, 1));
    d.sets.forEach((s, i) => {
      const k = (i + 1) as 1 | 2;
      b += plot(a, (p) => s.f0 - (s.droop / 100) * d.fr * (p / s.rated), 0, Math.min(pmax, s.rated * 1.1), `k${k} stroke-only`);
      const x = sx(a, d.r.rows[i].p), y = sy(a, d.r.f);
      b += circle(x, y, 6, `k${k}`) + tag(k, x + (i ? 14 : -14), y - 14);
    });
    b += ln(a.x0, sy(a, d.r.f), a.x0 + a.w, sy(a, d.r.f), 'k3 stroke-only dash') + text(a.x0 + a.w - 4, sy(a, d.r.f) - 6, `bus ${f(d.r.f, 2)} Hz`, 'end mono');
    b += ln(a.x0, sy(a, d.fr), a.x0 + a.w, sy(a, d.fr), 'axis') + text(a.x0 + 4, sy(a, d.fr) - 5, `rated ${d.fr} Hz`, 'legend');
    const lx = 504;
    b += text(lx, 50, 'Droop lines', 'cap') + tag(1, lx + 8, 74) + text(lx + 22, 78, 'DG1', 'legend') + tag(2, lx + 8, 98) + text(lx + 22, 102, 'DG2', 'legend');
    b += text(lx, 136, 'Both sets run at the same', 'legend') + text(lx, 152, 'bus frequency; each takes', 'legend') + text(lx, 168, 'load where its line crosses it.', 'legend');
    b += text(lx, 200, 'Raise a set\'s speed setting', 'legend') + text(lx, 216, '(f₀) to give it more load;', 'legend') + text(lx, 232, 'equal droop shares in', 'legend') + text(lx, 248, 'proportion to rating.', 'legend');
    return svg(W, H, 'Droop lines of two generators and their operating points', b);
  },
  note: 'Steady state only, with linear droop and no isochronous load-sharing controller. Sets with a power management system share by load-sharing lines instead; the IACS deviation limit still applies.',
  next: [{ href: '/dg-test/', label: 'D.G. Load Test' }, { href: '/switchboard/', label: 'Main Switchboard' }],
};

/* ================================================================== */
/* Insulation resistance                                                */
/* ================================================================== */
export const insulationSpec: CalculatorSpec = {
  key: 'insulation', base: 'tools', title: 'Insulation Resistance', section: T,
  summary: 'Megger reading corrected to 40 °C · minimum for machines (kV + 1 MΩ) or installations (1 MΩ) · polarization index',
  description: 'Insulation resistance calculator: correct a megger reading to 40 °C, compare it with the IEEE 43 minimum for windings or the 1 MΩ installation minimum, and work out the polarization index.',
  valueCount: 8, stepCount: 4, hasSide: true, hasMeter: true,
  inputs: [
    { kind: 'chips', id: 'kind', label: 'What was tested', default: 'machine', options: [{ value: 'machine', label: 'Machine winding', sub: 'generator, motor' }, { value: 'circuit', label: 'Installation circuit', sub: 'cable, switchboard' }] },
    { kind: 'number', id: 'r', label: 'Reading (1 min)', unit: 'MΩ', default: 45, min: 0, step: 0.1, callout: 1 },
    { kind: 'number', id: 't', label: 'Winding / ambient temperature', unit: '°C', default: 55, min: -20, max: 130, step: 1, callout: 2 },
    { kind: 'number', id: 'kv', label: 'Rated voltage', unit: 'kV', default: 0.44, min: 0.05, max: 15, step: 0.01, showIf: { id: 'kind', in: ['machine'] } },
    { kind: 'number', id: 'min', label: 'Minimum required', unit: 'MΩ', default: 1, min: 0, step: 0.1, showIf: { id: 'kind', in: ['circuit'] }, hint: 'Use your class society\'s value' },
    { kind: 'number', id: 'r10', label: '10-minute reading (optional)', unit: 'MΩ', default: null, min: 0, step: 0.1, hint: 'For the polarization index' },
  ],
  compute(v) {
    const r = num(v.r), t = num(v.t), machine = v.kind !== 'circuit';
    if (r === null || t === null) return { error: 'Enter the reading and the temperature' };
    const rc = irTo40(r, t), min = machine ? (num(v.kv) ?? 0.44) + 1 : num(v.min) ?? 1;
    const r10 = num(v.r10), pi = r10 && r > 0 ? r10 / r : null;
    const ok = rc >= min, piOk = pi === null || pi >= 2;
    const status: Status = !ok ? 'fail' : !piOk ? 'warn' : 'pass';
    return {
      status,
      verdict: !ok ? `Too low: ${f(rc, 2)} MΩ at 40 °C is under the ${f(min, 1)} MΩ minimum` : !piOk ? `Value is fine but PI ${f(pi!, 2)} suggests damp or dirty insulation` : `Acceptable: ${f(rc, 1)} MΩ at 40 °C`,
      detail: `${f(r, 2)} MΩ measured at ${f(t, 0)} °C → ×${f(rc / r, 3)} to 40 °C${pi !== null ? ` · PI ${f(pi, 2)}` : ''}`,
      hero: { label: 'Corrected to 40 °C', value: f(rc, rc < 10 ? 2 : 1), unit: 'MΩ', sub: `minimum ${f(min, 2)} MΩ` },
      side: { label: 'Polarization index', value: pi === null ? '—' : f(pi, 2), sub: pi === null ? 'add a 10-min reading' : pi >= 2 ? 'good (≥ 2.0)' : 'below 2.0' },
      meter: { label: 'Minimum vs corrected value', ratio: rc > 0 ? min / rc : 2, text: `${f(min, 2)} required of ${f(rc, 2)} MΩ`, warnAt: 0.7 },
      values: [
        { group: 'Reading', label: 'Measured', value: f(r, 2), unit: 'MΩ' },
        { group: 'Reading', label: 'Temperature', value: f(t, 0), unit: '°C' },
        { group: 'Correction', label: 'Factor to 40 °C', value: f(rc / r, 3), unit: '×' },
        { group: 'Correction', label: 'Corrected value', value: f(rc, 2), unit: 'MΩ' },
        { group: 'Limit', label: machine ? 'IEEE 43 minimum (kV + 1)' : 'Required minimum', value: f(min, 2), unit: 'MΩ' },
        { group: 'Limit', label: 'Margin', value: f(rc / min, 1), unit: '×' },
        { group: 'Polarization', label: '10-minute reading', value: r10 === null ? '—' : f(r10, 2), unit: 'MΩ' },
        { group: 'Polarization', label: 'PI = R10 / R1', value: pi === null ? '—' : f(pi, 2), unit: '' },
      ],
      steps: [
        { expr: 'R₄₀ = R_T · 2^((T − 40)/10)   (halves for every 10 °C rise)', result: `${f(r, 2)} · 2^((${f(t, 0)} − 40)/10) = ${f(rc, 2)} MΩ` },
        { expr: machine ? 'IEEE 43 minimum for windings = rated kV + 1 MΩ' : 'installation minimum (class rules) ', result: `${f(min, 2)} MΩ` },
        { expr: 'check R₄₀ ≥ minimum', result: ok ? 'yes' : 'no' },
        { expr: 'PI = 10-min / 1-min reading (≥ 2.0 for class B, F, H insulation)', result: pi === null ? 'not entered' : f(pi, 2) },
      ],
      data: { r, t, rc, min },
    };
  },
  diagram(_v, res) {
    const W = 680, H = 300;
    if (!res) return empty(W, H, 'Temperature correction', 'Enter a reading');
    const d = res.data as { r: number; t: number; rc: number; min: number };
    // R vs temperature for this insulation (same R40), log scale
    const a: Axes = { x0: 70, y0: 30, w: 400, h: 220, xmin: 0, xmax: 100, ymin: 0, ymax: 1 };
    const lmin = Math.floor(Math.log10(Math.max(1e-3, Math.min(d.min, d.rc * 0.06)))), lmax = Math.ceil(Math.log10(Math.max(d.rc * 18, d.min * 2)));
    const ly = (R: number) => (Math.log10(R) - lmin) / (lmax - lmin);
    let b = axes(a, '°C', 'MΩ (log)', (x) => f(x, 0), (y) => { const val = 10 ** (lmin + y * (lmax - lmin)); return val >= 100 ? f(val, 0) : val >= 1 ? f(val, 1) : f(val, 3); });
    b += plot(a, (T) => ly(d.rc * 2 ** ((40 - T) / 10)), 0, 100, 'curve');
    b += ln(a.x0, sy(a, ly(d.min)), a.x0 + a.w, sy(a, ly(d.min)), 'k2 stroke-only dash') + text(a.x0 + a.w - 4, sy(a, ly(d.min)) - 6, `minimum ${f(d.min, 2)} MΩ`, 'end legend');
    b += circle(sx(a, d.t), sy(a, ly(d.r)), 6, 'k1') + tag(1, sx(a, d.t) + 14, sy(a, ly(d.r)) - 12);
    b += circle(sx(a, 40), sy(a, ly(d.rc)), 6, 'k3') + text(sx(a, 40) + 10, sy(a, ly(d.rc)) + 16, `${f(d.rc, 2)} at 40 °C`, 'mono');
    b += ln(sx(a, 40), a.y0, sx(a, 40), a.y0 + a.h, 'axis');
    const lx = 492;
    b += text(lx, 52, 'Same insulation at other', 'cap') + text(lx, 68, 'temperatures', 'cap');
    b += tag(1, lx + 8, 96) + text(lx + 22, 100, 'your reading', 'legend') + circle(lx + 8, 122, 6, 'k3') + text(lx + 22, 126, 'corrected to 40 °C', 'legend');
    b += text(lx, 160, 'Readings taken hot look low;', 'legend') + text(lx, 176, 'cold readings look high.', 'legend') + text(lx, 192, 'Compare trends only at 40 °C.', 'legend');
    return svg(W, H, 'Insulation resistance against temperature with the corrected value', b);
  },
  note: 'The halving-per-10 °C rule is the general correction in IEEE Std 43; the insulation maker\'s curve, if you have it, is better. Megger with the AVR, diodes and electronics disconnected, and discharge the winding afterwards.',
  next: [{ href: '/dg-test/', label: 'D.G. Load Test megger table' }],
};

/* ================================================================== */
/* SFOC                                                                 */
/* ================================================================== */
export const sfocSpec: CalculatorSpec = {
  key: 'sfoc', base: 'tools', title: 'SFOC', section: T,
  summary: 'Specific fuel oil consumption from a fuel measurement · corrected to the ISO 3046 reference fuel · against the maker\'s figure',
  description: 'SFOC calculator for marine diesel engines: g/kWh from fuel mass or volume flow and power, corrected to the ISO 3046-1 reference lower calorific value of 42 700 kJ/kg, compared with the maker\'s shop-test SFOC and tolerance.',
  valueCount: 9, stepCount: 4, hasSide: true, hasMeter: true,
  inputs: [
    { kind: 'chips', id: 'mode', label: 'Fuel measured as', default: 'mass', options: [{ value: 'mass', label: 'Mass flow', sub: 'kg/h' }, { value: 'vol', label: 'Volume flow', sub: 'L/h + density' }] },
    { kind: 'number', id: 'kg', label: 'Fuel mass flow', unit: 'kg/h', default: 1650, min: 0, step: 1, callout: 1, showIf: { id: 'mode', in: ['mass'] } },
    { kind: 'number', id: 'lph', label: 'Fuel volume flow', unit: 'L/h', default: 1780, min: 0, step: 1, callout: 1, showIf: { id: 'mode', in: ['vol'] } },
    { kind: 'number', id: 'rho', label: 'Density at flow temperature', unit: 'kg/m³', default: 925, min: 600, max: 1100, step: 1, showIf: { id: 'mode', in: ['vol'] }, hint: 'From the BDN, corrected to the meter temperature' },
    { kind: 'number', id: 'kw', label: 'Engine power at the time', unit: 'kW', default: 9500, min: 1, step: 10, callout: 2 },
    { kind: 'number', id: 'lcv', label: 'Fuel lower calorific value', unit: 'MJ/kg', default: 40.6, min: 30, max: 50, step: 0.01, hint: 'From the fuel analysis; HFO is about 40–41' },
    { kind: 'number', id: 'maker', label: 'Maker\'s SFOC at this load (ISO)', unit: 'g/kWh', default: 172, min: 100, max: 300, step: 0.1, callout: 3 },
    { kind: 'number', id: 'tol', label: 'Tolerance', unit: '%', default: 5, min: 0, max: 15, step: 0.5, hint: 'Usually +5 % unless the contract says otherwise' },
  ],
  compute(v) {
    const kw = num(v.kw), lcv = num(v.lcv) ?? 42.7, maker = num(v.maker), tol = num(v.tol) ?? 5;
    const kg = v.mode === 'vol' ? ((num(v.lph) ?? NaN) * (num(v.rho) ?? NaN)) / 1000 : num(v.kg);
    if (!kg || !isFinite(kg) || !kw) return { error: 'Enter the fuel flow and the power' };
    const s = sfoc(kg, kw, lcv), lim = maker ? maker * (1 + tol / 100) : null;
    const dev = maker ? ((s.iso - maker) / maker) * 100 : null;
    const status: Status = lim === null ? 'info' : s.iso <= lim ? (dev! > tol * 0.7 ? 'warn' : 'pass') : 'fail';
    return {
      status,
      verdict: lim === null ? `${f(s.iso, 1)} g/kWh at ISO reference fuel` : s.iso <= lim ? `Within tolerance: ${dev! >= 0 ? '+' : ''}${f(dev!, 1)} % on the maker's figure` : `Over tolerance: +${f(dev!, 1)} % against +${f(tol, 1)} % allowed`,
      detail: `${f(kg, 1)} kg/h at ${f(kw, 0)} kW · measured ${f(s.meas, 1)} g/kWh on fuel of ${f(lcv, 2)} MJ/kg`,
      hero: { label: 'SFOC (ISO fuel)', value: f(s.iso, 1), unit: 'g/kWh', sub: '42.7 MJ/kg reference' },
      side: { label: 'Deviation', value: dev === null ? '—' : `${dev >= 0 ? '+' : ''}${f(dev, 1)}`, sub: '% on maker' },
      meter: { label: 'SFOC vs maker + tolerance', ratio: lim ? s.iso / lim : 0, text: lim ? `${f(s.iso, 1)} of ${f(lim, 1)} g/kWh` : 'no maker value', warnAt: 0.97 },
      values: [
        { group: 'Fuel', label: 'Mass flow', value: f(kg, 1), unit: 'kg/h' },
        { group: 'Fuel', label: 'Lower calorific value', value: f(lcv, 2), unit: 'MJ/kg' },
        { group: 'Fuel', label: 'Energy input', value: f((kg * lcv) / 3.6, 0), unit: 'kW' },
        { group: 'SFOC', label: 'As measured', value: f(s.meas, 1), unit: 'g/kWh' },
        { group: 'SFOC', label: 'Corrected to 42.7 MJ/kg', value: f(s.iso, 1), unit: 'g/kWh' },
        { group: 'SFOC', label: 'Thermal efficiency', value: f((3600 / (s.meas * lcv)) * 100, 1), unit: '%' },
        { group: 'Maker', label: 'Maker SFOC', value: maker ? f(maker, 1) : '—', unit: 'g/kWh' },
        { group: 'Maker', label: 'Upper limit', value: lim ? f(lim, 1) : '—', unit: 'g/kWh' },
        { group: 'Maker', label: 'Fuel above maker per day', value: maker ? f(((s.iso - maker) * kw * 24) / 1e6 * (42.7 / lcv), 2) : '—', unit: 't/day' },
      ],
      steps: [
        { expr: v.mode === 'vol' ? 'ṁ = V̇ · ρ / 1000' : 'ṁ = measured mass flow', result: `${f(kg, 1)} kg/h` },
        { expr: 'SFOC = ṁ · 1000 / P', result: `${f(s.meas, 2)} g/kWh` },
        { expr: 'SFOC_ISO = SFOC · LCV / 42.7  (ISO 3046-1 reference fuel)', result: `${f(s.iso, 2)} g/kWh` },
        { expr: 'compare with maker × (1 + tolerance)', result: lim ? `${f(lim, 1)} g/kWh` : 'no maker figure' },
      ],
      data: { iso: s.iso, meas: s.meas, maker, lim },
    };
  },
  diagram(_v, res) {
    const W = 680, H = 250;
    if (!res) return empty(W, H, 'SFOC comparison', 'Enter the fuel flow and power');
    const d = res.data as { iso: number; meas: number; maker: number | null; lim: number | null };
    const max = nice(Math.max(d.iso, d.meas, d.lim ?? 0) * 1.12);
    const bars: [string, number | null, string][] = [['Measured (actual fuel)', d.meas, 'barok'], ['Corrected to ISO fuel', d.iso, d.lim && d.iso > d.lim ? 'barbad' : 'bargood'], ['Maker (shop test)', d.maker, 'barref']];
    const L = 200, bw = 420;
    let b = '';
    bars.forEach(([label, val], i) => {
      const y = 40 + i * 56;
      b += text(20, y + 18, label, 'small');
      if (val != null) b += `<rect x="${L}" y="${y}" width="${(val / max) * bw}" height="26" rx="6" class="${bars[i][2]}"/>` + text(L + (val / max) * bw + 8, y + 18, `${f(val, 1)}`, 'mono');
    });
    if (d.lim) { const x = L + (d.lim / max) * bw; b += ln(x, 26, x, 200, 'k2 stroke-only dash') + text(x, 220, `limit ${f(d.lim, 1)} g/kWh`, 'mid legend'); }
    b += tag(1, 186, 58) + tag(3, 186, 170);
    return svg(W, H, 'SFOC measured, corrected and maker values', b);
  },
  note: 'A fair comparison also needs the same load point, ambient and charge-air conditions as the shop test (ISO 3046-1 ambient correction), and power from a torque meter rather than the load indicator where possible.',
  next: [{ href: '/sea-trial/', label: 'Sea Trial performance table' }, { href: '/predictive/', label: 'Predictive trends' }],
};

/* ================================================================== */
/* Propeller law                                                        */
/* ================================================================== */
export const propSpec: CalculatorSpec = {
  key: 'propeller-law', base: 'tools', title: 'Propeller Law', section: T,
  summary: 'Power on the propeller curve P ∝ n³ · where a reading sits · heavy or light running',
  description: 'Propeller law calculator: power on the propeller curve through MCR (P ∝ n³), the expected power at an rpm, and whether a measured point runs heavy or light against the curve.',
  valueCount: 8, stepCount: 3, hasSide: true,
  inputs: [
    { kind: 'number', id: 'mcr', label: 'MCR power', unit: 'kW', default: 9960, min: 1, step: 10, callout: 1 },
    { kind: 'number', id: 'nr', label: 'MCR speed', unit: 'rpm', default: 105, min: 1, step: 0.1, callout: 1 },
    { kind: 'number', id: 'n', label: 'Engine speed now', unit: 'rpm', default: 96, min: 1, step: 0.1, callout: 2 },
    { kind: 'number', id: 'p', label: 'Power measured now (optional)', unit: 'kW', default: 7900, min: 0, step: 10, callout: 2 },
    { kind: 'number', id: 'e', label: 'Exponent', unit: '', default: 3, min: 2, max: 4, step: 0.1, hint: '3 for a fixed-pitch propeller' },
  ],
  compute(v) {
    const mcr = num(v.mcr), nr = num(v.nr), n = num(v.n), p = num(v.p), e = num(v.e) ?? 3;
    if (!mcr || !nr || !n) return { error: 'Enter MCR, MCR rpm and the engine speed' };
    const pe = propPower(n, nr, mcr, e), dev = p ? ((p - pe) / pe) * 100 : null;
    const nAt = p ? nr * (p / mcr) ** (1 / e) : null;
    const status: Status = dev === null ? 'info' : Math.abs(dev) <= 5 ? 'pass' : 'warn';
    return {
      status,
      verdict: dev === null ? `${f(pe, 0)} kW expected at ${f(n, 1)} rpm` : Math.abs(dev) <= 5 ? `On the propeller curve (${dev >= 0 ? '+' : ''}${f(dev, 1)} %)` : dev > 0 ? `Running heavy: ${f(dev, 1)} % more power than the curve` : `Running light: ${f(-dev, 1)} % less power than the curve`,
      detail: `${f((n / nr) * 100, 1)} % speed → ${f((pe / mcr) * 100, 1)} % MCR on the curve`,
      hero: { label: 'Power on the curve', value: f(pe, 0), unit: 'kW', sub: `${f((pe / mcr) * 100, 1)} % MCR` },
      side: { label: 'Measured vs curve', value: dev === null ? '—' : `${dev >= 0 ? '+' : ''}${f(dev, 1)}`, sub: '%' },
      values: [
        { group: 'Curve', label: 'Speed ratio n/n_MCR', value: f(n / nr, 3), unit: '' },
        { group: 'Curve', label: 'Power on curve', value: f(pe, 0), unit: 'kW' },
        { group: 'Curve', label: 'Load on curve', value: f((pe / mcr) * 100, 1), unit: '% MCR' },
        { group: 'Curve', label: 'Torque ratio (∝ n²)', value: f((n / nr) ** (e - 1), 3), unit: '' },
        { group: 'Measured', label: 'Power', value: p ? f(p, 0) : '—', unit: 'kW' },
        { group: 'Measured', label: 'Load', value: p ? f((p / mcr) * 100, 1) : '—', unit: '% MCR' },
        { group: 'Measured', label: 'Deviation from curve', value: dev === null ? '—' : f(dev, 1), unit: '%' },
        { group: 'Measured', label: 'rpm the curve gives for this power', value: nAt ? f(nAt, 1) : '—', unit: 'rpm' },
      ],
      steps: [
        { expr: 'P = P_MCR · (n / n_MCR)^e', result: `${f(mcr, 0)} · (${f(n, 1)}/${f(nr, 1)})^${f(e, 1)} = ${f(pe, 0)} kW` },
        { expr: 'deviation = (P_measured − P_curve) / P_curve', result: dev === null ? '—' : `${f(dev, 2)} %` },
        { expr: 'n for the measured power = n_MCR · (P / P_MCR)^(1/e)', result: nAt ? `${f(nAt, 1)} rpm` : '—' },
      ],
      data: { mcr, nr, n, p, e, pe },
    };
  },
  diagram(_v, res) {
    const W = 680, H = 320;
    if (!res) return empty(W, H, 'Propeller curve', 'Enter MCR and speed');
    const d = res.data as { mcr: number; nr: number; n: number; p: number | null; e: number; pe: number };
    const a: Axes = { x0: 70, y0: 26, w: 440, h: 250, xmin: 0, xmax: 110, ymin: 0, ymax: 110 };
    let b = axes(a, '% MCR speed', '% MCR power', (x) => f(x, 0), (y) => f(y, 0));
    b += plot(a, (x) => 100 * (x / 100) ** d.e, 0, 105, 'curve');
    b += plot(a, (x) => 105 * (x / 100) ** d.e, 0, 102, 'curve2');
    b += plot(a, (x) => 95 * (x / 100) ** d.e, 0, 106, 'curve2');
    const nx = (d.n / d.nr) * 100;
    b += circle(sx(a, nx), sy(a, (d.pe / d.mcr) * 100), 5, 'k1');
    if (d.p) b += circle(sx(a, nx), sy(a, (d.p / d.mcr) * 100), 7, 'k2') + tag(2, sx(a, nx) + 16, sy(a, (d.p / d.mcr) * 100) - 12);
    b += ln(sx(a, 100), sy(a, 0), sx(a, 100), sy(a, 100), 'axis') + text(sx(a, 100), sy(a, 100) - 6, 'MCR', 'mid legend');
    const lx = 528;
    b += text(lx, 50, 'Propeller curve', 'cap') + `<line x1="${lx}" y1="72" x2="${lx + 26}" y2="72" class="curve"/>` + text(lx + 32, 76, 'P ∝ nᵉ', 'legend');
    b += `<line x1="${lx}" y1="94" x2="${lx + 26}" y2="94" class="curve2"/>` + text(lx + 32, 98, '±5 % band', 'legend');
    b += tag(2, lx + 8, 122) + text(lx + 22, 126, 'measured point', 'legend');
    b += text(lx, 160, 'Above the curve: heavy', 'legend') + text(lx, 176, '(fouling, weather, draught).', 'legend') + text(lx, 200, 'Below: light running.', 'legend');
    return svg(W, H, 'Propeller curve with the measured point', b);
  },
  note: 'A clean hull in calm water at trial draught runs close to the curve. In service the operating curve moves left (heavy running) as the hull fouls and in head weather; the engine layout normally keeps a light-running margin of a few per cent for this.',
  next: [{ href: '/tools/admiralty/', label: 'Admiralty Coefficient' }, { href: '/sea-trial/', label: 'Sea Trial' }],
};

/* ================================================================== */
/* Admiralty coefficient                                                */
/* ================================================================== */
export const admiraltySpec: CalculatorSpec = {
  key: 'admiralty', base: 'tools', title: 'Admiralty Coefficient', section: T,
  summary: 'C = Δ^⅔·V³/P from a trial point · power at another speed or displacement · speed–power curve',
  description: 'Admiralty coefficient calculator: work out C = Δ^(2/3)·V³/P from a sea trial or service point and estimate the power needed at another speed or displacement.',
  valueCount: 8, stepCount: 3, hasSide: true,
  inputs: [
    { kind: 'number', id: 'd1', label: 'Displacement at the known point', unit: 't', default: 42000, min: 1, step: 100, callout: 1 },
    { kind: 'number', id: 'v1', label: 'Speed at the known point', unit: 'kn', default: 14.5, min: 0.1, step: 0.1, callout: 1 },
    { kind: 'number', id: 'p1', label: 'Shaft power at the known point', unit: 'kW', default: 7600, min: 1, step: 10, callout: 1 },
    { kind: 'number', id: 'd2', label: 'New displacement', unit: 't', default: 58000, min: 1, step: 100, callout: 2 },
    { kind: 'number', id: 'v2', label: 'New speed', unit: 'kn', default: 13.5, min: 0.1, step: 0.1, callout: 2 },
  ],
  compute(v) {
    const d1 = num(v.d1), v1 = num(v.v1), p1 = num(v.p1), d2 = num(v.d2) ?? num(v.d1), v2 = num(v.v2) ?? num(v.v1);
    if (!d1 || !v1 || !p1 || !d2 || !v2) return { error: 'Enter displacement, speed and power for the known point, and the new condition' };
    const c = admiralty(d1, v1, p1), p2 = admiraltyPower(c, d2, v2);
    return {
      status: 'info',
      verdict: `About ${f(p2, 0)} kW for ${f(v2, 1)} kn at ${f(d2, 0)} t`,
      detail: `Admiralty coefficient ${f(c, 0)} from the known point · change in power ${p2 >= p1 ? '+' : ''}${f(((p2 - p1) / p1) * 100, 1)} %`,
      hero: { label: 'Power needed', value: f(p2, 0), unit: 'kW', sub: `at ${f(v2, 1)} kn` },
      side: { label: 'Admiralty C', value: f(c, 0), sub: 't^⅔·kn³/kW' },
      values: [
        { group: 'Known point', label: 'Displacement', value: f(d1, 0), unit: 't' },
        { group: 'Known point', label: 'Speed', value: f(v1, 2), unit: 'kn' },
        { group: 'Known point', label: 'Power', value: f(p1, 0), unit: 'kW' },
        { group: 'New condition', label: 'Displacement ratio', value: f(d2 / d1, 3), unit: '' },
        { group: 'New condition', label: 'Speed ratio', value: f(v2 / v1, 3), unit: '' },
        { group: 'New condition', label: 'Power', value: f(p2, 0), unit: 'kW' },
        { group: 'New condition', label: 'Speed for the same power', value: f(v1 * (d1 / d2) ** (2 / 9), 2), unit: 'kn' },
        { group: 'New condition', label: 'Change in power', value: f(((p2 - p1) / p1) * 100, 1), unit: '%' },
      ],
      steps: [
        { expr: 'C = Δ₁^(2/3) · V₁³ / P₁', result: f(c, 1) },
        { expr: 'P₂ = Δ₂^(2/3) · V₂³ / C', result: `${f(p2, 0)} kW` },
        { expr: 'same power, new displacement: V₂ = V₁ · (Δ₁/Δ₂)^(2/9)', result: `${f(v1 * (d1 / d2) ** (2 / 9), 2)} kn` },
      ],
      data: { c, d1, d2, v1, v2, p1, p2 },
    };
  },
  diagram(_v, res) {
    const W = 680, H = 320;
    if (!res) return empty(W, H, 'Speed–power curve', 'Enter the known point');
    const d = res.data as { c: number; d1: number; d2: number; v1: number; v2: number; p1: number; p2: number };
    const vmax = Math.ceil(Math.max(d.v1, d.v2) * 1.2), pmax = nice(Math.max(admiraltyPower(d.c, Math.max(d.d1, d.d2), vmax), d.p1, d.p2) * 1.05);
    const a: Axes = { x0: 72, y0: 26, w: 440, h: 250, xmin: 0, xmax: vmax, ymin: 0, ymax: pmax };
    let b = axes(a, 'kn', 'kW', (x) => f(x, 0), (y) => f(y, 0));
    b += plot(a, (s) => admiraltyPower(d.c, d.d1, s), 0, vmax, 'curve');
    b += plot(a, (s) => admiraltyPower(d.c, d.d2, s), 0, vmax, 'curve2');
    b += circle(sx(a, d.v1), sy(a, d.p1), 6, 'k1') + tag(1, sx(a, d.v1) - 16, sy(a, d.p1) - 12);
    b += circle(sx(a, d.v2), sy(a, d.p2), 6, 'k2') + tag(2, sx(a, d.v2) + 16, sy(a, d.p2) - 12);
    const lx = 530;
    b += `<line x1="${lx}" y1="60" x2="${lx + 26}" y2="60" class="curve"/>` + text(lx + 32, 64, `${f(d.d1, 0)} t`, 'legend');
    b += `<line x1="${lx}" y1="82" x2="${lx + 26}" y2="82" class="curve2"/>` + text(lx + 32, 86, `${f(d.d2, 0)} t`, 'legend');
    b += text(lx, 120, 'Power rises with the cube', 'legend') + text(lx, 136, 'of speed: 10 % more speed', 'legend') + text(lx, 152, 'needs about 33 % more power.', 'legend');
    return svg(W, H, 'Speed–power curves at two displacements', b);
  },
  note: 'A first estimate only: C is not constant across a wide speed range, with trim, or between a clean and fouled hull. Use it to compare like with like, such as trial against service performance at similar draught.',
  next: [{ href: '/tools/propeller-law/', label: 'Propeller Law' }],
};

/* ================================================================== */
/* Measured mile                                                        */
/* ================================================================== */
const secs = (x: number | null) => (x && x > 0 ? x : null);
export const mileSpec: CalculatorSpec = {
  key: 'measured-mile', base: 'tools', title: 'Measured Mile Speed', section: T,
  summary: 'Speed from timed runs in alternating directions · mean of means removes steady and changing current',
  description: 'Measured mile and speed trial calculator: speed of each run over a known distance in alternating directions, the mean of means that cancels current, and the current itself.',
  valueCount: 9, stepCount: 4, hasSide: true,
  inputs: [
    { kind: 'number', id: 'nm', label: 'Distance of the run', unit: 'NM', default: 1, min: 0.1, step: 0.01, hint: 'Measured mile, or the distance from DGPS' },
    { kind: 'number', id: 't1', label: 'Run 1 time (outbound)', unit: 's', default: 251, min: 1, step: 0.1, callout: 1 },
    { kind: 'number', id: 't2', label: 'Run 2 time (return)', unit: 's', default: 268, min: 1, step: 0.1, callout: 2 },
    { kind: 'number', id: 't3', label: 'Run 3 time (outbound)', unit: 's', default: 252, min: 1, step: 0.1, callout: 1, hint: 'Leave empty for a double run' },
    { kind: 'number', id: 't4', label: 'Run 4 time (return)', unit: 's', default: null, min: 1, step: 0.1, callout: 2 },
    { kind: 'number', id: 'contract', label: 'Contract speed (optional)', unit: 'kn', default: 14, min: 0, step: 0.01 },
  ],
  compute(v) {
    const nm = num(v.nm), ts = [num(v.t1), num(v.t2), num(v.t3), num(v.t4)].map(secs);
    const used: number[] = []; for (const t of ts) { if (t === null) break; used.push(t); }
    if (!nm || used.length < 2) return { error: 'Enter the distance and at least two run times in opposite directions' };
    const sp = used.map((t) => runSpeed(nm, t)), mom = meanOfMeans(sp), simple = sp.reduce((a, b) => a + b, 0) / sp.length;
    const current = (sp[0] - sp[1]) / 2, contract = num(v.contract);
    const status: Status = contract ? (mom >= contract ? 'pass' : 'fail') : 'info';
    const weights = used.length === 2 ? '(V₁ + V₂)/2' : used.length === 3 ? '(V₁ + 2V₂ + V₃)/4' : '(V₁ + 3V₂ + 3V₃ + V₄)/8';
    return {
      status,
      verdict: contract ? (mom >= contract ? `Contract speed met: ${f(mom, 2)} kn` : `${f(contract - mom, 2)} kn short of the ${f(contract, 2)} kn contract speed`) : `Mean of means ${f(mom, 2)} kn`,
      detail: `${used.length} runs over ${f(nm, 2)} NM · current about ${f(Math.abs(current), 2)} kn ${current >= 0 ? 'with run 1' : 'against run 1'}`,
      hero: { label: 'Mean of means', value: f(mom, 2), unit: 'kn', sub: weights },
      side: { label: 'Current', value: f(Math.abs(current), 2), sub: 'kn (from runs 1–2)' },
      values: sp.map((s, i) => ({ group: 'Runs', label: `Run ${i + 1} (${i % 2 ? 'return' : 'outbound'})`, value: f(s, 3), unit: 'kn' }))
        .concat([
          { group: 'Result', label: 'Simple average', value: f(simple, 3), unit: 'kn' },
          { group: 'Result', label: 'Mean of means', value: f(mom, 3), unit: 'kn' },
          { group: 'Result', label: 'Difference', value: f(simple - mom, 3), unit: 'kn' },
          { group: 'Result', label: 'Contract margin', value: contract ? f(mom - contract, 2) : '—', unit: 'kn' },
        ]),
      steps: [
        { expr: 'V = 3600 · distance / time', result: sp.map((s) => f(s, 3)).join(' · ') + ' kn' },
        { expr: 'average each neighbouring pair, then the pairs again, until one value is left', result: f(mom, 3) + ' kn' },
        { expr: `for ${used.length} runs that equals ${weights}`, result: f(mom, 3) + ' kn' },
        { expr: 'current ≈ (V₁ − V₂) / 2', result: `${f(current, 2)} kn` },
      ],
      data: { sp, mom, contract },
    };
  },
  diagram(_v, res) {
    const W = 680, H = 280;
    if (!res) return empty(W, H, 'Runs', 'Enter at least two run times');
    const d = res.data as { sp: number[]; mom: number; contract: number | null };
    const lo = Math.floor(Math.min(...d.sp, d.contract ?? Infinity) - 0.5), hi = Math.ceil(Math.max(...d.sp, d.contract ?? 0) + 0.5);
    const a: Axes = { x0: 70, y0: 26, w: 440, h: 210, xmin: 0.5, xmax: d.sp.length + 0.5, ymin: lo, ymax: hi };
    let b = axes(a, 'run', 'kn', (x) => (Math.abs(x - Math.round(x)) < 0.01 ? f(x, 0) : ''), (y) => f(y, 1));
    d.sp.forEach((s, i) => {
      const x = sx(a, i + 1), k = (i % 2 ? 2 : 1) as 1 | 2;
      b += `<rect x="${x - 22}" y="${sy(a, s)}" width="44" height="${sy(a, lo) - sy(a, s)}" rx="5" class="${k === 1 ? 'barref' : 'bargood'}"/>`;
      b += text(x, sy(a, s) - 6, f(s, 2), 'mid mono') + tag(k, x, sy(a, lo) - 16);
    });
    b += ln(a.x0, sy(a, d.mom), a.x0 + a.w, sy(a, d.mom), 'k3 stroke-only') + text(a.x0 + a.w + 6, sy(a, d.mom) + 4, `mean of means ${f(d.mom, 2)}`, 'legend');
    if (d.contract) b += ln(a.x0, sy(a, d.contract), a.x0 + a.w, sy(a, d.contract), 'k2 stroke-only dash') + text(a.x0 + a.w + 6, sy(a, d.contract) + 4, `contract ${f(d.contract, 2)}`, 'legend');
    return svg(W, H, 'Run speeds in alternating directions with the mean of means', b);
  },
  note: 'Runs must be at the same engine setting, with enough run-in to reach steady speed. Trials to ISO 15016 / ITTC 7.5-04-01-01.1 also correct for wind, waves, water depth and displacement before comparing with the contract.',
  next: [{ href: '/sea-trial/', label: 'Sea Trial speed table' }],
};

/* ================================================================== */
/* Steering gear timing                                                 */
/* ================================================================== */
export const steeringSpec: CalculatorSpec = {
  key: 'steering', base: 'tools', title: 'Steering Gear Timing', section: T,
  summary: 'Hard-over test against SOLAS II-1/29 · main gear 35° → 30° in 28 s · auxiliary gear 15° → 15° in 60 s',
  description: 'Steering gear test calculator: rudder rate and time for the SOLAS II-1/29 hard-over test of the main (35° one side to 30° the other in 28 s) and auxiliary steering gear (15° to 15° in 60 s).',
  valueCount: 7, stepCount: 3, hasSide: true, hasMeter: true,
  inputs: [
    { kind: 'chips', id: 'gear', label: 'Gear tested', default: 'main', options: [{ value: 'main', label: 'Main', sub: '35° → 30° in 28 s' }, { value: 'aux', label: 'Auxiliary', sub: '15° → 15° in 60 s' }] },
    { kind: 'number', id: 'a1', label: 'Start angle (one side)', unit: '°', default: 35, min: 0, max: 45, step: 0.5, callout: 1 },
    { kind: 'number', id: 'a2', label: 'End angle (other side)', unit: '°', default: 30, min: 0, max: 45, step: 0.5, callout: 2 },
    { kind: 'number', id: 't', label: 'Time taken', unit: 's', default: 24.5, min: 0.1, step: 0.1, callout: 3 },
    { kind: 'check', id: 'full', label: 'Deepest seagoing draught and max. service speed (aux: ½ speed or 7 kn)', default: false },
  ],
  compute(v) {
    const a1 = num(v.a1), a2 = num(v.a2), t = num(v.t), aux = v.gear === 'aux';
    if (a1 === null || a2 === null || !t) return { error: 'Enter both angles and the time' };
    const sweep = a1 + a2, rate = sweep / t, req = aux ? { from: 15, to: 15, t: 60 } : { from: 35, to: 30, t: 28 };
    const reqSweep = req.from + req.to, tEq = reqSweep / rate, ok = tEq <= req.t;
    const covers = a1 >= req.from && a2 >= req.to;
    const status: Status = !ok ? 'fail' : !v.full || !covers ? 'warn' : 'pass';
    return {
      status,
      verdict: !ok ? `Too slow: ${f(tEq, 1)} s for ${req.from}° → ${req.to}° (limit ${req.t} s)` : `${f(tEq, 1)} s for ${req.from}° → ${req.to}°, inside ${req.t} s`,
      detail: `${f(sweep, 1)}° swept in ${f(t, 1)} s = ${f(rate, 2)} °/s${!covers ? ' · the run did not cover the full required angles' : ''}${!v.full ? ' · trial not at deepest draught / full speed: class may accept it by an approved method (IACS UI SC246)' : ''}`,
      hero: { label: `${req.from}° → ${req.to}° time`, value: f(tEq, 1), unit: 's', sub: `limit ${req.t} s` },
      side: { label: 'Rudder rate', value: f(rate, 2), sub: '°/s' },
      meter: { label: 'Time vs SOLAS limit', ratio: tEq / req.t, text: `${f(tEq, 1)} of ${req.t} s`, warnAt: 0.85 },
      values: [
        { group: 'Test', label: 'Swept angle', value: f(sweep, 1), unit: '°' },
        { group: 'Test', label: 'Time', value: f(t, 1), unit: 's' },
        { group: 'Test', label: 'Average rate', value: f(rate, 2), unit: '°/s' },
        { group: 'SOLAS', label: 'Required sweep', value: f(reqSweep, 0), unit: '°' },
        { group: 'SOLAS', label: 'Time for required sweep', value: f(tEq, 1), unit: 's' },
        { group: 'SOLAS', label: 'Limit', value: f(req.t, 0), unit: 's' },
        { group: 'SOLAS', label: 'Rate needed', value: f(reqSweep / req.t, 2), unit: '°/s' },
      ],
      steps: [
        { expr: 'rate = (start + end angle) / time', result: `${f(sweep, 1)} / ${f(t, 1)} = ${f(rate, 3)} °/s` },
        { expr: `time for ${req.from}° → ${req.to}° = ${reqSweep}° / rate`, result: `${f(tEq, 2)} s` },
        { expr: `SOLAS II-1/29.${aux ? '4' : '3'}: ≤ ${req.t} s`, result: ok ? 'met' : 'not met' },
      ],
      data: { a1, a2, t, req },
    };
  },
  diagram(_v, res) {
    const W = 680, H = 300;
    if (!res) return empty(W, H, 'Rudder sweep', 'Enter the test');
    const d = res.data as { a1: number; a2: number; t: number; req: { from: number; to: number; t: number } };
    const cx = 230, cy = 60, R = 200, r = (deg: number) => Math.PI / 2 + (deg * Math.PI) / 180;
    let b = '';
    b += arc(cx, cy, R, r(-45), r(45), 'ring');
    for (let a = -40; a <= 40; a += 10) { const t = r(a); b += ln(cx + Math.cos(t) * (R - 8), cy + Math.sin(t) * (R - 8), cx + Math.cos(t) * R, cy + Math.sin(t) * R, 'grid') + text(cx + Math.cos(t) * (R + 16), cy + Math.sin(t) * (R + 16) + 4, `${Math.abs(a)}°`, 'mid cap'); }
    b += arc(cx, cy, R - 30, r(-d.req.from), r(d.req.to), 'k2 stroke-only dash');
    b += arc(cx, cy, R - 50, r(-d.a1), r(d.a2), 'k3 stroke-only');
    const p1 = r(-d.a1), p2 = r(d.a2);
    b += ln(cx, cy, cx + Math.cos(p1) * (R - 4), cy + Math.sin(p1) * (R - 4), 'k1 stroke-only') + ln(cx, cy, cx + Math.cos(p2) * (R - 4), cy + Math.sin(p2) * (R - 4), 'k2 stroke-only');
    b += tag(1, cx + Math.cos(p1) * (R - 70), cy + Math.sin(p1) * (R - 70)) + tag(2, cx + Math.cos(p2) * (R - 70), cy + Math.sin(p2) * (R - 70));
    b += `<rect x="${cx - 14}" y="${cy - 30}" width="28" height="30" rx="5" class="block"/>` + text(cx, cy - 36, 'rudder stock (looking down, bow up)', 'mid cap');
    b += text(cx - 140, cy + 20, 'PORT', 'mid legend') + text(cx + 140, cy + 20, 'STBD', 'mid legend');
    const lx = 470;
    b += tag(3, lx + 8, 70) + text(lx + 22, 74, `test sweep in ${f(d.t, 1)} s`, 'legend');
    b += `<line x1="${lx}" y1="96" x2="${lx + 18}" y2="96" class="k2 stroke-only dash"/>` + text(lx + 24, 100, `SOLAS ${d.req.from}° → ${d.req.to}° in ${d.req.t} s`, 'legend');
    return svg(W, H, 'Rudder sweep from one side to the other against the SOLAS test angles', b);
  },
  note: 'Time from the order to the rudder reaching the end angle, using the rudder angle indicator at the steering gear. Test each power unit and each control system. Where the trial cannot be at deepest draught and full speed, class may accept compliance shown by an approved method (IACS UI SC246).',
  next: [{ href: '/sea-trial/', label: 'Sea Trial steering record' }, { href: '/limits/', label: 'Rules & Limits' }],
};

/* ================================================================== */
/* Emergency generator fuel                                             */
/* ================================================================== */
export const egFuelSpec: CalculatorSpec = {
  key: 'eg-endurance', base: 'tools', title: 'Emergency Gen Fuel', section: T,
  summary: 'Fuel the emergency generator burns · tank endurance against the SOLAS period (18 h cargo / 36 h passenger)',
  description: 'Emergency generator fuel calculator: litres per hour from load and SFOC, the fuel needed for the SOLAS period (18 hours cargo ships, 36 hours passenger ships) and how long the service tank lasts.',
  valueCount: 8, stepCount: 4, hasSide: true, hasMeter: true,
  inputs: [
    { kind: 'chips', id: 'ship', label: 'Ship type', default: '18', options: [{ value: '18', label: 'Cargo ship', sub: '18 h · SOLAS II-1/43' }, { value: '36', label: 'Passenger ship', sub: '36 h · SOLAS II-1/42' }] },
    { kind: 'number', id: 'load', label: 'Emergency load (from load analysis)', unit: 'kW', default: 180, min: 1, step: 1, callout: 1 },
    { kind: 'number', id: 'sfoc', label: 'SFOC at that load', unit: 'g/kWh', default: 235, min: 150, max: 400, step: 1, hint: 'Small high-speed sets: about 210–250' },
    { kind: 'number', id: 'rho', label: 'Fuel density', unit: 'kg/L', default: 0.85, min: 0.7, max: 1, step: 0.005, hint: 'Gas oil about 0.84–0.86' },
    { kind: 'number', id: 'tank', label: 'Service tank capacity', unit: 'L', default: 1500, min: 1, step: 10, callout: 2 },
    { kind: 'number', id: 'use', label: 'Usable part of the tank', unit: '%', default: 90, min: 10, max: 100, step: 1 },
  ],
  compute(v) {
    const load = num(v.load), sf = num(v.sfoc), rho = num(v.rho), tank = num(v.tank), use = num(v.use) ?? 90, hours = parseFloat(String(v.ship)) || 18;
    if (!load || !sf || !rho || !tank) return { error: 'Enter the load, SFOC, density and tank size' };
    const r = egFuel({ load, sfoc: sf, density: rho, hours, tankL: tank, usable: use });
    const ok = r.enduranceH >= hours;
    return {
      status: ok ? 'pass' : 'fail',
      verdict: ok ? `Tank lasts ${f(r.enduranceH, 1)} h, more than the ${hours} h required` : `Tank too small: ${f(r.enduranceH, 1)} h against ${hours} h`,
      detail: `${f(r.lPerH, 1)} L/h at ${f(load, 0)} kW · ${f(r.needL, 0)} L needed for ${hours} h · usable tank ${f((tank * use) / 100, 0)} L`,
      hero: { label: 'Endurance', value: f(r.enduranceH, 1), unit: 'h', sub: `required ${hours} h` },
      side: { label: 'Fuel for the period', value: f(r.needL, 0), sub: 'L' },
      meter: { label: 'Fuel needed vs usable tank', ratio: r.needL / ((tank * use) / 100), text: `${f(r.needL, 0)} of ${f((tank * use) / 100, 0)} L`, warnAt: 0.85 },
      values: [
        { group: 'Consumption', label: 'Fuel mass flow', value: f(r.kgPerH, 1), unit: 'kg/h' },
        { group: 'Consumption', label: 'Fuel volume flow', value: f(r.lPerH, 1), unit: 'L/h' },
        { group: 'Period', label: 'SOLAS period', value: f(hours, 0), unit: 'h' },
        { group: 'Period', label: 'Fuel needed', value: f(r.needL, 0), unit: 'L' },
        { group: 'Tank', label: 'Usable volume', value: f((tank * use) / 100, 0), unit: 'L' },
        { group: 'Tank', label: 'Endurance', value: f(r.enduranceH, 1), unit: 'h' },
        { group: 'Tank', label: 'Margin', value: f(r.enduranceH - hours, 1), unit: 'h' },
        { group: 'Tank', label: 'Smallest usable tank', value: f(r.needL, 0), unit: 'L' },
      ],
      steps: [
        { expr: 'ṁ = P · SFOC / 1000', result: `${f(r.kgPerH, 2)} kg/h` },
        { expr: 'V̇ = ṁ / ρ', result: `${f(r.lPerH, 2)} L/h` },
        { expr: `fuel for the period = V̇ · ${hours} h`, result: `${f(r.needL, 0)} L` },
        { expr: 'endurance = usable tank / V̇', result: `${f(r.enduranceH, 2)} h` },
      ],
      data: { need: r.needL, usable: (tank * use) / 100, tank, hours, end: r.enduranceH },
    };
  },
  diagram(_v, res) {
    const W = 680, H = 280;
    if (!res) return empty(W, H, 'Tank', 'Enter the load and tank');
    const d = res.data as { need: number; usable: number; tank: number; hours: number; end: number };
    const top = 40, h = 200, x = 90, w = 150, scale = h / Math.max(d.tank, d.need) ;
    let b = `<rect x="${x}" y="${top}" width="${w}" height="${h}" rx="10" class="receiver"/>`;
    const uh = d.usable * scale, nh = Math.min(d.need, Math.max(d.tank, d.need)) * scale;
    b += `<rect x="${x + 4}" y="${top + h - uh}" width="${w - 8}" height="${uh - 4}" rx="6" class="fluid"/>`;
    b += ln(x - 16, top + h - nh, x + w + 16, top + h - nh, d.need <= d.usable ? 'k1 stroke-only' : 'k2 stroke-only') + text(x + w + 22, top + h - nh + 4, `needed for ${d.hours} h: ${f(d.need, 0)} L`, 'legend');
    b += text(x + w + 22, top + h - uh + 18, `usable ${f(d.usable, 0)} L`, 'legend');
    b += tag(2, x - 26, top + 14) + text(x + w / 2, top + h + 22, `tank ${f(d.tank, 0)} L`, 'mid cap');
    const bx = 420, bw = 220, by = 120;
    b += text(bx, by - 24, 'Hours the tank lasts', 'cap');
    const m = Math.max(d.end, d.hours) * 1.15;
    b += `<rect x="${bx}" y="${by}" width="${bw}" height="22" rx="6" class="vtrack"/>`;
    b += `<rect x="${bx}" y="${by}" width="${(Math.min(d.end, m) / m) * bw}" height="22" rx="6" class="${d.end >= d.hours ? 'bargood' : 'barbad'}"/>`;
    b += ln(bx + (d.hours / m) * bw, by - 8, bx + (d.hours / m) * bw, by + 30, 'k2 stroke-only') + text(bx + (d.hours / m) * bw, by + 46, `${d.hours} h`, 'mid legend');
    b += text(bx, by + 72, `${f(d.end, 1)} h`, 'big');
    return svg(W, H, 'Emergency generator tank volume and endurance', b);
  },
  note: 'Use the emergency load from the electrical load analysis for the SOLAS services, not the set\'s rating. Some services need only 3 h or 30 min; the periods here are the longest that apply (SOLAS II-1/42.2 and 43.2). The fuel must have a flashpoint of at least 43 °C.',
  next: [{ href: '/emergency-generator/', label: 'Emergency Generator test' }],
};

export const toolSpecs = [loadShareSpec, insulationSpec, sfocSpec, propSpec, admiraltySpec, mileSpec, steeringSpec, egFuelSpec];
export { esc };
