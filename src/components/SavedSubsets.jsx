import { useLanguage } from '../i18n/LanguageContext';

const MAX_LISTED = 3; // categories in the name of a subset without a title

/**
 * Buttons for switching between subsets of the categories: [{ id, title, categories }],
 * where `title` is null if the user hasn't given it one
 */
function SavedSubsets({ subsets, currentId, onShow, onRemove }) {
  const { t } = useLanguage();

  return (
    <div className="subsets" role="group" aria-label={t('savedSubsets')}>
      <span className="subsets-label">{t('savedSubsets')}:</span>
      {subsets.map((subset) => {
        const labels = subset.categories.map(category => category.label);
        const name = subset.title ?? t('subsetName')(labels.slice(0, MAX_LISTED), labels.length - MAX_LISTED);
        return (
          <span key={subset.id} className="subset">
            <button
              className="subset-show"
              aria-current={subset.id === currentId || undefined}
              title={t('subsetName')(labels, 0)}
              onClick={() => onShow(subset)}
            >
              {name}
            </button>
            <button
              className="subset-remove"
              aria-label={t('removeSubset')(name)}
              title={t('removeSubset')(name)}
              onClick={() => onRemove(subset)}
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
