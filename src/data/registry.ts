/** Every EnginePulse page in one place: the sidebar, search and dashboard read this. */
export interface Tool { key: string; title: string; href: string; section: string; keywords?: string; desc: string }

export const SECTIONS = ['Tests', 'Trials', 'Report', 'Tools', 'Reference'] as const;

export const TOOLS: Tool[] = [
  { key: 'commissioning', title: 'Commissioning', href: '/commissioning/', section: 'Tests', keywords: 'pre-start safety trip alarm first fire turning gear fuel changeover', desc: 'Pre-start checks, safety device trips, alarm tests, turning and first fire.' },
  { key: 'dgtest', title: 'D.G. Load Test', href: '/dg-test/', section: 'Tests', keywords: 'diesel generator load bank governor avr megger regulation', desc: 'Step loads to 110 %, regulation, governor throw-on/off and insulation.' },
  { key: 'emergencyGen', title: 'Emergency Generator', href: '/emergency-generator/', section: 'Tests', keywords: 'blackout 45 seconds solas auto start', desc: 'Blackout auto-start, power within 45 s, step load and safety trips.' },
  { key: 'switchboard', title: 'Main Switchboard', href: '/switchboard/', section: 'Tests', keywords: 'msb bus tie preferential trip shore connection protection relay', desc: 'Bus-tie, dead bus, preferential trips, shore connection, protection.' },
  { key: 'seatrial', title: 'Sea Trial', href: '/sea-trial/', section: 'Trials', keywords: 'speed trial crash stop steering gear vibration measured mile', desc: 'Speed runs, crash stop, cylinder balance, steering gear and vibration.' },
  { key: 'longtrial', title: 'Long Trial', href: '/long-trial/', section: 'Trials', keywords: 'endurance run readings trend', desc: 'Endurance run with periodic readings and trend chart.' },
  { key: 'predictive', title: 'Predictive', href: '/predictive/', section: 'Trials', keywords: 'running hours overhaul remaining life sfoc trend', desc: 'Running hours, performance trends and overhaul forecast.' },
  { key: 'signoff', title: 'Surveyor Sign-off', href: '/sign-off/', section: 'Report', keywords: 'signature pdf certificate combined report', desc: 'Signature, signed certificate and the combined trial report.' },
  { key: 'load-sharing', title: 'Load Sharing & Droop', href: '/tools/load-sharing/', section: 'Tools', keywords: 'parallel generators governor droop kw sharing iacs m3', desc: 'How parallel sets share load on droop, and the IACS sharing limit.' },
  { key: 'insulation', title: 'Insulation Resistance', href: '/tools/insulation/', section: 'Tools', keywords: 'megger ir temperature correction 40 polarization index', desc: 'Correct a megger reading to 40 °C and judge it against the minimum.' },
  { key: 'sfoc', title: 'SFOC', href: '/tools/sfoc/', section: 'Tools', keywords: 'specific fuel oil consumption g/kwh lcv iso 3046', desc: 'Specific fuel consumption from fuel flow, corrected to 42 700 kJ/kg.' },
  { key: 'propeller-law', title: 'Propeller Law', href: '/tools/propeller-law/', section: 'Tools', keywords: 'power rpm cube mcr load diagram', desc: 'Power against rpm on the propeller curve, and where a reading sits.' },
  { key: 'admiralty', title: 'Admiralty Coefficient', href: '/tools/admiralty/', section: 'Tools', keywords: 'displacement speed power estimate', desc: 'Compare trial performance or estimate power at another speed or draught.' },
  { key: 'measured-mile', title: 'Measured Mile Speed', href: '/tools/measured-mile/', section: 'Tools', keywords: 'speed trial double run mean of means current', desc: 'Speed from timed runs, with the mean of means to cancel current.' },
  { key: 'steering', title: 'Steering Gear Timing', href: '/tools/steering/', section: 'Tools', keywords: 'solas 28 seconds 35 30 hard over rudder rate', desc: 'Check a hard-over test against SOLAS: 35° to 30° in 28 s.' },
  { key: 'eg-endurance', title: 'Emergency Gen Fuel', href: '/tools/eg-endurance/', section: 'Tools', keywords: 'fuel tank hours 18 36 solas emergency generator', desc: 'Fuel needed and tank endurance against the 18 h / 36 h SOLAS period.' },
  { key: 'guide', title: 'User Guide', href: '/guide/', section: 'Reference', keywords: 'how to help manual', desc: 'How to use every module, step by step.' },
  { key: 'limits', title: 'Rules & Limits', href: '/limits/', section: 'Reference', keywords: 'solas iacs m3 e13 class limits reference sources', desc: 'Every pass/fail limit the app uses, with the rule it comes from.' },
];

export const toolsBySection = () => SECTIONS.map((s) => ({ section: s, tools: TOOLS.filter((t) => t.section === s) }));
