/** Every pass/fail limit EnginePulse uses, with where it comes from.
 *  Module help panels and the Rules & Limits page both read this list. */
export interface Limit { id: string; module: string[]; item: string; limit: string; source: string; note?: string }

export const LIMITS: Limit[] = [
  // Generators: governor (IACS UR M3.2)
  { id: 'gov-transient', module: ['dgtest', 'emergencyGen'], item: 'Frequency on maximum step load on/off', limit: 'within ±10 % of rated frequency', source: 'IACS UR M3.2.1',
    note: 'A larger rise is accepted when the full rated load is thrown off, provided the overspeed device does not trip.' },
  { id: 'gov-recovery', module: ['dgtest', 'emergencyGen'], item: 'Recovery to steady state after the step', limit: '≤ 5 s', source: 'IACS UR M3.2.1' },
  { id: 'gov-permanent', module: ['dgtest', 'emergencyGen'], item: 'Permanent speed variation, no load to rated power', limit: 'within ±5 % of rated speed', source: 'IACS UR M3.2.2' },
  { id: 'gov-steps', module: ['dgtest'], item: 'Load acceptance from no load', limit: '50 % step, then the remaining 50 % once speed has recovered; steady state (+1 % band) within 5 s', source: 'IACS UR M3.2.3',
    note: 'More than two steps only if the ship\'s mains permit it, it was planned at design stage and is shown at sea trials.' },
  { id: 'overspeed', module: ['commissioning', 'dgtest', 'emergencyGen'], item: 'Overspeed trip (prime movers ≥ 220 kW)', limit: 'trips before rated speed + 15 %', source: 'IACS UR M3.2.5' },
  { id: 'load-share', module: ['dgtest', 'switchboard'], item: 'kW sharing in parallel, 20–100 % total load', limit: 'deviation ≤ 15 % of the largest set\'s rating, or 25 % of the individual set\'s rating, whichever is less', source: 'IACS UR M3.2.6' },
  { id: 'gov-fine', module: ['dgtest'], item: 'Governor adjustment for paralleling', limit: 'load can be changed in steps ≤ 5 % of rated load', source: 'IACS UR M3.2.6' },
  // Generators: voltage (IACS UR E13)
  { id: 'avr-steady', module: ['dgtest'], item: 'Steady-state voltage, no load to full load (main sets)', limit: 'within ±2.5 % of rated voltage', source: 'IACS UR E13 4.4' },
  { id: 'avr-steady-eg', module: ['emergencyGen'], item: 'Steady-state voltage, emergency sets', limit: 'within ±3.5 % of rated voltage', source: 'IACS UR E13 4.4' },
  { id: 'avr-transient', module: ['dgtest', 'emergencyGen'], item: 'Voltage on sudden symmetrical load change', limit: 'not below 85 % nor above 120 % of rated', source: 'IACS UR E13 4.4' },
  { id: 'avr-recovery', module: ['dgtest'], item: 'Voltage recovery, main sets', limit: 'back within ±3 % of rated in ≤ 1.5 s', source: 'IACS UR E13 4.4' },
  { id: 'avr-recovery-eg', module: ['emergencyGen'], item: 'Voltage recovery, emergency sets', limit: 'back within ±4 % of rated in ≤ 5 s', source: 'IACS UR E13 4.4' },
  { id: 'avr-test-load', module: ['dgtest', 'emergencyGen'], item: 'Test load when the maximum sudden load is not known', limit: '60 % of rated current at PF 0.4 lagging to zero, switched on at no load then off', source: 'IACS UR E13 4.4' },
  // Emergency source (SOLAS II-1/42, 43; IACS M3.2.4)
  { id: 'eg-45s', module: ['emergencyGen'], item: 'Emergency generator after main power failure', limit: 'starts automatically and supplies the emergency switchboard within 45 s', source: 'SOLAS II-1/42 (passenger), II-1/43 (cargo)' },
  { id: 'eg-steps', module: ['emergencyGen'], item: 'Emergency set loaded in steps', limit: 'total load supplied within 45 s of the power failure; maximum step declared and demonstrated', source: 'IACS UR M3.2.4' },
  { id: 'eg-period', module: ['emergencyGen'], item: 'Period the emergency source must supply its services', limit: '18 h cargo ships, 36 h passenger ships (some services 3 h / 0.5 h)', source: 'SOLAS II-1/43.2, II-1/42.2' },
  // Insulation
  { id: 'ir-installation', module: ['dgtest', 'emergencyGen', 'switchboard'], item: 'Insulation resistance of installed equipment and circuits', limit: '≥ 1 MΩ at about 500 V d.c. (check your class society\'s table)', source: 'Class rules (e.g. ABS Pt 6-1-7/9.3 for switchboards)', note: 'Many societies give higher minimums for switchboards and machines; the module lets you enter the limit per point.' },
  { id: 'ir-machine', module: ['dgtest', 'emergencyGen'], item: 'Machine windings, recommended minimum', limit: '(rated kV + 1) MΩ, corrected to 40 °C', source: 'IEEE Std 43', note: 'Readings roughly halve for every 10 °C rise, so compare them only after correcting to 40 °C.' },
  // Steering (SOLAS II-1/29)
  { id: 'steer-main', module: ['seatrial'], item: 'Main steering gear at max. ahead service speed, deepest draught', limit: '35° one side to 30° the other side in ≤ 28 s (and 35° to 35° possible)', source: 'SOLAS II-1/29.3.2' },
  { id: 'steer-aux', module: ['seatrial'], item: 'Auxiliary steering gear at ½ max. speed or 7 kn, whichever is greater', limit: '15° one side to 15° the other in ≤ 60 s', source: 'SOLAS II-1/29.4' },
  { id: 'steer-light', module: ['seatrial'], item: 'Trial not at deepest draught', limit: 'compliance may be shown by an approved method at trial draught', source: 'IACS UI SC246 / SOLAS II-1/29.3.5' },
  // Manoeuvring (IMO MSC.137(76))
  { id: 'stop', module: ['seatrial'], item: 'Full astern stopping, track reach', limit: '≤ 15 ship lengths (may be modified for large, low-power ships, never above 20 L)', source: 'IMO MSC.137(76), Standards section 5' },
  { id: 'turn', module: ['seatrial'], item: 'Turning circle at 35° rudder (or max.)', limit: 'advance ≤ 4.5 L, tactical diameter ≤ 5 L', source: 'IMO MSC.137(76), Standards section 5' },
  { id: 'zigzag', module: ['seatrial'], item: '10°/10° zig-zag, first overshoot', limit: '10° if L/V < 10 s; 20° if L/V ≥ 30 s; (5 + ½ L/V)° between', source: 'IMO MSC.137(76), Standards section 5' },
  // Fuel
  { id: 'sfoc-ref', module: ['seatrial', 'longtrial', 'predictive'], item: 'Reference fuel for declared SFOC', limit: 'lower calorific value 42 700 kJ/kg', source: 'ISO 3046-1' },
];

export const limitsFor = (module: string) => LIMITS.filter((l) => l.module.includes(module));
