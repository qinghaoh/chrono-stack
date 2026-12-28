import { useEffect, useEffectEvent, useRef, useState } from 'react';
import Timeline from './components/Timeline';
import DataMessages from './components/DataMessages';
import { CSV_COLUMNS } from './utils/csv';
import { parseTimelineData } from './utils/timelineParser';
import { detectResolution, orderEvents, readTextFile, saveText, toCsv, toText } from './utils/timelineFiles';
import { useLanguage } from './i18n/LanguageContext';
import examplesData from './data/examples.json';
import './App.css';

const { defaultData, examples } = examplesData;
const allExamples = Object.values(examples).flatMap(byResolution => Object.values(byResolution).flat());

// layerOrder: ids of the layers as arranged by the user, or null for the order of the data
const readData = (text, resolution) => ({ text, ...parseTimelineData(text, resolution), layerOrder: null });

function App() {
  const { language, setLanguage, t } = useLanguage();
  const [input, setInput] = useState(defaultData);
  const [resolution, setResolution] = useState('year');
  const [orientation, setOrientation] = useState('auto');
  const [theme, setTheme] = useState('atlas');
  const [data, setData] = useState(() => readData(defaultData, 'year')); // what the chart shows
  const [uploaded, setUploaded] = useState(null); // { name, text }
  const [messages, setMessages] = useState([]); // [{ key, args, isError }]
  const [isDropping, setIsDropping] = useState(false);
  const fileInputRef = useRef(null);

  // Name the data after its example or file, for as long as it is unchanged
  const example = allExamples.find(({ data: text }) => text === data.text);
  const title = (example && t(example.labelKey)) ??
    (uploaded?.text === data.text ? uploaded.name.replace(/\.[^.]+$/, '') : t('appTitle'));

  const handleVisualize = () => {
    setData(readData(input, resolution));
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
    setData(newData);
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

  // Downloads hold what is in the text box, so bring the chart up to date with it first
  const handleDownload = (format) => {
    const current = data.text === input ? data : readData(input, resolution);
    setData(current);
    if (current.events.length === 0) return;
    const orderedEvents = orderEvents(current.events, current.layerOrder);

    if (format === 'csv') {
      saveText(`${title}.csv`, toCsv(orderedEvents), 'text/csv');
      setMessages([]);
    } else {
      const { text, replacedCount } = toText(orderedEvents);
      saveText(`${title}.txt`, text, 'text/plain');
      setMessages(replacedCount > 0 ? [{ key: 'textReplaced', args: [replacedCount] }] : []);
    }
  };

  const handleResolutionChange = (newResolution) => {
    setResolution(newResolution);
    setData(readData(input, newResolution));
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && e.ctrlKey) {
      handleVisualize();
    }
  };

  const loadText = (text) => {
    setInput(text);
    setData(readData(text, resolution));
    setMessages([]);
  };

  const renderExampleButtons = (exampleList) => (
    <div className="example-buttons">
      {exampleList.map((example, index) => (
        <button
          key={index}
          className="btn btn-example"
          onClick={() => loadText(example.data)}
        >
          {t(example.labelKey)}
        </button>
      ))}
    </div>
  );

  return (
    <div className="app">
      <header className="app-header">
        <h1>{t('appTitle')}</h1>
        <p className="subtitle">{t('appSubtitle')}</p>
      </header>

      <main className="app-main">
        <div className="input-section">
          <div className="input-header">
            <label htmlFor="timeline-input" className="input-label">
              {t('timelineData')}
              <span className="input-hint">
                {t('formatHint')}: {t('formats')[resolution]}
              </span>
            </label>
            <div className="controls-group">
              <div className="resolution-selector">
                <label htmlFor="resolution" className="resolution-label">
                  {t('resolution')}:
                </label>
                <select
                  id="resolution"
                  className="resolution-select"
                  value={resolution}
                  onChange={(e) => handleResolutionChange(e.target.value)}
                >
                  <option value="year">{t('year')}</option>
                  <option value="month">{t('month')}</option>
                  <option value="day">{t('day')}</option>
                </select>
              </div>
              <div className="orientation-selector">
                <label htmlFor="orientation" className="orientation-label">
                  {t('orientation')}:
                </label>
                <select
                  id="orientation"
                  className="orientation-select"
                  value={orientation}
                  onChange={(e) => setOrientation(e.target.value)}
                >
                  <option value="auto">{t('auto')}</option>
                  <option value="horizontal">{t('horizontal')}</option>
                  <option value="vertical">{t('vertical')}</option>
                </select>
              </div>
              <div className="theme-selector">
                <label htmlFor="theme" className="theme-label">
                  {t('theme')}:
                </label>
                <select
                  id="theme"
                  className="theme-select"
                  value={theme}
                  onChange={(e) => setTheme(e.target.value)}
                >
                  <option value="atlas">{t('atlas')}</option>
                  <option value="colorful">{t('colorful')}</option>
                  <option value="classic">{t('classic')}</option>
                </select>
              </div>
              <div className="language-selector">
                <label htmlFor="language" className="language-label">
                  {t('language')}:
                </label>
                <select
                  id="language"
                  className="language-select"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                >
                  <option value="en">{t('english')}</option>
                  <option value="zh-TW">{t('traditionalChinese')}</option>
                  <option value="zh-CN">{t('simplifiedChinese')}</option>
                </select>
              </div>
            </div>
          </div>
          <textarea
            id="timeline-input"
            className="timeline-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder={t('placeholders')[resolution]}
            rows={5}
          />
          <div className="button-group">
            <button className="btn btn-primary" onClick={handleVisualize}>
              {t('visualizeButton')}
            </button>
            <button className="btn btn-secondary" onClick={() => loadText('')}>
              {t('clearButton')}
            </button>
            <div className="file-buttons">
              <button className="btn btn-secondary" onClick={() => fileInputRef.current.click()}>
                {t('uploadButton')}
              </button>
              <button className="btn btn-secondary" onClick={() => handleDownload('csv')} disabled={!input.trim()}>
                {t('downloadCsv')}
              </button>
              <button className="btn btn-secondary" onClick={() => handleDownload('text')} disabled={!input.trim()}>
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
          <p className="keyboard-hint">
            {t('keyboardHint')} <kbd>Ctrl + Enter</kbd> {t('toVisualize')}
          </p>
          <p className="keyboard-hint">
            {t('dropHint')} {t('csvHint')} <code>{CSV_COLUMNS.join(',')}</code>
          </p>
        </div>

        <div className="visualization-section">
          <Timeline
            events={data.events}
            title={title}
            resolution={resolution}
            orientation={orientation}
            theme={theme}
            layerOrder={data.layerOrder}
            onLayerOrderChange={layerOrder => setData(current => ({ ...current, layerOrder }))}
          />
        </div>

        <div className="examples-section">
          <h3>{t('examplesAutoTitle')}</h3>
          <p className="examples-hint">
            {t('examplesAutoHint')}
          </p>
          {examples.auto[resolution] && renderExampleButtons(examples.auto[resolution])}
        </div>

        <div className="examples-section">
          <h3>{t('examplesFixedTitle')}</h3>
          <p className="examples-hint">
            {t('examplesFixedHint')} <code>{t('fixedFormat')}</code>
          </p>
          {examples.fixed[resolution] && renderExampleButtons(examples.fixed[resolution])}
        </div>
      </main>

      {isDropping && <div className="drop-overlay">{t('dropHere')}</div>}

      <footer className="app-footer">
        <p>{t('footerText')} | {t('dataFormat')}: {t('footerFormat')}</p>
      </footer>
    </div>
  );
}

export default App;
