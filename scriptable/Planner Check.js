// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: pink; icon-glyph: stethoscope;

// Planner Check: run this inside the Scriptable app to see why the widgets show no data.
// It lists the .json files in the folders the widgets search and what the widgets would read.

const lines = [];
const log = (s) => lines.push(s);

let P = null;
try {
  P = importModule('Planner Common');
  log('Planner Common: OK');
  log(`DATA_FILE: ${P.DATA_FILE} (must match the file name in the planner Settings)`);
} catch (e) {
  log(`Planner Common: ERROR ${e}`);
  log('Create a script named exactly "Planner Common" with the Planner Common code.');
}

let cloud = null;
try {
  cloud = FileManager.iCloud();
} catch (e) {
  log(`iCloud: not available (${e})`);
}
const local = FileManager.local();
const dirs = [];
if (local.bookmarkExists('Planner')) dirs.push(['bookmark "Planner"', local.bookmarkedPath('Planner')]);
if (cloud) dirs.push(['iCloud Drive > Scriptable', cloud.documentsDirectory()]);
dirs.push(['On My iPhone > Scriptable', local.documentsDirectory()]);
const fm = cloud || local;

for (const [label, dir] of dirs) {
  try {
    const names = fm.listContents(dir).filter((n) => /\.json(\.icloud)?$/i.test(n));
    log(`\n${label}: ${names.length ? names.join(', ') : 'no .json files'}`);
  } catch (e) {
    log(`\n${label}: cannot open (${e})`);
  }
}

if (P) {
  const d = await P.loadData();
  if (d) {
    const count = (x) => (Array.isArray(x) ? x.length : Object.keys(x || {}).length);
    log(`\nThe widgets read: saved ${d.savedAt ? d.savedAt.toLocaleString() : 'unknown'}`);
    log(`tasks ${count(d.tasks)}, events ${count(d.events)}, habits ${count(d.habits)}, money ${count(d.transactions)}, savings ${count(d.savings)}, meals ${count(d.meals)}`);
  } else {
    log(`\nThe widgets found no planner data. Save "${P.DATA_FILE}" into iCloud Drive > Scriptable.`);
  }
}

const a = new Alert();
a.title = 'Planner Check';
a.message = lines.join('\n');
a.addAction('OK');
await a.presentAlert();
Script.complete();
