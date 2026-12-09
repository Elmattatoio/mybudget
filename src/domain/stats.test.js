import { describe, expect, it } from 'vitest';
import { budgetStatus, expenseByCategory, monthlySeries, totals } from './stats.js';

const tx = (id, type, category, amount, date) => ({ id, type, category, amount, date, description: id });

const sample = [
  tx(1, 'entrata', 'Stipendio', 1000, '2026-08-01'),
  tx(2, 'uscita', 'Casa', 400, '2026-08-02'),
  tx(3, 'uscita', 'Alimentari', 150.1, '2026-08-05'),
  tx(4, 'uscita', 'Alimentari', 0.2, '2026-08-06'),
  tx(5, 'entrata', 'Stipendio', 1000, '2026-10-01'),
  tx(6, 'uscita', 'Svago', 50, '2026-10-03'),
];

describe('totals', () => {
  it('calcola entrate, uscite e differenza', () => {
    expect(totals(sample.slice(0, 4))).toEqual({ income: 1000, expenses: 550.3, net: 449.7 });
  });

  it('evita errori di virgola mobile', () => {
    const t = totals([tx(1, 'uscita', 'Casa', 0.1, '2026-01-01'), tx(2, 'uscita', 'Casa', 0.2, '2026-01-01')]);
    expect(t.expenses).toBe(0.3);
  });
});

describe('expenseByCategory', () => {
  it('raggruppa le uscite per categoria, dalla più alta', () => {
    expect(expenseByCategory(sample)).toEqual([
      { name: 'Casa', value: 400 },
      { name: 'Svago', value: 50 },
      { name: 'Alimentari', value: 150.3 },
    ].sort((a, b) => b.value - a.value));
  });
});

describe('monthlySeries', () => {
  it('include i mesi vuoti tra il primo e l\'ultimo movimento', () => {
    const series = monthlySeries(sample);
    expect(series.map((s) => s.month)).toEqual(['2026-08', '2026-09', '2026-10']);
    expect(series[1]).toMatchObject({ income: 0, expenses: 0, net: 0 });
    expect(series[2]).toMatchObject({ income: 1000, expenses: 50, net: 950 });
  });

  it('attraversa il cambio d\'anno', () => {
    const series = monthlySeries([tx(1, 'entrata', 'Stipendio', 1, '2025-11-01'), tx(2, 'entrata', 'Stipendio', 1, '2026-01-01')]);
    expect(series.map((s) => s.month)).toEqual(['2025-11', '2025-12', '2026-01']);
  });

  it('restituisce array vuoto senza movimenti', () => {
    expect(monthlySeries([])).toEqual([]);
  });
});

describe('budgetStatus', () => {
  it('segnala le categorie sforate nel mese scelto', () => {
    const status = budgetStatus(sample, { Casa: 300, Alimentari: 200, Svago: 0 }, '2026-08');
    const casa = status.find((s) => s.category === 'Casa');
    const alimentari = status.find((s) => s.category === 'Alimentari');
    expect(casa).toMatchObject({ spent: 400, remaining: -100, over: true, percent: 133 });
    expect(alimentari).toMatchObject({ spent: 150.3, over: false });
    expect(status.find((s) => s.category === 'Svago')).toBeUndefined();
  });
});
