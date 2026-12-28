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

    // Data formats and sample input, by resolution
    formats: {
      year: 'Name:2020 - 2021',
      month: 'Name:2020-01 - 2021-12',
      day: 'Name:2020-01-15 - 2021-03-20',
    },
    placeholders: {
      year: '新:9 - 25,东汉:25 - 220,魏:220 - 266',
      month: 'Project A:2020-01 - 2020-06,Project B:2020-04 - 2020-09',
      day: 'Sprint 1:2020-01-01 - 2020-01-14,Sprint 2:2020-01-15 - 2020-01-28',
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
    noLayersSelected: 'No layers selected. Check at least one layer to display.',

    // Layer Control
    layers: 'Layers',
    layer: 'Layer',
    all: 'All',
    none: 'None',

    // Zoom and Ruler
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    fitAll: 'Fit all',
    zoomHint: 'Drag on the overview strip or Ctrl + scroll to zoom',
    overviewHint: 'Drag to zoom into a range. Double-click to show everything.',
    rulerLabel: 'Time ruler',
    rulerHint: 'Point at the chart to see what every category contains at that moment. Click to pin it, or use the arrow keys to step.',
    unpin: 'Unpin',

    // Examples
    examplesAutoTitle: 'Example Datasets - Auto Layering',
    examplesAutoHint: 'Events automatically distributed across layers based on time overlaps',
    examplesFixedTitle: 'Example Datasets - Fixed Layering',
    examplesFixedHint: 'Each category gets a dedicated layer. Format:',
    fixedFormat: 'Category|Name:Start - End',

    // Example Buttons - Auto Layering
    exampleChineseDynasties: 'Chinese Dynasties',
    exampleEuropeanPeriods: 'European Periods',
    exampleHistoricalAges: 'Historical Ages',
    exampleProjectQuarters: 'Project Quarters',
    exampleSeasons: 'Seasons 2024-2025',
    exampleProjectPhases: 'Project Phases',
    exampleSprints: 'Sprints',
    exampleDevCycle: 'Development Cycle',
    exampleWeeklySchedule: 'Weekly Schedule',

    // Example Buttons - Fixed Layering
    exampleWarringStates: 'Warring States Rulers',
    exampleWorldLeaders: 'World Leaders 1760-1840',
    exampleProjectTeams: 'Project Teams 2020-2023',
    exampleDepartments: 'Department Initiatives',
    exampleTeamMembers: 'Team Member Projects',
    exampleMultiTeamSprints: 'Multi-Team Sprints',
    exampleRoomBookings: 'Room Bookings',

    // Footer
    footerText: 'Created with React + Vite',
    dataFormat: 'Data format',
    footerFormat: 'Name:StartYear - EndYear',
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

    // Data formats and sample input, by resolution
    formats: {
      year: '名稱:2020 - 2021',
      month: '名稱:2020-01 - 2021-12',
      day: '名稱:2020-01-15 - 2021-03-20',
    },
    placeholders: {
      year: '新:9 - 25,東漢:25 - 220,魏:220 - 266',
      month: '專案 A:2020-01 - 2020-06,專案 B:2020-04 - 2020-09',
      day: '衝刺 1:2020-01-01 - 2020-01-14,衝刺 2:2020-01-15 - 2020-01-28',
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
    noLayersSelected: '未選擇任何層。請勾選至少一個層來顯示。',

    // Layer Control
    layers: '圖層',
    layer: '層',
    all: '全選',
    none: '全不選',

    // Zoom and Ruler
    zoomIn: '放大',
    zoomOut: '縮小',
    fitAll: '顯示全部',
    zoomHint: '在總覽條上拖曳，或按住 Ctrl 滾動來縮放',
    overviewHint: '拖曳以放大某個範圍，按兩下顯示全部',
    rulerLabel: '時間標尺',
    rulerHint: '將游標移到圖表上，即可對照各類別在同一時間的內容。點一下可固定，也可用方向鍵逐格移動。',
    unpin: '取消固定',

    // Examples
    examplesAutoTitle: '範例數據集 - 自動分層',
    examplesAutoHint: '事件根據時間重疊自動分佈到不同層',
    examplesFixedTitle: '範例數據集 - 固定分層',
    examplesFixedHint: '每個類別佔據專用層。格式：',
    fixedFormat: '類別|名稱:開始 - 結束',

    // Example Buttons - Auto Layering
    exampleChineseDynasties: '中國朝代',
    exampleEuropeanPeriods: '歐洲歷史時期',
    exampleHistoricalAges: '歷史時代',
    exampleProjectQuarters: '專案季度',
    exampleSeasons: '四季 2024-2025',
    exampleProjectPhases: '專案階段',
    exampleSprints: '衝刺',
    exampleDevCycle: '開發週期',
    exampleWeeklySchedule: '每週時程',

    // Example Buttons - Fixed Layering
    exampleWarringStates: '戰國時期君主（秦楚齊）',
    exampleWorldLeaders: '世界領袖 1760-1840',
    exampleProjectTeams: '專案團隊 2020-2023',
    exampleDepartments: '部門計劃',
    exampleTeamMembers: '團隊成員專案',
    exampleMultiTeamSprints: '多團隊衝刺',
    exampleRoomBookings: '會議室預訂',

    // Footer
    footerText: '使用 React + Vite 創建',
    dataFormat: '數據格式',
    footerFormat: '名稱:起始年 - 結束年',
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

    // Data formats and sample input, by resolution
    formats: {
      year: '名称:2020 - 2021',
      month: '名称:2020-01 - 2021-12',
      day: '名称:2020-01-15 - 2021-03-20',
    },
    placeholders: {
      year: '新:9 - 25,东汉:25 - 220,魏:220 - 266',
      month: '项目 A:2020-01 - 2020-06,项目 B:2020-04 - 2020-09',
      day: '冲刺 1:2020-01-01 - 2020-01-14,冲刺 2:2020-01-15 - 2020-01-28',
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
    noLayersSelected: '未选择任何层。请勾选至少一个层来显示。',

    // Layer Control
    layers: '图层',
    layer: '层',
    all: '全选',
    none: '全不选',

    // Zoom and Ruler
    zoomIn: '放大',
    zoomOut: '缩小',
    fitAll: '显示全部',
    zoomHint: '在总览条上拖动，或按住 Ctrl 滚动来缩放',
    overviewHint: '拖动以放大某个范围，双击显示全部',
    rulerLabel: '时间标尺',
    rulerHint: '将鼠标移到图表上，即可对照各类别在同一时间的内容。点击可固定，也可用方向键逐格移动。',
    unpin: '取消固定',

    // Examples
    examplesAutoTitle: '示例数据集 - 自动分层',
    examplesAutoHint: '事件根据时间重叠自动分布到不同层',
    examplesFixedTitle: '示例数据集 - 固定分层',
    examplesFixedHint: '每个类别占据专用层。格式：',
    fixedFormat: '类别|名称:开始 - 结束',

    // Example Buttons - Auto Layering
    exampleChineseDynasties: '中国朝代',
    exampleEuropeanPeriods: '欧洲历史时期',
    exampleHistoricalAges: '历史时代',
    exampleProjectQuarters: '项目季度',
    exampleSeasons: '四季 2024-2025',
    exampleProjectPhases: '项目阶段',
    exampleSprints: '冲刺',
    exampleDevCycle: '开发周期',
    exampleWeeklySchedule: '每周时程',

    // Example Buttons - Fixed Layering
    exampleWarringStates: '战国时期君主（秦楚齐）',
    exampleWorldLeaders: '世界领袖 1760-1840',
    exampleProjectTeams: '项目团队 2020-2023',
    exampleDepartments: '部门计划',
    exampleTeamMembers: '团队成员项目',
    exampleMultiTeamSprints: '多团队冲刺',
    exampleRoomBookings: '会议室预订',

    // Footer
    footerText: '使用 React + Vite 创建',
    dataFormat: '数据格式',
    footerFormat: '名称:起始年 - 结束年',
  },
};
