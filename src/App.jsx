import { useEffect, useEffectEvent, useRef, useState } from 'react';
import Timeline from './components/Timeline';
import DataMessages from './components/DataMessages';
import ExampleCard from './components/ExampleCard';
import FormatHelp from './components/FormatHelp';
import Icon from './components/Icon';
import Masthead from './components/Masthead';
import ShareMenu from './components/ShareMenu';
import Segmented from './components/Segmented';
import UndoBar from './components/UndoBar';
import { THEMES } from './components/themes';
import { loadWork, useSavedWork } from './components/useSavedWork';
import { parseTimelineData } from './utils/timelineParser';
import { addData } from './utils/addData';
import { findChartLink, openChartLink } from './utils/chartLink';
import { detectResolution, orderEvents, readTextFile, saveText, toCsv, toText } from './utils/timelineFiles';
import { NO_SELECTION, readData, restoreWork } from './utils/work';
import { useLanguage } from './i18n/LanguageContext';
import examples from './data/examples.json';
import './App.css';

/**
 * @import { Resolution } from './utils/timelineParser'
 * @import { Data, Selection, Work } from './utils/work'
 */

const defaultData = examples.year[0].data;
/** @type {Resolution[]} */
const RESOLUTIONS = ['year', 'month', 'day'];
const allExamples = RESOLUTIONS.flatMap(resolution => examples[resolution].map(example => ({ ...example, resolution })));

const withoutExtension = fileName => fileName.replace(/\.[^.]+$/, '');

// Larger examples by year, each in a file that is loaded once the page is shown
const exampleFiles = [
  { labelKey: 'exampleSpringAutumn', load: () => import('./data/chunqiu-zhanguo.txt?raw') },
  { labelKey: 'exampleSixteenKingdoms', load: () => import('./data/shiliuguo.txt?raw') },
  { labelKey: 'exampleSouthernNorthern', load: () => import('./data/nanbeichao.txt?raw') },
  { labelKey: 'exampleTangCircuits', load: () => import('./data/jiedushi.txt?raw') },
  { labelKey: 'exampleFiveDynasties', load: () => import('./data/wudai-shiguo.txt?raw') },
];

// Links also mention examples that aren't loaded yet
const loadExample = async (key) => {
  const example = allExamples.find(({ labelKey }) => labelKey === key);
  return example ? example.data : (await exampleFiles.find(({ labelKey }) => labelKey === key)?.load())?.default;
};

// The latest offer to undo that stays while the data is edited
const findLasting = offer => (offer && !offer.isLasting ? findLasting(offer.previous) : offer);

function App() {
  const { language, setLanguage, t } = useLanguage();
  const [start] = useState(() => restoreWork(loadWork(), allExamples, defaultData)); // from the last visit
  const [input, setInput] = useState(start.input);
  const [resolution, setResolution] = useState(start.resolution);
  const [orientation, setOrientation] = useState(start.orientation);
  const [theme, setTheme] = useState(start.theme);
  const [data, setData] = useState(start.data); // what the chart shows
  const [chartTitle, setChartTitle] = useState(start.chartTitle); // typed for the chart, instead of the name of the data
  const [selection, setSelection] = useState(start.selection);
  const [chartId, setChartId] = useState(0); // changes when the chart should forget everything about the last data
  const [source, setSource] = useState(start.source);
  // After something was done to all of the work: { message: { key, args }, before, after, previous,
  // isLasting }. `before` is missing if there is nothing to go back to, and `previous` is the
  // offer to make once this one was used.
  const [undo, setUndo] = useState(null);
  const [messages, setMessages] = useState([]); // [{ key, args, isError }]
  const [isDropping, setIsDropping] = useState(false);
  const [isOpening, setIsOpening] = useState(() => !!findChartLink(window.location));
  const [largeExamples, setLargeExamples] = useState([]);
  const fileInputRef = useRef(null);
  const isAddingFileRef = useRef(false); // whether the file being chosen is added to the chart
  const textBoxRef = useRef(null);

  // The large examples may not be loaded yet
  const getExampleKey = text => (
    [...allExamples, ...largeExamples].find(({ data }) => data === text)?.labelKey ?? (text === start.input ? start.exampleKey : undefined)
  );

  useSavedWork({ input, data, resolution, orientation, theme, chartTitle, source, selection, exampleKey: getExampleKey(input) });

  // Data without a title is named after its example or file, for as long as it is unchanged
  const getName = ({ title, text }) => {
    if (title) return title;
    const example = allExamples.find(({ data }) => data === text);
    if (example) return t(example.labelKey);
    return source?.text === text && source.name ? withoutExtension(source.name) : null;
  };

  /** @param {(selection: Selection) => Partial<Selection>} change gives what is different in the next one */
  const changeSelection = change => setSelection(current => ({ ...current, ...change(current) }));

  /**
   * The title typed for a chart stays while its data is edited, unless the data gets another title
   * @param {Data} newData
   */
  const showData = (newData) => {
    if (newData.title !== data.title) setChartTitle(null);
    if (newData !== data) changeSelection(() => ({ visible: null }));
    setData(newData);
  };

  // Examples can be shown again with a click, but not what the user typed or arranged
  const hasOwnWork = () => (
    [input, data.text].some(text => text.trim() && !getExampleKey(text))
    || chartTitle !== null || data.categoryOrder !== null
    || selection.visible !== null || selection.title !== null || selection.subsets.length > 0
  );

  /**
   * Everything that belongs to the data
   * @type {Work}
   */
  const work = { input, data, resolution, orientation, chartTitle, source, selection };
  /** @param {Work} next */
  const setWork = (next) => {
    setInput(next.input);
    setData(next.data);
    setResolution(next.resolution);
    setOrientation(next.orientation);
    setChartTitle(next.chartTitle);
    setSource(next.source);
    setSelection(next.selection);
  };

  // Offer to go back to the work as it is now
  const offerUndo = (message, after, isLasting = false) => {
    setUndo(earlier => ({ message, before: work, after, previous: earlier?.before ? earlier : null, isLasting }));
  };

  /**
   * Show other data. Without work to lose, an earlier offer to undo stays.
   * @param {Partial<Work>} changes
   * @param {string} messageKey
   * @param {boolean} [isLasting]
   */
  const replaceWork = (changes, messageKey, isLasting) => {
    const next = { ...work, chartTitle: null, selection: NO_SELECTION, ...changes };
    if (hasOwnWork()) offerUndo({ key: messageKey }, next, isLasting);
    setWork(next);
    setChartId(id => id + 1);
  };

  // With the keyboard, the focus would be lost along with the button
  const closeUndo = (e) => {
    setUndo(null);
    if (e.detail === 0) textBoxRef.current.focus();
  };

  const handleUndo = (e) => {
    const { before, after, previous } = undo;
    const isChanged = Object.keys(work).some(key => work[key] !== after[key]);
    closeUndo(e);
    setWork(before);
    setChartId(id => id + 1);
    setMessages([]);
    setUndo(isChanged && hasOwnWork() ? { message: { key: 'dataReplaced' }, before: work, after: before, previous } : previous);
  };

  // Put more data next to what is in the text box, which must not be empty. The user knows the
  // data by the name of its example or file.
  const addToChart = (text, name, otherName = name) => {
    const isShown = data.text === input;
    const current = isShown ? data : readData(input, resolution);
    const other = readData(text, resolution);
    const { count, data: newData, visible } = addData(current, other, {
      title: getName(current), otherName, resolution, visible: isShown ? selection.visible : null,
    });
    if (count === 0) {
      setUndo(earlier => ({ ...earlier, message: { key: 'nothingToAdd', args: [name] } }));
      return;
    }

    const next = { ...work, input: newData.text, data: newData, selection: { ...selection, visible } };
    offerUndo({ key: 'entriesAdded', args: [count, name, other.events.length - count] }, next);
    setWork(next);
  };

  const handleVisualize = () => {
    showData(readData(input, resolution));
    setMessages([]);
    if (input.trim() && !getExampleKey(input)) setUndo(findLasting); // moved on to other data
  };

  const handleFile = async (file, isAdded = false) => {
    const { text, encoding, error } = await readTextFile(file, language);
    if (error) {
      setMessages([{ key: error, args: [file.name], isError: true }]);
      return;
    }

    const newResolution = detectResolution(parseTimelineData(text, 'year').events);
    const newData = readData(text, newResolution);
    if (newData.events.length === 0) {
      setMessages([{ key: 'fileNoEntries', args: [file.name], isError: true }]);
      return;
    }

    const encodingMessages = encoding.startsWith('utf') ? [] : [{ key: 'fileEncoding', args: [encoding] }];
    if (isAdded) {
      // The list of problems is about the text box, which doesn't get these lines
      const { problems } = readData(text, resolution);
      addToChart(text, file.name, withoutExtension(file.name));
      setMessages([
        ...encodingMessages,
        ...(problems.length > 0 ? [{ key: 'fileProblems', args: [file.name, problems.map(({ line }) => line)], isError: true }] : []),
      ]);
      return;
    }

    replaceWork({ input: text, data: newData, resolution: newResolution, source: { name: file.name, text } }, 'dataReplaced');
    setMessages([{ key: 'fileLoaded', args: [file.name, newData.events.length] }, ...encodingMessages]);
  };

  const chooseFile = (isAdded) => {
    isAddingFileRef.current = isAdded;
    fileInputRef.current.click();
  };

  // A file dropped anywhere is loaded. Without this, the browser would leave the page to
  // open it.
  const handleDrag = useEffectEvent((e) => {
    if (!e.dataTransfer?.types.includes('Files')) return;
    e.preventDefault();
    setIsDropping(e.type === 'dragover');
    if (e.type === 'drop' && e.dataTransfer.files.length > 0) handleFile(e.dataTransfer.files[0]);
  });

  useEffect(() => {
    const listener = e => handleDrag(e);
    const types = ['dragover', 'dragleave', 'drop'];
    types.forEach(type => window.addEventListener(type, listener));
    return () => types.forEach(type => window.removeEventListener(type, listener));
  }, []);

  // The user didn't choose to give up their own work for the chart in a link, so the offer to go
  // back to it lasts
  const handleLink = useEffectEvent((linked) => {
    if (linked) replaceWork(linked, 'chartOpened', true);
    setMessages(linked ? [] : [{ key: 'linkFailed', args: [], isError: true }]);
    setIsOpening(false);
  });

  useEffect(() => {
    const openLink = async () => {
      const link = findChartLink(window.location);
      if (!link) return;
      // From now on the chart is kept like any other. With the link still there, reloading the
      // page would throw away what was changed.
      window.history.replaceState(null, '', window.location.pathname);
      handleLink(await openChartLink(link, loadExample).catch(() => null));
    };
    openLink();
    window.addEventListener('hashchange', openLink); // a link pasted into the address of this page
    return () => window.removeEventListener('hashchange', openLink);
  }, []);

  // If the page started with an example that has changed since the last visit, show it as it is now
  const updateExample = useEffectEvent((loaded) => {
    const example = loaded.find(({ labelKey }) => labelKey === start.exampleKey);
    if (!example || input !== start.input || input === example.data) return;
    setInput(example.data);
    if (data.text === input) showData(readData(example.data, resolution));
  });

  // The page works without these, so one that can't be loaded is only left out
  useEffect(() => {
    Promise.allSettled(exampleFiles.map(async ({ labelKey, load }) => ({ labelKey, data: (await load()).default, resolution: 'year' })))
      .then((results) => {
        const loaded = results.flatMap(result => (result.status === 'fulfilled' ? result.value : []));
        setLargeExamples(loaded);
        updateExample(loaded);
      });
  }, []);

  // Downloads hold what is in the text box, so bring the chart up to date with it first
  const handleDownload = (format) => {
    const current = data.text === input ? data : readData(input, resolution);
    showData(current);
    if (current.events.length === 0) return;
    const orderedEvents = orderEvents(current.events, current.categoryOrder);
    const fileName = getName(current) ?? t('appTitle');

    if (format === 'csv') {
      saveText(`${fileName}.csv`, toCsv(orderedEvents), 'text/csv');
      setMessages([]);
    } else {
      const { text, replacedCount } = toText(orderedEvents, current.title);
      saveText(`${fileName}.txt`, text, 'text/plain');
      setMessages(replacedCount > 0 ? [{ key: 'textReplaced', args: [replacedCount] }] : []);
    }
  };

  const handleResolutionChange = (newResolution) => {
    setResolution(newResolution);
    showData(readData(input, newResolution));
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && e.ctrlKey) {
      handleVisualize();
    }
  };

  const loadText = (text, newResolution = resolution) => {
    replaceWork({ input: text, data: readData(text, newResolution), resolution: newResolution }, text ? 'dataReplaced' : 'dataCleared');
    setMessages([]);
  };

  // The large ones are by year too, so they go before those by month and day
  const shownExamples = RESOLUTIONS.flatMap(value => [...allExamples, ...largeExamples].filter(example => example.resolution === value));

  const undoText = undo && t(undo.message.key);
  const undoMessage = undo?.message.args ? undoText(...undo.message.args) : undoText;

  return (
    <div className="app">
      <header className="app-header">
        <div className="masthead-frame"><Masthead /></div>
        <div className="header-tools">
          <Segmented
            label={t('language')}
            value={language}
            onChange={setLanguage}
            options={[
              { value: 'en', label: t('english'), lang: 'en' },
              { value: 'zh-TW', label: t('traditionalChinese'), lang: 'zh-TW' },
              { value: 'zh-CN', label: t('simplifiedChinese'), lang: 'zh-CN' },
            ]}
          />
          <ShareMenu
            chart={data.events.length > 0 ? { ...work, name: chartTitle ?? getName(data), exampleKey: getExampleKey(data.text) } : null}
            onDownload={() => handleDownload('text')}
          />
        </div>
        <h1>{t('appTitle')}</h1>
        <p className="subtitle">{t('appSubtitle')}</p>
      </header>

      <main className="app-main" aria-busy={isOpening}>
        <section className="input-section">
          <h2 className="ornament-heading"><label htmlFor="timeline-input">{t('timelineData')}</label></h2>
          <div className="input-header">
            <FormatHelp resolution={resolution} />
            <Segmented
              label={t('resolution')}
              showLabel
              value={resolution}
              onChange={handleResolutionChange}
              options={RESOLUTIONS.map(value => ({ value, label: t(value) }))}
            />
          </div>
          <textarea
            id="timeline-input"
            className="timeline-input"
            ref={textBoxRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={t('placeholders')[resolution]}
            rows={5}
          />
          <div className="button-group">
            <button className="btn btn-primary" title="Ctrl + Enter" onClick={handleVisualize}>
              {t('visualizeButton')}
            </button>
            <button className="btn" onClick={() => loadText('')}>
              {t('clearButton')}
            </button>
            <div className="file-buttons">
              <button className="btn" title={t('uploadHint')} onClick={() => chooseFile(false)}>
                <Icon name="upload" />
                {t('uploadButton')}
              </button>
              <button className="btn" title={t('addFileHint')} onClick={() => chooseFile(true)} disabled={!input.trim()}>
                <Icon name="plus" />
                {t('addFile')}
              </button>
              <button className="btn" onClick={() => handleDownload('csv')} disabled={!input.trim()}>
                <Icon name="download" />
                {t('downloadCsv')}
              </button>
              <button className="btn" onClick={() => handleDownload('text')} disabled={!input.trim()}>
                <Icon name="download" />
                {t('downloadText')}
              </button>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              hidden
              onChange={(e) => {
                const [file] = e.target.files;
                e.target.value = ''; // so that choosing the same file again also counts
                if (file) handleFile(file, isAddingFileRef.current);
              }}
            />
          </div>
          <DataMessages messages={messages} problems={data.problems} />
        </section>

        <section className="visualization-section">
          <Timeline
            key={chartId}
            events={data.events}
            title={chartTitle ?? getName(data)}
            defaultTitle={getName(data)}
            onTitleChange={setChartTitle}
            resolution={resolution}
            orientation={orientation}
            onOrientationChange={setOrientation}
            theme={theme}
            onThemeChange={setTheme}
            categoryOrder={data.categoryOrder}
            onCategoryOrderChange={categoryOrder => setData(current => ({ ...current, categoryOrder }))}
            selection={selection}
            onSelectionChange={changeSelection}
          />
        </section>

        <section className="examples-section">
          <h2 className="ornament-heading">{t('examplesTitle')}</h2>
          <p className="examples-hint">{t('examplesHint')}</p>
          <div className="example-cards">
            {shownExamples.map(({ labelKey, data: text, resolution: exampleResolution }) => (
              <ExampleCard
                key={labelKey}
                name={t(labelKey)}
                data={text}
                resolution={exampleResolution}
                theme={THEMES[theme]}
                isCurrent={text === data.text}
                onClick={() => loadText(text, exampleResolution)}
                // Years and days can't be in the same chart
                onAdd={input.trim() && text !== data.text && exampleResolution === resolution ? () => addToChart(text, t(labelKey)) : undefined}
              />
            ))}
          </div>
        </section>
      </main>

      <div role="status">
        {undo && <UndoBar message={undoMessage} onUndo={undo.before && handleUndo} onDismiss={closeUndo} />}
      </div>

      {isDropping && <div className="drop-overlay">{t('dropHere')}</div>}

      <footer className="app-footer">
        <div className="ornament-rule" aria-hidden="true" />
        <blockquote>
          <p lang="zh-TW">海上生明月，天涯共此時</p>
          {language === 'en' && <p>{t('poemTranslation')}</p>}
          <cite>{t('poemSource')}</cite>
        </blockquote>
        <p className="colophon">{t('footerText')}</p>
      </footer>
    </div>
  );
}

export default App;
