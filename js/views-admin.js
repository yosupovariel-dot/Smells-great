import { html, raw, money, monthKey, pct, PHONE_INTL } from './util.js?v=270101124431';
import { L, getLang } from './i18n.js?v=270101124431';
import { CATEGORIES, scentOf, STRENGTHS, NOTES } from './data.js?v=270101124431';
import * as db from './db.js?v=270101124431';
import { media, statusLabel, small, subName, lineMedia, itemName, smartHit, snorm, matchProduct } from './views-shop.js?v=270101124431';
import { KINDS, PICKUP, quoteStatus, payMethodName } from './views-biz.js?v=270101124431';

const he = () => getLang() === 'he';
const T = (h, e) => (he() ? h : e);
const m = (n) => money(n, getLang());
const dt = (d) => new Date(d).toLocaleString(he() ? 'he-IL' : 'en-GB', { dateStyle: 'short', timeStyle: 'short' });
const monthName = (k) => { const [y, mo] = k.split('-'); return new Date(+y, +mo - 1, 1).toLocaleDateString(he() ? 'he-IL' : 'en-GB', { month: 'short', year: '2-digit' }); };
const lastMonths = (n) => { const out = []; const d = new Date(); for (let i = n - 1; i >= 0; i--) out.push(monthKey(new Date(d.getFullYear(), d.getMonth() - i, 1))); return out; };
const svg = (d) => raw(`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`);
const ICON = {
  dash: svg('<rect x="3" y="3" width="7" height="9"/><rect x="14" y="3" width="7" height="5"/><rect x="14" y="12" width="7" height="9"/><rect x="3" y="16" width="7" height="5"/>'),
  prod: svg('<path d="M3 7l9-4 9 4-9 4-9-4z"/><path d="M3 7v10l9 4 9-4V7"/><path d="M12 11v10"/>'),
  rep: svg('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
  users: svg('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.3-5.5 6.5-5.5s5.7 2 6.5 5.5"/><path d="M16 4.5a3.5 3.5 0 010 7M18.5 14.8c1.6.8 2.6 2.6 3 5.2"/>'),
  orders: svg('<path d="M6 3h12l1 18H5L6 3z"/><path d="M9 7a3 3 0 006 0"/>'),
  truck: svg('<path d="M2 6h12v10H2zM14 9h4l3 3v4h-7"/><circle cx="6" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>'),
  store: svg('<path d="M3 10l9-7 9 7v10a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1V10z"/>'),
  out: svg('<path d="M15 4h4a1 1 0 011 1v14a1 1 0 01-1 1h-4M10 17l-5-5 5-5M5 12h11"/>'),
  nav: svg('<path d="M3 11l18-8-8 18-2-8-8-2z"/>'),
  phone: svg('<path d="M5 3h4l2 5-2.5 1.5a11 11 0 006 6L16 13l5 2v4a2 2 0 01-2 2A16 16 0 013 5a2 2 0 012-2z"/>'),
  box: svg('<path d="M3 7l9-4 9 4v10l-9 4-9-4V7z"/><path d="M3 7l9 4 9-4M12 11v10"/>'),
  check: svg('<path d="M4 12l5 5L20 6"/>'),
  team: svg('<circle cx="12" cy="7" r="3.5"/><path d="M5 21c.8-4 3.6-6 7-6s6.2 2 7 6"/><path d="M18.5 3.5l1 2 2 .3-1.5 1.4.4 2-1.9-1-1.9 1 .4-2L15.5 5.8l2-.3z"/>'),
  bell: svg('<path d="M6 16V11a6 6 0 0112 0v5l2 2H4l2-2zM10 21h4"/>'),
  quote: svg('<path d="M7 3h8l4 4v14H7z"/><path d="M15 3v4h4M10 12h6M10 16h4"/>'),
  biz: svg('<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 012-2h2a2 2 0 012 2v2M3 13h18"/>'),
};

const ICON2 = {
  search: svg('<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>'),
  alert: svg('<path d="M12 3l10 18H2L12 3z"/><path d="M12 10v5M12 18v.5"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>'),
  eye: svg('<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
  print: svg('<path d="M6 9V3h12v6M6 18H4v-7h16v7h-2M7 14h10v7H7z"/>'),
  wa: svg('<path d="M4 20l1.3-4A8 8 0 1112 20a8 8 0 01-4-1.1L4 20z"/>'),
  user: svg('<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>'),
  arrow: svg('<path d="M15 6l-6 6 6 6"/>'),
};
const initials = (n) => String(n || '?').trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join('');
const avatar = (n) => html`<span class="av" aria-hidden="true">${initials(n)}</span>`;
const roleName = (r) => ({ customer: T('לקוח פרטי', 'Retail customer'), shop: T('חנות', 'Shop'), wholesale: T('סיטונאי', 'Wholesale'), courier: T('שליח', 'Courier'), orders: T('מנהל הזמנות', 'Orders manager'), products: T('מנהל מוצרים', 'Products manager'), admin: T('מנהל ראשי', 'Admin') })[r] || r;
const ROLE_DESC = { admin: ['גישה מלאה לכל המערכת', 'Full access'], products: ['עריכת מוצרים, מחירים ומלאי', 'Products, prices & stock'], orders: ['טיפול בהזמנות ושיבוץ שליחים', 'Orders & courier assignment'], courier: ['רשימת משלוחים בנייד', 'Delivery list on mobile'] };
const ago = (ts) => { const mn = Math.max(1, Math.round((Date.now() - ts) / 6e4)); if (mn < 60) return T(`לפני ${mn} דק׳`, `${mn}m ago`); const h = Math.round(mn / 60); if (h < 24) return T(`לפני ${h} ש׳`, `${h}h ago`); const d = Math.round(h / 24); return T(`לפני ${d} ימים`, `${d}d ago`); };
const statusPill = (s) => html`<span class="pill st-${s}"><i></i>${statusLabel(s)}</span>`;
const greeting = () => { const h = new Date().getHours(); return h < 12 ? T('בוקר טוב', 'Good morning') : h < 17 ? T('צהריים טובים', 'Good afternoon') : h < 21 ? T('ערב טוב', 'Good evening') : T('לילה טוב', 'Good night'); };

const SPARK = raw('<svg class="ax-spark" viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M12 2.5c.6 4.6 2.9 6.9 7.5 7.5-4.6.6-6.9 2.9-7.5 7.5-.6-4.6-2.9-6.9-7.5-7.5 4.6-.6 6.9-2.9 7.5-7.5z"/><path d="M19 15.5c.25 1.9 1.1 2.75 3 3-1.9.25-2.75 1.1-3 3-.25-1.9-1.1-2.75-3-3 1.9-.25 2.75-1.1 3-3z" opacity=".7"/></svg>');
const ICON3 = {
  more: svg('<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>'),
  coin: svg('<ellipse cx="12" cy="6.5" rx="7" ry="3"/><path d="M5 6.5v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5M5 11.5v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5"/>'),
  trend: svg('<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>'),
  bag: svg('<path d="M6 7h12l1.2 13H4.8L6 7z"/><path d="M9 7a3 3 0 016 0"/>'),
  basket: svg('<path d="M3 10h18l-1.6 9.2a1 1 0 01-1 .8H5.6a1 1 0 01-1-.8L3 10z"/><path d="M8 10l3-6M16 10l-3-6"/>'),
  star: svg('<path d="M12 3.5l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/>'),
  rocket: svg('<path d="M13.5 4.5c3-1.4 5.4-1.2 6-1 .2.6.4 3-1 6l-5.7 5.7-4-4z"/><path d="M8.8 11.2L5 10.6l2.6-2.6 4 .2M12.8 15.2l.6 3.8 2.6-2.6-.2-4"/><path d="M6.5 17.5c-1 0-2 1-2 3 2 0 3-1 3-2"/>'),
  cal: svg('<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'),
  pin: svg('<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0113 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>'),
  heart: svg('<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0112 7.4a4.3 4.3 0 017.5 2.4C19.5 15.4 12 20 12 20z"/>'),
  clock: svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
  trophy: svg('<path d="M7 4h10v4a5 5 0 01-10 0V4z"/><path d="M7 6H4.5a2.5 2.5 0 002.8 3.5M17 6h2.5a2.5 2.5 0 01-2.8 3.5M12 13v4M8.5 20h7M9.5 17h5"/>'),
  crown: svg('<path d="M3.5 8l4.2 3.6L12 5l4.3 6.6L20.5 8 19 18H5L3.5 8z"/><path d="M5 21h14"/>'),
  map: svg('<path d="M9 4L3.5 6v14L9 18l6 2 5.5-2V4L15 6 9 4z"/><path d="M9 4v14M15 6v14"/>'),
  msg: svg('<path d="M4 5h16v11H9l-5 4V5z"/>'),
  new: svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 8v8M8 12h8"/>'),
  lang: svg('<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.4 3.5 5.2 3.5 8.5s-1.1 6.1-3.5 8.5c-2.4-2.4-3.5-5.2-3.5-8.5S9.6 5.9 12 3.5z"/>'),
};
const firstName = (n) => String(n || '').trim().split(/\s+/)[0] || '';
const DAYS_HE = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
const DAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const dayName = (d) => (he() ? DAYS_HE : DAYS_EN)[d];
const dayShort = (d) => (he() ? ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'] : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'])[d];
const num = (n) => Math.round(n).toLocaleString(he() ? 'he-IL' : 'en-GB');
// A number that counts up when it first appears (the final value is already in the markup).
const cnt = (v, money = false, cls = '') => html`<b class="ax-num ${cls}" data-count="${Math.round(v)}" data-fmt="${money ? 'm' : 'n'}">${money ? m(Math.round(v)) : num(v)}</b>`;

function shell(active, title, body, tools = '', sub = '') {
  const u = db.me(); const role = u.role;
  const links = [
    [T('ראשי', 'Main'), [
      ['admin', '#/admin', 'dash', T('בית', 'Home'), ['admin'], 'g'],
      ['orders', '#/orders', 'orders', T('הזמנות', 'Orders'), ['admin', 'orders'], 'o'],
      ['admin/quotes', '#/admin/quotes', 'quote', T('הצעות מחיר', 'Quotes'), ['admin', 'orders'], 'q'],
      ['courier', '#/courier', 'truck', T('משלוחים', 'Deliveries'), ['admin', 'orders', 'courier'], 't'],
    ]],
    [T('קטלוג ולקוחות', 'Catalog & people'), [
      ['admin/products', '#/admin/products', 'prod', T('מוצרים', 'Products'), ['admin', 'products'], 'p'],
      ['admin/users', '#/admin/users', 'users', T('לקוחות', 'Customers'), ['admin'], 'c'],
      ['admin/biz', '#/admin/biz', 'biz', T('חשבונות עסקיים', 'Business accounts'), ['admin'], 'b'],
      ['admin/reviews', '#/admin/reviews', 'star', T('ביקורות', 'Reviews'), ['admin'], 'r'],
    ]],
    [T('ניהול', 'Manage'), [
      ['admin/reports', '#/admin/reports', 'rep', T('דוחות', 'Reports'), ['admin'], 'v'],
      ['admin/team', '#/admin/team', 'team', T('צוות והרשאות', 'Team & roles'), ['admin'], 'm'],
    ]],
  ].map(([g, l]) => [g, l.filter((x) => x[4].includes(role))]).filter(([, l]) => l.length);
  const flat = links.flatMap(([, l]) => l);
  const unread = db.notifications().filter((n) => !n.read).length;
  const openOrders = db.orders().filter((o) => o.status === 'new' || o.status === 'awaiting').length;
  const newQuotes = db.quotes().filter((q) => q.status === 'new').length + db.followUps().length;
  const today = new Date().toLocaleDateString(he() ? 'he-IL' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  const ic = (k) => ICON[k] || ICON3[k];
  const badge = (k) => (k === 'orders' && openOrders ? html`<em class="ax-badge" aria-label="${openOrders} ${T('חדשות', 'new')}">${openOrders}</em>` : k === 'admin/quotes' && newQuotes ? html`<em class="ax-badge" aria-label="${newQuotes} ${T('לטיפול', 'to handle')}">${newQuotes}</em>` : '');
  const tabs = flat.slice(0, 4);
  const rest = flat.slice(4);
  return html`<div class="bo ax">
    <aside class="ax-side" aria-label="${T('ניווט ניהול', 'Admin navigation')}">
      <a class="ax-brand" href="#/admin"><img src="assets/img/logo-wide-light.webp" alt="SAY Boutique" width="923" height="350"><span>BACK OFFICE</span></a>
      <nav class="ax-nav">${links.map(([g, l]) => html`<p class="ax-g">${g}</p>${l.map(([k, href, i, label, , tone]) => html`<a class="ax-l t-${tone}" href="${href}" aria-current="${active === k ? 'page' : 'false'}"><i class="ax-ic">${ic(i)}</i><span>${label}</span>${badge(k)}</a>`)}`)}</nav>
      <div class="ax-tip">${SPARK}<span><b>${T('טיפ מהיר', 'Quick tip')}</b>${T('Ctrl+K פותח חיפוש של הזמנות, לקוחות ומוצרים מכל מקום', 'Ctrl+K searches orders, customers and products from anywhere')}</span></div>
      <div class="ax-me">${avatar(u.name)}<span><b>${u.name}</b><small>${roleName(u.role)}</small></span><button data-action="logout" aria-label="${T('יציאה', 'Sign out')}" title="${T('יציאה', 'Sign out')}">${ICON.out}</button></div>
    </aside>
    <main class="bo-main ax-main" id="main" tabindex="-1">
      <header class="ax-bar">
        <a class="ax-mark" href="#/admin" aria-label="SAY Back Office"><img src="assets/img/mark.webp" alt="" width="64" height="64"></a>
        <button class="ax-search" data-action="cmdk-open" aria-haspopup="dialog">${ICON2.search}<span>${T('חיפוש הזמנה, לקוח או מוצר…', 'Search orders, customers, products…')}</span><kbd>Ctrl K</kbd></button>
        <div class="ax-bar-r"><a class="ax-ib" href="#/orders" aria-label="${unread} ${T('התראות', 'notifications')}">${ICON.bell}${unread ? html`<em>${unread > 99 ? '99+' : unread}</em>` : ''}</a><a class="ax-ib ax-store" href="#/" aria-label="${T('לאתר', 'Store')}">${ICON.store}<span>${T('לאתר', 'Store')}</span></a></div>
      </header>
      ${u.mustChange ? html`<div class="bo-alert" role="alert">${ICON2.alert}<span>${T('מומלץ להחליף את סיסמת ברירת המחדל.', 'Please change the default password.')}</span><button class="link-btn" data-action="chg-pass">${T('החלפת סיסמה', 'Change password')}</button></div>` : ''}
      ${title ? html`<div class="bo-top ax-head"><div><p class="ax-kicker">${sub || today}</p><h1>${title}</h1></div><div class="bo-filters">${tools}</div></div>` : ''}
      <div class="ax-body">${body}</div>
    </main>
    <nav class="ax-tabs" aria-label="${T('תפריט ניהול', 'Admin menu')}">
      ${tabs.map(([k, href, i, label, , tone]) => html`<a class="t-${tone}" href="${href}" aria-current="${active === k ? 'page' : 'false'}"><i>${ic(i)}${badge(k)}</i><span>${label}</span></a>`)}
      <button type="button" data-action="ax-more" aria-expanded="false" aria-controls="ax-more" class="${rest.some((x) => x[0] === active) ? 'on' : ''}"><i>${ICON3.more}</i><span>${T('עוד', 'More')}</span></button>
    </nav>
    <div class="ax-sheet" id="ax-more" hidden><button class="ax-sheet-bg" type="button" data-action="ax-more" aria-label="${T('סגירה', 'Close')}"></button>
      <div class="ax-sheet-p" role="dialog" aria-modal="true" aria-label="${T('עוד', 'More')}"><i class="ax-grab" aria-hidden="true"></i>
        <div class="ax-me sm">${avatar(u.name)}<span><b>${u.name}</b><small>${roleName(u.role)}</small></span><button type="button" class="ax-out" data-action="logout">${ICON.out}<span>${T('יציאה', 'Sign out')}</span></button></div>
        <div class="ax-grid">${rest.map(([k, href, i, label, , tone]) => html`<a class="t-${tone}" href="${href}" aria-current="${active === k ? 'page' : 'false'}"><i class="ax-ic">${ic(i)}</i><span>${label}</span></a>`)}
          <a class="t-s" href="#/"><i class="ax-ic">${ICON.store}</i><span>${T('לאתר', 'Store')}</span></a>
          <button type="button" class="t-l" data-action="lang"><i class="ax-ic">${ICON3.lang}</i><span>${he() ? 'English' : 'עברית'}</span></button></div></div></div>
  </div>`;
}

// ---------- the numbers behind the home screen (all computed from the store's own data) ----------
const DAY = 864e5;
function homeData() {
  const all = db.orders(); const live = all.filter((o) => o.status !== 'cancelled');
  const now = new Date(); const t0 = new Date(now); t0.setHours(0, 0, 0, 0);
  const mStart = new Date(now.getFullYear(), now.getMonth(), 1); const pStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const sum = (l) => l.reduce((a, o) => a + o.total, 0);
  const today = live.filter((o) => o.date >= +t0);
  const mtd = live.filter((o) => o.date >= +mStart);
  const lastMonth = live.filter((o) => o.date >= +pStart && o.date < +mStart);
  const since = (d) => live.filter((o) => o.date >= Date.now() - d * DAY);
  const byPid = (l) => { const r = {}; for (const o of l) for (const i of o.items) { const x = (r[i.pid] ||= { pid: i.pid, name: i.name, q: 0, r: 0 }); x.q += i.qty; x.r += i.price * i.qty; } return r; };
  return { all, live, today, mtd, lastMonth, since, byPid, sum, now, mStart };
}
function insights(d) {
  const out = [];
  const star = Object.values(d.byPid(d.mtd.length >= 5 ? d.mtd : d.since(30))).sort((a, b) => b.r - a.r)[0];
  if (star) { const p = db.product(star.pid); out.push({ k: 'star', icon: ICON3.star, img: p ? media(p) : '', h: T('המוצר הכוכב', 'Star product'), t: html`<b>${L(star.name)}</b> ${T(`מוביל ${d.mtd.length >= 5 ? 'החודש' : 'ב־30 הימים האחרונים'} עם ${num(star.q)} יחידות ו־${m(star.r)}`, `leads ${d.mtd.length >= 5 ? 'this month' : 'the last 30 days'} with ${num(star.q)} units and ${m(star.r)}`)}`, href: p ? '#/admin/products' : '' }); }
  const cur = d.byPid(d.since(30)); const prev = d.byPid(d.live.filter((o) => o.date < Date.now() - 30 * DAY && o.date >= Date.now() - 60 * DAY));
  const rise = Object.values(cur).filter((x) => (prev[x.pid]?.q || 0) >= 2 && x.q >= 4).map((x) => ({ ...x, g: Math.round(((x.q - prev[x.pid].q) / prev[x.pid].q) * 100) })).filter((x) => x.g >= 20).sort((a, b) => b.g - a.g)[0];
  if (rise) out.push({ k: 'rise', icon: ICON3.rocket, h: T('בעלייה', 'Trending up'), t: html`<b>${L(rise.name)}</b> ${T(`נמכר ב־${rise.g}% יותר מאשר בחודש שלפני`, `sold ${rise.g}% more than the month before`)}` });
  const q90 = d.since(90);
  if (q90.length >= 10) {
    const wd = [0, 0, 0, 0, 0, 0, 0]; const hr = Array(8).fill(0); const city = {};
    for (const o of q90) { const t = new Date(o.date); wd[t.getDay()]++; hr[Math.floor(t.getHours() / 3)]++; const c = o.customer?.city; if (c) city[c] = (city[c] || 0) + 1; }
    const bd = wd.indexOf(Math.max(...wd)); const bh = hr.indexOf(Math.max(...hr));
    out.push({ k: 'day', icon: ICON3.cal, h: T('היום החזק שלכם', 'Your strongest day'), t: html`${T('יום', '')} <b>${dayName(bd)}</b> ${T(`— ${Math.round((wd[bd] / q90.length) * 100)}% מההזמנות נכנסות בו, בעיקר בין ${String(bh * 3).padStart(2, '0')}:00 ל־${String(bh * 3 + 3).padStart(2, '0')}:00`, `— ${Math.round((wd[bd] / q90.length) * 100)}% of orders, mostly ${bh * 3}:00–${bh * 3 + 3}:00`)}` });
    const tc = Object.entries(city).sort((a, b) => b[1] - a[1])[0];
    if (tc) out.push({ k: 'city', icon: ICON3.pin, h: T('העיר המובילה', 'Top city'), t: html`<b>${tc[0]}</b> ${T(`עם ${tc[1]} הזמנות ב־90 הימים האחרונים`, `with ${tc[1]} orders in the last 90 days`)}` });
  }
  const byCust = {}; for (const o of d.since(365)) { const id = o.userId || o.customer?.phone; if (id) byCust[id] = (byCust[id] || 0) + 1; }
  const cs = Object.values(byCust); if (cs.length >= 10) out.push({ k: 'loyal', icon: ICON3.heart, h: T('לקוחות חוזרים', 'Returning customers'), t: html`<b>${Math.round((cs.filter((n) => n > 1).length / cs.length) * 100)}%</b> ${T('מהלקוחות של השנה האחרונה הזמינו יותר מפעם אחת', 'of last year\'s customers ordered more than once')}` });
  return out.slice(0, 4);
}
function summary(d) {
  const tn = d.today.length; const tr = d.sum(d.today);
  const open = d.all.filter((o) => ['new', 'processing'].includes(o.status)).length;
  const low = db.products().filter((p) => !p.quote && p.active !== false && p.stock <= 12).length;
  const prev = mtdPrev(); const cur = d.sum(d.mtd); const p = prev.rev ? Math.round(((cur - prev.rev) / prev.rev) * 100) : 0;
  const a = tn ? T(tn === 1 ? `היום נכנסה הזמנה אחת בסך ${m(tr)}.` : `היום נכנסו ${tn} הזמנות בסך ${m(tr)}.`, `${tn} order${tn > 1 ? 's' : ''} today, ${m(tr)}.`) : T('עוד לא נכנסו הזמנות היום.', 'No orders yet today.');
  const b = open ? T(` ${open} הזמנות מחכות לטיפול${low ? ` ו־${low} מוצרים במלאי נמוך` : ''}.`, ` ${open} orders waiting${low ? `, ${low} products low on stock` : ''}.`) : T(' אין הזמנות שמחכות לטיפול.', ' Nothing waiting.');
  const c = prev.rev ? T(` החודש אתם ${p >= 0 ? `${p}% מעל ` : `${-p}% מתחת ל`}אותה נקודה בחודש שעבר.`, ` This month is ${Math.abs(p)}% ${p >= 0 ? 'ahead of' : 'behind'} the same point last month.`) : '';
  return a + b + c;
}
function ring(pctv, size = 132) {
  const r = 52, C = +(2 * Math.PI * r).toFixed(1); const p = Math.max(0, Math.min(1, pctv));
  return raw(`<svg class="ax-ring" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true"><defs><linearGradient id="axrg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F3DFA6"/><stop offset=".55" stop-color="#C9A24F"/><stop offset="1" stop-color="#9C7BE8"/></linearGradient></defs><circle cx="${size / 2}" cy="${size / 2}" r="${r}" class="rb"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" class="rv" stroke="url(#axrg)" stroke-dasharray="${C}" stroke-dashoffset="${(C * (1 - p)).toFixed(1)}" transform="rotate(-90 ${size / 2} ${size / 2})"/></svg>`);
}
function donut(parts) {
  const r = 40, C = 2 * Math.PI * r; let off = 0;
  const segs = parts.map(([, v], i) => { const len = v * C; const s = `<circle cx="50" cy="50" r="${r}" class="s s${i % 7}" stroke-dasharray="${Math.max(0, len - 1.2).toFixed(2)} ${(C - Math.max(0, len - 1.2)).toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" transform="rotate(-90 50 50)"/>`; off += len; return s; }).join('');
  return raw(`<svg class="ax-donut" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="${r}" class="b"/>${segs}</svg>`);
}

export function palette(q = '') {
  const role = db.me().role; const isA = role === 'admin';
  const n = String(q).trim().toLowerCase();
  const pages = [
    ['#/admin', T('לוח בקרה', 'Dashboard'), ['admin']], ['#/orders', T('הזמנות', 'Orders'), ['admin', 'orders']], ['#/courier', T('משלוחים', 'Deliveries'), ['admin', 'orders', 'courier']],
    ['#/admin/products', T('מוצרים', 'Products'), ['admin', 'products']], ['#/admin/users', T('לקוחות', 'Customers'), ['admin']], ['#/admin/team', T('צוות והרשאות', 'Team & roles'), ['admin']], ['#/admin/reports', T('דוחות', 'Reports'), ['admin']], ['#/', T('מעבר לאתר', 'Open store'), ['admin', 'orders', 'products', 'courier']],
  ].filter((x) => x[2].includes(role));
  const acts = [
    [T('הזמנות חדשות לטיפול', 'New orders to handle'), 'goto-new', '', ['admin', 'orders']],
    [T('מוצר חדש', 'New product'), 'edit-product', '', ['admin', 'products']],
    [T('משתמש צוות חדש', 'New staff user'), 'staff-open', '', ['admin']],
    [T('ייצוא דוח מכירות (CSV)', 'Export sales report (CSV)'), 'export-csv', '6', ['admin']],
    [T('החלפת שפה', 'Switch language'), 'lang', '', ['admin', 'orders', 'products', 'courier']],
  ].filter((x) => x[3].includes(role));
  const hit = (str) => !n || String(str).toLowerCase().includes(n);
  const os = n && ['admin', 'orders'].includes(role) ? db.orders().filter((o) => hit(o.num + ' ' + o.customer.name + ' ' + o.customer.phone)).slice(0, 6) : [];
  const ps = n && ['admin', 'products'].includes(role) ? db.products().filter((p) => hit(p.name.he + ' ' + p.name.en)).slice(0, 6) : [];
  const us = n && isA ? db.users().filter((u) => ['customer', 'wholesale'].includes(u.role) && hit(u.name + ' ' + u.email + ' ' + (u.phone || ''))).slice(0, 5) : [];
  const grp = (t, items) => (items.length ? html`<p class="ck-h">${t}</p>${items}` : '');
  const out = html`
    ${grp(T('מעבר מהיר', 'Go to'), pages.filter((x) => hit(x[1])).map(([h, l]) => html`<a class="ck-i" href="${h}" data-action="cmdk-close">${ICON2.arrow}<span>${l}</span></a>`))}
    ${grp(T('פעולות', 'Actions'), acts.filter((x) => hit(x[0])).map(([l, a, d]) => html`<button class="ck-i" data-action="${a}" data-id="" data-range="${d}">${ICON2.plus}<span>${l}</span></button>`))}
    ${grp(T('הזמנות', 'Orders'), os.map((o) => html`<button class="ck-i" data-action="order-view" data-id="${o.id}"><b>#${o.num}</b><span>${o.customer.name}</span><small>${m(o.total)} · ${statusLabel(o.status)}</small></button>`))}
    ${grp(T('מוצרים', 'Products'), ps.map((p) => html`<button class="ck-i" data-action="edit-product" data-id="${p.id}"><span>${L(p.name)}</span><small>${p.quote ? '' : `${p.stock} ${T('במלאי', 'in stock')}`}</small></button>`))}
    ${grp(T('לקוחות', 'Customers'), us.map((u) => html`<button class="ck-i" data-action="cust-open" data-id="${u.id}"><span>${u.name}</span><small>${u.phone || u.email}</small></button>`))}`;
  return String(out).trim() ? out : html`<p class="ck-empty">${T('לא נמצאו תוצאות', 'No results')}</p>`;
}

export function boSearch(q) {
  q = String(q || '').trim().toLowerCase(); if (q.length < 2) return '';
  const sq = snorm(q); const hit = (txt) => smartHit(snorm(txt), sq) > 0;
  const os = db.orders().filter((o) => hit(String(o.num) + ' ' + o.customer.name + ' ' + o.customer.phone)).slice(0, 5);
  const ps = can('admin') ? db.products().filter((p) => matchProduct(p, q)).slice(0, 4) : [];
  const us = can('admin') ? db.users().filter((u) => hit(u.name + ' ' + u.email + ' ' + (u.phone || ''))).slice(0, 4) : [];
  if (!os.length && !ps.length && !us.length) return html`<p class="bo-r-empty">${T('לא נמצאו תוצאות', 'No results')}</p>`;
  return html`${os.length ? html`<p class="bo-r-h">${T('הזמנות', 'Orders')}</p>${os.map((o) => html`<button data-action="order-view" data-id="${o.id}">#${o.num} · ${o.customer.name}<small>${m(o.total)} · ${statusLabel(o.status)}</small></button>`)}` : ''}
    ${ps.length ? html`<p class="bo-r-h">${T('מוצרים', 'Products')}</p>${ps.map((p) => html`<button data-action="edit-product" data-id="${p.id}">${L(p.name)}<small>${L(CATEGORIES.find((c) => c.id === p.cat))}</small></button>`)}` : ''}
    ${us.length ? html`<p class="bo-r-h">${T('לקוחות', 'Customers')}</p>${us.map((u) => html`<button data-action="user-find" data-q="${u.email}">${u.name}<small>${u.email}</small></button>`)}` : ''}`;
}
const can = (r) => db.can(r);

// ---------- analytics helpers ----------
function stats(months) {
  const os = db.orders().filter((o) => o.status !== 'cancelled');
  const by = Object.fromEntries(months.map((k) => [k, { rev: 0, cost: 0, n: 0, units: 0 }]));
  const prod = {}; const cats = {};
  for (const o of os) {
    const k = monthKey(o.date); const b = by[k]; if (!b) continue;
    b.rev += o.total; b.n++;
    for (const it of o.items) {
      b.cost += (it.cost || 0) * it.qty; b.units += it.qty;
      const p = (prod[it.pid] ||= { name: it.name, months: Object.fromEntries(months.map((x) => [x, { q: 0, r: 0 }])) });
      p.months[k].q += it.qty; p.months[k].r += it.price * it.qty;
      const c = db.product(it.pid)?.cat || 'other'; cats[c] = (cats[c] || 0) + it.price * it.qty;
    }
  }
  for (const k of months) by[k].profit = by[k].rev - by[k].cost;
  return { by, prod, cats };
}
function mtdPrev() {
  const today = new Date(); const s = new Date(today.getFullYear(), today.getMonth() - 1, 1); const e = new Date(today.getFullYear(), today.getMonth() - 1, today.getDate(), 23, 59);
  return db.orders().filter((o) => o.status !== 'cancelled' && o.date >= +s && o.date <= +e).reduce((a, o) => ({ rev: a.rev + o.total, n: a.n + 1, profit: a.profit + o.total - o.items.reduce((c, i) => c + (i.cost || 0) * i.qty, 0) }), { rev: 0, n: 0, profit: 0 });
}
const delta = (a, b) => { const p = pct(a, b); return html`<span class="delta ${p >= 0 ? 'up' : 'down'}">${p >= 0 ? '+' : '−'}${Math.abs(p)}%</span>`; };

function spark(vals) {
  const W = 120, H = 34, max = Math.max(1, ...vals), min = Math.min(...vals);
  const pts = vals.map((v, i) => [(i / (vals.length - 1)) * W, H - 3 - ((v - min) / Math.max(1, max - min)) * (H - 6)]);
  const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  return raw(`<svg class="spark" viewBox="0 0 ${W} ${H}" aria-hidden="true" preserveAspectRatio="none"><path d="${d} L${W} ${H} L0 ${H}Z" class="sa"/><path d="${d}" class="sl"/></svg>`);
}

function areaChart(months, by, key) {
  const W = 760, H = 250, px = 10, top = 16;
  const vals = months.map((k) => by[k][key]); const max = Math.max(1, ...vals) * 1.1;
  const x = (i) => px + (i / (months.length - 1)) * (W - px * 2); const y = (v) => top + (1 - v / max) * (H - top);
  const pts = vals.map((v, i) => [x(i), y(v)]);
  const line = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  const fmt = (v) => (key === 'n' ? Math.round(v) : '₪' + Math.round(v).toLocaleString('he-IL'));
  return raw(`<svg class="area" viewBox="0 0 ${W} ${H + 26}" role="img" aria-label="${T('גרף', 'Chart')}">
    <defs><linearGradient id="ag" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#A9874F" stop-opacity=".32"/><stop offset="1" stop-color="#A9874F" stop-opacity="0"/></linearGradient></defs>
    ${[0, .25, .5, .75, 1].map((f) => `<line x1="0" x2="${W}" y1="${top + f * (H - top)}" y2="${top + f * (H - top)}" class="gl"/>`).join('')}
    <path d="${line} L${x(months.length - 1)} ${H} L${x(0)} ${H}Z" fill="url(#ag)"/>
    <path d="${line}" class="ln"/>
    ${pts.map((p, i) => `<g class="pt"><rect x="${p[0] - (W / months.length) / 2}" y="0" width="${W / months.length}" height="${H}" fill="transparent"/><line x1="${p[0]}" x2="${p[0]}" y1="${top}" y2="${H}" class="vl"/><circle cx="${p[0]}" cy="${p[1]}" r="4.5"/><g class="tip" transform="translate(${Math.min(Math.max(p[0], 60), W - 60)} ${Math.max(p[1] - 16, 14)})"><rect x="-56" y="-26" width="112" height="24" rx="4"/><text y="-9" text-anchor="middle">${fmt(vals[i])}</text></g><text x="${p[0]}" y="${H + 20}" text-anchor="middle" class="xl">${monthName(months[i])}</text><title>${monthName(months[i])}: ${fmt(vals[i])}</title></g>`).join('')}
  </svg>`);
}

export function dashboard(metric = 'rev') {
  const u = db.me(); const d = homeData();
  const months = lastMonths(12); const { by, prod, cats } = stats(months);
  const cur = by[months.at(-1)]; const prev = mtdPrev();
  const aov = (b) => (b.n ? b.rev / b.n : 0);
  const series = (k) => months.map((x) => (k === 'aov' ? aov(by[x]) : by[x][k]));
  const top = Object.entries(prod).map(([id, p]) => ({ id, ...p, q: p.months[months.at(-1)].q, r: months.slice(-3).reduce((a, k) => a + p.months[k].r, 0), q3: months.slice(-3).reduce((a, k) => a + p.months[k].q, 0) })).sort((a, b) => b.r - a.r).slice(0, 5);
  const topMax = Math.max(1, ...top.map((x) => x.r));
  const orders = d.all;
  const low = db.products().filter((p) => !p.quote && p.active !== false && p.stock <= 12);
  const todo = [
    [orders.filter((o) => o.status === 'new').length, T('חדשות לטיפול', 'New to handle'), '#/orders', 'new', ICON3.new],
    [orders.filter((o) => o.status === 'processing').length, T('בהכנה', 'Being prepared'), '#/orders', 'processing', ICON.box],
    [orders.filter((o) => o.status === 'ready').length, T('מוכנות לשליח', 'Ready for courier'), '#/courier', 'ready', ICON.truck],
    [low.length, T('במלאי נמוך', 'Low stock'), '#/admin/products', 'low', ICON2.alert],
  ];
  const catTotal = Object.values(cats).reduce((a, b) => a + b, 0) || 1;
  const catParts = Object.entries(cats).sort((a, b) => b[1] - a[1]).map(([c, v]) => [c, v / catTotal]);
  const metrics = [['rev', T('הכנסות', 'Revenue')], ['profit', T('רווח', 'Profit')], ['n', T('הזמנות', 'Orders')]];
  const lmRev = d.sum(d.lastMonth); const mtdRev = d.sum(d.mtd);
  const dim = new Date(d.now.getFullYear(), d.now.getMonth() + 1, 0).getDate(); const left = dim - d.now.getDate();
  const ins = insights(d);
  // live activity: orders, deliveries, new customers and reviews — newest first
  const ev = [];
  for (const o of orders.slice(0, 40)) {
    ev.push({ at: o.date, k: 'o', t: html`<b>${T('הזמנה חדשה', 'New order')} #${o.num}</b><span>${o.customer.name} · ${o.customer.city}</span>`, v: m(o.total), id: o.id });
    for (const h of o.history || []) if (h.s === 'delivered' || h.s === 'shipped') ev.push({ at: h.at, k: h.s === 'delivered' ? 'd' : 's', t: html`<b>#${o.num} ${h.s === 'delivered' ? T('נמסרה ללקוח', 'delivered') : T('יצאה למשלוח', 'shipped')}</b><span>${o.customer.name}</span>`, id: o.id });
  }
  for (const c of db.users().filter((x) => ['customer', 'wholesale'].includes(x.role) && Date.now() - x.createdAt < 30 * DAY)) ev.push({ at: c.createdAt, k: 'c', t: html`<b>${T('לקוח חדש הצטרף', 'New customer')}</b><span>${c.name}</span>` });
  for (const r of db.reviews().filter((x) => x.status === 'pending')) ev.push({ at: r.at, k: 'r', t: html`<b>${T('ביקורת חדשה ממתינה', 'New review pending')}</b><span>${r.name} · ${'★'.repeat(r.rating)}</span>`, href: '#/admin/reviews' });
  const feed = ev.filter((e) => e.at <= Date.now()).sort((a, b) => b.at - a.at).slice(0, 8);
  const evIcon = { o: ICON3.bag, d: ICON.check, s: ICON.truck, c: ICON2.user, r: ICON3.star };
  // when do people buy: 7 days × 8 three-hour blocks (last 180 days)
  const hm = Array.from({ length: 7 }, () => Array(8).fill(0));
  for (const o of d.since(180)) { const t = new Date(o.date); hm[t.getDay()][Math.floor(t.getHours() / 3)]++; }
  const hmMax = Math.max(1, ...hm.flat());
  // achievements — progress toward real milestones
  const custTot = {}; for (const o of d.live) { const id = o.userId || o.customer?.phone; if (id) custTot[id] = (custTot[id] || 0) + o.total; }
  const bestPrev = Math.max(0, ...months.slice(0, -1).map((k) => by[k].rev));
  const cities = new Set(d.live.map((o) => o.customer?.city).filter(Boolean)).size;
  const revs = db.reviews().filter((r) => r.status === 'approved').length;
  const ach = [
    [ICON3.bag, T('100 הזמנות', '100 orders'), d.live.length, 100],
    [ICON3.crown, T('לקוח VIP ראשון', 'First VIP customer'), Math.max(0, ...Object.values(custTot)), 1000, true],
    [ICON3.trophy, T('חודש שיא', 'Record month'), mtdRev, Math.max(1, bestPrev), true],
    [ICON3.map, T('משלוחים ל־25 ערים', 'Delivered to 25 cities'), cities, 25],
    [ICON3.msg, T('10 ביקורות באתר', '10 reviews live'), revs, 10],
  ];
  const dz = (n) => String(n).padStart(2, '0');
  return shell('admin', '', html`
    <section class="ax-hero ax-r" aria-labelledby="ax-hi">
      <div class="ax-aur" aria-hidden="true"><i></i><i></i><i></i></div>
      <p class="ax-date">${new Date().toLocaleDateString(he() ? 'he-IL' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
      <h1 id="ax-hi">${greeting()}, ${firstName(u.name)}</h1>
      <p class="ax-ai">${SPARK}<span>${summary(d)}</span></p>
      <div class="ax-chips">
        <span><small>${T('היום', 'Today')}</small>${cnt(d.sum(d.today), true)}</span>
        <span><small>${T('החודש', 'This month')}</small>${cnt(mtdRev, true)}</span>
        <span><small>${T('פתוחות', 'Open')}</small>${cnt(orders.filter((o) => ['new', 'processing', 'ready'].includes(o.status)).length)}</span>
      </div>
      <div class="ax-qa">
        <a href="#/orders">${ICON.orders}<span>${T('הזמנות לטיפול', 'Orders to handle')}</span></a>
        <button type="button" data-action="edit-product" data-id="">${ICON2.plus}<span>${T('מוצר חדש', 'New product')}</span></button>
        <a href="#/admin/reports">${ICON.rep}<span>${T('דוחות', 'Reports')}</span></a>
        <button type="button" data-action="cmdk-open">${ICON2.search}<span>${T('חיפוש', 'Search')}</span></button>
      </div>
    </section>
    ${orders.some((o) => o.demo) ? html`<div class="ax-demo">${ICON2.eye}<span>${T('מצב תצוגה — הנתונים מדמים שנת פעילות', 'Preview — the data simulates a year of trading')}</span><button class="link-btn" data-action="clear-demo">${T('ניקוי נתוני דמו', 'Clear demo data')}</button></div>` : ''}

    <section class="ax-sec ax-r" aria-labelledby="ax-todo"><header class="ax-sh"><h2 id="ax-todo">${T('לטיפול עכשיו', 'To do now')}</h2></header>
      <div class="ax-todo">${todo.map(([n, l, href, k, i]) => html`<a href="${href}" class="tt-${k} ${n ? '' : 'zero'}"><i>${i}</i>${cnt(n)}<span>${l}</span></a>`)}</div></section>

    ${ins.length ? html`<section class="ax-sec ax-r" aria-labelledby="ax-ins"><header class="ax-sh"><h2 id="ax-ins">${SPARK}${T('תובנות חכמות', 'Smart insights')}</h2><small>${T('מחושב מהנתונים של החנות', 'Computed from your store data')}</small></header>
      <div class="ax-ins">${ins.map((x, i) => html`<article class="ax-in in-${x.k} ax-r" style-d="${i}"><i class="ax-in-ic">${x.img || x.icon}</i><div><small>${x.h}</small><p>${x.t}</p></div></article>`)}</div></section>` : ''}

    <section class="ax-kpis ax-r" aria-label="${T('מדדים', 'Metrics')}">
      ${[[T('הכנסות החודש', 'Revenue (MTD)'), cur.rev, true, delta(cur.rev, prev.rev), series('rev'), 'k1', ICON3.coin],
         [T('רווח גולמי', 'Gross profit'), cur.profit, true, delta(cur.profit, prev.profit), series('profit'), 'k2', ICON3.trend],
         [T('הזמנות', 'Orders'), cur.n, false, delta(cur.n, prev.n), series('n'), 'k3', ICON3.bag],
         [T('סל ממוצע', 'Avg. order'), aov(cur), true, delta(aov(cur), prev.n ? prev.rev / prev.n : 0), series('aov'), 'k4', ICON3.basket]].map(([l, v, mo, dl, s, k, i]) => html`
        <div class="ax-kpi ${k}"><div class="ax-kh"><i>${i}</i><small>${l}</small></div>${cnt(v, mo)}<div class="ax-kf">${dl}<small>${T('מול החודש שעבר', 'vs last month')}</small></div>${spark(s)}</div>`)}
    </section>

    <div class="ax-two">
      ${lmRev ? html`<section class="ax-card ax-goal ax-r" aria-labelledby="ax-goal"><header class="ax-sh"><h2 id="ax-goal">${T('המרוץ של החודש', 'This month\'s race')}</h2></header>
        <div class="ax-goal-b"><div class="ax-ring-w">${ring(mtdRev / lmRev)}<span><b>${Math.round((mtdRev / lmRev) * 100)}%</b><small>${T('מהחודש שעבר', 'of last month')}</small></span></div>
          <div class="ax-goal-t"><p>${mtdRev >= lmRev ? html`<b>${T('עקפתם את החודש שעבר!', 'You beat last month!')}</b>` : html`${T('עוד', '')} <b>${m(lmRev - mtdRev)}</b> ${T('כדי לעקוף את כל החודש שעבר', 'to beat all of last month')}`}</p>
            <small>${left ? T(`נשארו ${left} ימים בחודש`, `${left} days left`) : T('היום האחרון בחודש', 'Last day of the month')}</small><small>${T('כל החודש שעבר', 'All of last month')}: ${m(lmRev)}</small></div></div>
        <div class="ax-pace"><span><small>${T('הקצב שלכם', 'Your pace')}</small><b>${m(Math.round(mtdRev / d.now.getDate()))}</b><small>${T('ליום', 'a day')}</small></span>${mtdRev < lmRev ? html`<span class="need"><small>${T('כדי לעקוף צריך', 'To beat it')}</small><b>${m(Math.ceil((lmRev - mtdRev) / Math.max(1, left)))}</b><small>${left ? T('ליום', 'a day') : T('היום', 'today')}</small></span>` : html`<span class="need"><small>${T('מעל החודש שעבר', 'Above last month')}</small><b>${m(Math.max(0, mtdRev - lmRev))}</b><small>${T('עד עכשיו', 'so far')}</small></span>`}</div></section>` : ''}
      <section class="ax-card ax-chart ax-r" aria-labelledby="ch-t">
        <header class="ax-sh"><h2 id="ch-t">${T('12 החודשים האחרונים', 'Last 12 months')}</h2>
          <div class="seg sm" role="group">${metrics.map(([k, l]) => html`<button aria-pressed="${metric === k}" data-action="metric" data-k="${k}">${l}</button>`)}</div></header>
        <div class="chart">${areaChart(months, by, metric)}</div></section>
    </div>

    <div class="ax-two">
      <section class="ax-card ax-r" aria-labelledby="ax-live"><header class="ax-sh"><h2 id="ax-live"><i class="ax-live-dot" aria-hidden="true"></i>${T('מה קורה בחנות', 'Live activity')}</h2><a class="ax-more-l" href="#/orders">${T('לכל ההזמנות', 'All orders')}</a></header>
        <ol class="ax-feed">${feed.map((e) => html`<li class="ev-${e.k}">${e.id ? html`<button type="button" data-action="order-view" data-id="${e.id}"><i>${evIcon[e.k]}</i><span>${e.t}</span><small>${e.v ? html`<b>${e.v}</b>` : ''}${ago(e.at)}</small></button>` : html`<a href="${e.href || '#/admin/users'}"><i>${evIcon[e.k]}</i><span>${e.t}</span><small>${ago(e.at)}</small></a>`}</li>`)}</ol></section>
      <section class="ax-card ax-r" aria-labelledby="tp-t"><header class="ax-sh"><h2 id="tp-t">${T('המוצרים המובילים', 'Top products')}</h2><small>${T('3 חודשים', '3 months')}</small></header>
        <ol class="ax-top">${top.map((x, i) => { const p = db.product(x.id); return html`<li><span class="ax-rank r${i}">${i + 1}</span><span class="ax-tp-img">${p ? media(p) : ''}</span><span class="ax-tp-t"><b>${L(x.name)}</b><span class="ax-pb"><i style-w="${Math.round((x.r / topMax) * 100)}"></i></span><small>${num(x.q3)} ${T('יח׳', 'pcs')}</small></span><b class="ax-tp-v">${m(x.r)}</b></li>`; })}</ol></section>
    </div>

    <div class="ax-two">
      <section class="ax-card ax-r" aria-labelledby="ax-hm"><header class="ax-sh"><h2 id="ax-hm">${T('מתי קונים אצלכם', 'When people buy')}</h2><small>${T('חצי שנה אחרונה', 'Last 6 months')}</small></header>
        <div class="ax-hm" role="img" aria-label="${T('מפת חום של הזמנות לפי יום ושעה', 'Orders heatmap by day and hour')}"><span></span>${[0, 3, 6, 9, 12, 15, 18, 21].map((h) => html`<small class="ax-hx">${dz(h)}</small>`)}
          ${hm.map((row, di) => html`<small class="ax-hy">${dayShort(di)}</small>${row.map((v, hi) => html`<i style-a="${(v / hmMax).toFixed(2)}" title="${dayName(di)} ${dz(hi * 3)}:00–${dz(hi * 3 + 3)}:00 · ${v}"></i>`)}`)}</div>
        <p class="ax-hm-k"><small>${T('פחות', 'Less')}</small><i></i><i></i><i></i><i></i><small>${T('יותר', 'More')}</small></p></section>
      <section class="ax-card ax-r" aria-labelledby="ct-t"><header class="ax-sh"><h2 id="ct-t">${T('מכירות לפי קטגוריה', 'Sales by category')}</h2></header>
        <div class="ax-cats">${donut(catParts)}<ul>${catParts.map(([c, v], i) => html`<li><i class="s${i % 7}"></i><span>${L(CATEGORIES.find((x) => x.id === c)) || c}</span><b>${Math.round(v * 100)}%</b></li>`)}</ul></div></section>
    </div>

    <section class="ax-sec ax-r" aria-labelledby="ax-ach"><header class="ax-sh"><h2 id="ax-ach">${T('הישגים', 'Milestones')}</h2><small>${T('מתעדכן לבד עם כל הזמנה', 'Updates with every order')}</small></header>
      <div class="ax-ach">${ach.map(([i, l, v, goal, money]) => { const p = Math.min(1, v / goal); return html`<div class="${p >= 1 ? 'won' : ''}"><i>${i}</i><b>${l}</b><span class="ax-pb"><i style-w="${Math.round(p * 100)}"></i></span><small>${p >= 1 ? T('הושג ✓', 'Unlocked ✓') : money ? `${m(v)} / ${m(goal)}` : `${num(v)} / ${num(goal)}`}</small></div>`; })}</div></section>
  `);
}

export function reports(range = 6, showAll = false) {
  const months = lastMonths(range); const { by, prod } = stats(months);
  const rows = Object.entries(prod).map(([id, p]) => ({ id, ...p, total: months.reduce((a, k) => a + p.months[k].q, 0), rev: months.reduce((a, k) => a + p.months[k].r, 0) })).sort((a, b) => b.rev - a.rev);
  const sum = months.reduce((a, k) => ({ rev: a.rev + by[k].rev, profit: a.profit + by[k].profit, n: a.n + by[k].n }), { rev: 0, profit: 0, n: 0 });
  const heat = (q, mx) => (q ? Math.min(.85, .08 + (q / mx) * .8) : 0);
  const mx = Math.max(1, ...rows.flatMap((r) => months.map((k) => r.months[k].q)));
  return shell('admin/reports', T('דוחות מכירות', 'Sales reports'), html`
    <section class="kpis">
      <div class="kpi"><div class="kpi-h"><small>${T('הכנסות בתקופה', 'Period revenue')}</small></div><b>${m(sum.rev)}</b>${spark(months.map((k) => by[k].rev))}</div>
      <div class="kpi"><div class="kpi-h"><small>${T('רווח גולמי', 'Gross profit')}</small><span class="delta up">${sum.rev ? Math.round((sum.profit / sum.rev) * 100) : 0}% ${T('מרווח', 'margin')}</span></div><b>${m(sum.profit)}</b>${spark(months.map((k) => by[k].profit))}</div>
      <div class="kpi"><div class="kpi-h"><small>${T('הזמנות', 'Orders')}</small></div><b>${sum.n}</b>${spark(months.map((k) => by[k].n))}</div>
      <div class="kpi"><div class="kpi-h"><small>${T('יחידות שנמכרו', 'Units sold')}</small></div><b>${rows.reduce((a, r) => a + r.total, 0)}</b>${spark(months.map((k) => by[k].units))}</div>
    </section>
    <section class="panel"><div class="panel-head"><h2>${T('סיכום חודשי', 'Monthly summary')}</h2></div><div class="tbl-wrap"><table class="tbl">
      <thead><tr><th>${T('חודש', 'Month')}</th><th>${T('הזמנות', 'Orders')}</th><th>${T('יחידות', 'Units')}</th><th>${T('הכנסות', 'Revenue')}</th><th>${T('רווח', 'Profit')}</th><th>${T('מרווח', 'Margin')}</th><th>${T('שינוי בהכנסות', 'Revenue change')}</th></tr></thead>
      <tbody>${months.slice().reverse().map((k, i, arr) => html`<tr><td><b>${monthName(k)}</b></td><td>${by[k].n}</td><td>${by[k].units}</td><td>${m(by[k].rev)}</td><td>${m(by[k].profit)}</td><td>${by[k].rev ? Math.round((by[k].profit / by[k].rev) * 100) : 0}%</td><td>${arr[i + 1] ? delta(by[k].rev, by[arr[i + 1]].rev) : '—'}</td></tr>`)}</tbody></table></div></section>
    <section class="panel"><div class="panel-head"><h2>${T('רכישות לפי מוצר וחודש', 'Purchases by product & month')}</h2><small class="muted">${T('יחידות · צבע כהה = יותר מכירות', 'Units · darker = more sales')}</small></div>
      <div class="tbl-wrap"><table class="tbl heat"><thead><tr><th>${T('מוצר', 'Product')}</th>${months.map((k) => html`<th>${monthName(k)}</th>`)}<th>${T('סה״כ', 'Total')}</th><th>${T('הכנסות', 'Revenue')}</th></tr></thead>
      <tbody>${rows.slice(0, showAll ? rows.length : 12).map((r) => html`<tr><td><b>${L(r.name)}</b></td>${months.map((k, i) => html`<td><span class="hc" style-a="${heat(r.months[k].q, mx).toFixed(2)}">${r.months[k].q}</span>${i ? html`<small>${delta(r.months[k].q, r.months[months[i - 1]].q)}</small>` : ''}</td>`)}<td><b>${r.total}</b></td><td>${m(r.rev)}</td></tr>`)}</tbody></table></div>${rows.length > 12 ? html`<button class="ax-showall" type="button" data-action="rall">${showAll ? T('הצגת 12 המובילים בלבד', 'Show the top 12 only') : T(`הצגת כל ${rows.length} המוצרים`, `Show all ${rows.length} products`)}</button>` : ''}</section>`,
    html`<div class="seg" role="group" aria-label="${T('טווח', 'Range')}">${[3, 6, 12].map((n) => html`<button aria-pressed="${n === range}" data-action="range" data-n="${n}">${n} ${T('חודשים', 'months')}</button>`)}</div>
    <button class="btn sm ghost" data-action="export-csv" data-range="${range}">${T('ייצוא לאקסל', 'Export CSV')}</button><button class="btn sm ghost" data-action="print">${ICON2.print}<span>${T('הדפסה', 'Print')}</span></button>`, T('ניתוח מכירות ורווחיות', 'Sales & profitability'));
}

export function reportCSV(range) {
  const months = lastMonths(range); const { prod } = stats(months);
  const q = (s) => `"${String(s).replace(/"/g, '""').replace(/^[=+\-@\t\r]/, "'$&")}"`;
  const lines = [[T('מוצר', 'Product'), ...months, T('סה״כ', 'Total')].map(q).join(',')];
  for (const p of Object.values(prod)) lines.push([L(p.name), ...months.map((k) => p.months[k].q), months.reduce((a, k) => a + p.months[k].q, 0)].map(q).join(','));
  return '﻿' + lines.join('\n');
}

// ---------- Products ----------
export function productsAdmin(cat = '', q = '', pv = 'grid', lim = 0) {
  const all = db.products();
  let list = all;
  if (cat) list = list.filter((p) => p.cat === cat);
  if (q) list = list.filter((p) => matchProduct(p, q) || p.id.includes(q.toLowerCase()));
  const per = 24; const shownN = Math.max(per, lim || 0); const full = list; list = list.slice(0, shownN);
  const stockCls = (p) => (p.quote ? '' : p.stock === 0 ? 'out' : p.stock <= 12 ? 'low' : 'ok');
  const range = (p) => { const ps = p.sizes.map((s) => s.price).filter(Boolean); return !ps.length ? T('הצעת מחיר', 'Quote') : Math.min(...ps) === Math.max(...ps) ? m(ps[0]) : `${m(Math.min(...ps))} – ${m(Math.max(...ps))}`; };
  const live = all.filter((p) => p.active !== false); const lowN = all.filter((p) => !p.quote && p.active !== false && p.stock > 0 && p.stock <= 12).length; const outN = all.filter((p) => !p.quote && p.active !== false && p.stock === 0).length;
  return shell('admin/products', T('מוצרים', 'Products'), html`
    <div class="ax-strip"><span class="s-all"><b>${all.length}</b>${T('מוצרים', 'products')}</span><span class="s-live"><b>${live.length}</b>${T('מוצגים באתר', 'live')}</span><span class="s-low"><b>${lowN}</b>${T('במלאי נמוך', 'low stock')}</span><span class="s-out"><b>${outN}</b>${T('אזלו', 'out')}</span><span class="s-off"><b>${all.length - live.length}</b>${T('מוסתרים', 'hidden')}</span></div>
    <nav class="bo-tabs" aria-label="${T('קטגוריות', 'Categories')}"><button aria-pressed="${!cat}" data-action="pcat" data-c="">${T('הכל', 'All')} <em>${all.length}</em></button>
      ${CATEGORIES.filter((c) => all.some((p) => p.cat === c.id)).map((c) => html`<button aria-pressed="${cat === c.id}" data-action="pcat" data-c="${c.id}">${L(c)} <em>${all.filter((p) => p.cat === c.id).length}</em></button>`)}</nav>
    ${pv === 'table' ? html`<section class="panel flush"><div class="tbl-wrap"><table class="tbl ptbl">
      <thead><tr><th></th><th>${T('מוצר', 'Product')}</th><th>${T('מחיר בסיס ₪', 'Base price ₪')}</th><th>${T('מלאי', 'Stock')}</th><th>${T('מוצג', 'Live')}</th><th></th></tr></thead>
      <tbody>${list.map((p) => html`<tr class="${p.active === false ? 'off' : ''}">
        <td><span class="thumb">${media(p)}</span></td>
        <td><b>${L(p.name)}</b><small class="block">${p.sub ? subName(p.sub) : L(CATEGORIES.find((c) => c.id === p.cat))}${p.sizes.length > 1 ? ` · ${p.sizes.length} ${T('גדלים', 'sizes')}` : ''}</small></td>
        <td>${p.quote ? html`<small class="muted">${T('הצעת מחיר', 'Quote')}</small>` : html`<input class="cell" type="number" min="0" value="${p.sizes[0].price}" data-input="p-price" data-id="${p.id}" aria-label="${T('מחיר', 'Price')} ${L(p.name)}">`}</td>
        <td>${p.quote ? '' : html`<input class="cell ${stockCls(p)}" type="number" min="0" value="${p.stock}" data-input="p-stock" data-id="${p.id}" aria-label="${T('מלאי', 'Stock')} ${L(p.name)}">`}</td>
        <td><label class="switch"><input type="checkbox" data-input="p-active" data-id="${p.id}" ${raw(p.active !== false ? 'checked' : '')}><span></span><span class="sr-only">${T('מוצג', 'Live')}</span></label></td>
        <td><button class="link-btn" data-action="edit-product" data-id="${p.id}">${T('עריכה מלאה', 'Edit')}</button></td></tr>`)}</tbody></table></div></section>` : html`
    <div class="pgrid">${list.map((p) => html`<article class="pcard ${p.active === false ? 'off' : ''}">
      <button class="pcard-img ${p.fit === 'contain' ? 'contain' : ''}" data-action="edit-product" data-id="${p.id}" aria-label="${T('עריכת', 'Edit')} ${L(p.name)}">${media(p)}</button>
      <div class="pcard-b"><small>${p.sub ? subName(p.sub) : L(CATEGORIES.find((c) => c.id === p.cat))}</small><b>${L(p.name)}</b>
        <div class="pcard-m"><span>${range(p)}</span>${p.quote ? '' : html`<span class="stock ${stockCls(p)}">${p.stock === 0 ? T('אזל', 'Out') : `${p.stock} ${T('במלאי', 'in stock')}`}</span>`}</div></div>
      <div class="pcard-f"><label class="switch"><input type="checkbox" data-input="p-active" data-id="${p.id}" ${raw(p.active !== false ? 'checked' : '')}><span></span>${p.active !== false ? T('מוצג', 'Live') : T('מוסתר', 'Hidden')}</label>
        <button class="link-btn" data-action="edit-product" data-id="${p.id}">${T('עריכה', 'Edit')}</button></div>
    </article>`)}</div>`}
    ${full.length > list.length ? html`<button class="ax-showall" type="button" data-action="more" data-k="plim" data-n="${shownN + per}">${T(`הצגת עוד ${Math.min(per, full.length - list.length)} מוצרים`, `Show ${Math.min(per, full.length - list.length)} more`)} <small>${T(`(${list.length} מתוך ${full.length})`, `(${list.length} of ${full.length})`)}</small></button>` : ''}`,
    html`<div class="seg" role="group" aria-label="${T('תצוגה', 'View')}"><button aria-pressed="${pv === 'grid'}" data-action="pv" data-v="grid">${T('כרטיסים', 'Cards')}</button><button aria-pressed="${pv === 'table'}" data-action="pv" data-v="table">${T('טבלה לעריכה מהירה', 'Quick-edit table')}</button></div>
    <label class="bo-field">${ICON2.search}<span class="sr-only">${T('חיפוש', 'Search')}</span><input id="pq" type="search" value="${q}" placeholder="${T('חיפוש מוצר', 'Search products')}" data-input="pq"></label>
    <button class="btn sm" data-action="edit-product" data-id="">${ICON2.plus}<span>${T('מוצר חדש', 'New product')}</span></button>`, `${full.length} ${T('מוצרים', 'products')}`);
}

export function productForm(p) {
  p ||= { id: '', cat: 'oils', name: { he: '', en: '' }, desc: { he: '', en: '' }, notes: [], sizes: [{ label: '100 מ"ל', price: 0, wholesale: 0, cost: 0 }], img: '', gallery: [], active: true, stock: 0 };
  const gallery = [...new Set([p.img, ...(p.gallery || [])].filter(Boolean))];
  const f = (n, l, v, type = 'text', extra = '') => html`<div class="field"><label for="pf-${n}">${l}</label><input class="input" id="pf-${n}" name="${n}" type="${type}" value="${v}" maxlength="300" ${raw(extra)}></div>`;
  const row = (s = {}) => html`<div class="srow"><input class="input" name="s_label" value="${s.label || ''}" aria-label="${T('גודל', 'Size')}" placeholder="${T('גודל', 'Size')}" maxlength="30"><input class="input" name="s_price" type="number" min="0" value="${s.price ?? ''}" aria-label="${T('מחיר', 'Price')}"><input class="input" name="s_shop" type="number" min="0" step="0.01" value="${s.shop ?? ''}" aria-label="${T('מחיר לחנויות', 'Shop price')}" placeholder="${T('חנויות', 'Shops')}"><input class="input" name="s_ws" type="number" min="0" step="0.01" value="${s.wholesale ?? ''}" aria-label="${T('סיטונאי', 'Wholesale')}"><input class="input" name="s_cost" type="number" min="0" value="${s.cost ?? ''}" aria-label="${T('עלות', 'Cost')}"><button type="button" class="srow-x" data-action="size-rm" aria-label="${T('הסרת גודל', 'Remove size')}">×</button></div>`;
  return html`<div class="modal-bg"><aside class="bo-drawer wide" role="dialog" aria-modal="true" aria-labelledby="pf-t">
    <header class="dr-head"><div><p class="bo-date">${p.id ? L(CATEGORIES.find((c) => c.id === p.cat)) : T('הוספה לקטלוג', 'Add to catalog')}</p><h2 id="pf-t">${p.id ? L(p.name) : T('מוצר חדש', 'New product')}</h2></div><button class="icon-x" data-action="modal-close" aria-label="${T('סגירה', 'Close')}">×</button></header>
    <form data-form="product" data-id="${p.id}" class="dr-body">
      <section class="dr-sec"><h3>${T('פרטים', 'Details')}</h3>
        <div class="row2">${f('he', T('שם בעברית', 'Hebrew name'), p.name.he, 'text', 'required')}${f('en', T('שם באנגלית', 'English name'), p.name.en)}</div>
        <div class="row2"><div class="field"><label for="pf-cat">${T('קטגוריה', 'Category')}</label><select class="input" id="pf-cat" name="cat">${CATEGORIES.map((c) => html`<option value="${c.id}" ${raw(p.cat === c.id ? 'selected' : '')}>${L(c)}</option>`)}</select></div>
        <div class="field"><label for="pf-tag">${T('תגית', 'Badge')}</label><select class="input" id="pf-tag" name="tag"><option value="">${T('ללא', 'None')}</option><option value="new" ${raw(p.tag === 'new' ? 'selected' : '')}>${T('חדש', 'New')}</option><option value="best" ${raw(p.tag === 'best' ? 'selected' : '')}>${T('רב מכר', 'Bestseller')}</option></select></div></div>
      </section>
      <section class="dr-sec"><h3>${T('גדלים ומחירים', 'Sizes & pricing')}</h3>
        <div class="srow head" aria-hidden="true"><span>${T('גודל', 'Size')}</span><span>${T('לצרכן ₪', 'Consumer ₪')}</span><span>${T('חנויות ₪', 'Shops ₪')}</span><span>${T('סיטונאי ₪', 'Wholesale ₪')}</span><span>${T('עלות ₪', 'Cost ₪')}</span><span></span></div>
        <div id="srows">${p.sizes.map(row)}</div>
        <button type="button" class="link-btn" data-action="size-add">+ ${T('הוספת גודל', 'Add size')}</button>
        <template id="srow-t">${row()}</template>
        <div class="row2">${f('was', T('מחיר רגיל ₪ — המחיר הראשי נשאר מחיר מועדון (ריק = אין הנחת מועדון)', 'Regular price ₪ — the main price is the club price (empty = no club discount)'), p.was || '', 'number', 'min="0"')}<span></span></div>
        <div class="row3 bz-rules-f">${f('min', T('מינימום הזמנה לעסקים', 'Business minimum'), p.min || '', 'number', 'min="0" max="9999" placeholder="1"')}${f('carton', T('יח׳ בקרטון (חנויות)', 'Units per carton (shops)'), p.carton || '', 'number', 'min="0" max="9999" placeholder="—"')}${f('deal', T('מבצע לעסקים (למשל 10+1)', 'Business deal (e.g. 10+1)'), p.deal || '', 'text', 'maxlength="9" pattern="\\d{1,3}\\s*\\+\\s*\\d{1,3}" placeholder="10+1"')}</div>
        <div class="row2">${f('stock', T('מלאי (יחידות)', 'Stock (units)'), p.stock ?? 0, 'number', 'min="0"')}<div class="field"><span class="lbl">${T('תצוגה באתר', 'Visibility')}</span><label class="switch big"><input type="checkbox" name="active" ${raw(p.active !== false ? 'checked' : '')}><span></span>${T('המוצר מוצג בחנות', 'Shown in store')}</label></div></div>
      </section>
      <section class="dr-sec"><h3>${T('פרופיל ריח (לסינון באתר)', 'Scent profile (shop filter)')}</h3>
        ${(() => { const sc = scentOf(p); return html`<div class="field"><span class="lbl">${T('עוצמה', 'Strength')}</span><div class="chips">${STRENGTHS.map(([v, h, e]) => html`<label class="chip"><input type="radio" name="strength" value="${v}" ${raw(sc.strength === v ? 'checked' : '')}><span>${T(h, e)}</span></label>`)}</div></div>
        <div class="field"><span class="lbl">${T('אופי', 'Character')}</span><div class="chips">${NOTES.map(([v, h, e]) => html`<label class="chip"><input type="checkbox" name="notes" value="${v}" ${raw(sc.notes.includes(v) ? 'checked' : '')}><span>${T(h, e)}</span></label>`)}</div></div>`; })()}
      </section>
      <section class="dr-sec"><h3>${T('תמונות', 'Images')}</h3>
        ${gallery.length ? html`<div class="img-pick" role="radiogroup" aria-label="${T('תמונה ראשית', 'Main image')}">${gallery.map((g) => html`<label><input type="radio" name="imgpick" value="${g}" ${raw(g === p.img ? 'checked' : '')}><img src="${small(g)}" alt="" width="120" height="120" loading="lazy"><span>${T('ראשית', 'Main')}</span></label>`)}</div>` : html`<p class="muted">${T('אין עדיין תמונות למוצר.', 'No images yet.')}</p>`}
        <details><summary>${T('נתיב תמונה ידני', 'Manual image path')}</summary>${f('img', T('נתיב (assets/products/…)', 'Path (assets/products/…)'), p.img)}</details>
      </section>
      <section class="dr-sec"><h3>${T('תיאור', 'Description')}</h3>
        <div class="field"><label for="pf-dhe">${T('עברית', 'Hebrew')}</label><textarea class="input" id="pf-dhe" name="dhe" rows="5" maxlength="4000">${p.desc.he}</textarea></div>
        <div class="field"><label for="pf-den">${T('אנגלית', 'English')}</label><textarea class="input" id="pf-den" name="den" rows="3" maxlength="4000">${p.desc.en}</textarea></div>
      </section>
      <p class="err" id="pf-err" role="alert"></p>
      <footer class="dr-foot">${p.id ? html`<button class="link-btn danger" type="button" data-action="del-product" data-id="${p.id}">${T('מחיקת מוצר', 'Delete product')}</button>` : html`<span></span>`}
        <div><button class="btn ghost sm" type="button" data-action="modal-close">${T('ביטול', 'Cancel')}</button><button class="btn sm" type="submit">${T('שמירה', 'Save')}</button></div></footer>
    </form></aside></div>`;
}

// ---------- Customers (retail / wholesale) ----------
const custStats = () => { const st = {}; for (const o of db.orders()) if (o.userId && o.status !== 'cancelled') { const x = (st[o.userId] ||= { n: 0, t: 0, last: 0 }); x.n++; x.t += o.total; x.last = Math.max(x.last, o.date); } return st; };
export function usersAdmin(q = '', tab = '', lim = 0) {
  const all = db.users().map(db.publicUser).filter((u) => ['customer', 'wholesale'].includes(u.role));
  const st = custStats(); const now = Date.now(); const tot = (u) => st[u.id]?.t || 0;
  const segs = [
    ['', T('כולם', 'All'), () => true],
    ['vip', 'VIP', (u) => tot(u) >= 1000],
    ['loyal', T('חוזרים', 'Returning'), (u) => (st[u.id]?.n || 0) >= 2],
    ['new', T('חדשים', 'New'), (u) => now - u.createdAt < 30 * DAY],
    ['sleep', T('לא קנו 4 חודשים', 'Dormant'), (u) => st[u.id] && now - st[u.id].last > 120 * DAY],
    ['none', T('עוד לא קנו', 'No orders yet'), (u) => !st[u.id]],
  ];
  const g = segs.find((x) => x[0] === tab) || segs[0];
  let list = all.filter(g[2]);
  if (q) list = list.filter((u) => smartHit(snorm(u.name + ' ' + u.email + ' ' + (u.phone || '') + ' ' + (u.biz || '')), snorm(q)) > 0);
  list.sort((a, b) => tot(b) - tot(a));
  const per = 30; const shown = list.slice(0, Math.max(per, lim || 0));
  const buyers = all.filter((u) => st[u.id]); const back = buyers.filter((u) => st[u.id].n >= 2).length;
  const tier = (u) => (tot(u) >= 1000 ? html`<em class="tier vip">${ICON3.crown}VIP</em>` : (st[u.id]?.n || 0) >= 2 ? html`<em class="tier loyal">${T('חוזר', 'Returning')}</em>` : now - u.createdAt < 30 * DAY ? html`<em class="tier new">${T('חדש', 'New')}</em>` : '');
  return shell('admin/users', T('לקוחות', 'Customers'), html`
    <section class="ax-kpis sm">
      <div class="ax-kpi k3"><div class="ax-kh"><i>${ICON.users}</i><small>${T('לקוחות רשומים', 'Customers')}</small></div>${cnt(all.length)}</div>
      <div class="ax-kpi k1"><div class="ax-kh"><i>${ICON3.crown}</i><small>${T('לקוחות VIP', 'VIP customers')}</small></div>${cnt(all.filter(segs[1][2]).length)}</div>
      <div class="ax-kpi k2"><div class="ax-kh"><i>${ICON3.heart}</i><small>${T('חוזרים לקנות', 'Come back')}</small></div><b class="ax-num">${buyers.length ? Math.round((back / buyers.length) * 100) : 0}%</b></div>
      <div class="ax-kpi k4"><div class="ax-kh"><i>${ICON3.msg}</i><small>${T('נרשמים לדיוור', 'Newsletter')}</small></div>${cnt(all.filter((u) => u.newsletter).length + db.clubList().length)}</div>
    </section>
    <nav class="ax-segs" aria-label="${T('קבוצות לקוחות', 'Customer groups')}">${segs.map(([k, l, f]) => html`<button type="button" aria-pressed="${g[0] === k}" data-action="utab" data-t="${k}">${l}<em>${all.filter(f).length}</em></button>`)}</nav>
    <ol class="ax-cust">${shown.map((u, i) => html`<li><button type="button" class="${u.blocked ? 'blocked' : ''}" data-action="cust-open" data-id="${u.id}">
      ${avatar(u.name)}<span class="cu-t"><b><span class="cu-nm">${u.name}</span>${tier(u)}</b><small>${u.phone || u.email}${u.city ? ` · ${u.city}` : ''}</small></span>
      <span class="cu-n"><b>${m(tot(u))}</b><small>${st[u.id] ? `${st[u.id].n} ${T('הזמנות', 'orders')} · ${ago(st[u.id].last)}` : T('עוד לא הזמין', 'No orders yet')}</small></span></button></li>`)}</ol>
    ${!shown.length ? html`<p class="ax-empty">${T('אין לקוחות בקבוצה הזאת', 'No customers in this group')}</p>` : ''}
    ${list.length > shown.length ? html`<button class="ax-showall" type="button" data-action="more" data-k="ulim" data-n="${shown.length + per}">${T(`הצגת עוד ${Math.min(per, list.length - shown.length)} לקוחות`, `Show ${Math.min(per, list.length - shown.length)} more`)} <small>${T(`(${shown.length} מתוך ${list.length})`, `(${shown.length} of ${list.length})`)}</small></button>` : ''}`,
    html`<label class="bo-field">${ICON2.search}<span class="sr-only">${T('חיפוש', 'Search')}</span><input id="uq" type="search" value="${q}" placeholder="${T('שם, אימייל, טלפון או עסק', 'Name, email, phone or business')}" data-input="uq"></label>`,
    T('לחיצה על לקוח פותחת את הכרטיס שלו', 'Tap a customer to open their card'));
}

export function customerDrawer(id) {
  const u = db.publicUser(db.users().find((x) => x.id === id)); if (!u) return '';
  const os = db.orders().filter((o) => o.userId === id);
  const st = custStats()[id] || { n: 0, t: 0 };
  const phone = (u.phone || '').replace(/\D/g, '').replace(/^0/, '');
  return html`<div class="modal-bg"><aside class="bo-drawer" role="dialog" aria-modal="true" aria-labelledby="cd-t">
    <header class="dr-head"><div class="who lg">${avatar(u.name)}<span><b id="cd-t">${u.name}</b><small>${roleName(u.role)} · ${T('הצטרף', 'Joined')} ${new Date(u.createdAt).toLocaleDateString(getLang())}</small></span></div><button class="icon-x" data-action="modal-close" aria-label="${T('סגירה', 'Close')}">×</button></header>
    <form class="dr-body" data-form="customer" data-id="${u.id}">
      <dl class="mini-stats"><div><dt>${T('הזמנות', 'Orders')}</dt><dd>${st.n}</dd></div><div><dt>${T('סה״כ רכישות', 'Spent')}</dt><dd>${m(st.t)}</dd></div><div><dt>${T('סל ממוצע', 'Avg.')}</dt><dd>${m(st.n ? Math.round(st.t / st.n) : 0)}</dd></div></dl>
      ${u.phone ? html`<div class="qa"><a class="btn sm ghost" href="tel:${u.phone}">${ICON.phone}<span>${u.phone}</span></a><a class="btn sm ghost" href="https://wa.me/972${phone}" target="_blank" rel="noopener noreferrer">${ICON2.wa}<span>WhatsApp</span></a></div>` : ''}
      <section class="dr-sec"><h3>${T('פרטים', 'Details')}</h3>
        <div class="row2"><div class="field"><label for="c-n">${T('שם', 'Name')}</label><input class="input" id="c-n" name="name" value="${u.name}" maxlength="80" required></div><div class="field"><label for="c-p">${T('טלפון', 'Phone')}</label><input class="input" id="c-p" name="phone" value="${u.phone || ''}" maxlength="20"></div></div>
        <div class="field"><label for="c-e">${T('אימייל', 'Email')}</label><input class="input" id="c-e" name="email" type="email" value="${u.email}" maxlength="120"></div>
        <div class="field"><label for="c-b">${T('שם עסק / ח.פ.', 'Business / VAT ID')}</label><input class="input" id="c-b" name="biz" value="${u.biz || ''}" maxlength="80"></div>
        <div class="field"><label for="c-note">${T('הערה פנימית', 'Internal note')}</label><textarea class="input" id="c-note" name="note" rows="2" maxlength="400">${u.note || ''}</textarea></div>
        <label class="switch big"><input type="checkbox" name="newsletter" ${raw(u.newsletter ? 'checked' : '')}><span></span>${T('מקבל דיוור', 'Newsletter')}</label>
      </section>
      <section class="dr-sec"><h3>${T('היסטוריית הזמנות', 'Order history')}</h3>
        ${os.length ? html`<ul class="feed">${os.slice(0, 12).map((o) => html`<li><button type="button" data-action="order-view" data-id="${o.id}"><span><b>#${o.num}</b><small>${dt(o.date)} · ${o.items.length} ${T('פריטים', 'items')}</small></span><span class="feed-r"><b>${m(o.total)}</b>${statusPill(o.status)}</span></button></li>`)}</ul>` : html`<p class="muted">${T('עדיין אין הזמנות', 'No orders yet')}</p>`}
      </section>
      <p class="err" id="cd-err" role="alert"></p>
      <footer class="dr-foot"><div><button type="button" class="link-btn" data-action="block-user" data-id="${u.id}">${u.blocked ? T('שחרור חסימה', 'Unblock') : T('חסימה', 'Block')}</button> <button type="button" class="link-btn danger" data-action="del-user" data-id="${u.id}">${T('מחיקה', 'Delete')}</button></div>
        <div><button class="btn ghost sm" type="button" data-action="modal-close">${T('ביטול', 'Cancel')}</button><button class="btn sm" type="submit">${T('שמירה', 'Save')}</button></div></footer>
    </form></aside></div>`;
}

// ---------- Team & roles ----------
export function teamAdmin() {
  const staff = db.users().map(db.publicUser).filter((u) => db.STAFF_ROLES.includes(u.role));
  const self = db.me();
  return shell('admin/team', T('צוות והרשאות', 'Team & roles'), html`
    <div class="roles">${db.STAFF_ROLES.map((r) => { const ppl = staff.filter((u) => u.role === r); return html`<section class="role-col">
      <header><b>${roleName(r)}</b><small>${T(...ROLE_DESC[r])}</small></header>
      ${ppl.map((u) => html`<button class="staff" data-action="staff-open" data-id="${u.id}">${avatar(u.name)}<span><b>${u.name}${u.id === self.id ? html` <em>(${T('את/ה', 'you')})</em>` : ''}</b><small>${u.email}</small></span>${u.blocked ? html`<span class="tag red">${T('מושבת', 'Disabled')}</span>` : ''}</button>`)}
      <button class="staff add" data-action="staff-open" data-id="" data-role="${r}">+ ${T('הוספת', 'Add')} ${roleName(r)}</button></section>`; })}</div>`,
    html`<button class="btn sm" data-action="staff-open" data-id="">${ICON2.plus}<span>${T('משתמש חדש', 'New user')}</span></button>`,
    T('מי יכול להיכנס לממשק ומה כל אחד רואה', 'Who can sign in and what each role sees'));
}

export function staffDrawer(id, role = 'orders') {
  const u = id ? db.publicUser(db.users().find((x) => x.id === id)) : { name: '', email: '', phone: '', role };
  const self = db.me(); const isSelf = u.id === self.id;
  return html`<div class="modal-bg"><aside class="bo-drawer" role="dialog" aria-modal="true" aria-labelledby="sd-t">
    <header class="dr-head"><div><p class="bo-date">${T('צוות', 'Team')}</p><h2 id="sd-t">${id ? u.name : T('משתמש חדש', 'New user')}</h2></div><button class="icon-x" data-action="modal-close" aria-label="${T('סגירה', 'Close')}">×</button></header>
    <form class="dr-body" data-form="staff" data-id="${id || ''}">
      <section class="dr-sec"><h3>${T('פרטים', 'Details')}</h3>
        <div class="field"><label for="s-n">${T('שם מלא', 'Full name')} *</label><input class="input" id="s-n" name="name" value="${u.name}" maxlength="80" required></div>
        <div class="row2"><div class="field"><label for="s-e">${T('אימייל (שם משתמש)', 'Email (login)')} *</label><input class="input" id="s-e" name="email" type="email" value="${u.email}" maxlength="120" required></div><div class="field"><label for="s-p">${T('טלפון נייד', 'Mobile')} *</label><input class="input" id="s-p" name="phone" type="tel" inputmode="tel" value="${u.phone || ''}" maxlength="20" required><small class="muted">${T('לקוד ה־SMS בכל כניסה', 'For the sign-in SMS code')}</small></div></div></section>
      <section class="dr-sec"><h3>${T('תפקיד והרשאות', 'Role & access')}</h3>
        <div class="role-pick">${db.STAFF_ROLES.map((r) => html`<label><input type="radio" name="role" value="${r}" ${raw(u.role === r ? 'checked' : '')} ${raw(isSelf ? 'disabled' : '')}><span><b>${roleName(r)}</b><small>${T(...ROLE_DESC[r])}</small></span></label>`)}</div>
        ${isSelf ? html`<p class="muted"><small>${T('לא ניתן לשנות את התפקיד של עצמך.', 'You cannot change your own role.')}</small></p>` : ''}</section>
      <section class="dr-sec"><h3>${id ? T('איפוס סיסמה', 'Reset password') : T('סיסמה ראשונית', 'Initial password')}</h3>
        <div class="field"><label for="s-pw">${id ? T('סיסמה חדשה (השאירו ריק כדי לא לשנות)', 'New password (leave empty to keep)') : T('סיסמה', 'Password') + ' *'}</label><input class="input" id="s-pw" name="password" type="text" autocomplete="new-password" minlength="8" maxlength="128" ${raw(id ? '' : 'required')}><small class="muted">${T('לפחות 8 תווים, אות ומספר. המשתמש יתבקש להחליף בכניסה הראשונה.', 'At least 8 chars, a letter and a number. User must change it on first login.')}</small></div></section>
      <p class="err" id="sd-err" role="alert"></p>
      <footer class="dr-foot"><div>${id && !isSelf ? html`<button type="button" class="link-btn" data-action="block-user" data-id="${id}">${u.blocked ? T('הפעלה מחדש', 'Enable') : T('השבתת גישה', 'Disable access')}</button> <button type="button" class="link-btn danger" data-action="del-user" data-id="${id}">${T('מחיקה', 'Delete')}</button>` : ''}</div>
        <div><button class="btn ghost sm" type="button" data-action="modal-close">${T('ביטול', 'Cancel')}</button><button class="btn sm" type="submit">${id ? T('שמירה', 'Save') : T('יצירת משתמש', 'Create user')}</button></div></footer>
    </form></aside></div>`;
}

// ---------- Orders ----------
export function ordersBoard(state) {
  const { view = 'queue', month = 'all', q = '', status = '', sel = new Set(), chan = 'all' } = state;
  const chanOf = (o) => o.channel || 'retail';
  const base = chan === 'all' ? db.orders() : db.orders().filter((o) => chanOf(o) === chan);
  let list = base;
  const months = [...new Set(list.map((o) => monthKey(o.date)))];
  if (month !== 'all') list = list.filter((o) => monthKey(o.date) === month);
  if (q) list = list.filter((o) => smartHit(snorm(o.num + ' ' + o.customer.name + ' ' + o.customer.phone + ' ' + o.customer.city), snorm(q)) > 0);
  const counts = Object.fromEntries(db.STATUSES.map((s) => [s, list.filter((o) => o.status === s).length]));
  const shownAll = status ? list.filter((o) => o.status === status) : list;
  const shown = shownAll.slice(0, 150);
  const next = { awaiting: 'new', new: 'processing', processing: 'ready', ready: 'shipped', shipped: 'delivered' };
  const nextLabel = { awaiting: T('אישור', 'Approve'), new: T('להכנה', 'Start'), processing: T('מוכן', 'Ready'), ready: T('נשלח', 'Shipped'), shipped: T('נמסר', 'Delivered') };
  const cols = ['awaiting', 'new', 'processing', 'ready', 'shipped', 'delivered'];
  const chanTag = (o) => (chanOf(o) === 'retail' ? '' : html`<i class="ch-tag ch-${chanOf(o)}">${chanOf(o) === 'shop' ? T('חנות', 'Shop') : T('סיטונאי', 'Wholesale')}</i>`);
  const ocard = (o) => html`<button class="ocard ${o.status === 'new' ? 'is-new' : ''}" data-action="order-view" data-id="${o.id}"><span class="oc-h"><b>#${o.num}</b>${o.status === 'new' ? html`<i class="new-tag">${T('חדשה', 'New')}</i>` : ''}<small>${dt(o.date)}</small></span><span class="oc-n">${o.customer.name}</span><span class="oc-f"><small>${o.customer.city} · ${o.items.reduce((a, i) => a + i.qty, 0)} ${T('פריטים', 'items')}</small><b>${m(o.total)}</b></span></button>`;
  const DAY = 864e5; const t0 = new Date(); t0.setHours(0, 0, 0, 0);
  const all = base;
  const late = (o) => ['new', 'processing'].includes(o.status) && Date.now() - o.date > DAY;
  const doneToday = all.filter((o) => (o.history || []).some((h) => h.at >= +t0 && h.s !== 'new')).length;
  const openNow = all.filter((o) => ['new', 'processing', 'ready'].includes(o.status)).length;
  const ticket = (o) => { const n = next[o.status]; const units = o.items.reduce((a, i) => a + i.qty, 0); return html`<article class="ticket ${late(o) ? 'late' : ''} ${o.status === 'new' ? 'is-new' : ''}" data-action="order-view" data-id="${o.id}" tabindex="0">
      <header><span class="t-no">#${o.num}</span>${o.status === 'new' ? html`<i class="new-tag">${T('חדשה', 'New')}</i>` : ''}${chanTag(o)}<span class="t-age">${ago(o.date)}</span></header>
      <p class="t-cust"><b>${o.customer.company || o.customer.name}</b><span>${o.customer.delivery === 'pickup' ? T('איסוף עצמי', 'Pickup') : o.customer.city}</span></p>
      <ul class="t-items">${o.items.slice(0, 3).map((i) => html`<li><span class="t-q">×${i.qty}</span><span>${L(i.name)}</span><small>${i.size !== 'יחידה' && i.size !== 'מארז' ? i.size : ''}</small></li>`)}${o.items.length > 3 ? html`<li class="t-more">+${o.items.length - 3} ${T('פריטים נוספים', 'more')}</li>` : ''}</ul>
      ${o.customer.notes ? html`<p class="t-note">${o.customer.notes}</p>` : ''}
      <footer><span class="t-sum">${m(o.total)}<small>${units} ${T('יח׳', 'pcs')}${o.payment !== 'paid' ? ' · ' + T('ממתין לתשלום', 'unpaid') : ''}</small></span>
        ${n ? html`<button class="t-go" data-action="order-status" data-id="${o.id}" data-s="${n}">${nextLabel[o.status]} <span aria-hidden="true">←</span></button>` : ''}</footer>
    </article>`; };
  const lanes = [
    ...(all.some((o) => o.status === 'awaiting') ? [['awaiting', T('עסקים — ממתינות לאישור', 'Business — awaiting approval'), T('לבדוק, לעדכן מחירים ולאשר', 'Review, adjust and approve'), all.filter((o) => o.status === 'awaiting')]] : []),
    ['late', T('דורש טיפול עכשיו', 'Needs attention now'), T('ממתינות מעל 24 שעות', 'Waiting over 24 hours'), all.filter(late)],
    ['new', T('חדשות', 'New'), T('לאשר ולהתחיל להכין', 'Confirm and start'), all.filter((o) => o.status === 'new' && !late(o))],
    ['processing', T('בהכנה', 'Preparing'), T('לארוז ולסמן כמוכן', 'Pack and mark ready'), all.filter((o) => o.status === 'processing' && !late(o))],
    ['ready', T('מוכנות לשליח', 'Ready for courier'), T('ממתינות לאיסוף', 'Awaiting pickup'), all.filter((o) => o.status === 'ready')],
  ];
  const queue = html`<section class="q-hero">
      <div><p class="q-k">${T('תור העבודה של היום', "Today's queue")}</p><h2>${openNow ? html`<span class="q-n">${openNow}</span> ${T('הזמנות פתוחות', 'open orders')}` : T('הכל טופל. כל הכבוד.', 'All clear. Nice work.')}</h2></div>
      <div class="q-prog"><span>${T('טופלו היום', 'Handled today')} <b>${doneToday}</b></span><i><b style-w="${Math.round((doneToday / Math.max(1, doneToday + openNow)) * 100)}"></b></i></div>
    </section>
    <div class="lanes">${lanes.map(([k, h, sub, os]) => html`<section class="lane l-${k}" aria-labelledby="ln-${k}"><header><h3 id="ln-${k}">${h}<em>${os.length}</em></h3><small>${sub}</small></header>
      ${os.length ? os.slice(0, 20).map(ticket) : html`<p class="lane-empty">${T('אין כאן כלום כרגע', 'Nothing here right now')}</p>`}${os.length > 20 ? html`<button class="link-btn" data-action="ov" data-v="list">${T('לכל', 'All')} ${os.length} ${T('ברשימה', 'in list')}</button>` : ''}</section>`)}</div>`;
  const body = view === 'queue' ? queue : view === 'board'
    ? html`<div class="kanban">${cols.map((c) => { const os = list.filter((o) => o.status === c); return html`<section class="col" aria-label="${statusLabel(c)}"><h3>${statusPill(c)}<span>${os.length}</span></h3>${os.slice(0, 30).map(ocard)}</section>`; })}</div>`
    : html`<section class="panel flush"><div class="tbl-wrap"><table class="tbl orders">
      <thead><tr><th class="ck"><input type="checkbox" data-input="sel-all" aria-label="${T('בחירת כל ההזמנות המוצגות', 'Select all shown')}" ${raw(shown.length && shown.every((o) => sel.has(o.id)) ? 'checked' : '')}></th><th>${T('הזמנה', 'Order')}</th><th>${T('לקוח', 'Customer')}</th><th>${T('פריטים', 'Items')}</th><th>${T('סכום', 'Total')}</th><th>${T('סטטוס', 'Status')}</th><th>${T('פעולה', 'Action')}</th></tr></thead>
      <tbody>${shown.map((o) => { const open = ['new', 'processing'].includes(o.status); const late = open && Date.now() - o.date > 864e5; return html`<tr data-action="order-view" data-id="${o.id}" class="clickable ${sel.has(o.id) ? 'sel' : ''} ${o.status === 'new' ? 'is-new' : ''}">
        <td class="ck" data-action="noop"><input type="checkbox" data-input="sel" data-id="${o.id}" aria-label="${T('בחירת הזמנה', 'Select order')} ${o.num}" ${raw(sel.has(o.id) ? 'checked' : '')}></td>
        <td><b class="num">#${o.num}</b>${o.status === 'new' ? html`<i class="new-tag">${T('חדשה', 'New')}</i>` : ''}${chanTag(o)}<small class="block">${open ? html`<span class="age ${late ? 'late' : ''}">${ago(o.date)}</span>` : dt(o.date)}</small></td>
        <td><div class="who">${avatar(o.customer.name)}<span><b>${o.customer.name}</b><small>${o.customer.city}</small></span></div></td>
        <td><small>${o.items.slice(0, 2).map((i) => L(i.name)).join(', ')}${o.items.length > 2 ? ` +${o.items.length - 2}` : ''}</small></td>
        <td><b>${m(o.total)}</b><small class="block">${o.payment === 'paid' ? T('שולם', 'Paid') : o.payment === 'refunded' ? T('זוכה', 'Refunded') : T('ממתין לתשלום', 'Awaiting payment')}</small></td>
        <td>${statusPill(o.status)}</td>
        <td>${next[o.status] ? html`<button class="btn sm ghost" data-action="order-status" data-id="${o.id}" data-s="${next[o.status]}">${nextLabel[o.status]}</button>` : ''}</td></tr>`; })}</tbody></table></div>
      <p class="muted pad">${shownAll.length} ${T('הזמנות', 'orders')} · ${m(shownAll.filter((o) => o.status !== 'cancelled').reduce((a, o) => a + o.total, 0))}${shownAll.length > shown.length ? ` · ${T('מוצגות', 'showing')} ${shown.length}` : ''}</p></section>`;
  const chans = [['all', T('הכל', 'All')], ['retail', T('פרטיים', 'Private')], ['shop', T('חנויות ועסקים', 'Shops')], ['wholesale', T('סיטונאים', 'Wholesale')]];
  return shell('orders', T('הזמנות', 'Orders'), html`
    <nav class="bo-tabs ch-tabs" aria-label="${T('סוג לקוח', 'Customer type')}">${chans.map(([k, n]) => html`<button aria-pressed="${chan === k}" data-action="oc-tab" data-c="${k}">${n} <em>${k === 'all' ? db.orders().length : db.orders().filter((o) => chanOf(o) === k).length}</em></button>`)}</nav>
    ${view === 'list' ? html`<nav class="bo-tabs" aria-label="${T('סטטוס', 'Status')}"><button aria-pressed="${!status}" data-action="os-tab" data-s="">${T('הכל', 'All')} <em>${list.length}</em></button>${db.STATUSES.map((s) => html`<button aria-pressed="${status === s}" data-action="os-tab" data-s="${s}" class="${s === 'new' && counts[s] ? 'hot' : ''}">${statusLabel(s)} <em>${counts[s]}</em></button>`)}</nav>` : ''}
    ${body}
    ${sel.size ? html`<div class="bulk" role="region" aria-label="${T('פעולות על הזמנות שנבחרו', 'Bulk actions')}"><b>${sel.size} ${T('נבחרו', 'selected')}</b>
      <label class="sr-only" for="bulk-st">${T('העברה לסטטוס', 'Move to status')}</label><select class="mini-sel" id="bulk-st" data-input="bulk-status"><option value="">${T('העברה לסטטוס…', 'Move to status…')}</option>${db.STATUSES.map((s) => html`<option value="${s}">${statusLabel(s)}</option>`)}</select>
      <button class="btn sm ghost" data-action="bulk-print">${ICON2.print}<span>${T('הדפסת תעודות משלוח', 'Print slips')}</span></button>
      <button class="link-btn" data-action="sel-clear">${T('ביטול בחירה', 'Clear')}</button></div>` : ''}`,
    html`<div class="seg" role="group" aria-label="${T('תצוגה', 'View')}"><button aria-pressed="${view === 'queue'}" data-action="ov" data-v="queue">${T('תור עבודה', 'Work queue')}</button><button aria-pressed="${view === 'list'}" data-action="ov" data-v="list">${T('רשימה', 'List')}</button><button aria-pressed="${view === 'board'}" data-action="ov" data-v="board">${T('לוח', 'Board')}</button></div>
    <label class="sr-only" for="om">${T('חודש', 'Month')}</label><select class="mini-sel" id="om" data-input="om"><option value="all">${T('כל התקופה', 'All time')}</option>${months.map((k) => html`<option value="${k}" ${raw(k === month ? 'selected' : '')}>${monthName(k)}</option>`)}</select>
    <label class="bo-field">${ICON2.search}<span class="sr-only">${T('חיפוש', 'Search')}</span><input id="oq" type="search" value="${q}" placeholder="${T('מספר, שם או טלפון', 'No., name or phone')}" data-input="oq"></label>`,
    T('ניהול, מעקב ומשלוח', 'Manage, track and ship'));
}

export function orderModal(id) {
  const o = db.orders().find((x) => x.id === id); if (!o) return '';
  const couriers = db.users().filter((u) => u.role === 'courier');
  const phone = o.customer.phone.replace(/\D/g, '').replace(/^0/, '');
  const waCust = `https://wa.me/972${phone}?text=${encodeURIComponent(`שלום ${o.customer.name}, כאן SAY Boutique לגבי הזמנה #${o.num}`)}`;
  const biz = (o.channel || 'retail') !== 'retail';
  const flow = biz ? ['awaiting', 'new', 'processing', 'ready', 'shipped', 'delivered'] : ['new', 'processing', 'ready', 'shipped', 'delivered'];
  const at = flow.indexOf(o.status);
  const editable = biz && o.payment !== 'paid' && o.status !== 'cancelled';
  const when = (s) => o.history.find((h) => h.s === s)?.at;
  return html`<div class="modal-bg"><aside class="bo-drawer" role="dialog" aria-modal="true" aria-labelledby="od-t">
    <header class="dr-head"><div><p class="bo-date">${dt(o.date)}</p><h2 id="od-t">${T('הזמנה', 'Order')} #${o.num}</h2></div><div class="dr-h-r">${statusPill(o.status)}<button class="icon-x" data-action="modal-close" aria-label="${T('סגירה', 'Close')}">×</button></div></header>
    <div class="dr-body">
      ${o.status !== 'cancelled' ? html`<ol class="stepper">${flow.map((s, i) => html`<li class="${i <= at ? 'done' : ''} ${i === at ? 'now' : ''}"><i></i><span>${statusLabel(s)}</span><small>${when(s) ? dt(when(s)) : ''}</small></li>`)}</ol>` : ''}
      <section class="dr-sec cust"><div class="who lg">${avatar(o.customer.company || o.customer.name)}<span><b>${o.customer.company || o.customer.name}</b><small>${[o.customer.company ? o.customer.name : '', o.customer.vat ? T(`ח.פ ${o.customer.vat}`, `No. ${o.customer.vat}`) : '', o.customer.email].filter(Boolean).join(' · ')}</small></span>${biz ? html`<i class="ch-tag ch-${o.channel}">${o.channel === 'shop' ? T('חנות', 'Shop') : T('סיטונאי', 'Wholesale')}</i>` : ''}</div>
        <p>${o.customer.delivery === 'pickup' ? PICKUP() : html`${o.customer.street}${o.customer.apt ? ', ' + o.customer.apt : ''}, ${o.customer.city}`}</p>
        ${o.customer.notes ? html`<p class="cnote">${T('הערה:', 'Note:')} ${o.customer.notes}</p>` : ''}
        <div class="qa"><a class="btn sm ghost" href="tel:${o.customer.phone}">${ICON.phone}<span>${o.customer.phone}</span></a><a class="btn sm ghost" href="${waCust}" target="_blank" rel="noopener noreferrer">${ICON2.wa}<span>WhatsApp</span></a></div></section>
      ${biz ? bizPanel(o) : ''}
      ${editable ? bizEditor(o) : html`<section class="dr-sec"><h3>${T('פריטים', 'Items')}</h3>
        <ul class="o-items">${o.items.map((i) => { const p = db.product(i.pid); return html`<li><span class="thumb">${p ? lineMedia(p, i.pid, i.opt, i.size) : ''}</span><span><b>${itemName(p, i.name)}</b><small>${[i.size !== 'יחידה' && i.size !== 'מארז' ? i.size : '', i.opt].filter(Boolean).join(' · ')}</small></span><span class="q">×${i.qty}</span><b>${m(i.price * i.qty)}</b></li>`; })}</ul>
        <dl class="o-tot"><div><dt>${T('סכום ביניים', 'Subtotal')}</dt><dd>${m(o.subtotal)}</dd></div>${o.discount ? html`<div><dt>${T('הנחת מועדון', 'Club discount')}</dt><dd>−${m(o.discount)}</dd></div>` : ''}<div><dt>${T('משלוח', 'Shipping')}</dt><dd>${o.shipping ? m(o.shipping) : T('חינם', 'Free')}</dd></div><div class="g"><dt>${T('סה״כ', 'Total')}</dt><dd>${m(o.total)}</dd></div></dl></section>`}
      <section class="dr-sec"><h3>${T('ניהול', 'Manage')}</h3><div class="row2">
        <div class="field"><label for="m-st">${T('סטטוס', 'Status')}</label><select class="input" id="m-st" data-input="m-status" data-id="${o.id}">${db.STATUSES.map((s) => html`<option value="${s}" ${raw(o.status === s ? 'selected' : '')}>${statusLabel(s)}</option>`)}</select></div>
        <div class="field"><label for="m-c">${T('שליח', 'Courier')}</label><select class="input" id="m-c" data-input="m-courier" data-id="${o.id}"><option value="">${T('לא שובץ', 'Unassigned')}</option>${couriers.map((c) => html`<option value="${c.id}" ${raw(o.courierId === c.id ? 'selected' : '')}>${c.name}</option>`)}</select></div></div></section>
    </div>
    <footer class="dr-foot no-print"><button class="btn sm ghost" data-action="print">${ICON2.print}<span>${T('תעודת משלוח', 'Packing slip')}</span></button>
      ${({ new: 'processing', processing: 'ready', ready: 'shipped', shipped: 'delivered' })[o.status] ? html`<button class="btn sm" data-action="order-status" data-id="${o.id}" data-s="${({ new: 'processing', processing: 'ready', ready: 'shipped', shipped: 'delivered' })[o.status]}" data-keep="1">${T('העברה ל', 'Move to ')}${statusLabel(({ new: 'processing', processing: 'ready', ready: 'shipped', shipped: 'delivered' })[o.status])}</button>` : ''}</footer>
  </aside></div>`;
}

// ---------- Business orders: approval, editing and payment (no payment until the owner approves) ----------
export const waHref = (phone, text) => `https://wa.me/972${String(phone || '').replace(/\D/g, '').replace(/^972/, '').replace(/^0/, '')}?text=${encodeURIComponent(text)}`;
export function bizSummary(o) {
  const rows = o.items.map((i) => `• ${itemName(db.product(i.pid), i.name)}${i.size && i.size !== 'יחידה' ? ` · ${i.size}` : ''}${i.opt ? ` · ${i.opt}` : ''} × ${i.qty}${i.free ? ' (מתנה)' : ` — ${m(i.price * i.qty)}`}`);
  return [`שלום ${o.customer.name || ''}, כאן SAY Boutique.`, `סיכום הזמנה #${o.num}${o.customer.company ? ` (${o.customer.company})` : ''}:`, '', ...rows, '',
    o.shipping ? `משלוח: ${m(o.shipping)}` : '', `סה״כ לתשלום: ${m(o.total)}`, o.customer.delivery === 'pickup' ? PICKUP() : '', '', 'אפשר לשלם בקישור לכרטיס אשראי, בהעברה בנקאית או במזומן. תודה!'].filter((x, i, a) => x || a[i - 1]).join('\n');
}
function bizPanel(o) {
  const paid = o.payment === 'paid';
  return html`<section class="dr-sec bz-pay"><h3>${T('תשלום', 'Payment')}</h3>
    <p class="bz-pst ${paid ? 'ok' : ''}">${paid ? html`<b>✓ ${T('שולם', 'Paid')}</b> ${o.payMethod ? payMethodName(o.payMethod) : ''}` : html`<b>${T('טרם שולם', 'Not paid yet')}</b> ${o.payMethod === 'link' ? T('· נשלח קישור לתשלום', '· payment link sent') : ''}`}</p>
    ${paid || o.status === 'cancelled' ? '' : html`<div class="qa wrap-qa">
      ${o.status === 'awaiting' ? html`<button class="btn sm" data-action="order-status" data-id="${o.id}" data-s="new" data-keep="1">${ICON.check}<span>${T('אישור ההזמנה', 'Approve the order')}</span></button>` : ''}
      <button class="btn sm gold" data-action="biz-paylink" data-id="${o.id}">${T('קישור לתשלום בכרטיס', 'Card payment link')}</button>
      <button class="btn sm ghost" data-action="biz-paid" data-id="${o.id}" data-m="transfer">${T('שולם בהעברה', 'Paid by transfer')}</button>
      <button class="btn sm ghost" data-action="biz-paid" data-id="${o.id}" data-m="cash">${T('שולם במזומן', 'Paid in cash')}</button></div>
      <div id="bz-link" class="bz-link" hidden></div>`}
    <div class="qa wrap-qa"><a class="btn sm ghost" href="${waHref(o.customer.phone, bizSummary(o))}" target="_blank" rel="noopener noreferrer">${ICON2.wa}<span>${T('שליחת סיכום בוואטסאפ', 'Send summary on WhatsApp')}</span></a>
      ${o.customer.email ? html`<a class="btn sm ghost" href="mailto:${o.customer.email}?subject=${encodeURIComponent(`SAY Boutique — הזמנה #${o.num}`)}&body=${encodeURIComponent(bizSummary(o))}">${T('שליחה במייל', 'Send by email')}</a>` : ''}</div></section>`;
}
function bizEditor(o) {
  const row = (i, n) => html`<div class="be-row" data-n="${n}"><span class="be-n"><b>${itemName(db.product(i.pid), i.name)}</b><small>${[i.size !== 'יחידה' ? i.size : '', i.opt].filter(Boolean).join(' · ')}</small></span>
    <label><span class="sr-only">${T('כמות', 'Quantity')}</span><input class="input" type="number" min="0" max="9999" step="1" name="qty" value="${i.qty}"></label>
    <label><span class="sr-only">${T('מחיר ליחידה', 'Unit price')}</span><input class="input" type="number" min="0" step="0.01" name="price" value="${i.price}"></label></div>`;
  return html`<section class="dr-sec"><h3>${T('פריטים — אפשר לעדכן לפני אישור', 'Items — adjust before approving')}</h3>
    <form class="be" data-form="biz-edit" data-id="${o.id}"><div class="be-head" aria-hidden="true"><span>${T('פריט', 'Item')}</span><span>${T('כמות', 'Qty')}</span><span>${T('מחיר ליח׳ ₪', 'Unit ₪')}</span></div>
      ${o.items.map(row)}
      <div class="be-row be-ship"><span class="be-n"><b>${T('משלוח', 'Delivery')}</b><small>${T('0 = ללא', '0 = none')}</small></span><span></span><label><span class="sr-only">${T('משלוח', 'Delivery')}</span><input class="input" type="number" min="0" step="0.01" name="ship" value="${o.shipping || 0}"></label></div>
      <p class="be-tot">${T('סה״כ', 'Total')} <b>${m(o.total)}</b> <small>${T('כמות 0 מסירה שורה', 'Qty 0 removes a line')}</small></p>
      <p class="err" id="be-err" role="alert"></p><button class="btn sm" type="submit">${T('שמירת השינויים', 'Save changes')}</button></form></section>`;
}

// ---------- Quote requests: every request from the business pages, with follow-up ----------
const qDay = (ts) => new Date(ts).toLocaleDateString(he() ? 'he-IL' : 'en-GB', { day: 'numeric', month: 'short' });
const kindLabel = (k) => (he() ? KINDS[k]?.he : KINDS[k]?.en) || k;
export function quotesAdmin(st = {}) {
  const { qs = '', qk = '' } = st;
  const all = db.quotes(); const fu = db.followUps();
  let list = all.filter((q) => (!qk || q.kind === qk));
  const counts = Object.fromEntries(db.QUOTE_STATUSES.map((s2) => [s2, list.filter((q) => q.status === s2).length]));
  if (qs === 'follow') list = fu; else if (qs) list = list.filter((q) => q.status === qs);
  const card = (q) => { const c = q.customer; const waiting = fu.includes(q);
    return html`<article class="qcard ${q.status === 'new' ? 'is-new' : ''} ${waiting ? 'is-fu' : ''}" data-action="quote-view" data-id="${q.id}" tabindex="0">
      <header><b>${T('בקשה', 'Request')} ${q.num}</b><i class="ch-tag ch-${q.kind}">${kindLabel(q.kind)}</i><span class="pill st-q-${q.status}"><i></i>${quoteStatus(q.status)}</span><small>${ago(q.date)}</small></header>
      <p class="qc-who"><b>${c.company || c.name}</b><span>${c.company ? c.name : ''}${c.vat ? ` · ${T('ח.פ', 'No.')} ${c.vat}` : ''}</span></p>
      <p class="qc-it">${q.items.slice(0, 3).map((i) => `${itemName(db.product(i.pid), i.name)}${i.size ? ` (${i.size})` : ''} ×${i.qty}`).join(' · ')}${q.items.length > 3 ? ` +${q.items.length - 3}` : ''}</p>
      <footer>${waiting ? html`<span class="fu-tag">${T('ממתינה לתשובה — לחזור ללקוח', 'Awaiting reply — follow up')}</span>` : html`<span>${c.delivery === 'pickup' ? T('איסוף עצמי', 'Pickup') : c.city || ''}</span>`}
        <span class="qa" data-action="noop"><a class="btn sm ghost" href="tel:${c.phone}" aria-label="${T('חיוג', 'Call')}">${ICON.phone}</a><a class="btn sm ghost" href="${waHref(c.phone, `שלום ${c.name || ''}, כאן SAY Boutique לגבי בקשה ${q.num} להצעת מחיר`)}" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp">${ICON2.wa}</a></span></footer></article>`; };
  const tabs = [['', T('הכל', 'All'), list.length], ['follow', T('לחזור אליהם', 'Follow up'), fu.length], ...db.QUOTE_STATUSES.map((s2) => [s2, quoteStatus(s2), counts[s2]])];
  return shell('admin/quotes', T('הצעות מחיר', 'Quotes'), html`
    ${fu.length ? html`<div class="bo-alert fu-alert" role="status">${ICON.bell}<span>${T(`${fu.length} הצעות נשלחו ועדיין אין תשובה. כדאי לחזור ללקוחות — ולסמן ״יצרתי קשר״.`, `${fu.length} offers sent with no reply yet. Follow up and mark "contacted".`)}</span><button class="link-btn" data-action="qs-tab" data-s="follow">${T('להצגה', 'Show')}</button></div>` : ''}
    <nav class="bo-tabs" aria-label="${T('סטטוס', 'Status')}">${tabs.map(([k, n, c]) => html`<button aria-pressed="${qs === k}" data-action="qs-tab" data-s="${k}" class="${(k === 'new' || k === 'follow') && c ? 'hot' : ''}">${n} <em>${c}</em></button>`)}</nav>
    ${list.length ? html`<div class="qgrid">${list.slice(0, 200).map(card)}</div>` : html`<section class="panel"><p class="lane-empty">${T('אין כאן בקשות כרגע. בקשות מעמודי הסיטונאים, החנויות וההשכרה יופיעו כאן.', 'No requests here yet. Requests from the wholesale, shops and rental pages show up here.')}</p></section>`}`,
    html`<label class="sr-only" for="qk">${T('עמוד', 'Page')}</label><select class="mini-sel" id="qk" data-input="qk"><option value="">${T('כל העמודים', 'All pages')}</option>${Object.keys(KINDS).map((k) => html`<option value="${k}" ${raw(qk === k ? 'selected' : '')}>${kindLabel(k)}</option>`)}</select>`,
    T('בקשות מהאתר, הצעות ומעקב', 'Website requests, offers and follow-up'));
}
// The offer: each requested line with a price (the account's list price when there is one), extra lines, a note.
export function quoteDrawer(id) {
  const q = db.quotes().find((x) => x.id === id); if (!q) return '';
  const c = q.customer; const role = KINDS[q.kind]?.role || '';
  const lines = q.offer?.lines || q.items.map((i) => { const p = db.product(i.pid); const s2 = p?.sizes.find((z) => z.label === i.size) || p?.sizes[0]; return { pid: i.pid, name: itemName(p, i.name), size: i.size || '', opt: i.opt || '', qty: i.qty, price: s2 && role ? db.bizPrice(s2, role) || '' : '' }; });
  const fu = db.followUps().includes(q);
  const row = (l, n) => html`<div class="be-row" data-n="${n}"><span class="be-n"><input class="input" name="name" value="${l.name}" maxlength="120" aria-label="${T('פריט', 'Item')}"><small>${[l.size, l.opt].filter(Boolean).join(' · ')}</small></span>
    <label><span class="sr-only">${T('כמות', 'Quantity')}</span><input class="input" type="number" min="0" max="99999" name="qty" value="${l.qty}"></label>
    <label><span class="sr-only">${T('מחיר ליחידה', 'Unit price')}</span><input class="input" type="number" min="0" step="0.01" name="price" value="${l.price}" placeholder="₪"></label></div>`;
  return html`<div class="modal-bg"><aside class="bo-drawer wide" role="dialog" aria-modal="true" aria-labelledby="qd-t">
    <header class="dr-head"><div><p class="bo-date">${dt(q.date)} · ${kindLabel(q.kind)}</p><h2 id="qd-t">${T('בקשה', 'Request')} ${q.num}</h2></div><div class="dr-h-r"><span class="pill st-q-${q.status}"><i></i>${quoteStatus(q.status)}</span><button class="icon-x" data-action="modal-close" aria-label="${T('סגירה', 'Close')}">×</button></div></header>
    <div class="dr-body">
      ${fu ? html`<div class="bo-alert fu-alert" role="status">${ICON.bell}<span>${T(`ההצעה נשלחה ב־${qDay(q.offerSentAt)} ועדיין אין תשובה.`, `Offer sent on ${qDay(q.offerSentAt)}, no reply yet.`)}</span></div>` : ''}
      <section class="dr-sec cust"><div class="who lg">${avatar(c.company || c.name)}<span><b>${c.company || c.name}</b><small>${[c.company ? c.name : '', c.vat ? `${T('ח.פ', 'No.')} ${c.vat}` : '', c.email].filter(Boolean).join(' · ')}</small></span></div>
        <p>${c.delivery === 'pickup' ? PICKUP() : [c.street, c.city].filter(Boolean).join(', ') || T('כתובת לא צוינה', 'No address given')} · ${T('מעדיפים', 'Prefers')}: ${({ whatsapp: 'WhatsApp', phone: T('טלפון', 'Phone'), email: T('מייל', 'Email') })[c.contact] || 'WhatsApp'}</p>
        ${c.note ? html`<p class="cnote">${T('הערה:', 'Note:')} ${c.note}</p>` : ''}
        <div class="qa"><a class="btn sm ghost" href="tel:${c.phone}">${ICON.phone}<span>${c.phone}</span></a><a class="btn sm ghost" href="${waHref(c.phone, `שלום ${c.name || ''}, כאן SAY Boutique לגבי בקשה ${q.num} להצעת מחיר`)}" target="_blank" rel="noopener noreferrer">${ICON2.wa}<span>WhatsApp</span></a>
          ${q.userId ? html`<span class="ok-tag">${T('מחובר לחשבון עסקי', 'Linked to a business account')}</span>` : html`<button class="btn sm ghost" data-action="quote-acct" data-id="${q.id}">${ICON.biz}<span>${T('פתיחת חשבון עסקי', 'Open a business account')}</span></button>`}</div></section>
      <section class="dr-sec"><h3>${T('ההצעה', 'The offer')}</h3>
        <form class="be" data-form="quote-offer" data-id="${q.id}"><div class="be-head" aria-hidden="true"><span>${T('פריט', 'Item')}</span><span>${T('כמות', 'Qty')}</span><span>${T('מחיר ליח׳ ₪', 'Unit ₪')}</span></div>
          <div id="qo-rows">${lines.map(row)}</div>
          <template id="qo-t">${row({ name: '', qty: 1, price: '' }, 'x')}</template>
          <button type="button" class="link-btn" data-action="qo-line">+ ${T('הוספת שורה', 'Add a line')}</button>
          <div class="row2"><div class="field"><label for="qo-pay">${T('אמצעי תשלום', 'Payment method')}</label><select class="input" id="qo-pay" name="pay">${[['link', T('קישור לכרטיס אשראי (אפשר בתשלומים)', 'Card link (instalments)')], ['transfer', T('העברה בנקאית', 'Bank transfer')], ['cash', T('מזומן', 'Cash')]].map(([v, n]) => html`<option value="${v}" ${raw(q.offer?.pay === v ? 'selected' : '')}>${n}</option>`)}</select></div>
            <div class="field"><label for="qo-days">${T('זמן אספקה', 'Lead time')}</label><input class="input" id="qo-days" name="lead" maxlength="60" value="${q.offer?.lead || ''}" placeholder="${T('למשל: 3–5 ימי עסקים', 'e.g. 3–5 business days')}"></div></div>
          <div class="field"><label for="qo-note">${T('הערה פנימית', 'Internal note')}</label><textarea class="input" id="qo-note" name="note" rows="2" maxlength="1000">${q.note}</textarea></div>
          <p class="be-tot">${T('סה״כ ההצעה', 'Offer total')} <b id="qo-sum">${q.offerTotal != null ? m(q.offerTotal) : '—'}</b></p>
          <p class="err" id="qo-err" role="alert"></p>
          <div class="qa wrap-qa"><button class="btn sm" type="submit" name="go" value="save">${T('שמירה', 'Save')}</button><button class="btn sm gold" type="submit" name="go" value="wa">${ICON2.wa}<span>${T('שמירה ושליחה בוואטסאפ', 'Save & send on WhatsApp')}</span></button>${c.email ? html`<button class="btn sm ghost" type="submit" name="go" value="mail">${T('שמירה ושליחה במייל', 'Save & send by email')}</button>` : ''}</div>
        </form></section>
      <section class="dr-sec"><h3>${T('מעקב', 'Follow-up')}</h3>
        <div class="qa wrap-qa"><button class="btn sm ghost" data-action="quote-set" data-id="${q.id}" data-s="contacted">${ICON.check}<span>${T('יצרתי קשר', 'I made contact')}</span></button>
          <button class="btn sm ghost" data-action="quote-set" data-id="${q.id}" data-s="won">${T('נסגר — הלקוח אישר', 'Won — approved')}</button>
          <button class="btn sm ghost" data-action="quote-set" data-id="${q.id}" data-s="lost">${T('לא רלוונטי', 'Not relevant')}</button></div>
        <ol class="q-hist">${(q.history || []).slice().reverse().map((h) => html`<li><b>${quoteStatus(h.s)}</b><small>${dt(h.at)}${h.by ? ` · ${h.by}` : ''}</small></li>`)}</ol></section>
    </div></aside></div>`;
}
export function offerText(q, lines, pay, lead) {
  const c = q.customer; const tot = lines.reduce((a, l) => a + (+l.price || 0) * l.qty, 0);
  return [`שלום ${c.name || ''}, כאן SAY Boutique 🌿`, `הצעת מחיר לבקשה ${q.num}${c.company ? ` (${c.company})` : ''}:`, '',
    ...lines.map((l) => `• ${l.name}${l.size ? ` · ${l.size}` : ''}${l.opt ? ` · ${l.opt}` : ''} × ${l.qty}${+l.price ? ` — ${m(l.price)} ליח׳` : ''}`), '',
    tot ? `סה״כ: ${m(tot)}` : '', lead ? `זמן אספקה: ${lead}` : '', `תשלום: ${({ link: 'קישור לכרטיס אשראי (אפשר בתשלומים)', transfer: 'העברה בנקאית', cash: 'מזומן' })[pay] || 'קישור לכרטיס אשראי'}`,
    c.delivery === 'pickup' ? PICKUP() : '', '', 'לאישור — פשוט עונים להודעה הזו. תודה!'].filter((x, i, a) => x || a[i - 1]).join('\n');
}

// ---------- Business accounts: the owner opens them by hand (also from the tablet in the shop) ----------
export function bizAdmin(list = null, pre = {}) {
  const sug = pre.password || '';
  return shell('admin/biz', T('חשבונות עסקיים', 'Business accounts'), html`
    <section class="panel"><h2 class="panel-h">${T('פתיחת חשבון חדש', 'Open a new account')}</h2>
      <form class="bz-new" data-form="biz-user" novalidate>
        <div class="row2"><div class="field"><label for="bn-biz">${T('שם העסק', 'Business name')}</label><input class="input" id="bn-biz" name="biz" maxlength="80" value="${pre.biz || ''}" autocomplete="off"></div>
          <div class="field"><label for="bn-vat">${T('ח.פ / ע.מ', 'Company no.')}</label><input class="input" id="bn-vat" name="vat" maxlength="9" inputmode="numeric" value="${pre.vat || ''}" autocomplete="off"></div></div>
        <div class="row2"><div class="field"><label for="bn-name">${T('איש קשר', 'Contact name')} *</label><input class="input" id="bn-name" name="name" maxlength="80" required value="${pre.name || ''}" autocomplete="off"></div>
          <div class="field"><label for="bn-ph">${T('טלפון נייד', 'Mobile')} *</label><input class="input" id="bn-ph" name="phone" type="tel" maxlength="20" required value="${pre.phone || ''}" autocomplete="off"></div></div>
        <div class="row2"><div class="field"><label for="bn-em">${T('אימייל (שם המשתמש)', 'Email (username)')} *</label><input class="input" id="bn-em" name="email" type="email" maxlength="120" required value="${pre.email || ''}" autocomplete="off"></div>
          <div class="field"><label for="bn-role">${T('סוג חשבון', 'Account type')}</label><select class="input" id="bn-role" name="role"><option value="shop" ${raw(pre.role === 'shop' ? 'selected' : '')}>${T('חנות / עסק — מחירי חנויות', 'Shop — shop prices')}</option><option value="wholesale" ${raw(pre.role === 'wholesale' ? 'selected' : '')}>${T('סיטונאי / מפיץ — מחירי סיטונאות', 'Wholesale — wholesale prices')}</option></select></div></div>
        <div class="field"><label for="bn-pw">${T('סיסמה ראשונית', 'First password')} *</label><span class="pw-gen"><input class="input" id="bn-pw" name="password" type="text" minlength="6" maxlength="40" required value="${sug}" autocomplete="off"><button type="button" class="btn sm ghost" data-action="bn-gen">${T('יצירת סיסמה', 'Generate')}</button></span>
          <small class="muted">${T('שלחו ללקוח את שם המשתמש והסיסמה (למשל בוואטסאפ). בקשות קודמות מאותו טלפון יצורפו לחשבון.', 'Send the customer the username and password (e.g. on WhatsApp). Earlier requests from the same phone join the account.')}</small></div>
        <p class="err" id="bn-err" role="alert"></p><button class="btn" type="submit">${T('פתיחת החשבון', 'Open the account')}</button></form>
      <div id="bn-done" hidden></div></section>
    <section class="panel flush"><h2 class="panel-h pad">${T('החשבונות הקיימים', 'Existing accounts')}</h2>
      ${list === null ? html`<p class="muted pad">${T('טוען…', 'Loading…')}</p>` : list.length ? html`<div class="tbl-wrap"><table class="tbl"><thead><tr><th>${T('עסק', 'Business')}</th><th>${T('איש קשר', 'Contact')}</th><th>${T('סוג', 'Type')}</th><th>${T('נפתח', 'Opened')}</th></tr></thead>
        <tbody>${list.map((u) => html`<tr><td><b>${u.biz || '—'}</b><small class="block">${u.vat ? `${T('ח.פ', 'No.')} ${u.vat}` : ''}</small></td><td>${u.name}<small class="block">${u.phone} · ${u.email}</small></td><td><i class="ch-tag ch-${u.role}">${roleName(u.role)}</i></td><td><small>${u.createdAt ? qDay(u.createdAt) : ''}</small></td></tr>`)}</tbody></table></div>` : html`<p class="muted pad">${T('עוד אין חשבונות עסקיים.', 'No business accounts yet.')}</p>`}</section>`,
    '', T('חנויות, סיטונאים ומפיצים', 'Shops, wholesale and distributors'));
}

// ---------- Back-office popups: new orders and quotes, and the daily follow-up reminder ----------
export function newPop(items) {
  return html`<div class="np" role="status" aria-live="polite"><p class="np-h">${ICON.bell}<b>${items.length === 1 ? T('חדש באתר', 'New on the site') : T(`${items.length} חדשים באתר`, `${items.length} new on the site`)}</b><button class="np-x" data-action="np-close" aria-label="${T('סגירה', 'Close')}">×</button></p>
    ${items.slice(0, 4).map((x) => html`<button class="np-i" data-action="${x.type === 'o' ? 'np-order' : 'quote-view'}" data-id="${x.id}"><span><b>${x.type === 'o' ? `${T('הזמנה', 'Order')} #${x.num}` : `${T('בקשה להצעה', 'Quote request')} ${x.num}`}</b><small>${x.who}${x.total ? ` · ${m(x.total)}` : ''}</small></span><em>${T('לפתיחה', 'Open')} ←</em></button>`)}</div>`;
}
export function remindModal() {
  const fu = db.followUps(); const fresh = db.quotes().filter((q) => q.status === 'new');
  return html`<div class="modal-bg"><div class="oln up rm" role="dialog" aria-modal="true" aria-labelledby="rm-t">
    <div class="up-top"><p class="up-ok">${T('תזכורת יומית', 'Daily reminder')}</p><button class="up-x" data-action="modal-close" aria-label="${T('סגירה', 'Close')}">×</button></div>
    <h2 class="lx-t" id="rm-t">${T('לקוחות שמחכים לך', 'Customers waiting for you')}</h2>
    ${fu.length ? html`<h3>${T('הצעות שנשלחו ועדיין אין תשובה', 'Offers sent, no reply yet')}</h3><ul class="rm-l">${fu.map((q) => html`<li><button class="link-btn" data-action="quote-view" data-id="${q.id}"><b>${q.customer.company || q.customer.name}</b><small>${T('בקשה', 'Request')} ${q.num} · ${T('נשלחה', 'sent')} ${qDay(q.offerSentAt)}</small></button><a class="btn sm ghost" href="tel:${q.customer.phone}">${ICON.phone}</a><button class="btn sm ghost" data-action="quote-set" data-id="${q.id}" data-s="contacted" data-pop="1">${T('יצרתי קשר', 'Contacted')}</button></li>`)}</ul>` : ''}
    ${fresh.length ? html`<h3>${T('בקשות חדשות שעוד לא טופלו', 'New requests not handled yet')}</h3><ul class="rm-l">${fresh.slice(0, 8).map((q) => html`<li><button class="link-btn" data-action="quote-view" data-id="${q.id}"><b>${q.customer.company || q.customer.name}</b><small>${T('בקשה', 'Request')} ${q.num} · ${ago(q.date)}</small></button><a class="btn sm ghost" href="tel:${q.customer.phone}">${ICON.phone}</a></li>`)}</ul>` : ''}
    <a class="up-go" href="#/admin/quotes" data-action="modal-close">${T('לכל הצעות המחיר', 'All quotes')}</a></div></div>`;
}

// ---------- Courier (mobile-first) ----------
export function courierView(tab = 'todo') {
  const u = db.me();
  let list = db.orders().filter((o) => ['ready', 'shipped'].includes(o.status) || (tab === 'done' && o.status === 'delivered'));
  if (u.role === 'courier') list = list.filter((o) => !o.courierId || o.courierId === u.id);
  const todo = list.filter((o) => o.status !== 'delivered');
  const done = list.filter((o) => o.status === 'delivered' && Date.now() - o.date < 7 * 864e5);
  const shown = tab === 'done' ? done : todo.sort((a, b) => a.customer.city.localeCompare(b.customer.city, 'he'));
  const addr = (o) => `${o.customer.street}, ${o.customer.city}`;
  return shell('courier', T('המשלוחים שלי', 'My deliveries'), html`<div class="courier">
    <div class="seg" role="group"><button aria-pressed="${tab === 'todo'}" data-action="ctab" data-t="todo">${T('לביצוע', 'To do')} (${todo.length})</button><button aria-pressed="${tab === 'done'}" data-action="ctab" data-t="done">${T('נמסרו השבוע', 'Delivered')}</button></div>
    ${tab === 'todo' && todo.length > 1 ? html`<p><a class="btn block ghost" target="_blank" rel="noopener noreferrer" href="https://www.google.com/maps/dir/${todo.map((o) => encodeURIComponent(addr(o))).join('/')}">${T('מסלול לכל הכתובות (Google Maps)', 'Route all stops (Google Maps)')}</a></p>` : ''}
    ${shown.length ? shown.map((o) => html`<article class="dcard"><div class="panel-head"><h3>${o.customer.name}</h3><span class="pill st-${o.status}">${statusLabel(o.status)}</span></div>
      <div class="addr">${addr(o)}${o.customer.apt ? html` · ${o.customer.apt}` : ''}</div>
      <small class="muted">#${o.num} · ${o.items.reduce((a, i) => a + i.qty, 0)} ${T('פריטים', 'items')}${o.payment !== 'paid' ? html` · <b>${T('לגבות', 'Collect')} ${m(o.total)}</b>` : ''}</small>
      ${o.customer.notes ? html`<p class="cnote"><small>${T('הערה:', 'Note:')} ${o.customer.notes}</small></p>` : ''}
      ${tab === 'todo' ? html`<div class="big">
        <a href="https://waze.com/ul?q=${encodeURIComponent(addr(o))}&navigate=yes" target="_blank" rel="noopener noreferrer">${ICON.nav}Waze</a>
        <a href="tel:${o.customer.phone}">${ICON.phone}${T('חיוג', 'Call')}</a>
        ${o.status === 'ready' ? html`<button data-action="order-status" data-id="${o.id}" data-s="shipped">${ICON.box}${T('נאסף', 'Picked up')}</button>` : html`<button class="done" data-action="order-status" data-id="${o.id}" data-s="delivered">${ICON.check}${T('נמסר', 'Delivered')}</button>`}
      </div>` : ''}</article>`) : html`<p class="muted">${T('אין משלוחים כרגע', 'No deliveries right now')}</p>`}
  </div>`);
}

export const orderAlertLink = (o) => `https://wa.me/${PHONE_INTL}?text=${encodeURIComponent(`הזמנה חדשה #${o.num}\n${o.customer.name} · ${o.customer.phone}\n${o.customer.street}, ${o.customer.city}\nסה"כ: ${o.total}₪`)}`;

export function packingSlips(ids) {
  const os = db.orders().filter((o) => ids.includes(o.id));
  return html`${os.map((o) => html`<section class="slip"><header><img src="assets/img/logo-wide.webp" alt="" width="180" height="68"><div><h2>${T('תעודת משלוח', 'Packing slip')} #${o.num}</h2><p>${dt(o.date)}</p></div></header>
    <p><b>${o.customer.name}</b> · ${o.customer.phone}<br>${o.customer.street}${o.customer.apt ? ', ' + o.customer.apt : ''}, ${o.customer.city}${o.customer.notes ? html`<br>${T('הערה:', 'Note:')} ${o.customer.notes}` : ''}</p>
    <table><thead><tr><th>${T('פריט', 'Item')}</th><th>${T('גודל / פרטים', 'Size / details')}</th><th>${T('כמות', 'Qty')}</th></tr></thead><tbody>${o.items.map((i) => html`<tr><td>${itemName(db.product(i.pid), i.name)}</td><td>${[i.size, i.opt].filter(Boolean).join(' · ')}</td><td>${i.qty}</td></tr>`)}</tbody></table></section>`)}`;
}

export function reviewsAdmin() {
  db.seedReviewDrafts();
  const order = { pending: 0, draft: 1, approved: 2, hidden: 3 };
  const l = db.reviews().sort((a, b) => order[a.status] - order[b.status] || b.at - a.at);
  const prods = db.products().filter((p) => p.active !== false).sort((a, b) => L(a.name).localeCompare(L(b.name), 'he'));
  const lab = { pending: T('ממתינה לאישור', 'Pending'), approved: T('מפורסמת באתר', 'Published'), hidden: T('מוסתרת', 'Hidden'), draft: T('טיוטה — לעריכה', 'Draft — edit me') };
  return shell('admin/reviews', T('ביקורות', 'Reviews'), html`
    <p class="rv-intro">${T('טיוטות הן תבניות כתיבה: החליפו בשם ובמילים של לקוח אמיתי (באישורו), שמרו ואשרו. ביקורות מהאתר מגיעות לכאן לאישור.', 'Drafts are writing templates: replace with a real customer\'s name and words (with consent), save and approve.')}</p>
    <div class="rv-admin">${l.map((r) => html`<form class="panel rv-edit ${r.status}" data-form="rv-edit" data-id="${r.id}">
      <div class="rv-edit-h"><span class="pill">${lab[r.status]}</span>${'★'.repeat(r.rating)}</div>
      <div class="row2"><div class="field"><label>${T('שם', 'Name')}</label><input class="input" name="name" value="${r.name}" maxlength="60"></div><div class="field"><label>${T('עיר', 'City')}</label><input class="input" name="city" value="${r.city || ''}" maxlength="40"></div></div>
      <div class="row2"><div class="field"><label>${T('דירוג', 'Rating')}</label><select class="input" name="rating">${[5, 4, 3, 2, 1].map((n) => html`<option value="${n}" ${raw(r.rating === n ? 'selected' : '')}>${n}</option>`)}</select></div>
      <div class="field"><label>${T('על איזה מוצר', 'Product')}</label><select class="input" name="pid"><option value="">${T('כללי — על החנות', 'General — the shop')}</option>${prods.map((p) => html`<option value="${p.id}" ${raw(r.pid === p.id ? 'selected' : '')}>${L(p.name)}</option>`)}</select></div></div>
      <div class="field"><label>${T('טקסט', 'Text')}</label><textarea class="input" name="text" rows="3" maxlength="600">${r.text}</textarea></div>
      <div class="row-acts"><button class="btn sm ghost" type="submit">${T('שמירה', 'Save')}</button>${r.status !== 'approved' ? html`<button class="btn sm" type="button" data-action="rv-ok" data-id="${r.id}" ${raw(r.name === 'שם הלקוח' ? 'disabled title="יש להחליף את השם בשם הלקוח"' : '')}>${T('פרסום באתר', 'Publish')}</button>` : html`<button class="btn sm ghost" type="button" data-action="rv-hide" data-id="${r.id}">${T('הסתרה', 'Hide')}</button>`}<button class="link-btn danger" type="button" data-action="rv-del" data-id="${r.id}">${T('מחיקה', 'Delete')}</button></div>
    </form>`)}</div>`);
}
