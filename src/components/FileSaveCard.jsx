// Salvataggio automatico su un file del PC: non serve fare backup a mano
export default function FileSaveCard({ fileSave }) {
  const { supported, status, connect, reconnect, disconnect, handle } = fileSave;

  return (
    <section className="card">
      <h2>Automatic save to a file</h2>
      <p className="hint">
        Every change is saved to a file on your computer, so you don't need to export a backup. The file always holds
        your complete current data, and it is replaced with the new version each time (the snapshots below keep older
        versions). Works in Chrome and Edge.
      </p>

      {!supported && <p className="error">This browser cannot save to a file. Use Chrome or Edge, or export backups by hand.</p>}

      {supported && (
        <>
          {status.text && (
            <p className={status.kind === 'error' || status.kind === 'needs-permission' ? 'error' : 'pos'}>{status.text}</p>
          )}
          <div className="actions">
            {!handle && <button className="primary" onClick={connect}>Choose save file</button>}
            {handle && status.kind === 'needs-permission' && <button className="primary" onClick={reconnect}>Reconnect</button>}
            {handle && status.kind === 'error' && <button onClick={reconnect}>Try again</button>}
            {handle && <button onClick={connect}>Choose another file</button>}
            {handle && <button onClick={disconnect}>Stop auto-save</button>}
          </div>
        </>
      )}
    </section>
  );
}
