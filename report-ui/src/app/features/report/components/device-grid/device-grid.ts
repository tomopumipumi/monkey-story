import { Component, input, output } from '@angular/core';
import type {
  CaptureDeviceResult,
  CapturedStoryItem,
} from '../../../../shared/models/report.model';
import { DeviceCard } from './device-card/device-card';

@Component({
  selector: 'app-device-grid',
  imports: [DeviceCard],
  template: `
    <div class="device-grid" [style.--card-min.px]="cardMinWidth()">
      @for (dev of devices(); track dev.deviceId) {
        <app-device-card
          [story]="story()"
          [device]="dev"
          (selectDevice)="selectDevice.emit($event)"
        />
      }
    </div>
  `,
  styles: `
    .device-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, var(--card-min, 250px)), 1fr));
      gap: 16px;
      align-items: start;
    }

    @media (max-width: 768px) {
      .device-grid {
        gap: 12px;
      }
    }
  `,
})
export class DeviceGrid {
  readonly story = input.required<CapturedStoryItem>();
  readonly devices = input.required<readonly CaptureDeviceResult[]>();
  readonly cardMinWidth = input<number>(250);

  readonly selectDevice = output<string>();
}
