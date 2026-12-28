import { useMemo } from 'react';
import { getTimeRange, parseTimelineData, processEvents } from '../utils/timelineParser';

const HEIGHT = 44;

/**
 * A button for example data, with a miniature of its chart
 */
function ExampleCard({ name, data, resolution, theme, isCurrent, onClick }) {
  // One path for each color, since large examples have thousands of bars
  const paths = useMemo(() => {
    const { events, categories } = processEvents(parseTimelineData(data, resolution).events);
    const range = getTimeRange(events);
    const laneHeight = HEIGHT / categories.length;
    const barHeight = laneHeight - (categories.length > 1 ? Math.min(2.5, laneHeight * 0.3) : 0);
    const scale = 100 / (range.max - range.min);

    const bars = theme.colors.map(() => '');
    events.forEach((event, index) => event.segments.forEach(({ from, to, left, right }) => {
      const x = (from - range.min) * scale;
      const y = event.categoryId * laneHeight + left * barHeight;
      bars[index % bars.length] += `M${x} ${y}h${(to - from) * scale}v${(right - left) * barHeight}H${x}z`;
    }));
    return bars;
  }, [data, resolution, theme]);

  return (
    <button className="example-card" aria-current={isCurrent || undefined} onClick={onClick}>
      <svg viewBox={`0 0 100 ${HEIGHT}`} preserveAspectRatio="none" aria-hidden="true">
        {paths.map((path, index) => <path key={index} d={path} fill={theme.colors[index]} />)}
      </svg>
      <span>{name}</span>
    </button>
  );
}

export default ExampleCard;
