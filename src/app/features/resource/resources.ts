/**
 * Config for every back-office area. Only endpoints from the brief are used.
 * Where the brief gives no request model, the action opens a JSON editor
 * (template is a minimal starting point, `hint` says what is missing).
 */
type Row = Record<string, unknown>;
export interface Action { label: string; method: 'POST' | 'PUT'; path: string; template: object; hint?: string; roles?: string[]; }
export interface RowAction { label: string; method: 'GET' | 'POST' | 'PUT' | 'PATCH'; path: string; template?: (r: Row) => object; hint?: string; roles?: string[]; }
export interface ResCfg {
  title: string; path: string; roles: string[]; write?: string[]; nav: string;
  paged?: boolean; create?: object; edit?: boolean; csvPath?: string;
  actions?: Action[]; rowActions?: RowAction[];
}
const AMS = ['ADMIN', 'MANAGER', 'SUPERVISOR'], AM = ['ADMIN', 'MANAGER'], A = ['ADMIN'];
const NO_SHAPE = 'Body shape not given in the brief; see http/pos.http.';
const toggle = (): RowAction => ({ label: 'Active on/off', method: 'PATCH', path: '{id}/active', template: r => ({ active: !r['active'] }), hint: 'Assumed body { "active": boolean }; verify.' });

export const RESOURCES: Record<string, ResCfg> = {
  products: { title: 'Products', nav: 'Catalog', path: 'catalog/products', roles: AMS, write: AM, create: {}, edit: true, rowActions: [toggle()] },
  categories: { title: 'Categories', nav: 'Categories', path: 'catalog/categories', roles: AMS, write: AM, create: {}, edit: true, rowActions: [toggle()] },
  'tax-rates': { title: 'Tax rates', nav: 'Tax', path: 'catalog/tax-rates', roles: AMS, write: A, create: {}, edit: true },
  promotions: { title: 'Promotions', nav: 'Promotions', path: 'catalog/promotions', roles: AMS, write: AM, edit: true,
    create: { code: '', name: '', type: 'PERCENT', value: 0, buyQty: null, getQty: null, minQty: null, productId: null, categoryId: null, storeId: null, couponCode: null, startsAt: null, endsAt: null, active: true } },
  stock: { title: 'Stock', nav: 'Stock', path: 'inventory/stock', roles: AMS, write: AMS, actions: [
    { label: 'Receive', method: 'POST', path: 'inventory/receive', template: { storeId: 1, productId: 1, quantity: 1, note: '' }, roles: AM },
    { label: 'Adjust', method: 'POST', path: 'inventory/adjust', template: { storeId: 1, productId: 1, quantity: 0, note: '' }, hint: 'Adjust/transfer shapes assumed similar to receive.' },
    { label: 'Transfer', method: 'POST', path: 'inventory/transfer', template: {}, hint: NO_SHAPE, roles: AM },
    { label: 'Reorder level', method: 'PUT', path: 'inventory/stock/reorder-level', template: {}, hint: NO_SHAPE, roles: AMS } ] },
  movements: { title: 'Stock movements', nav: 'Movements', path: 'inventory/movements', roles: AMS },
  counts: { title: 'Stock counts', nav: 'Counts', path: 'inventory/counts', roles: AMS, write: AMS, create: {}, rowActions: [
    { label: 'Edit lines', method: 'PUT', path: '{id}/lines', template: () => ({}), hint: NO_SHAPE },
    { label: 'Post', method: 'POST', path: '{id}/post' } ] },
  suppliers: { title: 'Suppliers', nav: 'Suppliers', path: 'purchasing/suppliers', roles: AMS, write: AM, create: {}, edit: true, rowActions: [toggle()] },
  orders: { title: 'Purchase orders', nav: 'Orders', path: 'purchasing/orders', roles: AMS, write: AM, create: {}, edit: true, rowActions: [
    { label: 'Place', method: 'POST', path: '{id}/place' }, { label: 'Cancel', method: 'POST', path: '{id}/cancel' },
    { label: 'Receive', method: 'POST', path: '{id}/receive', template: () => ({}), hint: NO_SHAPE } ] },
  customers: { title: 'Customers', nav: 'Customers', path: 'customers', roles: AMS, write: AM, create: {}, edit: true,
    rowActions: [ { label: 'Loyalty', method: 'GET', path: '{id}/loyalty' }, { label: 'Credit', method: 'GET', path: '{id}/credit' }, toggle() ],
    actions: [
      { label: 'Redeem points', method: 'POST', path: 'customers/loyalty/redeem', template: {}, hint: NO_SHAPE, roles: AMS },
      { label: 'Adjust points', method: 'POST', path: 'customers/loyalty/adjust', template: {}, hint: NO_SHAPE, roles: AMS },
      { label: 'Charge credit', method: 'POST', path: 'customers/credit/charge', template: {}, hint: NO_SHAPE, roles: AMS },
      { label: 'Credit payment', method: 'POST', path: 'customers/credit/payment', template: {}, hint: NO_SHAPE, roles: AMS } ] },
  payments: { title: 'Payments', nav: 'Payments', path: 'payments', roles: AMS },
  reconciliation: { title: 'Payment reconciliation', nav: 'Reconciliation', path: 'payments/reconciliation', roles: AMS, paged: false },
  summary: { title: 'Sales summary', nav: 'Reports', path: 'reports/sales/summary', roles: AMS, paged: false },
  daily: { title: 'Daily sales', nav: 'Daily', path: 'reports/sales/daily', roles: AMS, paged: false, csvPath: 'reports/sales/daily.csv' },
  'top-products': { title: 'Top products', nav: 'Top products', path: 'reports/sales/top-products', roles: AMS, paged: false },
  'by-cashier': { title: 'Sales by cashier', nav: 'By cashier', path: 'reports/sales/by-cashier', roles: AMS, paged: false },
  stores: { title: 'Stores', nav: 'Stores', path: 'admin/stores', roles: AMS, write: A, create: {}, edit: true, rowActions: [toggle()] },
  terminals: { title: 'Terminals', nav: 'Terminals', path: 'admin/terminals', roles: AMS, write: A, create: {}, edit: true, rowActions: [toggle()] },
  settings: { title: 'Settings', nav: 'Settings', path: 'admin/settings', roles: AMS, write: AM, paged: false, actions: [
    { label: 'Update settings', method: 'PUT', path: 'admin/settings', template: {}, hint: NO_SHAPE, roles: AM } ] },
  users: { title: 'Users', nav: 'Users', path: 'users', roles: AM, write: AM, edit: true,
    create: { username: '', password: '', fullName: '', email: '', storeId: null, roles: ['CASHIER'], pin: '' },
    rowActions: [ toggle(),
      { label: 'Reset password', method: 'PUT', path: '{id}/password', template: () => ({ password: '' }), hint: 'Assumed body { "password" }; verify.' },
      { label: 'Reset PIN', method: 'PUT', path: '{id}/pin', template: () => ({ pin: '' }), hint: 'Assumed body { "pin" }; verify.' },
      { label: 'Force sign-out', method: 'POST', path: '{id}/sign-out' } ] },
  roles: { title: 'Roles', nav: 'Roles', path: 'roles', roles: AM, paged: false },
  audit: { title: 'Audit log', nav: 'Audit', path: 'audit', roles: AM },
  notifications: { title: 'Notifications', nav: 'Notifications', path: 'notifications', roles: AMS, write: AM, rowActions: [{ label: 'Retry', method: 'POST', path: '{id}/retry' }] },
  tenants: { title: 'Client companies', nav: 'Companies', path: 'platform/tenants', roles: ['PLATFORM_ADMIN'], write: ['PLATFORM_ADMIN'], create: {}, edit: true, rowActions: [
    { label: 'Suspend', method: 'POST', path: '{id}/suspend' }, { label: 'Activate', method: 'POST', path: '{id}/activate' } ] },
};
