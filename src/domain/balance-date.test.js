import { describe, expect, it } from 'vitest';
import { accountBalances } from './accounts.js';

const accounts = [{ id: 'cash', name: 'Cash', openingBalance: 500 }];

const expense = (date, amount) => ({ id: date + amount, type: 'uscita', category: 'Groceries', accountId: 'cash', amount, date, description: 'x' });

describe('data di riferimento del saldo', () => {
  it('una spesa vecchia inserita dopo non cambia il saldo attuale', () => {
    const t = [expense('2026-03-10', 80)];
    expect(accountBalances(t, accounts, '2026-10-19')[0].cash).toBe(500);
  });

  it('una spesa dalla data di riferimento in poi cambia il saldo', () => {
    const t = [expense('2026-10-19', 30)];
    expect(accountBalances(t, accounts, '2026-10-19')[0].cash).toBe(470);
  });

  it('senza data di riferimento (dati esistenti) tutti i movimenti contano', () => {
    const t = [expense('2026-03-10', 80)];
    expect(accountBalances(t, accounts)[0].cash).toBe(420);
  });
});
