import { useRef, useState } from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import { writeChartLink } from '../utils/chartLink';
import Icon from './Icon';
import Segmented from './Segmented';
import { useDismiss } from './useDismiss';

const encode = encodeURIComponent;

// Longer links don't reach every site or email program. LINE refuses them somewhere between 4,000
// and 7,500 characters, and Windows cuts off the address of an email at about 2,000.
const MAX_SITE_LINK = 4000;
const MAX_EMAIL = 2000;

// Pages where these sites let people write a post about a link
const SITES = [
  { name: 'X', getHref: (url, text) => `https://x.com/intent/post?text=${encode(text)}&url=${encode(url)}` },
  // Facebook may leave out what is after a #
  { name: 'Facebook', getHref: url => `https://www.facebook.com/sharer/sharer.php?u=${encode(url.replace('#', '?'))}` },
  { name: 'WhatsApp', getHref: (url, text) => `https://wa.me/?text=${encode(`${text} ${url}`)}` },
  { name: 'LINE', getHref: url => `https://social-plugins.line.me/lineit/share?url=${encode(url)}` },
  { nameKey: 'weibo', getHref: (url, text) => `https://service.weibo.com/share/share.php?url=${encode(url)}&title=${encode(text)}` },
];

/** One of the ways to send a link, grayed out if they don't take one of this length */
function Target({ isTooLong, href, children, ...props }) {
  return isTooLong
    ? <a role="link" aria-disabled="true">{children}</a>
    : <a href={href} {...props}>{children}</a>;
}

/**
 * Shares a link to the chart, or to the page without the user's data. Nothing is sent to any
 * site before the user picks it. `chart` is the work with its `name` and `exampleKey`, or null
 * if there is nothing to share.
 */
function ShareMenu({ chart, onDownload }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [scope, setScope] = useState('chart'); // or 'page'
  const [shared, setShared] = useState(null); // the chart when the menu was opened, and its link
  const [copyResult, setCopyResult] = useState(null); // 'linkCopied', 'linkNotCopied' or null
  const rootRef = useRef(null);

  const isChart = scope === 'chart' && shared !== null;
  const pageUrl = window.location.href.split(/[?#]/)[0];
  const url = isChart ? `${pageUrl}#${shared.link}` : pageUrl;
  const title = (isChart && shared.name) || t('appTitle');
  const text = `${title} · ${title === t('appTitle') ? t('appSubtitle') : t('appTitle')}`;

  const email = `mailto:?subject=${encode(title)}&body=${encode(`${text}\n${url}`)}`;
  const isTooLongForEmail = email.length > MAX_EMAIL;
  const isTooLongForSites = url.length > MAX_SITE_LINK;

  const getNote = () => {
    if (!isChart) return t('shareNote');
    if (shared.exampleKey) return t('shareExampleNote');
    const hasHidden = shared.selection.visible?.length < new Set(shared.data.events.map(event => event.category)).size;
    return t(hasHidden ? 'shareHiddenNote' : 'shareChartNote');
  };

  const close = () => {
    setOpen(false);
    setCopyResult(null);
  };
  useDismiss(rootRef, open, close);

  // The link takes a moment, and browsers only allow copying right after a click, so it is
  // ready before the menu is. Without a chart, or in old browsers, only the page can be shared.
  const handleOpen = async () => {
    const link = chart && await writeChartLink(chart).catch(() => null);
    setShared(link && { ...chart, link });
    setOpen(true);
  };

  const handleScopeChange = (value) => {
    setScope(value);
    setCopyResult(null);
  };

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

  const handleDownload = () => {
    close();
    onDownload();
  };

  return (
    <div className="share" ref={rootRef}>
      <button
        className="share-trigger"
        aria-label={t('share')}
        title={t('share')}
        aria-expanded={open}
        aria-controls="share-menu"
        onClick={() => (open ? close() : handleOpen())}
      >
        <Icon name="share" />
      </button>
      {open && (
        <div className="share-menu" id="share-menu">
          {shared !== null && (
            <Segmented
              label={t('shareScope')}
              value={scope}
              onChange={handleScopeChange}
              options={[{ value: 'chart', label: t('shareChart') }, { value: 'page', label: t('sharePage') }]}
            />
          )}
          <p>{getNote()}</p>
          <button onClick={handleCopy}>
            <Icon name={copyResult === 'linkCopied' ? 'check' : 'link'} />
            <span aria-live="polite">{t(copyResult ?? 'copyLink')}</span>
          </button>
          <Target isTooLong={isTooLongForEmail} href={email} onClick={close}>
            <Icon name="mail" />
            {t('email')}
          </Target>
          <hr />
          {SITES.map(({ name, nameKey, getHref }) => (
            <Target
              key={name ?? nameKey}
              isTooLong={isTooLongForSites}
              href={getHref(url, text)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={close}
            >
              {name ?? t(nameKey)}
            </Target>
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
          {(isTooLongForEmail || isTooLongForSites) && (
            <>
              <hr />
              <p>{t('linkTooLong')(url.length)}</p>
              <button onClick={handleDownload}>
                <Icon name="download" />
                {t('downloadText')}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export default ShareMenu;
