import { useState } from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import Icon from './Icon';

/**
 * The heading of the chart, which becomes a text box when clicked. `onChange` gets null when
 * the box is cleared or holds `defaultTitle`, the name of the data itself (or null).
 */
function EditableTitle({ title, defaultTitle, onChange }) {
  const { t } = useLanguage();
  const [draft, setDraft] = useState(null); // null when not editing
  const [takesFocus, setTakesFocus] = useState(false);

  // After a key press the focus goes back to the title, so that the keyboard keeps its place
  const close = (byKey) => {
    setDraft(null);
    setTakesFocus(byKey);
  };

  const save = (byKey) => {
    const text = draft.trim();
    onChange(text && text !== defaultTitle ? text : null);
    close(byKey);
  };

  const handleKeyDown = (e) => {
    if (e.nativeEvent.isComposing) return; // Enter and Esc belong to the Chinese input method
    if (e.key === 'Enter') {
      e.preventDefault(); // or it would also press the title, which has the focus by then
      save(true);
    }
    if (e.key === 'Escape') close(true);
  };

  return (
    <h2 className="timeline-heading">
      {draft === null ? (
        <button
          className={`timeline-title${title ? '' : ' timeline-title-empty'}`}
          title={t('editTitleHint')}
          autoFocus={takesFocus}
          onClick={() => setDraft(title ?? '')}
        >
          {title ?? t('addTitle')}
          <Icon name="pencil" />
        </button>
      ) : (
        <input
          className="timeline-title-input"
          aria-label={t('chartTitle')}
          placeholder={defaultTitle ?? t('addTitle')}
          value={draft}
          autoFocus
          onFocus={e => e.target.select()}
          onChange={e => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={() => save(false)}
        />
      )}
    </h2>
  );
}

export default EditableTitle;
