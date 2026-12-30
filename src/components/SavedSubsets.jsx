import { useState } from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import Icon from './Icon';
import InlineInput from './InlineInput';

/**
 * @import { Category } from '../utils/timelineParser'
 * @import { Subset } from '../utils/work'
 */

const MAX_LISTED = 3; // categories in the name of a subset without a title

/**
 * Buttons for switching between subsets of the categories. The one with `renamingId` has a
 * text box for its name.
 * @param {object} props
 * @param {(Subset & { categories: Category[] })[]} props.subsets
 * @param {number} [props.currentId]
 * @param {number | null} props.renamingId
 * @param {(categories: Category[]) => void} props.onShow
 * @param {(id: number) => void} props.onRemove
 * @param {(id: number | null) => void} props.onRenamingChange
 * @param {(id: number, title: string | null) => void} props.onRename
 */
function SavedSubsets({ subsets, currentId, renamingId, onShow, onRemove, onRenamingChange, onRename }) {
  const { t } = useLanguage();
  const [focusedId, setFocusedId] = useState(null); // takes the focus after a key closed its text box

  const close = (id, byKey) => {
    onRenamingChange(null);
    setFocusedId(byKey ? id : null);
  };

  // Closing the text box moves the buttons after it, so when one of them is pressed, the box
  // stays until the click has reached it
  const isOutsideBox = e => renamingId !== null && !e.target.closest('input');
  const handleMouseDown = (e) => {
    if (isOutsideBox(e)) e.preventDefault(); // keeps the focus in the box
  };
  const handleClickCapture = (e) => {
    if (isOutsideBox(e)) /** @type {HTMLElement} */ (document.activeElement).blur(); // saves the name
  };

  return (
    <div
      className="subsets"
      role="group"
      aria-label={t('savedSubsets')}
      onMouseDown={handleMouseDown}
      onClickCapture={handleClickCapture}
    >
      <span className="subsets-label">{t('savedSubsets')}:</span>
      {subsets.map(({ id, title, categories }) => {
        const labels = categories.map(category => category.label);
        const defaultName = t('subsetName')(labels.slice(0, MAX_LISTED), labels.length - MAX_LISTED);
        const name = title ?? defaultName;

        if (id === renamingId) {
          return (
            <InlineInput
              key={id}
              className="subset-input"
              label={t('subsetNameLabel')}
              placeholder={defaultName}
              value={title ?? ''}
              onSave={(text, byKey) => {
                onRename(id, text && text !== defaultName ? text : null);
                close(id, byKey);
              }}
              onCancel={() => close(id, true)}
            />
          );
        }

        return (
          <span key={id} className="subset">
            <button
              className="subset-show"
              aria-current={id === currentId || undefined}
              title={t('subsetName')(labels, 0)}
              autoFocus={id === focusedId}
              onClick={() => onShow(categories)}
            >
              {name}
            </button>
            <button aria-label={t('renameSubset')(name)} title={t('renameSubset')(name)} onClick={() => onRenamingChange(id)}>
              <Icon name="pencil" />
            </button>
            <button
              className="subset-remove"
              aria-label={t('removeSubset')(name)}
              title={t('removeSubset')(name)}
              onClick={() => onRemove(id)}
            >
              ×
            </button>
          </span>
        );
      })}
    </div>
  );
}

export default SavedSubsets;
