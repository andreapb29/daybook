// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: orange; icon-glyph: utensils;

// Planner Meals: today's meals as a little menu card, and the shopping list.
// Sizes: small, medium, large, and lock screen (rectangular, inline, circular).

const P = importModule('Planner Common');
const { C, F } = P;
const family = config.widgetFamily || 'medium';
const data = await P.loadData();

const mealName = (key) => (P.MEALS.find(([k]) => k === key) || [key, key])[1];

function menu(parent, d, width, size, title) {
  const m = data.meals[d] || {};
  P.centered(parent, title, F.ultra(size + 8), C.pink);
  parent.addSpacer(1);
  P.divider(parent, width);
  if (!P.MEALS.some(([k]) => m[k])) {
    parent.addSpacer();
    P.centered(parent, 'Nothing on the menu yet.', F.italic(size), C.soft, 2);
    parent.addSpacer(3);
    P.centered(parent, 'plan → meals', F.label(7), C.pink);
    parent.addSpacer();
    return null;
  }
  parent.addSpacer(3);
  const box = P.vstack(parent, size > 10 ? 6 : 4);
  P.MEALS.forEach(([k, l]) => {
    const s = P.vstack(box, 0);
    P.centered(s, l.toUpperCase(), F.label(6), C.muted);
    P.centered(s, m[k] || '—', F.body(size), m[k] ? C.ink : C.line);
  });
  return box;
}

function groceryRow(parent, g, size) {
  const r = P.hstack(parent, 6);
  r.centerAlignContent();
  P.checkbox(r, false, size - 1);
  P.text(r, g.text, F.body(size));
  r.addSpacer();
  if (g.qty) P.label(r, g.qty, C.muted, size - 3);
  P.hairline(parent);
}

function shopping(parent, max, size, columns = 1) {
  const toBuy = data.groceries.filter((g) => !g.done);
  P.kicker(parent, 'shopping list', `${toBuy.length} to buy`);
  parent.addSpacer(3);
  if (!toBuy.length) {
    parent.addSpacer();
    P.emptyNote(parent, 'all stocked', 'Nothing on the shopping list.', 'plan → meals', 20);
    return null;
  }
  const row = P.hstack(parent, 14);
  const per = Math.ceil(Math.min(max, toBuy.length) / columns);
  for (let c = 0; c < columns; c += 1) {
    const col = P.vstack(row, 3);
    toBuy.slice(c * per, Math.min(max, (c + 1) * per)).forEach((g) => groceryRow(col, g, size));
    col.addSpacer();
  }
  if (toBuy.length > max) P.label(parent, `+ ${toBuy.length - max} more`, C.muted, 7);
  return row;
}

function build() {
  if (!data) return P.noData(family);
  const t = P.today();
  const S = P.sizeOf(family);
  const slot = P.mealSlotNow();
  const nextMeal = (data.meals[slot.day] || {})[slot.key] || '';
  const when = slot.day === t ? mealName(slot.key) : `tomorrow ${mealName(slot.key)}`;
  const toBuy = data.groceries.filter((g) => !g.done).length;

  if (P.isAccessory(family)) {
    const w = P.base(family, 'meals');
    if (family === 'accessoryRectangular') {
      P.lockRect(w, '◡', [[when, 'title'], [nextMeal || 'nothing planned', 'body'], [`${toBuy} ${toBuy === 1 ? 'grocery' : 'groceries'} to buy`, 'body']]);
    } else {
      P.lockInline(w, '◡', nextMeal ? `${when}: ${nextMeal}` : `${toBuy} to buy`);
    }
    return w;
  }

  if (family === 'small') {
    const w = P.base(family, 'meals', { paper: 'cream' }, [10, 12, 10, 12]);
    const box = P.vstack(w, 0);
    box.size = new Size(146, 150);
    menu(box, t, 120, 10, 'today');
    box.addSpacer();
    return w;
  }

  if (family === 'medium') {
    const w = P.base(family, 'meals', { paper: 'cream' }, [12, 14, 12, 16]);
    const row = P.hstack(w, 18);
    const left = P.vstack(row, 0);
    left.size = new Size(130, 146);
    menu(left, t, 110, 10, 'today');
    left.addSpacer();
    P.vline(row, 140, C.line);
    const right = P.vstack(row, 0);
    right.size = new Size(168, 146);
    shopping(right, 5, 10);
    right.addSpacer();
    return w;
  }

  // large: today's menu, a line for tomorrow, the shopping list in two columns
  const w = P.base(family, 'meals', { paper: 'cream', flowers: [[-10, S.height + 10, 130, 0.45]] }, [14, 18, 14, 18]);
  const top = P.vstack(w, 0);
  top.size = new Size(328, 170);
  menu(top, t, 160, 12, "today's menu");
  top.addSpacer();
  w.addSpacer();
  const tm = data.meals[P.addDays(t, 1)] || {};
  const tl = P.MEALS.filter(([k]) => tm[k]).map(([k, l]) => `${l} ${tm[k]}`);
  const tr = P.hstack(w, 6);
  P.label(tr, 'tomorrow', C.pink, 7);
  P.text(tr, tl.length ? tl.join(' · ') : 'nothing planned yet', F.italic(9), tl.length ? C.soft : C.muted, 2);
  tr.addSpacer();
  w.addSpacer();
  const list = P.vstack(w, 0);
  list.size = new Size(328, 120);
  shopping(list, 8, 10, 2);
  list.addSpacer();
  P.footer(w, data);
  return w;
}

await P.present(build(), family);
