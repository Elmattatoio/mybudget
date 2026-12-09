import { useEffect, useRef } from 'react';

// Avviso con "Undo" dopo una cancellazione; sparisce da solo dopo qualche secondo
export default function UndoToast({ message, onUndo, onDismiss }) {
  const dismiss = useRef(onDismiss);
  dismiss.current = onDismiss;

  useEffect(() => {
    const id = setTimeout(() => dismiss.current(), 6000);
    return () => clearTimeout(id);
  }, []);

  return (
    <div className="toast" role="status">
      <span>{message}</span>
      <button onClick={onUndo}>Undo</button>
    </div>
  );
}
