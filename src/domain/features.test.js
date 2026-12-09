import { describe, expect, it } from 'vitest';
import { applyRecurring, monthsUpTo, occurrenceDate, plannedThisMonth, validateRecurring } from './recurring.js';
import {
  budgetAlerts,
  goalProgress,
  reconcileTransaction,
  validateGoal,
} from './planning.js';
import { mapCsv, parseCsv, parseCsvAmount, parseCsvDate } from './csv.js';
import { EMPTY_FILTERS, filterTransactions } from './filters.js';
import { CATEGORIES } from './categories.js';

const rent = { id: 'r1', type: 'uscita', category: 'Home', accountId: 'cash', toAccountId: null, amount: 800, description: 'Rent', dayOfMonth: 5, startMonth: '2026-01' };
const salary = { id: 's1', type: 'entrata', category: 'Salary', accountId: 'conto1', toAccountId: null, amount: 2000, description: 'Salary', dayOfMonth: 27, startMonth: '2026-01' };
const stateWith = (recurring, extra = {}) => ({ transactions: [], recurring, recurringDone: [], ...extra });

describe('ricorrenti', () => {
  it('giorno 31 in febbraio diventa l\'ultimo giorno del mese', () => {
    expect(occurrenceDate(31, '2026-02')).toBe('2026-02-28');
    expect(occurrenceDate(5, '2026-10')).toBe('2026-10-05');
  });

  it('monthsUpTo attraversa il cambio d\'anno', () => {
    expect(monthsUpTo('2025-11', '2026-02')).toEqual(['2025-11', '2025-12', '2026-01', '2026-02']);
    expect(monthsUpTo('2026-05', '2026-02')).toEqual([]);
  });

  it('crea le occorrenze scadute una sola volta', () => {
    const once = applyRecurring(stateWith([rent]), '2026-03-10');
    expect(once.transactions.map((t) => t.date)).toEqual(['2026-01-05', '2026-02-05', '2026-03-05']);
    const twice = applyRecurring(once, '2026-03-10');
    expect(twice).toBe(once);
  });

  it('non crea le occorrenze future del mese corrente', () => {
    const s = applyRecurring(stateWith([salary]), '2026-03-10');
    expect(s.transactions.map((t) => t.date)).toEqual(['2026-01-27', '2026-02-27']);
  });

  it('una occorrenza cancellata non ricompare', () => {
    const s = applyRecurring(stateWith([rent]), '2026-02-10');
    const withoutFeb = { ...s, transactions: s.transactions.filter((t) => t.date !== '2026-02-05') };
    expect(applyRecurring(withoutFeb, '2026-02-10')).toBe(withoutFeb);
  });

  it('calcola le ricorrenti ancora da pagare nel mese', () => {
    // l'affitto del 5 è già passato, lo stipendio del 27 no
    expect(plannedThisMonth([rent, salary], '2026-03-10')).toEqual({ income: 2000, expenses: 0 });
    expect(plannedThisMonth([rent], '2026-03-01')).toEqual({ income: 0, expenses: 800 });
  });

  it('valida una regola ricorrente', () => {
    const ok = validateRecurring({ type: 'uscita', category: 'Home', accountId: 'cash', amount: '800', description: 'Rent', dayOfMonth: '5', startMonth: '2026-01' }, CATEGORIES, '2026-03-10');
    expect(ok.errors).toEqual({});
    const bad = validateRecurring({ type: 'uscita', category: 'Home', accountId: 'cash', amount: '800', description: 'Rent', dayOfMonth: '30', startMonth: '2027-01' }, CATEGORIES, '2026-03-10');
    expect(bad.errors.dayOfMonth).toBeDefined();
    expect(bad.errors.startMonth).toBeDefined();
  });
});

describe('pianificazione', () => {

  it('avvisi budget sopra l\'80% e sforati', () => {
    const t = [{ type: 'uscita', category: 'Groceries', amount: 90, date: '2026-03-02' }];
    const alerts = budgetAlerts(t, { Groceries: 100 }, '2026-03');
    expect(alerts[0].level).toBe('warn');
    const over = budgetAlerts([{ ...t[0], amount: 120 }], { Groceries: 100 }, '2026-03');
    expect(over[0].level).toBe('danger');
  });

  it('obiettivo: avanzamento e risparmio mensile', () => {
    const v = validateGoal({ name: 'Holiday', target: '3000', targetDate: '2026-06-01' }, '2026-03-10');
    expect(v.errors).toEqual({});
    // da marzo a giugno: 3 mesi
    expect(goalProgress({ ...v.data, saved: 1500 }, '2026-03-10')).toMatchObject({ percent: 50, remaining: 1500, monthly: 500 });
    expect(validateGoal({ name: 'X', target: '0', targetDate: '2026-01-01' }, '2026-03-10').errors).toHaveProperty('target');
  });

  it('riconciliazione crea una rettifica solo se c\'è differenza', () => {
    expect(reconcileTransaction({ accountId: 'cash', currentBalance: 100, realBalance: 100, today: '2026-03-10' })).toBeNull();
    const down = reconcileTransaction({ accountId: 'cash', currentBalance: 100, realBalance: 80, today: '2026-03-10' });
    expect(down).toMatchObject({ type: 'uscita', amount: 20, category: 'Other expenses' });
    const up = reconcileTransaction({ accountId: 'cash', currentBalance: 100, realBalance: 130.5, today: '2026-03-10' });
    expect(up).toMatchObject({ type: 'entrata', amount: 30.5, category: 'Other income' });
  });
});

describe('CSV', () => {
  it('legge campi tra virgolette e separatore punto e virgola', () => {
    const rows = parseCsv('Data;Descrizione;Importo\r\n2026-03-02;"Pizza; birra";-12,50\r\n');
    expect(rows).toEqual([['Data', 'Descrizione', 'Importo'], ['2026-03-02', 'Pizza; birra', '-12,50']]);
  });

  it('riconosce date e importi in formato italiano', () => {
    expect(parseCsvDate('02/03/2026')).toBe('2026-03-02');
    expect(parseCsvDate('31/02/2026')).toBeNull();
    expect(parseCsvAmount('1.234,50')).toBe(1234.5);
    expect(parseCsvAmount('-12.50')).toBe(-12.5);
    expect(parseCsvAmount('abc')).toBeNaN();
  });

  it('importa movimenti, salta i duplicati e segnala gli errori', () => {
    const csv = 'Date,Description,Amount,Category\n2026-03-02,Coffee,-2.50,Dining out\n2026-03-03,Pay,1000,Salary\n2026-03-02,Coffee,-2.50,\n2026-13-01,Bad,-1,\n';
    const result = mapCsv(parseCsv(csv), {
      accountId: 'cash',
      categories: { entrata: CATEGORIES.entrata, uscita: CATEGORIES.uscita },
      existing: [],
      today: '2026-03-10',
    });
    expect(result.items).toHaveLength(2);
    expect(result.items[0]).toMatchObject({ type: 'uscita', amount: 2.5, category: 'Dining out', accountId: 'cash' });
    expect(result.items[1]).toMatchObject({ type: 'entrata', category: 'Salary' });
    expect(result.skipped).toBe(1);
    expect(result.errors).toHaveLength(1);
  });

  it('non salva come duplicati i movimenti già presenti', () => {
    const existing = [{ date: '2026-03-02', amount: 2.5, description: 'coffee' }];
    const result = mapCsv(parseCsv('Date,Description,Amount\n2026-03-02,Coffee,-2.50\n'), {
      accountId: 'cash',
      categories: { entrata: CATEGORIES.entrata, uscita: CATEGORIES.uscita },
      existing,
      today: '2026-03-10',
    });
    expect(result.items).toHaveLength(0);
    expect(result.skipped).toBe(1);
  });

  it('richiede le colonne necessarie', () => {
    const result = mapCsv(parseCsv('a,b\n1,2\n'), { accountId: 'cash', categories: CATEGORIES, existing: [], today: '2026-03-10' });
    expect(result.error).toBeDefined();
  });
});

describe('filtri', () => {
  const list = [
    { description: 'Supermarket', category: 'Groceries', type: 'uscita', accountId: 'cash', toAccountId: null, date: '2026-03-02' },
    { description: 'Salary', category: 'Salary', type: 'entrata', accountId: 'conto1', toAccountId: null, date: '2026-03-27' },
    { description: 'ATM', category: null, type: 'giroconto', accountId: 'conto1', toAccountId: 'cash', date: '2026-03-05' },
  ];

  it('filtra per testo, tipo, conto e date', () => {
    expect(filterTransactions(list, { ...EMPTY_FILTERS, text: 'super' })).toHaveLength(1);
    expect(filterTransactions(list, { ...EMPTY_FILTERS, type: 'entrata' })).toHaveLength(1);
    expect(filterTransactions(list, { ...EMPTY_FILTERS, accountId: 'cash' })).toHaveLength(2);
    expect(filterTransactions(list, { ...EMPTY_FILTERS, from: '2026-03-04', to: '2026-03-10' })).toHaveLength(1);
    expect(filterTransactions(list, EMPTY_FILTERS)).toHaveLength(3);
  });
});
