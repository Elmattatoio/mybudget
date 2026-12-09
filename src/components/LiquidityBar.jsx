import { useState } from 'react';
import { MAX_ACCOUNT_NAME } from '../domain/accounts.js';
import { todayISO } from '../domain/dates.js';
import { formatEuro } from '../domain/format.js';
import { parseAmount } from '../domain/transactions.js';
import { useDelta } from '../hooks/useDelta.js';

// Un conto nella barra: saldo con freccia di variazione
function AccountChip({ balance }) {
  const delta = useDelta(balance.cash);
  const negative = balance.cash < 0;

  return (
    <div className={negative ? 'chip is-negative' : 'chip'}>
      <span className="hint">{balance.name}</span>
      <div className="liquidity-value">
        <strong key={balance.cash} className={negative ? 'neg flash' : 'flash'}>
          {formatEuro(balance.cash)}
        </strong>
        {delta !== 0 && (
          <span className={delta > 0 ? 'delta pos' : 'delta neg'}>
            {delta > 0 ? '▲ +' : '▼ −'}
            {formatEuro(Math.abs(delta))}
          </span>
        )}
      </div>
    </div>
  );
}

// Modifica di nome e saldo iniziale di un conto; si salva quando si esce dal campo
function AccountEditor({ account, balance, onUpdate, onReconcile }) {
  const [error, setError] = useState('');
  const [real, setReal] = useState('');

  // Allinea il saldo calcolato a quello reale: la differenza diventa un movimento di rettifica
  const reconcile = () => {
    const value = parseAmount(real);
    if (Number.isNaN(value)) {
      setError(`Invalid real balance for ${account.name}: enter an amount, e.g. 1500.00`);
      return;
    }
    setError('');
    onReconcile(account.id, value);
    setReal('');
  };

  const commitName = (input) => {
    const name = input.value.trim().slice(0, MAX_ACCOUNT_NAME);
    if (name === '') {
      input.value = account.name;
      return;
    }
    onUpdate(account.id, { name });
  };

  const commitOpening = (input) => {
    const raw = input.value.trim();
    const value = raw === '' ? 0 : parseAmount(raw);
    if (Number.isNaN(value)) {
      setError(`Invalid balance for ${account.name}: enter an amount, e.g. 1500.00`);
      input.value = account.openingBalance;
      return;
    }
    setError('');
    onUpdate(account.id, { openingBalance: value });
  };

  return (
    <div className="account-editor">
      <label>
        Name
        <input type="text" maxLength={MAX_ACCOUNT_NAME} defaultValue={account.name} onBlur={(e) => commitName(e.target)} />
      </label>
      <label>
        Balance on that date (€)
        <input
          type="text"
          inputMode="decimal"
          defaultValue={account.openingBalance}
          onBlur={(e) => commitOpening(e.target)}
        />
      </label>
      <div className="reconcile">
        <label>
          Real balance now (€)
          <input
            type="text"
            inputMode="decimal"
            placeholder={balance ? balance.cash.toFixed(2) : ''}
            value={real}
            onChange={(e) => setReal(e.target.value)}
          />
        </label>
        <button onClick={reconcile} disabled={real.trim() === ''}>
          Reconcile
        </button>
        <span className="hint">
          The difference is recorded as a "Pareggio" movement (income or expense) dated today.
        </span>
      </div>
      {error && <p className="error">{error}</p>}
    </div>
  );
}

export default function LiquidityBar({
  accounts,
  balances,
  total,
  balanceDate,
  onUpdateAccount,
  onSetBalanceDate,
  onReconcile,
  reserved = 0,
}) {
  const [editing, setEditing] = useState(false);
  const delta = useDelta(total);
  const negative = total < 0;

  return (
    <section className={negative ? 'liquidity is-negative' : 'liquidity'} aria-live="polite">
      <div className="liquidity-head">
        <div className="liquidity-value">
          <span className="hint">Usable money</span>
          <strong key={total} className={negative ? 'big neg flash' : 'big flash'}>
            {formatEuro(total)}
          </strong>
          {delta !== 0 && (
            <span className={delta > 0 ? 'delta pos' : 'delta neg'}>
              {delta > 0 ? '▲ +' : '▼ −'}
              {formatEuro(Math.abs(delta))}
            </span>
          )}
        </div>
        <button onClick={() => setEditing((v) => !v)}>{editing ? 'Close' : 'Accounts'}</button>
      </div>

      {reserved > 0 && <p className="hint">Not counted above: {formatEuro(reserved)} in your safes.</p>}

      <div className="chips">
        {balances.map((b) => (
          <AccountChip key={b.id} balance={b} />
        ))}
      </div>

      {editing && (
        <label className="balance-date">
          Balances are as of
          <input
            type="date"
            max={todayISO()}
            value={balanceDate}
            onChange={(e) => e.target.value && e.target.value <= todayISO() && onSetBalanceDate(e.target.value)}
          />
          <span className="hint">
            Movements dated before this day are history: they don't change the current balance. Enter each account's
            balance as of this day.
          </span>
        </label>
      )}

      {editing && (
        <div className="account-editors">
          {accounts.map((a) => (
            <AccountEditor
              key={a.id}
              account={a}
              balance={balances.find((b) => b.id === a.id)}
              onUpdate={onUpdateAccount}
              onReconcile={onReconcile}
            />
          ))}
        </div>
      )}
    </section>
  );
}
