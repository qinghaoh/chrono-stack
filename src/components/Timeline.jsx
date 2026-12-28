import { useMemo, useRef, useState } from 'react';
import { processEvents, getTimeRange, formatTimeValue, getFootnotes } from '../utils/timelineParser';
import { clampView, getLaneWidthLimit, suggestOrientation, zoomView } from '../utils/timelineScale';
import { createChartSvg, renderPng } from '../utils/chartImage';
import { saveFile } from '../utils/timelineFiles';
import { useLanguage } from '../i18n/LanguageContext';
import CategoryPicker from './CategoryPicker';
import TimelineChart from './TimelineChart';
import TimelineOverview from './TimelineOverview';
import RulerReadout from './RulerReadout';
import './Timeline.css';

// Old map pigments, light and dark in turn, ordered so that neighbors stay easy to tell
// apart, including for color-blind readers
const ATLAS_THEME = {
  colors: [
    '#d09a34', // ochre
    '#a03c28', // brick
    '#40b096', // verdigris
    '#7d3669', // plum
    '#a0a63f', // olive
    '#33609f', // slate blue
    '#d98656', // sienna
    '#484a97', // indigo
  ],
  textColors: ['#1a120b', '#fbf6e9'], // ink on the light pigments, ivory on the dark ones
  outline: '#4a3a28',
};

const COLORFUL_THEME = {
  colors: [
    '#3b82f6', // blue
    '#ef4444', // red
    '#10b981', // green
    '#f59e0b', // amber
    '#8b5cf6', // purple
    '#ec4899', // pink
    '#06b6d4', // cyan
    '#f97316', // orange
    '#84cc16', // lime
    '#6366f1', // indigo
  ],
  textColors: ['#fff'],
};

const CLASSIC_THEME = {
  colors: [
    '#dbeafe', // light blue
    '#fee2e2', // light red
    '#d1fae5', // light green
    '#fef3c7', // light amber
    '#ede9fe', // light purple
    '#fce7f3', // light pink
    '#cffafe', // light cyan
    '#fed7aa', // light orange
    '#ecfccb', // light lime
    '#e0e7ff', // light indigo
  ],
  textColors: ['#1f2937'],
  outline: '#9ca3af',
};

const THEMES = { atlas: ATLAS_THEME, colorful: COLORFUL_THEME, classic: CLASSIC_THEME };

const ZOOM_STEP = 1.5;

// More categories than this are chosen from a searchable menu instead of a row of checkboxes
const MAX_CATEGORY_CHECKBOXES = 10;

function Timeline({
  events, title, resolution = 'year', orientation = 'auto', theme = 'atlas', categoryOrder, onCategoryOrderChange,
}) {
  const { t } = useLanguage();
  const frameRef = useRef(null);
  const [imageFailed, setImageFailed] = useState(false);
  const themeConfig = THEMES[theme];

  // Colors belong to the event, so hiding a category or zooming never repaints the others
  const { placedEvents, categoryList } = useMemo(() => {
    const { events: placed, categories } = processEvents(events);
    return {
      placedEvents: placed.map((event, index) => ({ ...event, key: index, colorIndex: index })),
      categoryList: categories,
    };
  }, [events]);

  // Data without any categories is a single one that needs no name
  const dataCategories = useMemo(() => categoryList.map(category => ({
    ...category,
    label: category.label ?? (categoryList.length > 1 ? t('uncategorized') : null),
  })), [categoryList, t]);

  // The categories as arranged by the user
  const allCategories = useMemo(() => {
    if (!categoryOrder) return dataCategories;
    const categoryById = new Map(dataCategories.map(category => [category.id, category]));
    return categoryOrder.map(id => categoryById.get(id));
  }, [dataCategories, categoryOrder]);
  const startOrder = useMemo(() => {
    const starts = new Map();
    placedEvents.forEach(({ categoryId, start }) => starts.set(categoryId, Math.min(start, starts.get(categoryId) ?? Infinity)));
    return dataCategories.map(category => category.id).sort((a, b) => starts.get(a) - starts.get(b));
  }, [dataCategories, placedEvents]);
  const orderMode = !categoryOrder ? 'data' : categoryOrder.every((id, i) => id === startOrder[i]) ? 'start' : 'custom';

  const [visibleCategories, setVisibleCategories] = useState(() => new Set(allCategories.map(category => category.id)));
  const [zoomedView, setZoomedView] = useState(null); // null = fit everything
  const [ruler, setRuler] = useState(null); // { unit, lane, pinned }

  // Start over when new data is loaded
  const [loadedEvents, setLoadedEvents] = useState(events);
  if (events !== loadedEvents) {
    setLoadedEvents(events);
    setVisibleCategories(new Set(allCategories.map(category => category.id)));
    setZoomedView(null);
    setRuler(null);
  }

  // Visible categories move up next to each other, so any two can be compared side by side
  const lanes = useMemo(() => allCategories.filter(category => visibleCategories.has(category.id)), [allCategories, visibleCategories]);
  const visibleEvents = useMemo(() => {
    const laneByCategory = new Map(lanes.map((lane, i) => [lane.id, i]));
    return placedEvents
      .filter(e => laneByCategory.has(e.categoryId))
      .map(e => ({ ...e, lane: laneByCategory.get(e.categoryId) }))
      .sort((a, b) => a.lane - b.lane);
  }, [placedEvents, lanes]);

  const fullRange = useMemo(() => getTimeRange(visibleEvents), [visibleEvents]);
  const footnotes = useMemo(() => getFootnotes(visibleEvents), [visibleEvents]);
  const suggestedOrientation = useMemo(
    () => suggestOrientation(placedEvents, getTimeRange(placedEvents)),
    [placedEvents]
  );
  const isUnnamed = lanes.length === 1 && lanes[0].label === null;
  const vertical = (orientation === 'auto' ? suggestedOrientation : orientation) === 'vertical';

  const view = useMemo(() => clampView(zoomedView, fullRange), [zoomedView, fullRange]);
  const isZoomed = view !== fullRange;

  // `change` maps the current view to the next one
  const handleViewChange = (change) => {
    setZoomedView(previous => {
      const next = change(clampView(previous, fullRange));
      return next === fullRange ? null : next;
    });
  };
  const handleZoom = (factor) => {
    const anchor = ruler?.pinned ? ruler.unit + 0.5 : undefined;
    handleViewChange(current => zoomView(current, fullRange, factor, anchor));
  };

  const rangeText = `${formatTimeValue(Math.floor(view.min), resolution)} – ${formatTimeValue(Math.ceil(view.max) - 1, resolution)}`;

  const handleSaveImage = async (format) => {
    const image = createChartSvg(frameRef.current, { title, subtitle: rangeText });
    try {
      if (format === 'svg') saveFile(`${title}.svg`, image.svg, 'image/svg+xml');
      else saveFile(`${title}.png`, await renderPng(image), 'image/png');
      setImageFailed(false);
    } catch {
      setImageFailed(true);
    }
  };

  const handleCategoryToggle = (categoryId) => {
    setVisibleCategories(prev => {
      const newSet = new Set(prev);
      if (newSet.has(categoryId)) {
        newSet.delete(categoryId);
      } else {
        newSet.add(categoryId);
      }
      return newSet;
    });
  };

  const changeOrder = (order) => {
    onCategoryOrderChange(order);
    setRuler(current => current && { ...current, lane: null });
  };

  // Put a category next to another one. Hidden categories keep their places.
  const handleMoveCategory = (id, targetId, after) => {
    const order = allCategories.map(category => category.id).filter(other => other !== id);
    order.splice(order.indexOf(targetId) + (after ? 1 : 0), 0, id);
    changeOrder(order);
  };

  const handleSelectAll = () => {
    setVisibleCategories(new Set(allCategories.map(category => category.id)));
  };

  const handleSelectNone = () => {
    setVisibleCategories(new Set());
  };

  if (events.length === 0) {
    return (
      <div className="timeline-empty">
        {t('emptyState')}
      </div>
    );
  }

  // Only show category control if there are multiple categories
  const showCategoryControl = allCategories.length > 1;
  const hasCategoryMenu = allCategories.length > MAX_CATEGORY_CHECKBOXES;

  return (
    <div className="timeline-wrapper">
      {showCategoryControl && (
        <div className="category-control">
          <div className="category-control-header">
            <span className="category-control-title">{t('categories')}</span>
            <CategoryPicker
              categories={allCategories}
              events={placedEvents}
              visibleCategories={visibleCategories}
              label={hasCategoryMenu ? undefined : t('arrange')}
              onChange={setVisibleCategories}
              onMove={handleMoveCategory}
            />
            <label className="category-order">
              {t('order')}:
              <select
                value={orderMode}
                onChange={e => changeOrder(e.target.value === 'start' ? startOrder : null)}
              >
                <option value="data">{t('orderData')}</option>
                <option value="start">{t('orderStart')}</option>
                {orderMode === 'custom' && <option value="custom">{t('orderCustom')}</option>}
              </select>
            </label>
            <div className="category-control-actions">
              <button className="small-btn" onClick={handleSelectAll}>{t('all')}</button>
              <button className="small-btn" onClick={handleSelectNone}>{t('none')}</button>
            </div>
          </div>
          {!hasCategoryMenu && (
            <div className="category-control-list">
              {allCategories.map((category) => (
                <label key={category.id} className="category-checkbox-label">
                  <input
                    type="checkbox"
                    checked={visibleCategories.has(category.id)}
                    onChange={() => handleCategoryToggle(category.id)}
                    className="category-checkbox"
                  />
                  <span className="category-name">{category.label}</span>
                </label>
              ))}
            </div>
          )}
        </div>
      )}

      {visibleEvents.length === 0 ? (
        <div className="timeline-empty">
          {t('noCategoriesSelected')}
        </div>
      ) : (
        <div className="timeline-container">
          <div className="tl-toolbar">
            <button className="small-btn" onClick={() => handleZoom(1 / ZOOM_STEP)} disabled={!isZoomed} aria-label={t('zoomOut')} title={t('zoomOut')}>−</button>
            <button className="small-btn" onClick={() => handleZoom(ZOOM_STEP)} aria-label={t('zoomIn')} title={t('zoomIn')}>+</button>
            <button className="small-btn" onClick={() => setZoomedView(null)} disabled={!isZoomed}>{t('fitAll')}</button>
            <span className="tl-range">{rangeText}</span>
            <span className="tl-hint" role="status">{imageFailed ? t('imageFailed') : t('zoomHint')}</span>
            <button className="small-btn" onClick={() => handleSaveImage('png')} title={t('saveImageHint')}>{t('savePng')}</button>
            <button className="small-btn" onClick={() => handleSaveImage('svg')} title={t('saveImageHint')}>{t('saveSvg')}</button>
          </div>

          <div className={`tl-body ${vertical ? 'tl-vertical' : 'tl-horizontal'}`}>
            {/* With few categories, keep the readout next to the chart (150 = overview strip and axis) */}
            <div
              className={`tl-frame${isUnnamed ? ' tl-unnamed' : ''}`}
              ref={frameRef}
              style={vertical ? { maxWidth: lanes.length * getLaneWidthLimit(lanes) + 150 } : undefined}
            >
              {/* Remount on orientation change, so sizes measured for one are never used for the other */}
              <TimelineChart
                key={vertical ? 'vertical' : 'horizontal'}
                events={visibleEvents}
                lanes={lanes}
                fullRange={fullRange}
                view={view}
                ruler={ruler}
                resolution={resolution}
                vertical={vertical}
                theme={themeConfig}
                ariaLabel={t('rulerLabel')}
                onViewChange={handleViewChange}
                onRulerChange={setRuler}
                onHideLane={handleCategoryToggle}
                onMoveLane={handleMoveCategory}
              />
              <TimelineOverview
                events={visibleEvents}
                laneCount={lanes.length}
                fullRange={fullRange}
                view={view}
                rulerUnit={ruler?.unit}
                vertical={vertical}
                title={t('overviewHint')}
                onViewChange={handleViewChange}
              />
            </div>
            <RulerReadout
              events={visibleEvents}
              lanes={lanes}
              ruler={ruler}
              resolution={resolution}
              theme={themeConfig}
              onUnpin={() => setRuler(null)}
            />
          </div>

          {footnotes.length > 0 && (
            <ul className="tl-footnotes">
              {footnotes.map(footnote => (
                <li key={footnote.index}>[{footnote.index}] {footnote.name}: {footnote.note}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

export default Timeline;
