import { useMemo, useRef, useState } from 'react';
import { UNCATEGORIZED, processEvents, getTimeRange, formatTimeValue, getCategoryLabels, getFootnotes } from '../utils/timelineParser';
import { MAX_LANE_WIDTH, clampView, suggestOrientation, zoomView } from '../utils/timelineScale';
import { createChartSvg, renderPng } from '../utils/chartImage';
import { saveFile } from '../utils/timelineFiles';
import { useLanguage } from '../i18n/LanguageContext';
import LayerPicker from './LayerPicker';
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

// More layers than this are chosen from a searchable menu instead of a row of checkboxes
const MAX_LAYER_CHECKBOXES = 10;

function Timeline({
  events, title, resolution = 'year', orientation = 'auto', theme = 'atlas', layerOrder, onLayerOrderChange,
}) {
  const { t } = useLanguage();
  const frameRef = useRef(null);
  const [imageFailed, setImageFailed] = useState(false);
  const themeConfig = THEMES[theme];

  // Colors belong to the event, so hiding a layer or zooming never repaints the others
  const layeredEvents = useMemo(
    () => processEvents(events).map((event, index) => ({ ...event, key: index, colorIndex: index })),
    [events]
  );
  const categoryLabels = useMemo(() => getCategoryLabels(layeredEvents), [layeredEvents]);

  // Get all unique layers, in the order of the data (for auto-layering, use layer index; for fixed-layering, use category names)
  const dataLayers = useMemo(() => {
    if (categoryLabels.size > 0) {
      return Array.from(categoryLabels.entries()).map(([id, { label, transitions }]) => ({
        id,
        label: label === UNCATEGORIZED ? t('uncategorized') : label,
        transitions,
      }));
    }
    const maxLayer = Math.max(...layeredEvents.map(e => e.layer), -1);
    return Array.from({ length: maxLayer + 1 }, (_, i) => ({
      id: i,
      label: `${t('layer')} ${i + 1}`,
      transitions: [],
    }));
  }, [layeredEvents, categoryLabels, t]);

  // The layers as arranged by the user. Automatic layers have no meaning of their own, so
  // only categories can be arranged.
  const canReorder = categoryLabels.size > 1;
  const allLayers = useMemo(() => {
    if (!layerOrder) return dataLayers;
    const layerById = new Map(dataLayers.map(layer => [layer.id, layer]));
    return layerOrder.map(id => layerById.get(id));
  }, [dataLayers, layerOrder]);
  const startOrder = useMemo(() => {
    const starts = new Map();
    layeredEvents.forEach(({ layer, start }) => starts.set(layer, Math.min(start, starts.get(layer) ?? Infinity)));
    return dataLayers.map(layer => layer.id).sort((a, b) => starts.get(a) - starts.get(b));
  }, [dataLayers, layeredEvents]);
  const orderMode = !layerOrder ? 'data' : layerOrder.every((id, i) => id === startOrder[i]) ? 'start' : 'custom';

  const [visibleLayers, setVisibleLayers] = useState(() => new Set(allLayers.map(l => l.id)));
  const [zoomedView, setZoomedView] = useState(null); // null = fit everything
  const [ruler, setRuler] = useState(null); // { unit, lane, pinned }

  // Start over when new data is loaded
  const [loadedEvents, setLoadedEvents] = useState(events);
  if (events !== loadedEvents) {
    setLoadedEvents(events);
    setVisibleLayers(new Set(allLayers.map(l => l.id)));
    setZoomedView(null);
    setRuler(null);
  }

  // Visible layers move up next to each other, so any two can be compared side by side
  const lanes = useMemo(() => allLayers.filter(l => visibleLayers.has(l.id)), [allLayers, visibleLayers]);
  const visibleEvents = useMemo(() => {
    const laneByLayer = new Map(lanes.map((lane, i) => [lane.id, i]));
    return layeredEvents
      .filter(e => laneByLayer.has(e.layer))
      .map(e => ({ ...e, lane: laneByLayer.get(e.layer) }))
      .sort((a, b) => a.lane - b.lane);
  }, [layeredEvents, lanes]);

  const fullRange = useMemo(() => getTimeRange(visibleEvents), [visibleEvents]);
  const footnotes = useMemo(() => getFootnotes(visibleEvents), [visibleEvents]);
  const suggestedOrientation = useMemo(
    () => suggestOrientation(layeredEvents, getTimeRange(layeredEvents)),
    [layeredEvents]
  );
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

  const handleLayerToggle = (layerId) => {
    setVisibleLayers(prev => {
      const newSet = new Set(prev);
      if (newSet.has(layerId)) {
        newSet.delete(layerId);
      } else {
        newSet.add(layerId);
      }
      return newSet;
    });
  };

  const changeOrder = (order) => {
    onLayerOrderChange(order);
    setRuler(current => current && { ...current, lane: null });
  };

  // Put a layer next to another one. Hidden layers keep their places.
  const handleMoveLayer = (id, targetId, after) => {
    const order = allLayers.map(layer => layer.id).filter(other => other !== id);
    order.splice(order.indexOf(targetId) + (after ? 1 : 0), 0, id);
    changeOrder(order);
  };

  const handleSelectAll = () => {
    setVisibleLayers(new Set(allLayers.map(l => l.id)));
  };

  const handleSelectNone = () => {
    setVisibleLayers(new Set());
  };

  if (events.length === 0) {
    return (
      <div className="timeline-empty">
        {t('emptyState')}
      </div>
    );
  }

  // Only show layer control if there are multiple layers
  const showLayerControl = allLayers.length > 1;
  const hasLayerMenu = allLayers.length > MAX_LAYER_CHECKBOXES;

  return (
    <div className="timeline-wrapper">
      {showLayerControl && (
        <div className="layer-control">
          <div className="layer-control-header">
            <span className="layer-control-title">{t('layers')}</span>
            {(hasLayerMenu || canReorder) && (
              <LayerPicker
                layers={allLayers}
                events={layeredEvents}
                visibleLayers={visibleLayers}
                label={hasLayerMenu ? undefined : t('arrange')}
                onChange={setVisibleLayers}
                onMove={canReorder ? handleMoveLayer : undefined}
              />
            )}
            {canReorder && (
              <label className="layer-order">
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
            )}
            <div className="layer-control-actions">
              <button className="layer-btn" onClick={handleSelectAll}>{t('all')}</button>
              <button className="layer-btn" onClick={handleSelectNone}>{t('none')}</button>
            </div>
          </div>
          {!hasLayerMenu && (
            <div className="layer-control-list">
              {allLayers.map((layer) => (
                <label key={layer.id} className="layer-checkbox-label">
                  <input
                    type="checkbox"
                    checked={visibleLayers.has(layer.id)}
                    onChange={() => handleLayerToggle(layer.id)}
                    className="layer-checkbox"
                  />
                  <span className="layer-name">{layer.label}</span>
                </label>
              ))}
            </div>
          )}
        </div>
      )}

      {visibleEvents.length === 0 ? (
        <div className="timeline-empty">
          {t('noLayersSelected')}
        </div>
      ) : (
        <div className="timeline-container">
          <div className="tl-toolbar">
            <button className="layer-btn" onClick={() => handleZoom(1 / ZOOM_STEP)} disabled={!isZoomed} aria-label={t('zoomOut')} title={t('zoomOut')}>−</button>
            <button className="layer-btn" onClick={() => handleZoom(ZOOM_STEP)} aria-label={t('zoomIn')} title={t('zoomIn')}>+</button>
            <button className="layer-btn" onClick={() => setZoomedView(null)} disabled={!isZoomed}>{t('fitAll')}</button>
            <span className="tl-range">{rangeText}</span>
            <span className="tl-hint" role="status">{imageFailed ? t('imageFailed') : t('zoomHint')}</span>
            <button className="layer-btn" onClick={() => handleSaveImage('png')} title={t('saveImageHint')}>{t('savePng')}</button>
            <button className="layer-btn" onClick={() => handleSaveImage('svg')} title={t('saveImageHint')}>{t('saveSvg')}</button>
          </div>

          <div className={`tl-body ${vertical ? 'tl-vertical' : 'tl-horizontal'}`}>
            {/* With few categories, keep the readout next to the chart (150 = overview strip and axis) */}
            <div className="tl-frame" ref={frameRef} style={vertical ? { maxWidth: lanes.length * MAX_LANE_WIDTH + 150 } : undefined}>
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
                onHideLane={handleLayerToggle}
                onMoveLane={canReorder ? handleMoveLayer : undefined}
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
