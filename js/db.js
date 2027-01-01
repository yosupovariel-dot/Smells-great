// Data layer. Currently backed by browser storage (demo / preview mode).
// Every function here maps 1:1 to a future server API endpoint — swap the bodies for fetch() calls
// when hosting is connected. Never trust the client for prices/roles in production: the server must re-validate.
import { SEED_PRODUCTS } from './data.js?v=270101124431';
import * as api from './api.js?v=270101124431';
import { uid, monthKey, FREE_SHIP, SHIP_COST } from './util.js?v=270101124431';

const K = (k) => 'say9_' + k;
const read = (k, d) => { try { const v = localStorage.getItem(K(k)); return v ? JSON.parse(v) : d; } catch { return d; } };
// The catalog is read on almost every line of every page: it is kept in memory (and re-read only when another tab changes it),
// instead of parsing ~600 KB from storage dozens of times per page.
let catalogMem = null;
const write = (k, v) => { if (k === 'products') catalogMem = v; try { localStorage.setItem(K(k), JSON.stringify(v)); } catch {} };
addEventListener('storage', (e) => { if (!api.LIVE && (!e.key || e.key === K('products'))) catalogMem = null; });

// ---------- Crypto (PBKDF2-SHA256, 210k iterations, per-user salt) ----------
const enc = new TextEncoder();
const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
async function hashPw(pw, saltB64) {
  const salt = saltB64 ? Uint8Array.from(atob(saltB64), (c) => c.charCodeAt(0)) : crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 210000 }, key, 256);
  return { salt: b64(salt), hash: b64(bits) };
}
const safeEq = (a, b) => { if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; };

// ---------- Products ----------
export let SITE = { site: {}, subs: {}, guide: '' };
// The owner's copy of a product (saved in this browser in the demo, in the database when live) over the catalog file.
// The owner's prices, stock and texts stay; pictures, films and structure always come from the file.
// A file revision ("rev") newer than the owner's copy replaces it, keeping stock and visibility.
// The shop server prices orders with the same rule (supabase/functions/shop).
export function mergeProduct(f, p) {
  if (!p) return f;
  if (!f) return p;
  if ((f.rev || 0) > (p.rev || 0)) return { ...f, stock: p.stock ?? f.stock, active: p.active ?? f.active, ...(p.removed ? { removed: true } : {}) };
  const fs = Object.fromEntries((f.sizes || []).map((x) => [x.label, x])); const sizes = p.sizes.map((x) => (fs[x.label] ? { ...x, img: fs[x.label].img, cimg: fs[x.label].cimg, picks: fs[x.label].picks, bottle: fs[x.label].bottle } : x));
  return { ...p, sizes, cat: f.cat, sub: f.sub, fit: f.fit, wide: f.wide, img: f.img, thumb: f.thumb, gallery: f.gallery, pack: f.pack, options: f.options || p.options, video: f.video, videoPoster: f.videoPoster, videoPortrait: f.videoPortrait, videoSilent: f.videoSilent, short: f.short, related: f.related, setItems: f.setItems, device: f.device, pickFrom: f.pickFrom || p.pickFrom };
}
// Live: the catalog file plus the owner's edits from the database; nothing is kept in the browser.
async function loadLiveCatalog(get) {
  const [site, list, rows] = await Promise.all([get('data/site.json'), get('data/products.json'), api.catalogRows()]);
  if (site) SITE = site;
  const fresh = Array.isArray(list) && list.length ? list : SEED_PRODUCTS;
  const byRow = Object.fromEntries(rows.filter((r) => r && r.id && Array.isArray(r.sizes)).map((r) => [r.id, r]));
  const merged = fresh.map((f) => mergeProduct(f, byRow[f.id]));
  for (const r of Object.values(byRow)) if (!fresh.some((f) => f.id === r.id)) merged.unshift(r);   // products the owner added
  catalogMem = merged.filter((p) => !p.removed);
  if (can(['products'])) await loadCosts();
}
// Cost prices (for profit reports) come only to product staff.
export async function loadCosts() {
  if (!api.LIVE) return;
  const by = Object.fromEntries((await api.catalogCosts()).map((r) => [r.id, r.costs || {}]));
  catalogMem = products().map((p) => (by[p.id] ? { ...p, sizes: p.sizes.map((s) => ({ ...s, cost: +by[p.id][s.label] || 0 })) } : p));
}
export async function loadCatalog() {
  // Both files at once (they used to load one after the other).
  const get = (u) => fetch(u, { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  if (api.LIVE) return loadLiveCatalog(get);
  const [site, list] = await Promise.all([get('data/site.json'), get('data/products.json')]);
  if (site) SITE = site;
  const fresh = Array.isArray(list) && list.length ? list : null;
  let raw0 = null; try { raw0 = localStorage.getItem(K('products')); } catch {}
  let stored = null; try { stored = raw0 ? JSON.parse(raw0) : null; } catch {}
  if (!stored) { write('products', fresh || SEED_PRODUCTS); applyDemoPrices(); return; }
  catalogMem = stored;
  if (!fresh) return;
  // Keep admin edits (prices, stock, visibility…) but always take image paths from the server,
  // so a browser holding an older copy never shows missing pictures. New catalog items are added.
  const byId = Object.fromEntries(fresh.map((p) => [p.id, p]));
  // A product whose catalog revision ("rev") is newer than the browser's copy is taken from the server whole (stock and visibility stay local).
  // Products taken off the catalog (their pictures are gone too), dropped from browsers that still hold them.
  const RETIRED = ['kit-4', 'finel-range', 'hair-ce-moist', 'hair-ce-dandruff', 'hair-acai-shampoo', 'hair-acai-mask', 'hair-hw-shampoo', 'hair-st-mineral-wax', 'hair-st-spray', 'hair-st-mousse', 'hair-set-acai', 'hair-set-hw', 'bundle-car-kit'];
  const merged = stored.filter((p) => !RETIRED.includes(p.id)).map((p) => mergeProduct(byId[p.id], p));
  for (const p of fresh) if (!stored.some((x) => x.id === p.id)) merged.push(p);
  // The catalog's own order (small to large, bundles after devices); items only this browser has go last.
  const pos = Object.fromEntries(fresh.map((p, i) => [p.id, i])); merged.sort((a, b) => (pos[a.id] ?? 1e6) - (pos[b.id] ?? 1e6));
  // Stored again only when something changed (rewriting ~600 KB on every visit slowed the first screen).
  const out = JSON.stringify(merged); catalogMem = merged;
  if (out !== raw0) { try { localStorage.setItem(K('products'), out); } catch {} }
  applyDemoPrices();
}
// Placeholder prices + "before" prices until the owner sets real ones (applied once per browser; back-office edits win afterwards).
const DEMO_PRICES = {"say-car": [199, 249], "say-room-office": [229, 279], "say-100": [299, 379], "say-150": [329, 429], "say-300": [699, 899], "say-400": [1490, 1890], "bundle-say100-1l": [649, 798], "bundle-say150-1l": [679, 828], "bundle-say300-1l": [999, 1198], "bundle-5x100": [379, 445], "kit-14": [99, 129], "kit-4": [99, 129]};
function applyDemoPrices() {
  if (read('pricesV1', false)) return;
  const l = products().map((p) => { const d = DEMO_PRICES[p.id]; if (!d) return p; const sizes = p.sizes.map((s, i) => (i ? s : { ...s, price: d[0], wholesale: s.wholesale || Math.round(d[0] * 0.75) })); return { ...p, sizes, was: d[1], quote: false }; });
  write('products', l); write('pricesV1', true);
}
export const products = () => catalogMem || (catalogMem = read('products', SEED_PRODUCTS));
export const product = (id) => products().find((p) => p.id === id);
const liveFail = (e) => document.dispatchEvent(new CustomEvent('sync-fail', { detail: e?.message || 'server' }));
export const saveProduct = (p) => {
  const l = products(); const i = l.findIndex((x) => x.id === p.id); i >= 0 ? (l[i] = p) : l.unshift(p);
  if (api.LIVE) { catalogMem = l; api.saveCatalog(p).catch(liveFail); return; }
  write('products', l);
};
// Live: a product from the catalog file cannot be erased by the browser, so it is marked removed in the database.
export const deleteProduct = (id) => {
  if (api.LIVE) { const p = product(id); catalogMem = products().filter((x) => x.id !== id); if (p) api.saveCatalog({ ...p, active: false, removed: true }).catch(liveFail); return; }
  write('products', products().filter((p) => p.id !== id));
};

// ---------- Users & auth ----------
export const ROLES = ['customer', 'shop', 'wholesale', 'courier', 'orders', 'products', 'admin'];
// Business accounts (shops and wholesale): their own prices on the business pages; the retail shop treats them as guests.
export const BIZ_ROLES = ['shop', 'wholesale'];
export const STAFF_ROLES = ['admin', 'products', 'orders', 'courier'];
export const users = () => read('users', []);
const saveUsers = (l) => write('users', l);
export const publicUser = (u) => u && (({ salt, hash, ...rest }) => rest)(u);

// LIVE = connected to the server (js/config.js filled in). Accounts, passwords and SMS codes are then handled by the
// server; the browser only keeps a copy of the signed-in customer's profile for this tab.
export const LIVE = api.LIVE;
try { ['say9_sess', 'say9_tok', 'say9_dev'].forEach((k) => localStorage.removeItem(k)); } catch {}   // leftovers of a removed "remember me"
function adopt(p) {
  const l = users(); let u = l.find((x) => x.id === p.id);
  if (!u) { u = { id: p.id, club: true, blocked: false, firstOrderDiscount: true, createdAt: Date.parse(p.created_at) || Date.now() }; l.push(u); }
  Object.assign(u, { name: p.name || '', email: p.email, phone: p.phone, role: p.role || 'customer', birthday: p.birthday || '', newsletter: !!p.newsletter,
    addresses: Array.isArray(p.addresses) ? p.addresses : [], biz: p.biz || '', vat: p.vat_id || '', server: true, phoneVerified: true });
  saveUsers(l); setSession(u.id); return publicUser(u);
}
let liveSu = null;   // the sign-up code the customer typed, sent together with the details in one request
export async function register(reg) {
  let { name, email, phone, password, wholesale, biz, newsletter, address } = reg;
  if (api.LIVE) {
    const r = await api.fn('signup-verify', { name, email, phone, password, newsletter: !!newsletter, code: liveSu?.code || '', birthday: reg.birthday || '', address: { city: reg.city || '', street: reg.street || '', apt: reg.apt || '' } });
    liveSu = null; api.promote(r.session); return adopt(r.profile);
  }
  const l = users(); email = email.toLowerCase().trim();
  if (l.some((u) => u.email === email)) throw new Error('exists');
  const ph = (x) => String(x || '').replace(/\D/g, '').replace(/^972/, '0');
  if (phone && l.some((u) => u.phone && ph(u.phone) === ph(phone))) throw new Error('phoneExists');
  if (!(await phoneVerified(phone))) throw new Error('verify');
  try { sessionStorage.removeItem(K('sv')); } catch {}
  const { salt, hash } = await hashPw(password);
  const u = { id: uid('u_'), name, email, phone, role: 'customer', wsRequest: !!wholesale, biz: biz || '', newsletter: !!newsletter, address: address || '', club: true, blocked: false, phoneVerified: true, firstOrderDiscount: true, createdAt: Date.now(), salt, hash };
  l.push(u); saveUsers(l); setSession(u.id); return publicUser(u);
}

const phoneKey = (x) => String(x || '').replace(/\D/g, '').replace(/^972/, '0');
const ATTEMPTS = 5, LOCK_MS = 5 * 60 * 1000;
// Sign-in is two steps: username (e-mail, staff username or phone) + password, then a 6-digit code
// texted to the phone on the account. The session opens only after the code is verified.
const findLogin = (id) => {
  const l = users(); const e = String(id || '').toLowerCase().trim();
  const byName = l.find((x) => x.email === e); if (byName) return byName;
  const p = phoneKey(e); if (!/^0\d{8,9}$/.test(p)) return null;
  const hits = l.filter((x) => x.phone && phoneKey(x.phone) === p);
  return hits.length === 1 ? hits[0] : null;     // a phone shared by several accounts is not a username
};
const maskPh = (ph) => { const d = phoneKey(ph); return d.length >= 7 ? `${d.slice(0, 3)}-•••-${d.slice(-4)}` : ''; };
export async function login(id, password) {
  if (api.LIVE) {
    const r = await api.fn('login-start', { username: String(id || '').trim(), password });
    if (r.profile) { api.promote(r.session); return { user: adopt(r.profile) }; }   // customers and business accounts: the code was at sign-up
    api.pend(r.session); return { phone: r.phone };
  }
  let key = String(id || '').toLowerCase().trim(); if (/^[\d\s+()-]+$/.test(key)) key = phoneKey(key);
  const lock = read('lock', {});
  const rec = lock[key] || { n: 0, until: 0 };
  if (rec.until > Date.now()) throw new Error('locked');
  const u = findLogin(key);
  // Always run the hash to keep timing uniform.
  const h = await hashPw(password, u?.salt || 'AAAAAAAAAAAAAAAAAAAAAA==');
  if (!u || u.blocked || !safeEq(h.hash, u.hash)) {
    rec.n++; if (rec.n >= ATTEMPTS) { rec.until = Date.now() + LOCK_MS; rec.n = 0; }
    lock[key] = rec; write('lock', lock); throw new Error('fail');
  }
  delete lock[key]; write('lock', lock);
  if (!STAFF_ROLES.includes(u.role)) { setSession(u.id); return { user: publicUser(u) }; }   // the SMS code is only at sign-up (staff keep it)
  if (!/^0\d{8,9}$/.test(phoneKey(u.phone))) throw new Error('noPhone');
  const r = await sendOtp(u.phone, 'login');
  try { sessionStorage.setItem(K('mfa'), JSON.stringify({ id: u.id, exp: Date.now() + OTP_TTL })); } catch {}
  return { phone: maskPh(u.phone), demoCode: r.demoCode };
}
const pendingLogin = () => {
  let r = null; try { r = JSON.parse(sessionStorage.getItem(K('mfa')) || 'null'); } catch {}
  const u = r && r.exp > Date.now() ? users().find((x) => x.id === r.id && !x.blocked) : null;
  if (!u) throw new Error('expired');
  return u;
};
export async function resendLoginCode() {
  if (api.LIVE) return { phone: (await api.fn('login-resend', {}, api.pendingToken())).phone };
  const u = pendingLogin(); const r = await sendOtp(u.phone, 'login');
  try { sessionStorage.setItem(K('mfa'), JSON.stringify({ id: u.id, exp: Date.now() + OTP_TTL })); } catch {}
  return { phone: maskPh(u.phone), demoCode: r.demoCode };
}
export async function verifyLoginCode(code) {
  if (api.LIVE) { const r = await api.fn('login-verify', { code: String(code).replace(/\D/g, '') }, api.pendingToken()); api.promote(); return adopt(r.profile); }
  const u = pendingLogin();
  await checkOtp(u.phone, code, 'login');
  try { sessionStorage.removeItem(K('mfa')); } catch {}
  setSession(u.id); return publicUser(u);
}
// ---------- Account recovery by phone (OTP) ----------
// DEMO_OTP: no SMS provider is connected yet, so the code is shown on screen. When an SMS service is
// connected, set this to false and send the code from the server — never return it to the browser.
export const DEMO_OTP = !api.LIVE;
const OTP_TTL = 10 * 60 * 1000, OTP_TRIES = 5, OTP_LOCK = 15 * 60 * 1000, OTP_MAX_SENDS = 3, OTP_WINDOW = 15 * 60 * 1000;
const sha = async (t) => b64(await crypto.subtle.digest('SHA-256', enc.encode(t)));
const rnd6 = () => String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, '0');
const otpStore = () => read('otp', {});
async function sendOtp(phone, purpose) {
  const k = purpose + ':' + phoneKey(phone); const all = otpStore(); const r = all[k] || { sends: [], tries: 0, until: 0 };
  if (r.until > Date.now()) throw new Error('locked');
  r.sends = (r.sends || []).filter((t) => Date.now() - t < OTP_WINDOW);
  if (r.sends.length >= OTP_MAX_SENDS) throw new Error('tooMany');
  const code = rnd6(); const salt = b64(crypto.getRandomValues(new Uint8Array(12)));
  Object.assign(r, { salt, h: await sha(salt + code), exp: Date.now() + OTP_TTL, tries: 0 }); r.sends.push(Date.now());
  all[k] = r; write('otp', all);
  return DEMO_OTP ? { demoCode: code } : {};
}
async function checkOtp(phone, code, purpose, extraOk = true) {
  const k = purpose + ':' + phoneKey(phone); const all = otpStore(); const r = all[k];
  if (!r) throw new Error('expired');
  if (r.until > Date.now()) throw new Error('locked');
  if (!r.exp || r.exp < Date.now()) throw new Error('expired');
  const ok = safeEq(await sha(r.salt + String(code).replace(/\D/g, '')), r.h) && extraOk;
  if (!ok) { r.tries = (r.tries || 0) + 1; if (r.tries >= OTP_TRIES) { r.until = Date.now() + OTP_LOCK; r.h = ''; r.exp = 0; } all[k] = r; write('otp', all); throw new Error(r.until > Date.now() ? 'locked' : 'badCode'); }
  delete all[k]; write('otp', all); return true;
}
// Same answer whether or not the number is registered (no account enumeration).
export const requestReset = async (phone, host) => (api.LIVE ? (await api.fn('reset-send', { phone, captcha: await api.captcha(host) }), {}) : sendOtp(phone, 'reset'));
export async function verifyReset(phone, code) {
  if (api.LIVE) { const r = await api.fn('reset-verify', { phone, code: String(code).replace(/\D/g, '') }); return { token: r.ticket, username: r.username }; }
  const k = phoneKey(phone);
  const u = users().find((x) => x.phone && phoneKey(x.phone) === k && !x.blocked);
  await checkOtp(phone, code, 'reset', !!u);
  const token = b64(crypto.getRandomValues(new Uint8Array(24)));
  try { sessionStorage.setItem(K('rst'), JSON.stringify({ t: await sha(token), id: u.id, exp: Date.now() + OTP_TTL })); } catch {}
  const [nm, dom] = u.email.split('@'); return { token, username: `${nm.slice(0, 2)}${'•'.repeat(Math.min(6, Math.max(2, nm.length - 2)))}@${dom}` };
}
// Sign-up: check duplicates first, then prove the phone with a code before the account is created.
export function precheckSignup(email, phone) {
  if (api.LIVE) return;   // the server checks duplicates when it sends the code
  const l = users(); const e = String(email).toLowerCase().trim();
  if (l.some((u) => u.email === e)) throw new Error('exists');
  if (l.some((u) => u.phone && phoneKey(u.phone) === phoneKey(phone))) throw new Error('phoneExists');
}
export const requestSignupCode = async (phone, email, host) => (api.LIVE ? (await api.fn('signup-send', { phone, email, captcha: await api.captcha(host) }), {}) : sendOtp(phone, 'signup'));
export async function verifySignupCode(phone, code) {
  if (api.LIVE) { if (!/^\d{6}$/.test(String(code).trim())) throw new Error('badCode'); liveSu = { phone, code: String(code).trim() }; return true; }
  await checkOtp(phone, code, 'signup');
  try { sessionStorage.setItem(K('sv'), JSON.stringify({ p: await sha(phoneKey(phone)), exp: Date.now() + OTP_TTL })); } catch {}
  return true;
}
async function phoneVerified(phone) {
  try { const r = JSON.parse(sessionStorage.getItem(K('sv')) || 'null'); return !!r && r.exp > Date.now() && safeEq(r.p, await sha(phoneKey(phone))); } catch { return false; }
}
async function takeReset(token) {
  let r = null; try { r = JSON.parse(sessionStorage.getItem(K('rst')) || 'null'); } catch {}
  if (!r || r.exp < Date.now() || !safeEq(await sha(token), r.t)) throw new Error('expired');
  return r;
}
export async function finishReset(token, newPw) {
  if (api.LIVE) { const r = await api.fn('reset-finish', { ticket: token, ...(newPw ? { password: newPw } : {}) }); api.promote(r.session); return adopt(r.profile); }
  const r = await takeReset(token); const l = users(); const u = l.find((x) => x.id === r.id); if (!u || u.blocked) throw new Error('expired');
  if (newPw) { Object.assign(u, await hashPw(newPw), { mustChange: false }); saveUsers(l); }
  const lock = read('lock', {}); delete lock[u.email]; delete lock[phoneKey(u.phone)]; write('lock', lock);
  try { sessionStorage.removeItem(K('rst')); } catch {}
  setSession(u.id); return publicUser(u);
}
// ---------- Password reset by e-mail (link with a one-time token, valid 30 minutes) ----------
// DEMO_OTP also covers e-mail: until a mail service is connected the link is shown on screen instead of being sent.
export async function requestEmailReset(email) {
  if (api.LIVE) throw new Error('server');   // e-mail reset needs a mail service; the site offers SMS recovery instead
  const e = String(email || '').toLowerCase().trim(); const u = users().find((x) => x.email === e && !x.blocked);
  const token = b64(crypto.getRandomValues(new Uint8Array(24))).replace(/[+/=]/g, (c) => ({ '+': '-', '/': '_', '=': '' }[c]));
  const all = read('emrst', {}); for (const k of Object.keys(all)) if (all[k].exp < Date.now()) delete all[k];
  all[await sha(token)] = { id: u?.id || null, exp: Date.now() + 30 * 60 * 1000 }; write('emrst', all);
  return DEMO_OTP ? { demoLink: `#/reset/${token}` } : {};   // same answer whether or not the e-mail exists
}
export async function emailResetValid(token) { const r = read('emrst', {})[await sha(String(token || ''))]; return !!(r && r.id && r.exp > Date.now()); }
export async function finishEmailReset(token, newPw) {
  const all = read('emrst', {}); const k = await sha(String(token || '')); const r = all[k];
  if (!r || !r.id || r.exp < Date.now()) throw new Error('expired');
  const l = users(); const u = l.find((x) => x.id === r.id); if (!u || u.blocked) throw new Error('expired');
  Object.assign(u, await hashPw(newPw), { mustChange: false }); saveUsers(l);
  delete all[k]; write('emrst', all);
  const lock = read('lock', {}); delete lock[u.email]; delete lock[phoneKey(u.phone)]; write('lock', lock);
  setSession(u.id); return publicUser(u);
}
export async function changePassword(id, pw) {
  const l = users(); const u = l.find((x) => x.id === id); if (!u) return;
  Object.assign(u, await hashPw(pw), { mustChange: false }); saveUsers(l);
}
const SESSION_TTL = 8 * 3600 * 1000;
function setSession(id) { try { sessionStorage.setItem(K('sess'), JSON.stringify({ id, exp: Date.now() + SESSION_TTL })); } catch {} }
export function logout() { try { sessionStorage.removeItem(K('sess')); sessionStorage.removeItem(K('mfa')); } catch {} if (api.LIVE) api.signOut(); }
export function me() {
  if (api.LIVE && !api.hasSession()) return null;
  try {
    const s = JSON.parse(sessionStorage.getItem(K('sess')) || 'null');
    if (!s || s.exp < Date.now()) return null;
    const u = users().find((x) => x.id === s.id);
    return u && !u.blocked ? publicUser(u) : null;
  } catch { return null; }
}
export const can = (role) => { const u = me(); if (!u) return false; if (u.role === 'admin') return true; return Array.isArray(role) ? role.includes(u.role) : u.role === role; };
export function updateUser(id, patch) {
  const l = users(); const u = l.find((x) => x.id === id); if (!u) return;
  const allowed = ['name', 'phone', 'role', 'blocked', 'wsRequest', 'club', 'biz', 'vat', 'note', 'newsletter'];
  if (patch.email) { const e = String(patch.email).toLowerCase().trim(); if (!l.some((x) => x.email === e && x.id !== id)) u.email = e; }
  for (const k of allowed) if (k in patch) u[k] = patch[k];
  if (patch.role && !ROLES.includes(patch.role)) u.role = 'customer';
  saveUsers(l);
}
export async function addStaff({ name, email, phone, role, password }) {
  const l = users(); email = email.toLowerCase().trim();
  if (l.some((u) => u.email === email)) throw new Error('exists');
  if (!STAFF_ROLES.includes(role)) throw new Error('role');
  const { salt, hash } = await hashPw(password);
  l.push({ id: uid('u_'), name, email, phone, role, club: false, blocked: false, mustChange: false, createdAt: Date.now(), salt, hash }); saveUsers(l);
}
export async function setPassword(id, pw) { const l = users(); const u = l.find((x) => x.id === id); if (!u) return; Object.assign(u, await hashPw(pw), { mustChange: false }); saveUsers(l); }
export const deleteUser = (id) => saveUsers(users().filter((u) => u.id !== id));

// ---------- Newsletter / club signups ----------
export function joinClub(email) { const l = read('club', []); if (!l.includes(email)) l.push(email); write('club', l); }
export const clubList = () => read('club', []);

// ---------- Cart ----------
export const cart = () => read('cart', []);
export const saveCart = (c) => { write('cart', c); document.dispatchEvent(new CustomEvent('cart')); };
// 5 litre oils belong to wholesale accounts: a regular shopper sees the size but is sent to open a wholesale account.
export const wsOnly = (p, s) => !!p && p.cat === 'oils' && !p.picks && /^5\s*ליטר/.test(typeof s === 'string' ? s : s?.label || '');
export function addToCart(pid, size, qty = 1, opt = '') {
  if (wsOnly(product(pid), size)) return false;   // 5 L goes through the wholesale page
  const c = cart(); const l = c.find((x) => x.pid === pid && x.size === size && (x.opt || '') === opt);
  l ? (l.qty = Math.min(99, l.qty + qty)) : c.push({ pid, size, qty, opt });
  saveCart(c);
}
// Discounts belong to the club: a size with a before-sale ("was") price costs that regular price to guests
// and the sale price to signed-in members. Wholesale accounts keep their own prices.
export const isBiz = (u = me()) => !!u && BIZ_ROLES.includes(u.role);
export const isMember = (u = me()) => !!u && !isBiz(u);
export const clubPrice = (p, s = p?.sizes?.[0]) => (p && s && s.label === p.sizes[0]?.label && s.price > 0 && p.was > s.price ? s.price : 0);
export function sizePrice(p, s, user = me()) {
  if (!s) return 0;
  return clubPrice(p, s) && !isMember(user) ? p.was : s.price;
}
export function priceOf(p, sizeLabel, user = me()) {
  const s = p.sizes.find((x) => x.label === sizeLabel) || p.sizes[0];
  return sizePrice(p, s, user);
}
// Club points: earn 1 point per ₪1 paid; every 100 points = ₪10 off (max 50% of the order).
export const POINT_VALUE = 0.1;
export const pointsOf = (u = me()) => (u ? Math.max(0, Math.floor(users().find((x) => x.id === u.id)?.points || 0)) : 0);
// Live: the shop keeps the points and the first-order discount; this browser only shows them.
let perksAt = 0;
export const perksStale = () => api.LIVE && !!me() && Date.now() - perksAt >= 60_000;
export async function syncPerks(force = false) {
  const u = me(); if (!api.LIVE || !u || (!force && Date.now() - perksAt < 60_000)) return false;
  perksAt = Date.now();
  const r = await api.myPerks(); if (!r) return false;
  const l = users(); const x = l.find((y) => y.id === u.id); if (!x) return false;
  const changed = x.points !== r.points || x.firstOrderDiscount !== !r.first_order_used;
  x.points = r.points || 0; x.firstOrderDiscount = !r.first_order_used; saveUsers(l);
  return changed;
}
let usePts = false;
export const setUsePoints = (v) => { usePts = !!v; };
export const usingPoints = () => usePts;
export function cartTotals(user = me()) {
  const lines = cart().map((l) => { const p = product(l.pid); return p ? { ...l, p, price: priceOf(p, l.size, user) } : null; }).filter(Boolean);
  const subtotal = lines.reduce((a, l) => a + l.price * l.qty, 0);
  // What a guest would save on this bag by joining the club (club prices on sale items).
  const clubSave = isMember(user) ? 0 : lines.reduce((a, l) => { const s = l.p.sizes.find((x) => x.label === l.size); const c = clubPrice(l.p, s); return a + (c ? (l.price - c) * l.qty : 0); }, 0);
  const discount = isMember(user) && user.firstOrderDiscount ? Math.round(subtotal * 0.15) : 0;
  const avail = isMember(user) ? pointsOf(user) : 0;
  const maxRedeem = Math.floor(((subtotal - discount) * 0.5) / (POINT_VALUE * 100)) * 100;
  const pointsUsed = usePts ? Math.min(Math.floor(avail / 100) * 100, maxRedeem) : 0;
  const pointsOff = Math.round(pointsUsed * POINT_VALUE);
  const net = subtotal - discount - pointsOff;
  const shipping = !lines.length || net >= FREE_SHIP ? 0 : SHIP_COST;
  return { lines, subtotal, clubSave, discount, pointsAvail: avail, pointsUsed, pointsOff, shipping, total: net + shipping };
}

// ---------- Orders ----------
// 'awaiting': a business order waiting for the owner's approval (and payment by link, transfer or cash).
export const STATUSES = ['awaiting', 'new', 'processing', 'ready', 'shipped', 'delivered', 'cancelled'];
let liveOrders = [], ordersAt = 0, ordersBusy = null;
export const orders = () => (api.LIVE ? liveOrders : read('orders', []));
// Server rows → the shape the back office and the account pages use. Cost prices come from the catalog (staff only).
const fromRow = (r) => ({
  id: r.id, num: r.num, date: Date.parse(r.created_at), status: r.status, payment: r.payment, userId: r.user_id, courierId: r.courier_id || '', customer: r.customer || {},
  items: (r.items || []).map((it) => ({ ...it, name: typeof it.name === 'string' ? { he: it.name, en: it.name } : it.name, cost: (product(it.pid)?.sizes.find((s) => s.label === it.size) || {}).cost || 0 })),
  subtotal: +r.subtotal, discount: +r.discount, pointsUsed: r.points_used, pointsOff: +r.points_off, shipping: +r.shipping, total: +r.total, history: r.history || [], payRef: r.pay_ref || '',
  channel: r.channel || 'retail', payMethod: r.pay_method || '', quoteId: r.quote_id || null,
});
export const ordersStale = () => api.LIVE && !!me() && Date.now() - ordersAt > 30_000;
export function syncOrders() {
  if (!api.LIVE) return Promise.resolve();
  return (ordersBusy ||= api.ordersList().then((l) => { liveOrders = (l || []).map(fromRow); }).catch(liveFail).finally(() => { ordersAt = Date.now(); ordersBusy = null; }));
}
// Live checkout: the shop server prices the bag again and opens a Cardcom payment page for that amount.
export async function payOrder(customer) {
  const tt = cartTotals(me());
  if (!tt.lines.length) throw new Error('empty');
  const r = await api.shop('pay', { cart: cart().map(({ pid, size, qty, opt }) => ({ pid, size, qty, opt: opt || '' })), customer, usePoints: usePts, expect: tt.total });
  try { sessionStorage.setItem(K('paying'), JSON.stringify({ id: r.id, key: r.key, at: Date.now() })); } catch {}
  return r;
}
// The order this tab last sent to Cardcom (used if the return address lost its details).
export function pendingPay() { try { const p = JSON.parse(sessionStorage.getItem(K('paying')) || 'null'); return p && Date.now() - p.at < 86400_000 ? { id: p.id, key: p.key, failed: false } : null; } catch { return null; } }
// Back from Cardcom: ask how the payment ended. A paid order empties the bag.
export async function payStatus(id, key) {
  const r = await api.shop('status', { id, key, check: true });
  const o = r.order && { ...fromRow({ ...r.order, user_id: null, history: [] }) };
  if (o?.payment === 'paid') { saveCart([]); usePts = false; perksAt = 0; ordersAt = 0; try { sessionStorage.removeItem(K('paying')); } catch {} }
  return o;
}
const saveOrders = (l) => write('orders', l);
export function placeOrder(customer) {
  const u = me(); const tt = cartTotals(u);
  if (!tt.lines.length) throw new Error('empty');
  const l = orders();
  const num = 1000 + l.length + 1;
  const o = {
    id: uid('o_'), num, date: Date.now(), status: 'new', payment: 'pending', userId: u?.id || null, customer,
    items: tt.lines.map((x) => ({ pid: x.pid, name: x.p.name, size: x.size, opt: x.opt || '', qty: x.qty, price: x.price, cost: (x.p.sizes.find((s) => s.label === x.size) || {}).cost || 0 })),
    subtotal: tt.subtotal, discount: tt.discount, pointsUsed: tt.pointsUsed, pointsOff: tt.pointsOff, shipping: tt.shipping, total: tt.total, history: [{ s: 'new', at: Date.now() }],
  };
  l.unshift(o); saveOrders(l);
  if (u) { const all = users(); const x = all.find((y) => y.id === u.id); if (x) { if (tt.discount) x.firstOrderDiscount = false; x.points = Math.max(0, (x.points || 0) - tt.pointsUsed) + (isBiz(x) ? 0 : Math.floor(tt.total - tt.shipping)); saveUsers(all); } }
  usePts = false;
  saveCart([]);
  const notes = read('notify', []); notes.unshift({ id: o.id, num, at: Date.now(), read: false }); write('notify', notes.slice(0, 100));
  return o;
}
export function setOrderStatus(id, status, by) {
  if (!STATUSES.includes(status)) return;
  const l = orders(); const o = l.find((x) => x.id === id); if (!o) return;
  o.status = status; o.history.push({ s: status, at: Date.now(), by: by || '' });
  if (api.LIVE) { api.patchOrder(id, { status, history: o.history }).catch(liveFail); return; }
  saveOrders(l);
}
export function assignCourier(id, courierId) {
  const l = orders(); const o = l.find((x) => x.id === id); if (!o) return;
  o.courierId = courierId;
  if (api.LIVE) { api.patchOrder(id, { courier_id: courierId || null }).catch(liveFail); return; }
  saveOrders(l);
}
// ---------- Business: prices, quote requests and orders that wait for approval ----------
// Shop accounts pay the shop price, wholesale accounts the wholesale price. A missing price means "on request".
export const bizPrice = (s, role) => +(role === 'shop' ? s?.shop : s?.wholesale) || 0;
// "10+1": for every 10 bought, 1 more free (same rule as the server).
export function dealFree(deal, qty) { const m = /^\s*(\d{1,3})\s*\+\s*(\d{1,3})\s*$/.exec(String(deal ?? '')); return m && +m[1] >= 1 ? Math.floor(qty / +m[1]) * +m[2] : 0; }
export const bizMin = (p) => Math.max(1, Math.floor(+p?.min || 1));
export const bizCarton = (p, role) => (role === 'shop' && +p?.carton > 1 ? Math.floor(+p.carton) : 1);
// Price a business list the way the server will (null = some line has no price yet, so it goes as a quote).
export function bizTotals(items, role) {
  const lines = []; let missing = 0;
  for (const it of items) {
    const p = product(it.pid); const s = p?.sizes.find((x) => x.label === it.size) || (!it.size && p?.sizes.length === 1 ? p.sizes[0] : null);
    const price = s ? bizPrice(s, role) : 0; if (!(price > 0)) missing++;
    lines.push({ ...it, p, price });
    const free = p && price > 0 ? dealFree(p.deal, it.qty) : 0;
    if (free) lines.push({ ...it, p, opt: `מבצע ${p.deal}`, qty: free, price: 0, free: true });
  }
  const total = Math.round(lines.reduce((a, l) => a + l.price * l.qty, 0) * 100) / 100;
  return { lines, total, missing };
}
export const QUOTE_STATUSES = ['new', 'contacted', 'offer', 'won', 'lost'];
let liveQuotes = [], quotesAt = 0, quotesBusy = null;
const fromQuote = (r) => ({ id: r.id, num: r.num, date: Date.parse(r.created_at), kind: r.kind, userId: r.user_id, customer: r.customer || {}, items: r.items || [], status: r.status,
  offer: r.offer || null, offerTotal: r.offer_total == null ? null : +r.offer_total, offerSentAt: r.offer_sent_at ? Date.parse(r.offer_sent_at) : 0,
  followUntil: r.follow_until ? Date.parse(r.follow_until) : 0, contactedAt: r.contacted_at ? Date.parse(r.contacted_at) : 0, note: r.note || '', history: r.history || [] });
export const quotes = () => (api.LIVE ? liveQuotes : read('quotes', []));
export const quotesStale = () => api.LIVE && !!me() && Date.now() - quotesAt > 30_000;
export function syncQuotes() {
  if (!api.LIVE || !me()) return Promise.resolve();
  return (quotesBusy ||= api.quotesList().then((l) => { liveQuotes = (l || []).map(fromQuote); }).catch(liveFail).finally(() => { quotesAt = Date.now(); quotesBusy = null; }));
}
// A visitor's quote request: saved for the back office (server or this preview), then offered to WhatsApp too.
export async function sendQuote(kind, customer, items) {
  const list = items.map(({ pid, size, opt, qty }) => ({ pid, size: size || '', opt: opt || '', qty }));
  if (api.LIVE) return api.shop('quote', { kind, customer, items: list });
  const l = read('quotes', []); const num = 5001 + l.length; const u = me();
  const at = Date.now(); const recent = l.filter((q) => at - q.date < 600_000 && q.customer.phone === customer.phone).length;
  if (recent >= 4) throw new Error('tooMany');
  l.unshift({ id: uid('q_'), num, date: at, kind, userId: u?.id || null, customer, items: list.map((i) => ({ ...i, name: product(i.pid)?.name || { he: i.pid, en: i.pid } })), status: 'new', offer: null, offerTotal: null, offerSentAt: 0, followUntil: 0, contactedAt: 0, note: '', history: [{ s: 'new', at }] });
  write('quotes', l.slice(0, 500)); return { num };
}
// The owner works a quote: status, offer lines, follow-up and notes.
export function patchQuote(id, patch) {
  const l = quotes(); const q = l.find((x) => x.id === id); if (!q) return null;
  Object.assign(q, patch);
  if (patch.status) q.history = [...(q.history || []), { s: patch.status, at: Date.now(), by: me()?.name || '' }];
  if (api.LIVE) {
    const row = {}; const map = { status: 'status', offer: 'offer', offerTotal: 'offer_total', note: 'note' };
    for (const [k, c] of Object.entries(map)) if (k in patch) row[c] = patch[k];
    for (const [k, c] of [['offerSentAt', 'offer_sent_at'], ['followUntil', 'follow_until'], ['contactedAt', 'contacted_at']]) if (k in patch) row[c] = patch[k] ? new Date(patch[k]).toISOString() : null;
    if (patch.status) row.history = q.history;
    api.patchQuote(id, row).catch(liveFail);
  } else write('quotes', l);
  return q;
}
// Offers sent and not answered: remind once a day for a week, until "I made contact".
export const followUps = (now = Date.now()) => quotes().filter((q) => q.status === 'offer' && q.followUntil > now && (!q.contactedAt || q.contactedAt < q.offerSentAt));
// A signed-in shop / wholesale account sends an order at its prices: no payment now, it waits for the owner's approval.
export async function placeBizOrder(items, customer, expect) {
  const u = me(); if (!isBiz(u)) throw new Error('denied');
  const cart = items.map(({ pid, size, opt, qty }) => ({ pid, size, opt: opt || '', qty }));
  if (api.LIVE) { const r = await api.shop('biz-order', { cart, customer, expect }); ordersAt = 0; return r; }
  const t = bizTotals(items, u.role); if (t.missing) throw new Error('noPrice');
  if (expect !== undefined && Math.abs(expect - t.total) > 0.009) throw new Error('changed');
  const l = orders(); const num = 1000 + l.length + 1; const at = Date.now();
  const o = { id: uid('o_'), num, date: at, status: 'awaiting', payment: 'pending', channel: u.role, payMethod: '', userId: u.id, customer,
    items: t.lines.map((x) => ({ pid: x.pid, name: x.p.name, size: x.size, opt: x.opt || '', qty: x.qty, price: x.price, cost: (x.p.sizes.find((s) => s.label === x.size) || {}).cost || 0, ...(x.free ? { free: true } : {}) })),
    subtotal: t.total, discount: 0, pointsUsed: 0, pointsOff: 0, shipping: 0, total: t.total, history: [{ s: 'awaiting', at }] };
  l.unshift(o); saveOrders(l);
  const notes = read('notify', []); notes.unshift({ id: o.id, num, at, read: false }); write('notify', notes.slice(0, 100));
  return { id: o.id, num, total: t.total };
}
// The owner edits a business order before approving it (lines, quantities, prices, delivery fee).
export async function editBizOrder(id, items, shipping = 0) {
  const l = orders(); const o = l.find((x) => x.id === id); if (!o || o.channel === 'retail' || o.payment === 'paid') throw new Error('denied');
  const clean = items.filter((i) => i.qty > 0).slice(0, 120).map((i) => ({ pid: i.pid, name: i.name, size: i.size, opt: i.opt || '', qty: Math.min(9999, Math.floor(i.qty)), price: Math.max(0, Math.round(+i.price * 100) / 100), ...(i.free ? { free: true } : {}) }));
  if (!clean.length) throw new Error('empty');
  const subtotal = Math.round(clean.reduce((a, i) => a + i.price * i.qty, 0) * 100) / 100; const ship = Math.max(0, Math.round(+shipping * 100) / 100);
  if (!(subtotal + ship > 0)) throw new Error('total');
  Object.assign(o, { items: clean.map((i) => ({ ...i, cost: (product(i.pid)?.sizes.find((s) => s.label === i.size) || {}).cost || 0 })), subtotal, shipping: ship, total: subtotal + ship });
  if (api.LIVE) await api.patchOrder(id, { items: clean, subtotal, shipping: ship, total: subtotal + ship });
  else saveOrders(l);
  return o;
}
// Paid by bank transfer or cash (no cheques): the owner marks it by hand.
export async function markPaid(id, method) {
  if (!['transfer', 'cash'].includes(method)) return;
  const l = orders(); const o = l.find((x) => x.id === id); if (!o || o.channel === 'retail') return;
  o.payment = 'paid'; o.payMethod = method; o.history = [...(o.history || []), { s: 'paid', at: Date.now(), by: me()?.name || '' }];
  if (api.LIVE) await api.patchOrder(id, { payment: 'paid', pay_method: method, history: o.history }); else saveOrders(l);
}
export async function payLink(id) {
  if (!api.LIVE) return { url: '', demo: true };
  const r = await api.shop('pay-link', { id }); const o = orders().find((x) => x.id === id); if (o) o.payMethod = 'link'; return r;
}
// Business accounts: the owner opens one by hand (also from the tablet), or turns a private customer into one.
export async function createBizUser(d) {
  if (api.LIVE) { const r = await api.shop('staff-user', d); bizAt = 0; return r; }
  const l = users(); const email = String(d.email || '').toLowerCase().trim();
  if (l.some((u) => u.email === email)) throw new Error('exists');
  if (l.some((u) => u.phone && phoneKey(u.phone) === phoneKey(d.phone))) throw new Error('phoneExists');
  const { salt, hash } = await hashPw(d.password);
  const u = { id: uid('u_'), name: d.name, email, phone: d.phone, role: d.role, biz: d.biz || '', vat: d.vat || '', club: false, blocked: false, phoneVerified: true, firstOrderDiscount: false, createdAt: Date.now(), salt, hash };
  l.push(u); saveUsers(l);
  const qs = read('quotes', []); qs.forEach((q) => { if (!q.userId && phoneKey(q.customer.phone) === phoneKey(d.phone)) q.userId = u.id; }); write('quotes', qs);
  return { id: u.id };
}
export async function setBizRole(id, role, biz, vat) {
  if (api.LIVE) { await api.shop('staff-role', { user: id, role, ...(biz !== undefined ? { biz } : {}), ...(vat !== undefined ? { vat } : {}) }); bizAt = 0; }
  updateUser(id, { role, wsRequest: false, ...(biz !== undefined ? { biz } : {}), ...(vat !== undefined ? { vat } : {}) });
}
let bizAt = 0, bizList = [];
export async function bizAccounts() {
  if (!api.LIVE) return users().filter((u) => BIZ_ROLES.includes(u.role)).map(publicUser);
  if (Date.now() - bizAt > 30_000) { const r = await api.shop('staff-accounts'); bizList = (r.accounts || []).map((a) => ({ id: a.id, name: a.name, email: a.email, phone: a.phone, role: a.role, biz: a.biz || '', vat: a.vat_id || '', createdAt: Date.parse(a.created_at) })); bizAt = Date.now(); }
  return bizList;
}
export const myQuotes = () => { const u = me(); return u ? quotes().filter((q) => q.userId === u.id) : []; };

// Live: every paid order is a notification; "read" is remembered on this device.
export const notifications = () => (api.LIVE ? liveOrders.slice(0, 100).map((o) => ({ id: o.id, num: o.num, at: o.date, read: o.date <= read('notesSeen', 0) })) : read('notify', []));
export const markNotesRead = () => (api.LIVE ? write('notesSeen', Date.now()) : write('notify', notifications().map((n) => ({ ...n, read: true }))));

// ---------- Demo seed (preview only) ----------
// Keep the simulated year "live": move all demo timestamps forward so the latest demo order is always recent.
function shiftDemo() {
  const os = orders(); const demo = os.filter((o) => o.demo); if (!demo.length) return;
  const anchor = read('seededAt', 0) || Math.max(...demo.map((o) => o.date));
  const delta = Date.now() - anchor; if (delta < 30 * 60 * 1000) return;
  for (const o of demo) { o.date += delta; o.history = (o.history || []).map((h) => ({ ...h, at: h.at + delta })); }
  saveOrders(os.sort((a, b) => b.date - a.date));
  const us = users(); us.forEach((u) => { if (u.demo) u.createdAt += delta; }); saveUsers(us);
  write('notify', notifications().map((n) => ({ ...n, at: n.at + delta })));
  write('seededAt', Date.now());
}
export async function seedDemo() {
  if (api.LIVE) return;   // the demo store is only for the preview without a server
  if (read('seeded', false)) { shiftDemo(); if (!read('bizSeeded', false)) await seedBiz(Math.max(1000, ...orders().map((o) => o.num || 0)), Date.now()); return; }
  // Demo staff for the client preview — simple usernames, password 1234.
  const staff = [
    ['מנהל', 'admin', 'admin'],
    ['אחראי הזמנות', 'orders', 'orders'],
    ['אחראי מוצרים', 'products', 'products'],
    ['שליח', 'courier', 'courier'],
  ];
  const l = users().filter((u) => !STAFF_ROLES.includes(u.role));
  for (const [name, email, role] of staff) {
    const { salt, hash } = await hashPw('1234');
    l.push({ id: uid('u_'), name, email, phone: '0523233310', role, club: false, blocked: false, mustChange: false, createdAt: Date.now(), salt, hash });
  }

  saveUsers(l);
  // A simulated first year of trading (deterministic, so every viewer sees the same store).
  let seed = 20251028;
  const rnd = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const weighted = (a) => { const tot = a.reduce((x, y) => x + y.w, 0); let r = rnd() * tot; for (const x of a) if ((r -= x.w) < 0) return x; return a[0]; };
  const now = new Date(); const DAY = 864e5;
  const first = ['דנה', 'יוסי', 'מיכל', 'אבי', 'רונית', 'עומר', 'נועה', 'איתי', 'שירה', 'אלון', 'הילה', 'רועי', 'מורן', 'גיל', 'ליאת', 'עידו', 'קרן', 'משה', 'אורית', 'דניאל', 'יעל', 'אריאל', 'סיון', 'נדב', 'טל', 'אסף', 'רחל', 'שמעון', 'אפרת', 'יונתן', 'חן', 'ברק', 'ענבל', 'אליהו', 'מאיה', 'שלומי'];
  const last = ['כהן', 'לוי', 'מזרחי', 'פרץ', 'ביטון', 'דהן', 'אברהם', 'פרידמן', 'שלום', 'אזולאי', 'יוסף', 'חדד', 'גבאי', 'עמר', 'אוחיון', 'בן דוד', 'קליין', 'רוזן', 'שפירא', 'אלמוג', 'נחום', 'סויסה', 'טל', 'ברגר'];
  const cities = [['תל אביב', 14], ['רמת גן', 7], ['ראשון לציון', 8], ['חולון', 6], ['פתח תקווה', 7], ['הרצליה', 5], ['נתניה', 6], ['ירושלים', 8], ['חיפה', 6], ['באר שבע', 4], ['רעננה', 4], ['מודיעין', 4], ['אשדוד', 5], ['כפר סבא', 4], ['בת ים', 3], ['רחובות', 4]].map(([c, w]) => ({ c, w }));
  const streets = ['הרצל', 'ויצמן', 'ז׳בוטינסקי', 'בן גוריון', 'רוטשילד', 'העצמאות', 'הנביאים', 'סוקולוב', 'אחד העם', 'ביאליק', 'הגפן', 'התאנה', 'הדקל', 'ההגנה', 'יגאל אלון', 'אבן גבירול'];
  const biz = ['מלון בוטיק הים', 'קליניקת אסתטיקה גלואו', 'משרדי עו״ד לוינסון', 'ספא אורן', 'חנות עיצוב Nordic', 'אולם אירועים גני הדר', 'משרדי הייטק Pixelo', 'מספרת סטודיו 54'];
  const courier = l.find((u) => u.role === 'courier');
  // Customers who joined over the year (preview accounts — no password, cannot sign in).
  const cust = [];
  for (let i = 0; i < 230; i++) {
    const daysAgo = Math.floor(Math.pow(rnd(), 0.75) * 360);
    const f = pick(first), ln = pick(last), ws = i < biz.length;
    cust.push({ id: 'u_demo' + i, name: ws ? biz[i] : `${f} ${ln}`, email: `client${i + 1}@example.com`, phone: '05' + String(Math.floor(20000000 + rnd() * 79999999)),
      role: ws ? 'wholesale' : 'customer', biz: ws ? biz[i] : '', wsRequest: !ws && i < biz.length + 3, club: true, newsletter: rnd() > .35, blocked: false,
      firstOrderDiscount: false, createdAt: +now - daysAgo * DAY - Math.floor(rnd() * DAY), salt: '', hash: '', demo: true, city: weighted(cities).c });
  }
  saveUsers([...l, ...cust]);
  write('club', Array.from({ length: 140 }, (_, i) => `subscriber${i + 1}@example.com`));
  // Product popularity
  const prods = products().filter((p) => !p.quote && p.sizes[0].price);
  const pop = { 'say-150': 9, 'say-car': 8, 'say-100': 6, 'say-room-office': 6, 'say-300': 3, 'kit-14': 10, 'kit-4': 7, 'oil-king-david': 6, 'oil-luxury-hotel': 6, 'oil-white-tea': 6, 'oil-hilton': 5, 'oil-royal-beach': 5, 'oil-bleu-chanel': 5, 'oil-pure-vanilla': 4, 'oil-sea-breeze': 4, 'oil-tom-ford': 4, 'oil-dior-sauvage': 4, 'oil-zara': 3 };
  const pool = prods.map((p) => ({ p, w: pop[p.id] || (p.cat === 'oils' ? 1.6 : 2) }));
  const oilSizes = (ws) => (ws ? [{ i: 4, w: 3 }, { i: 5, w: 4 }, { i: 6, w: 2 }] : [{ i: 0, w: 1 }, { i: 1, w: 2 }, { i: 2, w: 6 }, { i: 3, w: 4 }, { i: 4, w: 2 }, { i: 5, w: 1 }]);
  const oilNames = prods.filter((p) => p.cat === 'oils' && !p.picks).map((p) => p.name.he);
  const ol = []; let num = 1000;
  for (let m = 11; m >= 0; m--) {
    const mDate = new Date(now.getFullYear(), now.getMonth() - m, 1);
    const month = mDate.getMonth();
    const season = { 10: 1.3, 11: 1.5, 0: .85, 1: .95, 8: 1.05, 9: 1.15, 3: 1.15 }[month] || 1; // Nov–Dec gifting, Tishrei holidays, Pesach
    const count = Math.round((30 + (11 - m) * 9) * season * (0.9 + rnd() * .2));
    const daysIn = new Date(mDate.getFullYear(), month + 1, 0).getDate();
    for (let i = 0; i < count; i++) {
      const d = new Date(mDate.getFullYear(), month, 1 + Math.floor(rnd() * daysIn), 8 + Math.floor(rnd() * 15), Math.floor(rnd() * 60));
      if (d > now) continue;
      const eligible = cust.filter((c) => c.createdAt <= +d);
      const c = eligible.length && rnd() > .3 ? pick(eligible) : null;
      const ws = c?.role === 'wholesale';
      const items = [];
      const nItems = ws ? 2 + Math.floor(rnd() * 4) : 1 + Math.floor(rnd() * rnd() * 4);
      for (let k = 0; k < nItems; k++) {
        const p = weighted(pool).p;
        const si = p.cat === 'oils' && !p.picks ? weighted(oilSizes(ws)).i : 0;
        const s = p.sizes[Math.min(si, p.sizes.length - 1)];
        let opt = '';
        if (p.options?.length) opt = pick(p.options[0].values).he;
        if (p.picks) opt = rnd() > .3 ? Array.from({ length: p.picks }, () => pick(oilNames)).filter((v, j, a) => a.indexOf(v) === j).join(', ') : 'הפתיעו אותי';
        const qty = ws ? 2 + Math.floor(rnd() * 6) : rnd() > .85 ? 2 : 1;
        const price = ws && s.wholesale ? s.wholesale : s.price;
        const ex = items.find((x) => x.pid === p.id && x.size === s.label && x.opt === opt);
        ex ? (ex.qty += qty) : items.push({ pid: p.id, name: p.name, size: s.label, opt, qty, price, cost: s.cost || 0 });
      }
      const subtotal = items.reduce((a, x) => a + x.price * x.qty, 0);
      const discount = c && !ws && Math.abs(+d - c.createdAt) < 3 * DAY ? Math.round(subtotal * .1) : 0;
      const shipping = subtotal - discount >= FREE_SHIP ? 0 : SHIP_COST;
      const age = now - d;
      const status = age < .6 * DAY ? 'new' : age < 1.5 * DAY ? 'processing' : age < 2.5 * DAY ? 'ready' : age < 3.5 * DAY ? 'shipped' : rnd() > .03 ? 'delivered' : 'cancelled';
      const hist = [{ s: 'new', at: +d }];
      const steps = ['processing', 'ready', 'shipped', 'delivered'];
      for (let k = 0; k < steps.indexOf(status) + 1; k++) hist.push({ s: steps[k], at: +d + (k + 1) * (0.5 + rnd()) * DAY * .8 });
      if (status === 'cancelled') hist.push({ s: 'cancelled', at: +d + DAY * rnd() });
      const name = c ? c.name : `${pick(first)} ${pick(last)}`;
      ol.push({ id: uid('o_'), num: 0, date: +d, status, payment: status === 'cancelled' ? 'refunded' : 'paid', userId: c?.id || null, courierId: courier?.id,
        customer: { name, phone: c?.phone || '05' + String(Math.floor(20000000 + rnd() * 79999999)), email: c?.email || `guest${num}@example.com`, city: c?.city || weighted(cities).c,
          street: `${pick(streets)} ${1 + Math.floor(rnd() * 140)}`, apt: rnd() > .5 ? `דירה ${1 + Math.floor(rnd() * 30)}` : '', notes: rnd() > .85 ? pick(['להשאיר ליד הדלת', 'להתקשר לפני הגעה', 'קומה 3 ללא מעלית', 'מתנה — בלי חשבונית בחבילה']) : '' },
        items, subtotal, discount, shipping, total: subtotal - discount + shipping, history: hist, demo: true });
    }
  }
  ol.sort((a, b) => a.date - b.date).forEach((o) => (o.num = ++num));
  saveOrders(ol.reverse());
  write('notify', ol.filter((o) => o.status === 'new').map((o) => ({ id: o.id, num: o.num, at: o.date, read: false })));
  await seedBiz(num, +now);
  // Stock levels that reflect a year of sales
  const sold = {}; ol.forEach((o) => o.items.forEach((it) => (sold[it.pid] = (sold[it.pid] || 0) + it.qty)));
  write('products', products().map((p) => (p.quote ? p : { ...p, stock: Math.max(0, Math.round((p.cat === 'diffusers' ? 60 : 140) - (sold[p.id] || 0) * .18 + rnd() * 20)) })));
  write('seeded', true); write('seededAt', Date.now());
}
// Preview only: quote requests from the business pages and orders from business accounts waiting for approval.
async function seedBiz(lastNum, now) {
  write('bizSeeded', true);
  // Demo business accounts (password 1234): they see their own prices and order without paying.
  const ul = users().filter((u) => u.id !== 'u_shop' && u.id !== 'u_ws');
  for (const [id, name, email, role, bizName, vat, phone] of [['u_shop', 'רון אלמוג', 'shop', 'shop', 'בית הריח — חנות עיצוב', '515151515', '0521112233'], ['u_ws', 'אבי מזרחי', 'wholesale', 'wholesale', 'מזרחי הפצות בע״מ', '516161616', '0523334455']]) {
    const { salt, hash } = await hashPw('1234');
    ul.push({ id, name, email, phone, role, biz: bizName, vat, club: false, blocked: false, phoneVerified: true, firstOrderDiscount: false, createdAt: now - 20 * 864e5, salt, hash, demo: true });
  }
  saveUsers(ul);
  const H = 36e5; const line = (pid, size, qty) => { const p = product(pid); const s = p?.sizes.find((z) => z.label === size) || p?.sizes[0]; return p && s ? { pid, size: s.label, opt: '', qty, name: p.name, s } : null; };
  const cust = (company, vat, name, phone, email, city, delivery = 'ship', contact = 'whatsapp', note = '') => ({ company, vat, name, phone, email, city, street: city ? 'העצמאות 12' : '', delivery, contact, note });
  const q = (num, hAgo, kind, c, items, extra = {}) => ({ id: 'q_demo' + num, num, date: now - hAgo * H, kind, userId: null, customer: c, items: items.filter(Boolean).map(({ s, ...i }) => i), status: 'new', offer: null, offerTotal: null, offerSentAt: 0, followUntil: 0, contactedAt: 0, note: '', history: [{ s: 'new', at: now - hAgo * H }], demo: true, ...extra });
  const oils = products().filter((p) => p.cat === 'oils' && !p.picks).slice(0, 6).map((p) => p.id);
  const dev = products().filter((p) => p.cat === 'diffusers').map((p) => p.id);
  write('quotes', [
    q(5004, 2, 'shop', cust('ספא אורן', '514444444', 'אורן כהן', '0541234567', 'oren@example.com', 'רעננה', 'ship', 'phone', 'מעוניינים גם במכשיר לחדר ההמתנה'), [line(oils[0], '1 ליטר', 2), line(oils[1], '500 מ"ל', 4)]),
    q(5003, 30, 'ws', cust('הפצות הדר', '513333333', 'יעל הדר', '0539876543', 'hadar@example.com', 'אשדוד'), [line(oils[2], '5 ליטר', 3), line(oils[3], '1 ליטר', 10)]),
    q(5002, 26 * 3, 'shop', cust('מספרת סטודיו 54', '', 'גיל לוי', '0527654321', '', '', 'pickup'), [line(oils[4], '250 מ"ל', 12)],
      { status: 'offer', offer: { lines: [{ pid: oils[4], name: product(oils[4])?.name?.he || '', size: '250 מ"ל', opt: '', qty: 12, price: 95 }], pay: 'transfer', lead: '3–5 ימי עסקים' }, offerTotal: 1140, offerSentAt: now - 50 * H, followUntil: now - 50 * H + 7 * 24 * H, history: [{ s: 'new', at: now - 78 * H }, { s: 'offer', at: now - 50 * H, by: 'מנהל' }] }),
    q(5001, 24 * 9, 'rent', cust('משרדי הייטק Pixelo', '512222222', 'נדב אלון', '0501112222', 'nadav@example.com', 'תל אביב', 'ship', 'email', 'השכרה ל־3 קומות'), [line(dev[0], '', 6)], { status: 'won', history: [{ s: 'new', at: now - 216 * H }, { s: 'won', at: now - 150 * H, by: 'מנהל' }] }),
  ]);
  const ol = orders(); const mk = (n, hAgo, uidd, role, c, items) => {
    const t = bizTotals(items.filter(Boolean), role); const at = now - hAgo * H;
    return { id: 'o_biz' + n, num: n, date: at, status: 'awaiting', payment: 'pending', channel: role, payMethod: '', userId: uidd, customer: c,
      items: t.lines.map((x) => ({ pid: x.pid, name: x.p.name, size: x.size, opt: '', qty: x.qty, price: x.price || 0, cost: 0 })), subtotal: t.total, discount: 0, pointsUsed: 0, pointsOff: 0, shipping: 0, total: t.total, history: [{ s: 'awaiting', at }], demo: true };
  };
  ol.unshift(mk(lastNum + 1, 5, 'u_shop', 'shop', cust('בית הריח — חנות עיצוב', '515151515', 'רון אלמוג', '0521112233', 'shop@example.com', 'הרצליה'), [line(oils[0], '1 ליטר', 2), line(oils[5], '100 מ"ל', 12)]));
  saveOrders(ol);
}
export function resetDemo() { for (const k of ['products', 'users', 'orders', 'seeded', 'notify', 'cart', 'lock', 'club', 'quotes', 'bizSeeded']) try { localStorage.removeItem(K(k)); } catch {} }
// Remove simulated customers/orders but keep staff and the catalog (use before going live).
export function clearDemoData() {
  saveUsers(users().filter((u) => !u.demo)); saveOrders(orders().filter((o) => !o.demo)); write('quotes', read('quotes', []).filter((q) => !q.demo));
  write('notify', []); write('club', []); write('seeded', true);
}
export { monthKey };

// ---------- Reviews (customers submit, staff approve) ----------
export const reviews = () => read('reviews', []);
export const approvedReviews = () => reviews().filter((r) => r.status === 'approved').sort((a, b) => b.at - a.at);
export function addReview(r) { const l = reviews(); l.push({ id: uid('r_'), ...r, status: 'pending', at: Date.now() }); write('reviews', l); }
export function setReview(id, status) { const l = reviews(); const r = l.find((x) => x.id === id); if (r) { r.status = status; write('reviews', l); } }
export function deleteReview(id) { write('reviews', reviews().filter((x) => x.id !== id)); }
export function saveReviewAdmin(r) { const l = reviews(); l.push({ id: uid('r_'), ...r, status: 'approved', at: Date.now() }); write('reviews', l); }

// Draft templates for the team to edit with real customer words before approving. Never shown on the site as-is.
const REVIEW_DRAFTS = [
  'מהרגע שהמכשיר נכנס הביתה, כל מי שנכנס שואל מה הריח הזה. מרגיש כמו לחזור למלון כל ערב.',
  'הזמנתי את ערכת ההתנסות כדי לבחור, ובסוף התאהבתי בשלושה ריחות. שירות מהיר ואדיב, ממש כיף.',
  'שמנו מפיץ בכניסה לחנות — לקוחות נשארים יותר זמן ומחמיאים על האווירה. השקעה ששווה כל שקל.',
  'הריח עדין אבל מורגש בכל הבית, בלי ריח כבד. המשלוח הגיע מהר והאריזה מושקעת.',
  'קיבלתי ייעוץ בוואטסאפ איזה מכשיר מתאים לסלון, וזה בדיוק מה שהיה צריך. ממליצה בחום.',
  'המכשיר שקט לגמרי, מכוונים שעות באפליקציה ושוכחים ממנו. הבית פשוט מריח טוב כל הזמן.',
];
export function seedReviewDrafts() {
  if (read('rvDrafts', false)) return;
  const l = reviews();
  REVIEW_DRAFTS.forEach((text, i) => l.push({ id: uid('r_'), name: 'שם הלקוח', city: '', rating: 5, text, status: 'draft', at: Date.now() - i }));
  write('reviews', l); write('rvDrafts', true);
}
export function updateReview(id, patch) { const l = reviews(); const r = l.find((x) => x.id === id); if (r) { Object.assign(r, patch); write('reviews', l); } }

// ---------- Customer self-service (own profile only) ----------
export function updateMe(patch) {
  const cur = me(); if (!cur) return null;
  const l = users(); const u = l.find((x) => x.id === cur.id); if (!u) return null;
  const ok = ['name', 'phone', 'birthday', 'newsletter', 'addresses'];
  for (const k of ok) if (k in patch) u[k] = patch[k];
  if (patch.birthday && u.birthdaySetAt && Date.now() - u.birthdaySetAt < 300 * 864e5 && u.birthday !== patch.birthday) u.birthday = u.birthday; // guard frequent changes
  if ('birthday' in patch && !u.birthdaySetAt) u.birthdaySetAt = Date.now();
  saveUsers(l);
  if (api.LIVE) api.saveProfile(patch).catch((e) => document.dispatchEvent(new CustomEvent('sync-fail', { detail: e.message })));
  return publicUser(u);
}
export function saveMainAddress(a) {
  const u = me(); if (!u) return; const cur = profileOf(u).full.addresses || [];
  const same = (x) => x.city === a.city && x.street === a.street && (x.apt || '') === (a.apt || '');
  const i = cur.findIndex(same);
  const next = cur.map((x) => ({ ...x, def: false }));
  if (i >= 0) next[i].def = true; else next.unshift({ label: 'בית', notes: '', ...a, def: true });
  updateMe({ addresses: next.slice(0, 8) });
}
export const myOrders = () => { const u = me(); return u ? orders().filter((o) => o.userId === u.id) : []; };
export function profileOf(u = me()) {
  const full = u && users().find((x) => x.id === u.id) || {};
  const fields = [['name', !!full.name], ['phone', !!full.phone], ['email', !!full.email], ['birthday', !!full.birthday], ['address', (full.addresses || []).length > 0]];
  return { full, pct: Math.round((fields.filter(([, v]) => v).length / fields.length) * 100), missing: fields.filter(([, v]) => !v).map(([k]) => k) };
}
// Favourites (the heart on the product page), kept in this browser.
export const favs = () => read('fav', []);
export const isFav = (id) => favs().includes(id);
export function toggleFav(id) { const f = favs(); const on = !f.includes(id); write('fav', on ? [...f, id] : f.filter((x) => x !== id)); return on; }
