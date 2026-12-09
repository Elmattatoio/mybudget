import { useRef, useState } from 'react';
import { todayISO } from '../domain/dates.js';
import { mapCsv, parseCsv } from '../domain/csv.js';
import { backupFileName, normalizeState, serializeBackup } from '../storage.js';

const newId = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`;

// Esporta e reimporta i dati in un file, e importa i movimenti da un CSV della banca
export default function BackupPanel({ state, categories, onRestore, onImportMovements }) {
  const fileInput = useRef(null);
  const csvInput = useRef(null);
  const [message, setMessage] = useState({ kind: '', text: '' });
  const [csv, setCsv] = useState(null); // { rows, accountId }

  const exportFile = () => {
    const blob = new Blob([serializeBackup(state)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = backupFileName();
    link.click();
    URL.revokeObjectURL(url);
    setMessage({ kind: 'ok', text: 'Backup downloaded.' });
  };

  const importFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // permette di riselezionare lo stesso file
    if (!file) return;

    let parsed;
    try {
      parsed = JSON.parse(await file.text());
    } catch {
      parsed = null;
    }
    if (!parsed || parsed.app !== 'MyBudget' || !Array.isArray(parsed.transactions)) {
      setMessage({ kind: 'error', text: 'This file is not a valid MyBudget backup.' });
      return;
    }
    if (!window.confirm('Replace all current data with this backup? This cannot be undone.')) return;

    const restored = normalizeState(parsed);
    onRestore(restored);
    setMessage({ kind: 'ok', text: `Backup imported: ${restored.transactions.length} movements.` });
  };

  const loadCsv = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setMessage({ kind: '', text: '' });
    setCsv({ rows: parseCsv(await file.text()), accountId: 'cash' });
  };

  // Anteprima ricalcolata ogni volta che cambia il conto scelto
  const preview = csv
    ? mapCsv(csv.rows, { accountId: csv.accountId, categories, existing: state.transactions, today: todayISO() })
    : null;

  const importPreview = () => {
    onImportMovements(preview.items.map((item) => ({ id: newId(), ...item })));
    setMessage({ kind: 'ok', text: `Imported ${preview.items.length} movements from the CSV.` });
    setCsv(null);
  };

  return (
    <>
      <section className="card">
        <h2>Backup & data</h2>
        <p className="hint">
          Your data is saved only in this browser. Export a file to keep a copy, or to move your data to another
          computer or browser.
        </p>

        <div className="actions">
          <button className="primary" onClick={exportFile}>
            Export backup
          </button>
          <button onClick={() => fileInput.current?.click()}>Import backup</button>
          <input ref={fileInput} type="file" accept="application/json,.json" hidden onChange={importFile} />
        </div>

        {message.text && <p className={message.kind === 'error' ? 'error' : 'pos'}>{message.text}</p>}
      </section>

      <section className="card">
        <h2>Import bank CSV</h2>
        <p className="hint">
          Export a CSV from your bank and choose it here. Needs columns for Date, Description and Amount (and optionally
          Category). Negative amounts become expenses, positive ones become income. Movements already in the app are
          skipped.
        </p>

        <div className="actions">
          <button onClick={() => csvInput.current?.click()}>Choose CSV file</button>
          <input ref={csvInput} type="file" accept=".csv,text/csv" hidden onChange={loadCsv} />
        </div>

        {preview && (
          <div className="csv-preview">
            {preview.error ? (
              <p className="error">{preview.error}</p>
            ) : (
              <>
                <label className="inline">
                  Import into account
                  <select value={csv.accountId} onChange={(e) => setCsv({ ...csv, accountId: e.target.value })}>
                    {state.accounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </label>
                <p className="hint">
                  {preview.items.length} movements ready · {preview.skipped} already present (skipped) ·{' '}
                  {preview.errors.length} rows with errors
                </p>
                {preview.errors.length > 0 && (
                  <ul className="alerts">
                    {preview.errors.slice(0, 5).map((err) => (
                      <li key={err} className="warn">
                        {err}
                      </li>
                    ))}
                  </ul>
                )}
                <div className="actions">
                  <button className="primary" disabled={preview.items.length === 0} onClick={importPreview}>
                    Import {preview.items.length} movements
                  </button>
                  <button onClick={() => setCsv(null)}>Cancel</button>
                </div>
              </>
            )}
          </div>
        )}
      </section>
    </>
  );
}
