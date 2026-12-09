import { TYPES } from './categories.js';
import { todayISO } from './dates.js';
import { monthLabel } from './format.js';

const round2 = (n) => Math.round(n * 100) / 100;
const pad = (n) => String(n).padStart(2, '0');
// Il giroconto non cambia il saldo complessivo, quindi vale 0
const signed = (t) => (t.type === TYPES.ENTRATA ? t.amount : t.type === TYPES.USCITA ? -t.amount : 0);

export const daysIn = (monthKey) => {
  const [y, m] = monthKey.split('-').map(Number);
  return new Date(y, m, 0).getDate();
};

/**
 * Saldo alla fine del giorno `asOf`.
 * `opening` è il saldo registrato all'inizio del giorno `balanceDate`.
 * Dopo balanceDate i movimenti cambiano il saldo; prima sono storico, quindi si risale all'indietro.
 */
export function balanceOn(transactions, opening, balanceDate, asOf) {
  let balance = opening;
  if (asOf >= balanceDate) {
    for (const t of transactions) {
      if (t.date >= balanceDate && t.date <= asOf) balance += signed(t);
    }
  } else {
    for (const t of transactions) {
      if (t.date > asOf && t.date < balanceDate) balance -= signed(t);
    }
  }
  return round2(balance);
}

// Il periodo precedente di `offset` passi: shiftKey('mese', '2026-01', 2) -> '2025-11'
export function shiftKey(mode, key, offset) {
  if (mode === 'anno') return String(Number(key) - offset);
  const [y, m] = key.split('-').map(Number);
  const d = new Date(y, m - 1 - offset, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

export const periodName = (mode, key) => (mode === 'mese' ? monthLabel(key) : key);

/**
 * Serie cumulativa per il periodo scelto.
 *  mode 'mese': key 'YYYY-MM', un punto per giorno
 *  mode 'anno': key 'YYYY',    un punto per mese
 * I punti futuri restano null, così la curva si ferma a oggi.
 * La liquidità è il saldo alla fine di ogni punto (vedi balanceOn).
 */
export function trendSeries(
  transactions,
  { mode, key, openingBalance = 0, balanceDate = '1900-01-01', today = todayISO() },
) {
  const length = mode === 'mese' ? daysIn(key) : 12;

  const buckets = Array.from({ length }, () => ({ income: 0, expenses: 0 }));
  for (const t of transactions) {
    const inside = mode === 'mese' ? t.date.slice(0, 7) === key : t.date.slice(0, 4) === key;
    if (!inside) continue;
    const i = mode === 'mese' ? Number(t.date.slice(8, 10)) - 1 : Number(t.date.slice(5, 7)) - 1;
    if (t.type === TYPES.ENTRATA) buckets[i].income += t.amount;
    else if (t.type === TYPES.USCITA) buckets[i].expenses += t.amount;
  }

  let income = 0;
  let expenses = 0;
  return buckets.map((b, i) => {
    income += b.income;
    expenses += b.expenses;
    const monthKey = mode === 'mese' ? key : `${key}-${pad(i + 1)}`;
    const startDate = mode === 'mese' ? `${key}-${pad(i + 1)}` : `${monthKey}-01`;
    const endDate = mode === 'mese' ? startDate : `${monthKey}-${pad(daysIn(monthKey))}`;
    const future = startDate > today;
    return {
      label: mode === 'mese' ? String(i + 1) : monthLabel(monthKey),
      income: future ? null : round2(income),
      expenses: future ? null : round2(expenses),
      liquidity: future ? null : balanceOn(transactions, openingBalance, balanceDate, endDate),
    };
  });
}
