import { useState } from 'react';
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { currentMonth, todayISO } from '../domain/dates.js';
import { formatEuro } from '../domain/format.js';
import { periodName, shiftKey, trendSeries } from '../domain/trend.js';

const LINES = [
  { id: 'income', label: 'Income', color: '#59a14f' },
  { id: 'expenses', label: 'Expenses', color: '#e15759' },
  { id: 'liquidity', label: 'Liquidity', color: '#2b6cb0' },
];

const COMPARE_COUNT = 3;

const compact = (v) => `${Math.round(v)} €`;

export default function TrendChart({ transactions, openingBalance, balanceDate }) {
  const [mode, setMode] = useState('mese');
  const [monthKey, setMonthKey] = useState(currentMonth);
  const [yearKey, setYearKey] = useState(() => todayISO().slice(0, 4));
  const [compare, setCompare] = useState([]); // offset dei periodi precedenti mostrati: 1, 2, 3
  const [visible, setVisible] = useState({ income: true, expenses: true, liquidity: true });

  const key = mode === 'mese' ? monthKey : yearKey;

  const changeMode = (next) => {
    setMode(next);
    setCompare([]);
  };

  const toggleCompare = (offset) =>
    setCompare((c) => (c.includes(offset) ? c.filter((o) => o !== offset) : [...c, offset]));

  const toggleLine = (id) => setVisible((v) => ({ ...v, [id]: !v[id] }));

  const main = trendSeries(transactions, { mode, key, openingBalance, balanceDate });
  const compared = compare.map((offset) => {
    const k = shiftKey(mode, key, offset);
    return { offset, key: k, series: trendSeries(transactions, { mode, key: k, openingBalance, balanceDate }) };
  });

  const length = Math.max(main.length, ...compared.map((c) => c.series.length));
  const rows = Array.from({ length }, (_, i) => {
    const row = {
      x: main[i]?.label ?? compared.find((c) => c.series[i])?.series[i].label,
      income: main[i]?.income ?? null,
      expenses: main[i]?.expenses ?? null,
      liquidity: main[i]?.liquidity ?? null,
    };
    for (const c of compared) {
      row[`income_${c.offset}`] = c.series[i]?.income ?? null;
      row[`expenses_${c.offset}`] = c.series[i]?.expenses ?? null;
    }
    return row;
  });

  // Ultimo valore disponibile del periodo scelto (oggi, o fine periodo se è passato)
  const last = [...main].reverse().find((p) => p.income !== null);

  return (
    <section className="card">
      <h2>{mode === 'mese' ? 'Trend for the month' : 'Trend for the year'}</h2>

      <div className="toolbar">
        <div className="segmented" role="group" aria-label="View">
          {[
            ['mese', 'Month'],
            ['anno', 'Year'],
          ].map(([id, label]) => (
            <button key={id} className={mode === id ? 'tab active' : 'tab'} onClick={() => changeMode(id)}>
              {label}
            </button>
          ))}
        </div>

        {mode === 'mese' ? (
          <label className="inline">
            Month
            <input type="month" value={monthKey} onChange={(e) => e.target.value && setMonthKey(e.target.value)} />
          </label>
        ) : (
          <label className="inline">
            Year
            <input
              type="number"
              min="1900"
              max="2100"
              value={yearKey}
              onChange={(e) => {
                const n = Number(e.target.value);
                if (n >= 1900 && n <= 2100) setYearKey(String(n));
              }}
            />
          </label>
        )}
      </div>

      <div className="toolbar">
        <span className="hint">Compare with:</span>
        {Array.from({ length: COMPARE_COUNT }, (_, i) => i + 1).map((offset) => (
          <label key={offset} className="inline check">
            <input type="checkbox" checked={compare.includes(offset)} onChange={() => toggleCompare(offset)} />
            {periodName(mode, shiftKey(mode, key, offset))}
          </label>
        ))}
      </div>

      <div className="toolbar">
        <span className="hint">Show:</span>
        {LINES.map((l) => (
          <label key={l.id} className="inline check">
            <input type="checkbox" checked={visible[l.id]} onChange={() => toggleLine(l.id)} />
            {l.label}
          </label>
        ))}
      </div>

      {last && (
        <p className="hint">
          Up to {mode === 'mese' ? `day ${last.label}` : last.label}: income {formatEuro(last.income)} · expenses{' '}
          {formatEuro(last.expenses)} · liquidity{' '}
          <span className={last.liquidity < 0 ? 'neg' : 'pos'}>{formatEuro(last.liquidity)}</span>
        </p>
      )}

      <div className="chart">
        <ResponsiveContainer width="100%" height={340}>
          <LineChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#ddd" />
            <XAxis dataKey="x" />
            <YAxis tickFormatter={compact} width={70} />
            <Tooltip formatter={(v) => formatEuro(v)} />
            <Legend />

            {LINES.filter((l) => visible[l.id]).map((l) => (
              <Line
                key={l.id}
                type="monotone"
                dataKey={l.id}
                name={`${l.label} · ${periodName(mode, key)}`}
                stroke={l.color}
                strokeWidth={l.id === 'liquidity' ? 3 : 2}
                dot={false}
              />
            ))}

            {compared.flatMap((c) =>
              LINES.filter((l) => l.id !== 'liquidity' && visible[l.id]).map((l) => (
                <Line
                  key={`${l.id}_${c.offset}`}
                  type="monotone"
                  dataKey={`${l.id}_${c.offset}`}
                  name={`${l.label} · ${periodName(mode, c.key)}`}
                  stroke={l.color}
                  strokeWidth={1.5}
                  strokeDasharray="5 4"
                  strokeOpacity={0.7}
                  dot={false}
                />
              )),
            )}
          </LineChart>
        </ResponsiveContainer>
      </div>

      <p className="hint">
        Liquidity starts from the opening balance and follows income and expenses. Dashed lines are the comparison
        periods; liquidity is shown only for the main period.
      </p>
    </section>
  );
}
