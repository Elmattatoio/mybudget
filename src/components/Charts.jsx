import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Sector,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatEuro, monthLabel } from '../domain/format.js';
import { expenseByCategory, inMonth, monthlySeries, totals } from '../domain/stats.js';
import { compareCategories } from '../domain/compare.js';
import { shiftKey } from '../domain/trend.js';
import { CATEGORY_HUES, HATCH_IDS, styleSlices } from '../domain/palette.js';
import { NO_SUBCATEGORY, TYPES } from '../domain/categories.js';
import BalanceOnDate from './BalanceOnDate.jsx';
import CategoryColors from './CategoryColors.jsx';

const PREVIOUS_MONTH = '#9c9c9c';
const LAST_YEAR = '#d4d4d4';
const compact = (v) => `${Math.round(v)} €`;
const percent = (value, total) => (total > 0 ? Math.round((value / total) * 100) : 0);

export default function Charts({
  transactions,
  month,
  expenseCategories,
  categoryColors,
  onSetCategoryColor,
  subcategories = {},
  accounts,
  balanceDate,
}) {
  const monthTx = inMonth(transactions, month);
  const monthTotals = totals(monthTx);
  const slices = styleSlices(expenseByCategory(monthTx), expenseCategories, categoryColors);
  const series = monthlySeries(transactions);

  return (
    <>
      <div className="kpis">
        <div className="kpi">
          <span className="hint">Income · {monthLabel(month)}</span>
          <strong className="pos">{formatEuro(monthTotals.income)}</strong>
        </div>
        <div className="kpi">
          <span className="hint">Expenses · {monthLabel(month)}</span>
          <strong className="neg">{formatEuro(monthTotals.expenses)}</strong>
        </div>
        <div className="kpi">
          <span className="hint">Difference · {monthLabel(month)}</span>
          <strong className={monthTotals.net < 0 ? 'neg' : 'pos'}>{formatEuro(monthTotals.net)}</strong>
        </div>
      </div>

      <BalanceOnDate transactions={transactions} accounts={accounts} balanceDate={balanceDate} />

      <section className="card">
        <h2>Where your money went · {monthLabel(month)}</h2>
        {slices.length === 0 ? (
          <p className="hint">No expenses this month.</p>
        ) : (
          <ExpenseDonut slices={slices} total={monthTotals.expenses} month={month} />
        )}
      </section>

      <CategoryColors names={expenseCategories} colors={categoryColors} onSet={onSetCategoryColor} />

      <SubcategoryCard
        transactions={transactions}
        month={month}
        expenseCategories={expenseCategories}
        subcategories={subcategories}
      />

      <CategoryBars transactions={transactions} expenseCategories={expenseCategories} month={month} />

      <section className="card">
        <h2>Income, expenses and difference over time</h2>
        {series.length === 0 ? (
          <p className="hint">No movements to show.</p>
        ) : (
          <div className="chart">
            <ResponsiveContainer width="100%" height={320}>
              <ComposedChart data={series} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                <CartesianGrid vertical={false} stroke="#e7e7e7" />
                <XAxis dataKey="label" stroke="#c2c2c2" tick={{ fill: '#666666', fontSize: 12 }} />
                <YAxis tickFormatter={compact} width={70} stroke="#c2c2c2" tick={{ fill: '#666666', fontSize: 12 }} />
                <Tooltip formatter={(v) => formatEuro(v)} />
                <Legend />
                <Bar dataKey="income" name="Income" fill={CATEGORY_HUES[5]} radius={[4, 4, 0, 0]} />
                <Bar dataKey="expenses" name="Expenses" fill={CATEGORY_HUES[7]} radius={[4, 4, 0, 0]} />
                <Line type="monotone" dataKey="net" name="Difference" stroke="#191919" strokeWidth={2} dot={{ r: 4 }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>
    </>
  );
}

// Ciambella: il totale al centro, al passaggio su una fetta (o una riga) il suo importo e la sua quota
function ExpenseDonut({ slices, total, month, title = 'Total expenses' }) {
  const [active, setActive] = useState(-1);
  const hovered = active >= 0 ? slices[active] : null;

  const highlight = (i) => setActive(i);
  const clear = () => setActive(-1);

  return (
    <div className="donut">
      {/* Texture a righe per le categorie dalla nona in poi (e per "Other categories") */}
      <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
        <defs>
          {HATCH_IDS.map((h) => (
            <pattern key={h.id} id={h.id} patternUnits="userSpaceOnUse" width="6" height="6" patternTransform="rotate(45)">
              <rect width="6" height="6" fill="#ffffff" />
              <rect width="3" height="6" fill={h.color} />
            </pattern>
          ))}
        </defs>
      </svg>
      <div className="donut-chart">
        <ResponsiveContainer width="100%" height={280}>
          <PieChart>
            <Pie
              data={slices}
              dataKey="value"
              nameKey="name"
              innerRadius={82}
              outerRadius={120}
              startAngle={90}
              endAngle={-270}
              stroke="none"
              isAnimationActive={false}
              activeIndex={active}
              activeShape={(p) => <Sector {...p} outerRadius={p.outerRadius + 8} />}
              onMouseEnter={(_, i) => highlight(i)}
              onMouseLeave={clear}
            >
              {slices.map((s) => (
                // Anello della superficie tra una fetta e l'altra: separa le fette senza bordi colorati
                <Cell key={s.name} fill={s.fill} stroke="#ffffff" strokeWidth={2} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="donut-center" aria-live="polite">
          <span className="hint">{hovered ? hovered.name : title}</span>
          <strong>{formatEuro(hovered ? hovered.value : total)}</strong>
          <span className="hint">
            {hovered ? `${percent(hovered.value, total)}% of expenses` : monthLabel(month)}
          </span>
        </div>
      </div>

      <ul className="legend-list">
        {slices.map((s, i) => {
          const share = percent(s.value, total);
          return (
            <li
              key={s.name}
              className={`${active === i ? 'is-active' : ''} ${active >= 0 && active !== i ? 'is-dimmed' : ''}`.trim()}
              onMouseEnter={() => highlight(i)}
              onMouseLeave={clear}
            >
              <span className="swatch" style={{ background: s.swatch }} />
              <span className="legend-name">{s.name}</span>
              <span className="legend-amount">{formatEuro(s.value)}</span>
              <span className="legend-share">{share}%</span>
              <span className="share-bar" aria-hidden="true">
                <span style={{ width: `${share}%`, background: s.swatch }} />
              </span>
              {s.parts.length > 1 && (
                <ul className="legend-sub">
                  {s.parts.map((p) => (
                    <li key={p.name}>
                      <span className="legend-name">{p.name}</span>
                      <span className="legend-amount">{formatEuro(p.value)}</span>
                      <span className="legend-share">{percent(p.value, total)}%</span>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// Dentro una categoria: la ciambella delle sue sottocategorie nel mese scelto
function SubcategoryCard({ transactions, month, expenseCategories, subcategories }) {
  const withSubs = expenseCategories.filter((c) => (subcategories[c] ?? []).length > 0);
  const [picked, setPicked] = useState('');

  if (withSubs.length === 0) {
    return (
      <section className="card">
        <h2>Inside a category</h2>
        <p className="hint">
          Give a category subcategories in Movements → Manage categories → Subcategories. They will appear here.
        </p>
      </section>
    );
  }

  const category = withSubs.includes(picked) ? picked : withSubs[0];
  const names = [...subcategories[category], NO_SUBCATEGORY];
  const sums = new Map();
  for (const t of inMonth(transactions, month)) {
    if (t.type !== TYPES.USCITA || t.category !== category) continue;
    const key = t.subcategory ?? NO_SUBCATEGORY;
    sums.set(key, (sums.get(key) ?? 0) + t.amount);
  }
  const rows = [...sums].map(([name, value]) => ({ name, value: Math.round(value * 100) / 100 })).sort((a, b) => b.value - a.value);
  const slices = styleSlices(rows, names);
  const total = Math.round(rows.reduce((s, r) => s + r.value, 0) * 100) / 100;

  return (
    <section className="card">
      <div className="mv-head">
        <h2>Inside {category} · {monthLabel(month)}</h2>
        <select aria-label="Category" value={category} onChange={(e) => setPicked(e.target.value)}>
          {withSubs.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>
      {slices.length === 0 ? (
        <p className="hint">No {category} expenses this month.</p>
      ) : (
        <ExpenseDonut slices={slices} total={total} month={month} title={category} />
      )}
    </section>
  );
}

// Confronto per categoria: questo mese, il mese precedente e lo stesso mese dell'anno scorso
function CategoryBars({ transactions, expenseCategories, month }) {
  const previous = shiftKey('mese', month, 1);
  const lastYear = `${Number(month.slice(0, 4)) - 1}${month.slice(4)}`;
  const rows = compareCategories(transactions, expenseCategories, month)
    .filter((r) => r.thisMonth > 0 || r.previousMonth > 0 || r.lastYear > 0)
    .sort((a, b) => b.thisMonth - a.thisMonth || b.previousMonth - a.previousMonth);

  return (
    <section className="card">
      <h2>Compare by category</h2>
      {rows.length === 0 ? (
        <p className="hint">No expenses in these months to compare.</p>
      ) : (
        <div className="chart">
          <ResponsiveContainer width="100%" height={Math.max(220, rows.length * 44 + 60)}>
            <BarChart data={rows} layout="vertical" margin={{ top: 4, right: 16, bottom: 0, left: 8 }} barCategoryGap="22%">
              <CartesianGrid horizontal={false} stroke="#e7e7e7" />
              <XAxis type="number" tickFormatter={compact} stroke="#c2c2c2" tick={{ fill: '#666666', fontSize: 12 }} />
              <YAxis
                type="category"
                dataKey="category"
                width={120}
                stroke="#c2c2c2"
                tick={{ fill: '#191919', fontSize: 13 }}
              />
              <Tooltip formatter={(v) => formatEuro(v)} />
              <Legend />
              <Bar dataKey="thisMonth" name={monthLabel(month)} fill={CATEGORY_HUES[0]} barSize={12} radius={[0, 4, 4, 0]} />
              <Bar dataKey="previousMonth" name={monthLabel(previous)} fill={PREVIOUS_MONTH} barSize={12} radius={[0, 4, 4, 0]} />
              <Bar dataKey="lastYear" name={monthLabel(lastYear)} fill={LAST_YEAR} barSize={12} radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
