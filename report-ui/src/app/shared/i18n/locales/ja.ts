import type { TranslationDict } from './en';

export const ja = {
  'sidebar.devicesCount': '{{count}} デバイス',
  'sidebar.storiesCount': '{{count}} ストーリー',
  'sidebar.searchPlaceholder': 'ストーリー・フォルダを検索...',
  'sidebar.expandAll': 'すべて展開',
  'sidebar.collapseAll': '折りたたむ',
  'sidebar.empty': '一致するストーリーがありません',
  'sidebar.resizeLabel': 'サイドバーの幅を変更',
  'sidebar.resizeHint': 'ドラッグで幅を変更（ダブルクリックでリセット）',

  'toolbar.noStory': 'ストーリー未選択',
  'toolbar.modeAll': '全デバイス',
  'toolbar.modeSingle': '単体表示',
  'toolbar.prevDevice': '前のデバイス (←)',
  'toolbar.nextDevice': '次のデバイス (→)',
  'toolbar.scaleFit': '表示: フィット',
  'toolbar.scaleActual': '表示: 原寸 1:1',
  'toolbar.size': 'サイズ',
  'toolbar.bgDark': '背景: ダーク',
  'toolbar.bgChecker': '背景: 市松',
  'toolbar.bgLight': '背景: ライト',
  'toolbar.code': 'コード',
  'toolbar.toggleCodeTitle': 'ストーリーのソースコードを表示/非表示 (C)',

  'source.jumpToStory': '該当箇所へ移動',
  'source.copy': 'コピー',
  'source.copied': 'コピー済',
  'source.close': 'ソースパネルを閉じる',
  'source.unavailable': 'このストーリーのソースコードは利用できません。',
  'source.lineRange': 'L{{start}}-L{{end}}',
  'source.singleLine': 'L{{line}}',

  'stage.captured': '撮影済',
  'stage.noImage': 'キャプチャ画像がありません。',
  'stage.emptyTitle': 'キャプチャされたストーリーがありません。',
  'stage.emptyHint': 'monkey-story capture を実行してスクリーンショットを生成してください。',
  'stage.scaleActualCaption': '表示: 原寸 (1:1)',
  'stage.scaleFitCaption': '表示: フィット',
  'stage.toggleZoomTitle': 'クリックでフィット / 原寸を切替',

  'report.pageTitle': '{{projectName}} - monkey-story キャプチャレポート',
} as const satisfies TranslationDict;
