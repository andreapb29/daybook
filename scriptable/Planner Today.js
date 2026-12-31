// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: pink; icon-glyph: book-open;

// Planner Today: a diary page for today: the date, the affirmation, what to do and what's next.
// Sizes: small, medium, large, and lock screen (rectangular, inline, circular).

const P = importModule('Planner Common');
const { C, F } = P;
const family = config.widgetFamily || 'medium';
const data = await P.loadData();
const DAY = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const MONTH = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];

function isoWeek(s) {
  const d = P.parseDs(s);
  d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7));
  const w1 = new Date(d.getFullYear(), 0, 4);
  return 1 + Math.round(((d - w1) / 86400000 - 3 + ((w1.getDay() + 6) % 7)) / 7);
}

// "next ↗ 14:00 Study session" on a pink tint
function nextStrip(parent, e, size = 9) {
  const row = P.hstack(parent, 5);
  row.centerAlignContent();
  row.setPadding(3, 6, 3, 6);
  row.backgroundColor = e && e.color === 'green' ? P.TINT.green : P.TINT.pink;
  P.text(row, 'next ↗', F.label(size - 2), C.muted);
  if (e) {
    P.text(row, e.time || 'all day', F.bold(size), C.soft);
    P.text(row, e.title, F.body(size));
  } else {
    P.text(row, 'nothing else today', F.body(size), C.muted);
  }
  row.addSpacer();
  return row;
}

function build() {
  if (!data) return P.noData(family);
  const t = P.today();
  const d = P.parseDs(t);
  const tasks = P.tasksOn(data, t);
  const open = tasks.filter((x) => !x.done);
  const next = P.nextEvent(data);
  const S = P.sizeOf(family);
  const art = { paper: 'cream', spine: true };

  if (P.isAccessory(family)) return P.homeOnly(family, 'today');

  if (family === 'small') {
    art.flowers = [[S.width - 14, 18, 96, 0.1]];
    const w = P.base(family, 'home', art, [12, 18, 12, 14]);
    const top = P.hstack(w, 6);
    top.bottomAlignContent();
    P.big(top, String(d.getDate()), 46);
    const side = P.vstack(top, 0);
    P.label(side, DAY[d.getDay()].slice(0, 3), C.soft, 8);
    P.label(side, MONTH[d.getMonth()].slice(0, 3), C.muted, 8);
    side.addSpacer(6);
    top.addSpacer();
    w.addSpacer();
    P.text(w, P.affirmation(data), F.italic(11), C.soft, 3);
    w.addSpacer();
    const foot = P.hstack(w, 5);
    foot.bottomAlignContent();
    if (tasks.length) {
      P.text(foot, String(open.length), F.bold(13), C.ink);
      P.label(foot, 'to do', C.muted, 7);
    } else {
      P.label(foot, 'a free day ✿', C.soft, 7);
    }
    foot.addSpacer();
    if (next) P.label(foot, `next ${next.time || 'all day'}`, C.pink, 7);
    return w;
  }

  if (family === 'medium') {
    art.flowers = [[118, S.height + 6, 120, 0.35]];
    const w = P.base(family, 'home', art, [14, 18, 14, 14]);
    const row = P.hstack(w, 14);
    const left = P.vstack(row, 0);
    left.size = new Size(112, 142);
    P.big(left, String(d.getDate()), 50);
    P.label(left, DAY[d.getDay()], C.soft, 8);
    P.label(left, `${MONTH[d.getMonth()]} ${d.getFullYear()}`, C.muted, 7);
    left.addSpacer(8);
    P.text(left, P.affirmation(data), F.italic(10), C.soft, 3);
    left.addSpacer();
    const right = P.vstack(row, 4);
    if (tasks.length) {
      P.kicker(right, 'to do', `${tasks.length - open.length} / ${tasks.length} done`);
      const list = P.vstack(right, 3);
      tasks.slice(0, 4).forEach((x, i) => P.taskRow(list, x, 10, i < Math.min(4, tasks.length) - 1));
    } else {
      right.addSpacer();
      P.emptyNote(right, 'a free day', 'Nothing planned today. Enjoy it.', 'plan → tasks', 24);
    }
    right.addSpacer();
    nextStrip(right, next);
    return w;
  }

  // large: the full diary page
  art.flowers = [[S.width - 34, 34, 150, 0.08]];
  const w = P.base(family, 'home', art, [16, 20, 14, 16]);
  const head = P.hstack(w, 8);
  head.bottomAlignContent();
  P.big(head, String(d.getDate()), 62);
  const side = P.vstack(head, 1);
  P.label(side, DAY[d.getDay()], C.soft, 9);
  P.label(side, `${MONTH[d.getMonth()]} ${d.getFullYear()} · week ${isoWeek(t)}`, C.muted, 7);
  side.addSpacer(10);
  head.addSpacer();
  w.addSpacer(6);
  P.quote(w, P.affirmation(data), 11, 2);
  w.addSpacer();
  if (tasks.length) {
    P.kicker(w, 'to do', `${tasks.length - open.length} / ${tasks.length} done`);
    w.addSpacer(4);
    const list = P.vstack(w, 4);
    tasks.slice(0, 5).forEach((x, i) => P.taskRow(list, x, 11, i < Math.min(5, tasks.length) - 1));
    if (tasks.length > 5) P.label(list, `+ ${tasks.length - 5} more`, C.muted, 7);
  } else {
    P.emptyNote(w, 'a free day', 'Nothing planned today. Enjoy it.', 'plan → tasks', 26);
  }
  w.addSpacer();
  const hm = P.nowHm();
  const evs = P.eventsOn(data, t).filter((e) => !e.time || (e.end || e.time) >= hm);
  if (evs.length) {
    P.kicker(w, 'still today', `${evs.length} left`);
    w.addSpacer(3);
    P.timeline(w, evs.slice(0, 3), { size: 10 });
  } else {
    const soon = P.upcoming(data, 3);
    P.kicker(w, soon.length ? 'coming up' : 'still today');
    w.addSpacer(4);
    if (soon.length) P.upcomingRows(w, soon, 10);
    else P.text(w, 'Free for the rest of the day.', F.body(10), C.muted);
  }
  w.addSpacer();
  P.hairline(w);
  w.addSpacer(6);
  P.weekStrip(w, data, 328, { cell: 18, font: 9 });
  P.footer(w, data);
  return w;
}

await P.present(build(), family);
