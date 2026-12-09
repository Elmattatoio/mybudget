// Avvisi: budget superati e conti in negativo. Non compare nulla se non ci sono avvisi.
export default function Alerts({ alerts }) {
  if (alerts.length === 0) return null;
  return (
    <ul className="alerts">
      {alerts.map((a) => (
        <li key={a.text} className={a.level}>
          {a.text}
        </li>
      ))}
    </ul>
  );
}
