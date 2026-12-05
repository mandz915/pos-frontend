import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { DialogModule } from 'primeng/dialog';
import { MessageModule } from 'primeng/message';
import { TableModule } from 'primeng/table';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { NotifyService, toApiError } from '../../core/notify.service';
import { Action, ResCfg, RowAction } from './resources';

type Row = Record<string, unknown>;

/** Accepts a page { items }, a plain array, or a single object. */
export function normalize(res: unknown): { rows: Row[]; page: number; total: number } {
  const r = res as { items?: Row[]; page?: number; total?: number } | Row[] | Row | null;
  if (Array.isArray(r)) return { rows: r, page: 0, total: r.length };
  if (r && Array.isArray((r as { items?: Row[] }).items)) { const p = r as { items: Row[]; page?: number; total?: number }; return { rows: p.items, page: p.page ?? 0, total: p.total ?? p.items.length }; }
  return { rows: r ? [r as Row] : [], page: 0, total: r ? 1 : 0 };
}
/** Columns come from the data itself (primitive fields only, max 8). */
export function columnsOf(rows: Row[]): string[] {
  const first = rows[0] ?? {};
  return Object.keys(first).filter(k => first[k] === null || typeof first[k] !== 'object').slice(0, 8);
}

interface Dlg { title: string; method: string; url: string; body: string; hint?: string; readOnly?: boolean; }

@Component({
  selector: 'app-resource-list',
  imports: [FormsModule, ButtonModule, CardModule, DialogModule, MessageModule, TableModule],
  template: `
  <p-card [header]="cfg.title">
    <div class="row" style="margin-bottom:12px">
      @if (cfg.create && canWrite()) { <p-button label="New" icon="pi pi-plus" size="large" (onClick)="openCreate()" /> }
      @for (a of actions(); track a.label) { <p-button [label]="a.label" severity="secondary" size="large" (onClick)="openAction(a)" /> }
      @if (cfg.csvPath) { <p-button label="Download CSV" icon="pi pi-download" severity="secondary" size="large" (onClick)="csv()" /> }
      <p-button icon="pi pi-refresh" severity="secondary" size="large" (onClick)="load(page())" aria-label="Reload" />
    </div>
    @if (error()) { <p-message severity="error">{{ error() }}</p-message> }
    <p-table [value]="rows()" styleClass="p-datatable-sm" [scrollable]="true">
      <ng-template #header><tr>@for (c of cols(); track c) { <th>{{ c }}</th> }<th></th></tr></ng-template>
      <ng-template #body let-r>
        <tr>@for (c of cols(); track c) { <td>{{ cell(r, c) }}</td> }
          <td><div class="row">
            @if (cfg.edit && canWrite()) { <p-button label="Edit" size="small" severity="secondary" (onClick)="openEdit(r)" /> }
            @for (a of rowActions(); track a.label) { <p-button [label]="a.label" size="small" severity="secondary" (onClick)="runRow(a, r)" /> }
          </div></td></tr>
      </ng-template>
      <ng-template #emptymessage><tr><td [attr.colspan]="cols().length + 1" class="muted">No records.</td></tr></ng-template>
    </p-table>
    @if (cfg.paged !== false) {
      <div class="row" style="margin-top:12px">
        <p-button icon="pi pi-chevron-left" severity="secondary" [disabled]="page() === 0" (onClick)="load(page() - 1)" />
        <span>Page {{ page() + 1 }} · {{ total() }} records</span>
        <p-button icon="pi pi-chevron-right" severity="secondary" [disabled]="(page() + 1) * 50 >= total()" (onClick)="load(page() + 1)" />
      </div>
    }
  </p-card>

  <p-dialog [header]="dlg()?.title ?? ''" [visible]="!!dlg()" (visibleChange)="!$event && dlg.set(null)" [modal]="true" [style]="{width:'36rem'}">
    @if (dlg(); as d) {
      @if (d.hint) { <p-message severity="info">{{ d.hint }}</p-message> }
      @if (d.readOnly) { <pre class="receipt">{{ d.body }}</pre> }
      @else {
        <textarea [ngModel]="d.body" (ngModelChange)="d.body = $event" rows="12" style="width:100%;font-family:monospace" aria-label="JSON body"></textarea>
        @if (dlgError()) { <p-message severity="error">{{ dlgError() }}</p-message> }
        <p><p-button label="Submit" size="large" (onClick)="submit()" /></p>
      }
    }
  </p-dialog>`,
})
export class ResourceList implements OnInit {
  private api = inject(ApiService);
  private auth = inject(AuthService);
  private notify = inject(NotifyService);
  cfg = inject(ActivatedRoute).snapshot.data['cfg'] as ResCfg;

  rows = signal<Row[]>([]); page = signal(0); total = signal(0);
  error = signal(''); dlg = signal<Dlg | null>(null); dlgError = signal('');
  cols = computed(() => columnsOf(this.rows()));
  canWrite = () => this.auth.hasAny(...(this.cfg.write ?? []));
  actions = () => (this.cfg.actions ?? []).filter(a => this.auth.hasAny(...(a.roles ?? this.cfg.write ?? [])));
  rowActions = () => (this.cfg.rowActions ?? []).filter(a => this.auth.hasAny(...(a.roles ?? this.cfg.write ?? [])));
  cell = (r: Row, c: string) => r[c] === null || r[c] === undefined ? '' : String(r[c]);

  ngOnInit() { this.load(0); }

  load(page: number) {
    this.error.set('');
    this.api.get<unknown>(this.cfg.path, this.cfg.paged === false ? {} : { page, size: 50 }).subscribe({
      next: res => { const n = normalize(res); this.rows.set(n.rows); this.page.set(n.page); this.total.set(n.total); },
      error: e => this.error.set(toApiError(e).message),
    });
  }

  openCreate() { this.dlgError.set(''); this.dlg.set({ title: `New: ${this.cfg.title}`, method: 'POST', url: this.cfg.path, body: JSON.stringify(this.cfg.create, null, 2), hint: Object.keys(this.cfg.create ?? {}).length ? undefined : 'No request model in the brief; enter the JSON fields.' }); }
  openEdit(r: Row) { this.dlgError.set(''); this.dlg.set({ title: `Edit #${r['id']}`, method: 'PUT', url: `${this.cfg.path}/${r['id']}`, body: JSON.stringify(r, null, 2) }); }
  openAction(a: Action) { this.dlgError.set(''); this.dlg.set({ title: a.label, method: a.method, url: a.path, body: JSON.stringify(a.template, null, 2), hint: a.hint }); }

  runRow(a: RowAction, r: Row) {
    const url = `${this.cfg.path}/${a.path.replace('{id}', String(r['id']))}`;
    if (a.method === 'GET') { this.api.get<unknown>(url).subscribe({ next: res => this.dlg.set({ title: `${a.label} #${r['id']}`, method: 'GET', url, body: JSON.stringify(res, null, 2), readOnly: true }), error: e => this.error.set(toApiError(e).message) }); return; }
    if (a.template) { this.dlgError.set(''); this.dlg.set({ title: `${a.label} #${r['id']}`, method: a.method, url, body: JSON.stringify(a.template(r), null, 2), hint: a.hint }); return; }
    if (confirm(`${a.label} #${r['id']}?`)) this.send(a.method, url, {}, () => undefined);
  }

  submit() {
    const d = this.dlg(); if (!d) return;
    let body: unknown;
    try { body = JSON.parse(d.body); } catch { this.dlgError.set('Invalid JSON.'); return; }
    this.send(d.method, d.url, body, m => this.dlgError.set(m));
  }

  private send(method: string, url: string, body: unknown, onErr: (m: string) => void) {
    const req = method === 'PUT' ? this.api.put(url, body) : method === 'PATCH' ? this.api.patch(url, body) : this.api.post(url, body);
    req.subscribe({
      next: () => { this.notify.ok('Saved'); this.dlg.set(null); this.load(this.page()); },
      error: e => { const a = toApiError(e); const m = [a.message, ...(a.details ?? [])].join(' | '); onErr(m); this.error.set(m); },
    });
  }

  csv() {
    this.api.getBlob(this.cfg.csvPath!).subscribe({
      next: res => {
        const m = /filename="?([^";]+)"?/.exec(res.headers.get('Content-Disposition') ?? '');
        const a = document.createElement('a');
        a.href = URL.createObjectURL(res.body!); a.download = m?.[1] ?? 'report.csv'; a.click(); URL.revokeObjectURL(a.href);
      },
      error: e => this.error.set(toApiError(e).message),
    });
  }
}
