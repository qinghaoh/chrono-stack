import { useMemo, useRef, useState } from 'react';
import { processEvents, getTimeRange, formatTimeValue, getFootnotes } from '../utils/timelineParser';
import { clampView, getLaneWidthLimit, zoomView } from '../utils/timelineScale';
import { suggestOrientation } from '../utils/barLayout';
import { createChartSvg, renderPng } from '../utils/chartImage';
import { saveFile } from '../utils/timelineFiles';
import { useLanguage } from '../i18n/LanguageContext';
import CategoryPicker from './CategoryPicker';
import EditableTitle from './EditableTitle';
import Icon from './Icon';
import Segmented from './Segmented';
import TimelineChart from './TimelineChart';
import TimelineOverview from './TimelineOverview';
import RulerReadout from './RulerReadout';
import SavedSubsets from './SavedSubsets';
import { THEMES } from './themes';
import './Timeline.css';

/**
 * @import { Resolution, TimelineEvent } from '../utils/timelineParser'
 * @import { View } from '../utils/timelineScale'
 * @import { Orientation, Selection } from '../utils/work'
 * @import { Ruler } from './RulerReadout'
 */

const ZOOM_STEP = 1.5;

// More categories than this are chosen from a searchable menu instead of a row of checkboxes
const MAX_CATEGORY_CHECKBOXES = 10;

/**
 * The chart with everything that controls it. `title` is null if it has none, and
 * `defaultTitle` is the name of the data, which the user may have replaced for the chart.
 * While only some categories are shown, a title the user types belongs to that selection.
 * `onSelectionChange` gets a function that maps the current selection to what changes in it.
 * @param {object} props
 * @param {TimelineEvent[]} props.events
 * @param {string | null} props.title
 * @param {string | null} props.defaultTitle
 * @param {(title: string | null) => void} props.onTitleChange
 * @param {Resolution} [props.resolution]
 * @param {Orientation} [props.orientation]
 * @param {(orientation: Orientation) => void} props.onOrientationChange
 * @param {keyof typeof THEMES} [props.theme]
 * @param {(theme: keyof typeof THEMES) => void} props.onThemeChange
 * @param {number[] | null} props.categoryOrder
 * @param {(order: number[] | null) => void} props.onCategoryOrderChange
 * @param {Selection} props.selection
 * @param {(change: (selection: Selection) => Partial<Selection>) => void} props.onSelectionChange
 */
function Timeline({
  events, title, defaultTitle, onTitleChange, resolution = 'year', orientation = 'auto', onOrientationChange, theme = 'atlas', onThemeChange,
  categoryOrder, onCategoryOrderChange, selection, onSelectionChange,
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

  const visibleCategories = useMemo(
    () => new Set(selection.visible ?? categoryList.map(category => category.id)),
    [selection.visible, categoryList]
  );
  const { subsets, title: selectionTitle } = selection;
  const [zoomedView, setZoomedView] = useState(/** @type {View | null} */ (null)); // null = fit everything
  const [ruler, setRuler] = useState(/** @type {Ruler | null} */ (null));
  const [renamingId, setRenamingId] = useState(null); // the subset with a text box for its name

  // Start over when the data is edited
  const [loadedEvents, setLoadedEvents] = useState(events);
  if (events !== loadedEvents) {
    setLoadedEvents(events);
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

  const savedSubsets = useMemo(() => subsets
    .map(subset => ({ ...subset, categories: allCategories.filter(({ id }) => subset.labels.includes(categoryList[id].label)) }))
    .filter(({ categories }) => categories.length > 0), [subsets, allCategories, categoryList]);
  const showsAll = lanes.length === allCategories.length;
  const currentSubset = showsAll ? undefined : savedSubsets.find(({ categories }) => (
    categories.length === lanes.length && categories.every(({ id }) => visibleCategories.has(id))
  ));
  const shownTitle = (showsAll ? null : currentSubset ? currentSubset.title : selectionTitle) ?? title;

  const fullRange = useMemo(() => getTimeRange(visibleEvents), [visibleEvents]);
  const footnotes = useMemo(() => getFootnotes(visibleEvents), [visibleEvents]);
  // For all categories, so that hiding some doesn't flip the chart
  const suggestedOrientation = useMemo(() => suggestOrientation(placedEvents, categoryList), [placedEvents, categoryList]);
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
    const image = createChartSvg(frameRef.current, { title: shownTitle, subtitle: rangeText });
    const fileName = shownTitle ?? t('appTitle');
    try {
      if (format === 'svg') saveFile(`${fileName}.svg`, image.svg, 'image/svg+xml');
      else saveFile(`${fileName}.png`, await renderPng(image), 'image/png');
      setImageFailed(false);
    } catch {
      setImageFailed(true);
    }
  };

  const showCategories = ids => onSelectionChange(() => ({ visible: [...ids] }));

  const handleCategoryToggle = (categoryId) => {
    const ids = new Set(visibleCategories);
    if (!ids.delete(categoryId)) ids.add(categoryId);
    showCategories(ids);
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

  // The name of a subset is also the title of the chart while it is shown
  const handleRenameSubset = (id, newTitle) => {
    onSelectionChange(current => ({
      subsets: current.subsets.map(subset => (subset.id === id ? { ...subset, title: newTitle } : subset)),
    }));
  };

  const handleTitleChange = (newTitle) => {
    if (showsAll) {
      onTitleChange(newTitle);
    } else if (currentSubset) {
      handleRenameSubset(currentSubset.id, newTitle);
    } else {
      onSelectionChange(() => ({ title: newTitle }));
    }
  };

  const handleSaveSubset = () => {
    const labels = lanes.map(({ id }) => categoryList[id].label);
    const id = Date.now();
    onSelectionChange(current => ({ subsets: [...current.subsets, { id, labels, title: current.title }], title: null }));
    setRenamingId(id);
  };

  // A pinned ruler stays at its time, to compare the subsets at the same moment
  const handleShowSubset = (categories) => {
    showCategories(categories.map(category => category.id));
    setRuler(current => current && { ...current, lane: null });
  };

  if (events.length === 0) {
    return (
      <div className="timeline-wrapper">
        <p className="timeline-empty">{t('emptyState')}</p>
      </div>
    );
  }

  // Only show category control if there are multiple categories
  const showCategoryControl = allCategories.length > 1;
  const hasCategoryMenu = allCategories.length > MAX_CATEGORY_CHECKBOXES;

  return (
    <div className="timeline-wrapper">
      <EditableTitle title={shownTitle} defaultTitle={showsAll ? defaultTitle : title} onChange={handleTitleChange} />
      {showCategoryControl && (
        <div className="category-control">
          <div className="category-control-header">
            <span className="category-control-title">{t('categories')}</span>
            <CategoryPicker
              categories={allCategories}
              events={placedEvents}
              visibleCategories={visibleCategories}
              label={hasCategoryMenu ? undefined : t('arrange')}
              onChange={showCategories}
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
              {!showsAll && lanes.length > 0 && !currentSubset && (
                <button className="small-btn" onClick={handleSaveSubset} title={t('saveSubsetHint')}>
                  <Icon name="bookmark" />
                  {t('saveSubset')}
                </button>
              )}
              <button className="small-btn" onClick={() => onSelectionChange(() => ({ visible: null }))}>{t('all')}</button>
              <button className="small-btn" onClick={() => showCategories([])}>{t('none')}</button>
            </div>
          </div>
          {!hasCategoryMenu && (
            <div className="category-control-list">
              {allCategories.map((category) => (
                <label key={category.id} className="category-checkbox-label category-chip">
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
          {savedSubsets.length > 0 && (
            <SavedSubsets
              subsets={savedSubsets}
              currentId={currentSubset?.id}
              renamingId={renamingId}
              onShow={handleShowSubset}
              onRemove={id => onSelectionChange(current => ({ subsets: current.subsets.filter(subset => subset.id !== id) }))}
              onRenamingChange={setRenamingId}
              onRename={handleRenameSubset}
            />
          )}
        </div>
      )}

      {visibleEvents.length === 0 ? (
        <p className="timeline-empty">{t('noCategoriesSelected')}</p>
      ) : (
        <div className="timeline-container">
          <div className="tl-toolbar">
            <div className="tl-zoom">
              <button className="small-btn" onClick={() => handleZoom(1 / ZOOM_STEP)} disabled={!isZoomed} aria-label={t('zoomOut')} title={t('zoomOut')}>−</button>
              <button className="small-btn" onClick={() => handleZoom(ZOOM_STEP)} aria-label={t('zoomIn')} title={t('zoomIn')}>+</button>
              <button className="small-btn" onClick={() => setZoomedView(null)} disabled={!isZoomed}>{t('fitAll')}</button>
            </div>
            <span className="tl-range">{rangeText}</span>
            <span className="tl-status" role="status">{imageFailed && t('imageFailed')}</span>
            <Segmented
              label={t('orientation')}
              value={orientation}
              onChange={onOrientationChange}
              options={['auto', 'horizontal', 'vertical'].map(value => ({ value, label: t(value) }))}
            />
            <Segmented
              label={t('theme')}
              value={theme}
              onChange={onThemeChange}
              options={Object.keys(THEMES).map(value => ({ value, label: t(value), colors: THEMES[value].colors.slice(0, 4) }))}
            />
            <div className="tl-save">
              <button className="small-btn" onClick={() => handleSaveImage('png')} title={t('saveImageHint')}><Icon name="image" />{t('savePng')}</button>
              <button className="small-btn" onClick={() => handleSaveImage('svg')} title={t('saveImageHint')}><Icon name="image" />{t('saveSvg')}</button>
            </div>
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
