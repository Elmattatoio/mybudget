import { CATEGORIES, TYPES, cleanSubcategory } from './categories.js';
import { ACCOUNT_IDS } from './accounts.js';
import { isValidISODate } from './dates.js';

export const MAX_AMOUNT = 1000000;
export const MAX_DESCRIPTION = 80;

// Accetta "12", "12,5", "12.50"; rifiuta segni, lettere e più di due decimali.
// Restituisce NaN se non valido.
export function parseAmount(raw) {
  const s = String(raw ?? '').trim().replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return NaN;
  return Math.round(Number(s) * 100) / 100;
}

// Valida un movimento. Restituisce { errors, data }: data è null se ci sono errori.
// L'importo è sempre positivo: il segno lo dà il tipo (entrata/uscita).
// Il giroconto usa accountId come conto di partenza e toAccountId come conto di arrivo, senza categoria.
// `categories` è l'elenco ammesso per tipo (predefinite + personalizzate)
export function validateTransaction(input, todayISO, categories = CATEGORIES) {
  const errors = {};

  const type = input.type;
  const transfer = type === TYPES.GIROCONTO;
  if (!Object.values(TYPES).includes(type)) {
    errors.type = 'Choose a type';
  } else if (!transfer && !categories[type].includes(input.category)) {
    errors.category = 'Choose a category';
  }

  if (!ACCOUNT_IDS.includes(input.accountId)) {
    errors.accountId = transfer ? 'Choose the source account' : 'Choose an account';
  }

  let toAccountId = null;
  if (transfer) {
    if (!ACCOUNT_IDS.includes(input.toAccountId)) {
      errors.toAccountId = 'Choose the destination account';
    } else if (input.toAccountId === input.accountId) {
      errors.toAccountId = 'Destination must be different from the source account';
    } else {
      toAccountId = input.toAccountId;
    }
  }

  const amount = parseAmount(input.amount);
  if (Number.isNaN(amount) || amount <= 0 || amount > MAX_AMOUNT) {
    errors.amount = `Invalid amount: use a positive number, e.g. 12.50 (maximum ${MAX_AMOUNT})`;
  }

  if (!isValidISODate(input.date)) {
    errors.date = 'Invalid date';
  } else if (input.date > todayISO) {
    errors.date = 'The date cannot be in the future';
  }

  const description = String(input.description ?? '').trim().replace(/\s+/g, ' ');
  if (description.length < 2 || description.length > MAX_DESCRIPTION) {
    errors.description = `Description must be between 2 and ${MAX_DESCRIPTION} characters`;
  }

  const hasErrors = Object.keys(errors).length > 0;
  return {
    errors,
    data: hasErrors
      ? null
      : {
          type,
          category: transfer ? null : input.category,
          subcategory: transfer ? null : cleanSubcategory(input.subcategory) || null,
          accountId: input.accountId,
          toAccountId,
          amount,
          date: input.date,
          description,
        },
  };
}
