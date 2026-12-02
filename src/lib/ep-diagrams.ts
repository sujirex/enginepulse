/** Module diagrams: pure functions returning SVG markup (styled by .dg classes in tokens.css). */
import { svg, text, line, circle, path, poly, esc } from './svg';

const fx = (x: number, d = 1) => (isFinite(x) ? x.toFixed(d) : '—');

/* ------------------------------------------------------------------ */
/* Engine systems schematic (commissioning)                             */
/* ------------------------------------------------------------------ */
export function engineSystems() {
  const W = 760, H = 380;
  let b = '';
  // engine block with cylinders
  b += `<rect x="250" y="120" width="260" height="150" rx="10" class="block"/>`;
  for (let i = 0; i < 6; i++) b += `<rect x="${266 + i * 40}" y="134" width="30" height="58" rx="4" class="body"/>`;
  b += `<rect x="262" y="206" width="236" height="48" rx="6" class="body2"/>`;
  b += text(380, 234, 'Crankcase · main bearings', 'mid small');
  b += text(250, 46, 'Main / generator engine', 'big');
  // exhaust + turbo
  b += `<rect x="262" y="58" width="236" height="22" rx="6" class="hot"/>` + text(380, 73, 'Exhaust manifold', 'mid small');
  b += line(281, 134, 281, 80) + line(321, 134, 321, 80) + line(361, 134, 361, 80) + line(401, 134, 401, 80) + line(441, 134, 441, 80) + line(481, 134, 481, 80);
  b += circle(560, 69, 22, 'pump') + text(560, 73, 'T/C', 'mid small') + line(498, 69, 538, 69, 'line');
  // systems (left side)
  const sys: [string, number, string][] = [['Fuel oil', 140, 'k4'], ['Lube oil', 205, 'k5'], ['Jacket cooling water', 255, 'k1'], ['Starting air', 315, 'k6']];
  for (const [name, y, k] of sys) {
    b += `<rect x="20" y="${y - 16}" width="150" height="32" rx="8" class="block"/>` + text(95, y + 4, name, 'mid small');
    b += `<path d="M170 ${y} H250" class="${k} stroke-only"/>`;
  }
  b += `<path d="M170 315 H220 V262 H250" class="k6 stroke-only"/>`;
  // numbered trip points (match the safety table order)
  const trips: [number, number, string][] = [
    [356, 300, 'Overspeed (mech.)'], [404, 300, 'Overspeed (elec.)'], [232, 194, 'LO press. shutdown'], [232, 268, 'JCW temp. shutdown'], [520, 96, 'Exh. temp. shutdown'],
    [522, 232, 'Crankcase press.'], [214, 216, 'LO press. alarm'], [270, 196, 'LO temp. alarm'], [600, 274, 'E-stop local'], [690, 274, 'E-stop remote'],
  ];
  // speed pickup + e-stops
  b += circle(380, 288, 11, 'pump') + line(380, 270, 380, 277) + text(380, 330, 'Speed pick-up / governor', 'mid cap');
  b += `<rect x="580" y="284" width="40" height="30" rx="6" class="barbad"/><rect x="670" y="284" width="40" height="30" rx="6" class="barbad"/>`;
  b += text(600, 335, 'Local', 'mid cap') + text(690, 335, 'Remote', 'mid cap');
  trips.forEach(([x, y], i) => {
    const k = ((i % 6) + 1) as 1 | 2 | 3 | 4 | 5 | 6;
    b += `<g class="tag t${k}"><circle cx="${x}" cy="${y}" r="9.5" class="k${k}"/><text x="${x}" y="${y + 4}">${i + 1}</text></g>`;
  });
  b += text(380, 360, 'Numbers = safety devices in table B, in the same order', 'mid legend');
  return svg(W, H, 'Engine systems schematic with safety device positions', b);
}

/* ------------------------------------------------------------------ */
/* Governor / AVR transient plot (DG and emergency generator)           */
/* All readings are absolute (Hz, V); the plot shows % of rated.         */
/* ------------------------------------------------------------------ */
export interface Transient {
  ratedHz: number | null; ratedV: number | null; preHz: number | null; preV: number | null;
  offHz: number | null; offV: number | null; offRec: number | null;
  onHz: number | null; onV: number | null; onRec: number | null;
  emergency?: boolean;
}
export function transient(t: Transient) {
  const W = 760, H = 330, L = 64, R = 24, top = 30, ph = 110, gap = 52;
  const fr = t.ratedHz || t.preHz || 50, vr = t.ratedV || t.preV || 440;
  const pct = (v: number | null, r: number) => (v == null ? null : ((v - r) / r) * 100);
  const panels = [
    { name: 'Frequency', unit: 'Hz', r: fr, pre: pct(t.preHz, fr) ?? 0, off: pct(t.offHz, fr), on: pct(t.onHz, fr), band: 10, steady: 1, lo: -15, hi: 15, rec: [t.offRec, t.onRec] as const, recLim: 5 },
    { name: 'Voltage', unit: 'V', r: vr, pre: pct(t.preV, vr) ?? 0, off: pct(t.offV, vr), on: pct(t.onV, vr), band: 0, steady: t.emergency ? 4 : 3, lo: -20, hi: 25, rec: [t.offRec, t.onRec] as const, recLim: t.emergency ? 5 : 1.5 },
  ];
  const tMax = 16, pw = W - L - R, tx = (s: number) => L + (s / tMax) * pw;
  let b = '';
  panels.forEach((p, i) => {
    const y0 = top + i * (ph + gap);
    const ty = (v: number) => y0 + ((p.hi - Math.max(p.lo, Math.min(p.hi, v))) / (p.hi - p.lo)) * ph;
    b += text(L, y0 - 10, `${p.name} — % of rated (${fx(p.r, p.unit === 'Hz' ? 0 : 0)} ${p.unit})`, 'small');
    // limit bands
    if (p.name === 'Frequency') b += `<rect x="${L}" y="${ty(10)}" width="${pw}" height="${ty(-10) - ty(10)}" class="vband" opacity=".55"/>`;
    else b += `<rect x="${L}" y="${ty(20)}" width="${pw}" height="${ty(-15) - ty(20)}" class="vband" opacity=".55"/>`;
    b += `<rect x="${L}" y="${ty(p.steady)}" width="${pw}" height="${ty(-p.steady) - ty(p.steady)}" class="barref" opacity=".5"/>`;
    for (const g of [p.hi, p.name === 'Frequency' ? 10 : 20, 0, p.name === 'Frequency' ? -10 : -15, p.lo]) {
      b += line(L, ty(g), L + pw, ty(g), g === 0 ? 'axis' : 'grid') + text(L - 6, ty(g) + 4, `${g > 0 ? '+' : ''}${g}`, 'end cap');
    }
    // trace: pre-load, throw-off at t=2, recover, throw-on at t=9, recover
    const offPeak = p.off ?? (p.name === 'Frequency' ? 6 : 8), onDip = p.on ?? (p.name === 'Frequency' ? -6 : -10);
    const r1 = Math.min(Math.max(p.rec[0] ?? 3, 0.3), 6.5), r2 = Math.min(Math.max(p.rec[1] ?? 3, 0.3), 6.5);
    const pre = p.pre;
    const pts: [number, number][] = [[0, pre], [2, pre], [2.25, offPeak], [2 + r1 * 0.45, offPeak * 0.25], [2 + r1, p.name === 'Frequency' ? pre + 0.6 : pre * 0.3], [9, p.name === 'Frequency' ? pre + 0.6 : pre * 0.3],
      [9.25, onDip], [9 + r2 * 0.45, onDip * 0.25], [9 + r2, pre], [tMax, pre]];
    const d = pts.map(([s, v], j) => `${j ? 'L' : 'M'}${tx(s).toFixed(1)} ${ty(v).toFixed(1)}`).join(' ');
    const known = p.off != null || p.on != null;
    b += `<path d="${d}" class="${known ? 'curve' : 'curve2'}"/>`;
    // markers
    if (p.off != null) b += circle(tx(2.25), ty(p.off), 4, Math.abs(p.off) <= (p.name === 'Frequency' ? 10 : 20) ? 'vok' : 'vbad') + text(tx(2.25) + 8, ty(p.off) - 6, `${p.off > 0 ? '+' : ''}${fx(p.off)} %`, 'mono');
    if (p.on != null) b += circle(tx(9.25), ty(p.on), 4, (p.name === 'Frequency' ? Math.abs(p.on) <= 10 : p.on >= -15) ? 'vok' : 'vbad') + text(tx(9.25) + 8, ty(p.on) + 14, `${fx(p.on)} %`, 'mono');
    // recovery time limit markers
    b += line(tx(2 + p.recLim), ty(p.hi), tx(2 + p.recLim), ty(p.lo), 'soft') + line(tx(9 + p.recLim), ty(p.hi), tx(9 + p.recLim), ty(p.lo), 'soft');
    b += text(tx(2 + p.recLim) + 3, ty(p.lo) - 4, `${p.recLim} s`, 'cap') + text(tx(9 + p.recLim) + 3, ty(p.lo) - 4, `${p.recLim} s`, 'cap');
  });
  const yb = top + 2 * ph + gap + 18;
  b += text(tx(2), yb, 'throw-off', 'mid cap') + text(tx(9), yb, 'throw-on', 'mid cap');
  b += `<rect x="${L}" y="${yb + 10}" width="12" height="9" class="vband"/>` + text(L + 18, yb + 18, 'transient band: f ±10 %, V −15…+20 %', 'legend');
  b += `<rect x="${L + 250}" y="${yb + 10}" width="12" height="9" class="barref"/>` + text(L + 268, yb + 18, `settled band: f ±1 %, V ±${t.emergency ? 4 : 3} %`, 'legend');
  b += line(L + 470, yb + 14, L + 488, yb + 14, 'soft') + text(L + 494, yb + 18, `recovery limit (${t.emergency ? '5' : 'f 5 s, V 1.5'} s)`, 'legend');
  b += text(L, yb + 36, (t.offHz ?? t.onHz ?? t.offV ?? t.onV) == null ? 'Dashed trace: typical shape until you enter the throw-off / throw-on readings.' : 'Trace drawn through your peak readings and recovery times.', 'legend');
  return svg(W, H + 30, 'Frequency and voltage transient on load throw-off and throw-on against class limits', b);
}

/* ------------------------------------------------------------------ */
/* Blackout timeline (emergency generator)                              */
/* ------------------------------------------------------------------ */
export function blackout(o: { failToStart: number | null; startToPower: number | null; total: number | null }) {
  const W = 760, H = 210, L = 40, R = 30, y = 92;
  const max = Math.max(60, (o.total ?? 0) + 5), sx = (s: number) => L + (s / max) * (W - L - R);
  let b = '';
  b += `<rect x="${sx(0)}" y="${y - 14}" width="${sx(45) - sx(0)}" height="28" rx="6" class="bargood"/>`;
  b += `<rect x="${sx(45)}" y="${y - 14}" width="${sx(max) - sx(45)}" height="28" rx="6" class="barbad" opacity=".6"/>`;
  b += line(sx(45), y - 34, sx(45), y + 34, 'k2 stroke-only') + text(sx(45), y - 40, 'SOLAS limit 45 s', 'mid small');
  for (let s = 0; s <= max; s += 10) b += line(sx(s), y + 18, sx(s), y + 24, 'dim') + text(sx(s), y + 38, `${s}${s + 10 > max ? ' s' : ''}`, 'mid cap');
  const mark = (s: number, label: string, k: number, up: boolean) =>
    circle(sx(s), y, 7, `k${k}`) + line(sx(s), up ? y - 7 : y + 7, sx(s), up ? y - 24 : y + 52, `k${k} stroke-only`) + text(sx(s), up ? y - 28 : y + 64, label, 'mid small');
  b += mark(0, 'Main power fails', 2, false);
  if (o.failToStart != null && o.failToStart > 0) {
    const x = sx(o.failToStart);
    b += circle(x, y, 6, 'k5') + line(x, y + 7, x, y + 70, 'k5 stroke-only') + text(x + 4, y + 82, `E.G. fires (${fx(o.failToStart, 0)} s)`, 'small');
  }
  if (o.total != null) b += mark(o.total, `Emergency board live (${fx(o.total, 0)} s)`, o.total <= 45 ? 1 : 2, true);
  const verdict = o.total == null ? 'Enter the failure and restore times (or start-to-power seconds) to plot the test.' : o.total <= 45 ? `PASS — power restored in ${fx(o.total, 0)} s, ${fx(45 - o.total, 0)} s inside the limit.` : `FAIL — ${fx(o.total - 45, 0)} s over the 45 s limit.`;
  b += text(L, 24, verdict, 'big');
  return svg(W, H, 'Blackout test timeline against the 45-second SOLAS limit', b);
}

/* ------------------------------------------------------------------ */
/* Main switchboard single-line diagram                                 */
/* ------------------------------------------------------------------ */
export function msbSld(o: { gens: number; shore: boolean; shoreV?: number | null }) {
  const n = Math.max(1, Math.min(6, Math.round(o.gens) || 2));
  const W = 780, H = 360, busY = 150;
  const left = n > 1 ? Math.ceil(n / 2) : 1;
  const sections = n > 1 ? [left, n - left] : [1, 0];
  let b = '';
  const busL = 40, busR = W - 40, tieX = n > 1 ? W / 2 : -1;
  // bus bars
  if (n > 1) {
    b += `<rect x="${busL}" y="${busY - 5}" width="${tieX - 34 - busL}" height="10" rx="3" class="anchor"/>`;
    b += `<rect x="${tieX + 34}" y="${busY - 5}" width="${busR - tieX - 34}" height="10" rx="3" class="anchor"/>`;
    b += `<rect x="${tieX - 16}" y="${busY - 14}" width="32" height="28" rx="4" class="barsel"/>` + text(tieX, busY + 4, 'BT', 'mid small') + line(tieX - 34, busY, tieX - 16, busY, 'line') + line(tieX + 16, busY, tieX + 34, busY, 'line');
    b += text(tieX, busY - 22, 'Bus-tie', 'mid cap');
  } else b += `<rect x="${busL}" y="${busY - 5}" width="${busR - busL}" height="10" rx="3" class="anchor"/>`;
  b += text(busL, busY - 14, `Main busbar ${n > 1 ? '(port / stbd sections)' : ''}`, 'small');
  // generators
  let gi = 0;
  sections.forEach((cnt, si) => {
    if (!cnt) return;
    const x0 = si === 0 ? busL + 40 : tieX + 70, x1 = si === 0 ? (n > 1 ? tieX - 70 : busR - 200) : busR - 40;
    for (let k = 0; k < cnt; k++) {
      const x = cnt === 1 ? (x0 + x1) / 2 : x0 + (k * (x1 - x0)) / (cnt - 1);
      gi++;
      b += line(x, busY - 5, x, 74) + `<rect x="${x - 11}" y="86" width="22" height="22" rx="3" class="barok"/>` + text(x, 101, 'CB', 'mid cap');
      b += circle(x, 52, 20, 'pump') + text(x, 57, `G${gi}`, 'mid blocktext');
    }
  });
  // feeders: essential vs non-essential (preferential trip groups)
  const feeds: [string, string][] = [['Steering', 'barref'], ['Fire / bilge', 'barref'], ['ER fans', 'barok'], ['Galley', 'barwarn'], ['A/C', 'barwarn'], ['Reefer', 'barwarn']];
  feeds.forEach(([name, cls], i) => {
    const x = 90 + i * ((W - 360) / (feeds.length - 1));
    b += line(x, busY + 5, x, 214) + `<rect x="${x - 10}" y="198" width="20" height="16" rx="3" class="barok"/>`;
    b += `<rect x="${x - 40}" y="220" width="80" height="30" rx="6" class="${cls}"/>` + text(x, 239, name, 'mid small');
  });
  b += `<rect x="70" y="268" width="12" height="10" class="barwarn"/>` + text(88, 277, 'non-essential: tripped first by preferential trip', 'legend');
  b += `<rect x="70" y="286" width="12" height="10" class="barref"/>` + text(88, 295, 'essential services: never shed', 'legend');
  // emergency switchboard link
  const ex = W - 150;
  b += line(ex, busY + 5, ex, 214, 'line') + `<rect x="${ex - 10}" y="198" width="20" height="16" rx="3" class="barsel"/>`;
  b += `<rect x="${ex - 60}" y="220" width="120" height="44" rx="8" class="block"/>` + text(ex, 238, 'Emergency SWBD', 'mid small') + text(ex, 254, 'interlocked feed', 'mid cap');
  b += circle(ex + 90, 242, 15, 'pump') + text(ex + 90, 246, 'EG', 'mid small') + line(ex + 60, 242, ex + 75, 242);
  // shore connection
  if (o.shore) {
    const sx = busL + 10;
    b += line(sx, busY + 5, sx, 330, 'line') + `<rect x="${sx - 8}" y="300" width="16" height="16" rx="3" class="barsel"/>`;
    b += text(sx + 14, 336, `Shore connection box${o.shoreV ? ` · ${o.shoreV} V` : ''} — phase sequence check before closing`, 'small');
  }
  return svg(W, H, `Main switchboard single-line diagram with ${n} generator(s)`, b);
}

/* ------------------------------------------------------------------ */
/* Sea trial gauges: crash stop, steering, turning                      */
/* ------------------------------------------------------------------ */
export function trialGauges(o: { stopL: number | null; hardOver: number | null; advanceL: number | null }) {
  const W = 760, H = 230;
  const rows: { label: string; v: number | null; lim: number; max: number; unit: string; src: string }[] = [
    { label: 'Crash stop track reach', v: o.stopL, lim: 15, max: 25, unit: 'L', src: 'IMO MSC.137(76): ≤ 15 L' },
    { label: 'Steering 35° → 30° (other side)', v: o.hardOver, lim: 28, max: 45, unit: 's', src: 'SOLAS II-1/29.3: ≤ 28 s' },
    { label: 'Turning circle advance', v: o.advanceL, lim: 4.5, max: 7, unit: 'L', src: 'IMO MSC.137(76): ≤ 4.5 L' },
  ];
  const L = 230, R = 30, bw = W - L - R;
  let b = '';
  rows.forEach((r, i) => {
    const y = 34 + i * 66, sx = (v: number) => L + (Math.min(v, r.max) / r.max) * bw;
    b += text(20, y + 12, r.label, 'small') + text(20, y + 28, r.src, 'cap');
    b += `<rect x="${L}" y="${y}" width="${bw}" height="22" rx="6" class="vtrack"/>`;
    b += `<rect x="${L}" y="${y}" width="${sx(r.lim) - L}" height="22" rx="6" class="vband"/>`;
    b += line(sx(r.lim), y - 6, sx(r.lim), y + 28, 'k2 stroke-only') + text(sx(r.lim), y + 42, `limit ${r.lim} ${r.unit}`, 'mid cap');
    if (r.v != null) {
      const ok = r.v <= r.lim;
      b += `<rect x="${L}" y="${y + 6}" width="${Math.max(2, sx(r.v) - L)}" height="10" rx="4" class="${ok ? 'vok' : 'vbad'}"/>`;
      b += text(Math.min(sx(r.v) + 6, W - R - 40), y - 4, `${fx(r.v)} ${r.unit} · ${ok ? 'PASS' : 'FAIL'}`, 'mono');
    } else b += text(L + 8, y + 15, 'not entered', 'cap');
  });
  return svg(W, H, 'Sea trial results against IMO manoeuvrability and SOLAS steering limits', b);
}

export { esc, path, poly };
