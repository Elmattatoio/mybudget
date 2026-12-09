import { useEffect, useState } from 'react';
import TransactionForm from './components/TransactionForm.jsx';
import TransactionList from './components/TransactionList.jsx';
import BudgetPanel from './components/BudgetPanel.jsx';
import Charts from './components/Charts.jsx';
import TrendChart from './components/TrendChart.jsx';
import LiquidityBar from './components/LiquidityBar.jsx';
import CategoriesPanel from './components/CategoriesPanel.jsx';
import BackupPanel from './components/BackupPanel.jsx';
import Alerts from './components/Alerts.jsx';
import UndoToast from './components/UndoToast.jsx';
import RecurringPanel from './components/RecurringPanel.jsx';
import GoalsPanel from './components/GoalsPanel.jsx';
import { accountBalances, totalCash, totalOpening } from './domain/accounts.js';
import { allCategories, TYPES } from './domain/categories.js';
import { currentMonth, todayISO } from './domain/dates.js';
import { applyRecurring, plannedThisMonth } from './domain/recurring.js';
import { budgetAlerts, reconcileTransaction } from './domain/planning.js';
import { buildSavingsPlan, totalSafes } from './domain/savingsPlan.js';
import SavingsPlanPanel from './components/SavingsPlanPanel.jsx';
import { loadSnapshots, loadState, normalizeState, saveSnapshots, saveState } from './storage.js';
import { addSnapshot, shouldSnapshot } from './domain/snapshots.js';
import { useFileSave } from './hooks/useFileSave.js';
import FileSaveCard from './components/FileSaveCard.jsx';
import SnapshotsCard from './components/SnapshotsCard.jsx';
import CategoryCompare from './components/CategoryCompare.jsx';

const TABS = [
  ['movimenti', 'Movements'],
  ['budget', 'Budget'],
  ['piano', 'Plan'],
  ['grafici', 'Charts'],
  ['dati', 'Backup'],
];

const newId = () =>
  crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;

export default function App() {
  const [state, setState] = useState(loadState);
  const [tab, setTab] = useState('movimenti');
  const [month, setMonth] = useState(currentMonth);
  const [showCategories, setShowCategories] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false); // il modulo di inserimento è nascosto finché non serve
  const [undo, setUndo] = useState(null); // ultimo movimento cancellato, ripristinabile

  useEffect(() => {
    saveState(state);
  }, [state]);

  // Versioni precedenti: una al giorno (mai per uno stato vuoto), le ultime 14
  const [snapshots, setSnapshots] = useState(loadSnapshots);
  const fileSave = useFileSave(state);

  useEffect(() => {
    const now = Date.now();
    setSnapshots((list) => (state.transactions.length > 0 && shouldSnapshot(list, now) ? addSnapshot(list, state, now) : list));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    saveSnapshots(snapshots);
  }, [snapshots]);

  const saveSnapshotNow = () => setSnapshots((list) => addSnapshot(list, state, Date.now()));
  const restoreSnapshot = (snapshot) => setState(normalizeState(snapshot.state));

  // Aggiunge le ricorrenti scadute (all'avvio e ogni volta che cambiano le regole)
  useEffect(() => {
    setState((s) => applyRecurring(s, todayISO()));
  }, [state.recurring]);

  const addTransaction = (data) =>
    setState((s) => ({ ...s, transactions: [...s.transactions, { id: newId(), ...data }] }));

  const deleteTransaction = (id) => {
    const index = state.transactions.findIndex((t) => t.id === id);
    if (index < 0) return;
    const transaction = state.transactions[index];
    setState((s) => ({ ...s, transactions: s.transactions.filter((t) => t.id !== id) }));
    if (editingId === id) setEditingId(null);
    setUndo({ transaction, index, at: Date.now() });
  };

  // Il movimento ripristinato torna nella sua posizione di inserimento, così l'ordine del giorno non cambia
  const undoDelete = () => {
    if (!undo) return;
    setState((s) => {
      const list = [...s.transactions];
      list.splice(Math.min(undo.index, list.length), 0, undo.transaction);
      return { ...s, transactions: list };
    });
    setUndo(null);
  };

  // Sostituisce i campi del movimento, mantenendone id
  const saveTransaction = (id, data) => {
    setState((s) => ({
      ...s,
      transactions: s.transactions.map((t) => (t.id === id ? { ...t, ...data, id } : t)),
    }));
    setEditingId(null);
  };

  const editingTransaction = state.transactions.find((t) => t.id === editingId) ?? null;

  const setBudget = (category, limit) =>
    setState((s) => {
      const budgets = { ...s.budgets };
      if (limit === null) delete budgets[category];
      else budgets[category] = limit;
      return { ...s, budgets };
    });

  const addCategory = (type, name) =>
    setState((s) => ({
      ...s,
      customCategories: { ...s.customCategories, [type]: [...s.customCategories[type], name] },
    }));

  // Elimina la categoria e l'eventuale budget collegato
  const removeCategory = (type, name) =>
    setState((s) => {
      const budgets = { ...s.budgets };
      delete budgets[name];
      const categoryColors = { ...s.categoryColors };
      delete categoryColors[name];
      const subcategories = { ...s.subcategories };
      delete subcategories[name];
      return {
        ...s,
        budgets,
        categoryColors,
        subcategories,
        customCategories: {
          ...s.customCategories,
          [type]: s.customCategories[type].filter((c) => c !== name),
        },
      };
    });

  // Sottocategorie scritte a mano dentro una categoria
  const addSubcategory = (category, name) =>
    setState((s) => ({
      ...s,
      subcategories: { ...s.subcategories, [category]: [...(s.subcategories[category] ?? []), name] },
    }));

  // Eliminando una sottocategoria, i movimenti che la usavano restano nella categoria senza sottocategoria
  const removeSubcategory = (category, name) =>
    setState((s) => {
      const subcategories = { ...s.subcategories };
      const rest = (subcategories[category] ?? []).filter((x) => x !== name);
      if (rest.length > 0) subcategories[category] = rest;
      else delete subcategories[category];
      return {
        ...s,
        subcategories,
        transactions: s.transactions.map((t) =>
          t.category === category && t.subcategory === name ? { ...t, subcategory: null } : t,
        ),
      };
    });

  // Colore scelto per una categoria; null lo rimette automatico
  const setCategoryColor = (name, color) =>
    setState((s) => {
      const categoryColors = { ...s.categoryColors };
      if (color === null) delete categoryColors[name];
      else categoryColors[name] = color;
      return { ...s, categoryColors };
    });

  const updateAccount = (id, patch) =>
    setState((s) => ({
      ...s,
      accounts: s.accounts.map((a) => (a.id === id ? { ...a, ...patch } : a)),
    }));

  const setBalanceDate = (balanceDate) => setState((s) => ({ ...s, balanceDate }));

  // Crea la rettifica che allinea il saldo calcolato a quello reale
  const reconcile = (accountId, realBalance) => {
    const currentBalance = balances.find((b) => b.id === accountId)?.cash ?? 0;
    const adjustment = reconcileTransaction({ accountId, currentBalance, realBalance, today: todayISO() });
    if (adjustment) addTransaction(adjustment);
  };

  const addRecurring = (rule) => setState((s) => ({ ...s, recurring: [...s.recurring, rule] }));
  const removeRecurring = (id) => setState((s) => ({ ...s, recurring: s.recurring.filter((r) => r.id !== id) }));

  const addGoal = (goal) => setState((s) => ({ ...s, goals: [...s.goals, goal] }));
  const updateGoal = (id, patch) =>
    setState((s) => ({ ...s, goals: s.goals.map((g) => (g.id === id ? { ...g, ...patch } : g)) }));
  const removeGoal = (id) => setState((s) => ({ ...s, goals: s.goals.filter((g) => g.id !== id) }));

  const importMovements = (items) => setState((s) => ({ ...s, transactions: [...s.transactions, ...items] }));

  const setSavingsPlan = (patch) => setState((s) => ({ ...s, savingsPlan: { ...s.savingsPlan, ...patch } }));

  const addSafe = (safe) =>
    setState((s) => ({ ...s, savingsPlan: { ...s.savingsPlan, safes: [...s.savingsPlan.safes, safe] } }));
  const removeSafe = (id) =>
    setState((s) => ({ ...s, savingsPlan: { ...s.savingsPlan, safes: s.savingsPlan.safes.filter((x) => x.id !== id) } }));

  // Ricalcolati a ogni render: cambiano subito dopo ogni inserimento, eliminazione o modifica di un conto
  const balances = accountBalances(state.transactions, state.accounts, state.balanceDate);
  const total = totalCash(balances);

  // Predefinite + personalizzate, per tipo
  const categories = {
    [TYPES.ENTRATA]: allCategories(TYPES.ENTRATA, state.customCategories),
    [TYPES.USCITA]: allCategories(TYPES.USCITA, state.customCategories),
  };
  const categoryNames = [...new Set([...categories[TYPES.ENTRATA], ...categories[TYPES.USCITA]])];

  // Panoramica: quanto spendere, previsione a fine mese, avvisi
  const today = todayISO();
  const planned = plannedThisMonth(state.recurring, today);
  // Il denaro in cassaforte non è utilizzabile: tutte le previsioni partono dal denaro utilizzabile
  const reservedTotal = totalSafes(state.savingsPlan.safes);
  const usableNow = Math.round((total - reservedTotal) * 100) / 100;
  // Budget = denaro utilizzabile − spese fisse ancora da pagare
  const plan = buildSavingsPlan({
    balance: total,
    reserved: reservedTotal,
    fixedToCome: planned.expenses,
  });

  const alerts = [
    ...budgetAlerts(state.transactions, state.budgets, today.slice(0, 7)),
    ...balances.filter((b) => b.cash < 0).map((b) => ({ level: 'danger', text: `${b.name} is negative` })),
  ];

  return (
    <main>
      <LiquidityBar
        accounts={state.accounts}
        balances={balances}
        total={usableNow}
        reserved={reservedTotal}
        balanceDate={state.balanceDate}
        onUpdateAccount={updateAccount}
        onSetBalanceDate={setBalanceDate}
        onReconcile={reconcile}
      />

      <header className="top">
        <h1>MyBudget</h1>
        <nav>
          {TABS.map(([id, label]) => (
            <button key={id} className={tab === id ? 'tab active' : 'tab'} onClick={() => setTab(id)}>
              {label}
            </button>
          ))}
        </nav>
      </header>

      {(tab === 'budget' || tab === 'grafici') && (
        <label className="month-picker">
          Month
          <input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} />
        </label>
      )}

      {tab === 'movimenti' && (
        <>
          <Alerts alerts={alerts} />

          <div className="actions">
            <button className="primary" onClick={() => setShowForm((v) => !v)}>
              {showForm ? 'Hide form' : '+ Add movement'}
            </button>
            <button onClick={() => setShowCategories((v) => !v)}>
              {showCategories ? 'Hide categories' : 'Manage categories'}
            </button>
          </div>
          {showCategories && (
            <CategoriesPanel
              custom={state.customCategories}
              transactions={state.transactions}
              subcategories={state.subcategories}
              onAdd={addCategory}
              onRemove={removeCategory}
              onAddSubcategory={addSubcategory}
              onRemoveSubcategory={removeSubcategory}
            />
          )}
          {(showForm || editingTransaction) && (
            <TransactionForm
              key={editingTransaction?.id ?? 'new'}
              accounts={state.accounts}
              categories={categories}
              subcategories={state.subcategories}
              editing={editingTransaction}
              onAdd={addTransaction}
              onSave={saveTransaction}
              onCancel={() => setEditingId(null)}
            />
          )}
          <TransactionList
            transactions={state.transactions}
            accounts={state.accounts}
            categoryNames={categoryNames}
            onEdit={(id) => {
              setEditingId(id);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onDelete={deleteTransaction}
          />
        </>
      )}

      {tab === 'budget' && (
        <BudgetPanel
          transactions={state.transactions}
          budgets={state.budgets}
          expenseCategories={categories[TYPES.USCITA]}
          month={month}
          onSetBudget={setBudget}
        />
      )}

      {tab === 'piano' && (
        <>
          <SavingsPlanPanel
            plan={plan}
            settings={state.savingsPlan}
            onAddSafe={addSafe}
            onRemoveSafe={removeSafe}
          />
          <RecurringPanel
            rules={state.recurring}
            accounts={state.accounts}
            categories={categories}
            today={today}
            onAdd={addRecurring}
            onRemove={removeRecurring}
          />
          <GoalsPanel goals={state.goals} today={today} onAdd={addGoal} onUpdate={updateGoal} onRemove={removeGoal} />
        </>
      )}

      {tab === 'grafici' && (
        <>
          <TrendChart
            transactions={state.transactions}
            openingBalance={totalOpening(state.accounts)}
            balanceDate={state.balanceDate}
          />
          <CategoryCompare
            transactions={state.transactions}
            categoryNames={categories[TYPES.USCITA]}
            categoryColors={state.categoryColors}
            month={month}
          />
          <Charts
            transactions={state.transactions}
            month={month}
            expenseCategories={categories[TYPES.USCITA]}
            categoryColors={state.categoryColors}
            onSetCategoryColor={setCategoryColor}
            subcategories={state.subcategories}
            accounts={state.accounts}
            balanceDate={state.balanceDate}
          />
        </>
      )}

      {tab === 'dati' && (
        <>
          <FileSaveCard fileSave={fileSave} />
          <SnapshotsCard snapshots={snapshots} onSaveNow={saveSnapshotNow} onRestore={restoreSnapshot} />
          <BackupPanel
            state={state}
            categories={categories}
            onRestore={setState}
            onImportMovements={importMovements}
          />
        </>
      )}

      {undo && (
        <UndoToast
          key={undo.at}
          message={`Deleted "${undo.transaction.description}"`}
          onUndo={undoDelete}
          onDismiss={() => setUndo(null)}
        />
      )}
    </main>
  );
}
