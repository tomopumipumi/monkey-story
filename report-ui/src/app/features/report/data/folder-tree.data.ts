import type { CapturedStoryItem } from '../../../shared/models/report.model';

export interface FolderTreeNode {
  readonly name: string;
  readonly path: string;
  readonly folders: readonly FolderTreeNode[];
  readonly stories: readonly CapturedStoryItem[];
  readonly totalStoryCount: number;
  readonly errorStoryCount: number;
}

export type TreeRow =
  | {
      readonly kind: 'folder';
      readonly key: string;
      readonly path: string;
      readonly name: string;
      readonly depth: number;
      readonly isOpen: boolean;
      readonly count: number;
      readonly errorCount: number;
    }
  | {
      readonly kind: 'story';
      readonly key: string;
      readonly story: CapturedStoryItem;
      readonly depth: number;
      readonly errorCount: number;
    };

interface MutableFolderNode {
  readonly name: string;
  readonly path: string;
  readonly folders: Map<string, MutableFolderNode>;
  readonly stories: CapturedStoryItem[];
}

const EMPTY_ERROR_COUNTS: ReadonlyMap<string, number> = new Map();

const freezeNode = (
  node: MutableFolderNode,
  storyErrorCounts: ReadonlyMap<string, number>,
): FolderTreeNode => {
  const folders = [...node.folders.values()]
    .sort((a, b) => a.name.localeCompare(b.name, 'en'))
    .map((child) => freezeNode(child, storyErrorCounts));

  const childCount = folders.reduce((sum, f) => sum + f.totalStoryCount, 0);
  const ownErrorStories = node.stories.filter((s) => (storyErrorCounts.get(s.id) ?? 0) > 0).length;
  const childErrorStories = folders.reduce((sum, f) => sum + f.errorStoryCount, 0);

  return {
    name: node.name,
    path: node.path,
    folders,
    stories: [...node.stories],
    totalStoryCount: node.stories.length + childCount,
    errorStoryCount: ownErrorStories + childErrorStories,
  };
};

export const buildFolderTree = (
  stories: readonly CapturedStoryItem[],
  storyErrorCounts: ReadonlyMap<string, number> = EMPTY_ERROR_COUNTS,
): FolderTreeNode => {
  const root: MutableFolderNode = {
    name: '',
    path: '',
    folders: new Map(),
    stories: [],
  };

  for (const story of stories) {
    const segments = story.folderPath ? story.folderPath.split('/').filter(Boolean) : [];
    let current = root;
    let accPath = '';

    for (const seg of segments) {
      accPath = accPath ? `${accPath}/${seg}` : seg;
      let next = current.folders.get(seg);
      if (!next) {
        next = { name: seg, path: accPath, folders: new Map(), stories: [] };
        current.folders.set(seg, next);
      }
      current = next;
    }

    current.stories.push(story);
  }

  return freezeNode(root, storyErrorCounts);
};

export const collectAllFolderPaths = (node: FolderTreeNode): readonly string[] => [
  ...(node.path ? [node.path] : []),
  ...node.folders.flatMap(collectAllFolderPaths),
];

export const flattenTreeRows = (
  node: FolderTreeNode,
  collapsedFolders: ReadonlySet<string>,
  forceOpen: boolean,
  storyErrorCounts: ReadonlyMap<string, number> = EMPTY_ERROR_COUNTS,
  depth = 0,
): readonly TreeRow[] => {
  const folderRows = node.folders.flatMap((folder): readonly TreeRow[] => {
    const isOpen = forceOpen || !collapsedFolders.has(folder.path);
    const header: TreeRow = {
      kind: 'folder',
      key: `folder:${folder.path}`,
      path: folder.path,
      name: folder.name,
      depth,
      isOpen,
      count: folder.totalStoryCount,
      errorCount: folder.errorStoryCount,
    };
    return isOpen
      ? [
          header,
          ...flattenTreeRows(folder, collapsedFolders, forceOpen, storyErrorCounts, depth + 1),
        ]
      : [header];
  });

  const storyRows: readonly TreeRow[] = node.stories.map((story) => ({
    kind: 'story',
    key: `story:${story.id}`,
    story,
    depth,
    errorCount: storyErrorCounts.get(story.id) ?? 0,
  }));

  return [...folderRows, ...storyRows];
};

export const filterStories = (
  stories: readonly CapturedStoryItem[],
  query: string,
): readonly CapturedStoryItem[] => {
  const q = query.trim().toLowerCase();
  if (!q) return stories;
  return stories.filter(
    (s) => s.label.toLowerCase().includes(q) || s.folderPath.toLowerCase().includes(q),
  );
};
