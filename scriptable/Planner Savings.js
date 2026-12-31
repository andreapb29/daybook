// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: brown; icon-glyph: piggy-bank;

// Planner Savings: how close you are to your savings goals.
// Sizes: small, medium, large, and lock screen (rectangular, inline, circular).
// Widget parameter: part of a goal's name, e.g. "trip". Empty = the first goal.

const P = importModule('Planner Common');
const { C, F } = P;
const family = config.widgetFamily || 'small';
const data = await P.loadData();

const ratioOf = (g) => (g.target > 0 ? g.saved / g.target : 0);
const pctOf = (g) => Math.round(ratioOf(g) * 100);

function meter(parent, g, width, h = 6) {
  const img = parent.addImage(P.meterImage(width, h, ratioOf(g), 'ok'));
  img.imageSize = new Size(width, h);
}

function goalRow(parent, g, width, size = 10) {
  const cur = data.settings.currency;
  const box = P.vstack(parent, 3);
  const top = P.hstack(box, 4);
  top.bottomAlignContent();
  P.text(top, g.name, F.bold(size), C.ink);
  top.addSpacer();
  P.text(top, `${pctOf(g)}%`, F.ultra(size + 6), C.pink);
  meter(box, g, width, size > 10 ? 7 : 5);
  const sub = P.hstack(box, 4);
  P.label(sub, `${cur} ${P.fmt(g.saved, 0)} of ${P.fmt(g.target, 0)}`, C.soft, 7);
  sub.addSpacer();
  const left = g.target - g.saved;
  P.label(sub, left > 0 ? `${P.fmt(left, 0)} to go` : 'reached ✓', left > 0 ? C.muted : C.olive, 7);
  return box;
}

function build() {
  if (!data) return P.noData(family);
  const S = P.sizeOf(family);
  const cur = data.settings.currency;
  const goals = data.savings.filter((g) => g.name);
  const g = P.pickByName(goals, args.widgetParameter, 'name');
  const rest = goals.filter((x) => x !== g);

  if (P.isAccessory(family)) {
    const w = P.base(family, 'savings');
    if (family === 'accessoryRectangular') {
      if (!g) P.lockRect(w, '✧', [['no goals yet', 'title'], ['add one in the planner', 'body']]);
      else P.lockRect(w, '✧', [[g.name, 'title'], [`${P.lineBar(ratioOf(g), 10)} ${pctOf(g)}%`, 'mono'], [`${P.fmt(g.saved, 0)} of ${P.fmt(g.target, 0)}`, 'body']]);
    } else {
      P.lockInline(w, '✧', g ? `${g.name} ${pctOf(g)}%` : 'no goals yet');
    }
    return w;
  }

  if (!g) {
    const w = P.base(family, 'savings', { paper: 'cream', spine: true, flowers: [[S.width - 20, S.height - 20, family === 'large' ? 180 : 110, 0.25]] });
    P.kicker(w, 'saving for');
    w.addSpacer();
    const box = P.vstack(w, 0);
    box.size = new Size(family === 'small' ? 130 : 230, 0);
    P.emptyNote(box, 'no goals yet', 'Add one, like a trip, a laptop or an emergency fund.', 'money → savings', family === 'large' ? 30 : 20);
    w.addSpacer();
    return w;
  }

  if (family === 'small') {
    const w = P.base(family, 'savings', { paper: 'cream', spine: true, flowers: [[S.width + 2, S.height + 2, 74, 0.35]] }, [12, 16, 12, 14]);
    P.kicker(w, 'saving for', rest.length ? `+${rest.length}` : '');
    w.addSpacer();
    P.text(w, g.name, F.bold(12), C.ink);
    const n = P.hstack(w, 2);
    n.bottomAlignContent();
    P.big(n, String(pctOf(g)), 44);
    P.text(n, '%', F.thin(18), C.pink);
    n.addSpacer();
    w.addSpacer();
    meter(w, g, 134, 6);
    w.addSpacer(3);
    P.label(w, `${cur} ${P.fmt(g.saved, 0)} of ${P.fmt(g.target, 0)}`, C.soft, 7);
    return w;
  }

  if (family === 'medium') {
    const w = P.base(family, 'savings', { paper: 'cream', spine: true }, [14, 18, 12, 16]);
    const row = P.hstack(w, 14);
    const left = P.vstack(row, 0);
    left.size = new Size(118, 144);
    P.kicker(left, 'saving for');
    left.addSpacer();
    P.text(left, g.name, F.bold(12), C.ink, 2);
    const n = P.hstack(left, 2);
    n.bottomAlignContent();
    P.big(n, String(pctOf(g)), 48);
    P.text(n, '%', F.thin(18), C.pink);
    n.addSpacer();
    left.addSpacer();
    meter(left, g, 118, 6);
    left.addSpacer(3);
    P.label(left, `${P.fmt(g.saved, 0)} of ${P.fmt(g.target, 0)}`, C.soft, 7);
    P.vline(row, 144);
    const right = P.vstack(row, 0);
    right.size = new Size(186, 144);
    if (rest.length) {
      rest.slice(0, 3).forEach((x, i) => {
        if (i) right.addSpacer();
        goalRow(right, x, 186, 9);
      });
      right.addSpacer();
    } else {
      P.emptyNote(right, 'one goal', 'Add more goals in Savings to see them here.', 'money → savings', 18);
      right.addSpacer();
    }
    return w;
  }

  // large: the total saved, then every goal
  const total = goals.reduce((a, x) => a + x.saved, 0);
  const target = goals.reduce((a, x) => a + x.target, 0);
  const w = P.base(family, 'savings', { paper: 'cream', spine: true, flowers: [[S.width - 12, 92, 110, 0.15]] }, [16, 22, 14, 18]);
  P.kicker(w, 'saving for', `${goals.length} ${goals.length === 1 ? 'goal' : 'goals'}`);
  w.addSpacer(4);
  const head = P.hstack(w, 3);
  head.bottomAlignContent();
  P.text(head, cur, F.thin(18), C.pink);
  P.big(head, P.fmt(total, 0), 46);
  head.addSpacer();
  P.label(w, `saved of ${cur} ${P.fmt(target, 0)} · ${target > 0 ? Math.round((total / target) * 100) : 0}%`, C.soft, 7);
  w.addSpacer();
  goals.slice(0, 5).forEach((x, i) => {
    if (i) w.addSpacer();
    goalRow(w, x, 322, 11);
  });
  w.addSpacer();
  P.footer(w, data);
  return w;
}

await P.present(build(), family);
