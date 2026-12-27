// Thin client for the Supabase backend: the sms-auth Edge Function, token refresh, sign-out and the own-profile row.
// A customer who ticks "remember me" keeps the session in localStorage (signed in for 30 days on this device) and a
// device token, so the next sign-in here needs only the password. Everyone else — and all staff — keeps the session in
// sessionStorage: closing the tab signs out, and the next visit needs password + SMS code again.
import { SUPABASE_URL, SUPABASE_KEY, TURNSTILE_SITE_KEY } from './config.js?v=261227164928';

export const LIVE = !!(SUPABASE_URL && SUPABASE_KEY);
const BASE = SUPABASE_URL.replace(/\/+$/, '');
const KEY_H = () => (SUPABASE_KEY.startsWith('eyJ') ? { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` } : { apikey: SUPABASE_KEY });
const SK = 'say9_tok', PK = 'say9_mfa_tok', DK = 'say9_dev';
const box = (st) => ({ get: (k) => { try { return JSON.parse(st().getItem(k) || 'null'); } catch { return null; } }, set: (k, v) => { try { v ? st().setItem(k, JSON.stringify(v)) : st().removeItem(k); } catch {} } });
const ss = box(() => sessionStorage), ls = box(() => localStorage);
const sess = () => ss.get(SK) || ls.get(SK);
const saveSess = (v, keep) => { ss.set(SK, keep ? null : v); ls.set(SK, keep ? v : null); };
// The random token of a remembered device (only its hash is on the server).
export const deviceToken = () => ls.get(DK) || '';
export const rememberDevice = (tok) => ls.set(DK, tok || null);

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
// After the code: the pending session becomes the signed-in session (`keep` = stay signed in on this device).
export function promote(s = ss.get(PK), keep = false) { saveSess(s, keep); ss.set(PK, null); }
export const hasSession = () => !!sess();

async function accessToken() {
  const s = sess(); if (!s) throw new Error('expired'); const keep = !!ls.get(SK);
  if (s.expires_at - 60 > Date.now() / 1000) return s.access_token;
  const r = await req(`${BASE}/auth/v1/token?grant_type=refresh_token`, { method: 'POST', headers: { ...KEY_H(), 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: s.refresh_token }) })
    .catch((e) => { if (e.message !== 'network') saveSess(null); throw e; });
  const next = { access_token: r.access_token, refresh_token: r.refresh_token, expires_at: r.expires_at || Math.floor(Date.now() / 1000) + (r.expires_in || 3600) };
  saveSess(next, keep); return next.access_token;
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
  const s = sess() || ss.get(PK); saveSess(null); ss.set(PK, null);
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
