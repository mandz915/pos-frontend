import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule } from 'primeng/message';
import { SelectModule } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { PageResult, PaymentMethod, Product, SaleView, Shift } from '../../core/models';
import { NotifyService, toApiError } from '../../core/notify.service';

interface CartLine { productId: number; quantity: number; }
interface PayLine { method: PaymentMethod; amount: number; }

@Component({
  selector: 'app-till',
  imports: [FormsModule, RouterLink, ButtonModule, CardModule, DialogModule, InputTextModule, MessageModule, SelectModule, TableModule, TagModule],
  template: `
  @if (!shift()) {
    <p-card header="Till"><p>No open shift. <a routerLink="/shifts">Open a shift</a> to start selling.</p></p-card>
  } @else {
  <div class="grid">
    <p-card header="Products">
      <div class="row">
        <input pInputText [(ngModel)]="query" placeholder="Scan barcode / SKU or type name" (keyup.enter)="find()" style="flex:1" autofocus>
        <p-button label="Find" icon="pi pi-search" size="large" (onClick)="find()" />
      </div>
      @if (results().length) {
        <p-table [value]="results()" styleClass="p-datatable-sm">
          <ng-template #body let-p>
            <tr><td>{{ p.name }} <span class="muted">{{ p.sku }}</span></td>
                <td class="num">{{ p.price }}</td>
                <td><p-button label="Add" size="large" (onClick)="add(p)" /></td></tr>
          </ng-template>
        </p-table>
      }
      @if (error()) { <p-message severity="error" [text]="error()" /> }
    </p-card>

    <p-card>
      <ng-template #title>Cart @if (view(); as v) { <p-tag [value]="v.sale.status" /> }</ng-template>
      @if (view(); as v) {
        <p-table [value]="v.lines" styleClass="p-datatable-sm">
          <ng-template #body let-l>
            <tr>
              <td>{{ l.name }}<br><span class="muted">{{ l.unitPrice }} each</span></td>
              <td><div class="row">
                  <p-button icon="pi pi-minus" severity="secondary" size="large" (onClick)="change(l.productId, -1)" />
                  <strong>{{ l.quantity }}</strong>
                  <p-button icon="pi pi-plus" severity="secondary" size="large" (onClick)="change(l.productId, 1)" /></div></td>
              <td class="num">{{ l.lineTotal }}</td>
            </tr>
          </ng-template>
        </p-table>
        <p class="num">Subtotal {{ v.sale.subtotal }} · Discount {{ v.sale.discountTotal }} · Tax {{ v.sale.taxTotal }}</p>
        <h3 class="num" data-testid="total">Total {{ v.sale.total }}</h3>

        @if (v.sale.status === 'OPEN') {
          <div class="row">
            <input pInputText [(ngModel)]="coupon" placeholder="Coupon code" style="flex:1">
            <p-button label="Apply" severity="secondary" size="large" (onClick)="applyCoupon()" />
          </div>
          <h3>Payment</h3>
          <div class="row">
            <p-select [options]="methods" [(ngModel)]="payMethod" size="large" />
            <input pInputText type="number" [(ngModel)]="payAmount" placeholder="Amount" aria-label="Amount">
            <p-button label="Add payment" severity="secondary" size="large" (onClick)="addPay()" />
          </div>
          @for (p of pays(); track $index) { <div>{{ p.method }} {{ p.amount }}</div> }
          <p class="muted">Paid {{ paid() }} of {{ v.sale.total }}</p>
          <div class="row">
            <p-button label="Checkout" icon="pi pi-check" size="large" (onClick)="checkout()" [disabled]="busy() || !v.lines.length" />
            <p-button label="Hold" severity="secondary" size="large" (onClick)="hold()" />
            <p-button label="Void" severity="danger" size="large" (onClick)="voidOpen = true" />
          </div>
        }
        @if (v.sale.status === 'HELD') { <p-button label="Resume" size="large" (onClick)="resume()" /> }
        @if (v.sale.status === 'COMPLETED') {
          <p-message severity="success" [text]="'Change due: ' + v.sale.changeDue" />
          <div class="row"><p-button label="Print receipt" icon="pi pi-print" size="large" (onClick)="print()" />
            <p-button label="New sale" severity="secondary" size="large" (onClick)="reset()" /></div>
        }
      } @else { <p class="muted">Empty. Add a product to start.</p> }
    </p-card>
  </div>
  @if (receipt()) { <pre class="receipt">{{ receipt() }}</pre> }
  <p-dialog header="Void sale" [(visible)]="voidOpen" [modal]="true" [style]="{width:'24rem'}">
    <input pInputText [(ngModel)]="voidReason" placeholder="Reason" style="width:100%">
    <p><p-button label="Confirm void" severity="danger" (onClick)="confirmVoid()" [disabled]="!voidReason.trim()" /></p>
  </p-dialog>
  }`,
})
export class Till implements OnInit {
  private api = inject(ApiService);
  private auth = inject(AuthService);
  private notify = inject(NotifyService);

  shift = signal<Shift | null>(null);
  view = signal<SaleView | null>(null);
  results = signal<Product[]>([]);
  pays = signal<PayLine[]>([]);
  receipt = signal('');
  error = signal('');
  busy = signal(false);
  methods: PaymentMethod[] = ['CASH', 'CARD', 'EWALLET'];
  voidOpen = false; voidReason = '';
  query = ''; coupon = ''; payMethod: PaymentMethod = 'CASH'; payAmount: number | null = null;
  private coupons: string[] = [];
  /** Generated once per cart and reused so retries return the same sale. */
  private clientRef = crypto.randomUUID();
  paid = computed(() => this.pays().reduce((s, p) => s + p.amount, 0));

  ngOnInit() {
    this.api.get<Shift>('sales/shifts/current').subscribe({ next: s => this.shift.set(s), error: () => this.shift.set(null) });
  }

  private fail = (e: unknown) => { this.busy.set(false); const a = toApiError(e); this.error.set([a.message, ...(a.details ?? [])].join(' | ')); };

  find() {
    const q = this.query.trim(); if (!q) return;
    this.error.set('');
    this.api.get<Product>(`catalog/products/barcode/${encodeURIComponent(q)}`).subscribe({
      next: p => this.add(p),
      error: () => this.api.get<Product>(`catalog/products/sku/${encodeURIComponent(q)}`).subscribe({
        next: p => this.add(p),
        // Name search: the brief gives no server-side filter, so filter one page client-side.
        error: () => this.api.get<PageResult<Product>>('catalog/products', { page: 0, size: 200 }).subscribe({
          next: r => this.results.set(r.items.filter(p => p.name.toLowerCase().includes(q.toLowerCase())).slice(0, 20)),
          error: this.fail,
        }),
      }),
    });
  }

  add(p: Product) { this.query = ''; this.results.set([]); this.change(p.id, 1); }

  change(productId: number, delta: number) {
    const lines = new Map<number, number>((this.view()?.lines ?? []).map(l => [l.productId, l.quantity]));
    const q = (lines.get(productId) ?? 0) + delta;
    if (q <= 0) lines.delete(productId); else lines.set(productId, q);
    this.push([...lines].map(([productId, quantity]) => ({ productId, quantity })));
  }

  applyCoupon() { if (this.coupon.trim()) { this.coupons.push(this.coupon.trim()); this.coupon = ''; this.push(this.currentLines()); } }
  private currentLines(): CartLine[] { return (this.view()?.lines ?? []).map(l => ({ productId: l.productId, quantity: l.quantity })); }

  private push(lines: CartLine[]) {
    const u = this.auth.user(); const s = this.shift() as Record<string, unknown>;
    const v = this.view();
    const req = v
      ? this.api.put<SaleView>(`sales/${v.sale.id}/lines`, { lines, couponCodes: this.coupons })
      : this.api.post<SaleView>('sales', { clientRef: this.clientRef, storeId: s['storeId'] ?? u?.storeId, terminalId: s['terminalId'], customerId: null, lines, couponCodes: this.coupons });
    req.subscribe({ next: r => { this.view.set(r); this.error.set(''); }, error: this.fail });
  }

  addPay() { if (this.payAmount && this.payAmount > 0) { this.pays.update(p => [...p, { method: this.payMethod, amount: this.payAmount! }]); this.payAmount = null; } }

  checkout() {
    const v = this.view(); if (!v) return;
    if (!this.pays().length && this.payAmount) this.addPay();
    this.busy.set(true);
    this.api.post<SaleView>(`sales/${v.sale.id}/checkout`, { payments: this.pays().map(p => ({ ...p, reference: null })) })
      .subscribe({ next: r => { this.view.set(r); this.busy.set(false); }, error: this.fail });
  }
  hold() { const v = this.view(); if (v) this.api.post<SaleView>(`sales/${v.sale.id}/hold`).subscribe({ next: r => { this.view.set(r); this.notify.ok('Sale held'); }, error: this.fail }); }
  resume() { const v = this.view(); if (v) this.api.post<SaleView>(`sales/${v.sale.id}/resume`).subscribe({ next: r => this.view.set(r), error: this.fail }); }
  confirmVoid() {
    const v = this.view(); if (!v || !this.voidReason.trim()) return;
    this.api.post(`sales/${v.sale.id}/void`, { reason: this.voidReason.trim() }).subscribe({
      next: () => { this.voidOpen = false; this.voidReason = ''; this.notify.ok('Sale voided'); this.reset(); }, error: this.fail });
  }
  print() {
    const v = this.view(); if (!v) return;
    this.api.getText(`sales/${v.sale.id}/receipt`).subscribe({ next: t => { this.receipt.set(t); setTimeout(() => window.print(), 50); }, error: this.fail });
  }
  reset() { this.view.set(null); this.pays.set([]); this.coupons = []; this.receipt.set(''); this.clientRef = crypto.randomUUID(); }
}
