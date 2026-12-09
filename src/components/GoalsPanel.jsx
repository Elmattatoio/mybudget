import { useState } from 'react';
import { formatEuro } from '../domain/format.js';
import { goalProgress, validateGoal } from '../domain/planning.js';
import { parseAmount } from '../domain/transactions.js';

const newId = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`;

const emptyGoal = () => ({ name: '', target: '', targetDate: '' });

// Obiettivi di risparmio: quanto hai già messo da parte e quanto serve ogni mese
export default function GoalsPanel({ goals, today, onAdd, onUpdate, onRemove }) {
  const [form, setForm] = useState(emptyGoal);
  const [errors, setErrors] = useState({});
  const [savedError, setSavedError] = useState('');

  const update = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const submit = (e) => {
    e.preventDefault();
    const result = validateGoal(form, today);
    setErrors(result.errors);
    if (!result.data) return;
    onAdd({ id: newId(), ...result.data });
    setErrors({});
    setForm(emptyGoal());
  };

  // Il risparmio si aggiorna quando esci dal campo; vuoto = 0
  const commitSaved = (goal, input) => {
    const raw = input.value.trim();
    const value = raw === '' ? 0 : parseAmount(raw);
    if (Number.isNaN(value)) {
      setSavedError(`Invalid amount for ${goal.name}: enter a number, e.g. 250.00`);
      input.value = goal.saved;
      return;
    }
    setSavedError('');
    onUpdate(goal.id, { saved: value });
  };

  return (
    <section className="card">
      <h2>Savings goals</h2>

      {savedError && <p className="error">{savedError}</p>}

      {goals.length === 0 ? (
        <p className="hint">No goals yet. Add one below.</p>
      ) : (
        <ul className="list">
          {goals.map((g) => {
            const p = goalProgress(g, today);
            return (
              <li key={g.id} className="goal">
                <div className="budget-head">
                  <strong>{g.name}</strong>
                  <button className="icon" aria-label={`Remove goal ${g.name}`} onClick={() => onRemove(g.id)}>
                    ✕
                  </button>
                </div>
                <div className="bar" role="progressbar" aria-valuenow={p.percent} aria-valuemin={0} aria-valuemax={100}>
                  <div className="bar-fill" style={{ width: `${p.percent}%` }} />
                </div>
                <div className="budget-head">
                  <label className="inline">
                    Saved (€)
                    <input
                      type="text"
                      inputMode="decimal"
                      defaultValue={g.saved}
                      aria-label={`Saved amount for ${g.name}`}
                      onBlur={(e) => commitSaved(g, e.target)}
                    />
                  </label>
                  <span className="hint">
                    of {formatEuro(g.target)} · {p.percent}%
                  </span>
                </div>
                <span className="hint">
                  {p.done
                    ? 'Goal reached'
                    : p.monthly !== null
                      ? `Set aside ${formatEuro(p.monthly)} per month to reach it by ${g.targetDate}`
                      : `${formatEuro(p.remaining)} still to save`}
                </span>
              </li>
            );
          })}
        </ul>
      )}

      <form className="form" onSubmit={submit} noValidate>
        <div className="grid">
          <label>
            Name
            <input type="text" placeholder="e.g. Holiday" value={form.name} onChange={(e) => update('name', e.target.value)} />
            {errors.name && <span className="error">{errors.name}</span>}
          </label>
          <label>
            Target (€)
            <input type="text" inputMode="decimal" placeholder="0.00" value={form.target} onChange={(e) => update('target', e.target.value)} />
            {errors.target && <span className="error">{errors.target}</span>}
          </label>
          <label>
            Target date (optional)
            <input type="date" min={today} value={form.targetDate} onChange={(e) => update('targetDate', e.target.value)} />
            {errors.targetDate && <span className="error">{errors.targetDate}</span>}
          </label>
        </div>
        <div className="actions">
          <button type="submit" className="primary">
            Add goal
          </button>
        </div>
      </form>
    </section>
  );
}
