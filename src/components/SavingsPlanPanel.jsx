import { useState } from 'react';
import { formatEuro } from '../domain/format.js';
import { parseAmount } from '../domain/transactions.js';

const newId = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`;

// Casseforti: denaro messo da parte per un motivo preciso. Non è spendibile, quindi non entra nel saldo utile.
export default function SavingsPlanPanel({ plan, settings, onAddSafe, onRemoveSafe }) {
  const [error, setError] = useState('');
  const [safeName, setSafeName] = useState('');
  const [safeAmount, setSafeAmount] = useState('');

  const addSafe = (e) => {
    e.preventDefault();
    const name = safeName.trim().replace(/\s+/g, ' ');
    const amount = parseAmount(safeAmount);
    if (name.length < 2 || name.length > 30) return setError('Safe name must be between 2 and 30 characters');
    if (Number.isNaN(amount) || amount <= 0) return setError('Enter a safe amount greater than zero');
    setError('');
    onAddSafe({ id: newId(), name, amount });
    setSafeName('');
    setSafeAmount('');
  };

  return (
    <section className="card">
      <h2>Savings plan (safes)</h2>
      <p className="hint">
        A safe is money you set aside for a reason and must not spend. It is never counted as usable money. Usable money
        is your total balance minus your safes. Your budget is the usable money minus the fixed bills still to come.
      </p>

      <h3>Your safes</h3>
      {settings.safes.length === 0 ? (
        <p className="hint">No safes yet. Add one below, for example "Car repair" or "Holiday".</p>
      ) : (
        <ul className="list">
          {settings.safes.map((s) => (
            <li key={s.id} className="row">
              <span className="row-main">{s.name}</span>
              <span className="pos">{formatEuro(s.amount)}</span>
              <button className="icon" aria-label={`Remove safe ${s.name}`} onClick={() => onRemoveSafe(s.id)}>
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}

      <form className="inline-form" onSubmit={addSafe} noValidate>
        <input
          type="text"
          placeholder="Name, e.g. Car repair"
          aria-label="Safe name"
          value={safeName}
          onChange={(e) => setSafeName(e.target.value)}
        />
        <input
          type="text"
          inputMode="decimal"
          placeholder="Amount (€)"
          aria-label="Safe amount"
          value={safeAmount}
          onChange={(e) => setSafeAmount(e.target.value)}
        />
        <button type="submit">Add safe</button>
      </form>

      <div className="kpis">
        <div className="kpi">
          <span className="hint">Total balance</span>
          <strong>{formatEuro(plan.balance)}</strong>
        </div>
        <div className="kpi">
          <span className="hint">In safes (not usable)</span>
          <strong>−{formatEuro(plan.reserved)}</strong>
        </div>
        <div className="kpi">
          <span className="hint">Usable money</span>
          <strong className={plan.usable >= 0 ? '' : 'neg'}>{formatEuro(plan.usable)}</strong>
        </div>
        <div className="kpi">
          <span className="hint">Fixed bills still to come</span>
          <strong>−{formatEuro(plan.fixedToCome)}</strong>
        </div>
        <div className="kpi">
          <span className="hint">Budget to spend</span>
          <strong className={plan.budgetAmount > 0 ? 'pos' : 'neg'}>{formatEuro(plan.budgetAmount)}</strong>
        </div>
      </div>

      {plan.shortBy > 0 && (
        <ul className="alerts">
          <li className="danger">
            Safes and upcoming bills are {formatEuro(plan.shortBy)} more than your balance, so there is no budget left to
            spend.
          </li>
        </ul>
      )}

      {error && <p className="error">{error}</p>}
    </section>
  );
}
