import { useMemo } from 'react';
import { getTimeRange, parseTimelineData, processEvents } from '../utils/timelineParser';

const HEIGHT = 44;

/**
 * A button for example data, with a miniature of its chart
 */
function ExampleCard({ name, data, resolution, theme, isCurrent, onClick }) {
  const { events, categories, range } = useMemo(() => {
    const processed = processEvents(parseTimelineData(data, resolution).events);
    return { ...processed, range: getTimeRange(processed.events) };
  }, [data, resolution]);
  const laneHeight = HEIGHT / categories.length;
  const barHeight = laneHeight - (categories.length > 1 ? 2.5 : 0);
  const scale = 100 / (range.max - range.min);

  return (
    <button className="example-card" aria-current={isCurrent || undefined} onClick={onClick}>
      <svg viewBox={`0 0 100 ${HEIGHT}`} preserveAspectRatio="none" aria-hidden="true">
        {events.flatMap((event, index) => event.segments.map(({ from, to, left, right }) => (
          <rect
            key={`${index}-${from}`}
            x={(from - range.min) * scale}
            y={event.categoryId * laneHeight + left * barHeight}
            width={(to - from) * scale}
            height={(right - left) * barHeight}
            fill={theme.colors[index % theme.colors.length]}
          />
        )))}
      </svg>
      <span>{name}</span>
    </button>
  );
}

export default ExampleCard;
