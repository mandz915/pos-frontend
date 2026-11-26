import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { describe, it, expect, beforeEach } from 'vitest';
import { AuthService, decodeClaims } from './auth.service';

const b64 = (o: object) => btoa(JSON.stringify(o));
const token = `h.${b64({ roles: ['CASHIER'], store: 1, tenant: 2 })}.s`;

describe('AuthService', () => {
  let http: HttpTestingController;
  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
  });

  it('decodes token claims', () => {
    expect(decodeClaims(token).roles).toEqual(['CASHIER']);
  });

  it('login stores token and exposes roles', () => {
    const auth = TestBed.inject(AuthService);
    auth.login('DEFAULT', 'u', 'p').subscribe();
    const req = http.expectOne('/api/auth/login');
    expect(req.request.body).toEqual({ username: 'u', password: 'p', tenant: 'DEFAULT' });
    req.flush({ accessToken: token, tokenType: 'Bearer', expiresInSeconds: 28800, user: { id: 1, username: 'u', roles: ['CASHIER'] } });
    expect(auth.loggedIn()).toBe(true);
    expect(auth.hasAny('CASHIER')).toBe(true);
    expect(auth.hasAny('ADMIN')).toBe(false);
  });
});
