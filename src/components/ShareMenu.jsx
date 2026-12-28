import { useRef, useState } from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import Icon from './Icon';
import { useDismiss } from './useDismiss';

const encode = encodeURIComponent;

// Pages where these sites let people write a post about a link
const SITES = [
  { name: 'X', getHref: (url, text) => `https://x.com/intent/post?text=${encode(text)}&url=${encode(url)}` },
  { name: 'Facebook', getHref: url => `https://www.facebook.com/sharer/sharer.php?u=${encode(url)}` },
  { name: 'WhatsApp', getHref: (url, text) => `https://wa.me/?text=${encode(`${text} ${url}`)}` },
  { name: 'LINE', getHref: url => `https://social-plugins.line.me/lineit/share?url=${encode(url)}` },
  { nameKey: 'weibo', getHref: (url, text) => `https://service.weibo.com/share/share.php?url=${encode(url)}&title=${encode(text)}` },
];

/**
 * Shares the address of the page, which doesn't include the user's data. Nothing is sent to
 * any site before the user picks it.
 */
function ShareMenu() {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [copyResult, setCopyResult] = useState(null); // 'linkCopied', 'linkNotCopied' or null
  const rootRef = useRef(null);

  const url = window.location.href.split(/[?#]/)[0];
  const title = t('appTitle');
  const text = `${title} · ${t('appSubtitle')}`;

  const close = () => {
    setOpen(false);
    setCopyResult(null);
  };
  useDismiss(rootRef, open, close);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopyResult('linkCopied');
    } catch {
      setCopyResult('linkNotCopied');
    }
  };

  // The share sheet of the system, with apps such as WeChat
  const handleMore = async () => {
    close();
    try {
      await navigator.share({ title, text, url });
    } catch {
      // The user closed the sheet
    }
  };

  return (
    <div className="share" ref={rootRef}>
      <button
        className="share-trigger"
        aria-label={t('share')}
        title={t('share')}
        aria-expanded={open}
        aria-controls="share-menu"
        onClick={() => (open ? close() : setOpen(true))}
      >
        <Icon name="share" />
      </button>
      {open && (
        <div className="share-menu" id="share-menu">
          <button onClick={handleCopy}>
            <Icon name={copyResult === 'linkCopied' ? 'check' : 'link'} />
            <span aria-live="polite">{t(copyResult ?? 'copyLink')}</span>
          </button>
          <a href={`mailto:?subject=${encode(title)}&body=${encode(`${text}\n${url}`)}`} onClick={close}>
            <Icon name="mail" />
            {t('email')}
          </a>
          <hr />
          {SITES.map(({ name, nameKey, getHref }) => (
            <a key={name ?? nameKey} href={getHref(url, text)} target="_blank" rel="noopener noreferrer" onClick={close}>
              {name ?? t(nameKey)}
            </a>
          ))}
          {navigator.share && (
            <>
              <hr />
              <button onClick={handleMore}>
                <Icon name="share" />
                {t('shareMore')}
              </button>
            </>
          )}
          <p>{t('shareNote')}</p>
        </div>
      )}
    </div>
  );
}

export default ShareMenu;
