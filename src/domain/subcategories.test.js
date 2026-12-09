import { describe, expect, it } from 'vitest';
import { validateTransaction } from './transactions.js';
import { subcategoryNameError } from './categories.js';
import { normalizeState } from '../storage.js';

const base = {
  type: 'uscita',
  category: 'Groceries',
  accountId: 'cash',
  amount: '10',
  date: '2026-12-01',
  description: 'Market',
};

describe('subcategories', () => {
  it('keeps the subcategory written on a movement', () => {
    const { data } = validateTransaction({ ...base, subcategory: '  Fruit  ' }, '2026-12-09');
    expect(data.subcategory).toBe('Fruit');
  });

  it('stores no subcategory when none is chosen, and never on transfers', () => {
    expect(validateTransaction({ ...base, subcategory: '' }, '2026-12-09').data.subcategory).toBeNull();
    const transfer = validateTransaction(
      { ...base, type: 'giroconto', category: '', toAccountId: 'conto1', subcategory: 'Fruit' },
      '2026-12-09',
    );
    expect(transfer.data.subcategory).toBeNull();
  });

  it('rejects empty and duplicate subcategory names', () => {
    expect(subcategoryNameError('a', [])).not.toBeNull();
    expect(subcategoryNameError('fruit', ['Fruit'])).not.toBeNull();
    expect(subcategoryNameError('Vegetables', ['Fruit'])).toBeNull();
  });

  it('loads saved subcategories and keeps older data without them', () => {
    const state = normalizeState({
      transactions: [{ id: '1', type: 'uscita', amount: 5, date: '2026-12-01', category: 'Groceries', description: 'x' }],
      subcategories: { Groceries: ['Fruit', 'Fruit', 3, ' '] },
    });
    expect(state.subcategories).toEqual({ Groceries: ['Fruit'] });
    expect(state.transactions[0].subcategory).toBeNull();
    expect(normalizeState({}).subcategories).toEqual({});
  });
});
