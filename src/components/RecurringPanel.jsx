import { useState } from 'react';
import { TYPE_LABELS, TYPES } from '../domain/categories.js';
import { formatEuro, monthLabel } from '../domain/format.js';
import { validateRecurring } from '../domain/recurring.js';

const newId = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`;

const startForm = (today) => ({
  type: TYPES.USCITA,
  category: '',
  accountId: 'cash',
  amount: '',
  description: '',
  dayOfMonth: '1',
  startMonth: today.slice(0, 7),
});

// Movimenti che si ripetono ogni mese: vengono aggiunti automaticamente alla data prevista
export default function RecurringPanel({ rules, accounts, categories, today, onAdd, onRemove }) {
  const [form, setForm] = useState(() => startForm(today));
  const [errors, setErrors] = useState({});

  const update = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const changeType = (type) => setForm((f) => ({ ...f, type, category: '' }));
  const accountName = (id) => accounts.find((a) => a.id === id)?.name ?? '—';

  const submit = (e) => {
    e.preventDefault();
    const result = validateRecurring(form, categories, today);
    setErrors(result.errors);
    if (!result.data) return;
    onAdd({ id: newId(), ...result.data });
    setErrors({});
    setForm((f) => ({ ...startForm(today), type: f.type, accountId: f.accountId }));
  };

  return (
    <section className="card">
      <h2>Recurring movements</h2>
      <p className="hint">
        Added automatically on their day every month, starting from the start month. Once added, you can still edit or
        delete each one in Movements.
      </p>

      {rules.length === 0 ? (
        <p className="hint">No recurring movements yet.</p>
      ) : (
        <ul className="list">
          {rules.map((r) => (
            <li key={r.id} className="row">
              <div className="row-main">
                <strong>{r.description}</strong>
                <span className="hint">
                  {TYPE_LABELS[r.type]} · {r.category} · {accountName(r.accountId)} · day {r.dayOfMonth} from{' '}
                  {monthLabel(r.startMonth)}
                </span>
              </div>
              <span className={r.type === TYPES.ENTRATA ? 'pos' : 'neg'}>
                {r.type === TYPES.ENTRATA ? '+' : '−'}
                {formatEuro(r.amount)}
              </span>
              <button className="icon" aria-label={`Remove recurring ${r.description}`} onClick={() => onRemove(r.id)}>
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}

      <form className="form" onSubmit={submit} noValidate>
        <div className="grid">
          <label>
            Type
            <select value={form.type} onChange={(e) => changeType(e.target.value)}>
              <option value={TYPES.USCITA}>Expense</option>
              <option value={TYPES.ENTRATA}>Income</option>
            </select>
          </label>
          <label>
            Account
            <select value={form.accountId} onChange={(e) => update('accountId', e.target.value)}>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
            {errors.accountId && <span className="error">{errors.accountId}</span>}
          </label>
          <label>
            Category
            <select value={form.category} onChange={(e) => update('category', e.target.value)}>
              <option value="">Select…</option>
              {categories[form.type].map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            {errors.category && <span className="error">{errors.category}</span>}
          </label>
          <label>
            Amount (€)
            <input type="text" inputMode="decimal" placeholder="0.00" value={form.amount} onChange={(e) => update('amount', e.target.value)} />
            {errors.amount && <span className="error">{errors.amount}</span>}
          </label>
          <label>
            Day of month (1–28)
            <input type="number" min="1" max="28" value={form.dayOfMonth} onChange={(e) => update('dayOfMonth', e.target.value)} />
            {errors.dayOfMonth && <span className="error">{errors.dayOfMonth}</span>}
          </label>
          <label>
            Start month
            <input type="month" value={form.startMonth} onChange={(e) => update('startMonth', e.target.value)} />
            {errors.startMonth && <span className="error">{errors.startMonth}</span>}
          </label>
        </div>
        <label>
          Description
          <input type="text" placeholder="e.g. Rent" value={form.description} onChange={(e) => update('description', e.target.value)} />
          {errors.description && <span className="error">{errors.description}</span>}
        </label>
        <div className="actions">
          <button type="submit" className="primary">
            Add recurring movement
          </button>
        </div>
      </form>
    </section>
  );
}
