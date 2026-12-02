/** v2.2 data management: how-to steps and export formats, shared by Records & data and the user guide. */

export const howTo: { q: string; steps: string[]; note?: string }[] = [
  {
    q: 'Repeat one test from scratch',
    steps: [
      'Records & data → Data management: press Export on that module\'s row to keep a copy of the old readings.',
      'Press Reset on the same row. The module is picked in the Reset box below the table.',
      'Type RESET and press Reset. The readings are cleared and the module goes back to Pending.',
    ],
    note: 'A signed module cannot be reset. The surveyor unlocks the sign-off first.',
  },
  {
    q: 'Repeat one D.G. set only',
    steps: [
      'In the Reset box, pick "D.G. set No.1" (or 2 or 3). The other sets keep their readings.',
      'Type RESET and press Reset. The D.G. module goes back to In progress, or to Pending if no set has readings left.',
    ],
  },
  {
    q: 'Correct a completed module',
    steps: [
      'Open the module and change the value. It goes back to In progress by itself; or press Reopen on its row in Data management.',
      'Correct the readings, then press Mark complete again.',
    ],
  },
  {
    q: 'Correct a signed (locked) record',
    steps: [
      'The class surveyor sets their role under Team & roles.',
      'Surveyor Sign-off → Unlock, and give the reason. It is kept in the activity log.',
      'Signed tests return to Complete. Correct them; editing moves them to In progress.',
      'Mark them complete, then the surveyor finalises the sign-off again.',
    ],
  },
  {
    q: 'Start a new vessel or project',
    steps: [
      'Data management → Start a new project → press 1. Download archive. The file holds everything, including the activity log.',
      'Check the file is in your downloads folder.',
      'Type NEW and press 2. Clear and start. All project data and the log are cleared; your name, role and theme are kept.',
    ],
    note: 'To look at the old project again later, use Restore with the archive file. It replaces whatever is on the device at that time.',
  },
  {
    q: 'Move to another device or hand over to the surveyor',
    steps: [
      'On this device: Export full backup.',
      'Send the file. It is plain JSON with every reading, so treat it like the paper test record.',
      'On the other device: Data management → Restore from file. A full backup replaces the data on that device; a module file only replaces that module.',
    ],
    note: 'Both devices keep separate copies. Work on one at a time, then export and restore again.',
  },
];

export const exportsTable: [string, string, string, string][] = [
  ['Full backup', 'JSON', 'Records & data → Data management', 'Every module, project data, sign-off, signatures, statuses and the activity log. Restoring it replaces all data on the device.'],
  ['Module file', 'JSON', 'Export on a module row', 'One module\'s readings and status. Restoring it replaces only that module.'],
  ['Activity log', 'CSV', 'Activity log card', 'Time, name, role, module, action and detail of every change. Opens in Excel.'],
  ['Test sheets', 'Excel / PDF', 'Buttons at the bottom of each module', 'The readings tables of that module, laid out for printing.'],
  ['Certificate and trial report', 'PDF', 'Surveyor Sign-off', 'The signed certificate and the combined report of all selected tests.'],
];
