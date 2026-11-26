import { Component, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { InputTextModule } from 'primeng/inputtext';
import { SelectButtonModule } from 'primeng/selectbutton';
import { MessageModule } from 'primeng/message';
import { AuthService } from '../../core/auth.service';
import { toApiError } from '../../core/notify.service';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, FormsModule, ButtonModule, CardModule, InputTextModule, SelectButtonModule, MessageModule],
  styles: [`.box { max-width:400px; margin:8vh auto; } .f { display:flex; flex-direction:column; gap:6px; margin-top:12px; }`],
  template: `
    <p-card header="Sign in" class="box" styleClass="box">
      <p-selectbutton [options]="modes" [ngModel]="mode()" (ngModelChange)="mode.set($event)" [ngModelOptions]="{standalone:true}" />
      <form [formGroup]="form" (ngSubmit)="submit()">
        <div class="f"><label for="tenant">Company code (blank for platform operator)</label>
          <input pInputText id="tenant" formControlName="tenant" placeholder="DEFAULT"></div>
        <div class="f"><label for="username">Username</label>
          <input pInputText id="username" formControlName="username" autocomplete="username"></div>
        @if (mode() === 'pin') {
          <div class="f"><label for="pin">PIN (4-8 digits)</label>
            <input pInputText id="pin" formControlName="pin" type="password" inputmode="numeric"></div>
        } @else {
          <div class="f"><label for="password">Password</label>
            <input pInputText id="password" formControlName="password" type="password" autocomplete="current-password"></div>
        }
        @if (error()) { <p-message severity="error" [text]="error()" /> }
        @for (d of details(); track d) { <p-message severity="warn" [text]="d" /> }
        <p-button type="submit" label="Sign in" icon="pi pi-sign-in" size="large" styleClass="w-full" [loading]="busy()" />
      </form>
    </p-card>`,
})
export class Login {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);
  modes = [{ label: 'Password', value: 'password' }, { label: 'PIN (till)', value: 'pin' }];
  mode = signal<'password' | 'pin'>('password');
  busy = signal(false);
  error = signal('');
  details = signal<string[]>([]);
  form = this.fb.nonNullable.group({ tenant: 'DEFAULT', username: ['', Validators.required], password: '', pin: '' });

  submit() {
    const v = this.form.getRawValue();
    this.busy.set(true); this.error.set(''); this.details.set([]);
    const req = this.mode() === 'pin' ? this.auth.pinLogin(v.tenant, v.username, v.pin) : this.auth.login(v.tenant, v.username, v.password);
    req.subscribe({
      next: () => this.router.navigate([this.auth.hasAny('PLATFORM_ADMIN') ? '/tenants' : '/till']),
      error: e => {
        const a = toApiError(e);
        this.error.set(a.status === 429 ? 'Too many login attempts. Wait a moment.' : a.message);
        this.details.set(a.details ?? []);
        this.busy.set(false);
      },
    });
  }
}
