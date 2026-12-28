import { flushSync } from 'react-dom';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import { useReorderDrag } from './useReorderDrag';

const MAX_TAGS = 12; // with more layers selected, only their number is shown
const MAX_LISTED_EVENTS = 3; // per layer, when the search matches names inside it

// Sorts Chinese by pinyin, whichever language the page is in
const collator = new Intl.Collator('zh-u-co-pinyin', { numeric: true });

const normalize = text => text.normalize('NFKC').toLowerCase().trim();

/**
 * Why a layer matches the search: { rank, detail }, best rank first, or null if it doesn't.
 * Besides the layer's name, its renames and the names of its events count.
 */
function matchLayer(layer, events, query) {
  if (normalize(layer.label).includes(query)) return { rank: 0, detail: '' };

  const renames = layer.transitions.filter(({ name }) => normalize(name).includes(query));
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
 * Drop-down for choosing among many layers, with a search box. `onChange` gets the set
 * of layer ids to show. With `onMove(id, targetId, after)`, layers can be rearranged too.
 * With a `label`, it only adds to a list of layers shown elsewhere, so there are no tags.
 */
function LayerPicker({ layers, events, visibleLayers, label, onChange, onMove }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [sorted, setSorted] = useState(false);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);

  const eventsByLayer = useMemo(() => {
    const byLayer = new Map(layers.map(layer => [layer.id, []]));
    events.forEach(event => byLayer.get(event.layer).push(event));
    return byLayer;
  }, [layers, events]);
  const matches = useMemo(() => {
    const search = normalize(query);
    return layers
      .map(layer => ({ layer, match: matchLayer(layer, eventsByLayer.get(layer.id), search) }))
      .filter(({ match }) => match)
      .sort((a, b) => a.match.rank - b.match.rank || (sorted ? collator.compare(a.layer.label, b.layer.label) : 0));
  }, [layers, eventsByLayer, query, sorted]);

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
      const stops = [...rootRef.current.querySelectorAll('.layer-search, .layer-options .layer-checkbox')];
      const index = stops.indexOf(document.activeElement.closest('.layer-options li')?.querySelector('.layer-checkbox') ?? document.activeElement);
      const next = stops[index + (e.key === 'ArrowDown' ? 1 : -1)];
      if (index >= 0) e.preventDefault();
      if (index >= 0 && next) next.focus();
    }
  };

  const handleBlur = (e) => {
    if (e.relatedTarget && !rootRef.current.contains(e.relatedTarget)) close();
  };

  const change = (ids, shown) => {
    const next = new Set(visibleLayers);
    ids.forEach(id => (shown ? next.add(id) : next.delete(id)));
    onChange(next);
  };

  const matchIds = matches.map(({ layer }) => layer.id);
  const selected = layers.filter(layer => visibleLayers.has(layer.id));
  const allSelected = selected.length === layers.length;
  const showTags = !label && selected.length > 0 && selected.length <= MAX_TAGS;
  const { containerProps, getItemProps } = useReorderDrag(false, onMove);

  // Swap places with the shown layer before (step -1) or after (step 1) this one
  const renderMoveButton = (layer, step) => {
    const neighbor = selected[selected.indexOf(layer) + step];
    const text = t(step < 0 ? 'moveEarlier' : 'moveLater')(layer.label);
    return (
      <button
        className="layer-btn layer-move"
        aria-disabled={!neighbor}
        aria-label={text}
        title={text}
        onClick={(e) => {
          if (!neighbor) return;
          const button = e.currentTarget;
          flushSync(() => onMove(layer.id, neighbor.id, step > 0));
          button.focus(); // moving the row in the list drops the focus
        }}
      >
        {step < 0 ? '↑' : '↓'}
      </button>
    );
  };

  return (
    <>
      <div className="layer-picker" ref={rootRef} onKeyDown={handleKeyDown} onBlur={handleBlur}>
        <button
          ref={triggerRef}
          className="layer-btn layer-picker-trigger"
          aria-expanded={open}
          aria-haspopup="dialog"
          onClick={() => (open ? close() : setOpen(true))}
        >
          {label ?? (allSelected ? t('layersAll')(layers.length) : t('layersSome')(selected.length, layers.length))}
        </button>

        {open && (
          <div className="layer-menu" role="dialog" aria-label={t('layers')}>
            <input
              className="layer-search"
              type="search"
              autoFocus
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder={t('layerSearch')}
              aria-label={t('layerSearch')}
            />
            <div className="layer-menu-actions">
              {query.trim() !== '' && matches.length > 0 && (
                <>
                  <button className="layer-btn" onClick={() => onChange(new Set(matchIds))}>{t('showOnlyMatches')(matches.length)}</button>
                  <button className="layer-btn" onClick={() => change(matchIds, true)}>{t('addMatches')}</button>
                  <button className="layer-btn" onClick={() => change(matchIds, false)}>{t('removeMatches')}</button>
                </>
              )}
              <label className="layer-checkbox-label layer-sort">
                <input type="checkbox" className="layer-checkbox" checked={sorted} onChange={e => setSorted(e.target.checked)} />
                {t('sortLayers')}
              </label>
            </div>
            <ul className="layer-options">
              {matches.map(({ layer, match }) => (
                <li key={layer.id}>
                  <label className="layer-option">
                    <input
                      type="checkbox"
                      className="layer-checkbox"
                      checked={visibleLayers.has(layer.id)}
                      onChange={e => change([layer.id], e.target.checked)}
                    />
                    <span>
                      {layer.label}
                      {match.detail && <span className="layer-option-detail">{match.detail}</span>}
                    </span>
                  </label>
                  {onMove && !sorted && visibleLayers.has(layer.id) && (
                    <>
                      {renderMoveButton(layer, -1)}
                      {renderMoveButton(layer, 1)}
                    </>
                  )}
                  <button
                    className="layer-btn layer-only"
                    onClick={() => onChange(new Set([layer.id]))}
                    aria-label={`${t('showOnly')}: ${layer.label}`}
                  >
                    {t('showOnly')}
                  </button>
                </li>
              ))}
            </ul>
            {matches.length === 0 && <p className="layer-no-matches" role="status">{t('noMatches')}</p>}
          </div>
        )}
      </div>

      {showTags && (
        <div className={`layer-tags${onMove ? ' layer-tags-movable' : ''}`} {...containerProps}>
          {selected.map(layer => (
            <button
              key={layer.id}
              className="layer-btn layer-tag"
              onClick={() => change([layer.id], false)}
              aria-label={t('hideLayer')(layer.label)}
              title={t('hideLayer')(layer.label)}
              {...getItemProps(layer.id)}
            >
              {layer.label} <span aria-hidden="true">×</span>
            </button>
          ))}
        </div>
      )}
    </>
  );
}

export default LayerPicker;
