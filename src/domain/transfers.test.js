import { describe, expect, it } from 'vitest';
import { accountBalances, totalCash } from './accounts.js';
import { totals, expenseByCategory, monthlySeries } from './stats.js';
import { trendSeries } from './trend.js';
import { validateTransaction } from './transactions.js';

const accounts = [
  { id: 'cash', name: 'Cash', openingBalance: 100 },
  { id: 'conto1', name: 'Conto 1', openingBalance: 1000 },
  { id: 'conto2', name: 'Conto 2', openingBalance: 0 },
];

const giroconto = { id: 'g1', type: 'giroconto', accountId: 'conto1', toAccountId: 'cash', amount: 200, date: '2026-10-02', description: 'Prelievo' };
const spesa = { id: 's1', type: 'uscita', category: 'Alimentari', accountId: 'cash', toAccountId: null, amount: 30, date: '2026-10-03', description: 'Spesa' };

describe('giroconto', () => {
  it('sposta il saldo dal conto di partenza a quello di arrivo', () => {
    const [cash, conto1] = accountBalances([giroconto], accounts);
    expect(cash.cash).toBe(300);
    expect(conto1.cash).toBe(800);
  });

  it('non cambia il totale della liquidità', () => {
    const before = totalCash(accountBalances([], accounts));
    const after = totalCash(accountBalances([giroconto], accounts));
    expect(after).toBe(before);
  });

  it('non entra in entrate, uscite, grafici o andamento', () => {
    expect(totals([giroconto])).toEqual({ income: 0, expenses: 0, net: 0 });
    expect(expenseByCategory([giroconto])).toEqual([]);
    expect(monthlySeries([giroconto])).toEqual([
      { month: '2026-10', label: expect.any(String), income: 0, expenses: 0, net: 0 },
    ]);
    const series = trendSeries([giroconto], { mode: 'mese', key: '2026-10', openingBalance: 0, today: '2026-10-31' });
    expect(series[1].income).toBe(0);
    expect(series[1].expenses).toBe(0);
  });

  it('una spesa resta una spesa accanto a un giroconto', () => {
    expect(totals([giroconto, spesa])).toEqual({ income: 0, expenses: 30, net: -30 });
  });

  it('valida conto di partenza e di arrivo diversi, senza categoria', () => {
    const base = { type: 'giroconto', accountId: 'cash', toAccountId: 'conto1', amount: '50', date: '2026-10-01', description: 'Prelievo' };
    const ok = validateTransaction(base, '2026-10-19');
    expect(ok.errors).toEqual({});
    expect(ok.data.category).toBeNull();
    expect(ok.data.toAccountId).toBe('conto1');

    const same = validateTransaction({ ...base, toAccountId: 'cash' }, '2026-10-19');
    expect(same.errors.toAccountId).toBeDefined();
  });
});
