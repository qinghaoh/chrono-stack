import { memo, useRef, useState } from 'react';
import { clampView } from '../utils/timelineScale';
import { useElementSize } from './useElementSize';

/**
 * @import { ChartEvent } from '../utils/barLayout'
 * @import { View } from '../utils/timelineScale'
 */

const HANDLE_SIZE = 6;
const DRAG_THRESHOLD = 3;

/** @typedef {{ events: ChartEvent[], laneCount: number, fullRange: View, vertical: boolean, length: number, breadth: number }} BarsProps */

const OverviewBars = memo(/** @param {BarsProps} props */ function OverviewBars({ events, laneCount, fullRange, vertical, length, breadth }) {
  const scale = length / (fullRange.max - fullRange.min);
  const laneSize = breadth / laneCount;
  return events.flatMap(event => event.segments.map(({ from, to, left, right }) => {
    const along = (from - fullRange.min) * scale;
    const size = Math.max(0.5, (to - from) * scale);
    const across = event.lane * laneSize + 0.5 + left * (laneSize - 1);
    const thickness = Math.max(1, (right - left) * (laneSize - 1));
    return (
      <rect
        key={`${event.key}-${from}`}
        x={vertical ? across : along}
        y={vertical ? along : across}
        width={vertical ? thickness : size}
        height={vertical ? size : thickness}
        className={event.colorIndex % 2 ? 'tl-overview-bar-alt' : 'tl-overview-bar'}
      />
    );
  }));
});

/**
 * Miniature of the whole timeline. Drag across it to zoom into that range, drag the
 * window to move it, drag its edges to resize it, double-click to fit everything.
 * @param {object} props
 * @param {ChartEvent[]} props.events
 * @param {number} props.laneCount
 * @param {View} props.fullRange
 * @param {View} props.view
 * @param {number} [props.rulerUnit]
 * @param {boolean} props.vertical
 * @param {string} props.title
 * @param {(change: (view: View) => View | null) => void} props.onViewChange
 */
function TimelineOverview({ events, laneCount, fullRange, view, rulerUnit, vertical, title, onViewChange }) {
  const [ref, { width, height }] = useElementSize();
  const dragRef = useRef(null);
  const [selection, setSelection] = useState(null);

  const length = vertical ? height : width;
  const breadth = vertical ? width : height;
  const scale = length / (fullRange.max - fullRange.min);
  const isZoomed = view !== fullRange;

  const pointerPosition = (e) => {
    const box = ref.current.getBoundingClientRect();
    return Math.min(length, Math.max(0, vertical ? e.clientY - box.top : e.clientX - box.left));
  };
  const toTime = position => fullRange.min + position / scale;
  const toPosition = time => (time - fullRange.min) * scale;

  const getMode = (position) => {
    if (!isZoomed) return 'select';
    if (Math.abs(position - toPosition(view.min)) <= HANDLE_SIZE) return 'start';
    if (Math.abs(position - toPosition(view.max)) <= HANDLE_SIZE) return 'end';
    return position > toPosition(view.min) && position < toPosition(view.max) ? 'move' : 'select';
  };

  const handlePointerDown = (e) => {
    if (e.button !== 0) return;
    const position = pointerPosition(e);
    dragRef.current = { position, view, mode: getMode(position), moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e) => {
    const drag = dragRef.current;
    if (!drag) return;
    const position = pointerPosition(e);
    if (!drag.moved && Math.abs(position - drag.position) <= DRAG_THRESHOLD) return;
    drag.moved = true;

    const delta = (position - drag.position) / scale;
    const { min, max } = drag.view;
    if (drag.mode === 'select') {
      setSelection([drag.position, position].map(toTime).sort((a, b) => a - b));
    } else if (drag.mode === 'move') {
      onViewChange(() => clampView({ min: min + delta, max: max + delta }, fullRange));
    } else {
      const fixed = drag.mode === 'start' ? max : min;
      const [from, to] = [fixed, toTime(position)].sort((a, b) => a - b);
      onViewChange(() => clampView({ min: from, max: to }, fullRange));
    }
  };

  const handlePointerUp = () => {
    const drag = dragRef.current;
    dragRef.current = null;
    setSelection(null);
    if (!drag || drag.mode !== 'select') return;

    if (drag.moved && selection) {
      onViewChange(() => clampView({ min: selection[0], max: selection[1] }, fullRange));
    } else if (isZoomed) {
      // A click outside the window brings it there
      const half = (view.max - view.min) / 2;
      const center = toTime(drag.position);
      onViewChange(() => clampView({ min: center - half, max: center + half }, fullRange));
    }
  };

  const cancelDrag = () => {
    dragRef.current = null;
    setSelection(null);
  };

  const windowStart = toPosition(view.min);
  const windowEnd = toPosition(view.max);
  const segment = (from, to) => vertical
    ? { x: 0, y: from, width: breadth, height: Math.max(0, to - from) }
    : { x: from, y: 0, width: Math.max(0, to - from), height: breadth };

  return (
    <div
      ref={ref}
      className="tl-overview"
      title={title}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={cancelDrag}
      onDoubleClick={() => onViewChange(() => null)}
    >
      <svg width={width} height={height} className="timeline-svg" aria-hidden="true">
        <OverviewBars
          events={events}
          laneCount={laneCount}
          fullRange={fullRange}
          vertical={vertical}
          length={length}
          breadth={breadth}
        />
        {isZoomed && (
          <>
            <rect {...segment(0, windowStart)} className="tl-overview-shade" />
            <rect {...segment(windowEnd, length)} className="tl-overview-shade" />
            <rect {...segment(windowStart, windowEnd)} className="tl-overview-window" />
            {[windowStart, windowEnd].map((edge, i) => (
              <rect key={i} {...segment(edge - HANDLE_SIZE, edge + HANDLE_SIZE)} className="tl-overview-handle" />
            ))}
          </>
        )}
        {rulerUnit !== undefined && (
          <rect {...segment(toPosition(rulerUnit), toPosition(rulerUnit) + 1.5)} className="tl-ruler-line" />
        )}
        {selection && (
          <rect {...segment(toPosition(selection[0]), toPosition(selection[1]))} className="tl-overview-selection" />
        )}
      </svg>
    </div>
  );
}

export default TimelineOverview;
