import { memo, useEffect, useEffectEvent, useMemo, useRef } from 'react';
import { formatTimeValue, yearToUnit } from '../utils/timelineParser';
import {
  MAX_LANE_WIDTH, clampUnit, estimateTextWidth, fitLabel, getTicks, getUncoveredSpan, isActiveAt,
  panView, revealUnit, zoomView,
} from '../utils/timelineScale';
import { useLanguage } from '../i18n/LanguageContext';
import { useElementSize } from './useElementSize';
import { useReorderDrag } from './useReorderDrag';

const NARROW_LANE = 40; // below this, column names no longer fit across the column
const AXIS_HEIGHT = 30; // horizontal layout
const AXIS_FONT_SIZE = 12;
const SCALE_BAR = 5; // thickness of the black and white bar between axis and lanes
const DRAG_THRESHOLD = 4; // pixels before a press counts as a drag instead of a click

/**
 * Category names along the edge of the chart. They stay put while the time axis moves.
 */
function LaneHeaders({ lanes, vertical, laneSize, laneGap, offset, onHideLane, onMoveLane }) {
  const { t } = useLanguage();
  const { containerProps, getItemProps } = useReorderDrag(!vertical, onMoveLane);
  const narrow = vertical && laneSize < NARROW_LANE;
  return (
    <div
      className={`tl-headers${narrow ? ' tl-headers-narrow' : ''}`}
      style={vertical ? { paddingLeft: offset } : undefined}
      {...containerProps}
    >
      {lanes.map(lane => {
        const transitions = lane.transitions.map(t => `→${t.name}(${t.year})`);
        return (
          <div
            key={lane.id}
            className="tl-header"
            title={[lane.label, ...transitions, ...(onMoveLane ? [t('dragHint')] : [])].join('\n')}
            {...getItemProps(lane.id)}
            style={vertical
              ? { width: Math.max(0, laneSize - laneGap), marginRight: laneGap, fontSize: narrow ? Math.min(13, laneSize - laneGap) : undefined }
              : { height: laneSize - laneGap, marginBottom: laneGap }}
          >
            <span className="tl-header-name">{lane.label}</span>
            {!narrow && transitions.map(text => (
              <span key={text} className="tl-header-transition">{text}</span>
            ))}
            {/* Not a tab stop, because there can be many. The layer controls do the same. */}
            {lanes.length > 1 && (
              <button
                className="tl-header-hide"
                tabIndex={-1}
                data-no-drag
                onClick={() => onHideLane(lane.id)}
                aria-label={t('hideLayer')(lane.label)}
                title={t('hideLayer')(lane.label)}
              >
                ×
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}

const Bars = memo(function Bars({ bars, theme }) {
  return bars.map(({ event, x, y, width, height }) => (
    <rect
      key={event.key}
      x={x}
      y={y}
      width={width}
      height={height}
      fill={theme.colors[event.colorIndex % theme.colors.length]}
      stroke={theme.outline && Math.min(width, height) >= 6 ? theme.outline : 'none'}
      className="timeline-event"
    >
      <title>
        {`${event.name}\n(${event.startStr} - ${event.endStr})${event.note ? `\n[${event.noteIndex}] ${event.note}` : ''}`}
      </title>
    </rect>
  ));
});

// Drawn separately from the bars, so that the ruler can pass between them
const BarLabels = memo(function BarLabels({ bars, theme }) {
  return bars.filter(bar => bar.lines.length > 0).map(({ event, labelX, labelY, lines }) => {
    const lineHeights = lines.map(line => line.size * 1.25);
    let top = labelY - lineHeights.reduce((sum, h) => sum + h, 0) / 2;

    return (
      <text key={event.key} fill={theme.textColors[event.colorIndex % theme.colors.length % theme.textColors.length]} textAnchor="middle" className="timeline-text">
        {lines.map((line, i) => {
          const lineY = top + lineHeights[i] / 2;
          top += lineHeights[i];
          return (
            <tspan key={i} x={labelX} y={lineY} dominantBaseline="central" fontSize={line.size} className={line.size < 12 ? 'tl-small-text' : undefined}>
              {line.name && (
                <tspan fontWeight="bold">
                  {line.name}
                  {line.noteRef && <tspan className="tl-note-ref">{line.noteRef}</tspan>}
                </tspan>
              )}
              {line.date && (
                <tspan className="tl-small-text" fontSize={line.name ? 10 : line.size} dx={line.name ? 5 : 0}>{line.date}</tspan>
              )}
            </tspan>
          );
        })}
      </text>
    );
  });
});

/**
 * The zoomable chart. Only the visible slice of time is drawn, so category names and
 * the time axis never scroll away.
 */
function TimelineChart({
  events, lanes, fullRange, view, ruler, resolution, vertical, theme, ariaLabel, onViewChange, onRulerChange, onHideLane, onMoveLane,
}) {
  const [plotRef, plot] = useElementSize();
  const dragRef = useRef(null);
  const isZoomed = view !== fullRange;

  // Layout: time runs along one side of the plot, lanes (categories) along the other
  const rangeLabels = [view.min, view.max].map(time => formatTimeValue(time, resolution));
  const axisLabelWidth = Math.max(...rangeLabels.map(label => estimateTextWidth(label, AXIS_FONT_SIZE, true)));
  const axisSize = vertical ? Math.max(48, axisLabelWidth + 24) : AXIS_HEIGHT;
  const laneSize = vertical
    ? Math.min(MAX_LANE_WIDTH, Math.max(0, plot.width - axisSize) / lanes.length)
    : Math.min(64, Math.max(30, 460 / lanes.length));
  const laneGap = laneSize < 24 ? 2 : 6;
  const lanesSize = laneSize * lanes.length;
  const plotHeight = vertical ? plot.height : lanesSize + axisSize;
  const timeLength = vertical ? plot.height : plot.width;
  const pixelsPerUnit = timeLength / (view.max - view.min);
  const lanesOffset = vertical ? axisSize : 0;

  // Turn "along the time axis / across the lanes" into x and y
  const toRect = (along, across, length, breadth) => vertical
    ? { x: across, y: along, width: breadth, height: length }
    : { x: along, y: across, width: length, height: breadth };
  const toLine = (along, from, to) => vertical
    ? { x1: from, x2: to, y1: along, y2: along }
    : { x1: along, x2: along, y1: from, y2: to };

  const bars = useMemo(() => {
    const scale = timeLength / (view.max - view.min);
    const breadth = laneSize - laneGap;
    if (scale <= 0 || breadth <= 0) return [];

    return events.flatMap((event, index) => {
      const from = Math.max(event.visualStart, view.min);
      const to = Math.min(event.visualEnd, view.max);
      if (from >= to) return [];

      const start = (from - view.min) * scale;
      const length = (to - from) * scale;
      const drawnLength = Math.max(1, length > 4 ? length - 1 : length); // 1px gap between neighbors
      const across = lanesOffset + event.lane * laneSize;

      // The label goes in the middle of the part that can actually be seen
      const [labelFrom, labelTo] = getUncoveredSpan(events, index, from, to);
      const labelLength = (labelTo - labelFrom) * scale - 1;
      const labelAlong = ((labelFrom + labelTo) / 2 - view.min) * scale - 0.5;
      const labelAcross = across + breadth / 2;

      return [vertical
        ? {
            event,
            x: across, y: start, width: breadth, height: drawnLength,
            labelX: labelAcross, labelY: labelAlong, lines: fitLabel(event, breadth, labelLength),
          }
        : {
            event,
            x: start, y: across, width: drawnLength, height: breadth,
            labelX: labelAlong, labelY: labelAcross, lines: fitLabel(event, labelLength, breadth),
          }];
    });
  }, [events, view.min, view.max, timeLength, laneSize, laneGap, lanesOffset, vertical]);

  const ticks = getTicks(view, timeLength, resolution, vertical ? 34 : axisLabelWidth + 24);
  const timeToPixel = time => (time - view.min) * pixelsPerUnit;
  // Centuries stand out, unless every tick is one
  const markCenturies = resolution === 'year' && ticks.some(tick => tick.time % 100 !== 0);
  const scaleBarAt = vertical ? axisSize - SCALE_BAR - 3 : lanesSize - 3;
  const axisCenter = lanesSize + axisSize / 2 + 2; // horizontal layout

  const locate = (pointerEvent, inView = view) => {
    const box = plotRef.current.getBoundingClientRect();
    const x = pointerEvent.clientX - box.left;
    const y = pointerEvent.clientY - box.top;
    const along = vertical ? y : x;
    const across = (vertical ? x : y) - lanesOffset;
    const time = inView.min + (along / timeLength) * (inView.max - inView.min);
    const lane = Math.floor(across / laneSize);
    return {
      along,
      time,
      unit: clampUnit(Math.floor(time), inView),
      lane: lane >= 0 && lane < lanes.length ? lane : null,
    };
  };

  const handlePointerDown = (e) => {
    if (e.button !== 0) return;
    dragRef.current = { along: locate(e).along, view, moved: false };
  };

  const handlePointerMove = (e) => {
    const point = locate(e);
    const drag = dragRef.current;

    if (drag) {
      const distance = point.along - drag.along;
      if (!drag.moved && Math.abs(distance) > DRAG_THRESHOLD) {
        drag.moved = true;
        e.currentTarget.setPointerCapture(e.pointerId);
      }
      if (drag.moved) {
        onViewChange(() => panView(drag.view, fullRange, -distance / pixelsPerUnit));
        return;
      }
    }
    if (!ruler?.pinned) onRulerChange({ unit: point.unit, lane: point.lane, pinned: false });
  };

  const handlePointerUp = (e) => {
    const drag = dragRef.current;
    dragRef.current = null;
    if (!drag || drag.moved) return;

    // A click pins the ruler and the next one releases it. Touch has no hover to fall
    // back on, so there a tap elsewhere moves the pin instead.
    const { unit, lane } = locate(e);
    const release = ruler?.pinned && (e.pointerType === 'mouse' || ruler.unit === unit);
    onRulerChange({ unit, lane, pinned: !release });
  };

  const handlePointerLeave = () => {
    if (!dragRef.current && !ruler?.pinned) onRulerChange(null);
  };

  const handleKeyDown = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const current = ruler?.unit ?? Math.floor((view.min + view.max) / 2);
    const moveRuler = (unit) => {
      const next = clampUnit(unit, fullRange);
      onRulerChange({ unit: next, lane: null, pinned: true });
      onViewChange(latest => revealUnit(latest, fullRange, next));
    };
    const zoom = factor => onViewChange(latest => zoomView(latest, fullRange, factor, ruler ? current + 0.5 : undefined));

    const actions = {
      ArrowLeft: () => moveRuler(current - 1),
      ArrowUp: () => moveRuler(current - 1),
      ArrowRight: () => moveRuler(current + 1),
      ArrowDown: () => moveRuler(current + 1),
      PageUp: () => moveRuler(current - 10),
      PageDown: () => moveRuler(current + 10),
      Home: () => moveRuler(fullRange.min),
      End: () => moveRuler(fullRange.max),
      '+': () => zoom(1.5),
      '=': () => zoom(1.5),
      '-': () => zoom(1 / 1.5),
      0: () => onViewChange(() => null),
      Escape: () => onRulerChange(null),
    };
    if (actions[e.key]) {
      e.preventDefault();
      actions[e.key]();
    }
  };

  // Ctrl/Cmd + wheel (or a trackpad pinch) zooms at the pointer. A plain wheel moves
  // along the time axis while zoomed in, and scrolls the page once the end is reached.
  const handleWheel = useEffectEvent((e) => {
    const pixels = e.deltaMode === 1 ? 16 : 1;
    let change;
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const factor = Math.exp(-Math.max(-150, Math.min(150, e.deltaY * pixels)) * 0.003);
      const anchor = locate(e).time;
      change = latest => zoomView(latest, fullRange, factor, anchor);
    } else {
      const delta = (vertical ? e.deltaY : e.deltaX) * pixels / pixelsPerUnit;
      if (delta === 0 || panView(view, fullRange, delta).min === view.min) return;
      e.preventDefault();
      change = latest => panView(latest, fullRange, delta);
    }
    onViewChange(change);
    if (!ruler?.pinned) {
      const { unit, lane } = locate(e, change(view));
      onRulerChange({ unit, lane, pinned: false });
    }
  });

  useEffect(() => {
    // React registers wheel listeners as passive, which can't stop the page from scrolling
    const element = plotRef.current;
    const listener = e => handleWheel(e);
    element.addEventListener('wheel', listener, { passive: false });
    return () => element.removeEventListener('wheel', listener);
  }, [plotRef]);

  const rulerVisible = ruler && ruler.unit + 1 > view.min && ruler.unit < view.max;
  const rulerStart = rulerVisible ? Math.max(0, timeToPixel(ruler.unit)) : 0;
  const rulerEnd = rulerVisible ? Math.min(timeLength, timeToPixel(ruler.unit + 1)) : 0;
  const rulerText = ruler ? formatTimeValue(ruler.unit, resolution) : '';
  const badgeWidth = estimateTextWidth(rulerText, AXIS_FONT_SIZE, true) + 12;
  const badgeHalf = vertical ? 10 : badgeWidth / 2;
  const badgeCenter = Math.min(timeLength - badgeHalf, Math.max(badgeHalf, (rulerStart + rulerEnd) / 2));

  const activeNames = ruler
    ? events.filter(event => isActiveAt(event, ruler.unit)).map(event => `${lanes[event.lane].label} ${event.name}`)
    : [];

  return (
    <>
      <LaneHeaders
        lanes={lanes}
        vertical={vertical}
        laneSize={laneSize}
        laneGap={laneGap}
        offset={axisSize}
        onHideLane={onHideLane}
        onMoveLane={onMoveLane}
      />
      <div
        ref={plotRef}
        className={`tl-plot${isZoomed ? ' tl-plot-zoomed' : ''}`}
        style={vertical ? undefined : { height: plotHeight }}
        role="slider"
        tabIndex={0}
        aria-label={ariaLabel}
        aria-orientation={vertical ? 'vertical' : 'horizontal'}
        aria-valuemin={Math.floor(fullRange.min)}
        aria-valuemax={Math.ceil(fullRange.max) - 1}
        aria-valuenow={ruler?.unit ?? Math.floor(view.min)}
        aria-valuetext={ruler ? `${rulerText}: ${activeNames.join(', ')}` : undefined}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => { dragRef.current = null; }}
        onPointerLeave={handlePointerLeave}
        onKeyDown={handleKeyDown}
      >
        <svg width={plot.width} height={plotHeight} className="timeline-svg">
          {lanes.map((lane, i) => (
            <rect
              key={lane.id}
              {...toRect(0, lanesOffset + i * laneSize, timeLength, Math.max(0, laneSize - laneGap))}
              className="tl-lane"
            />
          ))}

          {ticks.map(({ time, index }) => {
            const century = markCenturies && time % 100 === 0;
            const along = timeToPixel(time);
            const label = formatTimeValue(time, resolution);
            const half = vertical ? 7 : estimateTextWidth(label, AXIS_FONT_SIZE) / 2;
            const labelAt = Math.min(timeLength - half, Math.max(half, along));
            return (
              <g key={index}>
                <line
                  {...toLine(along, vertical ? scaleBarAt : 0, vertical ? axisSize + lanesSize : scaleBarAt)}
                  className={`tl-gridline${century ? ' tl-gridline-century' : ''}`}
                />
                {!(rulerVisible && Math.abs(labelAt - badgeCenter) < half + badgeHalf) && (
                  <text
                    x={vertical ? scaleBarAt - 5 : labelAt}
                    y={vertical ? labelAt : axisCenter}
                    textAnchor={vertical ? 'end' : 'middle'}
                    dominantBaseline="central"
                    fontSize={AXIS_FONT_SIZE}
                    className={`tl-axis-label${century ? ' tl-axis-label-century' : ''}`}
                  >
                    {label}
                  </text>
                )}
              </g>
            );
          })}

          <rect {...toRect(0, scaleBarAt, timeLength, SCALE_BAR)} className="tl-scale-bar" />
          {[view.min, ...ticks.map(tick => tick.time)].map((from, i) => {
            const index = i > 0 ? ticks[i - 1].index : (ticks[0]?.index ?? 0) - 1;
            if (index % 2 === 0) return null;
            const start = timeToPixel(from);
            const end = i < ticks.length ? timeToPixel(ticks[i].time) : timeLength;
            return <rect key={index} {...toRect(start, scaleBarAt, end - start, SCALE_BAR)} className="tl-scale-bar-dark" />;
          })}

          <Bars bars={bars} theme={theme} />

          {/* Category renames, such as 邠寧 → 靜難軍 in 885 */}
          {lanes.map((lane, i) => lane.transitions.map(transition => {
            const time = yearToUnit(transition.year, resolution);
            if (time < view.min || time > view.max) return null;
            const across = lanesOffset + i * laneSize;
            return (
              <line
                key={`${lane.id}-${transition.year}`}
                {...toLine(timeToPixel(time), across, across + laneSize - laneGap)}
                className="tl-transition"
              />
            );
          }))}

          {rulerVisible && (
            <rect
              {...toRect(rulerStart, lanesOffset, Math.max(1.5, rulerEnd - rulerStart), lanesSize)}
              className={rulerEnd - rulerStart < 6 ? 'tl-ruler-line' : 'tl-ruler-band'}
            />
          )}

          <BarLabels bars={bars} theme={theme} />

          {rulerVisible && (
            <g className="tl-ruler">
              {bars.filter(bar => isActiveAt(bar.event, ruler.unit)).map(bar => (
                <rect
                  key={bar.event.key}
                  x={bar.x}
                  y={bar.y}
                  width={Math.max(2, bar.width)}
                  height={Math.max(2, bar.height)}
                  className="tl-active-bar"
                />
              ))}
              <rect
                x={vertical ? scaleBarAt - 2 - badgeWidth : badgeCenter - badgeWidth / 2}
                y={vertical ? badgeCenter - 10 : axisCenter - 10}
                width={badgeWidth}
                height={20}
                className="tl-ruler-badge"
              />
              <text
                x={vertical ? scaleBarAt - 2 - badgeWidth / 2 : badgeCenter}
                y={vertical ? badgeCenter : axisCenter}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={AXIS_FONT_SIZE}
                className="tl-ruler-badge-text"
              >
                {rulerText}
              </text>
            </g>
          )}
        </svg>
      </div>
    </>
  );
}

export default TimelineChart;
