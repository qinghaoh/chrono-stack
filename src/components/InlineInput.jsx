import { useState } from 'react';

/**
 * Text box that takes the place of a name while it is edited. `onSave` gets the trimmed text
 * on Enter or when the box loses the focus, and `onCancel` is called on Esc. The second
 * argument of `onSave` tells whether it was a key, so that the focus needs a new place.
 */
function InlineInput({ value, placeholder, label, className, onSave, onCancel }) {
  const [draft, setDraft] = useState(value);

  const handleKeyDown = (e) => {
    if (e.nativeEvent.isComposing) return; // Enter and Esc belong to the Chinese input method
    if (e.key === 'Enter') {
      e.preventDefault(); // or it would also press the button that has the focus by then
      onSave(draft.trim(), true);
    }
    if (e.key === 'Escape') onCancel();
  };

  return (
    <input
      className={className}
      aria-label={label}
      placeholder={placeholder}
      value={draft}
      autoFocus
      onFocus={e => e.target.select()}
      onChange={e => setDraft(e.target.value)}
      onKeyDown={handleKeyDown}
      onBlur={() => onSave(draft.trim(), false)}
    />
  );
}

export default InlineInput;
