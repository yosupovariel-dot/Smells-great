////////////////////////////////////////////////////////////////////////
// SAY BOUTIQUE — shop Edge Function: orders and card payments through Cardcom, quote requests, business orders.
//
// The browser never decides a price. This function prices the bag again from the catalog (the published
// data/products.json plus the owner's edits saved in the database), saves the order, and opens a Cardcom
// payment page for exactly that amount. When the customer pays, Cardcom calls this function back; the
// payment is then checked with Cardcom itself before the order is marked paid.
//
// Business customers (role 'shop' or 'wholesale') order at their own prices without paying; the owner approves
// in the back office and sends a card link (pay-link) or marks a bank transfer / cash. Quote requests from the
// business pages are saved here for the back office (quote).
//
// Deploy with "Enforce JWT verification" OFF (Cardcom calls it without a Supabase key).
// Secrets (Supabase → Edge Functions → Secrets), never in the website code:
//   CARDCOM_TERMINAL      terminal number (מספר מסוף)
//   CARDCOM_API_NAME      API user name (שם משתמש API) — NOT the password of the Cardcom website
//   SITE_URL              the shop's address, e.g. https://sayboutique.co.il
//   OWNER_SMS             optional — "1": also text the owner for every paid order (by default new orders pop up in the back office only)
//   OWNER_PHONE           optional — the mobile for those texts (default: the shop's phone shown on the website)
//   CARDCOM_DOCUMENT      optional — "1": Cardcom issues the receipt / tax invoice and e-mails it to the customer
//   CARDCOM_MAX_PAYMENTS  optional — the most installments (תשלומים) offered on the payment page, e.g. 3
//   CARDCOM_BASE          optional — only for tests
//   ALLOWED_ORIGINS       optional — comma-separated site addresses allowed to call this function
//
// No imports: the file can be pasted as-is into the Supabase dashboard editor.

const env = (k: string): string => Deno.env.get(k) ?? '';
const fromJson = (k: string): string => {
  try { const o = JSON.parse(env(k)); return String(o.default ?? Object.values(o)[0] ?? ''); } catch { return ''; }
};
const SB_URL = env('SUPABASE_URL').replace(/\/+$/, '');
const SERVICE_KEY = fromJson('SUPABASE_SECRET_KEYS') || env('SUPABASE_SERVICE_ROLE_KEY');
const ANON_KEY = fromJson('SUPABASE_PUBLISHABLE_KEYS') || env('SUPABASE_ANON_KEY');
const CC_BASE = (env('CARDCOM_BASE') || 'https://secure.cardcom.solutions').replace(/\/+$/, '');
const SITE = (env('SITE_URL') || 'https://sayboutique.co.il').replace(/\/+$/, '');
const SHOP_PHONE = '0523233310';   // the phone on the website (js/util.js PHONE)

// The shop's rules — the same numbers as the website (js/util.js, js/db.js).
const FREE_SHIP = 299;        // free delivery from ₪299 (after discounts)
const SHIP_COST = 29;
const FIRST_ORDER = 0.15;     // a club member's first order: 15% off
const POINT_VALUE = 0.1;      // 1 point = ₪0.10; points are used in blocks of 100, up to half the order

// ---------- small helpers ----------
type Json = Record<string, unknown>;
type Size = { label: string; price: number; shop?: number; wholesale?: number; img?: unknown; cimg?: unknown; picks?: unknown; bottle?: unknown };
type Product = { id: string; cat?: string; picks?: unknown; quote?: boolean; active?: boolean; removed?: boolean; stock?: number; was?: number; rev?: number; name?: { he?: string; en?: string }; sizes: Size[];
  min?: number; carton?: number; deal?: string };
type Line = { pid: string; name: { he: string; en: string }; size: string; opt: string; qty: number; price: number; free?: boolean };
class Fail extends Error { extra: Json; constructor(code: string, extra: Json = {}) { super(code); this.extra = extra; } }
const fail = (code: string, extra: Json = {}): never => { throw new Fail(code, extra); };

const keyHeaders = (key: string): Record<string, string> =>
  key.startsWith('eyJ') ? { apikey: key, Authorization: `Bearer ${key}` } : { apikey: key };
export const normPhone = (s: unknown): string => {
  let d = String(s ?? '').replace(/\D/g, '');
  if (d.startsWith('972')) d = '0' + d.slice(3);
  if (/^5\d{8}$/.test(d)) d = '0' + d;
  return d;
};
const isPhone = (p: string) => /^0\d{8,9}$/.test(p);
const isMobile = (p: string) => /^05\d{8}$/.test(p);
const isEmail = (s: string) => /^[^\s@<>]{1,64}@[^\s@<>]{1,255}\.[a-z]{2,}$/i.test(s) && s.length <= 120;
const clean = (s: unknown, n = 120) => String(s ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, n);
const money = (n: number) => Math.round(n * 100) / 100;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const b64url = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const safeEq = (a: string, b: string) => { if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; };
const claims = (jwt: string): Json => {
  try { return JSON.parse(atob(jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))); } catch { return {}; }
};

// ---------- Supabase calls (service key: this function only) ----------
async function rest<T = unknown>(path: string, init: RequestInit = {}): Promise<T> {
  const r = await fetch(`${SB_URL}/rest/v1/${path}`, {
    ...init, headers: { ...keyHeaders(SERVICE_KEY), 'Content-Type': 'application/json', ...((init.headers as Record<string, string> | undefined) ?? {}) },
  });
  if (!r.ok) throw new Error(`rest ${path.split('?')[0]}: ${r.status} ${await r.text()}`);
  const t = await r.text();
  return (t ? JSON.parse(t) : null) as T;
}
const rpc = <T>(fn: string, args: Json) => rest<T>(`rpc/${fn}`, { method: 'POST', body: JSON.stringify(args) });

// The signed-in customer, read with their own session: the database returns the row only after the SMS step
// (same rule as everywhere else). No session, or an expired one, buys as a guest.
type Member = { id: string; role: string; points: number; first_order_used: boolean; blocked: boolean; name?: string; phone?: string; email?: string; biz?: string; vat_id?: string };
async function memberOf(token: string): Promise<Member | null> {
  const sub = String(claims(token).sub ?? '');
  if (!token || !UUID.test(sub)) return null;
  const r = await fetch(`${SB_URL}/rest/v1/profiles?id=eq.${sub}&select=id,role,points,first_order_used,blocked,name,phone,email,biz,vat_id`, {
    headers: { apikey: ANON_KEY, Authorization: `Bearer ${token}` },
  });
  if (!r.ok) return null;
  const p = ((await r.json()) as Member[])[0];
  return p && !p.blocked ? p : null;
}

// ---------- Catalog ----------
let fileCache: { at: number; list: Product[] } | null = null;
async function catalogFile(): Promise<Product[]> {
  if (fileCache && Date.now() - fileCache.at < 5 * 60_000) return fileCache.list;
  const r = await fetch(`${SITE}/data/products.json`, { headers: { 'Cache-Control': 'no-cache' }, signal: AbortSignal.timeout(10000) });
  if (!r.ok) throw new Error(`catalog file: ${r.status}`);
  const list = (await r.json()) as Product[];
  if (!Array.isArray(list) || !list.length) throw new Error('catalog file: empty');
  fileCache = { at: Date.now(), list };
  return list;
}
// The same rule as the website (mergeProduct in js/db.js): the owner's saved copy wins; a newer catalog revision
// ("rev") in the file replaces it, keeping the owner's stock and visibility. Category comes from the file.
export function mergeProduct(f: Product | undefined, d: Product | undefined): Product | undefined {
  if (!d) return f;
  if (!f) return d;
  if ((f.rev || 0) > (d.rev || 0)) return { ...f, stock: d.stock ?? f.stock, active: d.active ?? f.active, removed: d.removed };
  return { ...d, cat: f.cat };
}
async function catalog(ids: string[]): Promise<Map<string, Product>> {
  const list = ids.map((i) => `"${i}"`).join(',');
  const [file, rows] = await Promise.all([
    catalogFile(),
    rest<{ data: Product }[]>(`catalog?select=data&id=in.(${encodeURIComponent(list)})`),
  ]);
  const byFile = new Map(file.map((p) => [p.id, p]));
  const byRow = new Map(rows.map((r) => [r.data.id, r.data]));
  const out = new Map<string, Product>();
  for (const id of ids) { const p = mergeProduct(byFile.get(id), byRow.get(id)); if (p) out.set(id, p); }
  return out;
}

// ---------- Pricing (mirrors js/db.js: wsOnly, clubPrice, sizePrice, cartTotals) ----------
const wsOnly = (p: Product, s: Size) => p.cat === 'oils' && !p.picks && /^5\s*ליטר/.test(s.label || '');
const clubPrice = (p: Product, s: Size) => (s.label === p.sizes[0]?.label && s.price > 0 && Number(p.was) > s.price ? s.price : 0);
export function priceBag(cart: unknown, cat: Map<string, Product>, who: Member | null, usePoints: boolean) {
  if (!Array.isArray(cart) || !cart.length || cart.length > 60) fail('cart');
  const member = !!who && !['shop', 'wholesale'].includes(who.role);   // club prices, points and the first-order gift are for private customers
  if (!member) who = null;
  const lines: Line[] = [];
  for (const raw of cart as Json[]) {
    const pid = clean(raw?.pid, 80), size = clean(raw?.size, 80), opt = clean(raw?.opt, 300), qty = Number(raw?.qty);
    if (!Number.isInteger(qty) || qty < 1 || qty > 99) fail('cart');
    const p = cat.get(pid); const s = p?.sizes?.find((x) => x.label === size);
    if (!p || !s || p.removed || p.active === false || p.quote || p.stock === 0 || !(Number(s.price) > 0) || wsOnly(p, s)) fail('unavailable', { pid, size });
    const price = clubPrice(p!, s!) && !member ? Number(p!.was) : Number(s!.price);
    const he = clean(p!.name?.he || pid, 120);
    lines.push({ pid, name: { he, en: clean(p!.name?.en || he, 120) }, size, opt, qty, price: money(price) });
  }
  const subtotal = money(lines.reduce((a, l) => a + l.price * l.qty, 0));
  const discount = who && !who.first_order_used ? Math.round(subtotal * FIRST_ORDER) : 0;
  const avail = who ? Math.max(0, Math.floor(who.points || 0)) : 0;
  const maxRedeem = Math.floor(((subtotal - discount) * 0.5) / (POINT_VALUE * 100)) * 100;
  const pointsUsed = usePoints ? Math.max(0, Math.min(Math.floor(avail / 100) * 100, maxRedeem)) : 0;
  const pointsOff = Math.round(pointsUsed * POINT_VALUE);
  const net = money(subtotal - discount - pointsOff);
  const shipping = net >= FREE_SHIP ? 0 : SHIP_COST;
  return { lines, subtotal, discount, pointsUsed, pointsOff, shipping, total: money(net + shipping) };
}

// ---------- Cardcom ----------
async function cardcom(path: string, body: Json): Promise<Json> {
  const r = await fetch(CC_BASE + path, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ TerminalNumber: Number(env('CARDCOM_TERMINAL')), ApiName: env('CARDCOM_API_NAME'), ...body }),
    signal: AbortSignal.timeout(20000),
  });
  const j = (await r.json().catch(() => null)) as Json | null;
  if (!r.ok || !j) throw new Error(`cardcom ${path}: HTTP ${r.status}`);
  return j;
}

// Ask Cardcom how a payment page ended, and record it. Safe to repeat (webhook retries, the thank-you page asking too).
async function settle(lp: string): Promise<'paid' | 'failed' | 'pending'> {
  const r = await cardcom('/api/v11/LowProfile/GetLpResult', { LowProfileId: lp });
  const order = String(r.ReturnValue ?? '');
  if (!UUID.test(order)) return 'pending';
  const tx = (r.TranzactionInfo ?? {}) as Json;
  const txId = r.TranzactionId ?? tx.TranzactionId;
  const terminal = Number(r.TerminalNumber ?? tx.TerminalNumber ?? 0);
  const txCode = tx.ResponseCode === undefined ? 0 : Number(tx.ResponseCode);
  const coinOk = tx.CoinId === undefined || Number(tx.CoinId) === 1;
  if (Number(r.ResponseCode) === 0 && txCode === 0 && txId && Number(txId) > 0 && coinOk && (!terminal || terminal === Number(env('CARDCOM_TERMINAL')))) {
    const res = await rpc<{ already: boolean; num: number; total: number; customer: Json } | null>('shop_order_paid',
      { p_order: order, p_lp: lp, p_ref: String(txId), p_amount: Number(tx.Amount ?? r.Amount ?? -1) });
    if (!res) { console.error('[shop] PAYMENT DOES NOT MATCH THE ORDER — check by hand', order, tx.Amount); return 'pending'; }
    if (!res.already) await notifyOwner(res);
    return 'paid';
  }
  if (Number(r.ResponseCode) === 0 && txCode !== 0) { await rpc('shop_order_failed', { p_order: order, p_lp: lp }); return 'failed'; }
  return 'pending';
}

// ---------- SMS to the owner (same providers and secrets as sms-auth) ----------
// Micropay (micropay.co.il): one GET to extApi/scheduleSms.php with the account token. The token is made in
// Micropay → ניהול חשבון → טוקנים לממשקים with only "שירותי סמס" allowed; its fixed sender is used unless
// MICROPAY_FROM is set. The answer is plain text; an error answer names the problem.
async function micropaySend(phone: string, text: string): Promise<{ ok: boolean; info: string }> {
  const q = new URLSearchParams({ get: '1', token: env('MICROPAY_TOKEN'), msg: text, list: phone });
  if (env('MICROPAY_FROM')) q.set('from', env('MICROPAY_FROM'));
  const r = await fetch(`${(env('MICROPAY_BASE') || 'https://www.micropay.co.il').replace(/\/+$/, '')}/extApi/scheduleSms.php?${q}`, { signal: AbortSignal.timeout(10000) });
  const info = (await r.text().catch(() => '')).trim().slice(0, 200);
  const ok = r.ok && info !== '' && !/(error|fail|invalid|denied|שגיא|נכשל|חסר|אין הרשאה|לא תקין|אין מספיק|יתרה)/i.test(info);
  return { ok, info };
}
async function sendSms(phone: string, text: string): Promise<void> {
  const provider = env('SMS_PROVIDER') || '019';
  try {
    if (provider === 'log') { console.log(`[shop] TEST MODE — SMS: ${text}`); return; }
    if (provider === 'micropay') {
      const m = await micropaySend(phone, text);
      if (m.ok) console.log('[shop] owner SMS sent —', m.info); else console.error('[shop] Micropay refused —', m.info);
      return;
    }
    if (provider === '019') {
      const r = await fetch('https://019sms.co.il/api', {
        method: 'POST', headers: { Authorization: `Bearer ${env('SMS_019_TOKEN')}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ sms: { user: { username: env('SMS_019_USERNAME') }, source: env('SMS_SENDER'), destinations: { phone: [{ _: phone }] }, message: text } }),
        signal: AbortSignal.timeout(10000),
      });
      if (!r.ok) console.error('[shop] 019 refused', r.status);
      return;
    }
    if (provider === 'twilio') {
      const sid = env('TWILIO_ACCOUNT_SID');
      const form = new URLSearchParams({ To: '+972' + phone.slice(1), Body: text });
      if (env('TWILIO_MESSAGING_SID')) form.set('MessagingServiceSid', env('TWILIO_MESSAGING_SID')); else form.set('From', env('SMS_SENDER'));
      await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
        method: 'POST', headers: { Authorization: 'Basic ' + btoa(`${sid}:${env('TWILIO_AUTH_TOKEN')}`) }, body: form, signal: AbortSignal.timeout(10000),
      });
    }
  } catch (e) { console.error('[shop] SMS error', e); }
}
// Every line starts with an invisible right-to-left mark, so phones lay the SMS out right-to-left
// (otherwise a line that starts with "SAY BOUTIQUE" is shown left-to-right and the Hebrew gets scrambled).
const rtl = (s: string) => s.split('\n').map((l) => (l ? '\u200F' + l : l)).join('\n');
async function notifyOwner(o: { num: number; total: number; customer: Json }) {
  if (env('OWNER_SMS') !== '1') return;   // new orders pop up in the back office; texting the owner is optional
  const phone = normPhone(env('OWNER_PHONE') || SHOP_PHONE);
  if (!isMobile(phone)) return;
  await sendSms(phone, rtl(`SAY BOUTIQUE\nהזמנה חדשה שולמה\n\nמספר הזמנה: ${o.num}\nסכום: ${o.total} ₪\nלקוח: ${clean(o.customer?.name, 30)}\n\n${SITE}/?order=${o.num}`));
}

// ---------- Actions ----------
async function pay(body: Json, token: string, ip: string): Promise<Json> {
  if (!env('CARDCOM_TERMINAL') || !env('CARDCOM_API_NAME')) fail('notReady');
  const c = (body.customer ?? {}) as Json;
  const customer = {
    name: clean(c.name, 80), phone: normPhone(c.phone), email: clean(c.email, 120).toLowerCase(),
    city: clean(c.city, 60), street: clean(c.street, 120), apt: clean(c.apt, 40), notes: clean(c.notes, 300),
  };
  if (customer.name.length < 2 || !isPhone(customer.phone) || !isEmail(customer.email) || !customer.city || !customer.street) fail('details');
  if (!Array.isArray(body.cart)) fail('cart');

  // A few payment pages per address and per phone every 10 minutes (stops someone flooding the order list).
  const since = new Date(Date.now() - 10 * 60_000).toISOString();
  const [byIp, byPhone] = await Promise.all([
    ip ? rest<unknown[]>(`orders?select=id&ip=eq.${encodeURIComponent(ip)}&created_at=gte.${since}&limit=20`) : Promise.resolve([]),
    rest<unknown[]>(`orders?select=id&customer->>phone=eq.${customer.phone}&created_at=gte.${since}&limit=20`),
  ]);
  if (byIp.length >= 8 || byPhone.length >= 6) fail('tooMany');

  const who = token ? await memberOf(token) : null;
  const ids = [...new Set((body.cart as Json[]).map((l) => clean(l?.pid, 80)))].filter((i) => /^[a-z0-9._-]{1,80}$/.test(i));
  if (!ids.length || ids.length > 60) fail('cart');
  const t = priceBag(body.cart, await catalog(ids), who, !!body.usePoints);
  // The customer saw a total; if anything changed since (a price, the points), they see the new total first.
  if (body.expect !== undefined && Math.abs(Number(body.expect) - t.total) > 0.009) fail('changed', { total: t.total });

  const key = b64url(crypto.getRandomValues(new Uint8Array(18)));
  const [o] = await rest<{ id: string; num: number }[]>('orders', {
    method: 'POST', headers: { Prefer: 'return=representation' },
    body: JSON.stringify({
      user_id: who?.id ?? null, customer, items: t.lines, subtotal: t.subtotal, discount: t.discount, points_used: t.pointsUsed,
      points_off: t.pointsOff, shipping: t.shipping, total: t.total, view_key: key, ip: ip || null, history: [{ s: 'new', at: Date.now() }],
    }),
  });

  const url = await openPage({ id: o.id, num: o.num, key, total: t.total, shipping: t.shipping, lines: t.lines, customer }, t.total === money(t.lines.reduce((a, l) => a + l.price * l.qty, 0) + t.shipping));
  if (!url) { await rest(`orders?id=eq.${o.id}`, { method: 'PATCH', body: JSON.stringify({ payment: 'failed' }) }); fail('payment'); }
  return { url, id: o.id, key, num: o.num, total: t.total };
}

// Open a Cardcom payment page for an order and remember it on the order. Returns the page address, or '' on failure.
type PageOrder = { id: string; num: number; key: string; total: number; shipping: number; lines: Line[]; customer: { name?: string; email?: string; phone?: string } };
async function openPage(o: PageOrder, linesAddUp: boolean): Promise<string> {
  const back = `${SITE}/?pay=${o.id}.${o.key}`;
  const maxPay = Math.max(1, Math.min(12, parseInt(env('CARDCOM_MAX_PAYMENTS')) || 1));
  const c = o.customer;
  const req: Json = {
    Amount: o.total, ReturnValue: o.id, Operation: 'ChargeOnly', Language: 'he', ISOCoinId: 1,
    SuccessRedirectUrl: back, FailedRedirectUrl: `${back}&failed=1`, CancelRedirectUrl: `${back}&cancel=1`,
    WebHookUrl: `${SB_URL}/functions/v1/shop?action=webhook`,
    ProductName: `SAY BOUTIQUE — הזמנה ${o.num}`,
    AdvancedDefinition: { CardOwnerNameValue: c.name || '', CardOwnerEmailValue: c.email || '', CardOwnerPhoneValue: c.phone || '' },
  };
  if (maxPay > 1) req.MaxPayments = maxPay;
  if (env('CARDCOM_DOCUMENT') === '1') {
    // Item lines when they add up to the amount; otherwise (a discount or points) one line for the whole order.
    const paid = o.lines.filter((l) => l.price > 0);
    const items = linesAddUp
      ? [...paid.map((l) => ({ Description: clean(`${l.name.he} ${l.size}`, 200), UnitCost: l.price, Quantity: l.qty })),
        ...(o.shipping ? [{ Description: 'משלוח', UnitCost: o.shipping, Quantity: 1 }] : [])]
      : [{ Description: `הזמנה ${o.num} — SAY BOUTIQUE`, UnitCost: o.total, Quantity: 1 }];
    req.Document = { Name: c.name || '', Email: c.email || '', Phone: c.phone || '', Products: items };
  }
  let cc: Json;
  try { cc = await cardcom('/api/v11/LowProfile/Create', req); } catch (e) { cc = { ResponseCode: -1, Description: String(e) }; }
  const url = String(cc.Url ?? ''), lp = String(cc.LowProfileId ?? '');
  if (Number(cc.ResponseCode) !== 0 || !/^https:\/\//.test(url) || !lp) {
    console.error('[shop] Cardcom did not open a payment page', cc.ResponseCode, cc.Description);
    return '';
  }
  await rest(`orders?id=eq.${o.id}`, { method: 'PATCH', body: JSON.stringify({ lp_id: lp }) });
  return url;
}

// The thank-you page reads its own order with the key it got; while unpaid it asks Cardcom once more.
async function status(body: Json): Promise<Json> {
  const id = clean(body.id, 40), key = clean(body.key, 64);
  if (!UUID.test(id) || key.length < 16) fail('notFound');
  const o = (await rest<Json[]>(`orders?id=eq.${id}&select=id,num,created_at,customer,items,subtotal,discount,points_used,points_off,shipping,total,status,payment,lp_id,view_key`))[0];
  if (!o || !safeEq(String(o.view_key), key)) fail('notFound');
  if (o.payment !== 'paid' && o.lp_id && body.check && Date.parse(String(o.created_at)) > Date.now() - 2 * 86400_000) {
    try { const s = await settle(String(o.lp_id)); if (s !== 'pending') o.payment = s; } catch (e) { console.error('[shop] status check', e); }
  }
  delete o.view_key; delete o.lp_id;
  return { order: o };
}

// ---------- Business: quote requests, business orders, payment links, business accounts ----------
const BIZ = ['shop', 'wholesale'];
const STAFF_ORDERS = ['admin', 'orders'];
const digits = (s: unknown, n: number) => String(s ?? '').replace(/\D/g, '').slice(0, n);
async function staff(token: string, roles: string[]): Promise<Member> {
  const who = token ? await memberOf(token) : null;
  if (!who || !roles.includes(who.role)) fail('denied');
  return who!;
}
const idsOf = (list: unknown) => [...new Set((Array.isArray(list) ? list : []).map((l) => clean((l as Json)?.pid, 80)))].filter((i) => /^[a-z0-9._-]{1,80}$/.test(i));
// "10+1" → for every 10 bought, 1 more free.
export function dealFree(deal: unknown, qty: number): number {
  const m = /^\s*(\d{1,3})\s*\+\s*(\d{1,3})\s*$/.exec(String(deal ?? ''));
  if (!m || +m[1] < 1) return 0;
  return Math.floor(qty / +m[1]) * +m[2];
}
// A business order, priced from the catalog at the customer's own price list (shop or wholesale).
// Minimum per line and whole cartons (shops) come from the product; a deal adds free units as a separate line.
export function priceBusiness(cart: unknown, cat: Map<string, Product>, role: string) {
  if (!Array.isArray(cart) || !cart.length || cart.length > 60) fail('cart');
  const lines: Line[] = [];
  for (const raw of cart as Json[]) {
    const pid = clean(raw?.pid, 80), size = clean(raw?.size, 80), opt = clean(raw?.opt, 300), qty = Number(raw?.qty);
    if (!Number.isInteger(qty) || qty < 1 || qty > 9999) fail('cart');
    const p = cat.get(pid); const s = p?.sizes?.find((x) => x.label === size);
    if (!p || !s || p.removed || p.active === false || p.stock === 0 || (role === 'shop' && wsOnly(p, s))) fail('unavailable', { pid, size });
    const price = Number(role === 'shop' ? s!.shop : s!.wholesale);
    if (!(price > 0)) fail('noPrice', { pid, size });
    const min = Math.max(1, Math.floor(Number(p!.min) || 1));
    if (qty < min) fail('min', { pid, size, min });
    const carton = Math.floor(Number(p!.carton) || 0);
    if (role === 'shop' && carton > 1 && qty % carton) fail('carton', { pid, size, carton });
    const he = clean(p!.name?.he || pid, 120); const name = { he, en: clean(p!.name?.en || he, 120) };
    lines.push({ pid, name, size, opt, qty, price: money(price) });
    const free = dealFree(p!.deal, qty);
    if (free) lines.push({ pid, name, size, opt: clean(`מבצע ${p!.deal}`, 60), qty: free, price: 0, free: true });
  }
  if (lines.length > 120) fail('cart');
  const subtotal = money(lines.reduce((a, l) => a + l.price * l.qty, 0));
  return { lines, subtotal, total: subtotal };
}

async function quote(body: Json, token: string, ip: string): Promise<Json> {
  const kind = clean(body.kind, 8);
  if (!['ws', 'shop', 'rent'].includes(kind)) fail('details');
  const c = (body.customer ?? {}) as Json;
  const customer = {
    company: clean(c.company, 80), vat: digits(c.vat, 9), name: clean(c.name, 80), phone: normPhone(c.phone),
    email: clean(c.email, 120).toLowerCase(), contact: ['whatsapp', 'phone', 'email'].includes(String(c.contact)) ? String(c.contact) : 'whatsapp',
    delivery: c.delivery === 'pickup' ? 'pickup' : 'ship', city: clean(c.city, 60), street: clean(c.street, 120), note: clean(c.note, 500),
  };
  if (!isPhone(customer.phone) || (customer.company.length < 2 && customer.name.length < 2) || (customer.email && !isEmail(customer.email))) fail('details');
  const list = Array.isArray(body.items) ? body.items as Json[] : [];
  if (!list.length || list.length > 120) fail('cart');
  const since = new Date(Date.now() - 10 * 60_000).toISOString();
  const [byIp, byPhone] = await Promise.all([
    ip ? rest<unknown[]>(`quotes?select=id&ip=eq.${encodeURIComponent(ip)}&created_at=gte.${since}&limit=20`) : Promise.resolve([]),
    rest<unknown[]>(`quotes?select=id&customer->>phone=eq.${customer.phone}&created_at=gte.${since}&limit=20`),
  ]);
  if (byIp.length >= 6 || byPhone.length >= 4) fail('tooMany');
  const cat = await catalog(idsOf(list));
  const items = list.map((raw) => {
    const pid = clean(raw?.pid, 80), size = clean(raw?.size, 80), opt = clean(raw?.opt, 300), qty = Number(raw?.qty);
    if (!Number.isInteger(qty) || qty < 1 || qty > 99999) fail('cart');
    const p = cat.get(pid);
    if (!p || p.removed || (size && !p.sizes?.some((x) => x.label === size))) fail('unavailable', { pid, size });
    const he = clean(p!.name?.he || pid, 120);
    return { pid, name: { he, en: clean(p!.name?.en || he, 120) }, size, opt, qty };
  });
  const who = token ? await memberOf(token) : null;
  const [q] = await rest<{ id: string; num: number }[]>('quotes', {
    method: 'POST', headers: { Prefer: 'return=representation' },
    body: JSON.stringify({ kind, user_id: who?.id ?? null, customer, items, ip: ip || null, history: [{ s: 'new', at: Date.now() }] }),
  });
  return { num: q.num };
}

// A shop or wholesale customer sends an order at their prices; it waits for the owner's approval (no payment yet).
async function bizOrder(body: Json, token: string): Promise<Json> {
  const who = token ? await memberOf(token) : null;
  if (!who || !BIZ.includes(who.role)) fail('denied');
  const c = (body.customer ?? {}) as Json;
  const customer = {
    name: clean(c.name || who!.name, 80), company: clean(c.company || who!.biz, 80), vat: digits(c.vat || who!.vat_id, 9),
    phone: normPhone(c.phone || who!.phone), email: clean(c.email || who!.email, 120).toLowerCase(),
    delivery: c.delivery === 'pickup' ? 'pickup' : 'ship', city: clean(c.city, 60), street: clean(c.street, 120), apt: clean(c.apt, 40), notes: clean(c.notes, 500),
  };
  if (!isPhone(customer.phone) || (customer.name.length < 2 && customer.company.length < 2)) fail('details');
  if (customer.delivery === 'ship' && (!customer.city || !customer.street)) fail('details');
  const since = new Date(Date.now() - 10 * 60_000).toISOString();
  const recent = await rest<unknown[]>(`orders?select=id&user_id=eq.${who!.id}&created_at=gte.${since}&limit=20`);
  if (recent.length >= 6) fail('tooMany');
  const t = priceBusiness(body.cart, await catalog(idsOf(body.cart)), who!.role);
  if (body.expect !== undefined && Math.abs(Number(body.expect) - t.total) > 0.009) fail('changed', { total: t.total });
  const key = b64url(crypto.getRandomValues(new Uint8Array(18)));
  const [o] = await rest<{ id: string; num: number }[]>('orders', {
    method: 'POST', headers: { Prefer: 'return=representation' },
    body: JSON.stringify({
      user_id: who!.id, customer, items: t.lines, subtotal: t.subtotal, discount: 0, points_used: 0, points_off: 0, shipping: 0, total: t.total,
      view_key: key, channel: who!.role, status: 'awaiting', payment: 'pending', history: [{ s: 'awaiting', at: Date.now() }],
    }),
  });
  return { id: o.id, num: o.num, total: t.total };
}

// The owner sends a business customer a card link for an approved order (at the order's current total).
async function payLink(body: Json, token: string): Promise<Json> {
  if (!env('CARDCOM_TERMINAL') || !env('CARDCOM_API_NAME')) fail('notReady');
  await staff(token, STAFF_ORDERS);
  const id = clean(body.id, 40); if (!UUID.test(id)) fail('notFound');
  const o = (await rest<Json[]>(`orders?id=eq.${id}&select=id,num,customer,items,shipping,total,status,payment,channel,view_key,lp_id`))[0];
  if (!o || o.channel === 'retail') fail('notFound');
  if (o.payment === 'paid') fail('paid');
  if (o.status === 'cancelled' || !(Number(o.total) > 0)) fail('details');
  if (o.lp_id) { try { if ((await settle(String(o.lp_id))) === 'paid') fail('paid'); } catch (e) { if (e instanceof Fail) throw e; } }
  const lines = (o.items as Line[]) || [];
  const total = Number(o.total), shipping = Number(o.shipping) || 0;
  const url = await openPage({ id, num: Number(o.num), key: String(o.view_key), total, shipping, lines, customer: o.customer as Json },
    total === money(lines.reduce((a, l) => a + Number(l.price) * Number(l.qty), 0) + shipping));
  if (!url) fail('payment');
  await rest(`orders?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify({ pay_method: 'link' }) });
  return { url };
}

// The owner opens a shop / wholesale account by hand (also from the tablet in the shop). The customer signs in with
// the e-mail (or phone) and this password. Earlier quote requests from the same phone join the new account.
async function adminAuth(method: string, path: string, body?: Json): Promise<{ status: number; data: Json }> {
  const r = await fetch(`${SB_URL}/auth/v1/admin/${path}`, {
    method, headers: { ...keyHeaders(SERVICE_KEY), 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined,
  });
  return { status: r.status, data: ((await r.json().catch(() => ({}))) ?? {}) as Json };
}
const linkQuotes = (id: string, phone: string) =>
  rest(`quotes?user_id=is.null&customer->>phone=eq.${phone}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ user_id: id }) });
async function staffUser(body: Json, token: string): Promise<Json> {
  await staff(token, ['admin']);
  const role = String(body.role); if (!BIZ.includes(role)) fail('details');
  const name = clean(body.name, 80), biz = clean(body.biz, 80), vat = digits(body.vat, 9), phone = normPhone(body.phone);
  const email = clean(body.email, 120).toLowerCase(), pw = String(body.password ?? '');
  if (name.length < 2 || !isMobile(phone) || !isEmail(email)) fail('details');
  if (pw.length < 6 || pw.length > 128) fail('pass');
  const dup = await rest<{ email: string; phone: string }[]>(`profiles?select=email,phone&or=(email.eq.${encodeURIComponent(email)},phone.eq.${phone})`);
  if (dup.some((d) => d.email === email)) fail('exists');
  if (dup.some((d) => d.phone === phone)) fail('phoneExists');
  const u = await adminAuth('POST', 'users', { email, password: pw, email_confirm: true, user_metadata: { name } });
  if (u.status === 422 || u.status === 409) fail('exists');
  if (u.status >= 300 || !u.data.id) throw new Error(`create user: ${u.status}`);
  const id = String(u.data.id);
  try {
    await rest('profiles', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ id, email, phone, name, role, biz, vat_id: vat }) });
  } catch (e) { await adminAuth('DELETE', `users/${id}`); throw e; }
  await linkQuotes(id, phone);
  return { id };
}
// Turn an existing private customer into a shop / wholesale account, or back.
async function staffRole(body: Json, token: string): Promise<Json> {
  await staff(token, ['admin']);
  const id = clean(body.user, 40), role = String(body.role);
  if (!UUID.test(id) || !['customer', ...BIZ].includes(role)) fail('details');
  const p = (await rest<{ role: string; phone: string }[]>(`profiles?id=eq.${id}&select=role,phone`))[0];
  if (!p || !['customer', ...BIZ].includes(p.role)) fail('notFound');   // staff accounts are not changed here
  const patch: Json = { role };
  if (body.biz !== undefined) patch.biz = clean(body.biz, 80);
  if (body.vat !== undefined) patch.vat_id = digits(body.vat, 9);
  await rest(`profiles?id=eq.${id}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(patch) });
  if (role !== 'customer') await linkQuotes(id, p.phone);
  return { role };
}
// Business customers and their details, for the owner's list (private customers are in the customers page).
async function staffAccounts(token: string): Promise<Json> {
  await staff(token, ['admin']);
  const list = await rest<Json[]>('profiles?select=id,name,email,phone,role,biz,vat_id,created_at&role=in.(shop,wholesale)&order=created_at.desc&limit=500');
  return { accounts: list };
}

async function act(body: Json, ip: string, token: string): Promise<Json> {
  switch (body.action) {
    case 'pay': return await pay(body, token, ip);
    case 'status': return await status(body);
    case 'quote': return await quote(body, token, ip);
    case 'biz-order': return await bizOrder(body, token);
    case 'pay-link': return await payLink(body, token);
    case 'staff-user': return await staffUser(body, token);
    case 'staff-role': return await staffRole(body, token);
    case 'staff-accounts': return await staffAccounts(token);
    case 'ready': return { ready: !!(env('CARDCOM_TERMINAL') && env('CARDCOM_API_NAME')) };
  }
  return fail('action');
}

// ---------- HTTP ----------
const ORIGINS = env('ALLOWED_ORIGINS').split(',').map((s) => s.trim().replace(/\/+$/, '')).filter(Boolean);
function cors(req: Request): Record<string, string> {
  const o = req.headers.get('origin') ?? '';
  return {
    'Access-Control-Allow-Origin': !ORIGINS.length ? '*' : ORIGINS.includes(o) ? o : ORIGINS[0],
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
  };
}
// Cardcom's call when a payment page ends. Its content is not trusted: only the page id is taken from it,
// and the result is asked from Cardcom directly. Anything but 200 makes Cardcom try again later.
async function webhook(req: Request, url: URL): Promise<Response> {
  let lp = url.searchParams.get('LowProfileId') || url.searchParams.get('lowprofilecode') || '';
  if (!lp && req.method === 'POST') {
    const t = (await req.text()).slice(0, 20000);
    try { const j = JSON.parse(t) as Json; lp = String(j.LowProfileId ?? j.lowProfileId ?? ''); } catch { lp = new URLSearchParams(t).get('LowProfileId') || ''; }
  }
  if (!/^[0-9a-f-]{32,40}$/i.test(lp)) return new Response('bad', { status: 400 });
  try { await settle(lp); return new Response('OK'); } catch (e) { console.error('[shop] webhook', e); return new Response('retry', { status: 500 }); }
}
export async function handler(req: Request): Promise<Response> {
  const url = new URL(req.url);
  if (url.searchParams.get('action') === 'webhook') return webhook(req, url);
  const h = { ...cors(req), 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
  if (req.method !== 'POST') return new Response('{"error":"method"}', { status: 405, headers: h });
  const ip = (req.headers.get('cf-connecting-ip') || req.headers.get('x-real-ip') || req.headers.get('x-forwarded-for')?.split(',')[0] || '').trim().slice(0, 64);
  const token = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  let body: Json;
  try {
    const t = await req.text(); if (t.length > 40000) throw new Error('too large');
    body = JSON.parse(t); if (!body || typeof body !== 'object') throw new Error('bad body');
  } catch { return new Response('{"error":"bad"}', { status: 400, headers: h }); }
  try {
    return new Response(JSON.stringify({ ok: true, ...(await act(body, ip, token)) }), { headers: h });
  } catch (e) {
    if (e instanceof Fail) return new Response(JSON.stringify({ error: e.message, ...e.extra }), { headers: h });
    console.error('[shop]', body.action, e);
    return new Response('{"error":"server"}', { status: 500, headers: h });
  }
}
Deno.serve(handler);
