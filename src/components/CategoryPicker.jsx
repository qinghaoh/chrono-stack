import { flushSync } from 'react-dom';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import { useReorderDrag } from './useReorderDrag';

/** @import { Category, PlacedEvent } from '../utils/timelineParser' */

const MAX_TAGS = 12; // with more categories selected, only their number is shown
const MAX_LISTED_EVENTS = 3; // per category, when the search matches names inside it

// Sorts Chinese by pinyin, whichever language the page is in
const collator = new Intl.Collator('zh-u-co-pinyin', { numeric: true });

const normalize = text => text.normalize('NFKC').toLowerCase().trim();

/**
 * Why a category matches the search: { rank, detail }, best rank first, or null if it doesn't.
 * Besides the category's name, its renames and the names of its events count.
 * @param {Category} category
 * @param {PlacedEvent[]} events
 * @param {string} query
 */
function matchCategory(category, events, query) {
  if (normalize(category.label).includes(query)) return { rank: 0, detail: '' };

  const renames = category.transitions.filter(({ name }) => normalize(name).includes(query));
  if (renames.length > 0) {
    return { rank: 1, detail: renames.map(({ name, year }) => `→${name}(${year})`).join(' ') };
  }

  const found = events.filter(({ name }) => normalize(name).includes(query));
  if (found.length === 0) return null;
  const listed = found.slice(0, MAX_LISTED_EVENTS).map(({ name, startStr, endStr }) => `${name} (${startStr} - ${endStr})`);
  if (found.length > MAX_LISTED_EVENTS) listed.push(`+${found.length - MAX_LISTED_EVENTS}`);
  return { rank: 2, detail: listed.join(', ') };
}

/**
 * Drop-down for choosing among many categories, with a search box. `onChange` gets the set
 * of category ids to show. With `onMove(id, targetId, after)`, categories can be rearranged too.
 * With a `label`, it only adds to a list of categories shown elsewhere, so there are no tags.
 * @param {object} props
 * @param {Category[]} props.categories
 * @param {PlacedEvent[]} props.events
 * @param {Set<number>} props.visibleCategories
 * @param {string} [props.label]
 * @param {(ids: Set<number>) => void} props.onChange
 * @param {(id: number, targetId: number, after: boolean) => void} [props.onMove]
 */
function CategoryPicker({ categories, events, visibleCategories, label, onChange, onMove }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [sorted, setSorted] = useState(false);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);

  const eventsByCategory = useMemo(() => {
    const byCategory = new Map(categories.map(category => [category.id, []]));
    events.forEach(event => byCategory.get(event.categoryId).push(event));
    return byCategory;
  }, [categories, events]);
  const matches = useMemo(() => {
    const search = normalize(query);
    return categories
      .map(category => ({ category, match: matchCategory(category, eventsByCategory.get(category.id), search) }))
      .filter(({ match }) => match)
      .sort((a, b) => a.match.rank - b.match.rank || (sorted ? collator.compare(a.category.label, b.category.label) : 0));
  }, [categories, eventsByCategory, query, sorted]);

  const close = () => {
    setOpen(false);
    setQuery('');
  };

  useEffect(() => {
    if (!open) return undefined;
    const handlePointerDown = (e) => {
      if (!rootRef.current.contains(e.target)) close();
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [open]);

  const handleKeyDown = (e) => {
    if (e.key === 'Escape' && open) {
      close();
      triggerRef.current.focus();
    } else if (open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      // Up and down move through the search box and the checkboxes
      const stops = [...rootRef.current.querySelectorAll('.category-search, .category-options .category-checkbox')];
      const index = stops.indexOf(document.activeElement.closest('.category-options li')?.querySelector('.category-checkbox') ?? document.activeElement);
      const next = stops[index + (e.key === 'ArrowDown' ? 1 : -1)];
      if (index >= 0) e.preventDefault();
      if (index >= 0 && next) next.focus();
    }
  };

  const handleBlur = (e) => {
    if (e.relatedTarget && !rootRef.current.contains(e.relatedTarget)) close();
  };

  const change = (ids, shown) => {
    const next = new Set(visibleCategories);
    ids.forEach(id => (shown ? next.add(id) : next.delete(id)));
    onChange(next);
  };

  const matchIds = matches.map(({ category }) => category.id);
  const selected = categories.filter(category => visibleCategories.has(category.id));
  const allSelected = selected.length === categories.length;
  const showTags = !label && selected.length > 0 && selected.length <= MAX_TAGS;
  const { containerProps, getItemProps } = useReorderDrag(false, onMove);

  // Swap places with the shown category before (step -1) or after (step 1) this one
  const renderMoveButton = (category, step) => {
    const neighbor = selected[selected.indexOf(category) + step];
    const text = t(step < 0 ? 'moveEarlier' : 'moveLater')(category.label);
    return (
      <button
        className="small-btn category-move"
        aria-disabled={!neighbor}
        aria-label={text}
        title={text}
        onClick={(e) => {
          if (!neighbor) return;
          const button = e.currentTarget;
          flushSync(() => onMove(category.id, neighbor.id, step > 0));
          button.focus(); // moving the row in the list drops the focus
        }}
      >
        {step < 0 ? '↑' : '↓'}
      </button>
    );
  };

  return (
    <>
      <div className="category-picker" ref={rootRef} onKeyDown={handleKeyDown} onBlur={handleBlur}>
        <button
          ref={triggerRef}
          className="small-btn category-picker-trigger"
          aria-expanded={open}
          aria-haspopup="dialog"
          onClick={() => (open ? close() : setOpen(true))}
        >
          {label ?? (allSelected ? t('categoriesAll')(categories.length) : t('categoriesSome')(selected.length, categories.length))}
        </button>

        {open && (
          <div className="category-menu" role="dialog" aria-label={t('categories')}>
            <input
              className="category-search"
              type="search"
              autoFocus
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder={t('categorySearch')}
              aria-label={t('categorySearch')}
            />
            <div className="category-menu-actions">
              {query.trim() !== '' && matches.length > 0 && (
                <>
                  <button className="small-btn" onClick={() => onChange(new Set(matchIds))}>{t('showOnlyMatches')(matches.length)}</button>
                  <button className="small-btn" onClick={() => change(matchIds, true)}>{t('addMatches')}</button>
                  <button className="small-btn" onClick={() => change(matchIds, false)}>{t('removeMatches')}</button>
                </>
              )}
              <label className="category-checkbox-label category-sort">
                <input type="checkbox" className="category-checkbox" checked={sorted} onChange={e => setSorted(e.target.checked)} />
                {t('sortCategories')}
              </label>
            </div>
            <ul className="category-options">
              {matches.map(({ category, match }) => (
                <li key={category.id}>
                  <label className="category-option">
                    <input
                      type="checkbox"
                      className="category-checkbox"
                      checked={visibleCategories.has(category.id)}
                      onChange={e => change([category.id], e.target.checked)}
                    />
                    <span>
                      {category.label}
                      {match.detail && <span className="category-option-detail">{match.detail}</span>}
                    </span>
                  </label>
                  {onMove && !sorted && visibleCategories.has(category.id) && (
                    <>
                      {renderMoveButton(category, -1)}
                      {renderMoveButton(category, 1)}
                    </>
                  )}
                  <button
                    className="small-btn category-only"
                    onClick={() => onChange(new Set([category.id]))}
                    aria-label={`${t('showOnly')}: ${category.label}`}
                  >
                    {t('showOnly')}
                  </button>
                </li>
              ))}
            </ul>
            {matches.length === 0 && <p className="category-no-matches" role="status">{t('noMatches')}</p>}
          </div>
        )}
      </div>

      {showTags && (
        <div className={`category-tags${onMove ? ' category-tags-movable' : ''}`} {...containerProps}>
          {selected.map(category => (
            <button
              key={category.id}
              className="small-btn category-tag"
              onClick={() => change([category.id], false)}
              aria-label={t('hideCategory')(category.label)}
              title={t('hideCategory')(category.label)}
              {...getItemProps(category.id)}
            >
              {category.label} <span aria-hidden="true">×</span>
            </button>
          ))}
        </div>
      )}
    </>
  );
}

export default CategoryPicker;
