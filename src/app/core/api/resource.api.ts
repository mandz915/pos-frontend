import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { catchError, of, throwError } from 'rxjs';
import { ApiFailure } from '../api-failure';
import { SILENT } from '../interceptors';
import { PageResult, Product } from '../models';
import { api } from '../util';

const toParams = (extra: Record<string, string>, base = new HttpParams()) =>
  Object.entries(extra).reduce((p, [k, v]) => (v ? p.set(k, v) : p), base);

/** Untyped reads for screens whose models are not typed yet. */
@Injectable({ providedIn: 'root' })
export class ResourceApi {
  private readonly http = inject(HttpClient);

  /** Paged lists take page/size; plain-array lists and reports must not be sent them. Reports need from and to. */
  get(path: string, paged: boolean, page: number, size: number, extra: Record<string, string> = {}) {
    const base = paged ? new HttpParams().set('page', page).set('size', size) : new HttpParams();
    return this.http.get<unknown>(api(path), { params: toParams(extra, base) });
  }
  blob(path: string, extra: Record<string, string> = {}) {
    return this.http.get(api(path), { params: toParams(extra), responseType: 'blob', observe: 'response' });
  }
}

@Injectable({ providedIn: 'root' })
export class CatalogApi {
  private readonly http = inject(HttpClient);
  private readonly quiet = () => ({ context: new HttpContext().set(SILENT, true) });

  /** q matches name, SKU or barcode anywhere in the text. */
  products(page = 0, size = 24, q?: string) {
    let params = new HttpParams().set('page', page).set('size', size);
    if (q) params = params.set('q', q);
    return this.http.get<PageResult<Product>>(api('/api/catalog/products'), { params });
  }
  byBarcode(code: string) {
    return this.http
      .get<Product>(api(`/api/catalog/products/barcode/${encodeURIComponent(code)}`), this.quiet())
      .pipe(catchError((e: unknown) => this.notFoundToNull(e)));
  }
  bySku(sku: string) {
    return this.http
      .get<Product>(api(`/api/catalog/products/sku/${encodeURIComponent(sku)}`), this.quiet())
      .pipe(catchError((e: unknown) => this.notFoundToNull(e)));
  }
  private notFoundToNull(e: unknown) {
    return e instanceof ApiFailure && e.status === 404 ? of(null) : throwError(() => e);
  }
}

@Injectable({ providedIn: 'root' })
export class InventoryApi {
  private readonly http = inject(HttpClient);

  /** ADMIN or MANAGER only; reorderLevel is a number of 0 or more. Returns the stock level. */
  setReorderLevel(body: { storeId: number; productId: number; reorderLevel: number }) {
    return this.http.put<unknown>(api('/api/inventory/stock/reorder-level'), body);
  }
}
