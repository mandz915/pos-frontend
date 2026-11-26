import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { MessageService } from 'primeng/api';
import { ApiError } from './models';

export function toApiError(e: unknown): ApiError {
  if (e instanceof HttpErrorResponse) {
    const b = e.error as Partial<ApiError> | null;
    return { status: e.status, message: b?.message || e.statusText || 'Request failed', details: b?.details ?? [], error: b?.error, path: b?.path };
  }
  return { status: 0, message: 'Unexpected error' };
}

/** Same API as before, now rendered through PrimeNG's p-toast. */
@Injectable({ providedIn: 'root' })
export class NotifyService {
  private ms = inject(MessageService);
  error(detail: string) { this.ms.add({ severity: 'error', summary: 'Error', detail, life: 6000 }); }
  ok(detail: string) { this.ms.add({ severity: 'success', summary: 'Done', detail, life: 3000 }); }
}
