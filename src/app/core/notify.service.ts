import { Injectable, signal } from '@angular/core';

export type ToastKind = 'info' | 'success' | 'error';
export interface Toast {
  id: number;
  kind: ToastKind;
  message: string;
}

@Injectable({ providedIn: 'root' })
export class NotifyService {
  private nextId = 1;
  readonly toasts = signal<Toast[]>([]);

  push(message: string, kind: ToastKind = 'info', ms = 6000): void {
    const id = this.nextId++;
    this.toasts.update((t) => [...t, { id, kind, message }]);
    setTimeout(() => this.dismiss(id), ms);
  }
  error(message: string): void {
    this.push(message, 'error');
  }
  success(message: string): void {
    this.push(message, 'success', 3500);
  }
  dismiss(id: number): void {
    this.toasts.update((t) => t.filter((x) => x.id !== id));
  }
}
