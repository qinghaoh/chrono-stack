# Meanwhile · 共此時

A simple, interactive web application for visualizing historical events on a timeline. Built with React + Vite and SVG.

## Features

- **Dual Layering Modes**:
  - **Auto-Layering**: Events automatically distributed across layers based on time overlaps
  - **Fixed-Layering**: Category-based layers with labels (e.g., states, teams, departments)
- **Multiple Time Resolutions**: Support for year, month, and day granularities
- **Simple Input Format**: Text-based input with intuitive syntax
- **Fits on One Screen**: The whole timeline is always visible first; labels adapt from name and dates, to name only, to a plain bar
- **Time Ruler**: Point at any moment to see what every category contains at that time
- **Zoom and Pan**: Enlarge any range with the overview strip, the mouse wheel or the keyboard
- **Horizontal or Vertical**: `Auto` picks a vertical time axis for dense data, where names fit much sooner
- **Upload and Download**: Load and save data as CSV or text, and save the chart as PNG or SVG, all in the browser
- **Rich Example Datasets**: Pre-loaded examples for both layering modes and all resolutions
- **Keyboard Shortcuts**: Press `Ctrl + Enter` to quickly visualize your timeline

## Demo

The application displays historical events as colored blocks on a timeline, with:
- A time axis that stays in view, along the bottom or the left side
- One lane per category, or multiple layers when events overlap in time
- Each event showing its name and time period when there is room for them
- An overview strip and a readout of the time under the ruler

## Installation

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

## Usage

Meanwhile supports two layering modes:

### 1. Auto-Layering (Default)

Events are automatically distributed across layers based on time overlaps.

**Format:**
```
Name:Start - End, Name:Start - End, ...
```

**Example:**
```
新:9 - 25,东汉:25 - 220,魏:220 - 266,蜀:221 - 263,吴:222 - 280
```

This creates a timeline showing Chinese dynasties with automatic layering for overlapping periods (like 魏, 蜀, and 吴).

### 2. Fixed-Layering (Category-Based)

Each category gets its own dedicated layer with a label. Perfect for visualizing parallel sequences like rulers of different states, projects by different teams, etc.

**Format:**
```
Category|Name:Start - End, Category|Name:Start - End, ...
```

**Example (Warring States Rulers):**
```
秦|孝公:-361 - -338,秦|惠文王:-337 - -311,秦|武王:-310 - -307,
楚|威王:-339 - -329,楚|怀王:-328 - -299,楚|顷襄王:-298 - -263,
齐|威王:-356 - -320,齐|宣王:-319 - -301,齐|湣王:-300 - -284
```

This creates 3 fixed layers (秦, 楚, 齐), each showing the sequential rulers of that state.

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

**Download CSV** opens directly in Excel. **Download Text** writes the compact format, one category per line. Commas and `|` separate entries there, so inside names and notes they are replaced by `，` and `｜`.

### Saving the Chart

**Save PNG** and **Save SVG** above the chart save it as shown, with the current zoom, the selected layers and a pinned ruler. The title is the name of the uploaded file or example. Footnotes are not included.

### Choosing Layers

With more than 10 layers, they are chosen from a menu with a search box. It finds a layer by its name, by its renames, or by the names of its events: typing `郭子儀` lists every circuit where he served, and **Show only these** puts them side by side. The menu follows the order of the data, or pinyin and A–Z order if you tick the box. The order in the chart stays the same.

To arrange categories, drag their names in the chart or the tags above it, or use the arrows in the menu. **Order** sorts them by start date or goes back to the order of the data. Downloads keep the arrangement, so uploading the file again restores it.

To hide a single layer, point at its name in the chart and click the `×`.

### Comparing and Zooming

| Action | Mouse | Keyboard (chart focused) |
|---|---|---|
| Compare all categories at one time | Point at the chart | Arrow keys, `Page Up` / `Page Down` for 10 steps |
| Pin or release the ruler | Click | `Esc` to clear |
| Zoom into a range | Drag across the overview strip | |
| Zoom in or out | `Ctrl` + wheel, or the `+` / `−` buttons | `+` / `-` |
| Move along the time axis | Drag the chart, scroll, or drag the overview window | |
| Show everything | Double-click the overview strip, or `Fit all` | `0` |

### More Examples

**Auto-Layering - European Historical Periods:**
```
Renaissance:1300 - 1600,Age of Discovery:1400 - 1600,Reformation:1517 - 1648,Enlightenment:1685 - 1815,Industrial Revolution:1760 - 1840
```

**Fixed-Layering - World Leaders:**
```
USA|Washington:1789 - 1797,USA|Adams:1797 - 1801,USA|Jefferson:1801 - 1809,
France|Louis XVI:1774 - 1792,France|Napoleon:1804 - 1814,
UK|George III:1760 - 1820,UK|George IV:1820 - 1830
```

**Fixed-Layering - Project Teams (Month Resolution):**
```
Frontend|React Development:2020-01 - 2020-12,Frontend|Vue Migration:2021-01 - 2021-12,
Backend|API v1:2020-01 - 2020-12,Backend|API v2:2021-01 - 2022-12,
DevOps|CI/CD Setup:2020-01 - 2020-06,DevOps|Cloud Migration:2021-01 - 2021-12
```

## Technology Stack

- **React** - UI framework
- **Vite** - Build tool and dev server
- **SVG** - Scalable vector graphics for visualization
- **CSS3** - Styling and responsive design

## Project Structure

```
chrono-timeline/
├── src/
│   ├── components/
│   │   ├── Timeline.jsx          # Layer control, toolbar and shared zoom/ruler state
│   │   ├── TimelineChart.jsx     # SVG chart, time axis and ruler
│   │   ├── TimelineOverview.jsx  # Overview strip for zooming
│   │   ├── RulerReadout.jsx      # What each category contains at the ruler
│   │   ├── useElementSize.js     # Hook that tracks an element's size
│   │   └── Timeline.css          # Timeline styles
│   ├── utils/
│   │   ├── timelineParser.js     # Parse and process timeline data
│   │   └── timelineScale.js      # Zoom math, axis ticks and label fitting
│   ├── App.jsx                # Main application component
│   ├── App.css                # Application styles
│   ├── index.css              # Global styles
│   └── main.jsx               # Application entry point
├── package.json
└── README.md
```

## Customization

### Colors

- `ATLAS_THEME`, `COLORFUL_THEME` and `CLASSIC_THEME` in `src/components/Timeline.jsx`: Event colors
- `:root` in `src/index.css`: Paper, ink and accent colors and the fonts of the whole page

### Timeline Appearance

- `laneGap` in `src/components/TimelineChart.jsx`: Space between categories
- `MAX_LANE_WIDTH` in `src/utils/timelineScale.js`: Widest category in the vertical layout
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

- Export timeline as PNG/SVG image
- Dark mode support
- Custom color picker for events
- Import/export timeline data as JSON
