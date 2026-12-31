// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: green; icon-glyph: tint;

// Planner Water & Habits: today's water glasses and the habits as a stamp card.
// Water and habit checks are as of the last "save for widgets".
// Sizes: small, medium, large, and lock screen (rectangular, inline, circular).

const P = importModule('Planner Common');
const { C, F } = P;
const family = config.widgetFamily || 'medium';
const data = await P.loadData();
const MOODS = ['╥﹏╥', '•︵•', '•_•', '•‿•', '≧▽≦'];

// "1,0 L  of 2,0 L"
function liters(parent, glasses, size) {
  const row = P.hstack(parent, 3);
  row.bottomAlignContent();
  P.big(row, P.liters(data, glasses), size, C.olive);
  P.text(row, 'L', F.thin(size * 0.45), C.olive);
  P.label(row, ` of ${P.fmt(data.settings.waterGoal, 1)} l`, C.soft, 7);
  row.addSpacer();
  return row;
}

function toGo(goal, glasses) {
  const left = Math.max(0, goal - glasses);
  if (!left) return 'goal reached ✓';
  return glasses ? `${left} ${left === 1 ? 'glass' : 'glasses'} to go` : `${goal} glasses to go · tap a cup in the planner`;
}

function periodRows(parent, list, width) {
  const box = P.vstack(parent, 6);
  list.forEach((h) => {
    const c = P.num(h.log[P.periodKey(h.freq, P.today())]);
    const r = P.vstack(box, 3);
    const top = P.hstack(r, 4);
    P.text(top, h.name, F.body(9), C.ink);
    top.addSpacer();
    P.label(top, `${c}/${h.target} this ${h.freq}`, c >= h.target ? C.olive : C.muted, 7);
    const img = r.addImage(P.segmentsImage(c, h.target, width, 4, h.color === 'pink' ? C.pink : C.olive));
    img.imageSize = new Size(width, 4);
  });
  return box;
}

function noHabits(parent, cell, size) {
  P.emptyNote(parent, 'stamp card', 'Add a daily habit and collect a stamp every day you do it.', 'trackers → habits', size);
  parent.addSpacer();
  P.placeholderStamps(parent, cell);
}

function build() {
  if (!data) return P.noData(family);
  const t = P.today();
  const S = P.sizeOf(family);
  const daily = data.habits.filter((h) => h.freq === 'day');
  const others = data.habits.filter((h) => h.freq !== 'day');
  const doneToday = daily.filter((h) => h.log[t]).length;
  const h = data.health[t] || {};
  const glasses = P.num(h.water);
  const goal = P.glassesGoal(data);

  if (P.isAccessory(family)) return P.homeOnly(family, 'water & habits');

  const cols = Math.min(goal, family === 'large' ? 10 : 5);

  if (family === 'small') {
    const w = P.base(family, 'habits', { paper: 'white', flowers: [[S.width - 6, 8, 64, 0.3]] }, [12, 14, 12, 14]);
    P.label(w, 'water today', C.muted, 7);
    liters(w, glasses, 30);
    w.addSpacer();
    P.glasses(w, goal, glasses, cols, 22, 24, 5);
    w.addSpacer();
    const row = P.hstack(w, 3);
    row.centerAlignContent();
    if (daily.length) {
      P.label(row, 'habits', C.muted, 7);
      row.addSpacer();
      daily.slice(0, 6).forEach((x) => {
        const img = row.addImage(P.stampImage(x.log[t] ? 'done' : 'open', x.color === 'pink' ? C.pink : C.olive, 10));
        img.imageSize = new Size(10, 10);
      });
    } else {
      P.label(row, toGo(goal, glasses).split(' · ')[0], C.soft, 7);
      row.addSpacer();
    }
    return w;
  }

  if (family === 'medium') {
    const w = P.base(family, 'habits', { paper: 'white', flowers: [[S.width + 8, S.height + 6, 110, 0.35]] }, [14, 16, 12, 16]);
    const row = P.hstack(w, 14);
    const left = P.vstack(row, 0);
    left.size = new Size(144, 144);
    P.label(left, 'water today', C.muted, 7);
    liters(left, glasses, 30);
    left.addSpacer();
    P.glasses(left, goal, glasses, cols, 22, 26, 6);
    left.addSpacer();
    P.label(left, toGo(goal, glasses).split(' · ')[0], C.soft, 7);
    P.vline(row, 144);
    const right = P.vstack(row, 5);
    right.size = new Size(160, 144);
    if (daily.length) {
      P.kicker(right, 'stamp card', `${doneToday}/${daily.length} today`);
      P.stampCard(right, daily.slice(0, 4), 13, 44);
      right.addSpacer();
      if (others[0]) periodRows(right, others.slice(0, 1), 160);
    } else {
      noHabits(right, 17, 20);
    }
    return w;
  }

  // large
  const w = P.base(family, 'habits', { paper: 'white', flowers: [[S.width - 26, 30, 120, 0.15]] }, [16, 18, 14, 18]);
  P.label(w, 'water today', C.muted, 7);
  liters(w, glasses, 44);
  w.addSpacer(4);
  P.glasses(w, goal, glasses, cols, 26, 30, 6);
  w.addSpacer(4);
  P.label(w, toGo(goal, glasses), C.soft, 7);
  w.addSpacer();
  const weightDay = Object.keys(data.health).filter((d) => P.num(data.health[d].weight) > 0 && d <= t).sort().pop();
  const stats = P.hstack(w, 6);
  [['mood', h.mood ? MOODS[h.mood - 1] : '—'], ['steps', h.steps ? P.fmt(h.steps, 0) : '—'],
    ['weight', weightDay ? `${P.fmt(data.health[weightDay].weight, 1)} kg` : '—'], ['workout', h.workout ? '✓' : '—']].forEach(([k, v]) => {
    const s = P.vstack(stats, 1);
    s.size = new Size(77, 0);
    s.setPadding(4, 7, 4, 7);
    s.backgroundColor = P.TINT.green;
    P.label(s, k, C.muted, 6);
    P.text(s, v, F.bold(11), v === '—' ? C.muted : C.ink);
  });
  w.addSpacer();
  if (daily.length) {
    P.kicker(w, 'stamp card', `${doneToday}/${daily.length} today`);
    w.addSpacer(4);
    P.stampCard(w, daily.slice(0, others.length ? 4 : 6), 18, 110);
  } else {
    const box = P.vstack(w, 4);
    noHabits(box, 24, 22);
  }
  if (others.length) {
    w.addSpacer();
    P.kicker(w, 'this week & month');
    w.addSpacer(4);
    periodRows(w, others.slice(0, daily.length ? 2 : 4), 328);
  }
  w.addSpacer();
  P.footer(w, data);
  return w;
}

await P.present(build(), family);
