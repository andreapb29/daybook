// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: orange; icon-glyph: fire;

// Planner Streak: how many days (or weeks / months) in a row you kept a habit.
// Habit checks are as of the last "save for widgets".
// Sizes: small, medium, large, and lock screen (rectangular, inline, circular).
// Widget parameter: part of a habit's name, e.g. "read". Empty = your longest daily streak.

const P = importModule('Planner Common');
const { C, F } = P;
const family = config.widgetFamily || 'small';
const data = await P.loadData();

// the last n periods of a habit, oldest first, as stamp states
function lastPeriods(h, n) {
  const t = P.today();
  const keys = [];
  let k = h.freq === 'day' ? t : P.periodKey(h.freq, t);
  for (let i = 0; i < n; i += 1) {
    keys.unshift(k);
    if (h.freq === 'day') k = P.addDays(k, -1);
    else if (h.freq === 'week') k = P.addDays(k, -7);
    else {
      const d = new Date(Number(k.slice(0, 4)), Number(k.slice(5, 7)) - 2, 1);
      k = `${d.getFullYear()}-${P.pad(d.getMonth() + 1)}`;
    }
  }
  return keys.map((x) => (h.freq === 'day' ? Boolean(h.log[x]) : P.num(h.log[x]) >= h.target));
}

function stamps(parent, h, n, cell) {
  const row = P.hstack(parent, 2);
  const col = h.color === 'pink' ? C.pink : C.olive;
  lastPeriods(h, n).forEach((on, i) => {
    const img = row.addImage(P.stampImage(on ? 'done' : (i === n - 1 ? 'future' : 'open'), col, cell));
    img.imageSize = new Size(cell, cell);
  });
  return row;
}

const thisWord = (s) => (s.unit === 'day' ? 'today' : `this ${s.unit}`);
const unitWord = (s, n) => (s.unit === 'day' ? (n === 1 ? 'day' : 'days') : (n === 1 ? s.unit : `${s.unit}s`));

function hero(parent, item, size) {
  const { h, s } = item;
  const row = P.hstack(parent, 4);
  row.bottomAlignContent();
  P.big(row, String(s.current), size);
  P.label(row, `${unitWord(s, s.current)} in a row`, C.soft, Math.max(7, Math.round(size / 7)));
  row.addSpacer();
  P.text(parent, h.name, F.bold(Math.round(size / 4)), C.ink);
  const sub = P.hstack(parent, 6);
  P.label(sub, `best ${s.best}`, C.muted, 7);
  P.label(sub, s.doneNow ? `✓ ${thisWord(s)}` : `not yet ${thisWord(s)}`, s.doneNow ? C.olive : C.pink, 7);
  sub.addSpacer();
}

function rows(parent, items, n, cell, width) {
  const box = P.vstack(parent, 6);
  items.forEach((it) => {
    const r = P.hstack(box, 6);
    r.centerAlignContent();
    const name = r.addStack();
    name.size = new Size(width - n * (cell + 2) - 40, 0);
    P.text(name, it.h.name, F.body(10), C.ink);
    stamps(r, it.h, n, cell);
    const v = r.addStack();
    v.size = new Size(28, 0);
    v.addSpacer();
    P.text(v, String(it.s.current), F.bold(11), it.s.current ? C.ink : C.muted);
  });
  return box;
}

function build() {
  if (!data) return P.noData(family);
  const S = P.sizeOf(family);
  const items = data.habits.map((h) => ({ h, s: P.streakOf(h) }))
    .sort((a, b) => ((a.h.freq === 'day' ? 0 : 1) - (b.h.freq === 'day' ? 0 : 1)) || (b.s.current - a.s.current));
  const q = String(args.widgetParameter || '').trim().toLowerCase();
  const top = (q && items.find((x) => x.h.name.toLowerCase().includes(q))) || items[0];
  const rest = items.filter((x) => x !== top);

  if (P.isAccessory(family)) {
    const w = P.base(family, 'habits');
    if (!top) {
      if (family === 'accessoryRectangular') P.lockRect(w, '✦0', [['no streaks yet', 'title'], ['add a habit in the planner', 'body']]);
      else P.lockInline(w, '✦0', 'no streaks yet');
      return w;
    }
    const n = top.s.current;
    const icon = `✦${n}`;
    if (family === 'accessoryRectangular') {
      P.lockRect(w, icon, [
        [top.h.name, 'title'],
        [`${unitWord(top.s, n)} in a row · best ${top.s.best}`, 'body'],
        [P.flowerStamps(lastPeriods(top.h, 7)), 'mono']
      ]);
    } else {
      P.lockInline(w, icon, top.s.unit === 'day' ? top.h.name : `${unitWord(top.s, n)} · ${top.h.name}`);
    }
    return w;
  }

  if (!top) {
    const w = P.base(family, 'habits', { paper: 'white', flowers: [[S.width - 20, S.height - 20, family === 'large' ? 180 : 110, 0.25]] });
    P.kicker(w, 'streak');
    w.addSpacer();
    const box = P.vstack(w, 0);
    box.size = new Size(family === 'small' ? 130 : 230, 0);
    P.emptyNote(box, 'no streaks yet', 'Add a habit and check it off to start one.', 'trackers → habits', family === 'large' ? 30 : 20);
    w.addSpacer();
    return w;
  }

  if (family === 'small') {
    const w = P.base(family, 'habits', { paper: 'white', flowers: [[S.width - 6, 10, 64, 0.3]] }, [12, 14, 12, 14]);
    P.kicker(w, 'streak');
    w.addSpacer();
    hero(w, top, 46);
    w.addSpacer();
    stamps(w, top.h, 7, 14);
    return w;
  }

  if (family === 'medium') {
    const w = P.base(family, 'habits', { paper: 'white', flowers: [[S.width + 8, S.height + 6, 100, 0.35]] }, [14, 16, 12, 16]);
    const row = P.hstack(w, 14);
    const left = P.vstack(row, 0);
    left.size = new Size(128, 144);
    P.kicker(left, 'streak');
    left.addSpacer();
    hero(left, top, 46);
    left.addSpacer();
    stamps(left, top.h, 7, 14);
    P.vline(row, 144);
    const right = P.vstack(row, 4);
    right.size = new Size(176, 144);
    if (rest.length) {
      P.kicker(right, 'the others', 'last 7');
      right.addSpacer(2);
      rows(right, rest.slice(0, 5), 7, 9, 176);
    } else {
      P.emptyNote(right, 'one habit', 'Add more habits to see all your streaks here.', 'trackers → habits', 18);
    }
    right.addSpacer();
    return w;
  }

  // large
  const w = P.base(family, 'habits', { paper: 'white', flowers: [[S.width - 12, 92, 110, 0.15]] }, [16, 18, 14, 18]);
  P.kicker(w, 'streak', `${items.length} ${items.length === 1 ? 'habit' : 'habits'}`);
  w.addSpacer(4);
  hero(w, top, 66);
  w.addSpacer(8);
  stamps(w, top.h, 14, 20);
  w.addSpacer();
  if (rest.length) {
    P.kicker(w, 'the others', 'last 14');
    w.addSpacer(4);
    rows(w, rest.slice(0, 6), 14, 11, 328);
  }
  w.addSpacer();
  P.footer(w, data);
  return w;
}

await P.present(build(), family);
