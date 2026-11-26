import { HttpClient, HttpParams, HttpResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../../environments/environment';

/** Thin wrapper: every call goes to the gateway under environment.apiBase (/api). */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);
  private url = (p: string) => `${environment.apiBase}/${p.replace(/^\//, '')}`;
  private params(q?: Record<string, string | number | boolean | undefined | null>) {
    let hp = new HttpParams();
    for (const [k, v] of Object.entries(q ?? {})) if (v !== undefined && v !== null && v !== '') hp = hp.set(k, String(v));
    return hp;
  }
  get<T>(p: string, q?: Record<string, string | number | boolean | undefined | null>) { return this.http.get<T>(this.url(p), { params: this.params(q) }); }
  getText(p: string) { return this.http.get(this.url(p), { responseType: 'text' }); }
  getBlob(p: string) { return this.http.get(this.url(p), { responseType: 'blob', observe: 'response' }) as import('rxjs').Observable<HttpResponse<Blob>>; }
  post<T>(p: string, body: unknown = {}) { return this.http.post<T>(this.url(p), body); }
  put<T>(p: string, body: unknown = {}) { return this.http.put<T>(this.url(p), body); }
  patch<T>(p: string, body: unknown = {}) { return this.http.patch<T>(this.url(p), body); }
}
