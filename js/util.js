// Safe HTML templating: every interpolated value is escaped unless wrapped in raw().
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '`': '&#96;' };
export const esc = (s) => String(s ?? '').replace(/[&<>"'`]/g, (c) => ESC[c]);

class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
export const raw = (s) => new Raw(s);
const fmt = (v) => (v instanceof Raw ? v.s : Array.isArray(v) ? v.map(fmt).join('') : v === false || v == null ? '' : esc(v));
export const html = (strings, ...vals) => raw(strings.reduce((a, s, i) => a + s + (i < vals.length ? fmt(vals[i]) : ''), ''));
export const render = (el, tpl) => { el.innerHTML = tpl instanceof Raw ? tpl.s : esc(tpl); };

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];

export const PHONE = '0523233310';
export const PHONE_INTL = '972523233310';
export const PHONE_DISPLAY = '052-323-3310';
export const FREE_SHIP = 299;
export const SHIP_COST = 29;

// One formatter per language (creating one for every price on a page was a noticeable cost).
const NF = {};
export const money = (n, lang = 'he') => { const k = lang + (n % 1 ? 2 : 0); return (NF[k] || (NF[k] = new Intl.NumberFormat(lang === 'he' ? 'he-IL' : 'en-IL', { style: 'currency', currency: 'ILS', maximumFractionDigits: n % 1 ? 2 : 0 }))).format(n); };

export const uid = (p = '') => p + crypto.getRandomValues(new Uint32Array(2)).reduce((a, n) => a + n.toString(36), '');

export const debounce = (fn, ms = 200) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

// Israeli phone in any common form (050-1234567, +972 50 123 4567, 972501234567) -> 0501234567
export const normPhone = (s) => { let d = String(s ?? '').replace(/\D/g, ''); if (d.startsWith('972')) d = '0' + d.slice(3); if (d.length === 9 && !d.startsWith('0')) d = '0' + d; return d; };
// Validation
export const valid = {
  email: (s) => /^[^\s@<>]{1,64}@[^\s@<>]{1,255}\.[a-z]{2,}$/i.test(String(s).trim()),
  phone: (s) => /^0\d{8,9}$/.test(normPhone(s)),
  name: (s) => String(s).trim().length >= 2 && String(s).length <= 80,
  password: (s) => String(s).length >= 6 && String(s).length <= 128,
  staffPassword: (s) => String(s).length >= 8 && /[A-Za-z]/.test(s) && /\d/.test(s),
};
// Passwords everyone guesses first (123456, 111111, qwerty, the phone number…). Same list as the server.
const COMMON_PW = new Set(('123456 1234567 12345678 123456789 1234567890 654321 987654321 111111 000000 11111111 00000000 ' +
  '123123 121212 112233 123321 147258 159753 246810 1q2w3e 1q2w3e4r q1w2e3 qwerty qwerty1 qwerty123 asdfgh zxcvbn qazwsx ' +
  'abcdef abc123 abcd1234 password password1 passw0rd iloveyou admin admin123 letmein shalom israel').split(' '));
export function weakPass(pw, email = '', phone = '') {
  const p = String(pw).toLowerCase(); const d = p.replace(/\D/g, ''); const ph = normPhone(phone);
  return COMMON_PW.has(p) || /^(.)\1+$/.test(p) || (/^\d+$/.test(p) && ('0123456789012345678'.includes(p) || '9876543210987654321'.includes(p)))
    || (!!ph && d.length >= 6 && ph.includes(d) && /^[\d\s-]+$/.test(p))
    || (!!email && p === String(email).split('@')[0].toLowerCase());
}
export const clean = (s, max = 200) => String(s ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);

export function toast(msg) {
  document.querySelector('.toast')?.remove();
  const t = document.createElement('div');
  t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg;
  document.body.append(t);
  setTimeout(() => t.remove(), 3200);
}

// Trap focus inside a dialog element; returns release fn.
export function trapFocus(el, onEsc) {
  const prev = document.activeElement;
  const sel = 'a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])';
  const key = (e) => {
    if (e.key === 'Escape') { onEsc?.(); return; }
    if (e.key !== 'Tab') return;
    const f = $$(sel, el).filter((x) => x.offsetParent !== null && !x.closest('[inert]'));
    if (!f.length) return;
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f.at(-1).focus(); }
    else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus(); }
  };
  el.addEventListener('keydown', key);
  setTimeout(() => $(sel, el)?.focus(), 30);
  return () => { el.removeEventListener('keydown', key); prev?.focus?.(); };
}

export const monthKey = (d) => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}`; };
export const pct = (a, b) => (b ? Math.round(((a - b) / b) * 100) : a ? 100 : 0);
