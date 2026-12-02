# EnginePulse — marine engine and electrical test suite (v2)

Static Astro site for Cloudflare Pages, served at **enginepulse.sujikumar.com**. Records stay in the browser (`localStorage`), so nothing is sent to a server.

## Modules

| Page | What it records |
|---|---|
| Dashboard `/` | Vessel, engine, generator and survey details; module status; JSON backup and restore |
| Commissioning `/commissioning/` | Pre-start checks, safety device trips, alarm tests, turning, first fire, fuel changeover |
| D.G. Load Test `/dg-test/` | Step loads 0–110 % per set, regulation, governor throw-off/on, insulation |
| Emergency Generator `/emergency-generator/` | Blackout auto-start (45 s), step load, governor, trips, insulation |
| Main Switchboard `/switchboard/` | Bus-tie, dead bus, preferential trips, shore connection, protection |
| Sea Trial `/sea-trial/` | Speed runs, performance, crash stop, cylinder balance, steering, vibration |
| Long Trial `/long-trial/` | Endurance readings and trend chart |
| Predictive `/predictive/` | Running hours, performance trends, overhaul forecast |
| Surveyor Sign-off `/sign-off/` | Signature, signed certificate and combined trial report (PDF) |

Each test page has a **Procedure, limits & diagram** panel: the procedure, every limit it applies with its source, and a live diagram (engine systems, generator transient against IACS bands, blackout timeline, switchboard single-line diagram, sea-trial gauges).

**Tools** (`/tools/…`): load sharing and droop, insulation resistance to 40 °C, SFOC to ISO fuel, propeller law, Admiralty coefficient, measured-mile speed, steering gear timing, emergency generator fuel. **Reference**: user guide and Rules & Limits (`/limits/`).

## Compatibility with v1

The v1 pages (plain HTML) are carried over in `src/legacy/` and `public/js/pages/` with the same field names and the same `ep-*` storage keys, so records saved by v1 open unchanged and v1 JSON backups import. Old addresses (`/dgtest.html` …) redirect through `public/_redirects`. Inline `onclick` handlers became `data-on-*` attributes run by a small dispatcher in `public/js/common.js`, so the strict Content-Security-Policy can forbid inline code.

Changes from v1 (see also v2.1 below): voltage regulation is judged to IACS UR E13 (±2.5 % main sets, ±3.5 % emergency sets); the steering limit reads as SOLAS states it (35° to 30° in 28 s); sea-trial, long-trial and emergency-generator table entries are now saved as you type; the combined report reads the right records for the D.G., emergency generator, sea trial and long trial sections.

## Develop

```bash
npm ci
npm run dev      # http://localhost:4321
npm test         # calculations, tool specs, limits
npm run build    # astro check + build + dist/_headers (CSP) + sitemap
```

## Cloudflare Pages

Build command `npm run build`, output directory `dist`, environment variable `NODE_VERSION=22`.

Limits follow SOLAS II-1, IACS UR M3 and E13, IMO MSC.137(76), IEEE 43 and ISO 3046-1 as listed on `/limits/`. Class society rules and maker's settings take precedence; this is a record and checking aid, not class approval.

## v2.1 (audit)

- Workflow: modules go Pending → In progress automatically on the first entry (and back to In progress if a completed module is edited); "Mark complete" requires a name/role, the overall result, and remarks when items failed.
- Roles (test engineer, owner's superintendent, class surveyor), an activity log with CSV export, and a responsibility map on the dashboard. Only the surveyor role can finalise or unlock a sign-off; unlocking asks for a reason. Signed modules are read-only.
- Reset a single module or everything from the dashboard (type RESET; blocked for signed modules).
- Fixes: D.G. set readings and megger values were not restored per set; D.G. step result now checks kW against target, voltage ±2.5 % and frequency ±5 % instead of always showing OK; overload checked on kW; emergency-generator load rows checked; switchboard, emergency-generator and sea-trial fields without names are now saved; badges recalculate when a page opens; sea-trial speed uses the mean of means; long-trial alarms use the limits you set; predictive maintenance forecast no longer marks every passed interval as due; witness signature kept; chart colours restored.

## v2.2 (data management)

- **Workflow diagram** on the dashboard and in the user guide: the four module states (Pending, In progress, Complete, Signed and locked), what moves a module between them, who may do it, and live counts.
- **Data management** panel on the dashboard: every module with status, record count and size, last change, and Open / Export / Reopen / Reset actions.
- **Reset** of one module, a single D.G. set, the sign-off, or everything. It shows what will be cleared before you confirm. Signed modules, the sign-off and the project particulars cannot be reset or edited while locked.
- **Export**: full backup or one module, as JSON with a header (vessel, time, who exported it, record count). The activity log exports as CSV.
- **Restore** shows what the file holds and asks before replacing anything. A full backup replaces all data on the device; a module file replaces only that module. Restore is refused while the record is locked.
- **Start a new project**: download the archive, then clear all data and start a fresh activity log. Name, role and theme are kept.
- Fixes: restoring a backup lost every module status and the active D.G. set (text values were written without JSON encoding). Switching to a D.G. set with no readings left the previous set's readings on screen, and they were then saved into the new set.

## v3 (redesign)

- **Overview** (`/`): vessel heading, overall progress ring, completed / signed / failed / outside-limit counts, a "Next steps" list built from what each module still needs, key results (regulation, blackout-to-power, speed, exhaust deviation, steering, SFOC), a module table with fields filled and OK / FAIL / CHECK counts, and recent activity.
- **Project set-up** (`/project/`) and **Records & data** (`/records/`: team and roles, responsibility map, workflow diagram, activity log, export, restore, reset, new project) are their own pages.
- **Module pages**: a sticky bar with status, progress, OK / FAIL / CHECK counts, section tabs and the actions (Procedure & limits, Excel, Print, Mark complete). Sections are collapsible cards that show their own fill count and failures. Checklists use a compact OK / Fail / N/A control with **All OK** per section. Failed rows are red, out-of-limit rows amber, and a summary at the top lists them (click to jump) with what is still needed before Mark complete.
- **Procedure, limits and diagram** open in a side drawer; on wide screens it stays open beside the form.
- **Sidebar** shows each module's status and progress.
- Each module saves a small progress snapshot (`ep-progress-<module>`, per set for the D.G.) that the overview and sidebar read. Stored field names and keys are unchanged.
- Fix: the D.G. step-load table header (Electrical spanned 5 columns instead of 6, so Result sat over the coolant column).

## v3.1 (audit)

- Accessibility (axe-core, WCAG 2 A/AA, every page, light and dark, phone and desktop): from about 1,950 flagged elements to none. Every field is now linked to its label, or named from its table column and row; scrollable tables and diagrams can be reached by keyboard; headings are in order; small labels, badges, unselected result buttons and links inside text have enough contrast.
- Long Trial and Predictive show a readings / log-entries count instead of OK and Fail tiles they do not use.
- The overview ring no longer shows a dot at 0 %.
- User Guide (module section) rewritten where it still described v1: the old dashboard, backup buttons, "works fully offline", the D.G. step limits (now ±2.5 % voltage per IACS UR E13, ±5 % frequency, ±5 % kW), speed as the mean of means, steering under SOLAS II-1/29, and finalise/lock rules.
