export const en = {
  'sidebar.devicesCount': '{{count}} devices',
  'sidebar.storiesCount': '{{count}} stories',
  'sidebar.searchPlaceholder': 'Filter stories or folders...',
  'sidebar.expandAll': 'Expand',
  'sidebar.collapseAll': 'Collapse',
  'sidebar.empty': 'No matching stories',
  'sidebar.resizeLabel': 'Resize sidebar',
  'sidebar.resizeHint': 'Drag to resize sidebar (double-click to reset)',

  'toolbar.noStory': 'No story selected',
  'toolbar.modeAll': 'All Devices',
  'toolbar.modeSingle': 'Single Device',
  'toolbar.prevDevice': 'Previous device (Left)',
  'toolbar.nextDevice': 'Next device (Right)',
  'toolbar.scaleFit': 'Scale: Fit',
  'toolbar.scaleActual': 'Scale: 1:1',
  'toolbar.size': 'Size',
  'toolbar.bgDark': 'BG: Dark',
  'toolbar.bgChecker': 'BG: Checker',
  'toolbar.bgLight': 'BG: Light',
  'toolbar.code': 'Code',
  'toolbar.toggleCodeTitle': 'Toggle story source code (C)',

  'source.jumpToStory': 'Jump to story',
  'source.copy': 'Copy',
  'source.copied': 'Copied',
  'source.close': 'Close source panel',
  'source.unavailable': 'Source code is not available for this story.',
  'source.lineRange': 'L{{start}}-L{{end}}',
  'source.singleLine': 'L{{line}}',

  'stage.captured': 'CAPTURED',
  'stage.noImage': 'No capture image available.',
  'stage.emptyTitle': 'No stories captured.',
  'stage.emptyHint': 'Run monkey-story capture to generate screenshots.',
  'stage.scaleActualCaption': 'Scale: 1:1 (Actual)',
  'stage.scaleFitCaption': 'Scale: Fit',
  'stage.toggleZoomTitle': 'Click to toggle Fit / 1:1',

  'report.pageTitle': '{{projectName}} - monkey-story Capture Report',
} as const;

export type TranslationKey = keyof typeof en;
export type TranslationDict = Readonly<Record<TranslationKey, string>>;
