// Il tipo determina quali categorie sono ammesse: una spesa non può finire sotto "Salary".
// Il giroconto (transfer) sposta denaro tra due conti: non è né entrata né uscita, quindi non entra nei totali.
export const TYPES = { ENTRATA: 'entrata', USCITA: 'uscita', GIROCONTO: 'giroconto' };

export const TYPE_LABELS = { entrata: 'Income', uscita: 'Expense', giroconto: 'Transfer' };

// Categorie predefinite: non si possono eliminare
export const CATEGORIES = {
  entrata: ['Salary', 'Freelance', 'Refund', 'Other income'],
  uscita: [
    'Home',
    'Groceries',
    'Dining out',
    'Transport',
    'Health',
    'Subscriptions',
    'Leisure',
    'Shopping',
    'Other expenses',
  ],
};

export const MAX_CATEGORY_NAME = 30;

export const isTransfer = (t) => t.type === TYPES.GIROCONTO;

// Predefinite seguite da quelle create dall'utente
export function allCategories(type, custom = {}) {
  return [...CATEGORIES[type], ...(custom[type] ?? [])];
}

export const cleanCategoryName = (name) => String(name ?? '').trim().replace(/\s+/g, ' ');

// Sottocategorie: scritte a mano dentro una categoria. Un movimento può averne una, oppure nessuna.
export const MAX_SUBCATEGORY_NAME = 30;
export const NO_SUBCATEGORY = 'No subcategory';

export const cleanSubcategory = (name) =>
  String(name ?? '').trim().replace(/\s+/g, ' ').slice(0, MAX_SUBCATEGORY_NAME);

// Messaggio di errore per una nuova sottocategoria, oppure null se è accettabile
export function subcategoryNameError(name, existing) {
  const clean = cleanSubcategory(name);
  if (clean.length < 2) return 'Name must be at least 2 characters';
  if (existing.some((s) => s.toLowerCase() === clean.toLowerCase())) return 'This subcategory already exists';
  return null;
}

// Messaggio di errore per un nuovo nome di categoria, oppure null se è accettabile
export function categoryNameError(name, existing) {
  const clean = cleanCategoryName(name);
  if (clean.length < 2 || clean.length > MAX_CATEGORY_NAME) {
    return `Name must be between 2 and ${MAX_CATEGORY_NAME} characters`;
  }
  if (existing.some((c) => c.toLowerCase() === clean.toLowerCase())) {
    return 'A category with this name already exists';
  }
  return null;
}
