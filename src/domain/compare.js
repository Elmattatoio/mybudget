import { TYPES } from './categories.js';
import { shiftKey } from './trend.js';

const round2 = (n) => Math.round(n * 100) / 100;

// Ultimi `count` mesi fino a `month` compreso, dal più vecchio al più recente
export function monthsEndingAt(month, count) {
  return Array.from({ length: count }, (_, i) => shiftKey('mese', month, count - 1 - i));
}

// Stesso mese dell'anno precedente: '2026-10' -> '2025-10'
const sameMonthLastYear = (month) => `${Number(month.slice(0, 4)) - 1}${month.slice(4)}`;

// Spesa totale di una categoria in un mese (ricorrenti incluse, perché sono spesa reale)
export function spendIn(transactions, category, month) {
  let total = 0;
  for (const t of transactions) {
    if (t.type === TYPES.USCITA && t.category === category && t.date.slice(0, 7) === month) total += t.amount;
  }
  return round2(total);
}

// Una riga per mese, con una colonna per ogni categoria scelta: solo quelle, le altre non compaiono
export function categorySeries(transactions, categories, months) {
  return months.map((m) => {
    const row = { month: m };
    for (const c of categories) row[c] = spendIn(transactions, c, m);
    return row;
  });
}

// Le `n` categorie che hanno speso di più nei mesi indicati
export function topCategories(transactions, categoryNames, months, n) {
  return categoryNames
    .map((c) => ({ name: c, total: months.reduce((sum, m) => sum + spendIn(transactions, c, m), 0) }))
    .filter((c) => c.total > 0)
    .sort((a, b) => b.total - a.total)
    .slice(0, n)
    .map((c) => c.name);
}

// Confronto del mese scelto con il mese precedente e con lo stesso mese dell'anno scorso
export function compareCategories(transactions, categories, month) {
  const previous = shiftKey('mese', month, 1);
  const lastYear = sameMonthLastYear(month);
  return categories.map((category) => {
    const thisMonth = spendIn(transactions, category, month);
    const previousMonth = spendIn(transactions, category, previous);
    return {
      category,
      thisMonth,
      previousMonth,
      lastYear: spendIn(transactions, category, lastYear),
      // Variazione in percentuale rispetto al mese precedente; null se non c'era spesa
      change: previousMonth > 0 ? round2(((thisMonth - previousMonth) / previousMonth) * 100) : null,
    };
  });
}
