export const translations = {
  en: {
    // Header
    appTitle: "Meanwhile",
    appSubtitle: "One moment, everywhere at once",
    share: "Share",
    copyLink: "Copy link",
    linkCopied: "Link copied",
    linkNotCopied: "Could not copy the link",
    email: "Email",
    weibo: "Weibo",
    shareMore: "More apps",
    shareNote: "The link opens this page, without your data.",
    shareScope: "What to share",
    shareChart: "This chart",
    sharePage: "Only the page",
    shareExampleNote: "The link opens this chart.",
    shareChartNote:
      "The link contains this chart. Anyone who has it can see the data.",
    shareHiddenNote:
      "The link contains this chart. Anyone who has it can see the data, including the hidden categories.",
    linkTooLong: (length) =>
      `With ${length.toLocaleString("en")} characters, the link is too long for what is gray here. You can copy it, but some apps cut it off. Sending the text file always works.`,

    // Input Section
    timelineData: "Timeline Data",
    formatHelp: "Format",
    formatIntro:
      "Write one category per line, with its entries separated by commas:",
    formatRules: [
      ["# Title", "Title of the chart, on the first line. Optional."],
      [
        "Category|",
        "Everything after it gets its own column. Leave it out to put all entries on one timeline.",
      ],
      [
        "Name:Start - End",
        "One entry. Entries that overlap are shown side by side.",
      ],
      ["Name:Start - End{Note}", "Adds a footnote to the entry."],
      ["Category{885:New name}|", "Renames the category from that year on."],
    ],
    formatDates: {
      year: ["-361 - -338", "BC years are negative."],
      month: ["2020-01 - 2020-12", "Dates are a year and a month."],
      day: ["2020-01-15 - 2020-03-20", "Dates are a year, a month and a day."],
    },
    formatCsv: "CSV works too, typed, pasted or uploaded, with the columns",
    csvColumns: "category,name,start,end,note",
    resolution: "Resolution",
    orientation: "Orientation",
    language: "Language",
    visualizeButton: "Visualize Timeline",
    clearButton: "Clear",

    // Upload and Download
    uploadButton: "Upload File",
    addFile: "Add File",
    addFileHint:
      "Adds a CSV or text file to the chart, instead of replacing it.",
    downloadCsv: "Download CSV",
    downloadText: "Download Text",
    uploadHint:
      "A CSV or text file. You can also drop it anywhere on this page. It stays on your computer.",
    dropHere: "Drop the file to load it",
    fileLoaded: (name, count) =>
      `Loaded ${count.toLocaleString("en")} ${count === 1 ? "entry" : "entries"} from ${name}.`,
    fileEncoding: (encoding) =>
      `The file is not in UTF-8, so it was read as ${encoding.toUpperCase()}. If the names look wrong, save it again as “CSV UTF-8”.`,
    fileNoEntries: (name) =>
      `No entries could be read from ${name}, so nothing was changed.`,
    linkFailed: () =>
      "The chart in the link could not be opened. Part of the link may be missing: ask for it again, or for the text file.",
    fileProblems: (name, lines) =>
      `${lines.length.toLocaleString("en")} ${lines.length === 1 ? "entry" : "entries"} of ${name} could not be used: line ${lines.slice(0, 10).join(", ")}${lines.length > 10 ? "…" : ""}`,
    fileIsExcel: (name) =>
      `${name} is an Excel workbook. In Excel, use Save As and choose “CSV UTF-8”, then upload that file.`,
    fileTooLarge: (name) => `${name} is larger than 10 MB.`,
    fileUnreadable: (name) => `${name} is not a text file that can be read.`,
    textReplaced: (count) =>
      `Commas and | separate entries in the text format, so they were changed to ， and ｜ in ${count.toLocaleString("en")} ${count === 1 ? "place" : "places"}. The CSV download keeps them.`,
    problemsTitle: (count) =>
      `${count.toLocaleString("en")} ${count === 1 ? "entry was" : "entries were"} left out`,
    problemLine: (line) => `Line ${line}`,
    problemReasons: {
      format: "not in a known format",
      name: "has no name",
      dates: "start or end is not a date",
      order: "ends before it starts",
    },
    problemsMore: (count) => `and ${count.toLocaleString("en")} more`,
    dataReplaced: "Your data was replaced.",
    chartOpened: "The chart from the link is shown in place of yours.",
    dataCleared: "Your data was cleared.",
    entriesAdded: (count, name, known) =>
      `Added ${count.toLocaleString("en")} ${count === 1 ? "entry" : "entries"} from ${name}.${known > 0 ? ` ${known.toLocaleString("en")} ${known === 1 ? "was" : "were"} already there.` : ""}`,
    nothingToAdd: (name) => `Everything from ${name} is already in the chart.`,
    undo: "Undo",
    dismiss: "Close",

    // Sample input, by resolution
    placeholders: {
      year: "# World Leaders\nUSA|Washington:1789 - 1797,Adams:1797 - 1801\nFrance|Louis XVI:1774 - 1792,Napoleon:1804 - 1814",
      month:
        "# Our Year\nTeam A|Design:2020-01 - 2020-03,Build:2020-04 - 2020-09\nTeam B|Research:2020-02 - 2020-06",
      day: "# Our Month\nTeam A|Sprint 1:2020-01-01 - 2020-01-14,Sprint 2:2020-01-15 - 2020-01-28\nTeam B|Testing:2020-01-08 - 2020-01-20",
    },

    // Resolution Options
    year: "Year",
    month: "Month",
    day: "Day",

    // Orientation Options
    auto: "Auto",
    horizontal: "Horizontal",
    vertical: "Vertical",

    // Theme Options
    theme: "Theme",
    atlas: "Atlas",
    colorful: "Colorful",
    classic: "Classic",

    // Language Options
    english: "English",
    traditionalChinese: "繁體中文",
    simplifiedChinese: "简体中文",

    // Empty State
    emptyState: "Enter timeline data to visualize",
    noCategoriesSelected:
      "No categories selected. Check at least one to display.",

    // Category Control
    categories: "Categories",
    all: "All",
    none: "None",
    uncategorized: "Uncategorized",
    categoriesAll: (total) => `All ${total}`,
    categoriesSome: (count, total) => `${count} of ${total}`,
    categorySearch: "Find a category, or a name inside it",
    showOnlyMatches: (count) =>
      count === 1 ? "Show only this one" : `Show only these ${count}`,
    addMatches: "Select all",
    removeMatches: "Clear",
    sortCategories: "Sort A–Z (pinyin)",
    showOnly: "Only",
    hideCategory: (name) => `Hide ${name}`,
    noMatches: "Nothing found",
    saveSubset: "Save selection",
    saveSubsetHint:
      "Keep these categories as a set, to come back to them with one click.",
    savedSubsets: "Saved",
    subsetName: (labels, more) =>
      labels.join(", ") + (more > 0 ? ` +${more}` : ""),
    subsetNameLabel: "Name of this selection",
    renameSubset: (name) => `Rename ${name}`,
    removeSubset: (name) => `Remove ${name}`,
    arrange: "Arrange",
    order: "Order",
    orderData: "As in the data",
    orderStart: "By start date",
    orderCustom: "Custom",
    moveEarlier: (name) => `Move ${name} earlier`,
    moveLater: (name) => `Move ${name} later`,
    dragHint: "Drag to move",

    // Zoom and Ruler
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    fitAll: "Fit all",
    zoomHint: "Drag on the overview strip or Ctrl + scroll to zoom.",
    overviewHint: "Drag to zoom into a range. Double-click to show everything.",
    rulerLabel: "Time ruler",
    rulerHint:
      "Point at the chart to see what every category contains at that moment. Click to pin it, or use the arrow keys to step.",
    unpin: "Unpin",

    // Chart Image
    savePng: "Save PNG",
    saveSvg: "Save SVG",
    chartTitle: "Chart title",
    addTitle: "Add a title",
    editTitleHint:
      "Click to change the title of the chart and its images. Clear it to go back to the title of the data.",
    saveImageHint:
      "Save the chart as shown, with the current zoom and categories",
    imageFailed:
      "The image could not be created. Try SVG, or show fewer categories.",

    // Examples
    examplesTitle: "Examples",
    examplesHint:
      "The part before | is the category, and each one gets its own column. Without it, everything goes on one timeline. Entries that overlap are shown side by side. Click + to add an example to the chart instead of replacing it.",
    addExample: (name) => `Add to the chart: ${name}`,

    // Example Buttons
    exampleEuropeanPeriods: "European Periods",
    exampleProjectPhases: "Project Phases",
    exampleDevCycle: "Development Cycle",
    exampleWorldLeaders: "World Leaders 1760-1840",
    exampleSpringAutumn: "Chinese Rulers 770–221 BC",
    exampleSixteenKingdoms: "Chinese Rulers 266–439",
    exampleSouthernNorthern: "Chinese Rulers 420–589",
    exampleTangCircuits: "Tang Military Governors",
    exampleFiveDynasties: "Chinese Rulers 907–979",
    exampleDepartments: "Department Initiatives",
    exampleRoomBookings: "Room Bookings",

    // Footer
    footerText: "Created with React + Vite",
    poemTranslation:
      "The bright moon rises over the sea; far apart, we share this moment.",
    poemSource: "Zhang Jiuling, 8th century",
  },

  "zh-TW": {
    // Header
    appTitle: "共此時",
    appSubtitle: "同一時刻，天下各方",
    share: "分享",
    copyLink: "複製連結",
    linkCopied: "已複製連結",
    linkNotCopied: "無法複製連結",
    email: "電子郵件",
    weibo: "微博",
    shareMore: "更多應用程式",
    shareNote: "連結會開啟本頁，不包含您的資料。",
    shareScope: "分享內容",
    shareChart: "這張圖表",
    sharePage: "只有網頁",
    shareExampleNote: "連結會開啟這張圖表。",
    shareChartNote: "連結包含這張圖表，拿到連結的人都能看到其中的資料。",
    shareHiddenNote:
      "連結包含這張圖表，拿到連結的人都能看到其中的資料，包括隱藏的類別。",
    linkTooLong: (length) =>
      `連結長達 ${length.toLocaleString("en")} 個字元，灰色的選項無法使用。您可以複製連結，但有些應用程式會截斷它；改傳文字檔則一定可行。`,

    // Input Section
    timelineData: "時間線資料",
    formatHelp: "格式說明",
    formatIntro: "每行寫一個類別，各筆資料用逗號隔開：",
    formatRules: [
      ["# 標題", "圖表的標題，寫在第一行，可以省略。"],
      ["類別|", "後面的資料自成一欄。省略類別時，所有資料放在同一條時間線上。"],
      ["名稱:開始 - 結束", "一筆資料。時間重疊的會並排顯示。"],
      ["名稱:開始 - 結束{備註}", "為這筆資料加上註腳。"],
      ["類別{885:新名稱}|", "類別從該年起改名。"],
      [", : | -", "這些符號都要用半形。"],
    ],
    formatDates: {
      year: ["-361 - -338", "公元前的年份寫成負數。"],
      month: ["2020-01 - 2020-12", "日期寫年和月。"],
      day: ["2020-01-15 - 2020-03-20", "日期寫年、月、日。"],
    },
    formatCsv: "也可以輸入、貼上或上傳 CSV，欄位依次為",
    csvColumns: "類別,名稱,開始,結束,備註",
    resolution: "時間解析度",
    orientation: "方向",
    language: "語言",
    visualizeButton: "產生時間線",
    clearButton: "清除",

    // Upload and Download
    uploadButton: "上傳檔案",
    addFile: "加入檔案",
    addFileHint: "把 CSV 或文字檔加入目前的圖表，而不是取代它。",
    downloadCsv: "下載 CSV",
    downloadText: "下載文字檔",
    uploadHint:
      "CSV 或文字檔。也可以把檔案拖放到頁面任何地方。檔案只留在您的電腦上。",
    dropHere: "放開以載入檔案",
    fileLoaded: (name, count) =>
      `已從 ${name} 載入 ${count.toLocaleString("en")} 筆。`,
    fileEncoding: (encoding) =>
      `檔案不是 UTF-8 編碼，已按 ${encoding.toUpperCase()} 讀取。如果名稱顯示不正確，請另存為「CSV UTF-8」。`,
    fileNoEntries: (name) => `無法從 ${name} 讀取任何資料，因此沒有變更。`,
    linkFailed: () =>
      "無法開啟連結中的圖表。連結可能不完整，請對方重新傳送，或改傳文字檔。",
    fileProblems: (name, lines) =>
      `${name} 有 ${lines.length.toLocaleString("en")} 筆資料無法使用：第 ${lines.slice(0, 10).join("、")} 行${lines.length > 10 ? "等" : ""}`,
    fileIsExcel: (name) =>
      `${name} 是 Excel 活頁簿。請在 Excel 中另存新檔，選擇「CSV UTF-8」，再上傳該檔案。`,
    fileTooLarge: (name) => `${name} 超過 10 MB。`,
    fileUnreadable: (name) => `${name} 不是可以讀取的文字檔。`,
    textReplaced: (count) =>
      `文字格式以逗號和 | 分隔資料，因此有 ${count.toLocaleString("en")} 處改成了「，」和「｜」。下載 CSV 可保留原樣。`,
    problemsTitle: (count) => `有 ${count.toLocaleString("en")} 筆未能使用`,
    problemLine: (line) => `第 ${line} 行`,
    problemReasons: {
      format: "格式無法辨認",
      name: "沒有名稱",
      dates: "開始或結束不是日期",
      order: "結束早於開始",
    },
    problemsMore: (count) => `另有 ${count.toLocaleString("en")} 筆`,
    dataReplaced: "已取代您的資料。",
    chartOpened: "已開啟連結中的圖表，取代您原本的圖表。",
    dataCleared: "已清除您的資料。",
    entriesAdded: (count, name, known) =>
      `已加入「${name}」的 ${count.toLocaleString("en")} 筆資料${known > 0 ? `，另有 ${known.toLocaleString("en")} 筆原本就有` : ""}。`,
    nothingToAdd: (name) => `「${name}」的資料都已經在圖表裡了。`,
    undo: "復原",
    dismiss: "關閉",

    // Sample input, by resolution
    placeholders: {
      year: "# 戰國君主\n秦|孝公:-361 - -338,惠文王:-337 - -311\n楚|威王:-339 - -329,懷王:-328 - -299",
      month:
        "# 年度計劃\nA 組|設計:2020-01 - 2020-03,製作:2020-04 - 2020-09\nB 組|研究:2020-02 - 2020-06",
      day: "# 本月計劃\nA 組|衝刺 1:2020-01-01 - 2020-01-14,衝刺 2:2020-01-15 - 2020-01-28\nB 組|測試:2020-01-08 - 2020-01-20",
    },

    // Resolution Options
    year: "年",
    month: "月",
    day: "日",

    // Orientation Options
    auto: "自動",
    horizontal: "水平",
    vertical: "垂直",

    // Theme Options
    theme: "主題",
    atlas: "地圖集",
    colorful: "彩色",
    classic: "經典",

    // Language Options
    english: "English",
    traditionalChinese: "繁體中文",
    simplifiedChinese: "简体中文",

    // Empty State
    emptyState: "輸入時間線資料以進行視覺化",
    noCategoriesSelected: "未選擇任何類別。請至少勾選一個。",

    // Category Control
    categories: "類別",
    all: "全選",
    none: "全不選",
    uncategorized: "未分類",
    categoriesAll: (total) => `全部 ${total} 個`,
    categoriesSome: (count, total) => `已選 ${count} / ${total}`,
    categorySearch: "搜尋類別，或其中的名稱",
    showOnlyMatches: (count) => `只顯示這 ${count} 個`,
    addMatches: "全選",
    removeMatches: "取消選取",
    sortCategories: "按拼音排序",
    showOnly: "只看",
    hideCategory: (name) => `隱藏${name}`,
    noMatches: "找不到符合的項目",
    saveSubset: "儲存組合",
    saveSubsetHint: "將目前的類別存為一組，之後按一下就能切換回來。",
    savedSubsets: "已存組合",
    subsetName: (labels, more) =>
      labels.join("、") + (more > 0 ? ` +${more}` : ""),
    subsetNameLabel: "組合名稱",
    renameSubset: (name) => `重新命名「${name}」`,
    removeSubset: (name) => `移除「${name}」`,
    arrange: "排列",
    order: "順序",
    orderData: "按資料順序",
    orderStart: "按起始時間",
    orderCustom: "自訂",
    moveEarlier: (name) => `將${name}往前移`,
    moveLater: (name) => `將${name}往後移`,
    dragHint: "拖曳可移動",

    // Zoom and Ruler
    zoomIn: "放大",
    zoomOut: "縮小",
    fitAll: "顯示全部",
    zoomHint: "在總覽條上拖曳，或按住 Ctrl 滾動來縮放。",
    overviewHint: "拖曳以放大某個範圍，按兩下顯示全部",
    rulerLabel: "時間標尺",
    rulerHint:
      "將游標移到圖表上，即可對照各類別在同一時間的內容。點一下可固定，也可用方向鍵逐格移動。",
    unpin: "取消固定",

    // Chart Image
    savePng: "儲存 PNG",
    saveSvg: "儲存 SVG",
    chartTitle: "圖表標題",
    addTitle: "加上標題",
    editTitleHint: "點一下可修改圖表和圖片的標題。清空後會恢復資料原本的標題。",
    saveImageHint: "按目前的縮放和類別儲存圖表",
    imageFailed: "無法產生圖片。請改用 SVG，或減少顯示的類別。",

    // Examples
    examplesTitle: "範例",
    examplesHint:
      "| 之前是類別，每個類別各佔一欄。省略類別時，所有內容放在同一條時間線上。時間重疊的內容會並排顯示。點「+」可把範例加入目前的圖表，而不是取代它。",
    addExample: (name) => `加入圖表：${name}`,

    // Example Buttons
    exampleEuropeanPeriods: "歐洲歷史時期",
    exampleProjectPhases: "專案階段",
    exampleDevCycle: "開發週期",
    exampleWorldLeaders: "世界領袖 1760-1840",
    exampleSpringAutumn: "春秋戰國君主",
    exampleSixteenKingdoms: "兩晉五胡十六國君主",
    exampleSouthernNorthern: "南北朝君主",
    exampleTangCircuits: "唐朝藩鎮",
    exampleFiveDynasties: "五代十國君主",
    exampleDepartments: "部門計劃",
    exampleRoomBookings: "會議室預訂",

    // Footer
    footerText: "使用 React + Vite 創建",
    poemSource: "張九齡〈望月懷遠〉",
  },

  "zh-CN": {
    // Header
    appTitle: "共此时",
    appSubtitle: "同一时刻，天下各方",
    share: "分享",
    copyLink: "复制链接",
    linkCopied: "已复制链接",
    linkNotCopied: "无法复制链接",
    email: "电子邮件",
    weibo: "微博",
    shareMore: "更多应用",
    shareNote: "链接会打开本页，不包含您的数据。",
    shareScope: "分享内容",
    shareChart: "这张图表",
    sharePage: "仅网页",
    shareExampleNote: "链接会打开这张图表。",
    shareChartNote: "链接包含这张图表，拿到链接的人都能看到其中的数据。",
    shareHiddenNote:
      "链接包含这张图表，拿到链接的人都能看到其中的数据，包括隐藏的类别。",
    linkTooLong: (length) =>
      `链接长达 ${length.toLocaleString("en")} 个字符，灰色的选项无法使用。您可以复制链接，但有些应用会截断它；改发文本文件则一定可行。`,

    // Input Section
    timelineData: "时间线数据",
    formatHelp: "格式说明",
    formatIntro: "每行写一个类别，各条数据用逗号隔开：",
    formatRules: [
      ["# 标题", "图表的标题，写在第一行，可以省略。"],
      ["类别|", "后面的数据自成一栏。省略类别时，所有数据放在同一条时间线上。"],
      ["名称:开始 - 结束", "一条数据。时间重叠的会并排显示。"],
      ["名称:开始 - 结束{备注}", "为这条数据加上脚注。"],
      ["类别{885:新名称}|", "类别从该年起改名。"],
      [", : | -", "这些符号都要用半角。"],
    ],
    formatDates: {
      year: ["-361 - -338", "公元前的年份写成负数。"],
      month: ["2020-01 - 2020-12", "日期写年和月。"],
      day: ["2020-01-15 - 2020-03-20", "日期写年、月、日。"],
    },
    formatCsv: "也可以输入、粘贴或上传 CSV，各列依次为",
    csvColumns: "类别,名称,开始,结束,备注",
    resolution: "时间解析度",
    orientation: "方向",
    language: "语言",
    visualizeButton: "生成时间线",
    clearButton: "清除",

    // Upload and Download
    uploadButton: "上传文件",
    addFile: "添加文件",
    addFileHint: "把 CSV 或文本文件添加到当前图表，而不是替换它。",
    downloadCsv: "下载 CSV",
    downloadText: "下载文本",
    uploadHint:
      "CSV 或文本文件。也可以把文件拖放到页面任何地方。文件只留在您的电脑上。",
    dropHere: "松开以载入文件",
    fileLoaded: (name, count) =>
      `已从 ${name} 载入 ${count.toLocaleString("en")} 条。`,
    fileEncoding: (encoding) =>
      `文件不是 UTF-8 编码，已按 ${encoding.toUpperCase()} 读取。如果名称显示不正确，请另存为“CSV UTF-8”。`,
    fileNoEntries: (name) => `无法从 ${name} 读取任何数据，因此没有更改。`,
    linkFailed: () =>
      "无法打开链接中的图表。链接可能不完整，请对方重新发送，或改发文本文件。",
    fileProblems: (name, lines) =>
      `${name} 有 ${lines.length.toLocaleString("en")} 条数据无法使用：第 ${lines.slice(0, 10).join("、")} 行${lines.length > 10 ? "等" : ""}`,
    fileIsExcel: (name) =>
      `${name} 是 Excel 工作簿。请在 Excel 中另存为“CSV UTF-8”，再上传该文件。`,
    fileTooLarge: (name) => `${name} 超过 10 MB。`,
    fileUnreadable: (name) => `${name} 不是可以读取的文本文件。`,
    textReplaced: (count) =>
      `文本格式以逗号和 | 分隔数据，因此有 ${count.toLocaleString("en")} 处改成了“，”和“｜”。下载 CSV 可保留原样。`,
    problemsTitle: (count) => `有 ${count.toLocaleString("en")} 条未能使用`,
    problemLine: (line) => `第 ${line} 行`,
    problemReasons: {
      format: "格式无法识别",
      name: "没有名称",
      dates: "开始或结束不是日期",
      order: "结束早于开始",
    },
    problemsMore: (count) => `另有 ${count.toLocaleString("en")} 条`,
    dataReplaced: "已替换您的数据。",
    chartOpened: "已打开链接中的图表，替换您原来的图表。",
    dataCleared: "已清除您的数据。",
    entriesAdded: (count, name, known) =>
      `已添加“${name}”的 ${count.toLocaleString("en")} 条数据${known > 0 ? `，另有 ${known.toLocaleString("en")} 条原本就有` : ""}。`,
    nothingToAdd: (name) => `“${name}”的数据都已经在图表里了。`,
    undo: "撤销",
    dismiss: "关闭",

    // Sample input, by resolution
    placeholders: {
      year: "# 战国君主\n秦|孝公:-361 - -338,惠文王:-337 - -311\n楚|威王:-339 - -329,怀王:-328 - -299",
      month:
        "# 年度计划\nA 组|设计:2020-01 - 2020-03,制作:2020-04 - 2020-09\nB 组|研究:2020-02 - 2020-06",
      day: "# 本月计划\nA 组|冲刺 1:2020-01-01 - 2020-01-14,冲刺 2:2020-01-15 - 2020-01-28\nB 组|测试:2020-01-08 - 2020-01-20",
    },

    // Resolution Options
    year: "年",
    month: "月",
    day: "日",

    // Orientation Options
    auto: "自动",
    horizontal: "水平",
    vertical: "垂直",

    // Theme Options
    theme: "主题",
    atlas: "地图集",
    colorful: "彩色",
    classic: "经典",

    // Language Options
    english: "English",
    traditionalChinese: "繁體中文",
    simplifiedChinese: "简体中文",

    // Empty State
    emptyState: "输入时间线数据以进行可视化",
    noCategoriesSelected: "未选择任何类别。请至少勾选一个。",

    // Category Control
    categories: "类别",
    all: "全选",
    none: "全不选",
    uncategorized: "未分类",
    categoriesAll: (total) => `全部 ${total} 个`,
    categoriesSome: (count, total) => `已选 ${count} / ${total}`,
    categorySearch: "搜索类别，或其中的名称",
    showOnlyMatches: (count) => `只显示这 ${count} 个`,
    addMatches: "全选",
    removeMatches: "取消选择",
    sortCategories: "按拼音排序",
    showOnly: "只看",
    hideCategory: (name) => `隐藏${name}`,
    noMatches: "找不到符合的项目",
    saveSubset: "保存组合",
    saveSubsetHint: "将当前的类别存为一组，之后点一下就能切换回来。",
    savedSubsets: "已存组合",
    subsetName: (labels, more) =>
      labels.join("、") + (more > 0 ? ` +${more}` : ""),
    subsetNameLabel: "组合名称",
    renameSubset: (name) => `重命名“${name}”`,
    removeSubset: (name) => `移除“${name}”`,
    arrange: "排列",
    order: "顺序",
    orderData: "按数据顺序",
    orderStart: "按起始时间",
    orderCustom: "自定义",
    moveEarlier: (name) => `将${name}往前移`,
    moveLater: (name) => `将${name}往后移`,
    dragHint: "拖动可移动",

    // Zoom and Ruler
    zoomIn: "放大",
    zoomOut: "缩小",
    fitAll: "显示全部",
    zoomHint: "在总览条上拖动，或按住 Ctrl 滚动来缩放。",
    overviewHint: "拖动以放大某个范围，双击显示全部",
    rulerLabel: "时间标尺",
    rulerHint:
      "将鼠标移到图表上，即可对照各类别在同一时间的内容。点击可固定，也可用方向键逐格移动。",
    unpin: "取消固定",

    // Chart Image
    savePng: "保存 PNG",
    saveSvg: "保存 SVG",
    chartTitle: "图表标题",
    addTitle: "添加标题",
    editTitleHint: "点击可修改图表和图片的标题。清空后会恢复数据原本的标题。",
    saveImageHint: "按当前的缩放和类别保存图表",
    imageFailed: "无法生成图片。请改用 SVG，或减少显示的类别。",

    // Examples
    examplesTitle: "示例",
    examplesHint:
      "| 之前是类别，每个类别各占一栏。省略类别时，所有内容放在同一条时间线上。时间重叠的内容会并排显示。点“+”可把示例添加到当前图表，而不是替换它。",
    addExample: (name) => `添加到图表：${name}`,

    // Example Buttons
    exampleEuropeanPeriods: "欧洲历史时期",
    exampleProjectPhases: "项目阶段",
    exampleDevCycle: "开发周期",
    exampleWorldLeaders: "世界领袖 1760-1840",
    exampleSpringAutumn: "春秋战国君主",
    exampleSixteenKingdoms: "五胡十六国君主（含两晋）",
    exampleSouthernNorthern: "南北朝君主",
    exampleTangCircuits: "唐朝藩镇",
    exampleFiveDynasties: "五代十国君主",
    exampleDepartments: "部门计划",
    exampleRoomBookings: "会议室预订",

    // Footer
    footerText: "使用 React + Vite 创建",
    poemSource: "张九龄《望月怀远》",
  },
};
