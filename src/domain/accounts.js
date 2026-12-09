import { TYPES } from './categories.js';

const round2 = (n) => Math.round(n * 100) / 100;

export const DEFAULT_ACCOUNT_ID = 'cash';

export const MAX_ACCOUNT_NAME = 20;

// Data di riferimento per i saldi: prima di questa data i movimenti sono storico
export const LEGACY_BALANCE_DATE = '1900-01-01';

export const defaultAccounts = () => [
  { id: 'cash', name: 'Cash', openingBalance: 0 },
  { id: 'conto1', name: 'Account 1', openingBalance: 0 },
  { id: 'conto2', name: 'Account 2', openingBalance: 0 },
];

export const ACCOUNT_IDS = defaultAccounts().map((a) => a.id);

/**
 * Saldo di ogni conto alla data di riferimento `balanceDate` e movimenti successivi:
 * saldo iniziale + entrate - uscite + giroconti in arrivo - giroconti in partenza.
 * I movimenti precedenti a balanceDate sono storico e non cambiano il saldo attuale.
 * I giroconti spostano denaro tra conti: il totale non cambia e non sono né entrate né uscite.
 */
export function accountBalances(transactions, accounts, balanceDate = LEGACY_BALANCE_DATE) {
  return accounts.map((a) => {
    let income = 0;
    let expenses = 0;
    let transfersIn = 0;
    let transfersOut = 0;
    for (const t of transactions) {
      if (t.date < balanceDate) continue;
      if (t.type === TYPES.GIROCONTO) {
        if (t.accountId === a.id) transfersOut += t.amount;
        if (t.toAccountId === a.id) transfersIn += t.amount;
        continue;
      }
      if (t.accountId !== a.id) continue;
      if (t.type === TYPES.ENTRATA) income += t.amount;
      else if (t.type === TYPES.USCITA) expenses += t.amount;
    }
    const inc = round2(income);
    const exp = round2(expenses);
    return {
      id: a.id,
      name: a.name,
      opening: a.openingBalance,
      income: inc,
      expenses: exp,
      cash: round2(a.openingBalance + inc - exp + round2(transfersIn) - round2(transfersOut)),
    };
  });
}

// Saldi alla fine di una data passata: contano solo i movimenti fino a quella data.
// Restituisce null se la data è precedente a balanceDate (il saldo iniziale vale da lì in poi).
export function balancesOn(transactions, accounts, balanceDate, date) {
  if (date < balanceDate) return null;
  return accountBalances(
    transactions.filter((t) => t.date <= date),
    accounts,
    balanceDate,
  );
}

export const totalCash = (balances) => round2(balances.reduce((sum, b) => sum + b.cash, 0));

export const totalOpening = (accounts) => round2(accounts.reduce((sum, a) => sum + a.openingBalance, 0));
