import { useState } from 'react';
import { TYPE_LABELS, TYPES } from '../domain/categories.js';
import { DEFAULT_ACCOUNT_ID } from '../domain/accounts.js';
import { todayISO } from '../domain/dates.js';
import { MAX_DESCRIPTION, validateTransaction } from '../domain/transactions.js';

// Tipo, data e conto restano uguali dopo ogni inserimento: di solito si registrano più spese di seguito
const emptyForm = (prev = {}) => ({
  type: prev.type ?? TYPES.USCITA,
  accountId: prev.accountId ?? DEFAULT_ACCOUNT_ID,
  toAccountId: prev.toAccountId ?? 'conto1',
  date: prev.date ?? todayISO(),
  category: '',
  subcategory: '',
  amount: '',
  description: '',
});

// Dal movimento salvato al modulo: l'importo torna con la virgola, come lo si scrive
const formFromTransaction = (t) => ({
  type: t.type,
  accountId: t.accountId,
  toAccountId: t.toAccountId ?? 'conto1',
  date: t.date,
  category: t.category ?? '',
  subcategory: t.subcategory ?? '',
  amount: String(t.amount).replace('.', ','),
  description: t.description,
});

// categories: { entrata: [...], uscita: [...] } con predefinite e personalizzate
// editing: movimento da modificare, oppure null per un nuovo inserimento
export default function TransactionForm({
  accounts,
  categories,
  subcategories = {},
  editing = null,
  onAdd,
  onSave,
  onCancel,
}) {
  const [form, setForm] = useState(() => (editing ? formFromTransaction(editing) : emptyForm()));
  const [errors, setErrors] = useState({});

  const isTransfer = form.type === TYPES.GIROCONTO;

  const update = (field, value) => setForm((f) => ({ ...f, [field]: value }));

  // Cambiando tipo la categoria precedente non è più valida, quindi si azzera
  const changeType = (type) => setForm((f) => ({ ...f, type, category: '' }));

  const submit = (e) => {
    e.preventDefault();
    const result = validateTransaction(form, todayISO(), categories);
    setErrors(result.errors);
    if (!result.data) return;

    if (editing) {
      onSave(editing.id, result.data);
    } else {
      onAdd(result.data);
      setErrors({});
      setForm((f) => emptyForm(f));
    }
  };

  return (
    <form className="card form" onSubmit={submit} noValidate>
      <h2>{editing ? 'Edit movement' : 'New movement'}</h2>

      <div className="grid">
        <label>
          Type
          <select value={form.type} onChange={(e) => changeType(e.target.value)}>
            {Object.values(TYPES).map((t) => (
              <option key={t} value={t}>
                {TYPE_LABELS[t]}
              </option>
            ))}
          </select>
          {errors.type && <span className="error">{errors.type}</span>}
        </label>

        <label>
          {isTransfer ? 'From account' : 'Account'}
          <select value={form.accountId} onChange={(e) => update('accountId', e.target.value)}>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
          {errors.accountId && <span className="error">{errors.accountId}</span>}
        </label>

        {isTransfer ? (
          <label>
            To account
            <select value={form.toAccountId} onChange={(e) => update('toAccountId', e.target.value)}>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
            {errors.toAccountId && <span className="error">{errors.toAccountId}</span>}
          </label>
        ) : (
          <label>
            Category
            <select
              value={form.category}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value, subcategory: '' }))}
            >
              <option value="">Select…</option>
              {categories[form.type].map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            {errors.category && <span className="error">{errors.category}</span>}
          </label>
        )}

        {!isTransfer && (subcategories[form.category]?.length ?? 0) > 0 && (
          <label>
            Subcategory
            <select value={form.subcategory} onChange={(e) => update('subcategory', e.target.value)}>
              <option value="">None</option>
              {subcategories[form.category].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
        )}

        <label>
          Amount (€)
          <input
            type="text"
            inputMode="decimal"
            placeholder="0.00"
            value={form.amount}
            onChange={(e) => update('amount', e.target.value)}
          />
          {errors.amount && <span className="error">{errors.amount}</span>}
        </label>

        <label>
          Date
          <input type="date" max={todayISO()} value={form.date} onChange={(e) => update('date', e.target.value)} />
          {errors.date && <span className="error">{errors.date}</span>}
        </label>
      </div>

      <label>
        Description
        <input
          type="text"
          maxLength={MAX_DESCRIPTION}
          placeholder="e.g. Weekly groceries"
          value={form.description}
          onChange={(e) => update('description', e.target.value)}
        />
        {errors.description && <span className="error">{errors.description}</span>}
      </label>

      <div className="actions">
        <button type="submit" className="primary">
          {editing ? 'Save' : 'Add'}
        </button>
        {editing && (
          <button type="button" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
