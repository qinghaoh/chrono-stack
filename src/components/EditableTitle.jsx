import { useState } from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import Icon from './Icon';
import InlineInput from './InlineInput';

/**
 * The heading of the chart, which becomes a text box when clicked. `onChange` gets null when
 * the box is cleared or holds `defaultTitle`, the name of the data itself (or null).
 */
function EditableTitle({ title, defaultTitle, onChange }) {
  const { t } = useLanguage();
  const [isEditing, setIsEditing] = useState(false);
  const [takesFocus, setTakesFocus] = useState(false);

  // After a key press the focus goes back to the title, so that the keyboard keeps its place
  const close = (byKey) => {
    setIsEditing(false);
    setTakesFocus(byKey);
  };

  return (
    <h2 className="timeline-heading">
      {isEditing ? (
        <InlineInput
          className="timeline-title-input"
          label={t('chartTitle')}
          placeholder={defaultTitle ?? t('addTitle')}
          value={title ?? ''}
          onSave={(text, byKey) => {
            onChange(text && text !== defaultTitle ? text : null);
            close(byKey);
          }}
          onCancel={() => close(true)}
        />
      ) : (
        <button
          className={`timeline-title${title ? '' : ' timeline-title-empty'}`}
          title={t('editTitleHint')}
          autoFocus={takesFocus}
          onClick={() => setIsEditing(true)}
        >
          {title ?? t('addTitle')}
          <Icon name="pencil" />
        </button>
      )}
    </h2>
  );
}

export default EditableTitle;
