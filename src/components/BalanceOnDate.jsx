import { useState } from 'react';
import { accountBalances, balancesOn, totalCash } from '../domain/accounts.js';
import { todayISO } from '../domain/dates.js';
import { formatEuro } from '../domain/format.js';

// Quanto c'era su ogni conto alla fine di un giorno scelto, confrontato con oggi
export default function BalanceOnDate({ transactions, accounts, balanceDate }) {
  const today = todayISO();
  const [date, setDate] = useState(today);

  const past = balancesOn(transactions, accounts, balanceDate, date);
  const now = accountBalances(transactions, accounts, balanceDate);
  const nowById = Object.fromEntries(now.map((b) => [b.id, b.cash]));

  const change = (diff) => {
    if (diff === 0) return 'same as today';
    return `${formatEuro(Math.abs(diff))} ${diff > 0 ? 'more' : 'less'} than today`;
  };

  return (
    <section className="card">
      <div className="mv-head">
        <h2>Balances on a date</h2>
        <label className="inline">
          Date
          <input type="date" min={balanceDate} max={today} value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
        </label>
      </div>

      {past === null ? (
        <p className="hint">
          Not available before {balanceDate}: from that day on the balances are set from the opening balances.
        </p>
      ) : (
        <>
          <div className="kpis">
            {past.map((b) => {
              const diff = Math.round((b.cash - nowById[b.id]) * 100) / 100;
              return (
                <div key={b.id} className="kpi">
                  <span className="hint">{b.name}</span>
                  <strong className={b.cash < 0 ? 'neg' : ''}>{formatEuro(b.cash)}</strong>
                  <span className={`hint ${diff > 0 ? 'pos' : diff < 0 ? 'neg' : ''}`.trim()}>{change(diff)}</span>
                </div>
              );
            })}
            <div className="kpi">
              <span className="hint">Total</span>
              <strong className={totalCash(past) < 0 ? 'neg' : ''}>{formatEuro(totalCash(past))}</strong>
              <span className="hint">{change(Math.round((totalCash(past) - totalCash(now)) * 100) / 100)}</span>
            </div>
          </div>
          <p className="hint">Movements up to and including this day. Transfers move money between accounts and keep the total unchanged.</p>
        </>
      )}
    </section>
  );
}
