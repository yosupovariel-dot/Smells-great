// Business pages — wholesale & distributors, shops & businesses, rental. Each has a catalog that fills a quote cart,
// opened from a half-circle tab on the left edge. Guests send a quote request (no prices shown); a signed-in shop or
// wholesale account sees its own prices and can send an order that waits for the owner's approval — no payment until then.
import { html, raw, money, PHONE_DISPLAY, PHONE_INTL } from './util.js?v=270101123544';
import { L, getLang } from './i18n.js?v=270101123544';
import { CATEGORIES } from './data.js?v=270101123544';
import * as db from './db.js?v=270101123544';
import { media, small, subName, colourMap, swatch, areaOf, shortN, absUrl, waLink, svgI, smartHit, snorm, WA_SVG, statusLabel } from './views-shop.js?v=270101123544';

const he = () => getLang() === 'he';
const T = (a, b) => (he() ? a : b);
const m = (n) => money(n, getLang());
const arrow = () => (he() ? '←' : '→');

export const PICKUP = () => T('איסוף עצמי בשוהם — מעלות 34, בתיאום מראש', 'Self-pickup in Shoham — Ma\'alot 34, by appointment');
export const KINDS = {
  ws: { he: 'סיטונאים ומפיצים', en: 'Wholesale & distributors', role: 'wholesale', path: 'wholesale' },
  shop: { he: 'חנויות ועסקים', en: 'Shops & businesses', role: 'shop', path: 'stores' },
  rent: { he: 'השכרה', en: 'Rental', role: '', path: 'rental' },
};
const kindName = (k) => (he() ? KINDS[k].he : KINDS[k].en);
const RENT = ['say-400', 'say-300', 'say-ads', 'say-150', 'say-100', 'say-style', 'say-fresh', 'say-room-office'];

// ---------- The quote cart (one per page kind, kept on this device) ----------
try { ['say9_qt_rent', 'say9_qt_ws'].forEach((k) => localStorage.removeItem(k)); } catch {}   // the earlier quote lists
const QK = (k) => 'say9_qc_' + k;
const sameLine = (a, b) => a.pid === b.pid && (a.size || '') === (b.size || '') && (a.opt || '') === (b.opt || '');
export function qcGet(kind) {
  try { const l = JSON.parse(localStorage.getItem(QK(kind)) || '[]'); return Array.isArray(l) ? l.filter((i) => i && db.product(i.pid) && Number.isInteger(i.qty) && i.qty > 0).slice(0, 120) : []; } catch { return []; }
}
export function qcSet(kind, l) { try { localStorage.setItem(QK(kind), JSON.stringify(l.filter((i) => i.qty > 0).slice(0, 120))); } catch {} document.dispatchEvent(new CustomEvent('qc')); }
export function qcPut(kind, it, set = false) {
  const l = qcGet(kind); const ex = l.find((x) => sameLine(x, it)); const q = Math.max(0, Math.min(9999, Math.floor(it.qty) || 0));
  if (ex) ex.qty = set ? q : Math.min(9999, ex.qty + q); else if (q) l.push({ pid: it.pid, size: it.size || '', opt: it.opt || '', qty: q });
  qcSet(kind, l); return l;
}
// Prices show only to a signed-in account of the page's kind (wholesale on the wholesale page, shop on the shops page).
export const bizRole = (kind) => { const r = db.me()?.role; return r && KINDS[kind]?.role === r ? r : ''; };
const unitsOf = (kind, pid) => qcGet(kind).filter((i) => i.pid === pid).reduce((a, i) => a + i.qty, 0);

// ---------- Catalog ----------
const isOil = (p) => p.cat === 'oils' && !p.picks;
export const mlOf = (label) => { const r = /([\d.]+)\s*(ליטר|מ"ל|מ״ל)/.exec(String(label || '')); return r ? +r[1] * (r[2] === 'ליטר' ? 1000 : 1) : 0; };
const inKind = (kind, p) => p.active !== false && !p.addon && !p.removed && p.cat !== 'custom'
  && (kind === 'ws' ? true : kind === 'shop' ? p.cat !== 'glass' : RENT.includes(p.id));
// Oils by volume: shops take 1 L / 500 / 250 / 100 ml (branded bottles); wholesale also the 5 L jerrycan.
export const kindSizes = (kind, p) => (!isOil(p) ? p.sizes : p.sizes.filter((s) => (kind === 'shop' ? [1000, 500, 250, 100].includes(mlOf(s.label)) : mlOf(s.label) >= 100)).sort((a, b) => mlOf(b.label) - mlOf(a.label)));
const volName = (label) => (mlOf(label) === 5000 ? T('ג׳ריקן 5 ליטר', '5 L jerrycan') : he() ? label : label.replace('ליטר', 'L').replace(/מ["״]ל/, 'ml'));
// Minimum per product; shops order by the carton.
const minOf = (kind, p) => (kind === 'rent' ? 1 : db.bizMin(p));
const stepOf = (kind, p) => db.bizCarton(p, kind === 'shop' ? 'shop' : '');
const startOf = (kind, p) => { const mn = minOf(kind, p), st = stepOf(kind, p); return Math.ceil(mn / st) * st; };
// Round a typed amount to the product's rules (0 clears the line).
export function fitQty(kind, p, n) { n = Math.max(0, Math.min(9999, Math.floor(+n) || 0)); if (!n) return 0; const st = stepOf(kind, p); n = Math.ceil(n / st) * st; return Math.max(n, startOf(kind, p)); }
export function stepQty(kind, p, n, d) { const st = stepOf(kind, p); if (d > 0) return n ? Math.min(9999, n + st) : startOf(kind, p); const x = n - st; return x < startOf(kind, p) ? (kind === 'rent' ? 1 : 0) : x; }

const kindList = (kind) => db.products().filter((p) => inKind(kind, p));
function cardInfo(kind, p) {
  if (isOil(p)) return kind === 'shop' ? T('1 ליטר · 500 · 250 · 100 מ״ל', '1 L · 500 · 250 · 100 ml') : T('ג׳ריקן 5 ליטר · 1 ליטר · בקבוקים', '5 L jerrycan · 1 L · bottles');
  const bits = [areaOf(p) || (p.sub ? subName(p.sub) : '')];
  if (kind !== 'rent' && db.bizMin(p) > 1) bits.push(T(`מינימום ${db.bizMin(p)}`, `Min. ${db.bizMin(p)}`));
  if (kind === 'shop' && stepOf(kind, p) > 1) bits.push(T(`קרטון ${stepOf(kind, p)} יח׳`, `Carton of ${stepOf(kind, p)}`));
  return bits.filter(Boolean).join(' · ');
}
function bizCard(kind, p, role) {
  const n = unitsOf(kind, p.id); const prices = role ? kindSizes(kind, p).map((s) => db.bizPrice(s, role)).filter((x) => x > 0) : [];
  const many = kindSizes(kind, p).length > 1;
  return html`<button type="button" class="bcard" data-action="bz-open" data-pid="${p.id}" aria-haspopup="dialog">
    <span class="bcard-im">${media(p)}${p.deal ? html`<i class="bcard-deal">${T('מבצע', 'Deal')} ${p.deal}</i>` : ''}<em class="bcard-n" ${raw(n ? '' : 'hidden')}>×${n}</em></span>
    <b class="bcard-t">${isOil(p) ? `${T('תמצית', 'Oil')} ${shortN(p)}` : L(p.name)}</b><small>${cardInfo(kind, p)}</small>
    ${role ? html`<span class="bcard-p">${prices.length ? html`${many ? html`<small>${T('החל מ־', 'From ')}</small>` : ''}${m(Math.min(...prices))}` : T('מחיר בהצעה', 'Price on request')}</span>` : ''}
    <i class="bcard-plus" aria-hidden="true">+</i></button>`;
}
export function bizCards(kind, cat = '', q = '', lim = 36) {
  const role = bizRole(kind); const nq = snorm(q);
  let list = kindList(kind).filter((p) => !cat || p.cat === cat);
  if (nq) list = list.map((p) => ({ p, s: smartHit(snorm(`${p.name.he} ${p.name.en || ''} ${p.sub || ''}`), nq) })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).map((x) => x.p);
  if (!list.length) return html`<p class="bc-none">${T('לא נמצאו מוצרים. נסו מילה אחרת — או כתבו לנו מה אתם מחפשים בהערות להצעה.', 'Nothing found. Try another word — or tell us what you need in the quote notes.')}</p>`;
  return html`${list.slice(0, lim).map((p) => bizCard(kind, p, role))}${list.length > lim ? html`<button type="button" class="bc-more" data-action="bc-more">${T(`הצגת עוד ${list.length - lim} מוצרים`, `Show ${list.length - lim} more`)} <span aria-hidden="true">↓</span></button>` : ''}`;
}
export function bizCatalog(kind, cat = '', q = '', lim = 36) {
  const all = kindList(kind); const cats = CATEGORIES.filter((c) => all.some((p) => p.cat === c.id));
  return html`<div class="bc" data-kind="${kind}">
    <div class="bc-bar">${cats.length > 1 ? html`<div class="bc-chips" role="group" aria-label="${T('קטגוריות', 'Categories')}">${[['', T('הכל', 'All')], ...cats.map((c) => [c.id, c[getLang()] || c.he])].map(([id, nm]) => html`<button type="button" class="bc-chip" data-action="bc-cat" data-c="${id}" aria-pressed="${cat === id}">${nm}</button>`)}</div>` : ''}
      <label class="bc-s"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><input type="search" data-input="bc-q" value="${q}" placeholder="${T(`חיפוש בין ${all.length} מוצרים…`, `Search ${all.length} products…`)}" aria-label="${T('חיפוש מוצר', 'Search products')}" autocomplete="off"></label></div>
    <div class="bc-grid" id="bc-grid" aria-live="polite">${bizCards(kind, cat, q, lim)}</div></div>`;
}

// ---------- Product window: photos, specs, volumes or size / colour, quantity, add to the quote, share ----------
export function bizModal(pid, kind) {
  const p = db.product(pid); if (!p) return '';
  const role = bizRole(kind); const l = qcGet(kind); const cmap = colourMap(p);
  const pics = [...new Set([p.pack, p.img, ...(isOil(p) ? kindSizes(kind, p).map((s) => s.bottle) : []), ...(p.gallery || [])].filter(Boolean))].slice(0, 12);
  const col = p.options?.find((o) => o.name?.he === 'צבע');
  const sz = kindSizes(kind, p); const lead = ((he() || !p.desc?.en ? p.desc?.he : p.desc.en) || '').split('\n')[0].split('. ')[0];
  const rules = [kind !== 'rent' && db.bizMin(p) > 1 ? T(`מינימום ${db.bizMin(p)} יח׳`, `Minimum ${db.bizMin(p)}`) : '', stepOf(kind, p) > 1 ? T(`לפי קרטונים של ${stepOf(kind, p)}`, `In cartons of ${stepOf(kind, p)}`) : '', p.deal ? T(`מבצע ${p.deal}`, `Deal ${p.deal}`) : ''].filter(Boolean);
  const stepper = (val, attrs) => html`<span class="qo-step"><button type="button" data-action="bz-step" data-d="-1" aria-label="${T('פחות', 'Less')}">−</button><input class="bz-in" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="4" value="${val}" data-input="bz-n" ${raw(attrs)}><button type="button" data-action="bz-step" data-d="1" aria-label="${T('עוד', 'More')}">+</button></span>`;
  const vol = isOil(p) && kind !== 'rent';
  return html`<div class="modal-bg on-bg"><div class="oln up qm bz" role="dialog" aria-modal="true" aria-labelledby="qm-t" data-pid="${p.id}" data-kind="${kind}">
    <div class="up-top"><p class="up-ok qm-k">${kindName(kind)}</p><span class="bz-tools"><button type="button" class="bz-share" data-action="bz-share" data-pid="${p.id}" aria-label="${T('שיתוף קישור למוצר', 'Share a link to this product')}">${svgI('<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4"/>')}<span>${T('שיתוף', 'Share')}</span></button><button class="up-x" data-action="modal-close" aria-label="${T('סגירה', 'Close')}">×</button></span></div>
    <div class="qm-grid">
      <div class="qm-media">
        <div class="qm-stage"><div class="qm-gal" tabindex="0" aria-label="${T('תמונות', 'Photos')}">${pics.map((src, i) => html`<figure class="qm-s" data-i="${i}" data-col="${cmap ? cmap.col(src) : ''}" data-ang="${cmap ? cmap.ang(src) : ''}"><img src="${small(src)}" alt="${L(p.name)}" ${raw(i ? 'loading="lazy"' : '')} width="600" height="600"></figure>`)}</div>
          ${pics.length > 1 ? html`<button type="button" class="qm-arr prev" data-action="qm-step" data-d="-1" aria-label="${T('התמונה הקודמת', 'Previous image')}">${svgI('<path d="M9 6l6 6-6 6"/>')}</button><button type="button" class="qm-arr next" data-action="qm-step" data-d="1" aria-label="${T('התמונה הבאה', 'Next image')}">${svgI('<path d="M15 6l-6 6 6 6"/>')}</button>` : ''}</div>
        ${pics.length > 1 ? html`<div class="qm-ths" role="group" aria-label="${T('תמונות', 'Photos')}">${pics.map((src, i) => html`<button type="button" data-action="qm-th" data-i="${i}" aria-pressed="${i === 0}" aria-label="${T('תמונה', 'Image')} ${i + 1}"><img src="${small(src)}" alt="" loading="lazy" width="90" height="90"></button>`)}</div>` : ''}
      </div>
      <div class="qm-info">
        <h2 class="qm-t" id="qm-t">${isOil(p) ? `${T('תמצית', 'Oil')} ${shortN(p)}` : L(p.name)}</h2>
        ${areaOf(p) ? html`<p class="qm-area">${subName(p.sub)} · <b>${areaOf(p)}</b></p>` : ''}
        ${lead ? html`<p class="qm-lead">${lead.replace(/\.$/, '')}.</p>` : ''}
        ${p.specs?.length ? html`<table class="spec-tbl qm-spec"><tbody>${p.specs.slice(0, 6).map(([k, v]) => html`<tr><th scope="row">${k}</th><td>${v}</td></tr>`)}</tbody></table>` : ''}
        ${rules.length ? html`<p class="bz-rules">${rules.map((r) => html`<span>${r}</span>`)}</p>` : ''}
        ${vol ? html`<fieldset class="bz-vols"><legend>${T('בחרו נפח וכמות', 'Pick volume and quantity')}</legend>${sz.map((s) => { const have = l.find((i) => i.pid === p.id && i.size === s.label)?.qty || 0; const pr = role ? db.bizPrice(s, role) : 0;
            return html`<div class="bz-v" data-size="${s.label}" data-price="${pr}"><span class="bz-vl"><b>${volName(s.label)}</b>${role ? html`<small>${pr ? m(pr) : T('מחיר בהצעה', 'On request')}</small>` : ''}</span>${stepper(have, `aria-label="${T('כמות', 'Quantity')} — ${volName(s.label)}"`)}</div>`; })}
            <p class="bz-sum" id="bz-sum" aria-live="polite"></p></fieldset>`
          : html`${col ? html`<fieldset class="qm-col"><legend>${T('צבע', 'Colour')}</legend>${col.values.map((v, i) => html`<label><input type="radio" name="qm-c" value="${v.he}" data-input="qm-c" ${raw(i ? '' : 'checked')}><span><i class="sw ${swatch(v.he)}" aria-hidden="true"></i>${L(v)}</span></label>`)}</fieldset>` : ''}
            ${sz.length > 1 ? html`<div class="field bz-size"><label for="bz-sz">${T('מידה / דגם', 'Size / model')}</label><select class="input" id="bz-sz" data-input="bz-sz">${sz.map((s) => html`<option value="${s.label}" data-price="${role ? db.bizPrice(s, role) : 0}">${he() ? s.label : s.labelEn || s.label}</option>`)}</select></div>` : ''}
            <div class="qm-row"><span class="qm-l">${T('כמות', 'Quantity')}${role ? html` <em class="bz-each" id="bz-each"></em>` : ''}</span>${stepper(startOf(kind, p), `id="bz-one" aria-label="${T('כמות', 'Quantity')}"`)}</div>`}
        <button class="up-go qm-add" type="button" data-action="bz-add" data-pid="${p.id}">${vol ? T('עדכון הצעת המחיר', 'Update the quote') : T('הוספה להצעת מחיר', 'Add to quote')} <span aria-hidden="true">${arrow()}</span></button>
        <p class="qm-done" role="status" hidden><b>✓ ${T('נוסף להצעת המחיר', 'Added to your quote')}</b><span><button type="button" data-action="modal-close">${T('המשך בחירה', 'Keep choosing')}</button><button type="button" data-action="qc-open">${T('לצפייה בהצעה', 'View the quote')}</button></span></p>
      </div>
    </div>
  </div></div>`;
}

// ---------- The side cart: half-circle tab on the left, a drawer with the list, the details form and the result ----------
const BAG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l-1 13H6z"/><path d="M9 8V6a3 3 0 016 0v2"/></svg>';
export function qcShell(kind) {
  const n = qcGet(kind).length;
  return html`<button type="button" class="qc-tab" data-action="qc-toggle" aria-controls="qc" aria-expanded="false"><span class="qc-bag">${raw(BAG)}<em class="qc-n" ${raw(n ? '' : 'hidden')}>${n}</em></span><span class="qc-lbl">${T('הצעת מחיר', 'Quote')}</span><i class="qc-arr" aria-hidden="true">${svgI('<path d="M9 6l6 6-6 6"/>')}</i><span class="sr-only">${T('פתיחת הצעת המחיר', 'Open the quote')}</span></button>
  <aside class="qc" id="qc" aria-label="${T('הצעת המחיר שלי', 'My quote')}" data-kind="${kind}" inert><div class="qc-in" id="qc-in">${qcBody(kind)}</div></aside>`;
}
const litres = (lines) => lines.reduce((a, i) => a + mlOf(i.size) * i.qty, 0) / 1000;
export function qcBody(kind, step = 'list', extra = {}) {
  const l = qcGet(kind); const role = bizRole(kind); const tt = role ? db.bizTotals(l, role) : null;
  const head = (title, back) => html`<header class="qc-h">${back ? html`<button type="button" class="qc-back" data-action="qc-step-to" data-s="list" aria-label="${T('חזרה לרשימה', 'Back to the list')}">${svgI('<path d="M9 6l6 6-6 6"/>')}</button>` : ''}<div><p class="qc-k">${kindName(kind)}</p><h2>${title}</h2></div><button type="button" class="qc-x" data-action="qc-toggle" aria-label="${T('סגירה', 'Close')}">${svgI('<path d="M15 6l-6 6 6 6"/>')}</button></header>`;
  if (step === 'done') {
    const order = extra.mode === 'order';
    return html`${head(order ? T('ההזמנה נקלטה', 'Order received') : T('הבקשה התקבלה', 'Request received'))}
      <div class="qc-done"><i aria-hidden="true">✓</i>
        ${order ? html`<h3>${T(`הזמנה #${extra.num} — ממתינה לאישור`, `Order #${extra.num} — awaiting approval`)}</h3><p>${T(`סה״כ ${m(extra.total)}. נעבור על ההזמנה, נאשר ונשלח לכם קישור לתשלום בכרטיס אשראי (אפשר בתשלומים) — או העברה בנקאית / מזומן.`, `Total ${m(extra.total)}. We will review, approve and send a card payment link (instalments available) — or pay by bank transfer / cash.`)}</p><a class="btn block" href="#/account/orders" data-action="qc-toggle">${T('מעקב אחרי ההזמנות שלי', 'Track my orders')}</a>`
          : html`<h3>${T(`בקשה מספר ${extra.num}`, `Request no. ${extra.num}`)}</h3><p>${T('הבקשה נשמרה אצלנו ונחזור אליכם בהקדם עם הצעה מסודרת. רוצים להאיץ? שלחו לנו אותה גם בוואטסאפ:', 'We saved your request and will reply soon with a proper offer. In a hurry? Send it on WhatsApp too:')}</p>
            <a class="btn wa-btn wa-gold block" href="${extra.wa}" target="_blank" rel="noopener noreferrer">${raw(WA_SVG)}<span>${T('שליחה גם בוואטסאפ', 'Also send on WhatsApp')}</span></a>`}
        <button type="button" class="link-btn" data-action="qc-toggle">${T('המשך גלישה', 'Keep browsing')}</button></div>`;
  }
  if (step === 'form') {
    const u = db.me(); const addr = (u?.addresses || []).find((a) => a.def) || u?.addresses?.[0] || {};
    const order = extra.mode === 'order';
    return html`${head(order ? T('שליחת הזמנה', 'Send the order') : T('פרטים לשליחת הבקשה', 'Your details'), true)}
      <form class="qcf" data-form="qc" data-kind="${kind}" data-mode="${order ? 'order' : 'quote'}" novalidate>
        ${order ? html`<p class="qcf-sum">${T(`${l.length} שורות · סה״כ ${m(tt.total)} · ללא תשלום עכשיו`, `${l.length} lines · total ${m(tt.total)} · no payment now`)}</p>` : ''}
        <div class="row2"><div class="field"><label for="qf-co">${T('שם החברה / העסק', 'Company / business')}</label><input class="input" id="qf-co" name="company" maxlength="80" autocomplete="organization" value="${u?.biz || ''}"></div>
          <div class="field"><label for="qf-vat">${T('ח.פ / ע.מ', 'Company no.')} <em class="opt">${T('רשות', 'optional')}</em></label><input class="input" id="qf-vat" name="vat" maxlength="9" inputmode="numeric" pattern="[0-9]*" value="${u?.vat || ''}"></div></div>
        <div class="row2"><div class="field"><label for="qf-nm">${T('איש קשר', 'Contact name')}</label><input class="input" id="qf-nm" name="name" maxlength="80" autocomplete="name" required value="${u?.name || ''}"></div>
          <div class="field"><label for="qf-ph">${T('טלפון', 'Phone')}</label><input class="input" id="qf-ph" name="phone" type="tel" maxlength="20" autocomplete="tel" inputmode="tel" required value="${u?.phone || ''}"></div></div>
        <div class="field"><label for="qf-em">${T('אימייל', 'Email')} <em class="opt">${T('רשות', 'optional')}</em></label><input class="input" id="qf-em" name="email" type="email" maxlength="120" autocomplete="email" value="${/@/.test(u?.email || '') ? u.email : ''}"></div>
        ${order ? '' : html`<fieldset class="qcf-r"><legend>${T('איך נחזור אליכם?', 'How should we reply?')}</legend>${[['whatsapp', 'WhatsApp'], ['phone', T('שיחת טלפון', 'Phone call')], ['email', T('אימייל', 'Email')]].map(([v, n], i) => html`<label><input type="radio" name="contact" value="${v}" ${raw(i ? '' : 'checked')}><span>${n}</span></label>`)}</fieldset>`}
        <fieldset class="qcf-r qcf-del"><legend>${T('משלוח או איסוף', 'Delivery or pickup')}</legend>
          <label><input type="radio" name="delivery" value="ship" data-input="qc-del" checked><span>${T('משלוח לכתובת העסק', 'Delivery to the business')}</span></label>
          <label><input type="radio" name="delivery" value="pickup" data-input="qc-del"><span>${PICKUP()}</span></label></fieldset>
        <div class="row2 qcf-addr"><div class="field"><label for="qf-ct">${T('עיר', 'City')}</label><input class="input" id="qf-ct" name="city" maxlength="60" autocomplete="address-level2" value="${addr.city || ''}"></div>
          <div class="field"><label for="qf-st">${T('רחוב ומספר', 'Street and number')}</label><input class="input" id="qf-st" name="street" maxlength="120" autocomplete="address-line1" value="${addr.street || ''}"></div></div>
        <div class="field"><label for="qf-nt">${T('הערות', 'Notes')} <em class="opt">${T('רשות', 'optional')}</em></label><textarea class="input" id="qf-nt" name="note" maxlength="500" rows="2" placeholder="${T('מועד מבוקש, סוג העסק, כל מה שיעזור לנו…', 'Preferred date, type of business, anything that helps…')}"></textarea></div>
        <p class="qcf-err" role="alert"></p>
        <button class="btn block gold qcf-go" type="submit">${order ? T('שליחת הזמנה (ללא תשלום)', 'Send the order (no payment)') : T('שליחת בקשה להצעת מחיר', 'Send the quote request')}</button>
        <p class="qcf-fine">${order ? T('ההזמנה תיקלט כ״ממתינה לאישור״. התשלום רק אחרי אישור: קישור לכרטיס אשראי, העברה בנקאית או מזומן.', 'The order is saved as "awaiting approval". Payment only after approval: card link, bank transfer or cash.') : T('בלי התחייבות ובלי תשלום. הפרטים משמשים רק כדי לחזור אליכם עם ההצעה.', 'No commitment, no payment. Your details are used only to reply with the offer.')}</p>
      </form>`;
  }
  // The list, grouped by product (a scent's volumes together), with quantities that follow the product's rules.
  const groups = []; l.forEach((i, n) => { let g = groups.find((x) => x.pid === i.pid); if (!g) groups.push(g = { pid: i.pid, rows: [] }); g.rows.push({ ...i, n }); });
  const units = l.reduce((a, i) => a + i.qty, 0); const lt = litres(l.filter((i) => isOil(db.product(i.pid))));
  const priceOf = (i) => { const s = db.product(i.pid)?.sizes.find((x) => x.label === i.size) || (!i.size && db.product(i.pid)?.sizes.length === 1 ? db.product(i.pid).sizes[0] : null); return role && s ? db.bizPrice(s, role) : 0; };
  const canOrder = role && l.length && tt && !tt.missing && tt.total > 0;
  return html`${head(T('הצעת המחיר שלי', 'My quote'))}
    ${l.length ? html`<div class="qc-list">${groups.map((g) => { const p = db.product(g.pid); return html`<section class="qcg"><header><span class="qcg-im"><img src="${small(p.img)}" alt="" loading="lazy" width="80" height="80"></span><b>${isOil(p) ? `${T('תמצית', 'Oil')} ${shortN(p)}` : L(p.name)}</b></header>
        ${g.rows.map((i) => { const pr = priceOf(i); return html`<div class="qcl"><span class="qcl-t">${[i.size ? volName(i.size) : '', i.opt].filter(Boolean).join(' · ') || T('יחידה', 'Unit')}${role ? html`<small>${pr ? m(pr * i.qty) : T('בהצעה', 'On request')}</small>` : ''}</span>
          <span class="qo-step"><button type="button" data-action="qc-step" data-i="${i.n}" data-d="-1" aria-label="${T('פחות', 'Less')}">−</button><input class="qcl-in" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="4" value="${i.qty}" data-input="qc-n" data-i="${i.n}" aria-label="${T('כמות', 'Quantity')}"><button type="button" data-action="qc-step" data-i="${i.n}" data-d="1" aria-label="${T('עוד', 'More')}">+</button></span>
          <button type="button" class="qcl-x" data-action="qc-rm" data-i="${i.n}" aria-label="${T('הסרה', 'Remove')}">×</button></div>`; })}
        ${p.deal && role ? html`<p class="qcg-deal">${T(`מבצע ${p.deal} — יחידות המתנה יתווספו להזמנה`, `Deal ${p.deal} — free units are added to the order`)}</p>` : ''}</section>`; })}</div>
      <div class="qc-foot"><p class="qc-tot"><span>${T(`${l.length} שורות · ${units} יח׳`, `${l.length} lines · ${units} units`)}${lt ? ` · ${T(`${+lt.toFixed(2)} ליטר תמציות`, `${+lt.toFixed(2)} L of oils`)}` : ''}</span>${role && tt.total ? html`<b>${m(tt.total)}</b>` : ''}</p>
        ${role && tt.missing ? html`<p class="qc-note">${T('חלק מהפריטים עדיין בלי מחיר לעסק — נשלח אותם כבקשה להצעת מחיר.', 'Some items have no business price yet — they go as a quote request.')}</p>` : ''}
        ${canOrder ? html`<button type="button" class="btn block gold" data-action="qc-step-to" data-s="form" data-m="order">${T('המשך להזמנה (ללא תשלום)', 'Continue to order (no payment)')}</button>` : ''}
        <button type="button" class="btn block ${canOrder ? 'ghost' : 'gold'}" data-action="qc-step-to" data-s="form" data-m="quote">${T('המשך לשליחת בקשה להצעת מחיר', 'Continue to request a quote')}</button>
        <a class="qc-wa" href="${waLink(qcText(kind, {}))}" target="_blank" rel="noopener noreferrer">${raw(WA_SVG)}<span>${T('או שלחו את הרשימה ישירות בוואטסאפ', 'Or send the list straight on WhatsApp')}</span></a></div>`
    : html`<div class="qc-empty"><span aria-hidden="true">${raw(BAG)}</span><p>${T('ההצעה עדיין ריקה.', 'Your quote is empty.')}</p><small>${T('הקישו על מוצר, בחרו כמות והוסיפו — הכל מתרכז כאן.', 'Tap a product, pick a quantity and add — it all gathers here.')}</small>
        <a class="qc-wa" href="${waLink(T(`שלום, אשמח להצעת מחיר (${kindName(kind)})`, `Hi, I would like a quote (${kindName(kind)})`))}" target="_blank" rel="noopener noreferrer">${raw(WA_SVG)}<span>${T('מעדיפים לדבר? וואטסאפ', 'Prefer to talk? WhatsApp')}</span></a></div>`}`;
}
// The list as one WhatsApp message (used for the direct option and after a saved request).
export function qcText(kind, d = {}, num) {
  const l = qcGet(kind); const heb = he();
  const rows = l.map((i, n) => { const p = db.product(i.pid); const nm = isOil(p) ? `${heb ? 'תמצית' : 'Oil'} ${p.name.he}` : p.name.he;
    return `${n + 1}. ${nm}${i.size && p.sizes.length > 1 ? ` · ${i.size}` : ''}${i.opt ? ` · ${i.opt}` : ''} × ${i.qty}${isOil(p) ? '' : `\n   ${heb ? 'תמונה' : 'Photo'}: ${absUrl(p.options?.[0]?.values?.find((v) => v.he === i.opt)?.imgs?.[0] || p.pack || p.img)}`}`; });
  const head = heb ? `היי, אשמח להצעת מחיר (${KINDS[kind].he})${num ? ` — בקשה מספר ${num}` : ''}:` : `Hi, I would like a quote (${KINDS[kind].en})${num ? ` — request no. ${num}` : ''}:`;
  const info = [d.company ? `${heb ? 'עסק' : 'Business'}: ${d.company}${d.vat ? ` (${heb ? 'ח.פ' : 'no.'} ${d.vat})` : ''}` : '', d.name ? `${heb ? 'איש קשר' : 'Contact'}: ${d.name}` : '',
    d.delivery ? (d.delivery === 'pickup' ? PICKUP() : `${heb ? 'משלוח ל' : 'Deliver to'}: ${[d.street, d.city].filter(Boolean).join(', ')}`) : '', d.note ? `${heb ? 'הערות' : 'Notes'}: ${d.note}` : ''].filter(Boolean);
  return [head, '', ...rows, ...(info.length ? ['', ...info] : [])].join('\n');
}

// ---------- Pages ----------
const steps = (kind) => [
  [T('בוחרים', 'Pick'), kind === 'shop' ? T('מוצרים ממותגים, לפי קרטונים. תמציות ב־1 ליטר, 500, 250 ו־100 מ״ל.', 'Branded products by the carton. Oils in 1 L, 500, 250 and 100 ml.') : T('כל הקטלוג — מכשירים, תמציות, בית, שיער וזכוכית. תמציות גם בג׳ריקן 5 ליטר.', 'The whole catalog — devices, oils, home, hair and glass. Oils also in 5 L jerrycans.')],
  [T('שולחים בקשה', 'Send a request'), T('בלי תשלום ובלי התחייבות. הבקשה נשמרת אצלנו ואפשר לשלוח גם בוואטסאפ.', 'No payment, no commitment. We keep the request, and you can send it on WhatsApp too.')],
  [T('מקבלים הצעה', 'Get an offer'), T('הצעה מסודרת בוואטסאפ או במייל — מחירים, כמויות וזמני אספקה.', 'A clear offer on WhatsApp or by email — prices, quantities and lead times.')],
  [T('מאשרים ומקבלים', 'Approve and receive'), T('תשלום רק אחרי אישור: קישור לכרטיס אשראי, העברה בנקאית או מזומן. משלוח, או איסוף עצמי בשוהם בתיאום.', 'Pay only after approval: card link, bank transfer or cash. Delivery, or pickup in Shoham by appointment.')],
];
function acctBox(kind) {
  const u = db.me(); const role = KINDS[kind].role;
  if (u && u.role === role) return html`<div class="bz-acct on"><b>${T(`מחוברים כ־${u.biz || u.name}`, `Signed in as ${u.biz || u.name}`)}</b><span>${T('המחירים שלכם מוצגים בקטלוג. אפשר לשלוח הזמנה ישירות — ללא תשלום עד שנאשר.', 'Your prices show in the catalog. Send an order directly — no payment until we approve.')}</span><a href="#/account/orders">${T('ההזמנות שלי', 'My orders')} <span aria-hidden="true">${arrow()}</span></a></div>`;
  if (u && db.isBiz(u)) return html`<div class="bz-acct"><b>${T('החשבון שלכם מוגדר', 'Your account is set')} ${u.role === 'shop' ? T('כחנות', 'as a shop') : T('כסיטונאי', 'as wholesale')}</b><span>${T('המחירים שלכם מוצגים בעמוד', 'Your prices are on the')} <a href="#/${u.role === 'shop' ? 'stores' : 'wholesale'}">${u.role === 'shop' ? kindName('shop') : kindName('ws')}</a>.</span></div>`;
  if (u) return '';
  return html`<div class="bz-acct"><b>${T('יש לכם חשבון עסקי?', 'Have a business account?')}</b><span>${T('התחברו כדי לראות את המחירים שלכם ולהזמין ישירות. אין חשבון? שלחו בקשה — ואנחנו נפתח לכם אחד.', 'Sign in to see your prices and order directly. No account? Send a request — we will open one for you.')}</span><a href="#/account" data-action="bz-login">${T('התחברות', 'Sign in')} <span aria-hidden="true">${arrow()}</span></a></div>`;
}
const howTo = (kind) => html`<section class="wrap bz-how"><p class="kicker">${T('איך זה עובד', 'How it works')}</p><h2>${T('ארבעה צעדים פשוטים', 'Four simple steps')}</h2>
  <ol class="ws-steps">${steps(kind).map(([h, d], i) => html`<li><span>${i + 1}</span><b>${h}</b><p>${d}</p></li>`)}</ol></section>`;
const catSec = (kind, st, title, sub) => html`<section class="wrap bz-cat qt-sec" id="bz-cat"><p class="kicker">${T('הקטלוג', 'The catalog')}</p><h2>${title}</h2><p class="qt-sub">${sub}</p>${bizCatalog(kind, st.cat, st.q, st.lim)}</section>`;

export function wholesalePage(st = {}) {
  const P = 'assets/products/';
  const who = [
    [T('חברות ניהול ואחזקה', 'Property management'), T('ריח אחיד בכל הבניינים והלובאים שבניהולכם.', 'One scent across every building and lobby you manage.')],
    [T('חברות ניקיון', 'Cleaning companies'), T('תמציות וחומרים בג׳ריקנים, למילוי אצל הלקוחות.', 'Oils and products in jerrycans, to refill at your clients.')],
    [T('מוסדות וארגונים', 'Institutions'), T('משרדים, מוסדות חינוך, מתנ״סים ומוסדות ציבור — לפי כמויות.', 'Offices, schools, community centres and public bodies — by volume.')],
    [T('מפיצים ומשווקים', 'Distributors'), T('סחורה ללא מיתוג למותג שלכם, ומחירי מפיץ על כל הקטלוג.', 'Unbranded goods for your own brand, distributor prices on the whole catalog.')],
  ];
  const oils = db.products().filter((p) => inKind('ws', p) && isOil(p) && p.sizes.some((s) => mlOf(s.label) === 5000)).slice(0, 8);
  return html`<div class="ws-page bz-page" data-qt="ws">
  <header class="wsx">
    <div class="wsx-in wrap">
      <div class="wsx-copy">
        <p class="wsx-k">${T('SAY · סיטונאות', 'SAY · Wholesale')}</p>
        <h1>${T('סיטונאים ומפיצים', 'Wholesale & distributors')}<br><em>${T('כמויות גדולות, ישר מהיבואן.', 'Big quantities, straight from the importer.')}</em></h1>
        <p class="wsx-lead">${T('לחברות ניהול, חברות ניקיון, מוסדות, רשתות ומפיצים: כל הקטלוג של SAY — מכשירים, תמציות, מוצרי בית, שיער וזכוכית — בכמויות ובמחירי סיטונאות. תמציות וחומרים ללא מיתוג בג׳ריקנים של 5 ליטר, למילוי או למותג שלכם.', 'For management and cleaning companies, institutions, chains and distributors: the whole SAY catalog — devices, oils, home, hair and glass — in volume, at wholesale prices. Unbranded oils and products in 5 L jerrycans, to refill or sell under your own brand.')}</p>
        <div class="wsx-cta"><a class="wsx-btn" href="#/wholesale" data-action="gd-jump" data-t="bz-cat">${T('לקטלוג המלא', 'See the full catalog')}</a><a class="wsx-link" href="#/wholesale" data-action="gd-jump" data-t="bz-jc">${T('ג׳ריקנים ללא מיתוג', 'Unbranded jerrycans')}</a></div>
        <ul class="wsx-facts"><li><b>${T('ג׳ריקן 5 ליטר', '5 L jerrycans')}</b><span>${T('ללא מיתוג', 'unbranded')}</span></li><li><b>${T('כל הקטלוג', 'Whole catalog')}</b><span>${T('כולל זכוכית', 'glass included')}</span></li><li><b>${T('משלוח או איסוף', 'Delivery or pickup')}</b><span>${T('שוהם, בתיאום', 'Shoham, by appointment')}</span></li></ul>
      </div>
      <figure class="wsx-art"><img src="${P}hero-diffusers-m.webp" alt="${T('מפיצי SAY על משטח אבן', 'SAY diffusers on a stone counter')}" width="1280" height="720"></figure>
    </div>
  </header>
  <div class="wrap">${acctBox('ws')}</div>
  <section class="wrap bz-who"><p class="kicker">${T('למי זה מתאים', 'Who it is for')}</p><h2>${T('כשצריך כמויות — ולא בקבוק אחד', 'When you need volume — not one bottle')}</h2>
    <div class="bz-who-g">${who.map(([h, d]) => html`<div><b>${h}</b><p>${d}</p></div>`)}</div></section>
  <section class="wrap bz-jc" id="bz-jc"><div class="bz-jc-in"><div><p class="kicker">${T('סחורה ללא מיתוג', 'Unbranded goods')}</p><h2>${T('ג׳ריקנים של 5 ליטר', '5 litre jerrycans')}</h2>
    <p>${T('כל התמציות בג׳ריקן לבן של 5 ליטר, בלי לוגו — לשיווק תחת המותג שלכם או למילוי מכשירים אצל הלקוחות. הקישו על ריח ובחרו כמה ג׳ריקנים.', 'Every scent in a plain white 5 L jerrycan, no logo — sell it under your brand or refill devices at your clients. Tap a scent and choose how many.')}</p>
    <button type="button" class="btn gold" data-action="bc-cat" data-c="oils" data-jump="1">${T('לכל התמציות', 'All the oils')} <span aria-hidden="true">${arrow()}</span></button></div>
    <div class="bz-jc-g">${oils.map((p) => html`<button type="button" class="bz-jcb" data-action="bz-open" data-pid="${p.id}"><img src="${small(p.img)}" alt="" loading="lazy" width="120" height="120"><span>${shortN(p)}</span></button>`)}</div></div></section>
  ${catSec('ws', st, T('הקטלוג המלא לסיטונאים', 'The full wholesale catalog'), T('הקישו על מוצר: מפרט, נפח וכמות — והוסיפו להצעת המחיר. הכל מתרכז בלשונית שבצד.', 'Tap a product: specs, volume and quantity — add it to the quote. It all gathers in the side tab.'))}
  ${howTo('ws')}
  <section class="wrap ws-cta"><h2>${T('מעדיפים לדבר?', 'Prefer to talk?')}</h2><p>${T('ספרו לנו מה אתם צריכים — נבנה לכם הצעה.', 'Tell us what you need — we will build you an offer.')}</p>
    <a class="btn wa-btn wa-gold" href="${waLink(T('שלום, אשמח להצעת מחיר לסיטונאות', 'Hi, I would like a wholesale quote'))}" target="_blank" rel="noopener noreferrer">${raw(WA_SVG)}<span>WhatsApp · <span dir="ltr">${PHONE_DISPLAY}</span></span></a></section>
  ${qcShell('ws')}</div>`;
}

export function storesPage(st = {}) {
  const P = 'assets/products/';
  return html`<div class="ws-page bz-page bz-stores" data-qt="shop">
  <header class="wsx">
    <div class="wsx-in wrap">
      <div class="wsx-copy">
        <p class="wsx-k">${T('SAY · לחנויות', 'SAY · For shops')}</p>
        <h1>${T('חנויות ועסקים', 'Shops & businesses')}<br><em>${T('המוצרים הממותגים של SAY — על המדף שלכם.', 'SAY\'s branded products — on your shelf.')}</em></h1>
        <p class="wsx-lead">${T('לחנויות עיצוב ומתנות, בתי מרקחת, רשתות ועסקים: המכשירים, התמציות ומוצרי הבית והשיער של SAY באריזה הממותגת — לפי קרטונים, במחיר לחנויות. תמציות בנפחים של 1 ליטר, 500, 250 ו־100 מ״ל.', 'For design and gift shops, pharmacies, chains and businesses: SAY devices, oils, home and hair products in their branded packaging — by the carton, at shop prices. Oils in 1 L, 500, 250 and 100 ml.')}</p>
        <div class="wsx-cta"><a class="wsx-btn" href="#/stores" data-action="gd-jump" data-t="bz-cat">${T('לקטלוג לחנויות', 'See the shop catalog')}</a><a class="wsx-link" href="#/business/stands">${T('סטנד SAY לחנות', 'A SAY stand for your shop')}</a></div>
        <ul class="wsx-facts"><li><b>${T('ממותג', 'Branded')}</b><span>${T('באריזת SAY', 'SAY packaging')}</span></li><li><b>${T('לפי קרטונים', 'By the carton')}</b><span>${T('מינימום לפי מוצר', 'minimum per product')}</span></li><li><b>${T('מבצעים', 'Deals')}</b><span>${T('כמו 10+1', 'like 10+1')}</span></li></ul>
      </div>
      <figure class="wsx-art"><img src="${P}set-stand.webp" alt="${T('סטנד SAY BOUTIQUE בחנות', 'A SAY BOUTIQUE store stand')}" width="1254" height="1254"></figure>
    </div>
  </header>
  <div class="wrap">${acctBox('shop')}</div>
  ${catSec('shop', st, T('הקטלוג לחנויות', 'The shop catalog'), T('הקישו על מוצר. בתמציות בוחרים נפחים — 1 ליטר, 500, 250 ו־100 מ״ל — וכמה מכל אחד. הכמויות לפי קרטונים.', 'Tap a product. For oils, pick volumes — 1 L, 500, 250 and 100 ml — and how many of each. Quantities go by the carton.'))}
  ${howTo('shop')}
  <section class="wrap ws-cta"><h2>${T('רוצים לראות את המוצרים לפני?', 'Want to see the products first?')}</h2><p>${T('נשמח לתאם פגישה ולהביא דוגמאות.', 'We will gladly visit with samples.')}</p>
    <a class="btn wa-btn wa-gold" href="${waLink(T('שלום, אני מחנות ואשמח לפרטים על מוצרי SAY לחנויות', 'Hi, I run a shop and would like details on SAY products for shops'))}" target="_blank" rel="noopener noreferrer">${raw(WA_SVG)}<span>WhatsApp · <span dir="ltr">${PHONE_DISPLAY}</span></span></a></section>
  ${qcShell('shop')}</div>`;
}
// Rental devices as tiles (the rental page keeps its own story and adds these).
export function rentDevices() {
  const devs = RENT.map((id) => db.product(id)).filter((p) => p && p.active !== false);
  return html`<div class="qd-grid${devs.length % 5 ? ' c4' : ''}">${devs.map((p) => { const n = unitsOf('rent', p.id); return html`<button type="button" class="qd" data-action="bz-open" data-pid="${p.id}" aria-haspopup="dialog">
    <span class="qd-im">${media(p)}<em class="qd-n" ${raw(n ? '' : 'hidden')}>×${n}</em></span><b>${L(p.name)}</b><small>${areaOf(p) || subName(p.sub || '')}</small><i class="qd-plus" aria-hidden="true">+</i></button>`; })}</div>`;
}

// ---------- Rental: a monthly scent service (device, a new scent every month, full maintenance) ----------
export function rentalPage() {
  const P = 'assets/products/';
  const wa = waLink(T('שלום, אשמח לפרטים על השכרת מפיץ ריח לעסק', 'Hi, I would like details about diffuser rental'));
  const who = [['חנויות', 'Shops', 'לקוח שנעים לו — נשאר יותר.', 'Comfortable shoppers stay longer.', P + 'say-ads-front-left.webp'], ['מסעדות ובתי קפה', 'Restaurants & cafés', 'אווירה נקייה מהרגע שנכנסים.', 'A clean feel from the door.', P + 'sub-bakery-sweets.webp'], ['בניינים ולובאים', 'Buildings & lobbies', 'כניסה שמריחה כמו מלון.', 'An entrance that smells like a hotel.', P + 'sub-hotels-luxury.webp'], ['משרדים', 'Offices', 'צוות רענן, פגישות נעימות.', 'Fresh team, nicer meetings.', P + 'say-room-office-white-left.webp']];
  const steps = [['נפגשים ומריחים', 'We visit and sniff', 'מגיעים לעסק, מודדים את החלל ומביאים דוגמיות.', 'We measure your space and bring samples.'], ['מתקינים', 'We install', 'טכנאי מתקין את המכשיר על הקיר ומכוון עוצמה ושעות.', 'A technician mounts and tunes the device.'], ['מגיעים כל חודש', 'We come monthly', 'ביקור קבוע עם ריח חדש ומפתיע, מילוי ותחזוקה מלאה — בלי שתצטרכו לזכור כלום.', 'A regular visit with a new scent, refill and full maintenance.']];
  const waWho = (h, img) => waLink(T(`שלום, אשמח לפרטים על השכרת מפיץ ריח לעסק מסוג: ${h}\nתמונה: ${absUrl(img)}`, `Hi, I would like details about diffuser rental for: ${h}\nPhoto: ${absUrl(img)}`));
  return html`<div class="rt" data-qt="rent">
  <header class="rt-hero">
    <div class="rt-copy">
      <p class="rt-k">${T('מסלול שירות חודשי לעסקים', 'Monthly scent service for business')}</p>
      <h1>${T('לקוחות לא זוכרים', 'Customers forget')}<br>${T('מה הם קנו.', 'what they bought.')}<br><em>${T('הם זוכרים איך הרגיש.', 'They remember how it felt.')}</em></h1>
      <p class="rt-lead">${T('חבילה חודשית שמותאמת לעסק שלכם: אנחנו מגיעים פעם בחודש עם ריח חדש ומפתיע, המכשיר עלינו — כולל תחזוקה מלאה. אתם רק נהנים מהמחמאות.', 'A monthly package tailored to your business: we visit once a month with a new scent, the device is on us — full maintenance included. You just enjoy the compliments.')}</p>
      <div class="rt-cta"><a class="rt-btn" href="${wa}" target="_blank" rel="noopener noreferrer">${T('לתיאום ביקור והרחה', 'Book a scent visit')}</a><span>${T('בלי התחייבות · בלי לקנות מכשיר', 'No commitment · no device to buy')}</span></div>
    </div>
    <div class="rt-art"><figure><img src="${P}say-400-front.webp" alt="" width="1254" height="1254"></figure>
      <p class="rt-tag"><b>${T('ביקור אחת לחודש', 'A visit every month')}</b>${T('ריח חדש · מכשיר · תחזוקה מלאה', 'New scent · device · full maintenance')}</p></div>
  </header>

  <section class="rt-vs wrap"><h2>${T('לקנות לבד או מסלול חודשי?', 'Buy alone or a monthly plan?')}</h2>
    <div class="rt-cmp">
      <div><h3>${T('קונים לבד', 'Buying alone')}</h3><ul><li>${T('הוצאה גדולה מראש', 'A big upfront cost')}</li><li>${T('צריך לזכור למלא', 'You must remember refills')}</li><li>${T('תקלה? מסתדרים לבד', 'A fault? You sort it out')}</li></ul></div>
      <div class="on"><h3>${T('מסלול השירות של SAY', 'The SAY service plan')}</h3><ul><li>${T('תשלום חודשי קבוע וידוע', 'A fixed, known monthly fee')}</li><li>${T('ביקור חודשי עם ריח חדש', 'A monthly visit with a new scent')}</li><li>${T('תקלה? מחליפים מכשיר', 'A fault? We swap the device')}</li></ul></div>
    </div></section>

  <section class="rt-dev wrap qt-sec" id="rt-dev"><p class="kicker">${T('המכשירים במסלול', 'Devices in the plan')}</p><h2>${T('בחרו מכשירים להצעת מחיר', 'Pick devices for a quote')}</h2>
    <p class="qt-sub">${T('הקישו על מכשיר לפרטים, בחרו צבע וכמות — ובסוף שלחו לנו את ההזמנה לקבלת הצעה.', 'Tap a device for details, pick colour and quantity — then send us the list for a quote.')}</p>
    ${rentDevices()}</section>

  <section class="rt-who wrap"><h2>${T('איפה זה עובד הכי טוב', 'Where it works best')}</h2>
    <div class="rt-wgrid">${who.map(([h, e, d, de, img]) => html`<a class="rt-w" href="${waWho(T(h, e), img)}" target="_blank" rel="noopener noreferrer"><img src="${img}" alt="" loading="lazy" width="600" height="600"><span><b>${T(h, e)}</b>${T(d, de)}</span></a>`)}</div></section>

  <section class="rt-steps wrap"><h2>${T('שלושה צעדים. אחר כך זה פשוט עובד.', 'Three steps. Then it just works.')}</h2>
    <ol>${steps.map(([h, e, d, de], i) => html`<li><span>${i + 1}</span><b>${T(h, e)}</b><p>${T(d, de)}</p></li>`)}</ol></section>

  <section class="rt-end"><div class="wrap"><h2>${T('איזה ריח יקבל את הלקוחות שלכם מחר בבוקר?', 'Which scent will greet your customers tomorrow?')}</h2>
    <a class="rt-btn light" href="${wa}" target="_blank" rel="noopener noreferrer">${T('בואו נדבר בוואטסאפ', 'Chat on WhatsApp')}</a><p>${PHONE_DISPLAY}</p></div></section>
  ${qcShell('rent')}</div>`;
}

// ---------- The business customer's area (inside "my account") ----------
export const payMethodName = (k) => ({ card: T('כרטיס אשראי', 'Card'), link: T('קישור לתשלום', 'Payment link'), transfer: T('העברה בנקאית', 'Bank transfer'), cash: T('מזומן', 'Cash') })[k] || '';
export const quoteStatus = (s) => ({ new: T('התקבלה', 'Received'), contacted: T('בטיפול', 'In progress'), offer: T('נשלחה הצעה', 'Offer sent'), won: T('אושרה', 'Approved'), lost: T('נסגרה', 'Closed') })[s] || s;
export function bizAccountBlock() {
  const u = db.me(); if (!db.isBiz(u)) return '';
  const os = db.myOrders(); const qs = db.myQuotes();
  const kind = u.role === 'shop' ? 'shop' : 'ws';
  return html`<section class="bz-me"><div class="bz-me-h"><span class="bz-badge">${u.role === 'shop' ? T('חשבון חנות', 'Shop account') : T('חשבון סיטונאי', 'Wholesale account')}</span><b>${u.biz || u.name}</b>${u.vat ? html`<small>${T('ח.פ', 'No.')} ${u.vat}</small>` : ''}
      <a class="btn sm gold" href="#/${KINDS[kind].path}">${T('להזמנה חדשה', 'New order')} <span aria-hidden="true">${arrow()}</span></a></div>
    ${os.length ? html`<h3>${T('ההזמנות שלי', 'My orders')}</h3><ul class="bz-ol">${os.slice(0, 30).map((o) => html`<li><span><b>#${o.num}</b><small>${new Date(o.date).toLocaleDateString(he() ? 'he-IL' : 'en-GB')}</small></span>
      <span class="bz-st st-${o.status}">${o.status === 'awaiting' ? T('נקלטה, ממתינה לאישור', 'Received, awaiting approval') : statusLabel(o.status)}</span>
      <span>${m(o.total)}<small>${o.payment === 'paid' ? `${T('שולם', 'Paid')}${o.payMethod ? ' · ' + payMethodName(o.payMethod) : ''}` : T('טרם שולם', 'Not paid yet')}</small></span></li>`)}</ul>` : ''}
    ${qs.length ? html`<h3>${T('בקשות להצעת מחיר', 'Quote requests')}</h3><ul class="bz-ol">${qs.slice(0, 20).map((q) => html`<li><span><b>${T('בקשה', 'Request')} ${q.num}</b><small>${new Date(q.date).toLocaleDateString(he() ? 'he-IL' : 'en-GB')}</small></span><span class="bz-st">${quoteStatus(q.status)}</span><span>${q.offerTotal ? m(q.offerTotal) : ''}<small>${q.items.length} ${T('פריטים', 'items')}</small></span></li>`)}</ul>` : ''}
    ${!os.length && !qs.length ? html`<p class="muted">${T('עוד אין הזמנות. כל הזמנה שתשלחו תופיע כאן עם הסטטוס שלה.', 'No orders yet. Every order you send shows here with its status.')}</p>` : ''}
    <p class="bz-me-f">${T('חשבוניות נשלחות במייל אחרי התשלום. שאלה? ', 'Invoices are emailed after payment. A question? ')}<a href="https://wa.me/${PHONE_INTL}" target="_blank" rel="noopener noreferrer">WhatsApp</a></p></section>`;
}
// A business account's home: its orders and quote requests with their status, and a way back to ordering.
export function bizAccountPage() {
  const u = db.me(); const first = (u.name || '').split(' ')[0];
  return html`<div class="wrap acc bz-acc"><header class="acc-h"><div class="acc-hi"><p class="c3-k hk">SAY BUSINESS · ${T('האזור העסקי שלי', 'My business area')}</p><h1>${T('שלום', 'Hello')}, ${first}</h1></div></header>
    ${bizAccountBlock()}
    <div class="acc-tiles"><a class="acc-tile" href="#/account/addresses"><b>${T('כתובות למשלוח', 'Delivery addresses')}</b><small>${(u.addresses || []).length} ${T('שמורות', 'saved')}</small></a><a class="acc-tile" href="#/account/profile"><b>${T('הפרטים שלי', 'My details')}</b><small>${T('שם וטלפון', 'Name and phone')}</small></a></div>
    <p class="acc-foot"><button class="link-btn" data-action="logout">${T('יציאה מהחשבון', 'Sign out')}</button></p></div>`;
}

