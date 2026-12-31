// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: deep-green; icon-glyph: calendar-alt;

// Planner Schedule: the day as a timeline, with the week strip and what's next.
// Sizes: small, medium, large, and lock screen (rectangular, inline, circular).

const P = importModule('Planner Common');
const { C, F } = P;
const family = config.widgetFamily || 'medium';
const data = await P.loadData();
const MONTH = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];

function untilText(e) {
  if (!e || !e.time) return '';
  const [h, m] = e.time.split(':').map(Number);
  const now = new Date();
  const mins = h * 60 + m - (now.getHours() * 60 + now.getMinutes());
  if (mins <= 0) return 'happening now';
  if (mins < 60) return `in ${mins} min`;
  return `in ${Math.floor(mins / 60)} h ${mins % 60 ? `${mins % 60} min` : ''}`.trim();
}

function build() {
  if (!data) return P.noData(family);
  const t = P.today();
  const S = P.sizeOf(family);
  const evs = P.eventsOn(data, t);
  const next = P.nextEvent(data);

  if (P.isAccessory(family)) return P.homeOnly(family, 'schedule');

  if (family === 'small') {
    const w = P.base(family, 'calendar', { paper: 'white', flowers: [[S.width + 4, S.height + 4, 90, 0.3]] }, [12, 12, 12, 14]);
    const head = P.hstack(w, 4);
    head.bottomAlignContent();
    P.big(head, 'today', 22);
    head.addSpacer();
    P.label(head, `${evs.length} ${evs.length === 1 ? 'event' : 'events'}`, C.muted, 7);
    w.addSpacer(6);
    if (evs.length) {
      P.timeline(w, evs.slice(0, 5), { size: 9, timeW: 26, rowH: 19 });
      w.addSpacer();
      return w;
    }
    w.addSpacer();
    P.big(w, 'free', 34);
    P.text(w, 'Nothing scheduled today.', F.italic(10), C.soft);
    w.addSpacer();
    const soon = P.upcoming(data, 1)[0];
    P.label(w, soon ? `next · ${P.shortDate(soon.date)} ${soon.title}` : 'plan → calendar', C.pink, 7);
    return w;
  }

  if (family === 'medium') {
    const w = P.base(family, 'calendar', { paper: 'white', flowers: [[8, S.height + 2, 100, 0.4]] }, [14, 16, 12, 14]);
    const row = P.hstack(w, 14);
    const left = P.vstack(row, 1);
    left.size = new Size(116, 144);
    P.label(left, 'next up', C.muted, 7);
    if (next) {
      P.big(left, next.time || 'all day', 34);
      P.text(left, next.title, F.bold(11), C.ink, 2);
      left.addSpacer(2);
      P.label(left, untilText(next), C.pink, 7);
    } else {
      P.big(left, 'free', 34);
      P.text(left, 'Nothing else today.', F.body(10), C.muted, 2);
    }
    left.addSpacer();
    const right = P.vstack(row, 6);
    P.weekStrip(right, data, 202, { cell: 15, font: 8 });
    P.hairline(right);
    const rest = evs.filter((e) => e !== next);
    const soon = P.upcoming(data, 4);
    if (rest.length) P.timeline(right, rest.slice(0, 4), { size: 9, timeW: 26, rowH: 17 });
    else if (soon.length) {
      P.label(right, 'coming up', C.muted, 7);
      P.upcomingRows(right, soon.slice(0, 3), 9);
    } else {
      right.addSpacer();
      P.text(right, 'Nothing else on the calendar.', F.italic(10), C.soft);
      P.label(right, 'plan → calendar', C.pink, 7);
    }
    right.addSpacer();
    return w;
  }

  // large: month title, week strip, today and tomorrow on one rail each
  const w = P.base(family, 'calendar', { paper: 'white', flowers: [[S.width - 26, 26, 120, 0.15]] }, [14, 18, 14, 18]);
  const head = P.hstack(w, 6);
  head.bottomAlignContent();
  P.big(head, MONTH[P.parseDs(t).getMonth()], 28);
  P.label(head, String(P.parseDs(t).getFullYear()), C.muted, 8);
  head.addSpacer();
  w.addSpacer(8);
  P.weekStrip(w, data, 328, { cell: 20, font: 10 });
  w.addSpacer(10);
  P.hairline(w);
  w.addSpacer();
  P.kicker(w, 'today', next && next.time ? `next ${untilText(next)}` : '');
  w.addSpacer(2);
  if (evs.length) P.timeline(w, evs.slice(0, 5), { size: 11, timeW: 34, rowH: 21, full: true });
  else P.emptyNote(w, 'free', 'Nothing scheduled today.', '', 26);
  if (evs.length > 5) P.label(w, `+ ${evs.length - 5} more`, C.muted, 7);
  w.addSpacer();
  const tom = P.addDays(t, 1);
  const tevs = P.eventsOn(data, tom);
  P.kicker(w, 'tomorrow', P.shortDate(tom));
  w.addSpacer(2);
  if (tevs.length) P.timeline(w, tevs.slice(0, 3), { size: 10, timeW: 34, rowH: 19, today: false, full: true });
  else P.text(w, 'Nothing yet.', F.italic(10), C.soft);
  const later = P.upcoming(data, 6).filter((e) => e.date > tom).slice(0, evs.length > 3 ? 2 : 3);
  w.addSpacer();
  P.kicker(w, 'coming up');
  w.addSpacer(3);
  if (later.length) P.upcomingRows(w, later, 10);
  else P.label(w, 'nothing else yet · plan → calendar', C.pink, 7);
  w.addSpacer();
  P.footer(w, data);
  return w;
}

await P.present(build(), family);
