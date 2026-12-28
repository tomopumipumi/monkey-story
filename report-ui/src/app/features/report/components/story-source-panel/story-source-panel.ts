import {
  Component,
  computed,
  effect,
  type ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { I18nStore } from '../../../../shared/i18n/i18n.store';
import { EmptyState } from '../../../../shared/ui/empty-state/empty-state';
import { highlightMonkeyC } from '../../data/monkeyc-highlight.data';
import type { ResolvedStorySource } from '../../report.store';

@Component({
  selector: 'app-story-source-panel',
  imports: [EmptyState],
  host: {
    '[class.maximized]': 'maximized()',
  },
  templateUrl: './story-source-panel.html',
  styleUrl: './story-source-panel.css',
})
export class StorySourcePanel {
  readonly source = input<ResolvedStorySource | undefined>(undefined);
  readonly maximized = input<boolean>(false);
  readonly jumpToken = input<number>(0);

  readonly toggleMaximize = output<void>();
  readonly closePanel = output<void>();

  protected readonly i18n = inject(I18nStore);
  protected readonly copied = signal(false);

  private readonly codeScroll = viewChild<ElementRef<HTMLElement>>('codeScroll');
  private copyTimer: ReturnType<typeof setTimeout> | undefined;

  protected readonly lines = computed(() => {
    const current = this.source();
    return current ? highlightMonkeyC(current.code) : [];
  });

  protected readonly rangeBadge = computed<string | null>(() => {
    const current = this.source();
    if (!current?.startLine) return null;
    const end = current.endLine ?? current.startLine;
    if (end <= current.startLine) {
      return this.i18n.t('source.singleLine', { line: current.startLine });
    }
    return this.i18n.t('source.lineRange', { start: current.startLine, end });
  });

  constructor() {
    effect(() => {
      this.jumpToken();
      const current = this.source();
      const targetLine = current?.startLine;
      if (!current || !targetLine) return;

      queueMicrotask(() => this.scrollToLine(targetLine, 'smooth'));
    });
  }

  protected isHighlighted(lineNumber: number): boolean {
    const current = this.source();
    if (!current?.startLine) return false;
    const end = current.endLine ?? current.startLine;
    return lineNumber >= current.startLine && lineNumber <= end;
  }

  protected jumpToHighlight(): void {
    const targetLine = this.source()?.startLine;
    if (targetLine) {
      this.scrollToLine(targetLine, 'smooth');
    }
  }

  protected async copyCode(): Promise<void> {
    const code = this.source()?.code;
    if (!code) return;

    try {
      await navigator.clipboard.writeText(code);
      this.copied.set(true);
      if (this.copyTimer !== undefined) clearTimeout(this.copyTimer);
      this.copyTimer = setTimeout(() => this.copied.set(false), 1600);
    } catch {
      // Ignore clipboard permission errors (e.g. restricted file:// contexts).
    }
  }

  private scrollToLine(lineNumber: number, behavior: ScrollBehavior): void {
    const container = this.codeScroll()?.nativeElement;
    if (!container) return;
    const row = container.querySelector<HTMLElement>(`[data-line="${lineNumber}"]`);
    row?.scrollIntoView({ block: 'center', behavior });
  }
}
