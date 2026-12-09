// Stile delle categorie di spesa. Le tinte vengono dalla tavolozza validata (dataviz, palette.md) e non cambiano mai.
// Le prime 8 categorie (in ordine di elenco: predefinite, poi personali) hanno il colore pieno.
// Dalla nona alla sedicesima hanno lo stesso colore a righe: texture + colore, senza tinte inventate.
// Oltre la sedicesima si raggruppano in "Other categories" (righe nere).
export const CATEGORY_HUES = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'];
export const MAX_CATEGORY_SLOTS = CATEGORY_HUES.length * 2;

export const OTHER_LABEL = 'Other categories';
const INK = '#191919';
const OTHER_STYLE = {
  fill: 'url(#mybudget-hatch-other)',
  swatch: `repeating-linear-gradient(45deg, ${INK} 0 3px, #ffffff 3px 6px)`,
  stroke: INK,
  dash: '2 3',
};

const round2 = (n) => Math.round(n * 100) / 100;

// Posizione di una categoria nell'elenco completo, oppure -1 se è oltre il massimo
export function slotOf(name, orderedNames) {
  const i = orderedNames.indexOf(name);
  return i >= 0 && i < MAX_CATEGORY_SLOTS ? i : -1;
}

// Stile di una categoria dalla sua posizione (-1 = Other categories)
export function categoryStyle(slot) {
  if (slot < 0) return OTHER_STYLE;
  const k = slot % CATEGORY_HUES.length;
  const hue = CATEGORY_HUES[k];
  if (slot < CATEGORY_HUES.length) return { fill: hue, swatch: hue, stroke: hue, dash: undefined };
  return {
    fill: `url(#mybudget-hatch-${k})`,
    swatch: `repeating-linear-gradient(45deg, ${hue} 0 3px, #ffffff 3px 6px)`,
    stroke: hue,
    dash: '6 4',
  };
}

// Righe { name, value } (già ordinate) con lo stile fisso di ogni categoria.
// Solo le categorie oltre la sedicesima si sommano in "Other categories", con le sue parti per la legenda.
export function styleSlices(rows, orderedNames, colors = {}) {
  const out = [];
  const rest = [];
  for (const row of rows) {
    const custom = isHex(colors[row.name]);
    const slot = slotOf(row.name, orderedNames);
    if (custom) out.push({ ...row, ...solid(colors[row.name]), parts: [{ name: row.name, value: row.value }] });
    else if (slot >= 0) out.push({ ...row, ...categoryStyle(slot), parts: [{ name: row.name, value: row.value }] });
    else rest.push(row);
  }
  if (rest.length > 0) {
    out.push({
      name: OTHER_LABEL,
      value: round2(rest.reduce((sum, r) => sum + r.value, 0)),
      ...OTHER_STYLE,
      parts: rest.map((r) => ({ name: r.name, value: r.value })).sort((a, b) => b.value - a.value),
    });
  }
  return out;
}

export const isHex = (value) => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);

const solid = (color) => ({ fill: color, swatch: color, stroke: color, dash: undefined });

// Stile di una categoria: il colore scelto dall'utente se c'è, altrimenti quello automatico
export function styleOf(name, orderedNames, colors = {}) {
  if (isHex(colors[name])) return solid(colors[name]);
  return categoryStyle(slotOf(name, orderedNames));
}

// Colore esadecimale che la categoria ha di default (da mostrare nel selettore)
export function defaultColorOf(name, orderedNames) {
  const slot = slotOf(name, orderedNames);
  return slot < 0 ? INK : CATEGORY_HUES[slot % CATEGORY_HUES.length];
}

// Definizioni delle texture a righe, una per tinta più una per "Other categories" (da inserire una volta nella pagina)
export const HATCH_IDS = [...CATEGORY_HUES.map((_, k) => ({ id: `mybudget-hatch-${k}`, color: CATEGORY_HUES[k] })), { id: 'mybudget-hatch-other', color: INK }];
