/** Procedure notes shown in each module's "Procedure, limits & diagram" panel. */
export interface ModuleHelp { intro: string; steps: string[]; diagram: string; diagramCaption: string; tips?: string[] }

export const HELP: Record<string, ModuleHelp> = {
  commissioning: {
    intro: 'First start of a new or overhauled engine. Prove every protection works before the engine carries load.',
    steps: [
      'Walk the systems on the diagram: fuel, lube oil, cooling water and starting air filled, vented and at working pressure.',
      'Turn the engine on the turning gear with indicator cocks open; check for water or fuel at the cocks, then disengage and confirm the start interlock clears.',
      'Simulate each safety device at its set point and record the value it actually tripped or alarmed at. Shutdowns must stop the engine; alarms must annunciate at the control station.',
      'First fire: start on air, record pressures and temperatures at idle, listen and look for leaks, then run up through the speed range.',
      'If the engine burns heavy fuel, record the changeover from distillate to HFO and back at the stated load and temperature.',
    ],
    diagram: 'engine-systems', diagramCaption: 'Engine systems and where each safety device sits. Numbers match the trip table below.',
    tips: ['Set points shown in the table are typical values. Use the engine maker\'s settings list where they differ.'],
  },
  dgtest: {
    intro: 'Load test of each diesel generator on a load bank or the ship\'s load, then the governor and voltage-regulator response to sudden load.',
    steps: [
      'Enter the rated data from the nameplate; the step table works out the target kW for each step.',
      'Run each step (0, 25, 50, 75, 100 % and 110 %) until temperatures settle, and record the electrical and engine readings.',
      'Throw off and throw on the largest step load. Record the highest and lowest voltage and frequency and how long each took to settle.',
      'Megger the generator and cables with the set stopped and the AVR disconnected; enter the limit for each point.',
      'Repeat on the tab for each set (DG1, DG2, DG3).',
    ],
    diagram: 'dg-transient', diagramCaption: 'Your throw-off / throw-on readings against the IACS frequency and voltage bands. Updates as you type.',
  },
  emergencyGen: {
    intro: 'Blackout test: with the main supply cut, the emergency generator must start by itself and take the emergency switchboard within 45 seconds.',
    steps: [
      'Record the particulars and run the pre-start checks.',
      'Open the main supply to the emergency switchboard (or simulate blackout) and note the clock time; note when the set fires and when the emergency board is live.',
      'Check the start attempts and the starting energy left; a second independent means of starting must be shown too.',
      'Load the set in steps, then do the governor throw-off / throw-on test with emergency-set limits.',
      'Test the safety trips and megger the windings.',
    ],
    diagram: 'blackout,eg-transient', diagramCaption: 'Blackout timeline against the SOLAS 45-second limit, and the governor test against the emergency-set bands. Both update as you type.',
  },
  switchboard: {
    intro: 'Acceptance of the main switchboard: closing the bus-tie, energising a dead bus, shedding non-essential load, shore supply and protection settings.',
    steps: [
      'Record the board particulars and the number of generator panels; the single-line diagram follows them.',
      'Bus-tie: check phase sequence and the phase-angle difference before closing; record the result.',
      'Dead bus: with all breakers open, start a set and confirm it closes on to the dead bus and the time taken.',
      'Preferential trips: load a set beyond each set point and confirm the right group trips after its delay, non-essential loads first.',
      'Shore connection: check voltage, frequency and phase sequence, then change over ship-to-shore and back.',
      'Secondary-inject or simulate each protection relay and record its trip value.',
    ],
    diagram: 'msb-sld', diagramCaption: 'Main switchboard single-line diagram with the bus-tie, shore connection, emergency board link and trip groups.',
  },
  seatrial: {
    intro: 'Proving the ship at sea: speed and power, stopping, steering, engine balance and vibration, with the conditions they were measured in.',
    steps: [
      'Record the trial conditions first: displacement, draughts, depth, wind, sea state and current all change the result.',
      'Speed runs: run each power in pairs of opposite directions over the same course; the mean of means removes the current.',
      'Crash stop: from full ahead order full astern and record the time and the track reach in ship lengths.',
      'Steering gear: at full ahead time the rudder from 35° one side to 30° the other side; repeat on each power unit.',
      'Record cylinder exhaust temperatures for balance and vibration at the listed locations.',
    ],
    diagram: 'trial', diagramCaption: 'Crash stop and steering results from your entries against the IMO and SOLAS limits.',
  },
  longtrial: {
    intro: 'Endurance run at steady load. The point is stability: readings should settle and stay inside the alarm margins for the whole run.',
    steps: [
      'Set the duration, interval, target load and the temperature limits you will watch.',
      'Take a full set of readings at each interval; the time is stamped automatically.',
      'Watch the trend chart. A value that keeps climbing after the first hour is a finding even if it is below the limit.',
      'Close the trial with the overall result and remarks.',
    ],
    diagram: 'none', diagramCaption: '',
  },
  predictive: {
    intro: 'Running hours and performance logged over time, turned into a remaining-life estimate and an overhaul date.',
    steps: [
      'Enter the installation date, hours at commissioning and the current hours.',
      'Log running hours from the engine-room log, and periodic performance readings (SFOC, exhaust, LO consumption, vibration).',
      'Set the design life and the condition and maintenance factors; the forecast updates.',
      'Use the trend charts to see drift: rising SFOC or exhaust temperature at the same load points to fouling or injection problems.',
    ],
    diagram: 'none', diagramCaption: '',
    tips: ['SFOC is only comparable between readings at the same load and on the same fuel basis. Use the SFOC tool to correct to 42 700 kJ/kg.'],
  },
  signoff: {
    intro: 'The surveyor reviews the modules, signs on screen, and the app builds a signed certificate or a combined report from everything recorded.',
    steps: [
      'Check that each module you need is marked complete on the dashboard.',
      'Enter the surveyor and witness details, select the tests covered and sign in the box.',
      'Generate the signed PDF certificate, or the combined trial report with every module\'s data.',
      'Finalise to lock the record. Unlock only if something must be corrected, and generate the report again.',
    ],
    diagram: 'none', diagramCaption: '',
  },
};
