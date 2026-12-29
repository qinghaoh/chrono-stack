import { useEffect, useEffectEvent, useRef, useState } from 'react';
import Timeline from './components/Timeline';
import DataMessages from './components/DataMessages';
import ExampleCard from './components/ExampleCard';
import FormatHelp from './components/FormatHelp';
import Icon from './components/Icon';
import Masthead from './components/Masthead';
import ShareMenu from './components/ShareMenu';
import Segmented from './components/Segmented';
import { THEMES } from './components/themes';
import { parseTimelineData } from './utils/timelineParser';
import { detectResolution, orderEvents, readTextFile, saveText, toCsv, toText } from './utils/timelineFiles';
import { useLanguage } from './i18n/LanguageContext';
import examples from './data/examples.json';
import './App.css';

const defaultData = examples.year[0].data;
const allExamples = Object.values(examples).flat();

// Larger examples by year, each in a file that is loaded once the page is shown
const exampleFiles = [
  { labelKey: 'exampleSpringAutumn', load: () => import('./data/chunqiu-zhanguo.txt?raw') },
  { labelKey: 'exampleSixteenKingdoms', load: () => import('./data/shiliuguo.txt?raw') },
  { labelKey: 'exampleSouthernNorthern', load: () => import('./data/nanbeichao.txt?raw') },
  { labelKey: 'exampleTangCircuits', load: () => import('./data/jiedushi.txt?raw') },
  { labelKey: 'exampleFiveDynasties', load: () => import('./data/wudai-shiguo.txt?raw') },
];

// categoryOrder: ids of the categories as arranged by the user, or null for the order of the data
const readData = (text, resolution) => ({ text, ...parseTimelineData(text, resolution), categoryOrder: null });

function App() {
  const { language, setLanguage, t } = useLanguage();
  const [input, setInput] = useState(defaultData);
  const [resolution, setResolution] = useState('year');
  const [orientation, setOrientation] = useState('auto');
  const [theme, setTheme] = useState('atlas');
  const [data, setData] = useState(() => readData(defaultData, 'year')); // what the chart shows
  const [chartTitle, setChartTitle] = useState(null); // typed for the chart, instead of the name of the data
  const [chartId, setChartId] = useState(0); // changes when the chart should forget everything about the last data
  const [uploaded, setUploaded] = useState(null); // { name, text }
  const [messages, setMessages] = useState([]); // [{ key, args, isError }]
  const [isDropping, setIsDropping] = useState(false);
  const [largeExamples, setLargeExamples] = useState([]);
  const fileInputRef = useRef(null);

  // Data without a title is named after its example or file, for as long as it is unchanged
  const getName = ({ title, text }) => {
    if (title) return title;
    const example = allExamples.find(({ data }) => data === text);
    if (example) return t(example.labelKey);
    return uploaded?.text === text ? uploaded.name.replace(/\.[^.]+$/, '') : null;
  };

  // The title typed for a chart stays while its data is edited, unless the data gets another title
  const showData = (newData, isOther = false) => {
    if (isOther || newData.title !== data.title) setChartTitle(null);
    if (isOther) setChartId(id => id + 1);
    setData(newData);
  };

  const handleVisualize = () => {
    showData(readData(input, resolution));
    setMessages([]);
  };

  const handleFile = async (file) => {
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

    setInput(text);
    setResolution(newResolution);
    showData(newData, true);
    setUploaded({ name: file.name, text });
    setMessages([
      { key: 'fileLoaded', args: [file.name, newData.events.length] },
      ...(encoding.startsWith('utf') ? [] : [{ key: 'fileEncoding', args: [encoding] }]),
    ]);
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

  // The page works without these, so one that can't be loaded is only left out
  useEffect(() => {
    Promise.allSettled(exampleFiles.map(async ({ labelKey, load }) => ({ labelKey, data: (await load()).default })))
      .then(results => setLargeExamples(results.flatMap(({ value }) => value ?? [])));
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

  const loadText = (text) => {
    setInput(text);
    showData(readData(text, resolution), true);
    setMessages([]);
  };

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
          <ShareMenu />
        </div>
        <h1>{t('appTitle')}</h1>
        <p className="subtitle">{t('appSubtitle')}</p>
      </header>

      <main className="app-main">
        <section className="input-section">
          <h2 className="ornament-heading"><label htmlFor="timeline-input">{t('timelineData')}</label></h2>
          <div className="input-header">
            <FormatHelp resolution={resolution} />
            <Segmented
              label={t('resolution')}
              showLabel
              value={resolution}
              onChange={handleResolutionChange}
              options={['year', 'month', 'day'].map(value => ({ value, label: t(value) }))}
            />
          </div>
          <textarea
            id="timeline-input"
            className="timeline-input"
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
              <button className="btn" title={t('uploadHint')} onClick={() => fileInputRef.current.click()}>
                <Icon name="upload" />
                {t('uploadButton')}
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
                if (file) handleFile(file);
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
          />
        </section>

        <section className="examples-section">
          <h2 className="ornament-heading">{t('examplesTitle')}</h2>
          <p className="examples-hint">{t('examplesHint')}</p>
          <div className="example-cards">
            {[...examples[resolution], ...(resolution === 'year' ? largeExamples : [])].map(({ labelKey, data: text }) => (
              <ExampleCard
                key={labelKey}
                name={t(labelKey)}
                data={text}
                resolution={resolution}
                theme={THEMES[theme]}
                isCurrent={text === data.text}
                onClick={() => loadText(text)}
              />
            ))}
          </div>
        </section>
      </main>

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
