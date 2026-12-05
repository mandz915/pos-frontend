import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { CheckboxModule } from 'primeng/checkbox';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule } from 'primeng/message';
import { SelectModule } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { PageResult, SaleHeader, SaleView } from '../../core/models';
import { NotifyService, toApiError } from '../../core/notify.service';

@Component({
  selector: 'app-sales',
  imports: [FormsModule, ButtonModule, CardModule, CheckboxModule, InputTextModule, MessageModule, SelectModule, TableModule, TagModule],
  template: `
  <p-card header="Sales history">
    <p-table [value]="list()" [paginator]="false" styleClass="p-datatable-sm">
      <ng-template #header><tr><th>Receipt</th><th>Status</th><th>Created</th><th class="num">Total</th><th></th></tr></ng-template>
      <ng-template #body let-s>
        <tr><td>{{ s.receiptNo ?? s.id }}</td><td><p-tag [value]="s.status" /></td><td>{{ s.createdAt }}</td>
            <td class="num">{{ s.total }}</td><td><p-button label="Open" severity="secondary" (onClick)="open(s.id)" /></td></tr>
      </ng-template>
    </p-table>
    <div class="row">
      <p-button icon="pi pi-chevron-left" severity="secondary" [disabled]="page() === 0" (onClick)="load(page() - 1)" />
      <span>Page {{ page() + 1 }} · {{ total() }} sales</span>
      <p-button icon="pi pi-chevron-right" severity="secondary" [disabled]="(page() + 1) * 50 >= total()" (onClick)="load(page() + 1)" />
    </div>
  </p-card>

  @if (view(); as v) {
    <p-card [header]="'Sale ' + (v.sale.receiptNo ?? v.sale.id)">
      <p-tag [value]="v.sale.status" />
      <p-table [value]="v.lines" styleClass="p-datatable-sm">
        <ng-template #header><tr><th>Item</th><th class="num">Qty</th><th class="num">Returned</th><th class="num">Total</th>
          @if (canRefund() && v.sale.status === 'COMPLETED') { <th>Refund qty</th> }</tr></ng-template>
        <ng-template #body let-l>
          <tr><td>{{ l.name }}</td><td class="num">{{ l.quantity }}</td><td class="num">{{ l.returnedQty }}</td><td class="num">{{ l.lineTotal }}</td>
            @if (canRefund() && v.sale.status === 'COMPLETED') {
              <td><input pInputText type="number" min="0" [max]="l.quantity - l.returnedQty" style="width:90px"
                         [ngModel]="qty[l.id] ?? 0" (ngModelChange)="qty[l.id] = $event"></td>
            }</tr>
        </ng-template>
      </p-table>
      @if (canRefund() && v.sale.status === 'COMPLETED') {
        <h3>Refund</h3>
        <div class="row">
          <input pInputText [(ngModel)]="reason" placeholder="Reason">
          <p-select [options]="methods" [(ngModel)]="method" />
          <p-checkbox [(ngModel)]="restock" [binary]="true" inputId="restock" /><label for="restock" style="margin:0">Restock</label>
          <p-button label="Refund selected" severity="danger" (onClick)="refund(v.sale.id)" />
        </div>
      }
      @if (err()) { <p-message severity="error">{{ err() }}</p-message> }
    </p-card>
  }`,
})
export class Sales implements OnInit {
  private api = inject(ApiService);
  private auth = inject(AuthService);
  private notify = inject(NotifyService);
  list = signal<SaleHeader[]>([]);
  page = signal(0); total = signal(0);
  view = signal<SaleView | null>(null);
  err = signal('');
  qty: Record<number, number> = {};
  methods = ['CASH', 'CARD', 'EWALLET'];
  reason = ''; method = 'CASH'; restock = true;
  canRefund = () => this.auth.hasAny('ADMIN', 'MANAGER', 'SUPERVISOR');

  ngOnInit() { this.load(0); }
  load(page: number) {
    this.api.get<PageResult<SaleHeader>>('sales', { page, size: 50 }).subscribe(r => { this.list.set(r.items); this.page.set(r.page); this.total.set(r.total); });
  }
  open(id: number) { this.qty = {}; this.err.set(''); this.api.get<SaleView>(`sales/${id}`).subscribe(v => this.view.set(v)); }
  refund(id: number) {
    const lines = Object.entries(this.qty).filter(([, q]) => q > 0).map(([saleLineId, quantity]) => ({ saleLineId: +saleLineId, quantity }));
    if (!lines.length) { this.err.set('Choose at least one line quantity.'); return; }
    this.api.post(`sales/${id}/refund`, { reason: this.reason, method: this.method, restock: this.restock, lines }).subscribe({
      next: () => { this.notify.ok('Refund recorded'); this.open(id); this.load(this.page()); },
      error: e => { const a = toApiError(e); this.err.set([a.message, ...(a.details ?? [])].join(' | ')); },
    });
  }
}
