export const EMPTY_FILTERS = { text: '', type: '', category: '', accountId: '', from: '', to: '' };

// Filtra i movimenti: testo (descrizione o categoria), tipo, categoria, conto (anche come destinazione), intervallo di date
export function filterTransactions(transactions, f) {
  const q = f.text.trim().toLowerCase();
  return transactions.filter(
    (t) =>
      (!q || t.description.toLowerCase().includes(q) || (t.category ?? '').toLowerCase().includes(q)) &&
      (!f.type || t.type === f.type) &&
      (!f.category || t.category === f.category) &&
      (!f.accountId || t.accountId === f.accountId || t.toAccountId === f.accountId) &&
      (!f.from || t.date >= f.from) &&
      (!f.to || t.date <= f.to),
  );
}
