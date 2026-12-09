import { describe, expect, it } from 'vitest';
import { buildSavingsPlan, totalSafes } from './savingsPlan.js';

describe('casseforti: denaro che non si può spendere', () => {
  it('il denaro utilizzabile è il saldo meno le casseforti', () => {
    const plan = buildSavingsPlan({ balance: 1500, reserved: 500, fixedToCome: 0 });
    expect(plan).toMatchObject({ balance: 1500, reserved: 500, usable: 1000, budgetAmount: 1000, shortBy: 0 });
  });

  it('il budget sottrae anche le spese fisse ancora da pagare', () => {
    const plan = buildSavingsPlan({ balance: 1500, reserved: 500, fixedToCome: 800 });
    expect(plan).toMatchObject({ usable: 1000, budgetAmount: 200, shortBy: 0 });
  });

  it('senza casseforti il budget è il saldo meno le spese fisse', () => {
    expect(buildSavingsPlan({ balance: 800, reserved: 0, fixedToCome: 300 }).budgetAmount).toBe(500);
  });

  it('se casseforti e spese fisse superano il saldo il budget è zero e segnala quanto manca', () => {
    const plan = buildSavingsPlan({ balance: 300, reserved: 300, fixedToCome: 200 });
    expect(plan).toMatchObject({ budgetAmount: 0, shortBy: 200 });
  });

  it('il totale delle casseforti è la somma degli importi', () => {
    expect(totalSafes([{ amount: 300 }, { amount: 200.5 }])).toBe(500.5);
    expect(totalSafes([])).toBe(0);
  });
});
