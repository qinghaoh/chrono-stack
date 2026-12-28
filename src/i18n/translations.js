export const translations = {
  en: {
    // Header
    appTitle: 'Meanwhile',
    appSubtitle: 'One moment, everywhere at once',

    // Input Section
    timelineData: 'Timeline Data',
    formatHint: 'Format',
    resolution: 'Resolution',
    orientation: 'Orientation',
    language: 'Language',
    visualizeButton: 'Visualize Timeline',
    clearButton: 'Clear',
    keyboardHint: 'Tip: Press',
    toVisualize: 'to visualize',

    // Upload and Download
    uploadButton: 'Upload File',
    downloadCsv: 'Download CSV',
    downloadText: 'Download Text',
    dropHint: 'You can also drop a CSV or text file anywhere on this page. Files stay on your computer.',
    dropHere: 'Drop the file to load it',
    fileLoaded: (name, count) => `Loaded ${count.toLocaleString('en')} ${count === 1 ? 'entry' : 'entries'} from ${name}.`,
    fileEncoding: (encoding) => `The file is not in UTF-8, so it was read as ${encoding.toUpperCase()}. If the names look wrong, save it again as “CSV UTF-8”.`,
    fileNoEntries: (name) => `No entries could be read from ${name}, so nothing was changed.`,
    fileIsExcel: (name) => `${name} is an Excel workbook. In Excel, use Save As and choose “CSV UTF-8”, then upload that file.`,
    fileTooLarge: (name) => `${name} is larger than 10 MB.`,
    fileUnreadable: (name) => `${name} is not a text file that can be read.`,
    textReplaced: (count) => `Commas and | separate entries in the text format, so they were changed to ， and ｜ in ${count.toLocaleString('en')} ${count === 1 ? 'place' : 'places'}. The CSV download keeps them.`,
    problemsTitle: (count) => `${count.toLocaleString('en')} ${count === 1 ? 'entry was' : 'entries were'} left out`,
    problemLine: (line) => `Line ${line}`,
    problemReasons: {
      format: 'not in a known format',
      name: 'has no name',
      dates: 'start or end is not a date',
      order: 'ends before it starts',
    },
    problemsMore: (count) => `and ${count.toLocaleString('en')} more`,
    csvHint: 'CSV columns:',

    // Data formats and sample input, by resolution
    formats: {
      year: 'Category|Name:2020 - 2021',
      month: 'Category|Name:2020-01 - 2021-12',
      day: 'Category|Name:2020-01-15 - 2021-03-20',
    },
    placeholders: {
      year: '秦|孝公:-361 - -338,惠文王:-337 - -311\n楚|威王:-339 - -329,怀王:-328 - -299',
      month: 'Team A|Design:2020-01 - 2020-03,Build:2020-04 - 2020-09\nTeam B|Research:2020-02 - 2020-06',
      day: 'Team A|Sprint 1:2020-01-01 - 2020-01-14,Sprint 2:2020-01-15 - 2020-01-28\nTeam B|Testing:2020-01-08 - 2020-01-20',
    },

    // Resolution Options
    year: 'Year',
    month: 'Month',
    day: 'Day',

    // Orientation Options
    auto: 'Auto',
    horizontal: 'Horizontal',
    vertical: 'Vertical',

    // Theme Options
    theme: 'Theme',
    atlas: 'Atlas',
    colorful: 'Colorful',
    classic: 'Classic',

    // Language Options
    english: 'English',
    traditionalChinese: '繁體中文',
    simplifiedChinese: '简体中文',

    // Empty State
    emptyState: 'Enter timeline data to visualize',
    noCategoriesSelected: 'No categories selected. Check at least one to display.',

    // Category Control
    categories: 'Categories',
    all: 'All',
    none: 'None',
    uncategorized: 'Uncategorized',
    categoriesAll: (total) => `All ${total}`,
    categoriesSome: (count, total) => `${count} of ${total}`,
    categorySearch: 'Find a category, or a name inside it',
    showOnlyMatches: (count) => (count === 1 ? 'Show only this one' : `Show only these ${count}`),
    addMatches: 'Select all',
    removeMatches: 'Clear',
    sortCategories: 'Sort A–Z (pinyin)',
    showOnly: 'Only',
    hideCategory: (name) => `Hide ${name}`,
    noMatches: 'Nothing found',
    arrange: 'Arrange',
    order: 'Order',
    orderData: 'As in the data',
    orderStart: 'By start date',
    orderCustom: 'Custom',
    moveEarlier: (name) => `Move ${name} earlier`,
    moveLater: (name) => `Move ${name} later`,
    dragHint: 'Drag to move',

    // Zoom and Ruler
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    fitAll: 'Fit all',
    zoomHint: 'Drag on the overview strip or Ctrl + scroll to zoom.',
    overviewHint: 'Drag to zoom into a range. Double-click to show everything.',
    rulerLabel: 'Time ruler',
    rulerHint: 'Point at the chart to see what every category contains at that moment. Click to pin it, or use the arrow keys to step.',
    unpin: 'Unpin',

    // Chart Image
    savePng: 'Save PNG',
    saveSvg: 'Save SVG',
    saveImageHint: 'Save the chart as shown, with the current zoom and categories',
    imageFailed: 'The image could not be created. Try SVG, or show fewer categories.',

    // Examples
    examplesTitle: 'Examples',
    examplesHint: 'The part before | is the category, and each one gets its own column. Without it, everything goes on one timeline. Entries that overlap are shown side by side.',

    // Example Buttons
    exampleChineseDynasties: 'Chinese Dynasties',
    exampleEuropeanPeriods: 'European Periods',
    exampleHistoricalAges: 'Historical Ages',
    exampleProjectQuarters: 'Project Quarters',
    exampleSeasons: 'Seasons 2024-2025',
    exampleProjectPhases: 'Project Phases',
    exampleSprints: 'Sprints',
    exampleDevCycle: 'Development Cycle',
    exampleWeeklySchedule: 'Weekly Schedule',
    exampleWarringStates: 'Warring States Rulers',
    exampleWorldLeaders: 'World Leaders 1760-1840',
    exampleProjectTeams: 'Project Teams 2020-2023',
    exampleDepartments: 'Department Initiatives',
    exampleTeamMembers: 'Team Member Projects',
    exampleMultiTeamSprints: 'Multi-Team Sprints',
    exampleRoomBookings: 'Room Bookings',

    // Footer
    footerText: 'Created with React + Vite',
    poemTranslation: 'The bright moon rises over the sea; far apart, we share this moment.',
    poemSource: 'Zhang Jiuling, 8th century',
  },

  'zh-TW': {
    // Header
    appTitle: '共此時',
    appSubtitle: '同一時刻，天下各方',

    // Input Section
    timelineData: '時間線數據',
    formatHint: '格式',
    resolution: '時間解析度',
    orientation: '方向',
    language: '語言',
    visualizeButton: '產生時間線',
    clearButton: '清除',
    keyboardHint: '提示：按',
    toVisualize: '來產生',

    // Upload and Download
    uploadButton: '上傳檔案',
    downloadCsv: '下載 CSV',
    downloadText: '下載文字檔',
    dropHint: '也可以把 CSV 或文字檔拖放到頁面任何地方。檔案只留在您的電腦上。',
    dropHere: '放開以載入檔案',
    fileLoaded: (name, count) => `已從 ${name} 載入 ${count.toLocaleString('en')} 筆。`,
    fileEncoding: (encoding) => `檔案不是 UTF-8 編碼，已按 ${encoding.toUpperCase()} 讀取。如果名稱顯示不正確，請另存為「CSV UTF-8」。`,
    fileNoEntries: (name) => `無法從 ${name} 讀取任何資料，因此沒有變更。`,
    fileIsExcel: (name) => `${name} 是 Excel 活頁簿。請在 Excel 中另存新檔，選擇「CSV UTF-8」，再上傳該檔案。`,
    fileTooLarge: (name) => `${name} 超過 10 MB。`,
    fileUnreadable: (name) => `${name} 不是可以讀取的文字檔。`,
    textReplaced: (count) => `文字格式以逗號和 | 分隔資料，因此有 ${count.toLocaleString('en')} 處改成了「，」和「｜」。下載 CSV 可保留原樣。`,
    problemsTitle: (count) => `有 ${count.toLocaleString('en')} 筆未能使用`,
    problemLine: (line) => `第 ${line} 行`,
    problemReasons: {
      format: '格式無法辨認',
      name: '沒有名稱',
      dates: '開始或結束不是日期',
      order: '結束早於開始',
    },
    problemsMore: (count) => `另有 ${count.toLocaleString('en')} 筆`,
    csvHint: 'CSV 欄位：',

    // Data formats and sample input, by resolution
    formats: {
      year: '類別|名稱:2020 - 2021',
      month: '類別|名稱:2020-01 - 2021-12',
      day: '類別|名稱:2020-01-15 - 2021-03-20',
    },
    placeholders: {
      year: '秦|孝公:-361 - -338,惠文王:-337 - -311\n楚|威王:-339 - -329,懷王:-328 - -299',
      month: 'A 組|設計:2020-01 - 2020-03,製作:2020-04 - 2020-09\nB 組|研究:2020-02 - 2020-06',
      day: 'A 組|衝刺 1:2020-01-01 - 2020-01-14,衝刺 2:2020-01-15 - 2020-01-28\nB 組|測試:2020-01-08 - 2020-01-20',
    },

    // Resolution Options
    year: '年',
    month: '月',
    day: '日',

    // Orientation Options
    auto: '自動',
    horizontal: '水平',
    vertical: '垂直',

    // Theme Options
    theme: '主題',
    atlas: '地圖集',
    colorful: '彩色',
    classic: '經典',

    // Language Options
    english: 'English',
    traditionalChinese: '繁體中文',
    simplifiedChinese: '简体中文',

    // Empty State
    emptyState: '輸入時間線數據以進行可視化',
    noCategoriesSelected: '未選擇任何類別。請至少勾選一個。',

    // Category Control
    categories: '類別',
    all: '全選',
    none: '全不選',
    uncategorized: '未分類',
    categoriesAll: (total) => `全部 ${total} 個`,
    categoriesSome: (count, total) => `已選 ${count} / ${total}`,
    categorySearch: '搜尋類別，或其中的名稱',
    showOnlyMatches: (count) => `只顯示這 ${count} 個`,
    addMatches: '全選',
    removeMatches: '取消選取',
    sortCategories: '按拼音排序',
    showOnly: '只看',
    hideCategory: (name) => `隱藏${name}`,
    noMatches: '找不到符合的項目',
    arrange: '排列',
    order: '順序',
    orderData: '按資料順序',
    orderStart: '按起始時間',
    orderCustom: '自訂',
    moveEarlier: (name) => `將${name}往前移`,
    moveLater: (name) => `將${name}往後移`,
    dragHint: '拖曳可移動',

    // Zoom and Ruler
    zoomIn: '放大',
    zoomOut: '縮小',
    fitAll: '顯示全部',
    zoomHint: '在總覽條上拖曳，或按住 Ctrl 滾動來縮放。',
    overviewHint: '拖曳以放大某個範圍，按兩下顯示全部',
    rulerLabel: '時間標尺',
    rulerHint: '將游標移到圖表上，即可對照各類別在同一時間的內容。點一下可固定，也可用方向鍵逐格移動。',
    unpin: '取消固定',

    // Chart Image
    savePng: '儲存 PNG',
    saveSvg: '儲存 SVG',
    saveImageHint: '按目前的縮放和類別儲存圖表',
    imageFailed: '無法產生圖片。請改用 SVG，或減少顯示的類別。',

    // Examples
    examplesTitle: '範例',
    examplesHint: '| 之前是類別，每個類別各佔一欄。省略類別時，所有內容放在同一條時間線上。時間重疊的內容會並排顯示。',

    // Example Buttons
    exampleChineseDynasties: '中國朝代',
    exampleEuropeanPeriods: '歐洲歷史時期',
    exampleHistoricalAges: '歷史時代',
    exampleProjectQuarters: '專案季度',
    exampleSeasons: '四季 2024-2025',
    exampleProjectPhases: '專案階段',
    exampleSprints: '衝刺',
    exampleDevCycle: '開發週期',
    exampleWeeklySchedule: '每週時程',
    exampleWarringStates: '戰國時期君主（秦楚齊）',
    exampleWorldLeaders: '世界領袖 1760-1840',
    exampleProjectTeams: '專案團隊 2020-2023',
    exampleDepartments: '部門計劃',
    exampleTeamMembers: '團隊成員專案',
    exampleMultiTeamSprints: '多團隊衝刺',
    exampleRoomBookings: '會議室預訂',

    // Footer
    footerText: '使用 React + Vite 創建',
    poemSource: '張九齡〈望月懷遠〉',
  },

  'zh-CN': {
    // Header
    appTitle: '共此时',
    appSubtitle: '同一时刻，天下各方',

    // Input Section
    timelineData: '时间线数据',
    formatHint: '格式',
    resolution: '时间解析度',
    orientation: '方向',
    language: '语言',
    visualizeButton: '生成时间线',
    clearButton: '清除',
    keyboardHint: '提示：按',
    toVisualize: '来生成',

    // Upload and Download
    uploadButton: '上传文件',
    downloadCsv: '下载 CSV',
    downloadText: '下载文本',
    dropHint: '也可以把 CSV 或文本文件拖放到页面任何地方。文件只留在您的电脑上。',
    dropHere: '松开以载入文件',
    fileLoaded: (name, count) => `已从 ${name} 载入 ${count.toLocaleString('en')} 条。`,
    fileEncoding: (encoding) => `文件不是 UTF-8 编码，已按 ${encoding.toUpperCase()} 读取。如果名称显示不正确，请另存为“CSV UTF-8”。`,
    fileNoEntries: (name) => `无法从 ${name} 读取任何数据，因此没有更改。`,
    fileIsExcel: (name) => `${name} 是 Excel 工作簿。请在 Excel 中另存为“CSV UTF-8”，再上传该文件。`,
    fileTooLarge: (name) => `${name} 超过 10 MB。`,
    fileUnreadable: (name) => `${name} 不是可以读取的文本文件。`,
    textReplaced: (count) => `文本格式以逗号和 | 分隔数据，因此有 ${count.toLocaleString('en')} 处改成了“，”和“｜”。下载 CSV 可保留原样。`,
    problemsTitle: (count) => `有 ${count.toLocaleString('en')} 条未能使用`,
    problemLine: (line) => `第 ${line} 行`,
    problemReasons: {
      format: '格式无法识别',
      name: '没有名称',
      dates: '开始或结束不是日期',
      order: '结束早于开始',
    },
    problemsMore: (count) => `另有 ${count.toLocaleString('en')} 条`,
    csvHint: 'CSV 列：',

    // Data formats and sample input, by resolution
    formats: {
      year: '类别|名称:2020 - 2021',
      month: '类别|名称:2020-01 - 2021-12',
      day: '类别|名称:2020-01-15 - 2021-03-20',
    },
    placeholders: {
      year: '秦|孝公:-361 - -338,惠文王:-337 - -311\n楚|威王:-339 - -329,怀王:-328 - -299',
      month: 'A 组|设计:2020-01 - 2020-03,制作:2020-04 - 2020-09\nB 组|研究:2020-02 - 2020-06',
      day: 'A 组|冲刺 1:2020-01-01 - 2020-01-14,冲刺 2:2020-01-15 - 2020-01-28\nB 组|测试:2020-01-08 - 2020-01-20',
    },

    // Resolution Options
    year: '年',
    month: '月',
    day: '日',

    // Orientation Options
    auto: '自动',
    horizontal: '水平',
    vertical: '垂直',

    // Theme Options
    theme: '主题',
    atlas: '地图集',
    colorful: '彩色',
    classic: '经典',

    // Language Options
    english: 'English',
    traditionalChinese: '繁體中文',
    simplifiedChinese: '简体中文',

    // Empty State
    emptyState: '输入时间线数据以进行可视化',
    noCategoriesSelected: '未选择任何类别。请至少勾选一个。',

    // Category Control
    categories: '类别',
    all: '全选',
    none: '全不选',
    uncategorized: '未分类',
    categoriesAll: (total) => `全部 ${total} 个`,
    categoriesSome: (count, total) => `已选 ${count} / ${total}`,
    categorySearch: '搜索类别，或其中的名称',
    showOnlyMatches: (count) => `只显示这 ${count} 个`,
    addMatches: '全选',
    removeMatches: '取消选择',
    sortCategories: '按拼音排序',
    showOnly: '只看',
    hideCategory: (name) => `隐藏${name}`,
    noMatches: '找不到符合的项目',
    arrange: '排列',
    order: '顺序',
    orderData: '按数据顺序',
    orderStart: '按起始时间',
    orderCustom: '自定义',
    moveEarlier: (name) => `将${name}往前移`,
    moveLater: (name) => `将${name}往后移`,
    dragHint: '拖动可移动',

    // Zoom and Ruler
    zoomIn: '放大',
    zoomOut: '缩小',
    fitAll: '显示全部',
    zoomHint: '在总览条上拖动，或按住 Ctrl 滚动来缩放。',
    overviewHint: '拖动以放大某个范围，双击显示全部',
    rulerLabel: '时间标尺',
    rulerHint: '将鼠标移到图表上，即可对照各类别在同一时间的内容。点击可固定，也可用方向键逐格移动。',
    unpin: '取消固定',

    // Chart Image
    savePng: '保存 PNG',
    saveSvg: '保存 SVG',
    saveImageHint: '按当前的缩放和类别保存图表',
    imageFailed: '无法生成图片。请改用 SVG，或减少显示的类别。',

    // Examples
    examplesTitle: '示例',
    examplesHint: '| 之前是类别，每个类别各占一栏。省略类别时，所有内容放在同一条时间线上。时间重叠的内容会并排显示。',

    // Example Buttons
    exampleChineseDynasties: '中国朝代',
    exampleEuropeanPeriods: '欧洲历史时期',
    exampleHistoricalAges: '历史时代',
    exampleProjectQuarters: '项目季度',
    exampleSeasons: '四季 2024-2025',
    exampleProjectPhases: '项目阶段',
    exampleSprints: '冲刺',
    exampleDevCycle: '开发周期',
    exampleWeeklySchedule: '每周时程',
    exampleWarringStates: '战国时期君主（秦楚齐）',
    exampleWorldLeaders: '世界领袖 1760-1840',
    exampleProjectTeams: '项目团队 2020-2023',
    exampleDepartments: '部门计划',
    exampleTeamMembers: '团队成员项目',
    exampleMultiTeamSprints: '多团队冲刺',
    exampleRoomBookings: '会议室预订',

    // Footer
    footerText: '使用 React + Vite 创建',
    poemSource: '张九龄《望月怀远》',
  },
};
