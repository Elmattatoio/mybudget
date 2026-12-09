import { defaultColorOf, isHex } from '../domain/palette.js';

// Colore di ogni categoria di spesa: scelto da te, oppure quello automatico
export default function CategoryColors({ names, colors, onSet }) {
  return (
    <details className="card color-picker">
      <summary>
        <strong>Category colors</strong>
        <span className="hint"> · choose the color of each category</span>
      </summary>

      <ul className="color-list">
        {names.map((name) => {
          const custom = isHex(colors[name]);
          const value = custom ? colors[name] : defaultColorOf(name, names);
          return (
            <li key={name}>
              <label className="inline check">
                <input
                  type="color"
                  value={value}
                  aria-label={`Color for ${name}`}
                  onChange={(e) => onSet(name, e.target.value)}
                />
                {name}
              </label>
              {custom && (
                <button className="icon" onClick={() => onSet(name, null)}>
                  Reset
                </button>
              )}
            </li>
          );
        })}
      </ul>

      <p className="hint">
        Colors are kept with your data. Two categories with similar colors are hard to tell apart in the pie chart: pick
        distinct ones.
      </p>
    </details>
  );
}
