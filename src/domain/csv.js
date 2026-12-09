import { TYPES } from './categories.js';
import { isValidISODate } from './dates.js';
import { MAX_AMOUNT, MAX_DESCRIPTION } from './transactions.js';

// Legge un CSV con separatore ";" o "," e campi tra virgolette
export function parseCsv(text) {
  const firstLine = text.split(/\r?\n/)[0] ?? '';
  const delimiter = firstLine.split(';').length > firstLine.split(',').length ? ';' : ',';

  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          quoted = false;
        }
      } else {
        field += c;
      }
    } else if (c === '"') {
      quoted = true;
    } else if (c === delimiter) {
      row.push(field);
      field = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i += 1;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += c;
    }
  }
  if (field !== '' || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((f) => f.trim() !== ''));
}

// Accetta 2026-10-19 oppure 19/10/2026 (anche con - al posto di /). Restituisce YYYY-MM-DD o null.
export function parseCsvDate(raw) {
  const s = String(raw ?? '').trim();
  const dmy = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(s);
  const iso = dmy ? `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}` : s;
  return isValidISODate(iso) ? iso : null;
}

// Accetta -12.50, "-12,50", "1.234,50", "+3". Restituisce NaN se non valido.
export function parseCsvAmount(raw) {
  let s = String(raw ?? '').replace(/[\s€]/g, '');
  if (s.includes(',') && s.includes('.')) s = s.replace(/\./g, '');
  s = s.replace(',', '.');
  if (!/^[+-]?\d+(\.\d{1,2})?$/.test(s)) return NaN;
  return Number(s);
}

const COLUMNS = {
  date: ['date', 'data'],
  description: ['description', 'descrizione', 'details', 'memo', 'causale'],
  amount: ['amount', 'importo'],
  category: ['category', 'categoria'],
};

const findColumn = (header, names) => header.findIndex((h) => names.includes(h));

/**
 * Trasforma le righe del CSV in movimenti.
 * Importo negativo = uscita, positivo = entrata. Le righe già presenti (stessa data, importo e descrizione) si saltano.
 * Restituisce { items, skipped, errors } oppure { error } se mancano le colonne necessarie.
 */
// categories: { entrata: [...], uscita: [...] } con predefinite e personalizzate
export function mapCsv(rows, { accountId, categories, existing = [], today }) {
  if (rows.length < 2) return { error: 'The file has no movements.' };

  const header = rows[0].map((h) => h.trim().toLowerCase());
  const col = {
    date: findColumn(header, COLUMNS.date),
    description: findColumn(header, COLUMNS.description),
    amount: findColumn(header, COLUMNS.amount),
    category: findColumn(header, COLUMNS.category),
  };
  if (col.date < 0 || col.description < 0 || col.amount < 0) {
    return { error: 'The file needs Date, Description and Amount columns.' };
  }

  const seen = new Set(existing.map((t) => dedupeKey(t.date, t.amount, t.description)));
  const items = [];
  const errors = [];
  let skipped = 0;

  rows.slice(1).forEach((r, index) => {
    const line = index + 2;
    const date = parseCsvDate(r[col.date]);
    const amount = parseCsvAmount(r[col.amount]);
    const description = String(r[col.description] ?? '').trim().replace(/\s+/g, ' ').slice(0, MAX_DESCRIPTION) || 'Imported';

    if (!date) return errors.push(`Line ${line}: invalid date "${r[col.date]}"`);
    if (date > today) return errors.push(`Line ${line}: date is in the future`);
    if (Number.isNaN(amount) || amount === 0 || Math.abs(amount) > MAX_AMOUNT) {
      return errors.push(`Line ${line}: invalid amount "${r[col.amount]}"`);
    }

    const type = amount < 0 ? TYPES.USCITA : TYPES.ENTRATA;
    const abs = Math.round(Math.abs(amount) * 100) / 100;
    const key = dedupeKey(date, abs, description);
    if (seen.has(key)) {
      skipped += 1;
      return;
    }
    seen.add(key);

    const wanted = col.category >= 0 ? String(r[col.category] ?? '').trim() : '';
    const fallback = type === TYPES.USCITA ? 'Other expenses' : 'Other income';
    items.push({
      type,
      category: categories[type].includes(wanted) ? wanted : fallback,
      accountId,
      toAccountId: null,
      amount: abs,
      date,
      description,
    });
  });

  return { items, skipped, errors };
}

const dedupeKey = (date, amount, description) => `${date}|${Number(amount).toFixed(2)}|${description.toLowerCase()}`;
