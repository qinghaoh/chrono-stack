import { useRef, useState } from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import Icon from './Icon';
import { useDismiss } from './useDismiss';

const HOVER_DELAY = 150; // ms, so that a mouse on its way to the text box doesn't open it

/**
 * A question mark that explains how to write the data. Pointing at it shows the rules for as
 * long as the mouse stays, and a click keeps them open.
 */
function FormatHelp({ resolution }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(null); // 'hover', 'pinned' or null
  const rootRef = useRef(null);
  const timerRef = useRef(null);

  useDismiss(rootRef, open !== null, () => setOpen(null));

  const handlePointerEnter = (e) => {
    if (e.pointerType !== 'mouse') return;
    timerRef.current = setTimeout(() => setOpen(current => current ?? 'hover'), HOVER_DELAY);
  };

  const handlePointerLeave = () => {
    clearTimeout(timerRef.current);
    setOpen(current => (current === 'hover' ? null : current));
  };

  const handleClick = () => {
    clearTimeout(timerRef.current);
    setOpen(current => (current === 'pinned' ? null : 'pinned'));
  };

  return (
    <div
      className="format-help"
      ref={rootRef}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
    >
      <button className="format-help-trigger" aria-expanded={open !== null} aria-controls="format-help" onClick={handleClick}>
        {t('formatHelp')}
        <Icon name="help" />
      </button>
      {open && (
        <div className="format-help-popover" id="format-help">
          <div className="format-help-panel">
            <p>{t('formatIntro')}</p>
            <pre>{t('placeholders')[resolution]}</pre>
            <dl>
              {[...t('formatRules'), t('formatDates')[resolution]].map(([code, text]) => (
                <div key={code}>
                  <dt><code>{code}</code></dt>
                  <dd>{text}</dd>
                </div>
              ))}
            </dl>
            <p>{t('formatCsv')} <code>{t('csvColumns')}</code></p>
          </div>
        </div>
      )}
    </div>
  );
}

export default FormatHelp;
