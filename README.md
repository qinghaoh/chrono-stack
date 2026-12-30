# Meanwhile · 共此時

A simple, interactive web application for visualizing historical events on a timeline. Built with React + Vite and SVG.

## Features

- **Categories Side by Side**: States, teams or departments each get their own column
- **Nothing Hidden**: Events that overlap within a category are shown next to each other
- **Multiple Time Resolutions**: Support for year, month, and day granularities
- **Simple Input Format**: Text-based input with intuitive syntax
- **Fits on One Screen**: The whole timeline is always visible first; labels adapt from name and dates, to name only, to a plain bar
- **Time Ruler**: Point at any moment to see what every category contains at that time
- **Saved Selections**: Keep several sets of categories and switch between them with one click
- **Your Work Stays**: Data, title, order and selections are still there after a reload, and **Undo** brings back data that was cleared or replaced
- **Zoom and Pan**: Enlarge any range with the overview strip, the mouse wheel or the keyboard
- **Horizontal or Vertical**: `Auto` picks the direction in which more names fit, as long as the chart isn't much taller than the screen. Switch it above the chart, next to the colors
- **直書**: In the narrow columns of a vertical chart, Chinese and Japanese names run from top to bottom
- **Add to the Chart**: Put an example or your own file next to what is already there, to compare them
- **Upload and Download**: Load and save data as CSV or text, and save the chart as PNG or SVG, all in the browser
- **Examples**: Each resolution has one with categories and one with overlapping events, and clicking one also switches to its resolution. By year there are also five large ones: the rulers of the Chinese states in four divided periods (770–221 BC, 266–439, 420–589 and 907–979), and the military governors of the Tang dynasty
- **Sharing**: Send a link that opens your chart, by email, to social media or anywhere you can paste it
- **Keyboard Shortcuts**: Press `Ctrl + Enter` to quickly visualize your timeline

## Demo

The application displays historical events as colored blocks on a timeline, with:

- A time axis that stays in view, along the bottom or the left side
- One lane per category, where events get narrower only while they overlap
- Each event showing its name and time period when there is room for them
- An overview strip and a readout of the time under the ruler

## Installation

This needs [Node.js](https://nodejs.org/) 22.12 or newer.

```bash
# Install dependencies
npm install

# Start the development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

See [Tests](#tests) for how to check a change.

## Usage

The question mark above the text box shows the format at a glance. Write one category per line, with its events separated by commas:

```
Category|Name:Start - End,Name:Start - End,...
```

**Example (Warring States Rulers):**

```
秦|孝公:-361 - -338,惠文王:-337 - -311,武王:-310 - -307
楚|威王:-339 - -329,怀王:-328 - -299,顷襄王:-298 - -263
齐|威王:-356 - -320,宣王:-319 - -301,湣王:-300 - -284
```

This puts the rulers of 秦, 楚 and 齐 next to each other. To add a note to an event, write it in braces after the dates: `Name:Start - End{Note}`. To rename a category at some year, write `Category{885:New name}|...`.

Leave out the category to put everything on one timeline:

```
新:9 - 25,东汉:25 - 220,魏:220 - 266,蜀:221 - 263,吴:222 - 280
```

Events in one category that overlap are shown side by side, like 魏, 蜀 and 吴 here. When one event starts in the year another ends, they share that year instead.

### Title

Start the data with `#` to give the chart a title:

```
# Warring States Rulers
秦|孝公:-361 - -338,惠文王:-337 - -311,武王:-310 - -307
```

It appears above the chart and in saved images, and names the files you download. CSV data can start with the same line. Without it, an example or an uploaded file gives the chart its name until you change the data.

Click the title above the chart to change it for the chart and its images only, for example when you show just a few of the categories. `Enter` saves it, and `Esc` cancels. Data downloads always use the title of the data. Clear the box to go back to that one. A title typed while only some categories are shown belongs to that selection, so the title of the whole chart stays as it was.

### Resolution Support

Meanwhile supports three time resolutions:

- **Year**: `Name:2020 - 2021`
- **Month**: `Name:2020-01 - 2021-12`
- **Day**: `Name:2020-01-15 - 2021-03-20`

Events that end before they start are skipped. Write BC years as negative numbers: `Bronze Age:-3300 - -1200`.

### Uploading and Downloading Data

Use **Upload File**, or drop a file anywhere on the page. Text files in the formats above and CSV files both work, and CSV can also be typed or pasted into the text box. Files are read in the browser and never sent anywhere.

A CSV file has one entry per row:

```csv
category,name,start,end,note
邠寧節度使{885:靜難軍節度使},李傀,760,760,遙領
邠寧節度使,桑如珪,760,760,
成德節度使,李寶臣,762,781,
```

- `category` and `note` are optional. The heading can also be in Chinese (`類別,名稱,開始,結束,備註`).
- To rename a category at some year, write `{year:New name}` after it on any one of its rows.
- Dates are `2020`, `2020-01` or `2020-01-15` (`2020/1/15` also works). The resolution is set from the dates in the file.
- Entries that can't be used are listed under the text box with their line numbers.
- Excel workbooks (`.xlsx`) can't be read. Save them as "CSV UTF-8" first. Note that Excel turns months such as `2020-01` into `Jan-20` unless the cells are formatted as text.

**Download CSV** opens directly in Excel. **Download Text** writes the compact format, one category per line, after the title if there is one. In CSV downloads the title is only in the file name, since other programs expect the column names first. Commas and `|` separate entries there, so inside names and notes they are replaced by `，` and `｜`.

### Coming Back Later

The page keeps the data, the title, the order and selections of the categories, the direction and the colors in the browser, and shows them again on the next visit. Each tab keeps its own chart, and a new tab starts with the latest one. The zoom and the ruler start over. Nothing is sent anywhere, but others who use the same browser can see it: **Clear** removes it.

**Clear**, an example or a file replaces everything at once. If that was your own data, or an example you have arranged, a bar at the bottom of the page offers to **Undo** it, until you visualize other data or leave the page. It also takes out data that was added.

### Adding Data to the Chart

Clicking an example or **Upload File** replaces the chart. To compare data instead, click the `+` on an example, or **Add File**. The `+` is only on examples with the resolution of the chart. The added data also goes into the text box, so everything can be edited and downloaded together.

- Categories with the same name become one, and entries that are already there are left out.
- Data without categories gets its own name as one.
- The chart keeps its title, the order and selection of its categories, and its resolution.
- Your text stays as it is, with new lines at the end. A CSV table stays a table, and gets the columns above.

### Saving the Chart

**Save PNG** and **Save SVG** above the chart save it as shown, with the current zoom, the selected categories and a pinned ruler. They include the title of the chart, if it has one. Footnotes are not included.

### Sharing a Chart

The share button at the top right makes a link to **This chart**, or to **Only the page** without your data. The chart opens with its title, the order of its categories, those that are hidden, saved selections and the direction, but without the zoom and the ruler.

- The chart is packed into the link itself, after the `#`. Browsers don't send that part to the website, so nothing is stored there, and the link works for as long as the page does. For Facebook, which may leave it out, it is after a `?`.
- Anyone who has the link can read the data in it, including hidden categories. Text that isn't visualized yet stays out.
- An example is only mentioned by its name, so its link is short. Your own data makes longer ones: about 2,000 characters for 100 entries. Whatever can't take such a link is gray, and the text file can be sent instead.
- If part of a link is missing, the page says so and shows nothing of it.

A chart that you open from a link stays in its tab. It doesn't replace the one kept in your browser until you change its data, and a bar at the bottom of the page offers to go back to your own.

### Choosing Categories

With more than 10 categories, they are chosen from a menu with a search box. It finds a category by its name, by its renames, or by the names of its events: typing `郭子儀` lists every circuit where he served, and **Show only these** puts them side by side. The menu follows the order of the chart, or pinyin and A–Z order if you tick the box.

To arrange categories, drag their names in the chart or the tags above it, or use the arrows in the menu. **Order** sorts them by start date or goes back to the order of the data. Downloads keep the arrangement, so uploading the file again restores it.

To hide a single category, point at its name in the chart and click the `×`.

To switch between several selections, choose some categories and click **Save selection**, then choose others and save those too. Each one gets a button under the categories, and you can type a name for it right away or leave the box empty to list its categories. The pencil renames it later. The name is also the title of the chart while the selection is shown. A pinned ruler keeps its time, so you can compare the selections at the same moment. They last until you load other data.

### Comparing and Zooming

| Action                             | Mouse                                               | Keyboard (chart focused)                         |
| ---------------------------------- | --------------------------------------------------- | ------------------------------------------------ |
| Compare all categories at one time | Point at the chart                                  | Arrow keys, `Page Up` / `Page Down` for 10 steps |
| Pin or release the ruler           | Click                                               | `Esc` to clear                                   |
| Zoom into a range                  | Drag across the overview strip                      |                                                  |
| Zoom in or out                     | `Ctrl` + wheel, or the `+` / `−` buttons            | `+` / `-`                                        |
| Move along the time axis           | Drag the chart, scroll, or drag the overview window |                                                  |
| Show everything                    | Double-click the overview strip, or `Fit all`       | `0`                                              |

### More Examples

**European Historical Periods (no categories):**

```
Renaissance:1300 - 1600,Age of Discovery:1400 - 1600,Reformation:1517 - 1648,Enlightenment:1685 - 1815,Industrial Revolution:1760 - 1840
```

**World Leaders:**

```
USA|Washington:1789 - 1797,Adams:1797 - 1801,Jefferson:1801 - 1809
France|Louis XVI:1774 - 1792,Napoleon:1804 - 1814
UK|George III:1760 - 1820,George IV:1820 - 1830
```

**Project Teams (Month Resolution):**

```
Frontend|React Development:2020-01 - 2020-12,Vue Migration:2021-01 - 2021-12
Backend|API v1:2020-01 - 2020-12,API v2:2021-01 - 2022-12
DevOps|CI/CD Setup:2020-01 - 2020-06,Cloud Migration:2021-01 - 2021-12
```

## Technology Stack

- **React** - UI framework
- **Vite** - Build tool and dev server
- **SVG** - Scalable vector graphics for visualization
- **CSS3** - Styling and responsive design

## Project Structure

```
meanwhile/
├── src/
│   ├── components/
│   │   ├── Timeline.jsx          # Category control, toolbar and shared zoom/ruler state
│   │   ├── TimelineChart.jsx     # SVG chart, time axis and ruler
│   │   ├── TimelineOverview.jsx  # Overview strip for zooming
│   │   ├── RulerReadout.jsx      # What each category contains at the ruler
│   │   ├── EditableTitle.jsx     # Title of the chart, changed by clicking it
│   │   ├── InlineInput.jsx       # Text box for editing a name in its place
│   │   ├── CategoryPicker.jsx    # Searchable menu for choosing and arranging categories
│   │   ├── SavedSubsets.jsx      # Buttons for switching between saved selections
│   │   ├── Masthead.jsx          # The moon, sea and passing moment behind the title
│   │   ├── ShareMenu.jsx         # Sends a link to the chart or the page
│   │   ├── FormatHelp.jsx        # Question mark that explains how to write the data
│   │   ├── ExampleCard.jsx       # Button for an example, with a miniature of its chart
│   │   ├── Segmented.jsx         # Row of choices, such as Year / Month / Day
│   │   ├── Icon.jsx              # Line icons for buttons
│   │   ├── themes.js             # Event colors
│   │   ├── DataMessages.jsx      # Results of loading data, and entries that were left out
│   │   ├── UndoBar.jsx           # Offers to undo what was done to the data
│   │   ├── useSavedWork.js       # Hook that keeps the work in the browser
│   │   ├── useDismiss.js         # Hook that closes a pop-up on Esc or a click outside
│   │   ├── useReorderDrag.js     # Hook for dragging items of a list to a new place
│   │   ├── useElementSize.js     # Hook that tracks an element's size
│   │   └── Timeline.css          # Timeline styles
│   ├── data/
│   │   ├── examples.json         # Small examples for each resolution
│   │   ├── chunqiu-zhanguo.txt   # 春秋戰國君主
│   │   ├── shiliuguo.txt         # 兩晉五胡十六國君主
│   │   ├── nanbeichao.txt        # 南北朝君主
│   │   ├── jiedushi.txt          # 唐朝藩鎮
│   │   └── wudai-shiguo.txt      # 五代十國君主
│   ├── utils/
│   │   ├── timelineParser.js     # Parse timeline data and lay it out by category
│   │   ├── csv.js                # Read and write CSV
│   │   ├── timelineFiles.js      # Uploads and downloads
│   │   ├── addData.js            # Puts two sets of data together
│   │   ├── work.js               # What the user is working on, as text and back
│   │   ├── chartLink.js          # Packs a chart into a link, and opens it again
│   │   ├── storage.js            # Storage of the browser, which may be full or turned off
│   │   ├── chartImage.js         # Save the chart as SVG or PNG
│   │   ├── barLayout.js          # Places the bars and their labels, and picks the direction
│   │   └── timelineScale.js      # Zoom math, axis ticks and label fitting
│   ├── App.jsx                # Main application component
│   ├── App.css                # Application styles
│   ├── index.css              # Global styles
│   └── main.jsx               # Application entry point
├── tests/
│   ├── unit/                  # Reading data, layout, zooming, files and the contents of the examples
│   └── browser/               # The built page in a real browser
├── .github/workflows/
│   ├── check.yml              # Lint, types, build and tests for each pull request
│   └── deploy.yml             # Publishes the main branch
├── package.json
└── README.md
```

## Tests

```bash
npm run lint
npm run typecheck      # compares the code with the types in its comments, with TypeScript
npm test               # unit tests, with Vitest
npm run test:browser   # builds the page and uses it like a person would, with Playwright
```

The browser tests need a browser, which `npx playwright install chromium` downloads once. To use an installed Edge or Chrome instead, set the environment variable `PLAYWRIGHT_CHANNEL` to `msedge` or `chrome`.

All of them run on GitHub for each pull request. A new file in `src/data` is tested without any further changes: every entry has to be readable, and it needs a title.

## Customization

### Examples

Small ones are in `src/data/examples.json`. For a larger one, save its text in `src/data` and add it to `exampleFiles` in `src/App.jsx`, with its name in `src/i18n/translations.js`. These files are loaded after the page is shown. Keep the `labelKey` of an example once it is published, because shared links refer to it.

Those included are compiled from Chinese Wikipedia: the lists of rulers ([周朝諸侯國](https://zh.wikipedia.org/wiki/周朝諸侯國君主列表), [晉朝](https://zh.wikipedia.org/wiki/晋朝君主列表), [五胡十六國](https://zh.wikipedia.org/wiki/五胡十六国君主列表), [南北朝](https://zh.wikipedia.org/wiki/南北朝君主列表), [五代十國](https://zh.wikipedia.org/wiki/五代十国君主列表)) with the articles on the rulers, and the articles on the Tang circuits. Many early dates are disputed or approximate.

### Colors

- `src/components/themes.js`: Event colors
- `:root` in `src/index.css`: Paper, ink and accent colors, the ornamental frames and the fonts of the whole page. Headings use [IM Fell English](https://www.npmjs.com/package/@fontsource/im-fell-english) (SIL Open Font License)

### Timeline Appearance

- `laneGap` in `src/components/TimelineChart.jsx`: Space between categories
- `MAX_LANE_WIDTH` in `src/utils/timelineScale.js`: Widest category in the vertical layout, before room for overlapping events
- `.tl-vertical .tl-frame` in `src/components/Timeline.css`: Height of the vertical chart

## Browser Support

Works in all modern browsers that support:

- ES6+ JavaScript
- CSS Grid and Flexbox
- SVG

## License

MIT

## Contributing

Contributions are welcome! Feel free to open issues or submit pull requests.

## Future Enhancements

- Dark mode support
- Custom color picker for events
- Import/export timeline data as JSON
