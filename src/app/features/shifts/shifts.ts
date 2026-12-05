import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule } from 'primeng/message';
import { SelectModule } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { Shift, XRead } from '../../core/models';
import { NotifyService, toApiError } from '../../core/notify.service';

@Component({
  selector: 'app-shifts',
  imports: [FormsModule, ButtonModule, CardModule, InputTextModule, MessageModule, SelectModule, TableModule, TagModule],
  template: `
    <p-card header="Shift">
      @if (shift(); as s) {
        <p>Shift #{{ s.id }} is <p-tag [value]="s.status" />.</p>
        <p-button label="X-read" icon="pi pi-chart-bar" severity="secondary" size="large" (onClick)="xRead()" />
        <h3>Cash in / out</h3>
        <div class="row">
          <p-select [options]="cmTypes" optionLabel="label" optionValue="value" [(ngModel)]="cmType" size="large" />
          <input pInputText type="number" [(ngModel)]="cmAmount" placeholder="Amount">
          <input pInputText [(ngModel)]="cmReason" placeholder="Reason">
          <p-button label="Record" size="large" (onClick)="cashMove(s.id)" />
        </div>
        <h3>Close shift</h3>
        <div class="row">
          <input pInputText type="number" [(ngModel)]="counted" placeholder="Counted cash">
          <p-button label="Close shift" severity="danger" size="large" (onClick)="close(s.id)" />
        </div>
      } @else {
        <p class="muted">No open shift.</p>
        <div class="row">
          <input pInputText type="number" [(ngModel)]="storeId" placeholder="Store id">
          <input pInputText type="number" [(ngModel)]="terminalId" placeholder="Terminal id">
          <input pInputText type="number" [(ngModel)]="opening" placeholder="Opening cash">
          <p-button label="Open shift" size="large" (onClick)="open()" />
        </div>
      }
      @if (msg()) { <p-message severity="error">{{ msg() }}</p-message> }
    </p-card>
    @if (report(); as r) {
      <p-card header="Shift report">
        <p-table [value]="rows(r)" styleClass="p-datatable-sm">
          <ng-template #body let-row><tr><td>{{ row[0] }}</td><td class="num">{{ row[1] }}</td></tr></ng-template>
        </p-table>
      </p-card>
    }`,
})
export class Shifts implements OnInit {
  private api = inject(ApiService);
  private auth = inject(AuthService);
  private notify = inject(NotifyService);
  shift = signal<Shift | null>(null);
  report = signal<XRead | null>(null);
  msg = signal('');
  storeId: number | null = this.auth.user()?.storeId ?? null;
  terminalId: number | null = null;
  opening = 0; counted: number | null = null;
  cmType = 'CASH_IN'; cmAmount: number | null = null; cmReason = '';

  cmTypes = [{ label: 'Cash in', value: 'CASH_IN' }, { label: 'Cash out', value: 'CASH_OUT' }];
  rows = (r: XRead): [string, unknown][] => [
    ['Sales count', r.salesCount], ['Gross sales', r.grossSales], ['Discounts', r.discountTotal], ['Tax', r.taxTotal],
    ['Refunds', r.refundTotal], ['Net sales', r.netSales], ['Opening cash', r.openingCash],
    ['Cash in / out', `${r.cashIn} / ${r.cashOut}`], ['Expected cash', r.expectedCash],
    ...(r.countedCash != null ? [['Counted cash', r.countedCash], ['Variance', r.variance]] as [string, unknown][] : []),
  ];

  ngOnInit() { this.load(); }
  load() {
    this.api.get<Shift>('sales/shifts/current').subscribe({
      next: s => this.shift.set(s),
      error: () => this.shift.set(null), // 404 = no open shift
    });
  }
  private fail = (e: unknown) => { const a = toApiError(e); this.msg.set([a.message, ...(a.details ?? [])].join(' | ')); };
  open() {
    this.msg.set('');
    this.api.post<Shift>('sales/shifts/open', { storeId: this.storeId, terminalId: this.terminalId, openingCash: this.opening })
      .subscribe({ next: s => { this.shift.set(s); this.notify.ok('Shift opened'); }, error: this.fail });
  }
  xRead() { const s = this.shift(); if (s) this.api.get<XRead>(`sales/shifts/${s.id}/x-read`).subscribe({ next: r => this.report.set(r), error: this.fail }); }
  cashMove(id: number) {
    this.api.post(`sales/shifts/${id}/cash-movements`, { type: this.cmType, amount: this.cmAmount, reason: this.cmReason })
      .subscribe({ next: () => { this.notify.ok('Recorded'); this.cmAmount = null; this.cmReason = ''; }, error: this.fail });
  }
  close(id: number) {
    this.api.post(`sales/shifts/${id}/close`, { countedCash: this.counted }).subscribe({
      next: () => { this.api.get<XRead>(`sales/shifts/${id}/x-read`).subscribe(r => this.report.set(r)); this.shift.set(null); this.notify.ok('Shift closed'); },
      error: this.fail,
    });
  }
}
