import { TYPES } from './categories.js';
import { formatEuro } from './format.js';
import { budgetStatus } from './stats.js';
import { daysIn } from './trend.js';
import { MAX_AMOUNT, parseAmount } from './transactions.js';

const round2 = (n) => Math.round(n * 100) / 100;

// Avvisi sui budget del mese: sforati, oppure oltre l'80%
export function budgetAlerts(transactions, budgets, month) {
  return budgetStatus(transactions, budgets, month).flatMap((s) => {
    if (s.over) {
      return [{ level: 'danger', text: `${s.category} is over budget by ${formatEuro(-s.remaining)}` }];
    }
    if (s.percent >= 80) {
      return [{ level: 'warn', text: `${s.category} has used ${s.percent}% of its limit` }];
    }
    return [];
  });
}

// Mesi interi tra oggi e la data obiettivo, almeno 1
const monthsUntil = (today, targetDate) => {
  const months =
    (Number(targetDate.slice(0, 4)) - Number(today.slice(0, 4))) * 12 +
    (Number(targetDate.slice(5, 7)) - Number(today.slice(5, 7)));
  return Math.max(1, months);
};

// Controlla un obiettivo di risparmio. data è null se ci sono errori.
export function validateGoal(input, today) {
  const errors = {};

  const name = String(input.name ?? '').trim().replace(/\s+/g, ' ');
  if (name.length < 2 || name.length > 30) errors.name = 'Name must be between 2 and 30 characters';

  const target = parseAmount(input.target);
  if (Number.isNaN(target) || target <= 0 || target > MAX_AMOUNT) {
    errors.target = 'Enter a target amount greater than zero';
  }

  let targetDate = null;
  if (input.targetDate) {
    if (input.targetDate <= today) errors.targetDate = 'The target date must be in the future';
    else targetDate = input.targetDate;
  }

  const hasErrors = Object.keys(errors).length > 0;
  return { errors, data: hasErrors ? null : { name, target, targetDate, saved: 0 } };
}

// Avanzamento di un obiettivo e quanto mettere da parte al mese per raggiungerlo
export function goalProgress(goal, today) {
  const percent = Math.min(100, Math.round((goal.saved / goal.target) * 100));
  const remaining = round2(Math.max(0, goal.target - goal.saved));
  const monthly = goal.targetDate && remaining > 0 ? round2(remaining / monthsUntil(today, goal.targetDate)) : null;
  return { percent, remaining, monthly, done: goal.saved >= goal.target };
}

// Movimento che allinea il saldo calcolato a quello reale; null se coincidono
export function reconcileTransaction({ accountId, currentBalance, realBalance, today }) {
  const diff = round2(realBalance - currentBalance);
  if (Math.abs(diff) < 0.005) return null;
  const up = diff > 0;
  return {
    type: up ? TYPES.ENTRATA : TYPES.USCITA,
    category: up ? 'Other income' : 'Other expenses',
    accountId,
    toAccountId: null,
    amount: round2(Math.abs(diff)),
    date: today,
    description: 'Pareggio',
    adjustment: true, // riconosce il movimento di pareggio (etichetta in lista, filtri futuri)
  };
}
