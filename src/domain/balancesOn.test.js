import { describe, expect, it } from 'vitest';
import { balancesOn, defaultAccounts } from './accounts.js';
import { TYPES } from './categories.js';

const accounts = defaultAccounts().map((a) => (a.id === 'cash' ? { ...a, openingBalance: 100 } : a));
const transactions = [
  { id: '1', type: TYPES.ENTRATA, amount: 50, date: '2026-01-05', accountId: 'cash', toAccountId: null },
  { id: '2', type: TYPES.USCITA, amount: 30, date: '2026-02-10', accountId: 'cash', toAccountId: null },
  { id: '3', type: TYPES.GIROCONTO, amount: 20, date: '2026-03-01', accountId: 'cash', toAccountId: 'conto1' },
];
const byId = (list) => Object.fromEntries(list.map((b) => [b.id, b.cash]));

describe('balancesOn', () => {
  it('counts only movements up to the chosen date', () => {
    const jan = byId(balancesOn(transactions, accounts, '2026-01-01', '2026-01-31'));
    expect(jan).toEqual({ cash: 150, conto1: 0, conto2: 0 });
  });

  it('includes the day itself and the transfers made before it', () => {
    const mar = byId(balancesOn(transactions, accounts, '2026-01-01', '2026-03-01'));
    expect(mar).toEqual({ cash: 100, conto1: 20, conto2: 0 });
  });

  it('returns null for dates before the balance date', () => {
    expect(balancesOn(transactions, accounts, '2026-01-01', '2025-12-31')).toBeNull();
  });
});
