import { formatTimeValue, unitToYear } from '../utils/timelineParser';
import { isActiveAt } from '../utils/timelineScale';
import { useLanguage } from '../i18n/LanguageContext';

/**
 * @import { ChartEvent } from '../utils/barLayout'
 * @import { Category, Resolution } from '../utils/timelineParser'
 * @import { Theme } from './themes'
 */

/**
 * The time that is looked at, in units of the resolution, and the lane that is pointed at. It
 * follows the pointer until it is pinned.
 * @typedef {{ unit: number, lane: number | null, pinned: boolean }} Ruler
 */

/**
 * A category that was renamed goes by the name it had at the time
 * @param {Category} lane
 * @param {number} unit
 * @param {Resolution} resolution
 */
function getLabelAt(lane, unit, resolution) {
  const year = unitToYear(unit, resolution);
  return lane.transitions.filter(t => t.year <= year).at(-1)?.name ?? lane.label;
}

/**
 * Lists what every category contains at the ruler's position
 * @param {object} props
 * @param {ChartEvent[]} props.events
 * @param {Category[]} props.lanes
 * @param {Ruler | null} props.ruler
 * @param {Resolution} props.resolution
 * @param {Theme} props.theme
 * @param {() => void} props.onUnpin
 */
function RulerReadout({ events, lanes, ruler, resolution, theme, onUnpin }) {
  const { t } = useLanguage();

  if (!ruler) {
    return (
      <aside className="tl-readout tl-readout-empty">
        <p>{t('rulerHint')}</p>
        <p>{t('zoomHint')}</p>
      </aside>
    );
  }

  const active = events.filter(event => isActiveAt(event, ruler.unit));

  return (
    <aside className="tl-readout">
      <div className="tl-readout-header">
        <span className="tl-readout-time">{formatTimeValue(ruler.unit, resolution)}</span>
        {ruler.pinned && (
          <button className="small-btn" onClick={onUnpin}>{t('unpin')}</button>
        )}
      </div>
      <dl className="tl-readout-list">
        {lanes.map((lane, i) => {
          const laneEvents = active.filter(event => event.lane === i);
          return (
            <div key={lane.id} className={`tl-readout-lane${ruler.lane === i ? ' tl-readout-lane-hovered' : ''}`}>
              {lane.label !== null && <dt>{getLabelAt(lane, ruler.unit, resolution)}</dt>}
              {laneEvents.length === 0 && <dd className="tl-readout-none">—</dd>}
              {laneEvents.map(event => (
                <dd key={event.key}>
                  <span
                    className="tl-readout-key"
                    style={{
                      background: theme.colors[event.colorIndex % theme.colors.length],
                      outline: theme.outline && `1px solid ${theme.outline}`,
                    }}
                  />
                  <strong>{event.name}</strong>{' '}
                  <span className="tl-readout-dates">{event.startStr} - {event.endStr}</span>
                  {event.note && <span className="tl-readout-note">{event.note}</span>}
                </dd>
              ))}
            </div>
          );
        })}
      </dl>
    </aside>
  );
}

export default RulerReadout;
