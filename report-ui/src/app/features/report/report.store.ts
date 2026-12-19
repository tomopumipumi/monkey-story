import { computed } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import type {
  CaptureDeviceResult,
  CapturedStoryItem,
  CaptureReportData,
} from '../../shared/models/report.model';
import {
  buildFolderTree,
  collectAllFolderPaths,
  filterStories,
  flattenTreeRows,
} from './data/folder-tree.data';
import { loadReportData } from './data/load-report.data';

export type ViewMode = 'all' | 'single';
export type StageBgMode = 'dark' | 'checker' | 'light';

export const SIDEBAR_DEFAULT_WIDTH = 290;
export const SIDEBAR_MIN_WIDTH = 180;
export const SIDEBAR_MAX_WIDTH = 640;

export interface ResolvedStorySource {
  readonly filePath: string;
  readonly code: string;
  readonly startLine?: number;
  readonly endLine?: number;
}

const SIDEBAR_WIDTH_STORAGE_KEY = 'monkey-story.report.sidebarWidth';

const clampSidebarWidth = (px: number): number => {
  const viewportCap =
    typeof window !== 'undefined'
      ? Math.max(SIDEBAR_MIN_WIDTH, window.innerWidth - 320)
      : SIDEBAR_MAX_WIDTH;
  const max = Math.min(SIDEBAR_MAX_WIDTH, viewportCap);
  return Math.round(Math.min(max, Math.max(SIDEBAR_MIN_WIDTH, px)));
};

const readSavedSidebarWidth = (): number => {
  try {
    const raw = window.localStorage.getItem(SIDEBAR_WIDTH_STORAGE_KEY);
    if (!raw) return SIDEBAR_DEFAULT_WIDTH;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? clampSidebarWidth(parsed) : SIDEBAR_DEFAULT_WIDTH;
  } catch {
    return SIDEBAR_DEFAULT_WIDTH;
  }
};

const saveSidebarWidth = (px: number): void => {
  try {
    window.localStorage.setItem(SIDEBAR_WIDTH_STORAGE_KEY, String(px));
  } catch {
    // Ignore if storage is prohibited (e.g., file:// or private mode).
  }
};

export interface ReportState {
  readonly data: CaptureReportData;
  readonly selectedStoryId: string | null;
  readonly viewMode: ViewMode;
  readonly selectedDeviceId: string | null;
  readonly search: string;
  readonly collapsedFolders: ReadonlySet<string>;
  readonly actualSize: boolean;
  readonly bgMode: StageBgMode;
  readonly cardMinWidth: number;
  readonly sidebarWidth: number;
  readonly showSource: boolean;
}

const createInitialState = (data: CaptureReportData = loadReportData()): ReportState => ({
  data,
  selectedStoryId: data.stories[0]?.id ?? null,
  viewMode: 'all',
  selectedDeviceId: data.devices[0]?.deviceId ?? null,
  search: '',
  collapsedFolders: new Set(),
  actualSize: false,
  bgMode: 'dark',
  cardMinWidth: 250,
  sidebarWidth: readSavedSidebarWidth(),
  showSource: false,
});

const toggleSetItem = <T>(set: ReadonlySet<T>, item: T): ReadonlySet<T> => {
  const next = new Set(set);
  if (next.has(item)) {
    next.delete(item);
  } else {
    next.add(item);
  }
  return next;
};

const stepItem = <T>(
  list: readonly T[],
  isCurrent: (item: T) => boolean,
  delta: number,
): T | undefined => {
  if (list.length === 0) return undefined;
  const idx = list.findIndex(isCurrent);
  const nextIdx = idx === -1 ? 0 : (((idx + delta) % list.length) + list.length) % list.length;
  return list[nextIdx];
};

export const ReportStore = signalStore(
  { providedIn: 'root' },

  withState<ReportState>(() => createInitialState()),

  withComputed((store) => {
    const projectName = computed(() => store.data().projectName || 'monkey-story');
    const devices = computed(() => store.data().devices);
    const allStories = computed(() => store.data().stories);

    const filteredStories = computed(() => filterStories(allStories(), store.search()));

    const treeRows = computed(() => {
      const tree = buildFolderTree(filteredStories());
      const forceOpen = store.search().trim().length > 0;
      return flattenTreeRows(tree, store.collapsedFolders(), forceOpen);
    });

    const selectedStory = computed<CapturedStoryItem | undefined>(() => {
      const id = store.selectedStoryId();
      return allStories().find((s) => s.id === id);
    });

    const selectedDevice = computed<CaptureDeviceResult | undefined>(() => {
      const id = store.selectedDeviceId();
      const list = devices();
      return list.find((d) => d.deviceId === id) ?? list[0];
    });

    const sources = computed(() => store.data().sources);

    const hasSources = computed(() => {
      const map = sources();
      return map !== undefined && Object.keys(map).length > 0;
    });

    const selectedStorySource = computed<ResolvedStorySource | undefined>(() => {
      const loc = selectedStory()?.source;
      const map = sources();
      if (!loc || !map) return undefined;
      const code = map[loc.filePath];
      if (code === undefined) return undefined;
      return {
        filePath: loc.filePath,
        code,
        startLine: loc.startLine,
        endLine: loc.endLine,
      };
    });

    return {
      projectName,
      devices,
      allStories,
      filteredStories,
      treeRows,
      selectedStory,
      selectedDevice,
      hasSources,
      selectedStorySource,
    };
  }),

  withMethods((store) => ({
    selectStory(storyId: string): void {
      patchState(store, { selectedStoryId: storyId });
    },

    selectDevice(deviceId: string): void {
      patchState(store, { selectedDeviceId: deviceId });
    },

    setViewMode(mode: ViewMode): void {
      patchState(store, { viewMode: mode });
    },

    openSingleDevice(deviceId: string): void {
      patchState(store, { selectedDeviceId: deviceId, viewMode: 'single' });
    },

    setSearch(value: string): void {
      patchState(store, { search: value });
    },

    toggleFolder(folderPath: string): void {
      patchState(store, (state) => ({
        collapsedFolders: toggleSetItem(state.collapsedFolders, folderPath),
      }));
    },

    expandAllFolders(): void {
      patchState(store, { collapsedFolders: new Set() });
    },

    collapseAllFolders(): void {
      const tree = buildFolderTree(store.allStories());
      patchState(store, {
        collapsedFolders: new Set(collectAllFolderPaths(tree)),
      });
    },

    toggleActualSize(): void {
      patchState(store, (state) => ({ actualSize: !state.actualSize }));
    },

    setBgMode(mode: StageBgMode): void {
      patchState(store, { bgMode: mode });
    },

    setCardMinWidth(px: number): void {
      patchState(store, { cardMinWidth: px });
    },

    setSidebarWidth(px: number): void {
      const clamped = clampSidebarWidth(px);
      patchState(store, { sidebarWidth: clamped });
      saveSidebarWidth(clamped);
    },

    resetSidebarWidth(): void {
      const clamped = clampSidebarWidth(SIDEBAR_DEFAULT_WIDTH);
      patchState(store, { sidebarWidth: clamped });
      saveSidebarWidth(clamped);
    },

    stepStory(delta: number): void {
      const next = stepItem(
        store.filteredStories(),
        (s) => s.id === store.selectedStoryId(),
        delta,
      );
      if (next) {
        patchState(store, { selectedStoryId: next.id });
      }
    },

    stepDevice(delta: number): void {
      const next = stepItem(store.devices(), (d) => d.deviceId === store.selectedDeviceId(), delta);
      if (next) {
        patchState(store, { selectedDeviceId: next.deviceId });
      }
    },

    toggleSource(): void {
      patchState(store, (state) => ({ showSource: !state.showSource }));
    },

    setShowSource(open: boolean): void {
      patchState(store, { showSource: open });
    },
  })),
);
