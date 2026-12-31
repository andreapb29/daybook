// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: brown; icon-glyph: wallet;

// Planner Money: what's left this month, the budget against the days passed, and where it went.
// Sizes: small, medium, large, and lock screen (rectangular, inline, circular).

const P = importModule('Planner Common');
const { C, F } = P;
const family = config.widgetFamily || 'medium';
const data = await P.loadData();
const MONTH = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];

function monthInfo() {
  const d = P.parseDs(P.today());
  const days = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  return { day: d.getDate(), days, name: MONTH[d.getMonth()] };
}

// "R$ 165" in big thin type
function leftAmount(parent, fin, size) {
  const color = fin.left < 0 ? C.over : C.pink;
  const n = P.hstack(parent, 3);
  n.bottomAlignContent();
  P.text(n, data.settings.currency, F.thin(size * 0.4), color);
  P.big(n, P.fmt(fin.left, 0), size, color);
  n.addSpacer();
  return n;
}

// "↑ in 4.200" / "↓ out 4.035"
function flow(parent, arrow, name, value, color, size = 11) {
  const s = P.vstack(parent, 0);
  const top = P.hstack(s, 3);
  P.text(top, arrow, F.bold(8), color);
  P.label(top, name, C.muted, 7);
  P.text(s, value, F.bold(size), C.ink);
  return s;
}

function flows(parent, fin, size, spacing = 16) {
  const row = P.hstack(parent, spacing);
  flow(row, '↑', 'in', P.fmt(fin.income, 0), C.olive, size);
  flow(row, '↓', 'out', P.fmt(fin.out, 0), C.pink, size);
  row.addSpacer();
  return row;
}

// budget pace bar with "81% of 5.000" and "day 12 of 31" under it
function pace(parent, fin, width, barH = 6) {
  const budget = data.settings.monthlyBudget;
  const b = P.budgetState(fin.out, budget);
  const m = monthInfo();
  if (!b) {
    P.label(parent, 'set a monthly budget in finances', C.pink, 7);
    return;
  }
  const img = parent.addImage(P.paceImage(width, b.p / 100, m.day / m.days, b.st, barH));
  img.imageSize = new Size(width, barH + 8);
  const r = P.hstack(parent, 3);
  if (b.st !== 'ok') P.text(r, b.st === 'over' ? '✕' : '▲', F.body(7), b.st === 'over' ? C.over : C.warn);
  P.label(r, `${Math.round(b.p)}% of ${P.fmt(budget, 0)}`, b.st === 'ok' ? C.soft : (b.st === 'over' ? C.over : C.warn), 7);
  r.addSpacer();
  P.label(r, `▎day ${m.day} of ${m.days}`, C.brown, 7);
}

function build() {
  if (!data) return P.noData(family);
  const fin = P.monthTotals(data, P.monthKey(P.today()));
  const cur = data.settings.currency;
  const S = P.sizeOf(family);
  const m = monthInfo();
  const b = P.budgetState(fin.out, data.settings.monthlyBudget);
  const { total, parts } = P.spendParts(fin.txs);

  if (P.isAccessory(family)) {
    const w = P.base(family, 'finances');
    if (family === 'accessoryRectangular') {
      const lines = [[`${cur} ${P.fmt(fin.left, 0)} left · ${m.name.slice(0, 3)}`, 'title']];
      if (b) {
        lines.push([`${P.lineBar(b.p / 100, 10)} ${Math.round(b.p)}%`, 'mono']);
        lines.push([b.st === 'over' ? `over by ${P.fmt(fin.out - data.settings.monthlyBudget, 0)}` : `out ${P.fmt(fin.out, 0)} of ${P.fmt(data.settings.monthlyBudget, 0)}`, 'body']);
      } else {
        lines.push([`in ${P.fmt(fin.income, 0)} · out ${P.fmt(fin.out, 0)}`, 'body']);
      }
      P.lockRect(w, '$', lines);
    } else {
      P.lockInline(w, '$', `${P.fmt(fin.left, 0)} left${b ? ` · ${Math.round(b.p)}%` : ''}`);
    }
    return w;
  }

  const empty = !fin.txs.length;

  if (family === 'small') {
    const w = P.base(family, 'finances', { paper: 'cream', spine: true, flowers: [[S.width + 2, S.height + 2, 74, 0.35]] }, [12, 16, 12, 14]);
    P.kicker(w, 'money', m.name.slice(0, 3));
    w.addSpacer(2);
    leftAmount(w, fin, 34);
    P.label(w, empty ? 'no money moves yet' : 'left this month', C.muted, 7);
    w.addSpacer();
    flows(w, fin, 11);
    w.addSpacer(4);
    if (b) pace(w, fin, 136);
    else P.label(w, empty ? 'finances → add' : 'set a budget in finances', C.pink, 7);
    return w;
  }

  if (family === 'medium') {
    const w = P.base(family, 'finances', { paper: 'cream', spine: true }, [14, 18, 12, 16]);
    const row = P.hstack(w, 14);
    const left = P.vstack(row, 2);
    left.size = new Size(140, 144);
    P.kicker(left, 'money', m.name);
    leftAmount(left, fin, 34);
    P.label(left, empty ? 'no money moves yet' : 'left this month', C.muted, 7);
    left.addSpacer();
    flows(left, fin, 11);
    left.addSpacer(4);
    pace(left, fin, 140);
    P.vline(row, 144);
    const right = P.vstack(row, 6);
    right.size = new Size(162, 144);
    if (total) {
      P.kicker(right, 'where it went', `${parts.length} ${parts.length === 1 ? 'category' : 'categories'}`);
      P.barRows(right, parts, 162, 5, 9, 54);
      right.addSpacer();
    } else {
      P.emptyNote(right, 'nothing spent', 'No spending logged this month yet.', 'finances → add', 20);
      right.addSpacer();
    }
    return w;
  }

  // large: what's left, the budget pace, every day of the month, the categories
  const w = P.base(family, 'finances', { paper: 'cream', spine: true, flowers: [[S.width - 10, 60, 90, 0.25]] }, [16, 20, 14, 18]);
  P.kicker(w, 'money', `${m.name} · ${cur}`);
  w.addSpacer(2);
  const top = P.hstack(w, 0);
  top.bottomAlignContent();
  const l = P.vstack(top, 0);
  leftAmount(l, fin, 46);
  P.label(l, empty ? 'no money moves yet' : 'left this month', C.muted, 7);
  top.addSpacer();
  flows(top, fin, 13, 18);
  w.addSpacer();
  pace(w, fin, 326, 8);
  w.addSpacer();
  const values = Array.from({ length: m.days }, () => 0);
  fin.txs.filter((x) => x.type !== 'in').forEach((x) => {
    const d = P.parseDs(x.date).getDate();
    values[d - 1] += P.num(x.amount);
  });
  const budget = data.settings.monthlyBudget;
  P.kicker(w, 'every day', fin.out ? `avg ${P.fmt(fin.out / m.day, 0)} a day` : 'nothing yet');
  w.addSpacer(4);
  const img = w.addImage(P.dayColumnsImage(values, m.day - 1, 326, 48, budget > 0 ? budget / m.days : 0));
  img.imageSize = new Size(326, 48);
  const axis = P.hstack(w);
  P.label(axis, '1', C.muted, 6);
  axis.addSpacer();
  if (budget > 0) P.label(axis, '- - - daily budget', C.soft, 6);
  axis.addSpacer();
  P.label(axis, String(m.days), C.muted, 6);
  w.addSpacer();
  if (total) {
    P.kicker(w, 'where it went', 'by category');
    w.addSpacer(4);
    P.barRows(w, parts, 326, 5, 10, 76);
  } else {
    P.emptyNote(w, 'nothing spent', 'No spending logged this month yet.', 'finances → add', 22);
  }
  w.addSpacer();
  P.footer(w, data);
  return w;
}

await P.present(build(), family);
