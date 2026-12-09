import { describe, expect, it } from 'vitest';
import { normalizeState, serializeBackup } from './storage.js';

describe('normalizeState', () => {
  it('converte le categorie e i conti salvati in italiano', () => {
    const old = {
      transactions: [{ id: 'a', type: 'uscita', category: 'Alimentari', amount: 10, date: '2026-10-01', description: 'x' }],
      budgets: { Alimentari: 300, Svago: 0 },
      accounts: [{ id: 'conto1', name: 'Conto 1', openingBalance: 500 }],
    };
    const state = normalizeState(old);
    expect(state.transactions[0].category).toBe('Groceries');
    expect(state.transactions[0].accountId).toBe('cash');
    expect(state.budgets).toEqual({ Groceries: 300 });
    expect(state.accounts.find((a) => a.id === 'conto1')).toMatchObject({ name: 'Account 1', openingBalance: 500 });
  });

  it('scarta i movimenti non validi invece di rompere l\'app', () => {
    const state = normalizeState({
      transactions: [{ id: 'a', type: 'boh', amount: 10, date: '2026-10-01' }, null, { id: 'b', type: 'entrata', amount: 5, date: '2026-10-01' }],
    });
    expect(state.transactions.map((t) => t.id)).toEqual(['b']);
  });

  it('un backup esportato si reimporta uguale', () => {
    const state = normalizeState({
      transactions: [{ id: 'a', type: 'entrata', category: 'Salary', amount: 1000, date: '2026-10-01', description: 'Pay' }],
      budgets: { Groceries: 250 },
    });
    const restored = normalizeState(JSON.parse(serializeBackup(state)));
    expect(restored.transactions).toEqual(state.transactions);
    expect(restored.budgets).toEqual(state.budgets);
  });
});
