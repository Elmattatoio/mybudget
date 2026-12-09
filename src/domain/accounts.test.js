import { describe, expect, it } from 'vitest';
import { accountBalances, totalCash, totalOpening } from './accounts.js';

const accounts = [
  { id: 'cash', name: 'Cash', openingBalance: 100 },
  { id: 'conto1', name: 'Conto 1', openingBalance: 1000 },
  { id: 'conto2', name: 'Conto 2', openingBalance: 0 },
];

const tx = (id, accountId, type, amount) => ({
  id,
  accountId,
  type,
  category: 'X',
  amount,
  date: '2026-10-01',
  description: id,
});

describe('accountBalances', () => {
  it('calcola il saldo di ogni conto separatamente', () => {
    const t = [tx(1, 'conto1', 'entrata', 500), tx(2, 'cash', 'uscita', 30), tx(3, 'conto1', 'uscita', 86.4)];
    const [cash, conto1, conto2] = accountBalances(t, accounts);
    expect(cash.cash).toBe(70);
    expect(conto1.cash).toBe(1413.6);
    expect(conto2.cash).toBe(0);
  });

  it('una spesa su un conto non tocca gli altri', () => {
    const before = accountBalances([], accounts);
    const after = accountBalances([tx(1, 'cash', 'uscita', 20)], accounts);
    expect(after[0].cash).toBe(before[0].cash - 20);
    expect(after[1].cash).toBe(before[1].cash);
  });

  it('il totale è la somma dei conti', () => {
    const t = [tx(1, 'conto1', 'uscita', 60)];
    expect(totalCash(accountBalances(t, accounts))).toBe(100 + 1000 - 60);
    expect(totalOpening(accounts)).toBe(1100);
  });

  it('un conto può andare sotto zero', () => {
    expect(accountBalances([tx(1, 'cash', 'uscita', 150)], accounts)[0].cash).toBe(-50);
  });
});
