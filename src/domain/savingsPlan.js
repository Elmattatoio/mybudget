const round2 = (n) => Math.round(n * 100) / 100;

// Totale del denaro messo nelle casseforti (safe)
export const totalSafes = (safes) => round2(safes.reduce((sum, s) => sum + s.amount, 0));

/**
 * Denaro utilizzabile = saldo − casseforti.
 * Budget = denaro utilizzabile − spese fisse ancora da pagare questo mese.
 * fixedToCome: ricorrenti di spesa con data successiva a oggi (quelle già pagate sono già nel saldo).
 */
export function buildSavingsPlan({ balance, reserved, fixedToCome }) {
  const usable = round2(balance - reserved);
  const budgetAmount = round2(Math.max(0, usable - fixedToCome));
  return {
    balance: round2(balance),
    reserved: round2(reserved),
    usable,
    fixedToCome: round2(fixedToCome),
    budgetAmount,
    shortBy: round2(Math.max(0, reserved + fixedToCome - balance)),
  };
}
