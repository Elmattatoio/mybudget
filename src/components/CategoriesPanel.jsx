import { useState } from 'react';
import {
  CATEGORIES,
  TYPE_LABELS,
  TYPES,
  MAX_CATEGORY_NAME,
  MAX_SUBCATEGORY_NAME,
  categoryNameError,
  cleanCategoryName,
  subcategoryNameError,
} from '../domain/categories.js';

export default function CategoriesPanel({
  custom,
  transactions,
  subcategories,
  onAdd,
  onRemove,
  onAddSubcategory,
  onRemoveSubcategory,
}) {
  return (
    <section className="card">
      <h2>Categories</h2>
      <p className="hint">
        Built-in categories cannot be deleted. You can add your own, and give any category subcategories written by hand.
      </p>
      <div className="grid">
        {[TYPES.ENTRATA, TYPES.USCITA].map((type) => (
          <CategoryList
            key={type}
            type={type}
            custom={custom[type]}
            transactions={transactions}
            subcategories={subcategories}
            onAdd={onAdd}
            onRemove={onRemove}
            onAddSubcategory={onAddSubcategory}
            onRemoveSubcategory={onRemoveSubcategory}
          />
        ))}
      </div>
    </section>
  );
}

function CategoryList({
  type,
  custom,
  transactions,
  subcategories,
  onAdd,
  onRemove,
  onAddSubcategory,
  onRemoveSubcategory,
}) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [openName, setOpenName] = useState(null); // categoria con il riquadro delle sottocategorie aperto

  const all = [...CATEGORIES[type], ...custom];

  // La nuova categoria si apre subito con il suo riquadro per le sottocategorie
  const add = (e) => {
    e.preventDefault();
    const err = categoryNameError(name, all);
    if (err) {
      setError(err);
      return;
    }
    const clean = cleanCategoryName(name);
    onAdd(type, clean);
    setOpenName(clean);
    setName('');
    setError('');
  };

  // Una categoria usata da movimenti non si elimina: i movimenti perderebbero la sua etichetta
  const remove = (category) => {
    const used = transactions.filter((t) => t.category === category).length;
    if (used > 0) {
      setError(`"${category}" is used by ${used} movements: it cannot be deleted`);
      return;
    }
    setError('');
    onRemove(type, category);
  };

  const row = (category, isBuiltIn) => {
    const subs = subcategories[category] ?? [];
    const open = openName === category;
    return (
      <li key={category} className="category-item">
        <div className="row">
          <span className="row-main">{category}</span>
          <button className="chip-btn" aria-expanded={open} onClick={() => setOpenName(open ? null : category)}>
            Subcategories{subs.length > 0 ? ` · ${subs.length}` : ''}
          </button>
          {isBuiltIn ? (
            <span className="hint">built-in</span>
          ) : (
            <button className="icon" aria-label={`Delete category ${category}`} onClick={() => remove(category)}>
              ✕
            </button>
          )}
        </div>
        {open && (
          <SubcategoryBox
            category={category}
            list={subs}
            onAdd={(s) => onAddSubcategory(category, s)}
            onRemove={(s) => onRemoveSubcategory(category, s)}
          />
        )}
      </li>
    );
  };

  return (
    <div>
      <h3>{TYPE_LABELS[type]}</h3>
      <ul className="list">
        {CATEGORIES[type].map((c) => row(c, true))}
        {custom.map((c) => row(c, false))}
      </ul>

      <form className="inline-form" onSubmit={add} noValidate>
        <input
          type="text"
          maxLength={MAX_CATEGORY_NAME}
          placeholder="New category"
          aria-label={`New ${TYPE_LABELS[type].toLowerCase()} category`}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button type="submit">Add</button>
      </form>
      {error && <p className="error">{error}</p>}
    </div>
  );
}

// Riquadro per scrivere a mano le sottocategorie di una categoria
function SubcategoryBox({ category, list, onAdd, onRemove }) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');

  const add = (e) => {
    e.preventDefault();
    const err = subcategoryNameError(text, list);
    if (err) {
      setError(err);
      return;
    }
    onAdd(text.trim().replace(/\s+/g, ' ').slice(0, MAX_SUBCATEGORY_NAME));
    setText('');
    setError('');
  };

  return (
    <div className="sub-box">
      <p className="hint">
        Subcategories of <strong>{category}</strong>: write them by hand, e.g. for a movement you can then pick one.
      </p>
      <form className="inline-form" onSubmit={add} noValidate>
        <input
          type="text"
          maxLength={MAX_SUBCATEGORY_NAME}
          placeholder="Subcategory name"
          aria-label={`New subcategory of ${category}`}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <button type="submit">Add</button>
      </form>
      {error && <p className="error">{error}</p>}
      {list.length > 0 && (
        <ul className="sub-chips">
          {list.map((s) => (
            <li key={s} className="sub-chip">
              {s}
              <button className="icon" aria-label={`Delete subcategory ${s}`} onClick={() => onRemove(s)}>
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
