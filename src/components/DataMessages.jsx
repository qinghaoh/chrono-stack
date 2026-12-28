import { useLanguage } from '../i18n/LanguageContext';

const MAX_LISTED = 50;

/**
 * What happened to the latest file, and which entries of the data could not be used
 */
function DataMessages({ messages, problems }) {
  const { t } = useLanguage();

  return (
    <div className="data-messages" role="status">
      {messages.map(({ key, args, isError }) => (
        <p key={key} className={isError ? 'data-message-error' : undefined}>{t(key)(...args)}</p>
      ))}
      {problems.length > 0 && (
        <div className="data-problems">
          <p className="data-message-error">{t('problemsTitle')(problems.length)}</p>
          <ul>
            {problems.slice(0, MAX_LISTED).map(({ line, text, reason }, i) => (
              <li key={i}>
                {t('problemLine')(line)}: <code>{text}</code> ({t('problemReasons')[reason]})
              </li>
            ))}
            {problems.length > MAX_LISTED && <li>{t('problemsMore')(problems.length - MAX_LISTED)}</li>}
          </ul>
        </div>
      )}
    </div>
  );
}

export default DataMessages;
