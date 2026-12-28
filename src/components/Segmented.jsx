import { useId } from 'react';

/**
 * A row of choices, one of which is selected. `options` are [{ value, label, colors, lang }],
 * where `colors` adds a sample of them.
 */
function Segmented({ label, showLabel = false, options, value, onChange }) {
  const name = useId();
  return (
    <div className="segmented-field" role="radiogroup" aria-label={label} title={showLabel ? undefined : label}>
      {showLabel && <span className="segmented-label" aria-hidden="true">{label}</span>}
      <div className="segmented">
        {options.map(option => (
          <label key={option.value} className="segmented-option" lang={option.lang}>
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
            />
            <span>
              {option.colors && (
                <span className="segmented-colors" aria-hidden="true">
                  {option.colors.map(color => <i key={color} style={{ background: color }} />)}
                </span>
              )}
              {option.label}
            </span>
          </label>
        ))}
      </div>
    </div>
  );
}

export default Segmented;
