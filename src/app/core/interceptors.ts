import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './auth.service';
import { NotifyService } from './notify.service';

const PUBLIC = ['/auth/login', '/auth/pin-login'];

/** Adds the Bearer token; 401 -> login; 429 -> shows Retry-After. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService), router = inject(Router), notify = inject(NotifyService);
  const token = auth.token();
  const isPublic = PUBLIC.some(p => req.url.endsWith(p));
  const r = token && !isPublic ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
  return next(r).pipe(catchError((e: HttpErrorResponse) => {
    if (e.status === 401 && token && !isPublic) { auth.clear(); router.navigate(['/login']); notify.error('Session expired. Please sign in again.'); }
    if (e.status === 429) notify.error(`Too many requests. Retry in ${e.headers.get('Retry-After') ?? 'a few'} seconds.`);
    return throwError(() => e);
  }));
};

/** Surfaces common failures; 400 is left to forms (details -> fields). */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const notify = inject(NotifyService);
  return next(req).pipe(catchError((e: HttpErrorResponse) => {
    const msg = (e.error as { message?: string } | null)?.message;
    if (e.status === 403) notify.error(msg || 'You do not have permission for that.');
    else if (e.status === 409) notify.error(msg || 'Conflict: the data changed. Reload and retry.');
    else if (e.status === 502 || e.status === 503) notify.error('A service is unavailable. Please retry.');
    else if (e.status === 0) notify.error('Cannot reach the server.');
    return throwError(() => e);
  }));
};
