import type { CaptureReportData } from '../../../shared/models/report.model';

const DATA_ELEMENT_ID = 'monkey-story-report-data';
const PLACEHOLDER = '__MONKEY_STORY_REPORT_DATA__';
const MOCK_TODO_CARD_SOURCE = `import Toybox.Graphics;

(:story)
module TodoCardStories {
    function getStories() {
        return [
            {
                :label => "Active High",
                :render => method(:renderActiveHigh),
            },
            {
                :label => "Completed",
                :render => method(:renderCompleted),
            },
        ];
    }

    function renderActiveHigh(dc as Graphics.Dc) as Void {
        // Render high-priority active card
        dc.setColor(Graphics.COLOR_WHITE, Graphics.COLOR_BLACK);
        dc.clear();
    }

    function renderCompleted(dc as Graphics.Dc) as Void {
        dc.setColor(Graphics.COLOR_GREEN, Graphics.COLOR_BLACK);
        dc.clear();
    }
}
`;

const createMockWatchSvg = (device: string, title: string, accent: string): string => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 320 320">
    <rect width="320" height="320" fill="#090c10"/>
    <circle cx="160" cy="160" r="144" fill="#11161d" stroke="#30363d" stroke-width="6"/>
    <circle cx="160" cy="160" r="126" fill="none" stroke="${accent}" stroke-width="4" stroke-dasharray="180 600"/>
    <text x="160" y="142" fill="#8b949e" font-family="sans-serif" font-size="14" text-anchor="middle">${device}</text>
    <text x="160" y="174" fill="#f0f6fc" font-family="sans-serif" font-size="18" font-weight="bold" text-anchor="middle">${title}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
};

const createMockReportData = (): CaptureReportData => ({
  generatedAt: new Date().toISOString(),
  projectName: 'basic-watch-app (mock)',
  stories: [
    {
      id: 'Components/TodoCard::Active High',
      folderPath: 'Components/TodoCard',
      label: 'Active High',
      order: 0,
      source: { filePath: 'source/components/TodoCard.stories.mc', startLine: 7, endLine: 10 },
    },
    {
      id: 'Components/TodoCard::Completed',
      folderPath: 'Components/TodoCard',
      label: 'Completed',
      order: 1,
    },
    {
      id: 'Components/TodoProgress::In Progress',
      folderPath: 'Components/TodoProgress',
      label: 'In Progress',
      order: 2,
    },
    {
      id: 'Screens/Home::Default',
      folderPath: 'Screens/Home',
      label: 'Default',
      order: 3,
    },
  ],
  devices: [
    {
      deviceId: 'venu3',
      status: 'ok',
      images: {
        'Components/TodoCard::Active High': createMockWatchSvg('venu3', 'Active High', '#38bdf8'),
        'Components/TodoCard::Completed': createMockWatchSvg('venu3', 'Completed', '#22c55e'),
        'Components/TodoProgress::In Progress': createMockWatchSvg(
          'venu3',
          'Progress 2/5',
          '#f59e0b',
        ),
        'Screens/Home::Default': createMockWatchSvg('venu3', 'Home', '#38bdf8'),
      },
    },
    {
      deviceId: 'venu3s',
      status: 'ok',
      images: {
        'Components/TodoCard::Active High': createMockWatchSvg('venu3s', 'Active High', '#38bdf8'),
        'Components/TodoProgress::In Progress': createMockWatchSvg(
          'venu3s',
          'Progress 2/5',
          '#f59e0b',
        ),
      },
      skipped: {
        'Components/TodoCard::Completed': 'excluded by :excludeDevices',
      },
      errors: {
        'Screens/Home::Default': 'Null Reference Error in HomeView.onUpdate',
      },
    },
    {
      deviceId: 'fr965',
      status: 'build_failed',
      error: 'ERROR: fr965: Missing layout resource for demo preview.',
      images: {},
    },
  ],
  sources: { 'source/components/TodoCard.stories.mc': MOCK_TODO_CARD_SOURCE },
});

export const loadReportData = (): CaptureReportData => {
  const raw = document.getElementById(DATA_ELEMENT_ID)?.textContent?.trim();
  if (!raw || raw === PLACEHOLDER) {
    return createMockReportData();
  }
  return JSON.parse(raw) as CaptureReportData;
};
