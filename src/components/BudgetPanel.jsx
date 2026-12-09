import { useState } from 'react';
import { formatEuro, monthLabel } from '../domain/format.js';
import { budgetStatus, inMonth } from '../domain/stats.js';
import { parseAmount } from '../domain/transactions.js';

// Limiti mensili per categoria impostati a mano
export default function BudgetPanel({ transactions, budgets, expenseCategories, month, onSetBudget }) {
  const [error, setError] = useState('');
  const status = budgetStatus(transactions, budgets, month);

  // Il limite si salva quando si esce dal campo; vuoto = nessun limite
  const commit = (category, input) => {
    const raw = input.value.trim();
    if (raw === '') {
      setError('');
      onSetBudget(category, null);
      return;
    }
    const value = parseAmount(raw);
    if (Number.isNaN(value) || value <= 0) {
      setError(`Invalid limit for ${category}: enter an amount greater than zero`);
      input.value = budgets[category] ?? '';
      return;
    }
    setError('');
    onSetBudget(category, value);
  };

  return (
    <>
      <section className="card">
        <h2>Monthly limits</h2>
        <p className="hint">Apply every month. Leave empty for no limit.</p>
        {error && <p className="error">{error}</p>}
        <div className="grid">
          {expenseCategories.map((category) => (
            <label key={category}>
              {category}
              <input
                type="text"
                inputMode="decimal"
                placeholder="—"
                defaultValue={budgets[category] ?? ''}
                onBlur={(e) => commit(category, e.target)}
              />
            </label>
          ))}
        </div>
      </section>

      <section className="card">
        <h2>Budget for {monthLabel(month)}</h2>
        {status.length === 0 ? (
          <p className="hint">Set at least one limit to see your progress.</p>
        ) : (
          <ul className="list">
            {status.map((s) => (
              <li key={s.category} className="budget-row">
                <div className="budget-head">
                  <strong>{s.category}</strong>
                  <span>
                    {formatEuro(s.spent)} / {formatEuro(s.limit)}
                  </span>
                </div>
                <div className="bar" role="progressbar" aria-valuenow={Math.min(s.percent, 100)} aria-valuemin={0} aria-valuemax={100}>
                  <div className={s.over ? 'bar-fill over' : 'bar-fill'} style={{ width: `${Math.min(s.percent, 100)}%` }} />
                </div>
                <span className={s.over ? 'neg' : 'hint'}>
                  {s.over
                    ? `Over by ${formatEuro(-s.remaining)}`
                    : `${formatEuro(s.remaining)} left (${s.percent}% used)`}
                </span>
              </li>
            ))}
          </ul>
        )}
        <p className="hint">Movements this month: {inMonth(transactions, month).length}</p>
      </section>
    </>
  );
}
