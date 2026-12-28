import type {
  AnnotationImageAsset,
  AnnotationMetric,
  AnnotationMetricTone,
  AnnotationRegion,
  AnnotationsDocument,
  AnnotationSeverity,
  AnnotationStatus,
  ReportAnnotation,
} from '../../../shared/models/annotations.model';
import type { BadgeTone } from '../../../shared/ui/status-badge/status-badge';

export interface AnnotationFilterCriteria {
  readonly severity: AnnotationSeverity | 'all';
  readonly source: string | 'all';
  readonly tag: string | 'all';
}

export interface StoryAnnotationSummary {
  readonly count: number;
  readonly worstSeverity: AnnotationSeverity;
}

export type MarkdownInlinePart =
  | { readonly kind: 'text'; readonly text: string }
  | { readonly kind: 'strong'; readonly text: string }
  | { readonly kind: 'code'; readonly text: string }
  | { readonly kind: 'link'; readonly label: string; readonly url: string };

export type MarkdownBlock =
  | { readonly kind: 'paragraph'; readonly parts: readonly MarkdownInlinePart[] }
  | { readonly kind: 'list'; readonly items: readonly (readonly MarkdownInlinePart[])[] }
  | { readonly kind: 'codeblock'; readonly text: string };

const SEVERITY_RANK: Readonly<Record<AnnotationSeverity, number>> = {
  pass: 0,
  info: 1,
  warn: 2,
  error: 3,
};

const VALID_SEVERITIES = new Set<string>(['pass', 'info', 'warn', 'error']);

export const pickHigherSeverity = (
  a: AnnotationSeverity | undefined,
  b: AnnotationSeverity | undefined,
): AnnotationSeverity | undefined => {
  if (!a) return b;
  if (!b) return a;
  return SEVERITY_RANK[b] > SEVERITY_RANK[a] ? b : a;
};

export const severityToBadgeTone = (severity: AnnotationSeverity): BadgeTone => {
  switch (severity) {
    case 'error':
      return 'danger';
    case 'warn':
      return 'warn';
    case 'info':
      return 'info';
    case 'pass':
      return 'ok';
  }
};

export const statusToBadgeTone = (status: AnnotationStatus): BadgeTone => {
  switch (status) {
    case 'fail':
      return 'danger';
    case 'warn':
      return 'warn';
    case 'info':
      return 'info';
    case 'pass':
      return 'ok';
  }
};

export const metricToneToBadgeTone = (tone: AnnotationMetricTone | undefined): BadgeTone => {
  switch (tone) {
    case 'danger':
      return 'danger';
    case 'warn':
      return 'warn';
    case 'ok':
      return 'ok';
    default:
      return 'neutral';
  }
};

export const formatMetricValue = (metric: AnnotationMetric): string =>
  metric.unit ? `${metric.value}${metric.unit}` : String(metric.value);

export const parseAnnotationsDocument = (rawText: string): AnnotationsDocument => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText.replace(/^\uFEFF/, ''));
  } catch (err) {
    throw new Error(err instanceof Error ? err.message : 'Invalid JSON', {
      cause: err,
    });
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error('Root value must be a JSON object.');
  }

  const obj = parsed as Record<string, unknown>;
  if (obj['version'] !== 1) {
    throw new Error(`Unsupported version "${String(obj['version'])}". Expected 1.`);
  }

  if (!Array.isArray(obj['annotations'])) {
    throw new Error('Missing "annotations" array.');
  }

  for (const [idx, item] of obj['annotations'].entries()) {
    if (typeof item !== 'object' || item === null || Array.isArray(item)) {
      throw new Error(`annotations[${idx}] must be an object.`);
    }
    const rec = item as Record<string, unknown>;
    if (typeof rec['source'] !== 'string' || rec['source'].trim().length === 0) {
      throw new Error(`annotations[${idx}].source must be a non-empty string.`);
    }
    if (typeof rec['label'] !== 'string' || rec['label'].trim().length === 0) {
      throw new Error(`annotations[${idx}].label must be a non-empty string.`);
    }
    if (typeof rec['severity'] !== 'string' || !VALID_SEVERITIES.has(rec['severity'])) {
      throw new Error(`annotations[${idx}].severity must be one of pass, info, warn, error.`);
    }
    if (
      typeof rec['target'] !== 'object' ||
      rec['target'] === null ||
      Array.isArray(rec['target'])
    ) {
      throw new Error(`annotations[${idx}].target must be an object.`);
    }
  }

  return parsed as AnnotationsDocument;
};

export const fetchAnnotationsDocument = async (): Promise<AnnotationsDocument | null> => {
  if (typeof fetch !== 'function') return null;

  try {
    const res = await fetch('./annotations.json', { cache: 'no-store' });
    if (!res.ok) {
      return null;
    }
    const text = await res.text();
    return parseAnnotationsDocument(text);
  } catch {
    // Ignore 404, offline, or file:// fetch restrictions silently.
    return null;
  }
};

export const hasActiveAnnotationFilter = (criteria: AnnotationFilterCriteria): boolean =>
  criteria.severity !== 'all' || criteria.source !== 'all' || criteria.tag !== 'all';

export const filterAnnotations = (
  annotations: readonly ReportAnnotation[],
  criteria: AnnotationFilterCriteria,
): readonly ReportAnnotation[] =>
  annotations.filter((ann) => {
    if (criteria.severity !== 'all' && ann.severity !== criteria.severity) {
      return false;
    }
    if (criteria.source !== 'all' && ann.source !== criteria.source) {
      return false;
    }
    if (criteria.tag !== 'all' && !(ann.tags?.includes(criteria.tag) ?? false)) {
      return false;
    }
    return true;
  });

export const sortAnnotationsBySeverity = (
  annotations: readonly ReportAnnotation[],
): readonly ReportAnnotation[] =>
  [...annotations].sort((a, b) => SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity]);

export const summarizeStoryAnnotations = (
  annotations: readonly ReportAnnotation[],
): ReadonlyMap<string, StoryAnnotationSummary> => {
  const map = new Map<string, StoryAnnotationSummary>();

  for (const ann of annotations) {
    const storyId = ann.target.storyId;
    if (!storyId) continue;

    const prev = map.get(storyId);
    if (!prev) {
      map.set(storyId, { count: 1, worstSeverity: ann.severity });
    } else {
      map.set(storyId, {
        count: prev.count + 1,
        worstSeverity: pickHigherSeverity(prev.worstSeverity, ann.severity) ?? ann.severity,
      });
    }
  }

  return map;
};

export const selectDeviceCardAnnotations = (
  annotations: readonly ReportAnnotation[],
  storyId: string,
  deviceId: string,
): readonly ReportAnnotation[] =>
  sortAnnotationsBySeverity(
    annotations.filter((ann) => ann.target.storyId === storyId && ann.target.device === deviceId),
  );

export const selectStoryAnnotations = (
  annotations: readonly ReportAnnotation[],
  storyId: string,
): readonly ReportAnnotation[] =>
  sortAnnotationsBySeverity(annotations.filter((ann) => ann.target.storyId === storyId));

export const selectSingleDeviceAnnotations = (
  annotations: readonly ReportAnnotation[],
  storyId: string,
  deviceId: string,
): readonly ReportAnnotation[] =>
  sortAnnotationsBySeverity(
    annotations.filter(
      (ann) =>
        ann.target.storyId === storyId &&
        (ann.target.device === undefined || ann.target.device === deviceId),
    ),
  );

export const selectReportLevelAnnotations = (
  annotations: readonly ReportAnnotation[],
): readonly ReportAnnotation[] =>
  sortAnnotationsBySeverity(annotations.filter((ann) => !ann.target.storyId && !ann.target.device));

export const isSafeUrl = (url: string): boolean => /^(?:https?:\/\/|\/|\.\/|\.\.\/|#)/i.test(url);

const INLINE_TOKEN_RE = /`([^`]+)`|\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;

const parseInlineMarkdown = (text: string): readonly MarkdownInlinePart[] => {
  const parts: MarkdownInlinePart[] = [];
  let cursor = 0;

  for (const match of text.matchAll(INLINE_TOKEN_RE)) {
    const index = match.index ?? 0;
    if (index > cursor) {
      parts.push({ kind: 'text', text: text.slice(cursor, index) });
    }

    if (match[1] !== undefined) {
      parts.push({ kind: 'code', text: match[1] });
    } else if (match[2] !== undefined) {
      parts.push({ kind: 'strong', text: match[2] });
    } else if (match[3] !== undefined && match[4] !== undefined) {
      if (isSafeUrl(match[4])) {
        parts.push({ kind: 'link', label: match[3], url: match[4] });
      } else {
        parts.push({ kind: 'text', text: match[3] });
      }
    }

    cursor = index + match[0].length;
  }

  if (cursor < text.length) {
    parts.push({ kind: 'text', text: text.slice(cursor) });
  }

  return parts;
};

export const parseSimpleMarkdown = (markdown: string): readonly MarkdownBlock[] => {
  const lines = markdown.split(/\r?\n/);
  const blocks: MarkdownBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i] ?? '';
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    if (trimmed.startsWith('```')) {
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !(lines[i] ?? '').trim().startsWith('```')) {
        codeLines.push(lines[i] ?? '');
        i += 1;
      }
      if (i < lines.length) i += 1;
      blocks.push({ kind: 'codeblock', text: codeLines.join('\n') });
      continue;
    }

    if (/^[-*]\s+/.test(trimmed)) {
      const items: (readonly MarkdownInlinePart[])[] = [];
      while (i < lines.length) {
        const current = (lines[i] ?? '').trim();
        if (!/^[-*]\s+/.test(current)) break;
        items.push(parseInlineMarkdown(current.replace(/^[-*]\s+/, '')));
        i += 1;
      }
      blocks.push({ kind: 'list', items });
      continue;
    }

    const paraLines: string[] = [];
    while (i < lines.length) {
      const current = (lines[i] ?? '').trim();
      if (!current || current.startsWith('```') || /^[-*]\s+/.test(current)) break;
      paraLines.push(current);
      i += 1;
    }
    blocks.push({ kind: 'paragraph', parts: parseInlineMarkdown(paraLines.join(' ')) });
  }

  return blocks;
};

export interface ComparisonImageSet {
  readonly before?: string;
  readonly diff?: string;
  readonly overlay?: string;
  readonly extra: readonly AnnotationImageAsset[];
}

export interface OverlayRegionItem {
  readonly key: string;
  readonly region: AnnotationRegion;
  readonly severity: AnnotationSeverity;
  readonly label: string;
  readonly source: string;
}

export const resolveReportAssetPath = (rawSrc: string | undefined): string | null => {
  if (!rawSrc) return null;
  const trimmed = rawSrc.trim();
  if (!trimmed) return null;

  if (/^(?:https?:\/\/|data:image\/)/i.test(trimmed)) {
    return trimmed;
  }

  // Reject schemes like javascript: or paths escaping report root via ..
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
    return null;
  }

  const posix = trimmed.replace(/\\/g, '/').replace(/^\.\//, '').replace(/^\/+/, '');
  const segments = posix.split('/').filter(Boolean);
  if (segments.length === 0 || segments.some((seg) => seg === '..')) {
    return null;
  }

  return segments.join('/');
};

export const collectComparisonImages = (
  annotations: readonly ReportAnnotation[],
): ComparisonImageSet => {
  let before: string | undefined;
  let diff: string | undefined;
  let overlay: string | undefined;
  const extra: AnnotationImageAsset[] = [];
  const seenExtra = new Set<string>();

  for (const ann of annotations) {
    const imgs = ann.images;
    if (!imgs) continue;

    if (!before) {
      before = resolveReportAssetPath(imgs.before) ?? undefined;
    }
    if (!diff) {
      diff = resolveReportAssetPath(imgs.diff) ?? undefined;
    }
    if (!overlay) {
      overlay = resolveReportAssetPath(imgs.overlay) ?? undefined;
    }

    for (const item of imgs.extra ?? []) {
      const resolved = resolveReportAssetPath(item.src);
      if (resolved && !seenExtra.has(resolved)) {
        seenExtra.add(resolved);
        extra.push({ label: item.label, src: resolved });
      }
    }
  }

  return { before, diff, overlay, extra };
};

export const collectOverlayRegions = (
  annotations: readonly ReportAnnotation[],
): readonly OverlayRegionItem[] => {
  const items: OverlayRegionItem[] = [];

  for (const [annIdx, ann] of annotations.entries()) {
    for (const [regIdx, region] of (ann.regions ?? []).entries()) {
      items.push({
        key: `${ann.id ?? annIdx}:${regIdx}`,
        region,
        severity: region.severity ?? ann.severity,
        label: region.label ?? ann.label,
        source: ann.source,
      });
    }
  }

  return items;
};
