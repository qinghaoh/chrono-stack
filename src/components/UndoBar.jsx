import { useLanguage } from '../i18n/LanguageContext';
import Icon from './Icon';

/**
 * Tells what happened to the work, and offers to undo it if there is an `onUndo`. It stays in
 * view, because the buttons that change everything are all over the page.
 */
function UndoBar({ message, onUndo, onDismiss }) {
  const { t } = useLanguage();

  return (
    <div className="undo-bar">
      <span>{message}</span>
      {onUndo && (
        <button className="undo-button" onClick={onUndo}>
          <Icon name="undo" />
          {t('undo')}
        </button>
      )}
      <button className="undo-dismiss" onClick={onDismiss} aria-label={t('dismiss')} title={t('dismiss')}>×</button>
    </div>
  );
}

export default UndoBar;
