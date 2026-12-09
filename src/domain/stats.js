import { TYPES } from './categories.js';
import { monthLabel } from './format.js';

const round2 = (n) => Math.round(n * 100) / 100;

export const monthOf = (t) => t.date.slice(0, 7);

export const inMonth = (transactions, month) => transactions.filter((t) => monthOf(t) === month);

// Entrate, uscite e differenza (entrate - uscite)
export function totals(transactions) {
  let income = 0;
  let expenses = 0;
  for (const t of transactions) {
    if (t.type === TYPES.ENTRATA) income += t.amount;
    else if (t.type === TYPES.USCITA) expenses += t.amount;
  }
  const inc = round2(income);
  const exp = round2(expenses);
  return { income: inc, expenses: exp, net: round2(inc - exp) };
}

// Uscite raggruppate per categoria, dalla più alta alla più bassa (per il grafico a torta)
export function expenseByCategory(transactions) {
  const map = new Map();
  for (const t of transactions) {
    if (t.type !== TYPES.USCITA) continue;
    map.set(t.category, (map.get(t.category) ?? 0) + t.amount);
  }
  return [...map]
    .map(([name, value]) => ({ name, value: round2(value) }))
    .sort((a, b) => b.value - a.value);
}

// Andamento mese per mese dal primo all'ultimo movimento, mesi vuoti compresi
// (così il grafico non "salta" i mesi senza movimenti)
export function monthlySeries(transactions) {
  if (transactions.length === 0) return [];

  const byMonth = new Map();
  for (const t of transactions) {
    const key = monthOf(t);
    const cur = byMonth.get(key) ?? { income: 0, expenses: 0 };
    if (t.type === TYPES.ENTRATA) cur.income += t.amount;
    else if (t.type === TYPES.USCITA) cur.expenses += t.amount;
    byMonth.set(key, cur);
  }

  const keys = [...byMonth.keys()].sort();
  const [startY, startM] = keys[0].split('-').map(Number);
  const [endY, endM] = keys[keys.length - 1].split('-').map(Number);

  const series = [];
  let y = startY;
  let m = startM;
  while (y < endY || (y === endY && m <= endM)) {
    const key = `${y}-${String(m).padStart(2, '0')}`;
    const cur = byMonth.get(key) ?? { income: 0, expenses: 0 };
    const income = round2(cur.income);
    const expenses = round2(cur.expenses);
    series.push({ month: key, label: monthLabel(key), income, expenses, net: round2(income - expenses) });
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
  }
  return series;
}

// Stato del budget per le categorie con un limite impostato, nel mese scelto
export function budgetStatus(transactions, budgets, month) {
  const spent = new Map();
  for (const t of inMonth(transactions, month)) {
    if (t.type !== TYPES.USCITA) continue;
    spent.set(t.category, (spent.get(t.category) ?? 0) + t.amount);
  }

  return Object.entries(budgets)
    .filter(([, limit]) => limit > 0)
    .map(([category, limit]) => {
      const used = round2(spent.get(category) ?? 0);
      return {
        category,
        limit,
        spent: used,
        remaining: round2(limit - used),
        percent: Math.round((used / limit) * 100),
        over: used > limit,
      };
    });
}
