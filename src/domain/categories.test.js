import { describe, expect, it } from 'vitest';
import { allCategories, categoryNameError, cleanCategoryName } from './categories.js';
import { validateTransaction } from './transactions.js';

const custom = { entrata: [], uscita: ['Animali'] };

describe('allCategories', () => {
  it('aggiunge le categorie personalizzate dopo le predefinite', () => {
    const list = allCategories('uscita', custom);
    expect(list).toContain('Groceries');
    expect(list.at(-1)).toBe('Animali');
  });
});

describe('categoryNameError', () => {
  const existing = ['Alimentari', 'Animali'];

  it('accetta un nome nuovo', () => {
    expect(categoryNameError('Palestra', existing)).toBeNull();
  });

  it('rifiuta duplicati, anche con maiuscole diverse', () => {
    expect(categoryNameError('alimentari', existing)).not.toBeNull();
    expect(categoryNameError('  ANIMALI ', existing)).not.toBeNull();
  });

  it('rifiuta nomi troppo corti o troppo lunghi', () => {
    expect(categoryNameError('a', existing)).not.toBeNull();
    expect(categoryNameError('x'.repeat(31), existing)).not.toBeNull();
  });

  it('pulisce spazi multipli', () => {
    expect(cleanCategoryName('  Piccoli   animali ')).toBe('Piccoli animali');
  });
});

describe('validazione con categorie personalizzate', () => {
  const input = { type: 'uscita', category: 'Animali', accountId: 'cash', amount: '20', date: '2026-10-01', description: 'Cibo gatto' };

  it('accetta una categoria personalizzata', () => {
    const categories = { entrata: allCategories('entrata', custom), uscita: allCategories('uscita', custom) };
    expect(validateTransaction(input, '2026-10-19', categories).errors).toEqual({});
  });

  it('rifiuta una categoria personalizzata non più esistente', () => {
    const categories = { entrata: allCategories('entrata', {}), uscita: allCategories('uscita', {}) };
    expect(validateTransaction(input, '2026-10-19', categories).errors.category).toBeDefined();
  });
});
