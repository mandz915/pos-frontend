import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { ToastModule } from 'primeng/toast';
import { AuthService } from '../core/auth.service';
import { RESOURCES } from '../features/resource/resources';

interface NavItem { label: string; path: string; icon: string; roles: string[]; }

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, ButtonModule, ToastModule],
  styles: [`
    header { background:#1c2230; color:#fff; display:flex; gap:12px; align-items:center; padding:8px 16px; flex-wrap:wrap; }
    nav { display:flex; gap:4px; flex:1; flex-wrap:wrap; }
    nav a { color:#cfd6e4; text-decoration:none; padding:10px 12px; border-radius:8px; display:flex; gap:8px; align-items:center; }
    nav a.active { background:var(--p-primary-color); color:#fff; }
    main { padding:16px; max-width:1300px; margin:auto; }
  `],
  template: `
    <header>
      <strong>POS</strong>
      <nav>
        @for (n of items(); track n.path) {
          <a [routerLink]="n.path" routerLinkActive="active"><i [class]="n.icon"></i>{{ n.label }}</a>
        }
      </nav>
      <span>{{ auth.user()?.fullName }} ({{ auth.roles().join(', ') }})</span>
      <p-button label="Sign out" icon="pi pi-sign-out" severity="secondary" (onClick)="auth.logout()" />
    </header>
    <main><router-outlet /></main>
    <p-toast position="bottom-center" />
  `,
})
export class Shell {
  auth = inject(AuthService);
  private all: NavItem[] = [
    { label: 'Till', path: '/till', icon: 'pi pi-shopping-cart', roles: ['CASHIER', 'ADMIN', 'MANAGER', 'SUPERVISOR'] },
    { label: 'Shift', path: '/shifts', icon: 'pi pi-clock', roles: ['CASHIER', 'ADMIN', 'MANAGER', 'SUPERVISOR'] },
    { label: 'Sales', path: '/sales', icon: 'pi pi-receipt', roles: ['CASHIER', 'ADMIN', 'MANAGER', 'SUPERVISOR'] },
  ];
  private res: NavItem[] = Object.entries(RESOURCES).map(([p, c]) => ({ label: c.nav, path: '/' + p, icon: 'pi pi-table', roles: c.roles }));
  items = computed(() => [...this.all, ...this.res].filter(i => this.auth.hasAny(...i.roles)));
}
