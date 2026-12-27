import type { Address, Enquiry, EnquiryStatus, Gift, OrderStatus, Quote, ReturnReason, ReturnStatus } from '@eleve/shared';

const ROOT = process.env.NEXT_PUBLIC_API ?? '';
/** False on hosts without the API, such as GitHub Pages. Nothing that needs a server is offered there. */
export const hasApi = ROOT !== '';

export class ApiFailure extends Error {
  code: string; status: number; fields: Record<string, string>; quote?: Quote; sku?: string; available?: number;
  constructor(status: number, e: { code?: string; message?: string; fields?: Record<string, string>; quote?: Quote; sku?: string; available?: number }) {
    super(e.message ?? 'We can’t reach the maison right now. Check your connection and try again.');
    this.status = status; this.code = e.code ?? 'network'; this.fields = e.fields ?? {}; this.quote = e.quote; this.sku = e.sku; this.available = e.available;
  }
}

export async function api<T = { ok: true }>(method: string, path: string, json?: unknown, headers: Record<string, string> = {}, keepalive = false): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${ROOT}${path}`, { method, credentials: 'include', keepalive, headers: { ...(json === undefined ? {} : { 'Content-Type': 'application/json' }), ...headers }, body: json === undefined ? undefined : JSON.stringify(json) });
  } catch { throw new ApiFailure(0, {}); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiFailure(res.status, data.error ?? {});
  return data as T;
}

export interface Me { user: { email: string; name: string; role: 'customer' | 'admin' } | null; unread?: number }
export interface ShopConfig { card: boolean; transfer: boolean; email: boolean }
export interface Live { variants: Record<string, [price: number, stock: number]> }
export interface PricedBag { quote: Quote; short: { sku: string; available: number }[]; promoProblem: string | null }
export interface OrderView {
  id: string; number: string; email: string; status: OrderStatus; payment: 'card' | 'transfer'; paidAt: string | null; refundedAt: string | null;
  subtotal: number; promoDiscount: number; promo: string | null; deliveryPrice: number; vat: number | null; total: number; delivery: string; address: Address; gift: Gift | null; /** Where to send a transfer. Empty once it’s paid. */ bank: string; tracking: string | null; createdAt: string;
  lines: { sku: string; name: string; detail: string; unit: number; qty: number; engraving: string }[]; events: { status: OrderStatus; note: string; at: string }[]; returns: ReturnView[];
}
export interface ReturnView { id: string; number: string; status: ReturnStatus; lines: { sku: string; qty: number }[]; reason: ReturnReason; note: string; reply: string; refund: number; createdAt: string }
export interface SavedAddress { id: string; data: Address }
export interface EnquiryView { id: string; number: string; email: string; status: EnquiryStatus; meetingAt: string | null; createdAt: string; data: Omit<Enquiry, 'email'>; notes: { author: 'client' | 'maison'; status: EnquiryStatus | null; body: string; at: string }[]; files: string[] }
/** Sends one picture as it is. */
export async function sendFile(path: string, file: Blob) {
  let res: Response; try { res = await fetch(`${ROOT}${path}`, { method: 'POST', credentials: 'include', headers: { 'Content-Type': file.type || 'application/octet-stream' }, body: file }); } catch { throw new ApiFailure(0, {}); }
  if (!res.ok) throw new ApiFailure(res.status, (await res.json().catch(() => ({}))).error ?? {});
}
export const fileUrl = (path: string) => `${ROOT}${path}`;
