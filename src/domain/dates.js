// Data locale in formato YYYY-MM-DD (toISOString usa UTC e di notte sbaglierebbe giorno in Italia)
export function toISODate(date) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

export const todayISO = () => toISODate(new Date());

export const currentMonth = () => todayISO().slice(0, 7);

// Controlla che la stringa sia una data reale, non solo nel formato (es. 2026-02-30 non è valida)
export function isValidISODate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}
