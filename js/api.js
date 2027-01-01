// Thin client for the Supabase backend: the sms-auth Edge Function, token refresh, sign-out and the own-profile row.
// Tokens live in sessionStorage, so closing the tab signs out; the next visit needs password + SMS code again.
import { SUPABASE_URL, SUPABASE_KEY, TURNSTILE_SITE_KEY } from './config.js?v=270101124431';

export const LIVE = !!(SUPABASE_URL && SUPABASE_KEY);
const BASE = SUPABASE_URL.replace(/\/+$/, '');
const KEY_H = () => (SUPABASE_KEY.startsWith('eyJ') ? { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` } : { apikey: SUPABASE_KEY });
const SK = 'say9_tok', PK = 'say9_mfa_tok';
const ss = { get: (k) => { try { return JSON.parse(sessionStorage.getItem(k) || 'null'); } catch { return null; } }, set: (k, v) => { try { v ? sessionStorage.setItem(k, JSON.stringify(v)) : sessionStorage.removeItem(k); } catch {} } };

async function req(url, opts) {
  let r;
  try { r = await fetch(url, opts); } catch { throw new Error('network'); }
  const j = await r.json().catch(() => ({}));
  if (j && j.error) throw new Error(String(j.error));
  if (!r.ok) throw new Error(r.status === 401 ? 'expired' : 'server');
  return j;
}
// Call the sms-auth function. `token` is the user's access token when the action needs one.
export const fn = (action, body = {}, token) => req(`${BASE}/functions/v1/sms-auth`, {
  method: 'POST', headers: { ...KEY_H(), 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  body: JSON.stringify({ action, ...body }),
});

// A session that has passed the password but not yet the SMS code. It cannot read anything on the server.
export const pend = (s) => ss.set(PK, s);
export const pendingToken = () => ss.get(PK)?.access_token || '';
// After the code: the pending session becomes the signed-in session.
export function promote(s = ss.get(PK)) { ss.set(SK, s); ss.set(PK, null); }
export const hasSession = () => !!ss.get(SK);

async function accessToken() {
  const s = ss.get(SK); if (!s) throw new Error('expired');
  if (s.expires_at - 60 > Date.now() / 1000) return s.access_token;
  const r = await req(`${BASE}/auth/v1/token?grant_type=refresh_token`, { method: 'POST', headers: { ...KEY_H(), 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: s.refresh_token }) })
    .catch((e) => { if (e.message !== 'network') ss.set(SK, null); throw e; });
  const next = { access_token: r.access_token, refresh_token: r.refresh_token, expires_at: r.expires_at || Math.floor(Date.now() / 1000) + (r.expires_in || 3600) };
  ss.set(SK, next); return next.access_token;
}
const sub = (tok) => { try { return JSON.parse(atob(tok.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub; } catch { return ''; } };

// Update the signed-in customer's own profile (only name, birthday, newsletter and addresses are allowed by the database).
export async function saveProfile(patch) {
  const ok = {}; for (const k of ['name', 'birthday', 'newsletter', 'addresses']) if (k in patch) ok[k] = patch[k] === '' ? null : patch[k];
  if (!Object.keys(ok).length) return;
  const tok = await accessToken();
  await req(`${BASE}/rest/v1/profiles?id=eq.${encodeURIComponent(sub(tok))}`, {
    method: 'PATCH', headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${tok}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify(ok),
  });
}
export async function signOut() {
  const s = ss.get(SK) || ss.get(PK); ss.set(SK, null); ss.set(PK, null);
  if (s) fetch(`${BASE}/auth/v1/logout?scope=local`, { method: 'POST', headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${s.access_token}` } }).catch(() => {});
}

// Optional robot check (Cloudflare Turnstile). Shown only if the visitor needs to interact; otherwise invisible.
let tsLoad;
export async function captcha(host) {
  if (!TURNSTILE_SITE_KEY) return '';
  tsLoad ||= new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; s.async = true; s.onload = res; s.onerror = () => { tsLoad = null; rej(new Error('captcha')); }; document.head.append(s); });
  await tsLoad;
  return new Promise((res, rej) => {
    const el = document.createElement('div'); el.className = 'ts-box'; (host || document.body).append(el);
    const done = (fnc, v) => { fnc(v); setTimeout(() => { try { window.turnstile.remove(id); } catch {} el.remove(); }, 0); };
    const id = window.turnstile.render(el, { sitekey: TURNSTILE_SITE_KEY, appearance: 'interaction-only', callback: (tk) => done(res, tk), 'error-callback': () => done(rej, new Error('captcha')), 'timeout-callback': () => done(rej, new Error('captcha')) });
  });
}

// ---------- Shop (stage 2): catalog edits, orders and card payment ----------
const tokenOrNone = async () => { if (!hasSession()) return ''; try { return await accessToken(); } catch { return ''; } };
// The shop function prices the bag itself and returns the Cardcom payment page.
export async function shop(action, body = {}) {
  const tok = await tokenOrNone();
  return req(`${BASE}/functions/v1/shop`, {
    method: 'POST', headers: { ...KEY_H(), 'Content-Type': 'application/json', ...(tok ? { Authorization: `Bearer ${tok}` } : {}) },
    body: JSON.stringify({ action, ...body }),
  });
}
// Direct table access; the database's rules decide what each signed-in role may read or change.
async function rest(path, { method = 'GET', body, prefer, auth = true } = {}) {
  const tok = auth ? await tokenOrNone() : '';
  const h = { ...KEY_H(), ...(tok ? { Authorization: `Bearer ${tok}` } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}), ...(prefer ? { Prefer: prefer } : {}) };
  let r; try { r = await fetch(`${BASE}/rest/v1/${path}`, { method, headers: h, body: body ? JSON.stringify(body) : undefined }); } catch { throw new Error('network'); }
  if (!r.ok) throw new Error(r.status === 401 ? 'expired' : r.status === 403 ? 'denied' : 'server');
  const t = await r.text(); return t ? JSON.parse(t) : null;
}
// The owner's product edits (everyone reads them; only product staff can write).
export const catalogRows = () => rest('catalog?select=data', { auth: false }).then((l) => (Array.isArray(l) ? l.map((x) => x.data) : [])).catch(() => []);
export const catalogCosts = () => rest('catalog_cost?select=id,costs').catch(() => []);
// Cost prices are kept apart (staff only), so they never reach a visitor's browser.
export async function saveCatalog(p) {
  const costs = Object.fromEntries((p.sizes || []).map((s) => [s.label, +s.cost || 0]));
  const data = { ...p, sizes: (p.sizes || []).map(({ cost, ...s }) => s) };
  await rest('catalog?on_conflict=id', { method: 'POST', body: { id: p.id, data }, prefer: 'resolution=merge-duplicates,return=minimal' });
  await rest('catalog_cost?on_conflict=id', { method: 'POST', body: { id: p.id, costs }, prefer: 'resolution=merge-duplicates,return=minimal' });
}
// Paid orders, and business orders from the moment they are sent (they wait for approval before payment).
// Until the business update (b2b.sql) is on the server there is no "channel" column or quotes table: fall back quietly.
export const ordersList = () => rest('orders?select=*&or=(payment.eq.paid,channel.neq.retail)&order=created_at.desc&limit=1000')
  .catch((e) => (e.message === 'server' ? rest('orders?select=*&payment=eq.paid&order=created_at.desc&limit=1000') : Promise.reject(e)));
export const quotesList = () => rest('quotes?select=*&order=created_at.desc&limit=500').catch((e) => (e.message === 'server' ? [] : Promise.reject(e)));
export const patchQuote = (id, patch) => rest(`quotes?id=eq.${encodeURIComponent(id)}`, { method: 'PATCH', body: patch, prefer: 'return=minimal' });
export const patchOrder = (id, patch) => rest(`orders?id=eq.${encodeURIComponent(id)}`, { method: 'PATCH', body: patch, prefer: 'return=minimal' });
// Club points and the first-order discount, as the shop keeps them.
export async function myPerks() {
  const tok = await tokenOrNone(); if (!tok) return null;
  const l = await rest(`profiles?id=eq.${encodeURIComponent(sub(tok))}&select=points,first_order_used`).catch(() => null);
  return Array.isArray(l) && l[0] ? l[0] : null;
}
