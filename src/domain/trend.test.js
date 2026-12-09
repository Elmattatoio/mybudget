import { describe, expect, it } from 'vitest';
import { balanceOn, shiftKey, trendSeries } from './trend.js';

const tx = (id, type, amount, date) => ({ id, type, category: 'X', amount, date, description: id });

describe('shiftKey', () => {
  it('torna indietro di mesi con cambio d\'anno', () => {
    expect(shiftKey('mese', '2026-01', 2)).toBe('2025-11');
    expect(shiftKey('mese', '2026-03', 1)).toBe('2026-02');
  });

  it('torna indietro di anni', () => {
    expect(shiftKey('anno', '2026', 1)).toBe('2025');
  });
});

describe('balanceOn', () => {
  // saldo registrato il 2026-10-19
  it('dopo la data di riferimento i movimenti cambiano il saldo', () => {
    const t = [tx(1, 'uscita', 30, '2026-10-20')];
    expect(balanceOn(t, 500, '2026-10-19', '2026-10-20')).toBe(470);
    expect(balanceOn(t, 500, '2026-10-19', '2026-10-19')).toBe(500);
  });

  it('prima della data di riferimento risale all\'indietro', () => {
    // spesa del 10 ottobre: il 9 ottobre avevo 100 € in più
    const t = [tx(1, 'uscita', 100, '2026-10-10')];
    expect(balanceOn(t, 500, '2026-10-19', '2026-10-09')).toBe(600);
    expect(balanceOn(t, 500, '2026-10-19', '2026-10-10')).toBe(500);
  });
});

describe('trendSeries', () => {
  const transactions = [
    tx(1, 'entrata', 50, '2026-03-04'),
    tx(2, 'uscita', 20, '2026-05-02'),
  ];

  it('mese ha tanti punti quanti giorni, e il futuro è null', () => {
    const series = trendSeries(transactions, { mode: 'mese', key: '2026-02', today: '2026-12-31' });
    expect(series).toHaveLength(28);

    const partial = trendSeries([], { mode: 'mese', key: '2026-10', today: '2026-10-10' });
    expect(partial[9].income).toBe(0);
    expect(partial[10].income).toBeNull();
  });

  it('anno è cumulativo per mese e calcola la liquidità', () => {
    const series = trendSeries(transactions, { mode: 'anno', key: '2026', openingBalance: 100, today: '2026-12-31' });
    expect(series).toHaveLength(12);
    expect(series[1]).toMatchObject({ income: 0, expenses: 0, liquidity: 100 });
    expect(series[2]).toMatchObject({ income: 50, expenses: 0, liquidity: 150 });
    expect(series[4]).toMatchObject({ income: 50, expenses: 20, liquidity: 130 });
  });

  it('considera i movimenti dell\'anno precedente nel saldo di partenza', () => {
    const t = [tx(1, 'entrata', 100, '2025-12-20')];
    const series = trendSeries(t, { mode: 'anno', key: '2026', openingBalance: 0, today: '2026-12-31' });
    expect(series[0].liquidity).toBe(100);
  });
});
