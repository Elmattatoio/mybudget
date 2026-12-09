import { describe, expect, it } from 'vitest';
import { categorySeries, compareCategories, monthsEndingAt, spendIn, topCategories } from './compare.js';

const spend = (category, amount, date) => ({ type: 'uscita', category, amount, date });

const sample = [
  spend('Groceries', 300, '2026-10-03'),
  spend('Groceries', 200, '2026-09-03'),
  spend('Groceries', 150, '2025-10-04'),
  spend('Dining out', 80, '2026-10-05'),
  spend('Dining out', 40, '2026-09-20'),
  { type: 'entrata', category: 'Salary', amount: 2000, date: '2026-10-01' },
];

describe('confronto per categorie', () => {
  it('elenca gli ultimi mesi in ordine, anche attraverso il cambio d\'anno', () => {
    expect(monthsEndingAt('2026-02', 3)).toEqual(['2025-12', '2026-01', '2026-02']);
  });

  it('somma solo le uscite della categoria nel mese', () => {
    expect(spendIn(sample, 'Groceries', '2026-10')).toBe(300);
    expect(spendIn(sample, 'Salary', '2026-10')).toBe(0);
  });

  it('la serie contiene solo le categorie scelte', () => {
    const rows = categorySeries(sample, ['Dining out'], ['2026-09', '2026-10']);
    expect(rows).toEqual([
      { month: '2026-09', 'Dining out': 40 },
      { month: '2026-10', 'Dining out': 80 },
    ]);
  });

  it('confronta con il mese precedente e con lo stesso mese dell\'anno scorso', () => {
    const [groceries] = compareCategories(sample, ['Groceries'], '2026-10');
    expect(groceries).toMatchObject({ thisMonth: 300, previousMonth: 200, lastYear: 150, change: 50 });
  });

  it('la variazione è vuota se il mese precedente non ha spesa', () => {
    // dicembre: il mese precedente (novembre) non ha spese
    const [dining] = compareCategories(sample, ['Dining out'], '2026-12');
    expect(dining.change).toBeNull();
  });

  it('le categorie più spese vengono prima', () => {
    const months = monthsEndingAt('2026-10', 2);
    expect(topCategories(sample, ['Dining out', 'Groceries', 'Svago'], months, 2)).toEqual(['Groceries', 'Dining out']);
  });
});
