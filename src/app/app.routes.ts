import { Routes } from '@angular/router';
import { authGuard, roleGuard } from './core/guards';
import { RESOURCES } from './features/resource/resources';

export const routes: Routes = [
  { path: 'login', loadComponent: () => import('./features/auth/login').then(m => m.Login) },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/shell').then(m => m.Shell),
    children: [
      { path: 'till', loadComponent: () => import('./features/till/till').then(m => m.Till) },
      { path: 'shifts', loadComponent: () => import('./features/shifts/shifts').then(m => m.Shifts) },
      { path: 'sales', canActivate: [roleGuard('ADMIN', 'MANAGER', 'SUPERVISOR', 'CASHIER')],
        loadComponent: () => import('./features/sales/sales').then(m => m.Sales) },
      ...Object.entries(RESOURCES).map(([path, cfg]) => ({
        path, data: { cfg }, canActivate: [roleGuard(...cfg.roles)],
        loadComponent: () => import('./features/resource/resource-list').then(m => m.ResourceList),
      })),
      { path: '', pathMatch: 'full', redirectTo: 'till' },
    ],
  },
  { path: '**', redirectTo: '' },
];
