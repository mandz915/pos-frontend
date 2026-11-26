import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { tap } from 'rxjs';
import { ApiService } from './api.service';
import { LoginResponse, User } from './models';

const KEY = 'pos.session';
export interface Claims { roles?: string[]; store?: number | null; tenant?: number; exp?: number; }

export function decodeClaims(token: string): Claims {
  try {
    const p = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(p));
  } catch { return {}; }
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private api = inject(ApiService);
  private router = inject(Router);

  readonly token = signal<string | null>(null);
  readonly user = signal<User | null>(null);
  readonly claims = computed(() => (this.token() ? decodeClaims(this.token()!) : {}));
  /** Roles from the token drive the UI only; the server is the authority. */
  readonly roles = computed(() => this.claims().roles ?? this.user()?.roles ?? []);
  readonly loggedIn = computed(() => !!this.token());

  constructor() {
    const raw = sessionStorage.getItem(KEY);
    if (raw) { try { const s = JSON.parse(raw); this.token.set(s.token); this.user.set(s.user); } catch { /* ignore */ } }
  }

  login(tenant: string, username: string, password: string) {
    const body: Record<string, string> = { username, password };
    if (tenant) body['tenant'] = tenant;
    return this.api.post<LoginResponse>('auth/login', body).pipe(tap(r => this.store(r)));
  }
  pinLogin(tenant: string, username: string, pin: string) {
    return this.api.post<LoginResponse>('auth/pin-login', { tenant, username, pin }).pipe(tap(r => this.store(r)));
  }
  /** Always revokes the token server-side, then clears local state. */
  logout() {
    const done = () => { this.clear(); this.router.navigate(['/login']); };
    this.api.post('auth/logout').subscribe({ next: done, error: done });
  }
  clear() { this.token.set(null); this.user.set(null); sessionStorage.removeItem(KEY); }
  hasAny(...r: string[]) { return r.length === 0 || r.some(x => this.roles().includes(x)); }

  private store(r: LoginResponse) {
    this.token.set(r.accessToken); this.user.set(r.user);
    sessionStorage.setItem(KEY, JSON.stringify({ token: r.accessToken, user: r.user }));
  }
}
