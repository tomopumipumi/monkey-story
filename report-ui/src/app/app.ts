import { Component } from '@angular/core';
import { ReportShell } from './features/report/report-shell';

@Component({
  selector: 'app-root',
  imports: [ReportShell],
  template: `<app-report-shell />`,
})
export class App {}
