import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadShare, irTo40, sfoc, propPower, admiralty, admiraltyPower, meanOfMeans, runSpeed, egFuel } from '../src/lib/ep-calc';
import { toolSpecs } from '../src/calculators/tools';
import { LIMITS } from '../src/data/limits';

const near = (a: number, b: number, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `${a} ≉ ${b}`);

test('load sharing: equal sets, equal droop and setting share equally', () => {
  const r = loadShare([{ rated: 800, droop: 4, f0: 52 }, { rated: 800, droop: 4, f0: 52 }], 800, 50);
  near(r.rows[0].p, 400); near(r.rows[1].p, 400);
  near(r.f, 52 - 0.04 * 50 * 0.5);
  assert.ok(r.rows.every((x) => x.ok));
});
test('load sharing: IACS M3.2.6 limit is the smaller of 15 % largest / 25 % own', () => {
  const r = loadShare([{ rated: 1000, droop: 4, f0: 52 }, { rated: 400, droop: 4, f0: 52 }], 700, 50);
  near(r.rows[1].lim, 100); near(r.rows[0].lim, 150);
  near(r.rows[0].p + r.rows[1].p, 700, 1e-9);
});
test('insulation correction doubles per 10 °C above 40 °C', () => {
  near(irTo40(10, 50), 20); near(irTo40(10, 30), 5); near(irTo40(7, 40), 7);
});
test('SFOC and ISO correction', () => {
  const s = sfoc(1650, 9500, 40.6);
  near(s.meas, 173.684, 1e-3); near(s.iso, (173.6842 * 40.6) / 42.7, 1e-3);
});
test('propeller law and admiralty', () => {
  near(propPower(52.5, 105, 10000), 1250);
  const c = admiralty(42000, 14.5, 7600); near(admiraltyPower(c, 42000, 14.5), 7600, 1e-6);
});
test('mean of means weights', () => {
  near(meanOfMeans([12, 14]), 13); near(meanOfMeans([12, 14, 12]), 13); near(meanOfMeans([10, 14, 12, 16]), (10 + 42 + 36 + 16) / 8);
  near(runSpeed(1, 240), 15);
});
test('emergency generator fuel', () => {
  const r = egFuel({ load: 170, sfoc: 250, density: 0.85, hours: 18, tankL: 1000, usable: 100 });
  near(r.kgPerH, 42.5); near(r.lPerH, 50); near(r.needL, 900); near(r.enduranceH, 20);
});
test('every tool computes with its defaults and draws a diagram', () => {
  for (const s of toolSpecs) {
    const v = Object.fromEntries(s.inputs.map((i) => [i.id, i.default]));
    const r = s.compute(v);
    assert.ok(!('error' in r), `${s.key}: ${'error' in r ? r.error : ''}`);
    if (!('error' in r)) {
      assert.ok(r.values.length <= s.valueCount, `${s.key} values ${r.values.length} > ${s.valueCount}`);
      assert.ok(r.steps.length <= s.stepCount, `${s.key} steps`);
      assert.ok(s.diagram!(v, r).startsWith('<svg'), `${s.key} diagram`);
    }
  }
});
test('every limit has a source', () => { for (const l of LIMITS) assert.ok(l.source && l.limit, l.id); });
