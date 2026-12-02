/** Browser side: a page downloads only the module that holds its spec. */
import type { CalculatorSpec } from './types';
const tool = (name: string) => () => import('./tools').then((m) => (m as unknown as Record<string, CalculatorSpec>)[name]);
export const loaders: Record<string, () => Promise<CalculatorSpec>> = {
  'load-sharing': tool('loadShareSpec'), insulation: tool('insulationSpec'), sfoc: tool('sfocSpec'), 'propeller-law': tool('propSpec'),
  admiralty: tool('admiraltySpec'), 'measured-mile': tool('mileSpec'), steering: tool('steeringSpec'), 'eg-endurance': tool('egFuelSpec'),
};
