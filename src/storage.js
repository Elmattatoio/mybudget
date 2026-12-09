import { ACCOUNT_IDS, DEFAULT_ACCOUNT_ID, LEGACY_BALANCE_DATE, MAX_ACCOUNT_NAME, defaultAccounts } from './domain/accounts.js';
import { MAX_CATEGORY_NAME, TYPES, cleanCategoryName, cleanSubcategory } from './domain/categories.js';
import { isValidISODate, todayISO } from './domain/dates.js';
import { isHex } from './domain/palette.js';

const KEY = 'mybudget:v1';

// Nomi usati nelle versioni precedenti (in italiano): vengono convertiti in quelli attuali
const LEGACY_CATEGORY_NAMES = {
  Stipendio: 'Salary',
  Freelance: 'Freelance',
  Rimborso: 'Refund',
  'Altre entrate': 'Other income',
  Casa: 'Home',
  Alimentari: 'Groceries',
  Ristorazione: 'Dining out',
  Trasporti: 'Transport',
  Salute: 'Health',
  Abbonamenti: 'Subscriptions',
  Svago: 'Leisure',
  Shopping: 'Shopping',
  'Altre uscite': 'Other expenses',
};

const LEGACY_ACCOUNT_NAMES = { 'Conto 1': 'Account 1', 'Conto 2': 'Account 2' };

const renameCategory = (name) => LEGACY_CATEGORY_NAMES[name] ?? name;

const emptyCustom = () => ({ [TYPES.ENTRATA]: [], [TYPES.USCITA]: [] });

// Installazione nuova: il saldo parte da oggi, così lo storico inserito dopo non lo modifica
const emptyState = () => ({
  transactions: [],
  budgets: {},
  accounts: defaultAccounts(),
  customCategories: emptyCustom(),
  categoryColors: {},
  subcategories: {},
  balanceDate: todayISO(),
  recurring: [],
  recurringDone: [],
  goals: [],
  savingsPlan: {
    safes: [],
  },
});

// Casseforti: nome e importo. Il vecchio importo unico del piano diventa una cassaforte "Savings".
function normalizeSafes(saved, legacyAmount) {
  if (Array.isArray(saved)) {
    return saved
      .filter((s) => s && typeof s.id === 'string' && typeof s.name === 'string' && s.name.trim() !== '' && Number.isFinite(s.amount) && s.amount > 0)
      .map((s) => ({ id: s.id, name: s.name.trim().slice(0, 30), amount: s.amount }));
  }
  if (Number.isFinite(legacyAmount) && legacyAmount > 0) return [{ id: 'legacy-safe', name: 'Savings', amount: legacyAmount }];
  return [];
}

// Regole ricorrenti: si tengono solo quelle complete e valide
const normalizeRecurring = (saved) =>
  (Array.isArray(saved) ? saved : []).filter(
    (r) =>
      r &&
      typeof r.id === 'string' &&
      (r.type === TYPES.ENTRATA || r.type === TYPES.USCITA) &&
      ACCOUNT_IDS.includes(r.accountId) &&
      Number.isFinite(r.amount) &&
      r.amount > 0 &&
      typeof r.description === 'string' &&
      Number.isInteger(r.dayOfMonth) &&
      r.dayOfMonth >= 1 &&
      r.dayOfMonth <= 28 &&
      /^\d{4}-\d{2}$/.test(r.startMonth ?? ''),
  ).map((r) => ({ ...r, toAccountId: null, category: typeof r.category === 'string' ? renameCategory(r.category) : null }));

const normalizeGoals = (saved) =>
  (Array.isArray(saved) ? saved : []).filter(
    (g) =>
      g &&
      typeof g.id === 'string' &&
      typeof g.name === 'string' &&
      Number.isFinite(g.target) &&
      g.target > 0 &&
      Number.isFinite(g.saved) &&
      g.saved >= 0,
  ).map((g) => ({ ...g, targetDate: isValidISODate(g.targetDate) ? g.targetDate : null }));

// Riprende nomi e saldi salvati. Dalla versione precedente (un solo saldo iniziale) il saldo va su Cash.
function normalizeAccounts(saved, legacyOpening) {
  const base = defaultAccounts();
  if (!Array.isArray(saved)) {
    if (Number.isFinite(legacyOpening)) base[0].openingBalance = legacyOpening;
    return base;
  }
  return base.map((acc) => {
    const s = saved.find((x) => x && x.id === acc.id);
    if (!s) return acc;
    const raw = typeof s.name === 'string' ? s.name.trim().slice(0, MAX_ACCOUNT_NAME) : '';
    const name = LEGACY_ACCOUNT_NAMES[raw] ?? raw;
    return {
      ...acc,
      name: name || acc.name,
      openingBalance: Number.isFinite(s.openingBalance) ? s.openingBalance : 0,
    };
  });
}

// Solo nomi di testo, senza doppioni e nei limiti di lunghezza
function normalizeCustom(saved) {
  const out = emptyCustom();
  if (!saved || typeof saved !== 'object') return out;
  for (const type of [TYPES.ENTRATA, TYPES.USCITA]) {
    if (!Array.isArray(saved[type])) continue;
    const names = saved[type]
      .filter((c) => typeof c === 'string')
      .map((c) => cleanCategoryName(c).slice(0, MAX_CATEGORY_NAME))
      .filter((c) => c.length >= 2);
    out[type] = [...new Set(names)];
  }
  return out;
}

// Colori scelti per categoria: solo valori esadecimali validi (#rrggbb)
function normalizeColors(saved) {
  const out = {};
  if (saved && typeof saved === 'object') {
    for (const [name, color] of Object.entries(saved)) if (isHex(color)) out[name] = color.toLowerCase();
  }
  return out;
}

// Sottocategorie per categoria: solo nomi di testo, senza doppioni
function normalizeSubcategories(saved) {
  const out = {};
  if (!saved || typeof saved !== 'object') return out;
  for (const [category, list] of Object.entries(saved)) {
    if (!Array.isArray(list)) continue;
    const names = [...new Set(list.filter((s) => typeof s === 'string').map(cleanSubcategory))].filter((s) => s.length >= 2);
    if (names.length > 0) out[category] = names;
  }
  return out;
}

// Un movimento è valido se ha id, tipo, importo positivo e data
const isValidTransaction = (t) =>
  t &&
  (typeof t.id === 'string' || typeof t.id === 'number') &&
  Object.values(TYPES).includes(t.type) &&
  typeof t.amount === 'number' &&
  t.amount > 0 &&
  typeof t.date === 'string';

// Porta uno stato grezzo (da localStorage o da un backup) alla forma attuale dell'app
export function normalizeState(parsed) {
  if (!parsed || typeof parsed !== 'object') return emptyState();

  const budgets = {};
  if (parsed.budgets && typeof parsed.budgets === 'object') {
    for (const [name, limit] of Object.entries(parsed.budgets)) {
      if (Number.isFinite(limit) && limit > 0) budgets[renameCategory(name)] = limit;
    }
  }

  return {
    transactions: Array.isArray(parsed.transactions)
      ? parsed.transactions.filter(isValidTransaction).map((t) => ({
          ...t,
          // I movimenti salvati prima dei conti finiscono su Cash
          accountId: t.accountId || DEFAULT_ACCOUNT_ID,
          toAccountId: t.toAccountId ?? null,
          category: typeof t.category === 'string' ? renameCategory(t.category) : null,
          subcategory: typeof t.subcategory === 'string' && t.subcategory !== '' ? t.subcategory : null,
        }))
      : [],
    budgets,
    accounts: normalizeAccounts(parsed.accounts, parsed.openingBalance),
    customCategories: normalizeCustom(parsed.customCategories),
    categoryColors: normalizeColors(parsed.categoryColors),
    subcategories: normalizeSubcategories(parsed.subcategories),
    // Dati già esistenti: tutti i movimenti contano come prima. Puoi cambiare la data dalla barra dei conti.
    balanceDate: isValidISODate(parsed.balanceDate) ? parsed.balanceDate : LEGACY_BALANCE_DATE,
    recurring: normalizeRecurring(parsed.recurring),
    recurringDone: Array.isArray(parsed.recurringDone) ? parsed.recurringDone.filter((k) => typeof k === 'string') : [],
    goals: normalizeGoals(parsed.goals),
    savingsPlan: {
      enabled: parsed.savingsPlan?.enabled === true,
      safes: normalizeSafes(parsed.savingsPlan?.safes, parsed.savingsPlan?.amount),
    },
  };
}

// Il localStorage può essere disabilitato o pieno: in quel caso l'app parte vuota invece di rompersi
export function loadState() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return emptyState();
    return normalizeState(JSON.parse(raw));
  } catch {
    return emptyState();
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // spazio esaurito o storage non disponibile: i dati restano in memoria per la sessione
  }
}

// Istantanee (versioni precedenti dei dati), salvate a parte
const SNAPSHOTS_KEY = 'mybudget:snapshots';

export function loadSnapshots() {
  try {
    const list = JSON.parse(localStorage.getItem(SNAPSHOTS_KEY) ?? '[]');
    return Array.isArray(list) ? list.filter((s) => s && Number.isFinite(s.at) && s.state) : [];
  } catch {
    return [];
  }
}

export function saveSnapshots(list) {
  try {
    localStorage.setItem(SNAPSHOTS_KEY, JSON.stringify(list));
  } catch {
    // spazio esaurito: si mantengono le versioni che ci stanno, la corrente resta salvata
  }
}

// Contenuto del file di backup esportato
export function serializeBackup(state) {
  return JSON.stringify({ app: 'MyBudget', version: 1, exportedAt: new Date().toISOString(), ...state }, null, 2);
}

export const backupFileName = () => `mybudget-backup-${todayISO()}.json`;
