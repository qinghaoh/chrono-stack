import { useLanguage } from '../i18n/LanguageContext';
import Icon from './Icon';

/**
 * Offers to bring back work that was replaced. It stays in view, because the buttons that
 * replace work are all over the page.
 */
function UndoBar({ message, onUndo, onDismiss }) {
  const { t } = useLanguage();

  return (
    <div className="undo-bar">
      <span>{message}</span>
      <button className="undo-button" onClick={onUndo}>
        <Icon name="undo" />
        {t('undo')}
      </button>
      <button className="undo-dismiss" onClick={onDismiss} aria-label={t('dismiss')} title={t('dismiss')}>×</button>
    </div>
  );
}

export default UndoBar;
