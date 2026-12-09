// Versioni precedenti dei dati: una al giorno, le ultime 14. Si possono ripristinare senza perdere le altre.
export default function SnapshotsCard({ snapshots, onSaveNow, onRestore }) {
  const restore = (snapshot) => {
    if (window.confirm(`Restore the data saved on ${new Date(snapshot.at).toLocaleString()}? Current data will be replaced.`)) {
      onRestore(snapshot);
    }
  };

  return (
    <section className="card">
      <h2>Version history</h2>
      <p className="hint">
        A snapshot is taken automatically once a day, and you can take one now. The last 14 are kept, so going back is
        always possible.
      </p>
      <div className="actions">
        <button onClick={onSaveNow}>Save a version now</button>
      </div>

      {snapshots.length === 0 ? (
        <p className="hint">No versions yet.</p>
      ) : (
        <ul className="list">
          {snapshots.map((s) => (
            <li key={s.at} className="row">
              <div className="row-main">
                <strong>{new Date(s.at).toLocaleString()}</strong>
                <span className="hint">{s.movements} movements</span>
              </div>
              <button onClick={() => restore(s)}>Restore</button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
