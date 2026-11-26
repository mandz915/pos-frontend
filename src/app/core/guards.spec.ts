import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter, Router, UrlTree } from '@angular/router';
import { AuthService } from './auth.service';
import { describe, it, expect, beforeEach } from 'vitest';
import { roleGuard } from './guards';

describe('roleGuard', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient()] }));
  const run = (...r: string[]) => TestBed.runInInjectionContext(() => roleGuard(...r)({} as never, {} as never));

  it('redirects anonymous users to login', () => {
    const res = run('ADMIN') as UrlTree;
    expect(TestBed.inject(Router).serializeUrl(res)).toBe('/login');
  });

  it('blocks a user without the role', () => {
    const a = TestBed.inject(AuthService);
    a.token.set('h.' + btoa(JSON.stringify({ roles: ['CASHIER'] })) + '.s');
    expect(run('ADMIN') instanceof UrlTree).toBe(true);
    expect(run('CASHIER')).toBe(true);
  });
});
