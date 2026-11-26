export interface ApiError { timestamp?: string; status: number; error?: string; message: string; path?: string; details?: string[]; }
export interface PageResult<T> { items: T[]; page: number; size: number; total: number; }
export interface User { id: number; username: string; fullName: string; email: string; storeId: number | null; active: boolean; roles: string[]; createdAt: string; }
export interface LoginResponse { accessToken: string; tokenType: string; expiresInSeconds: number; user: User; }
export type Role = 'PLATFORM_ADMIN' | 'ADMIN' | 'MANAGER' | 'SUPERVISOR' | 'CASHIER';
export type PaymentMethod = 'CASH' | 'CARD' | 'EWALLET';

export interface Product { id: number; sku?: string; barcode?: string; name: string; price?: number; [k: string]: unknown; }
export interface SaleHeader { id: number; clientRef: string; receiptNo?: string; storeId: number; terminalId: number; shiftId?: number; cashierId?: number; customerId?: number | null; status: 'OPEN' | 'HELD' | 'COMPLETED' | 'VOIDED' | 'REFUNDED'; subtotal: number; discountTotal: number; taxTotal: number; total: number; paidTotal: number; changeDue: number; voidReason?: string; createdAt: string; completedAt?: string; }
export interface SaleLine { id: number; lineNo: number; productId: number; sku: string; name: string; quantity: number; unitPrice: number; discountTotal: number; taxAmount: number; lineTotal: number; returnedQty: number; [k: string]: unknown; }
export interface SaleView { sale: SaleHeader; lines: SaleLine[]; payments: { method: PaymentMethod; amount: number; reference?: string | null }[]; returns: unknown[]; }
export interface Shift { id: number; status: 'OPEN' | 'CLOSED'; [k: string]: unknown; }
export interface XRead { shiftId: number; status: string; openedAt: string; closedAt?: string; openingCash: number; salesCount: number; grossSales: number; discountTotal: number; taxTotal: number; refundTotal: number; netSales: number; paymentsByMethod: Record<string, number>; cashIn: number; cashOut: number; expectedCash: number; countedCash?: number; variance?: number; }
