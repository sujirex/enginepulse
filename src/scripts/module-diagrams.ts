/** Draws each module's live diagram from the values on the page and redraws on every edit. */
import { engineSystems, transient, blackout, msbSld, trialGauges } from '../lib/ep-diagrams';

const q = (sel: string) => document.querySelector<HTMLInputElement | HTMLSelectElement>(sel);
const n = (...sels: string[]) => {
  for (const s of sels) { const el = q(s); const v = el ? parseFloat(el.value) : NaN; if (isFinite(v)) return v; }
  return null;
};
const secs = (hhmm: string | undefined) => {
  if (!hhmm) return null;
  const m = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(hhmm.trim());
  return m ? +m[1] * 3600 + +m[2] * 60 + +(m[3] ?? 0) : null;
};
const projectHz = () => { try { const p = JSON.parse(localStorage.getItem('ep-project') || '{}'); return parseFloat(p.dgFreq || p.frequency || p.freq) || null; } catch { return null; } };

const draw: Record<string, () => string> = {
  'engine-systems': () => engineSystems(),
  'dg-transient': () => transient({
    ratedHz: n('#rated-hz', '[name="rated-hz"]') ?? projectHz(), ratedV: n('#rated-v'),
    preHz: n('[name="govPreHz"]'), preV: n('[name="govPreV"]'),
    offHz: pctOrNull(n('[name="govMaxHz"]'), n('#rated-hz') ?? n('[name="govPreHz"]')), offV: pctOrNull(n('[name="govMaxV"]'), n('#rated-v') ?? n('[name="govPreV"]')), offRec: n('[name="govOffRecTime"]'),
    onHz: pctOrNull(n('[name="govMinHz"]'), n('#rated-hz') ?? n('[name="govPreHz"]')), onV: pctOrNull(n('[name="govMinV"]'), n('#rated-v') ?? n('[name="govPreV"]')), onRec: n('[name="govOnRecTime"]'),
  }),
  'eg-transient': () => transient({
    ratedHz: n('[name="egHz"]'), ratedV: n('[name="egVoltage"]'), preHz: n('[name="govPreHz"]'), preV: n('[name="govPreV"]'),
    offHz: pctOrNull(n('[name="govMaxHz"]'), n('[name="egHz"]') ?? n('[name="govPreHz"]')), offV: pctOrNull(n('[name="govMaxV"]'), n('[name="egVoltage"]') ?? n('[name="govPreV"]')),
    offRec: Math.max(n('[name="govVRecTime"]') ?? 0, n('[name="govHzRecTime"]') ?? 0) || null,
    onHz: pctOrNull(n('[name="govMinHz"]'), n('[name="egHz"]') ?? n('[name="govPreHz"]')), onV: pctOrNull(n('[name="govMinV"]'), n('[name="egVoltage"]') ?? n('[name="govPreV"]')), onRec: null,
    emergency: true,
  }),
  blackout: () => {
    const fail = secs(q('[name="blackoutFailTime"]')?.value), start = secs(q('[name="blackoutStartTime"]')?.value), rest = secs(q('[name="blackoutRestoreTime"]')?.value);
    const stp = n('[name="startToPower"]');
    const total = rest != null && fail != null ? rest - fail : stp != null && start != null && fail != null ? start - fail + stp : stp;
    return blackout({ failToStart: fail != null && start != null ? start - fail : null, startToPower: stp, total: total != null && total >= 0 ? total : null });
  },
  'msb-sld': () => {
    let gens = n('[name="sbGenPanels"]');
    if (gens == null) { try { gens = parseFloat(JSON.parse(localStorage.getItem('ep-project') || '{}').dgCount) || null; } catch { gens = null; } }
    const shoreSel = q('[name="sbShore"]')?.value ?? 'Yes';
    return msbSld({ gens: gens ?? 3, shore: !/^no/i.test(shoreSel), shoreV: n('[name="sbShoreV"]', '[name="shoreV"]') });
  },
  trial: () => trialGauges({ stopL: n('[name="cs-dist"]', '#cs-dist'), hardOver: n('[name="stHardOver"]'), advanceL: n('[name="tc-advance"]', '#tc-advance') }),
};

/** Absolute reading, or null when there is nothing to compare it with */
function pctOrNull(v: number | null, rated: number | null) {
  return v == null || !rated ? null : v;
}

export function mountDiagrams() {
  const hosts = [...document.querySelectorAll<HTMLElement>('[data-diagram]')];
  if (!hosts.length) return;
  const render = () => hosts.forEach((h) => { const f = draw[h.dataset.diagram!]; if (f) h.innerHTML = f(); });
  render();
  let t: number | undefined;
  const later = () => { clearTimeout(t); t = window.setTimeout(render, 120); };
  document.addEventListener('input', later);
  document.addEventListener('change', later);
  document.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('.dg-tab')) later(); });
}
mountDiagrams();
