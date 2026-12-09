import { useState } from 'react';
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatEuro, monthLabel } from '../domain/format.js';
import { categorySeries, compareCategories, monthsEndingAt, topCategories } from '../domain/compare.js';
import { styleOf } from '../domain/palette.js';

const RANGES = [3, 6, 12];

// Confronto delle spese per categoria: si isolano solo le categorie scelte, nel grafico e nella tabella
export default function CategoryCompare({ transactions, categoryNames, categoryColors = {}, month }) {
  const [range, setRange] = useState(6);
  const [selected, setSelected] = useState([]); // vuoto = le 3 categorie più spese del periodo

  const months = monthsEndingAt(month, range);
  const active = selected.length > 0 ? selected : topCategories(transactions, categoryNames, months, 3);

  const toggle = (category) =>
    setSelected((list) => {
      const current = list.length > 0 ? list : active;
      return current.includes(category) ? current.filter((c) => c !== category) : [...current, category];
    });

  const rows = categorySeries(transactions, active, months).map((r) => ({ ...r, month: monthLabel(r.month) }));
  const table = compareCategories(transactions, active, month);

  return (
    <section className="card">
      <h2>Compare categories · {monthLabel(month)}</h2>

      <div className="toolbar">
        <span className="hint">Show only:</span>
        <div className="segmented" role="group" aria-label="Period">
          {RANGES.map((n) => (
            <button key={n} className={range === n ? 'tab active' : 'tab'} onClick={() => setRange(n)}>
              {n} months
            </button>
          ))}
        </div>
        <button onClick={() => setSelected([])}>Reset to top 3</button>
      </div>

      <div className="chips-check">
        {categoryNames.map((c) => (
          <label key={c} className="inline check">
            <input type="checkbox" checked={active.includes(c)} onChange={() => toggle(c)} />
            <span className="swatch" style={{ background: styleOf(c, categoryNames, categoryColors).swatch }} aria-hidden="true" />
            {c}
          </label>
        ))}
      </div>

      {active.length === 0 ? (
        <p className="hint">No spending in these months. Pick a category to compare.</p>
      ) : (
        <>
          <div className="chart">
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ddd" />
                <XAxis dataKey="month" />
                <YAxis tickFormatter={(v) => `${Math.round(v)} €`} width={70} />
                <Tooltip formatter={(v) => formatEuro(v)} />
                <Legend />
                {active.map((c) => (
                  <Line
                    key={c}
                    type="monotone"
                    dataKey={c}
                    stroke={styleOf(c, categoryNames, categoryColors).stroke}
                    strokeDasharray={styleOf(c, categoryNames, categoryColors).dash}
                    strokeWidth={2}
                    dot={{ r: 4 }}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="table-wrap">
            <table className="compare-table">
              <thead>
                <tr>
                  <th>Category</th>
                  <th className="num">This month</th>
                  <th className="num">Last month</th>
                  <th className="num">Same month last year</th>
                  <th className="num">vs last month</th>
                </tr>
              </thead>
              <tbody>
                {table.map((r) => (
                  <tr key={r.category}>
                    <td>{r.category}</td>
                    <td className="num">{formatEuro(r.thisMonth)}</td>
                    <td className="num">{formatEuro(r.previousMonth)}</td>
                    <td className="num">{formatEuro(r.lastYear)}</td>
                    <td className={`num ${r.change === null ? '' : r.change > 0 ? 'neg' : 'pos'}`}>
                      {r.change === null ? '—' : `${r.change > 0 ? '+' : ''}${r.change}%`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
