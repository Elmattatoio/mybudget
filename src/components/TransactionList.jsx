import { useMemo, useState } from 'react';
import { TYPES } from '../domain/categories.js';
import { currentMonth } from '../domain/dates.js';
import { formatEuro, monthLabel } from '../domain/format.js';
import { EMPTY_FILTERS, filterTransactions } from '../domain/filters.js';
import { totals } from '../domain/stats.js';

const ALL = 'all';
const PAGE = 50;
const KIND = { [TYPES.USCITA]: 'expense', [TYPES.ENTRATA]: 'income', [TYPES.GIROCONTO]: 'transfer' };
const CHIPS = [
  { type: '', label: 'All', kind: 'all' },
  { type: TYPES.USCITA, label: 'Expenses', kind: 'expense' },
  { type: TYPES.ENTRATA, label: 'Income', kind: 'income' },
  { type: TYPES.GIROCONTO, label: 'Transfers', kind: 'transfer' },
];

const dayLabel = (date) =>
  new Date(`${date}T12:00:00`).toLocaleDateString('en-US', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

export default function TransactionList({ transactions, accounts, categoryNames, onEdit, onDelete }) {
  const [period, setPeriod] = useState(currentMonth); // 'YYYY-MM' oppure 'all'
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [moreOpen, setMoreOpen] = useState(false);
  const [shown, setShown] = useState(PAGE);

  const setFilter = (key, value) => {
    setShown(PAGE);
    setFilters((f) => ({ ...f, [key]: value }));
  };
  const accountName = (id) => accounts.find((a) => a.id === id)?.name ?? '—';

  const inPeriod = (t) => period === ALL || t.date.slice(0, 7) === period;
  const periodTx = transactions.filter(inPeriod);
  const summary = totals(periodTx);
  const transfers = periodTx.filter((t) => t.type === TYPES.GIROCONTO);
  const transferTotal = Math.round(transfers.reduce((sum, t) => sum + t.amount, 0) * 100) / 100;

  const months = useMemo(
    () =>
      [...new Set([currentMonth(), period, ...transactions.map((t) => t.date.slice(0, 7))])].sort().reverse(),
    [transactions, period],
  );

  // Ordine: dal giorno più recente; a parità di giorno, nell'ordine in cui sono stati inseriti (il primo in alto)
  const ordered = useMemo(() => {
    const insertion = new Map(transactions.map((t, i) => [t.id, i]));
    return filterTransactions(transactions, filters)
      .filter((t) => period === ALL || t.date.slice(0, 7) === period)
      .sort((a, b) => (a.date === b.date ? insertion.get(a.id) - insertion.get(b.id) : a.date < b.date ? 1 : -1));
  }, [transactions, filters, period]);

  // Raggruppa per giorno, mantenendo l'ordine
  const visible = ordered.slice(0, shown);
  const groups = [];
  for (const t of visible) {
    const last = groups[groups.length - 1];
    if (last && last.date === t.date) last.items.push(t);
    else groups.push({ date: t.date, items: [t] });
  }

  const filtersActive = Object.values(filters).some(Boolean);

  return (
    <section className="card">
      <div className="mv-head">
        <h2>Movements</h2>
        <select
          aria-label="Period"
          value={period}
          onChange={(e) => {
            setPeriod(e.target.value);
            setShown(PAGE);
          }}
        >
          <option value={ALL}>All time</option>
          {months.map((m) => (
            <option key={m} value={m}>
              {monthLabel(m)}
            </option>
          ))}
        </select>
      </div>

      <div className="kpis">
        <div className="kpi">
          <span className="hint">Income</span>
          <strong className="pos">{formatEuro(summary.income)}</strong>
        </div>
        <div className="kpi">
          <span className="hint">Expenses</span>
          <strong className="neg">{formatEuro(summary.expenses)}</strong>
        </div>
        <div className="kpi">
          <span className="hint">Difference</span>
          <strong className={summary.net < 0 ? 'neg' : 'pos'}>{formatEuro(summary.net)}</strong>
        </div>
        <div className="kpi">
          <span className="hint">Transfers · {transfers.length}</span>
          <strong className="accent">{formatEuro(transferTotal)}</strong>
        </div>
      </div>

      <input
        type="search"
        className="mv-search"
        placeholder="Search description or category"
        aria-label="Search movements"
        value={filters.text}
        onChange={(e) => setFilter('text', e.target.value)}
      />

      <div className="filter-chips" role="group" aria-label="Type">
        {CHIPS.map((c) => (
          <button
            key={c.label}
            data-kind={c.kind}
            className={`chip-filter ${filters.type === c.type ? 'active' : ''}`.trim()}
            aria-pressed={filters.type === c.type}
            onClick={() => setFilter('type', c.type)}
          >
            {c.label}
          </button>
        ))}
        <button
          data-kind="more"
          className="chip-filter"
          aria-expanded={moreOpen}
          onClick={() => setMoreOpen((v) => !v)}
        >
          {moreOpen ? 'Fewer filters' : 'More filters'}
        </button>
      </div>

      {moreOpen && (
        <div className="filter-grid">
          <select
            aria-label="Filter by category"
            value={filters.category}
            onChange={(e) => setFilter('category', e.target.value)}
          >
            <option value="">All categories</option>
            {categoryNames.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by account"
            value={filters.accountId}
            onChange={(e) => setFilter('accountId', e.target.value)}
          >
            <option value="">All accounts</option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
          <label className="inline">
            From
            <input type="date" value={filters.from} onChange={(e) => setFilter('from', e.target.value)} />
          </label>
          <label className="inline">
            To
            <input type="date" value={filters.to} onChange={(e) => setFilter('to', e.target.value)} />
          </label>
        </div>
      )}

      {filtersActive && (
        <div className="actions">
          <button
            onClick={() => {
              setFilters(EMPTY_FILTERS);
              setShown(PAGE);
            }}
          >
            Clear filters
          </button>
        </div>
      )}

      {transactions.length === 0 ? (
        <p className="hint">No movements yet. Press “+ Add movement” to start.</p>
      ) : ordered.length === 0 ? (
        <p className="hint">No movements match these filters.</p>
      ) : (
        <>
          <p className="hint">
            Showing {visible.length} of {ordered.length} · {period === ALL ? 'all time' : monthLabel(period)}
          </p>

          {groups.map((g) => {
            const day = totals(g.items).net;
            return (
              <div key={g.date} className="day-group">
                <div className="day-head">
                  <span>{dayLabel(g.date)}</span>
                  <span className={day < 0 ? 'neg' : day > 0 ? 'pos' : 'hint'}>{day !== 0 && formatEuro(day)}</span>
                </div>
                <ul className="mv-list">
                  {g.items.map((t) => (
                    <MovementRow key={t.id} t={t} accountName={accountName} onEdit={onEdit} onDelete={onDelete} />
                  ))}
                </ul>
              </div>
            );
          })}

          {shown < ordered.length && (
            <div className="actions">
              <button onClick={() => setShown((n) => n + PAGE)}>
                Show {Math.min(PAGE, ordered.length - shown)} more
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

function MovementRow({ t, accountName, onEdit, onDelete }) {
  const kind = KIND[t.type];
  const transfer = kind === 'transfer';
  const sign = transfer ? '⇄ ' : kind === 'income' ? '+' : '−';
  return (
    <li className={`mv ${kind}`}>
      <span className="mv-bar" aria-hidden="true" />
      <div className="mv-main">
        <strong>
          {t.description}
          {t.recurringId && <span className="tag">recurring</span>}
          {(t.adjustment || t.description === 'Balance adjustment') && <span className="tag">pareggio</span>}
        </strong>
        <span className="hint">
          {transfer
            ? `Transfer · ${accountName(t.accountId)} → ${accountName(t.toAccountId)}`
            : `${t.category}${t.subcategory ? ` › ${t.subcategory}` : ''} · ${accountName(t.accountId)}`}
        </span>
      </div>
      <span className="mv-amount">
        {sign}
        {formatEuro(t.amount)}
      </span>
      <button className="icon" aria-label={`Edit ${t.description}`} onClick={() => onEdit(t.id)}>
        ✎
      </button>
      <button className="icon" aria-label={`Delete ${t.description}`} onClick={() => onDelete(t.id)}>
        ✕
      </button>
    </li>
  );
}
