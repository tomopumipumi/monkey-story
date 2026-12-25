import { Component, computed, input, output } from '@angular/core';
import type {
  CaptureDeviceResult,
  CapturedStoryItem,
} from '../../../../../shared/models/report.model';
import { resolveStoryOutcome } from '../../../data/story-outcome.data';
import { StoryOutcomeBadge } from '../../story-outcome/story-outcome-badge';
import { StoryOutcomeFallback } from '../../story-outcome/story-outcome-fallback';

@Component({
  selector: 'app-device-card',
  imports: [StoryOutcomeBadge, StoryOutcomeFallback],
  templateUrl: './device-card.html',
  styleUrl: './device-card.css',
})
export class DeviceCard {
  readonly story = input.required<CapturedStoryItem>();
  readonly device = input.required<CaptureDeviceResult>();

  readonly selectDevice = output<string>();

  protected readonly outcome = computed(() => resolveStoryOutcome(this.device(), this.story().id));
}
