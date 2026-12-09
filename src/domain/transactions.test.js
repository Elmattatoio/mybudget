import { describe, expect, it } from 'vitest';
import { parseAmount, validateTransaction } from './transactions.js';
import { isValidISODate } from './dates.js';

const TODAY = '2026-10-19';

const valid = {
  type: 'uscita',
  category: 'Groceries',
  accountId: 'conto1',
  amount: '12,5',
  date: '2026-10-10',
  description: '  Spesa   settimanale ',
};

describe('parseAmount', () => {
  it('accetta virgola e punto come separatore decimale', () => {
    expect(parseAmount('12,5')).toBe(12.5);
    expect(parseAmount('12.50')).toBe(12.5);
    expect(parseAmount('7')).toBe(7);
  });

  it('rifiuta valori non validi', () => {
    expect(parseAmount('')).toBeNaN();
    expect(parseAmount('-3')).toBeNaN();
    expect(parseAmount('12,345')).toBeNaN();
    expect(parseAmount('1.234,50')).toBeNaN();
    expect(parseAmount('abc')).toBeNaN();
  });
});

describe('isValidISODate', () => {
  it('controlla che la data esista davvero', () => {
    expect(isValidISODate('2026-02-28')).toBe(true);
    expect(isValidISODate('2026-02-30')).toBe(false);
    expect(isValidISODate('19/10/2026')).toBe(false);
  });
});

describe('validateTransaction', () => {
  it('accetta un movimento corretto e normalizza i campi', () => {
    const { errors, data } = validateTransaction(valid, TODAY);
    expect(errors).toEqual({});
    expect(data).toEqual({
      type: 'uscita',
      category: 'Groceries',
      subcategory: null,
      accountId: 'conto1',
      toAccountId: null,
      amount: 12.5,
      date: '2026-10-10',
      description: 'Spesa settimanale',
    });
  });

  it('rifiuta una categoria che non appartiene al tipo', () => {
    const { errors, data } = validateTransaction({ ...valid, category: 'Salary' }, TODAY);
    expect(errors.category).toBeDefined();
    expect(data).toBeNull();
  });

  it('rifiuta un conto sconosciuto', () => {
    const { errors } = validateTransaction({ ...valid, accountId: 'banca-x' }, TODAY);
    expect(errors.accountId).toBeDefined();
  });

  it('rifiuta date future', () => {
    const { errors } = validateTransaction({ ...valid, date: '2026-10-20' }, TODAY);
    expect(errors.date).toBeDefined();
  });

  it('rifiuta importi zero o negativi', () => {
    expect(validateTransaction({ ...valid, amount: '0' }, TODAY).errors.amount).toBeDefined();
    expect(validateTransaction({ ...valid, amount: '-5' }, TODAY).errors.amount).toBeDefined();
  });
});
