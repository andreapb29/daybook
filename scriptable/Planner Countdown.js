// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: pink; icon-glyph: hourglass-half;

// Planner Countdown: days left until an event you marked with ◷ in the planner's calendar.
// Sizes: small, medium, large, and lock screen (rectangular, inline, circular).
// Widget parameter (long-press the widget > Edit widget > Parameter): part of the event's name,
// e.g. "seoul". Empty = the soonest countdown.

const P = importModule('Planner Common');
const { C, F } = P;
const family = config.widgetFamily || 'small';
const data = await P.loadData();
const DAY = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const MON = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

function dateText(e) {
  const d = P.parseDs(e.date);
  return `${DAY[d.getDay()]} · ${MON[d.getMonth()]} ${d.getDate()} ${d.getFullYear()}${e.time ? ` · ${e.time}` : ''}`;
}

// "6 weeks + 2 days", "3 days", "tomorrow", "today"
function spanText(n) {
  if (n === 0) return 'today';
  if (n === 1) return 'tomorrow';
  if (n < 14) return `${n} days to go`;
  const w = Math.floor(n / 7);
  const r = n % 7;
  return `${P.plural(w, 'week')}${r ? ` + ${P.plural(r, 'day')}` : ''}`;
}

// the big number with "days" next to it, or "today!"
function bigDays(parent, n, size) {
  const row = P.hstack(parent, 4);
  row.bottomAlignContent();
  if (n === 0) {
    P.big(row, 'today!', size * 0.7);
  } else {
    P.big(row, String(n), size);
    P.label(row, n === 1 ? 'day' : 'days', C.soft, Math.max(8, Math.round(size / 6)));
  }
  row.addSpacer();
  return row;
}

// one square per day left (or per week when it's far away)
function squares(parent, n, width, cell, gap) {
  const perWeek = n > 120;
  const count = perWeek ? Math.ceil(n / 7) : Math.max(1, n);
  const cols = Math.max(1, Math.floor((width + gap) / (cell + gap)));
  const sq = P.squaresImage(Math.min(count, cols * 6), cols, cell, gap, C.pinkSoft, C.pink);
  const img = parent.addImage(sq.img);
  img.imageSize = sq.size;
  parent.addSpacer(3);
  const more = count > cols * 6 ? ` · first ${cols * 6} shown` : '';
  P.label(parent, `each square is a ${perWeek ? 'week' : 'day'} left${more}`, C.muted, 6);
}

function others(parent, list, max, size = 9) {
  const box = P.vstack(parent, 3);
  list.slice(0, max).forEach((e) => {
    const r = P.hstack(box, 6);
    r.centerAlignContent();
    P.swatch(r, e.color === 'green' ? C.olive : C.pink, 5);
    P.text(r, e.title, F.body(size), C.ink);
    r.addSpacer();
    const n = P.daysUntil(e.date);
    P.text(r, n === 0 ? 'today' : `${n}d`, F.bold(size), C.soft);
  });
  return box;
}

function build() {
  if (!data) return P.noData(family);
  const S = P.sizeOf(family);
  const list = P.countdowns(data);
  const e = P.pickByName(list, args.widgetParameter);
  const n = e ? P.daysUntil(e.date) : 0;
  const rest = list.filter((x) => x !== e);

  if (P.isAccessory(family)) {
    const w = P.base(family, 'calendar');
    const icon = e ? (n === 0 ? 'D-DAY' : `D-${n}`) : 'D-?';
    const left = n === 0 ? 'today!' : `${P.plural(n, 'day')} to go`;
    if (family === 'accessoryRectangular') {
      if (!e) P.lockRect(w, icon, [['no countdown yet', 'title'], ['mark an event in the planner calendar', 'body']]);
      else P.lockRect(w, icon, [[e.title, 'title'], [left, 'body'], [dateText(e), 'body']]);
    } else {
      P.lockInline(w, icon, e ? (n === 0 ? `${e.title} is today!` : e.title) : 'no countdown yet');
    }
    return w;
  }

  if (!e) {
    const w = P.base(family, 'calendar', { paper: 'cream', spine: true, flowers: [[S.width - 20, S.height - 20, family === 'large' ? 180 : 110, 0.25]] });
    P.kicker(w, 'countdown');
    w.addSpacer();
    const box = P.vstack(w, 0);
    box.size = new Size(family === 'small' ? 130 : 230, 0);
    P.emptyNote(box, 'nothing yet', 'Tap ◷ on an event in the calendar to count down to it.', 'calendar → event → ◷', family === 'large' ? 32 : 22);
    w.addSpacer();
    return w;
  }

  if (family === 'small') {
    const w = P.base(family, 'calendar', { paper: 'cream', spine: true, flowers: [[S.width + 4, S.height + 2, 86, 0.3]] }, [12, 16, 12, 14]);
    P.kicker(w, 'countdown', rest.length ? `+${rest.length}` : '');
    w.addSpacer();
    bigDays(w, n, 50);
    P.text(w, e.title, F.bold(12), C.ink, 2);
    w.addSpacer(2);
    P.label(w, n > 1 ? spanText(n) : dateText(e), C.soft, 7);
    w.addSpacer();
    return w;
  }

  if (family === 'medium') {
    const w = P.base(family, 'calendar', { paper: 'cream', spine: true, flowers: [[118, S.height + 8, 110, 0.4]] }, [14, 18, 12, 16]);
    const row = P.hstack(w, 14);
    const left = P.vstack(row, 0);
    left.size = new Size(126, 144);
    P.kicker(left, 'countdown');
    left.addSpacer();
    bigDays(left, n, 58);
    P.label(left, n > 1 ? 'to go' : '', C.soft, 7);
    left.addSpacer();
    const right = P.vstack(row, 3);
    right.size = new Size(178, 144);
    P.text(right, e.title, F.bold(14), C.ink, 2);
    P.label(right, dateText(e), C.muted, 7);
    P.label(right, spanText(n), C.pink, 7);
    right.addSpacer();
    squares(right, n, 178, 6, 2);
    if (rest.length) {
      right.addSpacer(6);
      others(right, rest, 1, 9);
    }
    return w;
  }

  // large
  const w = P.base(family, 'calendar', { paper: 'cream', spine: true, flowers: [[S.width - 12, 96, 120, 0.15]] }, [16, 22, 14, 18]);
  P.kicker(w, 'countdown', rest.length ? `${list.length} countdowns` : '');
  w.addSpacer();
  bigDays(w, n, 96);
  P.text(w, e.title, F.ultra(26), C.ink, 2);
  P.label(w, dateText(e), C.muted, 8);
  P.label(w, spanText(n), C.pink, 8);
  w.addSpacer();
  squares(w, n, 322, 8, 3);
  if (rest.length) {
    w.addSpacer();
    P.kicker(w, 'also counting');
    w.addSpacer(3);
    others(w, rest, 3, 10);
  }
  w.addSpacer();
  P.footer(w, data);
  return w;
}

await P.present(build(), family);
