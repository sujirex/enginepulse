/** Pure engineering calculations behind the EnginePulse tools (unit-tested in tests/). */

/** Generators in parallel on droop. Each set: f = f0 − (droop/100)·fr·(P/Prated). Returns the common frequency and kW per set. */
export function loadShare(sets: { rated: number; droop: number; f0: number }[], load: number, fr: number) {
  const k = sets.map((s) => s.rated / ((s.droop / 100) * fr));          // kW per Hz
  const f = (sets.reduce((a, s, i) => a + s.f0 * k[i], 0) - load) / k.reduce((a, b) => a + b, 0);
  const p = sets.map((s, i) => (s.f0 - f) * k[i]);
  const totalRated = sets.reduce((a, s) => a + s.rated, 0), largest = Math.max(...sets.map((s) => s.rated));
  const rows = sets.map((s, i) => {
    const prop = (load * s.rated) / totalRated, dev = p[i] - prop;
    const lim = Math.min(0.15 * largest, 0.25 * s.rated);                   // IACS UR M3.2.6
    return { p: p[i], prop, dev, lim, ok: Math.abs(dev) <= lim, pct: (p[i] / s.rated) * 100 };
  });
  return { f, rows, loadPct: (load / totalRated) * 100 };
}

/** Insulation resistance corrected to 40 °C (halves per 10 °C rise, IEEE 43 rule of thumb) */
export const irTo40 = (r: number, tC: number) => r * 2 ** ((tC - 40) / 10);

/** SFOC in g/kWh from fuel mass flow (kg/h) and power (kW); ISO-corrected to 42.7 MJ/kg */
export function sfoc(kgPerH: number, kW: number, lcv: number, ref = 42.7) {
  const meas = (kgPerH * 1000) / kW;
  return { meas, iso: (meas * lcv) / ref };
}

/** Propeller law: power at rpm n on the curve through (nr, Pr) with exponent e */
export const propPower = (n: number, nr: number, pr: number, e = 3) => pr * (n / nr) ** e;

/** Admiralty coefficient C = Δ^(2/3)·V³/P, and power at another speed/displacement with the same C */
export const admiralty = (disp: number, v: number, p: number) => (disp ** (2 / 3) * v ** 3) / p;
export const admiraltyPower = (c: number, disp: number, v: number) => (disp ** (2 / 3) * v ** 3) / c;

/** Speeds over a measured distance and the mean of means (alternating directions) */
export function meanOfMeans(speeds: number[]): number {
  let s = speeds.slice();
  while (s.length > 1) s = s.slice(1).map((v, i) => (v + s[i]) / 2);
  return s[0];
}
export const runSpeed = (nm: number, seconds: number) => (nm * 3600) / seconds;

/** Fuel for the emergency generator: litres for h hours, and endurance of a tank */
export function egFuel(o: { load: number; sfoc: number; density: number; hours: number; tankL: number; usable: number }) {
  const kgPerH = (o.load * o.sfoc) / 1000, lPerH = kgPerH / o.density;
  return { kgPerH, lPerH, needL: lPerH * o.hours, enduranceH: (o.tankL * o.usable / 100) / lPerH };
}
