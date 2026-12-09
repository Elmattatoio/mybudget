import { CATEGORIES, TYPES } from './categories.js';
import { ACCOUNT_IDS } from './accounts.js';
import { isValidISODate } from './dates.js';
import { daysIn } from './trend.js';
import { MAX_AMOUNT, MAX_DESCRIPTION, parseAmount } from './transactions.js';

const pad = (n) => String(n).padStart(2, '0');
const round2 = (n) => Math.round(n * 100) / 100;

// Giorno del mese, limitato all'ultimo giorno del mese (il 31 diventa il 30 o il 28 quando serve)
export const occurrenceDate = (dayOfMonth, month) => `${month}-${pad(Math.min(dayOfMonth, daysIn(month)))}`;

// Mesi da startMonth a endMonth compresi, nel formato YYYY-MM
export function monthsUpTo(startMonth, endMonth) {
  const out = [];
  let [y, m] = startMonth.split('-').map(Number);
  const [endY, endM] = endMonth.split('-').map(Number);
  while (y < endY || (y === endY && m <= endM)) {
    out.push(`${y}-${pad(m)}`);
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
  }
  return out;
}

/**
 * Crea i movimenti ricorrenti già scaduti che mancano.
 * Ogni occorrenza è registrata in recurringDone, così se la cancelli non ricompare.
 * Restituisce lo stesso oggetto se non c'è nulla da aggiungere.
 */
export function applyRecurring(state, today) {
  const currentMonth = today.slice(0, 7);
  const done = new Set(state.recurringDone ?? []);
  const created = [];
  const doneKeys = [];

  for (const rule of state.recurring ?? []) {
    for (const month of monthsUpTo(rule.startMonth, currentMonth)) {
      const key = `${rule.id}|${month}`;
      if (done.has(key)) continue;
      const date = occurrenceDate(rule.dayOfMonth, month);
      if (date > today) continue;
      created.push({
        id: `rec-${rule.id}-${month}`,
        type: rule.type,
        category: rule.category,
        accountId: rule.accountId,
        toAccountId: null,
        amount: rule.amount,
        date,
        description: rule.description,
        recurringId: rule.id,
      });
      doneKeys.push(key);
    }
  }

  if (created.length === 0) return state;
  return {
    ...state,
    transactions: [...state.transactions, ...created],
    recurringDone: [...(state.recurringDone ?? []), ...doneKeys],
  };
}

// Entrate e uscite ricorrenti di questo mese che devono ancora arrivare (dopo oggi)
export function plannedThisMonth(rules, today) {
  const month = today.slice(0, 7);
  let income = 0;
  let expenses = 0;
  for (const rule of rules ?? []) {
    if (rule.startMonth > month) continue;
    if (occurrenceDate(rule.dayOfMonth, month) <= today) continue;
    if (rule.type === TYPES.ENTRATA) income += rule.amount;
    else expenses += rule.amount;
  }
  return { income: round2(income), expenses: round2(expenses) };
}

// Controlla una regola ricorrente. data è null se ci sono errori.
export function validateRecurring(input, categories = CATEGORIES, today) {
  const errors = {};

  const type = input.type;
  if (type !== TYPES.ENTRATA && type !== TYPES.USCITA) {
    errors.type = 'Choose income or expense';
  } else if (!categories[type].includes(input.category)) {
    errors.category = 'Choose a category';
  }

  if (!ACCOUNT_IDS.includes(input.accountId)) errors.accountId = 'Choose an account';

  const amount = parseAmount(input.amount);
  if (Number.isNaN(amount) || amount <= 0 || amount > MAX_AMOUNT) {
    errors.amount = `Invalid amount: use a positive number, e.g. 12.50 (maximum ${MAX_AMOUNT})`;
  }

  const description = String(input.description ?? '').trim().replace(/\s+/g, ' ');
  if (description.length < 2 || description.length > MAX_DESCRIPTION) {
    errors.description = `Description must be between 2 and ${MAX_DESCRIPTION} characters`;
  }

  const day = Number(input.dayOfMonth);
  if (!Number.isInteger(day) || day < 1 || day > 28) {
    errors.dayOfMonth = 'Day must be between 1 and 28';
  }

  const startMonth = input.startMonth;
  if (!/^\d{4}-\d{2}$/.test(startMonth ?? '') || !isValidISODate(`${startMonth}-01`)) {
    errors.startMonth = 'Choose a valid start month';
  } else if (startMonth > today.slice(0, 7)) {
    errors.startMonth = 'The start month cannot be in the future';
  }

  const hasErrors = Object.keys(errors).length > 0;
  return {
    errors,
    data: hasErrors
      ? null
      : { type, category: input.category, accountId: input.accountId, toAccountId: null, amount, description, dayOfMonth: day, startMonth },
  };
}
