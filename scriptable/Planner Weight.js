// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: light-gray; icon-glyph: weight;

// Planner Weight: the latest weight in big type over a chart that runs off the edge of the widget.
// Sizes: small, medium, large, and lock screen (rectangular, inline, circular).
// Widget parameter (long-press the widget > Edit widget > Parameter): 30, 90, 365 or all. Default 90.

const P = importModule('Planner Common');
const { C, F } = P;
const family = config.widgetFamily || 'medium';
const data = await P.loadData();
const range = ['30', '90', '365', 'all'].includes(String(args.widgetParameter || '').trim()) ? String(args.widgetParameter).trim() : '90';
const rangeLabel = { 30: '30 days', 90: '90 days', 365: '1 year', all: 'all time' }[range];

function headline(parent, now, size) {
  const n = P.hstack(parent, 3);
  n.bottomAlignContent();
  P.big(n, P.fmt(now, 1), size);
  P.text(n, 'kg', F.thin(size * 0.4), C.pink);
  n.addSpacer();
  return n;
}

function build() {
  if (!data) return P.noData(family);
  const pts = P.weightPoints(data, range);
  const goal = data.settings.weightGoal;
  const S = P.sizeOf(family);
  const now = pts.length ? pts[pts.length - 1].v : 0;
  const change = pts.length > 1 ? now - pts[0].v : 0;

  if (P.isAccessory(family)) return P.homeOnly(family, 'weight');

  if (!pts.length) {
    const fs = family === 'large' ? 190 : family === 'medium' ? 130 : 90;
    const w = P.base(family, 'health', { paper: 'white', flowers: [[S.width - fs * 0.22, S.height - fs * 0.22, fs, 0.25]] }, [14, 16, 14, 16]);
    P.kicker(w, 'weight', rangeLabel);
    w.addSpacer();
    const box = P.vstack(w, 0);
    box.size = new Size(family === 'small' ? 120 : 230, 0);
    const line = family === 'small' ? 'Log one and the line starts here.' : 'Log your weight and the line starts here.';
    P.emptyNote(box, 'no weigh-ins', line, 'trackers → health', family === 'large' ? 34 : family === 'medium' ? 26 : 20);
    w.addSpacer();
    return w;
  }

  const chart = { points: pts, goal, from: pts[0].d, bleed: 0 };
  if (family === 'small') {
    Object.assign(chart, { x: 0, y: 92, w: S.width - 10, h: S.height - 100, bleed: 8 });
    const w = P.base(family, 'health', { paper: 'white', chart }, [12, 14, 12, 14]);
    P.kicker(w, 'weight', rangeLabel);
    w.addSpacer(2);
    headline(w, now, 34);
    P.label(w, `${P.signed(change)} kg`, C.soft, 8);
    w.addSpacer();
    return w;
  }

  if (family === 'medium') {
    Object.assign(chart, { x: 140, y: 26, w: S.width - 150, h: S.height - 34, bleed: 8 });
    const w = P.base(family, 'health', { paper: 'white', chart }, [14, 16, 12, 16]);
    const left = P.vstack(w, 2);
    left.size = new Size(116, 0);
    P.kicker(left, 'weight', rangeLabel);
    headline(left, now, 38);
    left.addSpacer(4);
    P.receiptRow(left, 'change', `${P.signed(change)} kg`, 116, C.ink, 10);
    if (goal > 0) {
      left.addSpacer(2);
      P.receiptRow(left, 'to goal', `${P.signed(now - goal)} kg`, 116, C.ink, 10);
    }
    w.addSpacer();
    return w;
  }

  // large: big number, the range chips, the chart filling the lower half to the edges
  Object.assign(chart, { x: 0, y: 150, w: S.width - 12, h: S.height - 160, bleed: 10, axis: true });
  const w = P.base(family, 'health', { paper: 'white', chart }, [16, 18, 14, 18]);
  P.kicker(w, 'weight', rangeLabel);
  w.addSpacer(2);
  headline(w, now, 54);
  w.addSpacer(4);
  const row = P.hstack(w, 14);
  [['change', `${P.signed(change)} kg`], ...(goal > 0 ? [['to goal', `${P.signed(now - goal)} kg`], ['goal', `${P.fmt(goal, 1)} kg`]] : [])].forEach(([k, v]) => {
    const s = P.vstack(row, 0);
    P.label(s, k, C.muted, 7);
    P.text(s, v, F.bold(12), C.ink);
  });
  row.addSpacer();
  w.addSpacer(8);
  const chips = P.hstack(w, 4);
  [['30', '30 days'], ['90', '90 days'], ['365', '1 year'], ['all', 'all']].forEach(([k, l]) => P.chip(chips, l, k === range, 7));
  w.addSpacer();
  return w;
}

await P.present(build(), family);
