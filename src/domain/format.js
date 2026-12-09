const CURRENCY = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'EUR' });

export const formatEuro = (value) => CURRENCY.format(value);

// "2026-10" -> "Oct 26"
export function monthLabel(month) {
  const [y, m] = month.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
}
