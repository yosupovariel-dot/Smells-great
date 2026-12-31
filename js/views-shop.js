import { html, raw, esc, money, valid, weakPass, clean, toast, PHONE_DISPLAY, PHONE_INTL, FREE_SHIP, normPhone } from './util.js?v=261231200304';
import { t, L, getLang } from './i18n.js?v=261231200304';
import { CATEGORIES, COMPLEMENTS, artSVG, scentOf, STRENGTHS, NOTES } from './data.js?v=261231200304';
import * as db from './db.js?v=261231200304';

const m = (n) => money(n, getLang());
const he = () => getLang() === 'he';
const T = (a, b) => (he() ? a : b);
// Catalog images come in two sizes (name.webp ≤1400px, name-sm.webp ≤640px); cards/lists use the small one.
// Hero films come in two sizes: name.mp4 (1920x1080) for desktop, name-m.mp4 (1280x720) for phones.
const filmSrc = (v) => `${v}${matchMedia('(min-width: 900px)').matches ? '' : '-m'}.mp4`;
// Product films that also come in the phone size (the others are light enough as they are).
const FILM_M = new Set(['assets/video/kit-14-film.mp4', 'assets/video/say-100-film.mp4']);
// Their still frames come in the same two sizes.
const posterSrc = (v) => `${v}${matchMedia('(min-width: 900px)').matches ? '' : '-m'}.webp`;
export const small = (src) => (/^assets\/products\/.+\.webp$/.test(src) && !src.endsWith('-sm.webp') ? src.replace(/\.webp$/, '-sm.webp') : src);
const GIFT_SVG = '<i class="hxc-gift" aria-hidden="true"><svg viewBox="0 0 48 48"><defs><linearGradient id="hgG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F3E2B3"/><stop offset=".5" stop-color="#D2B06A"/><stop offset="1" stop-color="#A9823F"/></linearGradient><linearGradient id="hgB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3A322A"/><stop offset="1" stop-color="#15120F"/></linearGradient></defs><rect x="9" y="21" width="30" height="21" rx="2.2" fill="url(#hgB)"/><rect x="6.5" y="15.5" width="35" height="7.5" rx="2" fill="#3F362D"/><rect x="6.5" y="15.5" width="35" height="1.4" rx=".7" fill="#fff" opacity=".14"/><rect x="21.6" y="15.5" width="4.8" height="26.5" fill="url(#hgG)"/><rect x="9" y="23" width="30" height="1" fill="#000" opacity=".25"/><path d="M24 15.6C19.5 7.2 10.6 8.4 13.2 13.6c1.5 2.7 6.6 2.4 10.8 2z" fill="url(#hgG)"/><path d="M24 15.6c4.5-8.4 13.4-7.2 10.8-2-1.5 2.7-6.6 2.4-10.8 2z" fill="url(#hgG)"/><path d="M22.4 16.2l-3.6 6.2M25.6 16.2l3.6 6.2" stroke="url(#hgG)" stroke-width="2.4" stroke-linecap="round"/><circle cx="24" cy="15.6" r="2.6" fill="#E7CF92"/></svg></i>';
export const media = (p, cls = '', eager = false, src = p.thumb || p.img, full = false) =>
  src
    // Cards, lists and thumbnails never show wider than ~300px: the 560px file is sharp even on 3× screens (no srcset, so high-density phones don't pull the 1400px original).
    ? html`<img src="${full ? src : small(src)}" alt="${L(p.name)}" width="1200" height="900" ${raw(eager ? 'fetchpriority="high"' : 'loading="lazy"')} decoding="async" class="${cls}">`
    : raw(artSVG(p, cls));
const catName = (id) => L(CATEGORIES.find((c) => c.id === id));
// Display names drop the sheet's marketing tail ("ערכות התנסות – מומלץ…" → "ערכות התנסות").
export const subName = (s) => (he() ? s : db.SITE.site?.subEn?.[s] || s).split(/\s[–-]\s(?!\d)/)[0];
const active = () => db.products().filter((p) => p.active !== false && !p.addon);
// A size without a price (0) is offered on request; "from" prices count priced sizes only.
const priced = (p) => p.sizes.filter((s) => s.price > 0);
// The price this shopper pays: members get the club price; a wholesale account's retail reference is the regular price.
const shopPrice = (p, s) => db.sizePrice(p, s, db.me()?.role === 'wholesale' ? null : db.me());
// 5 litre oils: shown to everyone, bought by wholesale accounts — a regular shopper is sent to open one.
export const wsGate = (p, s) => db.wsOnly(p, s) && db.me()?.role !== 'wholesale';
const wsCta = () => (db.me()?.wsRequest ? T('בקשת הסיטונאות שלכם בבדיקה — נעדכן כשהחשבון יאושר.', 'Your wholesale request is being reviewed — we will let you know.') : T('5 ליטר זמין לבעלי חשבון סיטונאי, במחיר סיטונאי.', '5 L is for wholesale accounts, at wholesale prices.'));
const wsBtn = () => (db.me()?.wsRequest ? '' : html`<a class="ws-go" href="#/account/ws" data-action="modal-close">${T('הרשמה כסיטונאי', 'Open a wholesale account')} <span aria-hidden="true">←</span></a>`);
const minPrice = (p, ws) => { const l = priced(p); return l.length ? Math.min(...l.map((s) => (ws && s.wholesale ? s.wholesale : shopPrice(p, s)))) : 0; };
// Club price mark: a crown on every discounted item. Guests see what members pay; members see that they're getting it.
const CR = '<svg class="cr" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.2 8.2l4.6 3.9L12 5l4.2 7.1 4.6-3.9-1.9 10.3H5.1z"/><path d="M5.2 20.6h13.6"/></svg>';
const crown = () => raw(CR);
const clubOf = (x, s) => (db.me()?.role === 'wholesale' ? 0 : db.clubPrice(x, s));
export function clubMark(x, s, cls = '') {
  const c = clubOf(x, s); if (!c) return '';
  return db.isMember() ? html`<em class="club-m on ${cls}" title="${T('ההנחה שלכם כחברי מועדון', 'Your club member price')}">${crown()}<span class="cm-t">${T('מחיר מועדון', 'Club price')}</span></em>`
    : html`<em class="club-m ${cls}" title="${T('המחיר לחברי מועדון', 'Price for club members')}">${crown()}<span class="cm-t">${T('במועדון', 'Club')}</span> <b>${m(c)}</b></em>`;
}
// Bundles whose versions hold different numbers of scents (2×500, 4×250…) set picks per size.
export const sizePicks = (p, s) => (s && s.picks != null ? s.picks : p.picks || 0);
const picksVary = (p) => p.sizes.length > 1 && p.sizes.some((s) => s.picks != null);
const buyable = (p) => !p.quote && priced(p).length > 0;
// Customer-facing WhatsApp links open an empty chat (no pre-written message).
const waLink = (msg) => `https://wa.me/${PHONE_INTL}?text=${encodeURIComponent(msg || T('שלום, הגעתי דרך אתר SAY BOUTIQUE ואשמח לעזרה', 'Hi, I came from the SAY BOUTIQUE website'))}`;

export function priceTag(p) {
  if (p.quote || !priced(p).length) return html`<span class="price pt-ask">${T('מחיר בהתאמה אישית', 'Price on request')}</span>`;
  const ws = db.me()?.role === 'wholesale';
  const from = p.sizes.length > 1 ? html`<small class="pt-from">${T('החל מ־', 'From ')}</small>` : '';
  const now = minPrice(p, ws); const club = ws ? 0 : clubOf(p); const was = club && db.isMember() ? p.was : 0;
  return html`<span class="price${club ? ' has-club' : ''}">${club ? clubMark(p, p.sizes[0], 'pt-club') : ''}${was ? html`<s class="pt-was">${m(was)}</s>` : ''}<b class="pt-now">${from}${m(now)}</b>${ws ? html`<s>${m(minPrice(p, false))}</s>` : ''}</span>`;
}

// Card image: a consistent "packshot" (oil bottle / clean device front), with a second look on hover.
// Card photos re-shot to one framing (same height, width limit and baseline in every card); only the small file exists.
const CARDS = new Set('bnd-ads-1l bnd-car-st-2x100 bnd-fresh-1l bnd-mini-1-5x10 bnd-oil-5x100 bnd-ro-10 bnd-say100-1l bnd-say150-1l bnd-say300-1l bnd-say400-1l bnd-style-1l finel-carpet-c finel-detergent-c finel-dish-c finel-floor-c finel-perfume-black-c finel-perfume-c finel-softener-c finel-spray-01 finel-spray-02 nikita-c-one-c nikita-c100-c nikita-c80-c nikita-g20-c nikita-g20-spray-c nikita-n-gel-c nikita-onyx-c nikita-p10-c ol-ce-leavein ol-ce-mask ol-ce-serum ol-ce-shampoo ol-hw-glaze ol-hw-leavein ol-hw-mask ol-hw-serum ol-ord-leavein ol-ord-mask ol-ord-serum ol-ord-shampoo ol-set-ce ol-set-ce-all ol-set-ce-ms ol-set-ce-shm ol-set-ce-sl ol-set-hw-gl ol-set-hw-mg ol-set-hw-mgs ol-set-hw-ms ol-set-ord ol-set-ord-all ol-set-ord-shm ol-set-ord-sl ol-set-val ol-set-val-all ol-set-val-shm ol-set-val-sl ol-st-clay-wax ol-st-color-fixer ol-val-leavein ol-val-mask ol-val-serum ol-val-shampoo say-100-gray-front say-100-white-front say-150-black-front say-150-white-front say-300-gray-angle say-300-white-angle say-400-front say-ads-front-left say-car-st-gold say-car-st-silver say-fresh-dark say-fresh-white say-mini-black say-mini-red say-room-office-black-right say-room-office-white-right say-style-black say-style-white'.split(' '));
const cardOf = (src) => { const k = /^assets\/products\/(.+)\.webp$/.exec(src || '')?.[1]; return k && CARDS.has(k) ? `assets/products/card-${k}.webp` : src; };
const cardImgs = (p) => {
  const main = cardOf(p.thumb || (p.cat === 'oils' ? p.img : p.pack || p.img));
  const alt = p.cat === 'oils' ? ''
    : cardOf(p.options?.[0]?.values?.[1]?.imgs?.[0] || (p.pack && p.pack !== p.img ? p.img : ''));
  const studio = p.fit === 'contain' && (p.pack || p.img) !== (p.cat === 'diffusers' && !p.pack && p.id === 'say-100' ? p.img : '');
  return { main, alt: alt !== main ? alt : '', studio: p.fit === 'contain' };
};
const FAMILY_TONE = { 'בתי מלון ויוקרה': 't-hotel', 'חנויות ורשתות מובילות': 't-shop', 'השראת בשמים יוקרתיים': 't-perfume', 'טבע וספא': 't-spa', 'ניחוחות קלאסיים': 't-classic', 'ניקיון ורעננות': 't-fresh', 'מאפים ומתוקים': 't-sweet' };
const plus = raw('<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>');

// Oils: a perfume-label card — scene in an arched window, the bottle on hover.
const INSPIRED = new Set(['בתי מלון ויוקרה', 'השראת בשמים יוקרתיים', 'חנויות ורשתות מובילות']);
// An oil always says what it is: "תמצית שמן בהשראת הילטון" (hotels, perfumes, shops) or "תמצית שמן בניחוח תה לבן" (nature, spa).
export const isOil = (p) => p?.cat === 'oils' && !p.picks;
export const oilKick = (p) => (INSPIRED.has(p.sub) ? T('תמצית שמן בהשראת', 'Fragrance oil inspired by') : T('תמצית שמן בניחוח', 'Fragrance oil ·'));
// A product's name where it stands on its own (bag, checkout, orders, toasts); orders keep the name saved with them.
export const itemName = (p, name = p?.name) => { const n = L(name || {}); return isOil(p) ? `${oilKick(p)} ${n}` : n; };
function labelCard(p) {
  return html`<article class="card label ${FAMILY_TONE[p.sub] || ''}" data-pid="${p.id}">
    <a class="lbl" href="#/product/${p.id}">
      <img class="card-logo" src="assets/img/logo-wide.webp" alt="" width="923" height="350" loading="lazy">
      <span class="lbl-fam latin">${(FAMILY_EN_SHORT[p.sub] || '').toUpperCase()}</span>
      <span class="lbl-arch full">${media(p, 'bgfill', false, p.img)}${media(p, 'm1', false, p.img)}</span>
      <span class="lbl-name">${INSPIRED.has(p.sub) ? html`<small class="insp">${T('בהשראת', 'Inspired by')}</small>` : ''}${L(p.name)}</span>
      <span class="lbl-sub">${subName(p.sub)}</span>
      <span class="lbl-rule" aria-hidden="true"></span>
      <span class="lbl-price">${priceTag(p)}</span>
    </a>
    <div class="lbl-buy">${buyRow(p)}</div>
  </article>`;
}
// Featured products: a wide editorial tile spanning two columns.
function featureCard(p) {
  const { main } = cardImgs(p);
  const blurb = (he() ? p.desc?.he : p.desc?.en || p.desc?.he || '').split('\n').map((x) => x.trim()).filter((x) => x.length > 40)[0] || '';
  return html`<article class="card feature ${p.fit === 'contain' ? 'studio' : 'photo'}">
    <a class="card-media" href="#/product/${p.id}" tabindex="-1" aria-hidden="true">${media(p, 'm1', false, main)}</a>
    <div class="ft-body">
      ${p.tag ? html`<span class="ft-tag">${t('tag_' + p.tag)}</span>` : ''}
      ${p.cat === 'oils' && !p.picks ? html`<span class="oil-k">${INSPIRED.has(p.sub) ? T('תמצית שמן בהשראת', 'Fragrance oil inspired by') : T('תמצית שמן', 'Fragrance oil')}</span>` : ''}<h3><a href="#/product/${p.id}">${L(p.name)}</a></h3>
      ${blurb ? html`<p>${blurb.length > 150 ? blurb.slice(0, 150).replace(/\s\S*$/, '') + '…' : blurb}</p>` : ''}
      <div class="ft-foot">${priceTag(p)}<a class="u-link" href="#/product/${p.id}">${p.picks ? T('לבחירת הניחוחות', 'Choose your scents') : T('לפרטים', 'View')} <span aria-hidden="true">${he() ? '←' : '→'}</span></a></div>
    </div>
  </article>`;
}
const FAMILY_EN_SHORT = { 'בתי מלון ויוקרה': 'Hotel collection', 'חנויות ורשתות מובילות': 'Boutique collection', 'השראת בשמים יוקרתיים': 'Fine fragrance', 'טבע וספא': 'Nature & spa', 'ניחוחות קלאסיים': 'Classics', 'ניקיון ורעננות': 'Fresh & clean', 'מאפים ומתוקים': 'Gourmand' };

// One honest, concrete benefit per product (what the customer actually gets).
const BENEFIT = {
  'say-room-office': ['עד 20 מ"ר · סוללות או USB', 'Up to 20 m² · battery or USB'], 'say-car': ['נטען · חיישן תנועה', 'Rechargeable · motion sensor'],
  'say-100': ['עד 100 מ"ר · טפט עיצובי מתנה', 'Up to 100 m² · a free designer skin'], 'say-150': ['עד 150 מ"ר · בלוטות\' ואפליקציה', 'Up to 150 m² · Bluetooth & app'],
  'say-300': ['עד 300 מ"ר · Wi-Fi · מכל ליטר', 'Up to 300 m² · Wi-Fi · 1L tank'], 'say-400': ['עד 2,000 מ"ק · אלומיניום', 'Up to 2,000 m³ · aluminium'],
  'kit-14': ['14 × 10 מ"ל · בוחרים בעצמכם', '14 × 10 ml · your choice'], 'kit-4': ['4 × 30 מ"ל · מארז מתנה', '4 × 30 ml · gift box'],
  'bundle-say100-1l': ['SAY 100 + תמציות · 5 הרכבים', 'SAY 100 + oils · 5 versions'], 'bundle-say150-1l': ['SAY 150 + תמציות · 6 הרכבים', 'SAY 150 + oils · 6 versions'],
  'bundle-say300-1l': ['SAY 300 + תמציות · 4 הרכבים', 'SAY 300 + oils · 4 versions'], 'bundle-5x100': ['מ־2×100 מ"ל ועד 5×1 ליטר', 'From 2×100 ml to 5×1 L'],
  'bundle-say400': ['SAY 400 + תמציות · 4 הרכבים', 'SAY 400 + oils · 4 versions'],
  'bundle-car': ['SAY CAR + תמציות · 4 הרכבים', 'SAY Car + oils · 4 versions'], 'bundle-ro': ['SAY room & office + תמציות', 'SAY Room & Office + oils'],
  'bundle-mini': ['SAY MINI + תמציות 10 מ"ל', 'SAY MINI + 10 ml oils'], 'bundle-fresh': ['SAY FRESH + תמציות · 6 הרכבים', 'SAY FRESH + oils · 6 versions'],
  'bundle-style': ['SAY STYLE + תמציות · 4 הרכבים', 'SAY STYLE + oils · 4 versions'], 'bundle-ads': ['מסך פרסום + בישום + תמציות', 'Ad screen + scenting + oils'],
  'say-mini': ['קומפקטי · לבית ולרכב', 'Compact · home and car'], 'say-fresh': ['עיצוב נקי · כחול כהה או לבן', 'Clean design · dark blue or white'],
  'say-style': ['עמוד דק ומעוצב · 3 גוונים', 'Slim designer column · 3 colours'], 'say-ads': ['מסך פרסום + בישום לעסק', 'Ad screen + scenting for business'],
};
// Card buy area, one shape for every product: a dashed "what you choose" pill above a dark pill button.
const ICON = {
  cart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h2.2l2.1 10.1a1.6 1.6 0 0 0 1.6 1.3h8.4a1.6 1.6 0 0 0 1.6-1.2L20.8 8H6.1"/><circle cx="9.6" cy="19.4" r="1.3"/><circle cx="17.2" cy="19.4" r="1.3"/></svg>',
  bottle: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 2.8h5v3.4h-5zM10.3 6.2v2.1c-2.3.8-3.6 2.6-3.6 4.9v5.6c0 1.3 1 2.4 2.4 2.4h5.8c1.3 0 2.4-1.1 2.4-2.4v-5.6c0-2.3-1.3-4.1-3.6-4.9V6.2"/></svg>',
  layers: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3.5 8.5 4.6-8.5 4.6-8.5-4.6z"/><path d="m3.5 12.2 8.5 4.6 8.5-4.6M3.5 16.2l8.5 4.6 8.5-4.6"/></svg>',
  frame: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5.5" width="17" height="13" rx="1.5"/><path d="m6.5 15.5 4-4 3 3 2-2 2.5 3"/></svg>',
  chat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 19.5 5.6 16A7.5 7.5 0 1 1 8.3 18.7z"/></svg>',
  dot: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7.5"/><path d="M12 4.5a7.5 7.5 0 0 1 0 15z" fill="currentColor"/></svg>',
};
const ic = (k) => raw(ICON[k]);
const quick = (p, pill, icon) => html`<div class="qa qa-alt"><button type="button" class="qa-pill" data-action="qb-open" data-id="${p.id}" tabindex="-1" aria-hidden="true">${ic(icon)}<span>${pill}</span></button><button type="button" class="qa-add" data-action="qb-open" data-id="${p.id}" aria-haspopup="dialog">${ic('cart')}<span>${T('הוספה לסל', 'Add to bag')}</span></button></div>`;
const choose = (p, pill, icon, cta) => html`<div class="qa qa-alt"><a class="qa-pill" href="#/product/${p.id}" tabindex="-1" aria-hidden="true">${ic(icon)}<span>${pill}</span></a><a class="qa-add" href="#/product/${p.id}">${ic('cart')}<span>${cta}</span></a></div>`;
function buyRow(p) {
  if (p.quote || !priced(p).length) return choose(p, T('הצעה בוואטסאפ', 'Quote on WhatsApp'), 'chat', T('לפרטים ומחיר', 'Details & price'));
  if (p.glass) return choose(p, T('4 צורות לבחירה', '4 shapes'), 'frame', T('לבחירת מידה', 'Choose a size'));
  if (p.picks && picksVary(p)) return choose(p, T(`${p.sizes.length} הרכבים לבחירה`, `${p.sizes.length} versions`), 'layers', T('לבחירת המארז', 'Choose your bundle'));
  if (p.picks) return choose(p, p.picks === 1 ? T('ניחוח לבחירה', 'Pick a scent') : T(`${p.picks} ריחות לבחירה`, `${p.picks} scents to pick`), 'bottle', p.cat === 'bundles' ? T('לבחירת המארז', 'Choose your bundle') : T('לבחירת הריחות', 'Choose scents'));
  if (p.sizes.length > 1) return quick(p, T(`${p.sizes.length} גדלים לבחירה`, `${p.sizes.length} sizes`), 'bottle');
  const o = p.options?.[0];
  if (o && o.values.length > 1) {
    const scent = o.name?.he === 'ניחוח';
    const pill = scent ? T(`${o.values.length} ניחוחות לבחירה`, `${o.values.length} scents`) : T(`${o.values.length} צבעים לבחירה`, `${o.values.length} colours`);
    return p.skins?.length ? choose(p, pill, 'dot', T('לבחירת צבע וטפט מתנה', 'Colour & free skin')) : quick(p, pill, scent ? 'bottle' : 'dot');
  }
  return html`<div class="qa" data-id="${p.id}"><div class="qa-q" role="group" aria-label="${t('qty')}"><button type="button" data-action="qa-step" data-d="1" aria-label="${t('increase')}">+</button><input class="qa-n" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="2" value="1" data-input="qty-n" aria-label="${t('qty')}"><button type="button" data-action="qa-step" data-d="-1" aria-label="${t('decrease')}">−</button></div>
    <button type="button" class="qa-add" data-action="quick-add" data-id="${p.id}">${ic('cart')}<span>${T('הוספה לסל', 'Add to bag')}</span></button></div>`;
}

const swatch = (n) => /שחור.*לבן|לבן.*שחור/.test(n) ? 'sw-mix' : /לבן|white/i.test(n) ? 'sw-white' : /שחור|black/i.test(n) ? 'sw-black' : /ברונזה|נחושת|bronze/i.test(n) ? 'sw-bronze' : /כחול|blue/i.test(n) ? 'sw-blue' : /אדום|red/i.test(n) ? 'sw-red' : /כסף|כסוף|silver/i.test(n) ? 'sw-silver' : /זהב|gold/i.test(n) ? 'sw-gold' : /אפור|grey|gray/i.test(n) ? 'sw-grey' : 'sw-gold';
// One card template for every product: photo fading into cream · gold kicker · name (2 lines) · price · choice pill · button.
const cardKicker = (p) => p.picks && p.cat === 'oils' ? T('ערכת התנסות', 'Discovery kit')
  : p.cat === 'oils' ? (INSPIRED.has(p.sub) ? T('תמצית שמן בהשראת', 'Fragrance oil inspired by') : T('תמצית שמן', 'Fragrance oil'))
  : p.cat === 'diffusers' ? (subName(p.sub).replace(/^ל?(בית|חדרים|עסקים)\s*ו?/, '').replace(/^חללים\s*/, 'חללים ') || T('מפיץ ריח', 'Scent diffuser'))
  : p.cat === 'bundles' ? T('מארז משתלם', 'Value bundle')
  : p.cat === 'hair' ? 'OLIÈRE Paris'
  : p.cat === 'home' ? subName(p.sub).replace(/\s*NIKITA$/, '')
  : p.cat === 'glass' ? T('תמונת זכוכית', 'Glass art') + (p.sub ? ' · ' + subName(p.sub) : '')
  : p.cat === 'custom' ? T('עיצוב אישי', 'Custom design') : catName(p.cat);
// Bundle cards say at a glance how big a space the device scents and where it belongs (from the device's own specs and range).
const DEV_USE = { 'say-car': ['לרכב ולחדר קטן', 'Car & small room'], 'say-mini': ['לבית ולרכב', 'Home & car'], 'say-room-office': ['לחדר ולמשרד', 'Room & office'], 'say-100': ['לבית ולמשרד', 'Home & office'], 'say-150': ['לסלון ולבית', 'Living room & home'], 'say-fresh': ['לבית', 'For the home'], 'say-style': ['לבית', 'For the home'], 'say-300': ['לעסקים גדולים', 'Large businesses'], 'say-400': ['לעסקים גדולים', 'Large businesses'], 'say-ads': ['לעסק ולחנות', 'Business & shop'] };
function devArea(d) {
  const sp = (d.specs || []).find((x) => /שטח כיסוי/.test(x[0]))?.[1] || '';
  const a = sp.match(/עד\s*[\d,]+(?:\s*[–-]\s*[\d,]+)?\s*מ"[רק]/)?.[0] || String(d.sub || '').match(/(עד|מעל)\s*[\d,]+\s*מ"ר/)?.[0] || '';
  return he() ? a : a.replace('עד', 'Up to').replace('מעל', 'Over').replace('מ"ר', 'm²').replace('מ"ק', 'm³');
}
const CU_IC = { area: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', home: '<path d="M4 11.2 12 5l8 6.2V19a1 1 0 0 1-1 1h-4.5v-5h-5v5H5a1 1 0 0 1-1-1z"/>', car: '<path d="M5 16.5h14M6.5 11l1.6-4.2A1.5 1.5 0 0 1 9.5 6h5a1.5 1.5 0 0 1 1.4.8L17.5 11M4.5 11h15v5.5h-15z"/><circle cx="8" cy="16.5" r="1.4"/><circle cx="16" cy="16.5" r="1.4"/>', biz: '<path d="M4 20V9l8-4 8 4v11M9 20v-5h6v5M4 20h16"/>' };
function useChips(p) {
  const d = p.device && db.product(p.device); if (!d) return html`<p class="cu" aria-hidden="true"></p>`;
  const area = devArea(d); const u = DEV_USE[d.id]; if (!area && !u) return html`<p class="cu" aria-hidden="true"></p>`;
  const k = u ? (/רכב/.test(u[0]) ? 'car' : /עסק/.test(u[0]) ? 'biz' : 'home') : 'home';
  const i = (n) => raw(`<svg viewBox="0 0 24 24" aria-hidden="true">${CU_IC[n]}</svg>`);
  return html`<p class="cu">${area ? html`<span>${i('area')}<b>${area}</b></span>` : ''}${u ? html`<span>${i(k)}${T(...u)}</span>` : ''}</p>`;
}
// A gold corner ribbon on the photo of every product that comes with a free skin.
const giftRib = () => html`<span class="g-rib" aria-hidden="true"><i>${giftSvg()}${T('טפט במתנה', 'Free skin')}</i></span>`;
export function card(p, opts = {}) {
  if (opts.feature) return featureCard(p);
  const { main, alt, studio } = cardImgs(p);
  return html`<article class="card pc ${studio ? 'studio' : 'photo'}" data-pid="${p.id}">
    <a class="card-media" href="#/product/${p.id}" tabindex="-1" aria-hidden="true">
      ${media(p, 'm1', false, main)}${alt ? media(p, 'm2', false, alt) : ''}
      ${p.tag ? html`<span class="card-tag in-media">${t('tag_' + p.tag)}</span>` : ''}${p.skins?.length ? giftRib() : ''}
    </a>
    <div class="card-body">
      <span class="ck"><span>${cardKicker(p)}</span></span>
      <h3><a href="#/product/${p.id}">${L(p.short || p.name)}</a></h3>
      ${p.cat === 'bundles' ? useChips(p) : ''}
      <div class="cp">${p.quote ? html`<span class="price"><b class="pt-now pt-q">${T('מחיר לפי התאמה', 'Tailored price')}</b></span>` : priceTag(p)}</div>
      ${buyRow(p)}
    </div>
  </article>`;
}

// ---------- Home ----------
// A wide stone-counter photo for desktop, a 16:9 one for phones.
const heroPic = (base, first) => html`<picture><source media="(min-width: 900px)" srcset="${base}.webp"><img src="${base}-m.webp" alt="" width="1280" height="720" ${raw(first ? 'fetchpriority="high"' : 'loading="lazy"')}></picture>`;
// The home carousel keeps its product films.
const HOME_FILMS = [
  { v: 'assets/video/say-100-film', pid: 'say-100', href: '#/product/say-100', he: 'SAY 100', en: 'SAY 100', k: 'SCENT DIFFUSERS', t: ['יוקרה שמרגישים', 'Luxury you can feel'], e: ['בכל חלל.', 'in every space.'],
    d: ['מפיצי ריח שקטים בעיצוב יוקרתי — ריח של מלון בוטיק, בבית ובעסק.', 'Silent, beautifully designed diffusers — a boutique-hotel scent at home and at work.'], go: ['לכל מפיצי הריח', 'All diffusers'], to: '#/shop/diffusers' },
  { v: 'assets/video/bundles-film', pid: 'bundle-say100-1l', href: '#/shop/bundles', he: 'מארזים משתלמים', en: 'Value bundles', k: 'VALUE BUNDLES', t: ['מכשיר ותמצית', 'A device and an oil'], e: ['במארז אחד.', 'in one box.'],
    d: ['מפיץ ריח ותמציות שמן במארז אחד — חוויית בישום שלמה, במחיר שמשתלם יותר.', 'A diffuser and fragrance oils in one box — the whole experience, for less.'], go: ['לכל המארזים', 'All bundles'], to: '#/shop/bundles' },
  { v: 'assets/video/kit-14-film', pid: 'kit-14', href: '#/product/kit-14', he: 'ערכת 14 ריחות', en: '14-scent kit', k: 'PERFUME OILS', t: ['14 ריחות.', '14 scents.'], e: ['מסע אחד.', 'One journey.'],
    d: ['פותחים, מריחים ומגלים את ריח החתימה שלכם — לפני שקונים בקבוק גדול.', 'Open, smell and find your signature scent before buying a big bottle.'], go: ['לכל תמציות השמן', 'All fragrance oils'], to: '#/shop/oils' },
  { v: 'assets/video/hair-film', href: '#/shop/hair', he: 'טיפוח השיער · OLIÈRE', en: 'Hair care · OLIÈRE', k: 'HAIR CARE', t: ['טיפוח מקצועי', 'Professional care'], e: ['בניחוח יוקרתי.', 'with a luxury scent.'],
    d: ['שש סדרות של OLIÈRE Paris — שמפו, מסכות, סרומים ועיצוב.', 'Six OLIÈRE Paris lines — shampoos, masks, serums and styling.'], go: ['לכל מוצרי השיער', 'All hair care'], to: '#/shop/hair' },
  { v: 'assets/video/glass-film', href: '#/shop/glass', he: 'תמונות זכוכית', en: 'Glass art', k: 'GLASS ART', t: ['גלריה אמיתית', 'A real gallery'], e: ['על הקיר שלכם.', 'on your wall.'],
    d: ['תמונות על זכוכית מחוסמת אקסטרה קליר — מוכנות או מהתמונה שלכם.', 'Prints on extra-clear tempered glass — ready-made or from your photo.'], go: ['לכל העיצובים', 'All designs'], to: '#/shop/glass' },
  { v: 'assets/video/home-film', href: '#/shop/home', he: 'ניקיון ואווירה', en: 'Cleaning & ambience', k: 'CLEANING & AMBIENCE', t: ['בית נקי', 'A clean home'], e: ['שמריח כמו מלון.', 'that smells like a hotel.'],
    d: ['NIKITA ופינל — ניקיון עמוק וניחוח שנשאר לאורך זמן.', 'NIKITA and Finel — deep cleaning and a scent that lasts.'], go: ['למגוון המוצרים', 'See the products'], to: '#/shop/home' },
];
export const HERO_SLIDES = [
  { pid: 'bundle-say300-1l', he: 'SAY 300 עם תמצית ליטר', en: 'SAY 300 with a litre of oil' },
  { pid: 'bundle-say150-1l', he: 'SAY 150 עם תמצית ליטר', en: 'SAY 150 with a litre of oil' },
  { pid: 'say-150', he: 'SAY 150, בשחור ובלבן', en: 'SAY 150, black and white' },
];
const FAMILY_EN = { 'בתי מלון ויוקרה': 'Hotels', 'חנויות ורשתות מובילות': 'Boutiques', 'השראת בשמים יוקרתיים': 'Fine fragrance', 'טבע וספא': 'Nature & spa', 'ניחוחות קלאסיים': 'Classics', 'ניקיון ורעננות': 'Fresh & clean', 'מאפים ומתוקים': 'Gourmand' };
const arrow = () => (he() ? '←' : '→');

// Circular seal text: one glyph per angle (textPath is unreliable inside RTL documents).
function sealSVG(text) {
  const ch = [...text]; const n = ch.length;
  return raw(`<svg viewBox="0 0 200 200" direction="ltr" aria-hidden="true">${ch.map((c, i) => `<text x="100" y="24" text-anchor="middle" transform="rotate(${(i * 360 / n).toFixed(2)} 100 100)">${c === ' ' ? '&#160;' : c}</text>`).join('')}</svg>`);
}

const subTiles = (cat) => { const c = CATEGORIES.find((x) => x.id === cat); const subs = (db.SITE.subs?.[c.he] || []).filter((s2) => active().some((p) => p.sub === s2));
  return html`<div class="hc-subs">${subs.map((s2) => html`<a class="hc-sub ${cat === 'diffusers' ? 'studio' : ''}" href="#/shop/${cat}/${encodeURIComponent(s2)}"><span class="hc-sub-img"><img src="${small(subImg(cat, s2))}" alt="" loading="lazy" width="400" height="300"></span><b>${subName(s2)}</b><small>${active().filter((p) => p.sub === s2).length} ${T('מוצרים', 'items')}</small></a>`)}</div>`; };
// Featured bundles: honest anchor = the real price of the same items bought separately.
const DEALS = [['bundle-say300-1l', [['say-300'], ['oil', '1 ליטר']]], ['bundle-say150-1l', [['say-150'], ['oil', '1 ליטר']]], ['bundle-say100-1l', [['say-100'], ['oil', '1 ליטר']]], ['bundle-5x100', [['oil', '100 מ"ל', 5]]], ['kit-14', []]];
function dealsSection() {
  const items = ['bundle-say150-1l', 'bundle-say300-1l', 'bundle-car', 'bundle-say100-1l'].map((id) => db.product(id)).filter((p) => p && p.active !== false);
  if (!items.length) return '';
  return html`<section class="hs dl" aria-labelledby="dl-t"><div class="wrap">${homeHead('VALUE BUNDLES', html`<span id="dl-t">${T('מארזים משתלמים', 'Value bundles')}</span>`)}
    <div class="grid shop-grid">${items.map((p) => card(p))}</div>
    ${homeGo('#/shop/bundles', T('לכל המארזים', 'All bundles'))}</div></section>`;
}

// Home: a slim band of films, then the shop in the owner's order.
const homeHead = (k, h) => html`<header class="hs-h lst-h"><span class="lst-k latin">${k}</span><h2>${h}</h2><i class="lst-orn" aria-hidden="true"></i></header>`;
// The way on to the whole category sits under the cards, where the visitor has just finished looking.
const homeGo = (href, go) => html`<p class="hs-more"><a class="hs-go" href="${href}">${go} <span aria-hidden="true">${arrow()}</span></a></p>`;
const homeTiles = (items, cls = '') => html`<div class="hs-tiles ${cls}">${items.map((x) => html`<a class="hs-t" href="${x.href}"><span class="hs-ti ${x.studio ? 'studio' : ''}"><img src="${small(x.img)}" alt="" loading="lazy" width="500" height="500"></span><b>${x.title}</b>${x.sub ? html`<small>${x.sub}</small>` : ''}</a>`)}</div>`;
export function home() {
  const all = active(); const P = (ids) => ids.map((id) => db.product(id)).filter((p) => p && p.active !== false && !p.addon);
  const count = (fn) => all.filter(fn).length;
  const slides = HOME_FILMS.map((x) => ({ ...x, p: x.pid ? db.product(x.pid) : null }));
  const oilSubs = [['בתי מלון ויוקרה', 'מלונות'], ['השראת בשמים יוקרתיים', 'בהשראת בשמים'], ['חנויות ורשתות מובילות', 'רשתות'], ['טבע וספא', 'אווירה וספא']];
  const hairSets = [['Valour', 'ol-set-val'], ['Ordinaire', 'ol-set-ord'], ['Hydra Wave', 'ol-set-hw-mgs'], ['Color Éclat', 'ol-set-ce']];
  const glassSubs = ['בעלי חיים', 'נופים', 'מותגים', 'דת ומסורת'];
  return html`
  <header class="ch hh" aria-labelledby="hero-t"><div class="ch-media hh-media" role="region" aria-roledescription="carousel" aria-label="${T('סרטונים', 'Films')}">
      ${slides.map((x, i) => html`<figure class="hh-s ${i ? '' : 'on'}">${x.img ? heroPic(x.img, !i) : html`<video data-src="${filmSrc(x.v)}" ${raw(i ? `data-poster="${posterSrc(x.v)}"` : `poster="${posterSrc(x.v)}"`)} muted loop playsinline ${raw(i ? 'preload="none"' : 'autoplay preload="auto"')} aria-hidden="true"></video>`}</figure>`)}
      <div class="h-dots" aria-hidden="true">${slides.map((_, i) => html`<i class="${i ? '' : 'on'}"></i>`)}</div>
      <div class="sr-only">${slides.map((_, i) => html`<button data-action="slide" data-i="${i}" aria-label="${T('סרטון', 'Film')} ${i + 1}"></button>`)}</div></div>
    <div class="ch-body wrap">
      <div class="hh-chips">${slides.map((x, i) => { const club = x.p ? clubOf(x.p) : 0; const now = x.p ? (club || minPrice(x.p)) : 0; const was = club ? x.p.was : 0;
        return html`<a class="hh-c ${i ? '' : 'on'}" href="${x.href}">${club ? html`<em class="hh-club">${crown()}${T('מחיר מועדון', 'Club price')}</em>` : ''}<b>${T(x.he, x.en)}</b>${now ? html`<span>${was ? html`<s>${m(was)}</s>` : ''}${m(now)}</span>` : ''}<i aria-hidden="true">‹</i></a>`; })}</div>
      <div class="hh-txt" aria-live="polite">${slides.map((x, i) => html`<div class="hh-t ${i ? '' : 'on'}" ${raw(i ? 'aria-hidden="true"' : '')}>
      <p class="ch-k latin">${x.k}</p>
      ${i ? html`<p class="hh-h1">${T(...x.t)} <em>${T(...x.e)}</em></p>` : html`<h1 id="hero-t" class="hh-h1">${T(...x.t)} <em>${T(...x.e)}</em></h1>`}
      <p class="ch-d">${T(...x.d)}</p>
      <div class="hh-cta"><a class="ch-go" href="${x.to}" ${raw(i ? 'tabindex="-1"' : '')}>${T(...x.go)} <span aria-hidden="true">›</span></a></div></div>`)}</div></div></header>

  <section class="h-say" aria-labelledby="say-t"><div class="say-in"><span class="say-k latin" aria-hidden="true">SAY BOUTIQUE</span><h2 id="say-t">${t('slogan')}</h2><span class="say-rule" aria-hidden="true"></span><p>${t('sloganSub')}</p></div>
  <ul class="usp" aria-label="${T('למה SAY', 'Why SAY')}"><li><b>5</b>${T('שנות פעילות', 'years in business')}</li><li><b>₪</b>${T('יבוא ישיר לצרכן', 'direct import')}</li><li><b>✦</b>${T('התאמת ניחוח לבית ולעסק', 'scent matching for home & business')}</li><li><b>${raw('<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 6h12v10H2zM14 10h4l3 3v3h-7"/><circle cx="6" cy="18" r="1.8"/><circle cx="17" cy="18" r="1.8"/></svg>')}</b>${T('משלוחים לכל הארץ', 'delivery nationwide')}</li></ul></section>

  <nav class="hxc hxc4 hxc6 hxc9" aria-labelledby="hxc-t"><div class="wrap"><header class="hs-h lst-h hxc-h"><span class="lst-k latin">OUR WORLDS</span><h2 id="hxc-t">${T('העולמות של SAY', 'The worlds of SAY')}</h2><i class="lst-orn" aria-hidden="true"></i></header><div class="hxc-row">${[['diffusers', 'assets/products/say-150-white-front.webp'], ['bundles', 'assets/products/bnd-say150-1l.webp'], ['oils'], ['hair', 'assets/products/ol-set-ce-all.webp'], ['home', 'assets/products/set-nikita.webp'], ['glass']].map(([id, img]) => { const c = CATEGORIES.find((x) => x.id === id); return c ? html`<a href="#/shop/${id}" class="${id === 'bundles' ? 'has-gift' : ''}">${id === 'bundles' ? raw(GIFT_SVG) : ''}<span class="hxc-img"><img src="${small(img || c.img)}" alt="" width="120" height="120" loading="lazy"></span><b>${L(c)}</b></a>` : ''; })}${[['#/business', 'assets/products/circ-biz.webp', T('לעסקים', 'For business')], ['#/wholesale', 'assets/products/set-stand.webp', T('סיטונאות', 'Wholesale')], ['#/rental', 'assets/products/say-400-front.webp', T('השכרה ומכירה', 'Rental & sales')]].map(([href, img, label]) => html`<a href="${href}" class="biz"><span class="hxc-img"><img src="${small(img)}" alt="" width="120" height="120" loading="lazy"></span><b>${label}</b></a>`)}</div></div></nav>

  <section class="hs hxp" aria-labelledby="hs1"><div class="wrap">${homeHead('MOST WANTED', html`<span id="hs1">${T('המבוקשים ביותר', 'Most wanted')}</span>`)}
    <div class="grid shop-grid hxp-grid">${P(['say-100', 'oil-king-david', 'say-150', 'kit-14']).map((p) => card(p))}</div>
    ${homeGo('#/shop', T('לכל המוצרים', 'Shop all'))}</div></section>

  ${dealsSection()}

  <section class="hs" aria-labelledby="hs3"><div class="wrap">${homeHead('SCENT DIFFUSERS', html`<span id="hs3">${T('מפיצי ריח', 'Scent diffusers')}</span>`)}
    <div class="grid shop-grid">${P(['say-car', 'say-100', 'say-150', 'say-300']).map((p) => card(p))}</div>
    ${homeGo('#/shop/diffusers', T(`לכל ${count((x) => x.cat === 'diffusers')} המפיצים`, 'All diffusers'))}</div></section>

  <section class="hs" aria-labelledby="hs4"><div class="wrap">${homeHead('PERFUME OILS', html`<span id="hs4">${T('תמציות שמן', 'Fragrance oils')}</span>`)}
    <a class="hs-finder" href="#/finder"><span><small>${T('לא בטוחים?', 'Not sure?')}</small><b>${T('מצאו את הריח שלכם ב־30 שניות', 'Find your scent in 30 seconds')}</b></span><i aria-hidden="true">${arrow()}</i></a>
    ${homeTiles(oilSubs.map(([s2, h]) => ({ img: subImg('oils', s2), title: T(h, subName(s2)), sub: `${count((x) => x.sub === s2)} ${T('ריחות', 'scents')}`, href: `#/shop/oils/${encodeURIComponent(s2)}` })))}
    ${homeGo('#/shop/oils', T(`לכל ${count((x) => x.cat === 'oils' && !x.picks)} התמציות`, 'All oils'))}</div></section>

  <section class="hs-club" aria-labelledby="hcl"><div class="wrap hs-club-in"><span class="hs-cl-k latin">SAY CLUB</span><p id="hcl"><b>${T('הצטרפו למועדון', 'Join the club')}</b>${T(' — 15% הנחה בהזמנה הראשונה, נקודות על כל קנייה ומתנה ביום ההולדת.', ' — 15% off your first order, points on every purchase and a birthday treat.')}</p><button class="ch-go" type="button" data-action="join-club">${T('להצטרפות', 'Join')} <span aria-hidden="true">›</span></button></div></section>

  <section class="hs" aria-labelledby="hs5"><div class="wrap">${homeHead('HAIR CARE · OLIÈRE PARIS', html`<span id="hs5">${T('טיפוח השיער', 'Hair care')}</span>`)}
    ${homeTiles(hairSets.map(([line, img]) => ({ img: `assets/products/${img}.webp`, title: line, sub: T('ערכת טיפוח', 'Care set'), href: `#/shop/hair/${encodeURIComponent(line)}` })), 'sets')}
    ${homeGo('#/shop/hair', T('לכל מוצרי השיער', 'All hair care'))}</div></section>

  <section class="hs" aria-labelledby="hs6"><div class="wrap">${homeHead('GLASS ART', html`<span id="hs6">${T('תמונות זכוכית', 'Glass art')}</span>`)}
    ${homeTiles(glassSubs.map((s2) => ({ img: subImg('glass', s2), title: subName(s2), sub: `${count((x) => x.cat === 'glass' && x.sub === s2)} ${T('עיצובים', 'designs')}`, href: `#/shop/glass/${encodeURIComponent(s2)}` })))}
    ${homeGo('#/shop/glass', T('לכל העיצובים', 'All designs'))}</div></section>

  <section class="hs" aria-labelledby="hs8"><div class="wrap">${homeHead('CLEANING & AMBIENCE', html`<span id="hs8">${T('ניקיון ומוצרים משלימים', 'Cleaning & essentials')}</span>`)}
    ${homeTiles([{ img: 'assets/products/set-nikita.webp', title: T('סדרת NIKITA', 'NIKITA range'), sub: T('ניקוי מקצועי', 'Professional cleaning'), href: `#/shop/home/${encodeURIComponent('ניקוי מקצועי NIKITA')}` },
      { img: 'assets/products/finel-perfume-c.webp', title: T('מבשמים', 'Fragrances'), sub: T('בישום לבית ולכביסה', 'Home & laundry scent'), href: '#/product/finel-perfume' },
      { img: 'assets/products/finel-floor-c.webp', title: T('חומרי שטיפה', 'Floor care'), sub: T('שמפו רצפות מרוכז', 'Concentrated floor shampoo'), href: '#/product/finel-floor' },
      { img: 'assets/products/finel-softener-c.webp', title: T('מרככים', 'Softeners'), sub: T('מרכך כביסה קומפקטי', 'Compact softener'), href: '#/product/finel-softener' }], 'sets')}
    ${homeGo('#/shop/home', T('לכל המוצרים', 'All products'))}</div></section>

  <section class="hs" aria-labelledby="hs9"><div class="wrap">${homeHead('WHOLESALE & STORES', html`<span id="hs9">${T('סיטונאים וחנויות', 'Wholesale & stores')}</span>`)}
    <div class="hs-ws"><a class="hs-ws-img" href="#/business/stands"><img src="assets/products/set-stand.webp" alt="${T('סטנד SAY BOUTIQUE בחנות', 'A SAY BOUTIQUE store stand')}" loading="lazy" width="1000" height="1000"></a>
      <div class="hs-ws-copy"><p>${T('מוכרים בחנות או מנהלים עסק? סטנד מעוצב של SAY BOUTIQUE עם מפיצים, תמציות ומוצרי טיפוח — במחירי סיטונאות ועם ליווי אישי.', 'Run a store or a business? A designed SAY BOUTIQUE stand with diffusers, oils and care — at wholesale prices, with personal support.')}</p>
        <ul class="hs-ws-l"><li>${T('מחירי סיטונאות מ־5 ליטר', 'Wholesale prices from 5 L')}</li><li>${T('סטנד מעוצב לחנות', 'A designed store stand')}</li><li>${T('מיתוג אישי ומפיצים לעסקים', 'Private label & business diffusers')}</li></ul>
        <div class="hs-ws-cta"><a class="ch-go" href="#/wholesale">${T('לסיטונאים', 'Wholesale')} <span aria-hidden="true">›</span></a><a class="hh-link" href="#/business/stands">${T('סטנדים לחנויות', 'Store stands')}</a></div></div></div></div></section>

  <section class="pfilm hs-film" aria-labelledby="rl-t"><div class="wrap"><div class="pf-in">
    <div class="pf-copy"><h2 id="rl-t">${T('SAY 100 — יוקרה שקטה', 'SAY 100: quiet luxury')}</h2><p>${T('בשקט, SAY 100 ממלא את החלל בניחוח נעים ומעניק לבית אווירה יוקרתית שכיף לחזור אליה.', 'Quietly, SAY 100 fills the room with a pleasant scent and gives your home a luxurious feel to come back to.')}</p></div>
    <figure class="pf-vid pf-pic">${heroPic('assets/products/hero-say100', false)}</figure>
    <div class="pf-buy">${(() => { const x = db.product('say-100'); const c = x ? clubOf(x) : 0; return x ? html`<span><b>SAY 100</b>${c ? html`<em class="hh-club">${crown()}${T('מחיר מועדון', 'Club price')}</em><s>${m(x.was)}</s>` : ''}<strong>${m(c || minPrice(x))}</strong></span>` : ''; })()}<a class="ch-go" href="#/product/say-100">${T('לרכישת SAY 100', 'Buy SAY 100')} <span aria-hidden="true">›</span></a></div>
  </div></div></section>

  <section class="h-service" aria-label="${T('משלוח, אחריות ושירות', 'Delivery, warranty & service')}"><div class="wrap">
    <div><b>${T('משלוח חינם', 'Free delivery')}</b><p>${T('בכל הזמנה מעל 299₪, עד הבית בתוך 7-10 ימים.', 'On orders over ₪299, at your door in 7–10 days.')}</p></div>
    <div><b>${T('אחריות יבואן', 'Importer warranty')}</b><p>${T('שנת אחריות יבואן על כל מפיצי הריח.', 'One-year importer warranty on every diffuser.')}</p></div>
    <div><b>${T('החזרה עד 14 יום', '14-day returns')}</b><p>${T('לא התאים? מחזירים בקלות, בהתאם לתקנון.', 'Not right? Easy returns, per our terms.')}</p></div>
    <div><b>${T('ליווי אישי', 'Personal advice')}</b><p>${T('לא בטוחים מה מתאים לחלל שלכם? כתבו לנו ונמליץ.', 'Not sure what suits your space? Message us.')} <a href="${waLink(T('שלום, אשמח להמלצה', 'Hi, I would like a recommendation'))}" target="_blank" rel="noopener noreferrer">${T('לוואטסאפ', 'WhatsApp')}</a></p></div>
  </div></section>`;
}

export const clubBlock = () => html`<section class="block club" aria-labelledby="club-t"><div class="wrap">
  <p class="eyebrow latin">Members Club</p><h2 id="club-t">${t('clubTitle')}</h2><p>${t('clubText')}</p>
  ${db.me() ? html`<a class="btn" href="#/account">${T('לאזור האישי', 'My account')}</a>` : html`<button class="btn club-join-btn" data-action="join-club" type="button">${T('הצטרפות למועדון — 15% הנחה', 'Join the club — 15% off')}</button>`}
  <p class="sr-only" aria-live="polite" id="club-msg"></p>
</div></section>`;

// ---------- Shop ----------
// Image for a subcategory "story" circle.
// A representative whose artwork sits whole inside the arched tile.
const SUB_REP = { 'דת ומסורת': 'glass-028' };
function subImg(cat, sub) {
  const b = db.SITE.site?.subBanners?.[sub]; if (b) return b;
  const rep = SUB_REP[sub] && db.product(SUB_REP[sub]); if (rep && rep.active !== false) return rep.img;
  const p = active().find((x) => x.sub === sub); return p ? p.pack || p.img : '';
}
const CAT_LEAD = {
  diffusers: ['מכשירי בישום שקטים בטכנולוגיית אידוי קר — מרכב ועד לובי של 300 מ"ר.', 'Silent cold-air diffusers — from your car to a 300 m² lobby.'],
  oils: ['תמציות בהשראת בתי מלון, בשמים אייקוניים וטבע — מ־10 מ"ל ועד 5 ליטר.', 'Oils inspired by hotels, iconic perfumes and nature — 10 ml to 5 L.'],
  bundles: ['מכשיר ומילוי במארז אחד, במחיר שמשתלם יותר.', 'A device and refill in one box, for less.'],
};
const PRICE_BANDS = [['', T('הכל', 'All')], ['0-100', T('עד 100₪', 'Up to ₪100')], ['100-300', '100–300₪'], ['300-9999', T('מעל 300₪', 'Over ₪300')]];
const CAT_SEARCH = {
  hair: [['כבר יודעים מה השיער שלכם אוהב?', 'Know what your hair loves?'], ['חפשו את המוצר האהוב עליכם לפי שם, סדרה או סוג הטיפול.', 'Search by name, line or treatment.'], ['למשל: מסכה, Hydra Wave, סרום…', 'e.g. mask, Hydra Wave, serum…']],
  glass: [['איזו יצירה תספר את הסיפור שלכם?', 'Which piece tells your story?'], ['חפשו לפי סגנון, נושא או עיצוב ומצאו את התמונה שתשלים את החלל שלכם.', 'Search by style or subject and find the piece for your space.'], ['למשל: אריות, נוף, ברכת הבית…', 'e.g. lions, landscape, home blessing…']],
  home: [['כבר יודעים מה הבית שלכם צריך?', 'Know what your home needs?'], ['חפשו לפי מוצר, סדרה או ניחוח — ונמצא את הפתרון הנקי ביותר.', 'Search by product, line or scent.'], ['למשל: רובה, אבנית, מרכך, NIKITA…', 'e.g. grout, limescale, softener…']],
  bundles: [['מחפשים את המארז המושלם?', 'Looking for the perfect bundle?'], ['הקלידו דגם, נפח או סוג מארז — ונראה לכם מה הכי משתלם.', 'Type a model, volume or bundle type.'], ['למשל: מארז רכב, SAY 150, ליטר…', 'e.g. car kit, SAY 150, litre…']],
};
const LIST_T = { oils: ['כל התמציות', 'All oils'], diffusers: ['כל המפיצים', 'All diffusers'], bundles: ['כל המארזים', 'All bundles'], hair: ['כל מוצרי השיער', 'All hair care'], home: ['כל מוצרי הניקיון', 'All cleaning'], glass: ['כל העיצובים', 'All designs'] };
const listHead = (title, kicker) => html`<header class="lst-h"><span class="lst-k latin">${kicker || 'THE COLLECTION'}</span><h2>${title}</h2><i class="lst-orn" aria-hidden="true"></i></header>`;
const sortBar = (q, sort, n, f = {}, scent = true) => { const active_ = (f.str ? 1 : 0) + (f.notes?.length || 0) + (f.stock ? 1 : 0) + (f.space ? 1 : 0) + (f.color ? 1 : 0) + (f.sub2 ? 1 : 0); return html`<div class="toolbar2">
  <div class="tb-btns">
    ${scent ? '' : raw('<!--')}<button class="tb-btn" data-action="filter-open" aria-haspopup="dialog"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M7 12h10M10 17h4"/></svg><span>${T('סינון', 'Filter')}</span>${active_ ? html`<em>${active_}</em>` : ''}</button>${scent ? '' : raw('-->')}
    <label class="tb-btn sel"><span class="sr-only">${t('sortBy')}</span><select id="sort" data-input="sort">
      ${[['pop', T('מומלצים', 'Recommended')], ['low', t('sortLow')], ['high', t('sortHigh')], ['name', t('sortName')]].map(([v, l]) => html`<option value="${v}" ${raw(sort === v ? 'selected' : '')}>${l}</option>`)}
    </select><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10l5 5 5-5"/></svg></label>
  </div>
  <p class="count" aria-live="polite"><b>${n}</b> ${t('results')}${active_ ? html` · <button class="link-btn" data-action="filter-clear">${T('ניקוי סינון', 'Clear filters')}</button>` : ''}</p></div>`; };

export function filterSheet(f = {}, cat = '') {
  return html`<div class="modal-bg sheet-bg"><aside class="sheet" role="dialog" aria-modal="true" aria-labelledby="fs-t">
    <header><h2 id="fs-t">${T('סינון', 'Filter')}</h2><button class="icon-x" data-action="modal-close" aria-label="${t('close')}">×</button></header>
    <form data-form="filter">
      ${cat === 'diffusers' ? html`<fieldset><legend>${T('גודל החלל', 'Space size')}</legend><div class="fs-opts">${[['', T('הכל', 'All')], ...(db.SITE.subs?.['מפיצי ריח'] || []).map((x) => [x, subName(x)])].map(([v, l2]) => html`<label><input type="radio" name="space" value="${v}" ${raw((f.space || '') === v ? 'checked' : '')}><span>${l2}</span></label>`)}</div></fieldset>
      <fieldset><legend>${T('צבע', 'Colour')}</legend><div class="fs-opts">${[['', T('הכל', 'All')], ['לבן', T('לבן', 'White')], ['שחור', T('שחור', 'Black')], ['ברונזה', T('ברונזה', 'Bronze')], ['כסף', T('כסוף / אפור', 'Silver / grey')]].map(([v, l2]) => html`<label><input type="radio" name="color" value="${v}" ${raw((f.color || '') === v ? 'checked' : '')}><span>${l2}</span></label>`)}</div></fieldset>` : html`
      ${cat !== 'oils' && cat ? (() => { const subs = (db.SITE.subs?.[CATEGORIES.find((x) => x.id === cat)?.he] || []).filter((s2) => active().some((p) => p.sub === s2)); return subs.length ? html`<fieldset><legend>${cat === 'hair' ? T('סדרה', 'Line') : T('סוג', 'Type')}</legend><div class="fs-opts">${[['', T('הכל', 'All')], ...subs.map((x) => [x, subName(x)])].map(([v, l2]) => html`<label><input type="radio" name="sub2" value="${v}" ${raw((f.sub2 || '') === v ? 'checked' : '')}><span>${l2}</span></label>`)}</div></fieldset>` : ''; })() : html`
      <fieldset><legend>${T('עוצמת הריח', 'Scent strength')}</legend><div class="fs-opts">${[['', 'הכל', 'All'], ...STRENGTHS].map(([v, h, e]) => html`<label><input type="radio" name="str" value="${v}" ${raw((f.str || '') === v ? 'checked' : '')}><span>${T(h, e)}</span></label>`)}</div></fieldset>
      <fieldset><legend>${T('אופי הריח', 'Scent character')} <small>${T('אפשר לבחור כמה', 'pick any')}</small></legend><div class="fs-opts">${NOTES.map(([v, h, e]) => html`<label><input type="checkbox" name="notes" value="${v}" ${raw(f.notes?.includes(v) ? 'checked' : '')}><span>${T(h, e)}</span></label>`)}</div></fieldset>`}`}
      <label class="switch big"><input type="checkbox" name="stock" ${raw(f.stock ? 'checked' : '')}><span></span>${T('במלאי בלבד', 'In stock only')}</label>
      <button class="btn block" type="submit">${T('הצגת תוצאות', 'Show results')}</button>
    </form></aside></div>`;
}

const catTabs = (cat) => html`<nav class="cat-pills" aria-label="${t('categories')}" data-center>
  <a href="#/shop" aria-current="${!cat}">${t('all')}</a>
  ${CATEGORIES.map((x) => { const n = active().filter((p) => p.cat === x.id).length; return html`<a href="#/shop/${x.id}" aria-current="${cat === x.id}">${L(x)}${n ? html`<small>${n}</small>` : html`<small class="soon">${T('בקרוב', 'soon')}</small>`}</a>`; })}
</nav>`;

export function shop(cat, q = '', sort = 'pop', sub = '', f = {}) {
  if (cat === 'custom' && !q) { const pp = productPage('glass-custom'); return html`<div class="shop-page custom-pg"><div class="wrap cat-top">${catTabs('custom')}</div>${catHero('custom')}<div id="cat-start"></div>${pp || ''}</div><div class="block"></div>`; }
  let list = active();
  if (f.space) list = list.filter((p) => p.cat !== 'diffusers' || p.sub === f.space);
  if (f.color) list = list.filter((p) => p.cat !== 'diffusers' || (p.options?.[0]?.values || []).some((v) => (f.color === 'כסף' ? /כסף|כסוף|אפור|silver|grey/i : new RegExp(f.color)).test(v.he)));
  if (f.str) list = list.filter((p) => p.cat !== 'oils' || scentOf(p).strength === f.str);
  if (f.notes?.length) list = list.filter((p) => p.cat !== 'oils' || scentOf(p).notes.some((n) => f.notes.includes(n)));
  if (f.stock) list = list.filter((p) => p.quote || p.stock > 0);
  if (f.sub2 && cat && (db.SITE.subs?.[CATEGORIES.find((x) => x.id === cat)?.he] || []).includes(f.sub2)) list = list.filter((p) => p.sub === f.sub2);
  if (cat) list = list.filter((p) => p.cat === cat);
  if (sub) list = list.filter((p) => p.sub === sub);
  if (q) { const sc = list.map((p) => [p, matchProduct(p, q)]); const best = Math.max(0, ...sc.map((x) => x[1])); list = sc.filter(([, v]) => v && v === best).map(([p]) => p); }
  if (sort === 'low') list.sort((a, b) => minPrice(a) - minPrice(b));
  if (sort === 'high') list.sort((a, b) => minPrice(b) - minPrice(a));
  if (sort === 'name') list.sort((a, b) => L(a.name).localeCompare(L(b.name), getLang()));
  const c = CATEGORIES.find((x) => x.id === cat);

  // ---- Shop landing: curated rails per category ----
  if (!cat && !q) {
    const cats = CATEGORIES.filter((x) => active().some((p) => p.cat === x.id));
    return html`<div class="shop-page"><div class="wrap cat-top">${catTabs('')}</div>
      <header class="sx"><div class="wrap sx-in">
        <div class="sx-copy"><p class="sx-k">The collection</p>
          <h1>${T('הבית שלכם,', 'Your home,')}<br><em>${T('בניחוח של מלון בוטיק.', 'scented like a boutique hotel.')}</em></h1>
          <p class="sx-lead">${T('מכשירי בישום, תמציות שמן ומארזים — במחירי יבואן, עד הבית. מאיפה תרצו להתחיל?', 'Diffusers, oils and bundles at importer prices. Where would you like to start?')}</p>
          <div class="sx-paths">
            <a href="#/shop/diffusers"><b>${T('אני מחפש/ת מכשיר', 'I need a device')}</b><small>${T('לפי גודל החלל', 'By space size')}</small></a>
            <a href="#/shop/oils"><b>${T('אני מחפש/ת ריח', 'I want a scent')}</b><small>${T(`${active().filter((p) => p.cat === 'oils' && !p.picks).length} ריחות`, 'Many scents')}</small></a>
            <a class="dark" href="#/finder"><b>${T('לא בטוחים? עזרו לי', 'Not sure? Help me')}</b><small>${T('3 שאלות, 30 שניות', '3 questions, 30 seconds')}</small></a>
          </div>
          <ul class="sx-stats"><li><b>${active().length}</b>${T('מוצרים', 'products')}</li><li><b>299 ₪</b>${T('משלוח חינם מעל', 'free shipping over')}</li><li><b>15%</b>${T('למצטרפים למועדון', 'for club members')}</li></ul>
        </div>
        <div class="sx-bento">${[['diffusers', 'assets/products/hero-diffusers-m.webp'], ['oils', 'assets/products/hero-oils-m.webp'], ['bundles', 'assets/products/hero-bundles-m.webp'], ['kit', 'assets/products/kit-14.webp']].map(([id, img], i) => { const c = CATEGORIES.find((x) => x.id === id); const n = id === 'kit' ? 0 : active().filter((p) => p.cat === id).length; const href = id === 'kit' ? '#/product/kit-14' : `#/shop/${id}`;
          return html`<a class="sx-t t${i}" href="${href}"><img src="${i ? small(img) : img}" alt="" width="800" height="800" ${raw(i ? 'loading="lazy"' : 'fetchpriority="high"')}><span><b>${c ? L(c) : T('ערכת התנסות', 'Discovery kit')}</b><small>${n ? `${n} ${T('מוצרים', 'items')}` : T('14 ריחות לבחירה', '14 scents to choose')}</small></span></a>`; })}</div>
      </div>
      ${CATEGORIES.some((x) => !cats.includes(x)) ? html`<p class="wrap sx-soon"><b>${T('בקרוב בבוטיק', 'Coming soon')}</b>${CATEGORIES.filter((x) => !cats.includes(x)).map((x) => html`<a href="#/shop/${x.id}">${L(x)}</a>`)}</p>` : ''}
      </header>
      <div class="wrap">
        ${cats.map((x) => { const items = active().filter((p) => p.cat === x.id); return html`<section class="rail-sec" aria-labelledby="r-${x.id}">
          <header class="rail-h"><div><h2 id="r-${x.id}">${L(x)}</h2><p>${T(...(CAT_LEAD[x.id] || ['', '']))}</p></div><a class="u-link" href="#/shop/${x.id}">${T('לכל ה', 'All ')}${L(x)} (${items.length}) <span aria-hidden="true">${he() ? '←' : '→'}</span></a></header>
          ${(() => { const subs = (db.SITE.subs?.[x.he] || []).filter((s2) => active().some((p) => p.sub === s2)); return subs.length > 1 ? html`<nav class="stories mini" aria-label="${T('תת־קטגוריות', 'Subcategories')} — ${L(x)}">${subs.map((s2) => html`<a href="#/shop/${x.id}/${encodeURIComponent(s2)}"><span class="st-img ${x.id === 'diffusers' ? 'studio' : ''}"><img src="${small(subImg(x.id, s2))}" alt="" width="120" height="120" loading="lazy"></span><b>${subName(s2)}</b></a>`)}</nav>` : ''; })()}
          <div class="rail">${items.slice(0, 8).map((p, i) => (i < 4 ? raw(String(card(p)).replace(/loading="lazy"/g, 'loading="eager"')) : card(p)))}</div></section>`; })}
      </div></div><div class="block"></div>`;
  }

  const subs = (db.SITE.subs?.[c?.he] || []).filter((s2) => active().some((p) => p.sub === s2));
  const soon = c && !active().some((p) => p.cat === cat);
  const heroImg = sub ? subImg(cat, sub) : cat === 'diffusers' ? 'assets/products/say-150-white-front.webp' : c?.img;
  const title = sub ? subName(sub) : cat ? catName(cat) : T('תוצאות חיפוש', 'Search results');
  if (cat === 'oils' && !sub && !q) {
    // Step one: pick a feeling (the four moods filter the collection). Step two: pick a world you already know.
    const kit = active().find((p) => p.picks === 14);
    const moods = [['fresh', 'נקי ורענן', 'Clean & fresh', 'כביסה נקייה, בריזה של ים ובוקר רענן.', 'Fresh laundry, a sea breeze, a crisp morning.', 'oil-sea-breeze'],
      ['sweet', 'חמים ומתוק', 'Warm & sweet', 'וניל, קפה ומאפה חם — בית שמחבק.', 'Vanilla, coffee and warm pastry — a home that hugs.', 'oil-vanilla-coffee'],
      ['floral', 'רך ופרחוני', 'Soft & floral', 'תה לבן, פריחה ושקט של ספא.', 'White tea, blossom and spa calm.', 'oil-white-tea'],
      ['rich', 'עמוק ויוקרתי', 'Deep & luxurious', 'ענבר, עצים ולובי של מלון חמישה כוכבים.', 'Amber, woods and a five-star hotel lobby.', 'oil-royal-amber']];
    const worlds = [['בתי מלון ויוקרה', 'בתי מלון ויוקרה'], ['חנויות ורשתות מובילות', 'חנויות ורשתות'], ['השראת בשמים יוקרתיים', 'השראת בשמי יוקרה'], ['טבע וספא', 'טבע וספא'], ['ניקיון ורעננות', 'ניקיון ורעננות'], ['מאפים ומתוקים', 'מאפים ומתוקים']]
      .map(([s2, h]) => ({ s2, h, n: active().filter((p) => p.sub === s2 && !p.picks).length })).filter((x) => x.n);
    const items = list.filter((p) => !p.picks);
    const on = f.notes || [];
    return html`<div class="shop-page oz"><div class="wrap cat-top">${catTabs('oils')}</div>${catHero('oils')}
    <div class="wrap">
      <section class="oz-moods oz2" aria-labelledby="oz-m"><header class="oz2-h"><p class="oz2-k">${T('שלב ראשון · בחירה לפי אווירה', 'Step one · choose a mood')}</p><h2 id="oz-m">${T('לכל אווירה יש ריח.', 'Every mood has a scent.')}</h2><p>${T('בחרו את התחושה שתרצו ליצור וגלו את הניחוחות שמתאימים לכם.', 'Choose the feeling you want to create and discover the scents that suit you.')}</p></header>
        <div class="ozm-grid">${moods.map(([k, h, e, d, de, pid]) => { const img = db.product(pid)?.img || subImg('oils', 'טבע וספא'); return html`<button type="button" class="ozm ${on.includes(k) ? 'on' : ''}" data-action="mood" data-k="${k}" aria-pressed="${on.includes(k)}"><span class="ozm-img"><img src="${small(img)}" alt="" loading="lazy" width="500" height="500"></span><b>${T(h, e)}</b><small>${T(d, de)}</small></button>`; })}</div>
        ${kit ? html`<a class="oz-kit" href="#/product/${kit.id}"><b>${T('עדיין לא בטוחים? אל תנחשו — תריחו.', 'Still unsure? Do not guess — smell.')}</b><span>${T('ערכת התנסות: 14 ריחות של 10 מ"ל', 'Discovery kit: 14 × 10 ml')} · ${m(minPrice(kit))}</span><i aria-hidden="true">${he() ? '←' : '→'}</i></a>` : ''}
      </section>
      <section class="oz-worlds oz2" aria-labelledby="oz-w"><header class="oz2-h"><p class="oz2-k">${T('שלב שני · בחירה לפי קטגוריה', 'Step two · choose a world')}</p><h2 id="oz-w">${T('ריחות מוכרים, חוויות אהובות.', 'Familiar scents, favourite places.')}</h2><p>${T('גלו את הניחוחות בהשראת המלונות, הרשתות והבשמים שאתם אוהבים.', 'Discover scents inspired by the hotels, stores and perfumes you love.')}</p></header>
        <div class="ozw-grid">${worlds.map(({ s2, h, n }) => html`<a class="ozw" href="#/shop/oils/${encodeURIComponent(s2)}"><span class="ozw-img"><img src="${small(subImg('oils', s2))}" alt="" loading="lazy" width="500" height="500"></span><b>${T(h, subName(s2))}</b><small>${n} ${T('ריחות', 'scents')}</small></a>`)}</div>
      </section>
      <div class="oz-mx oz-mx-top">${matchBox('ozt')}</div>
      <section id="oz-all" class="oz-all">${listHead(on.length ? T('הריחות שמתאימים לכם', 'Your matches') : T('כל תמציות הריח', 'All fragrance oils'))}
      <form class="oz-search" role="search" data-form="oil-search"><label for="oz-q"><b>${T('מכירים כבר את הריח?', 'Already know the scent?')}</b>${T('חפשו לפי שם — מלון, בושם או ניחוח', 'Search by name — hotel, perfume or note')}</label>
        <div class="oz-sbox"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input id="oz-q" name="q" type="search" data-input="oz-q" maxlength="60" autocomplete="off" placeholder="${T('למשל: הילטון, וניל, טום פורד…', 'e.g. Hilton, vanilla, Tom Ford…')}"><button type="submit">${T('חיפוש', 'Search')}</button></div></form>
      <div class="ozc" role="group" aria-label="${T('סינון לפי אווירה', 'Filter by mood')}"><button type="button" class="${on.length ? '' : 'on'}" data-action="filter-clear" aria-pressed="${!on.length}">${T('הכל', 'All')}</button>${moods.map(([k, h, e]) => html`<button type="button" class="${on.includes(k) ? 'on' : ''}" data-action="mood" data-k="${k}" aria-pressed="${on.includes(k)}">${T(h, e)}</button>`)}</div>
      ${sortBar(q, sort, items.length, f)}
      <div class="grid shop-grid ox-grid">${items.map((p) => card(p))}</div>
      <div class="oz-mx">${matchBox('oz')}</div></section>
    </div></div><div class="block"></div>`;
  }
  const top = CAT_HERO[cat] && !sub && !q;
  return html`<div class="shop-page"><div class="wrap cat-top">${catTabs(cat)}</div>
    ${top ? html`${catHero(cat)}${cat === 'diffusers' ? dxQuick() : ''}` : sub && !q && c ? subHero(cat, sub, list.length) : html`    <header class="sp-head cat wrap">
      <div class="sp-head-t"><p class="kicker latin">${cat ? (CATEGORIES.find((x) => x.id === cat)?.en || '') : 'Search'}</p><h1>${title}</h1>
        ${c && !soon ? html`<p class="lead">${T(...(CAT_LEAD[cat] || [c.descHe, c.descEn]))}</p>` : ''}</div>
      ${heroImg ? html`<figure class="sp-arch"><img src="${heroImg}" alt="" width="900" height="1100" fetchpriority="high"></figure>` : html`<figure class="sp-arch empty"><img src="assets/img/mark.webp" alt="" width="180" height="156"></figure>`}
    </header>`}
    <div class="wrap" id="cat-start">
      ${cat === 'oils' && !soon ? html`<div class="oz-mx oz-mx-top">${matchBox('ct')}</div>` : ''}
      ${subs.length > 1 ? html`<nav class="stories" aria-label="${T('תת־קטגוריות', 'Subcategories')}">
        <a href="#/shop/${cat}" aria-current="${!sub}"><span class="st-img all">${T('הכל', 'All')}</span><b>${T('הכל', 'All')}</b></a>
        ${cat === 'glass' && db.product('glass-custom')?.active ? html`<a class="st-mine" href="#/shop/custom"><span class="st-img"><img src="${small(db.product('glass-custom').thumb || db.product('glass-custom').img)}" alt="" width="160" height="160" loading="lazy"><i aria-hidden="true">${raw('<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>')}</i></span><b>${T('עיצוב אישי', 'Your design')}</b></a>` : ''}
        ${subs.map((s2) => html`<a href="#/shop/${cat}/${encodeURIComponent(s2)}" aria-current="${s2 === sub}"><span class="st-img ${cat === 'diffusers' ? 'studio' : ''}"><img src="${small(subImg(cat, s2))}" alt="" width="160" height="160" loading="lazy"></span><b>${subName(s2)}</b></a>`)}
      </nav>` : ''}
      ${!soon && cat && cat !== 'diffusers' ? html`<form class="oz-search cat-search" role="search" data-form="cat-search"><label for="cq"><b>${T(...(CAT_SEARCH[cat]?.[0] || ['מחפשים משהו מסוים?', 'Looking for something specific?']))}</b>${T(...(CAT_SEARCH[cat]?.[1] || ['הקלידו מה שבא לכם — גם עם שגיאת כתיב נמצא', 'Type anything — typos are fine']))}</label>
        <div class="oz-sbox"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input id="cq" name="q" type="search" data-input="cat-q" maxlength="60" autocomplete="off" placeholder="${T(...(CAT_SEARCH[cat]?.[2] || ['חפשו לפי שם או סוג', 'Search by name or type']))}"><button type="submit">${T('חיפוש', 'Search')}</button></div></form>` : ''}
      ${soon ? html`<div class="soon-box"><p class="eyebrow latin">Coming soon</p><h2>${T('הקולקציה תעלה בקרוב', 'The collection is coming soon')}</h2><p>${T('אנחנו מכינים עבורכם קולקציה חדשה. רוצים לשמוע ראשונים או להזמין כבר עכשיו?', 'A new collection is on its way. Want to hear first or order now?')}</p><a class="btn" href="${waLink()}" target="_blank" rel="noopener noreferrer">${T('לפרטים בוואטסאפ', 'Ask on WhatsApp')}</a></div>` : html`
      ${list.length || q ? listHead(sub ? subName(sub) : q ? T('תוצאות החיפוש', 'Search results') : T(...(LIST_T[cat] || ['כל המוצרים', 'All products']))) : ''}
      ${sortBar(q, sort, list.length, f, true)}
      ${list.length ? html`<div class="grid shop-grid">${list.map((p) => card(p))}</div><p class="cat-none" hidden>${T('לא מצאנו התאמה. נסו מילה אחרת — או ', 'No match. Try another word — or ')}<a href="${waLink()}" target="_blank" rel="noopener noreferrer">${T('שאלו אותנו בוואטסאפ', 'ask us on WhatsApp')}</a></p>` : html`<div class="empty"><p>${T('לא נמצאו מוצרים בסינון הנוכחי. אפשר לשנות או לאפס את המסננים.', 'No products match these filters.')}</p><button class="btn ghost" data-action="filter-clear">${T('איפוס המסננים', 'Reset filters')}</button></div>`}`}
      ${cat === 'oils' && !soon && list.length ? html`<div class="oz-mx">${matchBox('cb')}</div>` : ''}
    </div></div><div class="block"></div>`;
}

// Diffusers: a lit "showroom" stage — every device side by side, sized to scale, each labelled with the space it covers.
const IC = {
  drop: '<path d="M12 3c3.5 4.4 6 7.7 6 11a6 6 0 01-12 0c0-3.3 2.5-6.6 6-11z"/>', flask: '<path d="M9 3h6M10 3v6L5 18.5A1.6 1.6 0 006.4 21h11.2a1.6 1.6 0 001.4-2.5L14 9V3M7.5 15h9"/>',
  leaf: '<path d="M5 19c0-9 5-14 15-15-1 10-6 15-15 15zM5 19l7-7"/>', diamond: '<path d="M6 4h12l3 5-9 11L3 9zM3 9h18M9 4l3 16 3-16"/>',
  wind: '<path d="M3 9h11a3 3 0 10-3-3M3 13h15a3 3 0 11-3 3M3 17h7"/>', house: '<path d="M3 11l9-7 9 7M5.5 9.5V20h13V9.5M10 20v-5h4v5"/>',
  speaker: '<path d="M4 9h4l5-4v14l-5-4H4zM16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12"/>', star: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8L3.5 9.7l5.9-.9z"/>',
  bottle: '<path d="M10 3h4v3h-4zM9 6h6l1 3v11a1 1 0 01-1 1H9a1 1 0 01-1-1V9z"/>', coins: '<ellipse cx="12" cy="6" rx="6" ry="2.5"/><path d="M6 6v4c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5V6M6 10v4c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5v-4M6 14v4c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5v-4"/>',
  gift: '<path d="M4 10h16v10H4zM3 7h18v3H3zM12 7v13M12 7c-1.5-3.5-5-3.5-4.5-1 .3 1 2.5 1 4.5 1zm0 0c1.5-3.5 5-3.5 4.5-1-.3 1-2.5 1-4.5 1z"/>',
  feather: '<path d="M20 4c-8 0-13 5-13 12v4M7 16c5 0 9-3 10-9M10 13h5"/>', flower: '<circle cx="12" cy="12" r="2.2"/><path d="M12 9.8c-1.5-3.5 1.5-5.8 0-6.8-1.5 1 1.5 3.3 0 6.8zM12 14.2c1.5 3.5-1.5 5.8 0 6.8 1.5-1-1.5-3.3 0-6.8zM9.8 12c-3.5 1.5-5.8-1.5-6.8 0 1 1.5 3.3-1.5 6.8 0zM14.2 12c3.5-1.5 5.8 1.5 6.8 0-1-1.5-3.3 1.5-6.8 0z"/>',
  sparkles: '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8zM18 15l.9 2.1L21 18l-2.1.9L18 21l-.9-2.1L15 18l2.1-.9zM5 15l.6 1.4L7 17l-1.4.6L5 19l-.6-1.4L3 17l1.4-.6z"/>',
  mosque: '<path d="M4 21V12l2-2 2 2v9M16 21v-9l2-2 2 2v9M8 21v-6a4 4 0 018 0v6M12 5c2 1.5 4 3.5 4 6H8c0-2.5 2-4.5 4-6zM12 3v2M3 21h18"/>',
  crown: '<path d="M3 18h18M4 18l-1-10 5 4 4-7 4 7 5-4-1 10"/>', frame: '<rect x="3" y="5" width="18" height="14" rx="1"/><path d="M3 15l5-4 4 3 3-2 6 4"/>',
  ruler: '<path d="M3 17L17 3l4 4L7 21zM7 13l2 2M10 10l2 2M13 7l2 2"/>',
};
const CAT_HERO = {
  oils: ['PERFUME OILS', 'תמציות שמן למפיצי ריח', 'Fragrance oils for diffusers', 'ניחוחות יוקרתיים בריכוז גבוה לאווירה מושלמת ועמידה לאורך זמן.', 'Luxurious, highly concentrated scents that last.', 'למגוון הניחוחות', 'Explore the scents', '#oz-all',
    [['drop', 'איכות פרימיום', 'Premium quality'], ['flask', 'לכל המפיצים', 'Any diffuser'], ['leaf', 'מבחר ניחוחות', 'Many scents'], ['diamond', 'ריכוז גבוה', 'Concentrated']]],
  diffusers: ['SCENT DIFFUSERS', 'מפיצי ריח', 'Scent diffusers', 'טכנולוגיה מתקדמת לבישום חללים עם ניחוחות יוקרתיים כמו במלון בוטיק.', 'Advanced space-scenting technology, like a boutique hotel.', 'לכל המפיצים', 'All diffusers', '#cat-start',
    [['diamond', 'עיצוב יוקרתי', 'Luxury design'], ['wind', 'פיזור אחיד', 'Even diffusion'], ['house', 'לבית ולעסק', 'Home & business'], ['speaker', 'שקט ועוצמתי', 'Quiet & strong']]],
  bundles: ['VALUE BUNDLES', 'מארזים משתלמים', 'Value bundles', 'מפיץ ריח + תמצית שמן – במארז אחד לחוויית בישום שלמה וחסכונית.', 'A diffuser and an oil in one box — complete and better value.', 'למארזים המיוחדים', 'See the bundles', '#cat-start',
    [['star', 'הנבחרים שלנו', 'Our top picks'], ['bottle', 'שילוב מנצח', 'Winning pair'], ['coins', 'חיסכון אמיתי', 'Real savings'], ['gift', 'מתנה מושלמת', 'Perfect gift']]],
  hair: ['HAIR CARE', 'טיפוח השיער', 'Hair care', 'סדרת טיפוח מקצועית לשיער בריא, רך, מבריק ומלא בניחוח יוקרתי.', 'Professional care for healthy, soft, shiny hair.', 'לכל מוצרי השיער', 'All hair care', '#cat-start',
    [['leaf', 'לכל יום', 'Everyday'], ['flask', 'איכות סלון', 'Salon quality'], ['feather', 'רך ומבריק', 'Soft & shiny'], ['drop', 'הזנה עמוקה', 'Deep nourishing']]],
  home: ['CLEANING & AMBIENCE', 'ניקיון ואווירה', 'Cleaning & ambience', 'מוצרי ניקיון איכותיים עם ניחוח יוקרתי שמשאירים את הבית נקי, רענן ומבושם לאורך זמן.', 'Quality cleaning products with a luxurious scent that lasts.', 'למגוון המוצרים', 'See the products', '#cat-start',
    [['leaf', 'איכות מקצועית', 'Pro quality'], ['house', 'לכל הבית', 'Every room'], ['flower', 'ניחוח עוצמתי', 'Strong scent'], ['sparkles', 'ניקיון עמוק', 'Deep clean']]],
  custom: ['CUSTOM DESIGN', 'עיצוב והתאמה אישית', 'Custom design', 'מעלים תמונה, בוחרים צורה ומידה, ומקבלים יצירת זכוכית שהיא רק שלכם.', 'Upload a photo, pick a shape and size, and get glass art that is yours alone.', 'בואו נעצב', 'Start designing', '#cat-start',
    [['frame', 'מהתמונה שלכם', 'From your photo'], ['feather', 'כיתוב אישי', 'Personal text'], ['ruler', 'כל מידה', 'Any size'], ['diamond', 'זכוכית 6 מ"מ', '6 mm glass']]],
  glass: ['GLASS ART', 'תמונות זכוכית', 'Glass art', 'תמונות על זכוכית מחוסמת אקסטרה קליר — גלריה אמיתית על הקיר שלכם.', 'Prints on extra-clear tempered glass — a real gallery on your wall.', 'לכל העיצובים', 'All designs', '#cat-start',
    [['diamond', 'מחוסמת 6 מ"מ', '6 mm tempered'], ['frame', '4 צורות', '4 shapes'], ['ruler', 'מידה אישית', 'Custom size'], ['house', 'לבית ולעסק', 'Home & business']]],
};
// Real footage where we have it; product montages elsewhere.
const HERO_FILM = { glass: 'assets/video/glass-film', diffusers: 'assets/video/say-100-film', oils: 'assets/video/kit-14-film', bundles: 'assets/video/bundles-film' };
// Stone-counter photos where there is no brand film.
const HERO_PIC = { hair: 'assets/products/hero-hair', home: 'assets/products/hero-home' };
function catHero(cat) {
  const h = CAT_HERO[cat]; if (!h) return '';
  const [k, he1, en1, he2, en2, he3, en3, to, feats] = h; const c = CATEGORIES.find((x) => x.id === cat);
  const film = HERO_FILM[cat] || `assets/video/cat-${cat}`;
  const media = HERO_PIC[cat] ? heroPic(HERO_PIC[cat], true) : CAT_FILMS.has(cat) ? html`<video data-src="${filmSrc(film)}" poster="${posterSrc(film)}" autoplay muted loop playsinline preload="metadata" aria-hidden="true"></video>` : html`<img src="${c?.img || ''}" alt="" width="1600" height="1000" fetchpriority="high">`;
  return html`<header class="ch"><div class="ch-media">${media}</div>
    <div class="ch-body wrap"><p class="ch-k latin">${k}</p><h1>${T(he1, en1)}</h1><p class="ch-d">${T(he2, en2)}</p>
      <button type="button" class="ch-go" data-action="cat-jump" data-to="${to}">${T(he3, en3)} <span aria-hidden="true">›</span></button>
      <ul class="ch-feats">${feats.map(([ic, fh, fe]) => html`<li><span class="ch-ic">${raw(`<svg viewBox="0 0 24 24" aria-hidden="true">${IC[ic]}</svg>`)}</span><span class="ch-ft">${T(fh, fe)}</span></li>`)}</ul></div></header>`;
}
const CAT_FILMS = new Set(['glass', 'diffusers', 'oils', 'bundles']);
// Every sub-category opens on its own main image: its products together on the stone counter, or its scene photo.
const SUB_HERO = { 'לחדרים וחללים קטנים - עד 30 מ"ר': 'sub-dx-small', 'לבית וחללים בינונים - עד 150 מ"ר': 'sub-dx-home', 'לעסקים וחללים גדולים - מעל 150 מ"ר': 'sub-dx-biz',
  'מארזים לרכב ולחדר': 'sub-bn-small', 'מארזים לבית': 'sub-bn-home', 'מארזים לעסקים': 'sub-bn-biz', 'מארזי תמציות': 'sub-bn-oils',
  'ערכות התנסות – מומלץ ללקוחות חדשים!': 'sub-kits', 'Color Éclat': 'sub-hair-ce', 'Hydra Wave': 'sub-hair-hw', Valour: 'sub-hair-val', Ordinaire: 'sub-hair-ord', Studio: 'sub-hair-st',
  'ניקוי מקצועי NIKITA': 'sub-home-nikita', 'פינל לבית': 'sub-home-finel' };
const SUB_LEAD = {
  'לחדרים וחללים קטנים - עד 30 מ"ר': ['מפיצים קומפקטיים לרכב, לחדר ולמשרד.', 'Compact diffusers for the car, a room or the office.'],
  'לבית וחללים בינונים - עד 150 מ"ר': ['מפיצים שקטים לסלון, למטבח ולחדרים — עד 150 מ"ר.', 'Quiet diffusers for living spaces up to 150 m².'],
  'לעסקים וחללים גדולים - מעל 150 מ"ר': ['בישום עוצמתי ללובי, לחנות ולמשרדים.', 'Powerful scenting for lobbies, stores and offices.'],
  'מארזים לרכב ולחדר': ['מפיץ קטן ותמציות שמן במארז אחד.', 'A small diffuser and oils in one box.'],
  'מארזים לבית': ['מפיץ לבית ותמציות שמן — כל מה שצריך כדי להתחיל.', 'A home diffuser and oils — all you need to start.'],
  'מארזים לעסקים': ['מפיץ לעסק ותמציות בנפחים גדולים, בחיסכון אמיתי.', 'A business diffuser with large oils, real savings.'],
  'מארזי תמציות': ['כמה תמציות במארז אחד — יותר ריחות, פחות כסף.', 'Several oils in one box — more scents for less.'],
  'ערכות התנסות – מומלץ ללקוחות חדשים!': ['מריחים לפני שבוחרים — ערכות של בקבוקוני 10 מ"ל.', 'Smell before you choose — sets of 10 ml vials.'],
};
function subHero(cat, sub, n) {
  const c = CATEGORIES.find((x) => x.id === cat); const base = SUB_HERO[sub];
  const media = base ? heroPic(`assets/products/${base}`, true) : html`<img src="${subImg(cat, sub)}" alt="" width="1600" height="1600" fetchpriority="high">`;
  const lead = SUB_LEAD[sub] || (cat === 'hair' ? ['קו טיפוח מקצועי של OLIÈRE Paris.', 'A professional OLIÈRE Paris care line.'] : [c?.descHe || '', c?.descEn || '']);
  return html`<header class="ch ch-sub"><div class="ch-media ${base ? '' : 'scene'}">${media}</div>
    <div class="ch-body wrap"><p class="ch-k latin">${c ? c.en : ''}</p><h1>${subName(sub)}</h1><p class="ch-d">${T(...lead)} <b class="ch-n">${n} ${T('מוצרים', 'items')}</b></p></div></header>`;
}
function dxQuick() {
  return html`<div class="wrap dx-q"><button type="button" class="qs" data-action="search-open"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><span><b>${T('יודעים מה אתם מחפשים?', 'Know what you want?')}</b>${T('הקליקו כאן וחפשו לפי דגם, חלל או ריח', 'Tap to search by model, space or scent')}</span><i>${T('חיפוש מהיר', 'Quick search')}</i></button></div>`;
}
function dxHead(crumbs) {
  const ids = [['say-car', 'רכב וחדר קטן', 'Car & small room', .34], ['say-room-office', 'עד 20 מ"ר', 'Up to 20 m²', .3], ['say-100', 'עד 100 מ"ר', 'Up to 100 m²', .45], ['say-150', 'עד 150 מ"ר', 'Up to 150 m²', .45], ['say-300', 'עד 300 מ"ר', 'Up to 300 m²', .5], ['say-400', 'לובי ואולם', 'Lobby & hall', 1]];
  const items = ids.map(([id, h, e, k]) => ({ p: db.product(id), h, e, k })).filter((x) => x.p && x.p.active !== false);
  return html`<header class="dx">
    <div class="dx-copy wrap">${crumbs}
      <p class="dx-k">${T('מפיצי ריח · טכנולוגיית אידוי קר', 'Diffusers · cold-air technology')}</p>
      <h1>${T('שקט. בלי מים. בלי חום.', 'Silent. No water. No heat.')}<br><em>${T('רק ריח של מלון.', 'Just a hotel scent.')}</em></h1>
      <p class="dx-lead">${T('מבחר מפיצי ריח לבית, למשרד, לעסק ולרכב — בחרו את הפתרון שמתאים לחלל שלכם.', 'Choose by the size of your space — smallest to largest. Tap one for details.')}</p>
    </div>
    <div class="wrap"><button type="button" class="qs" data-action="search-open"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><span><b>${T('יודעים מה אתם מחפשים?', 'Know what you want?')}</b>${T('הקליקו כאן וחפשו לפי דגם, חלל או ריח', 'Tap to search by model, space or scent')}</span><i>${T('חיפוש מהיר', 'Quick search')}</i></button></div>
  </header>`;
}

export function complements(p, n = 4) {
  const picks = [];
  const seen = new Set([p.id]); const add = (x) => { if (x && !seen.has(x.id) && x.active !== false && !x.addon) { seen.add(x.id); picks.push(x); } };
  for (const id of p.related || p.setItems || COMPLEMENTS[p.cat] || []) add(db.product(id));
  const cat = p.cat === 'custom' ? 'glass' : p.cat;
  for (const x of active()) if (picks.length < n && x.cat === cat && p.sub && x.sub === p.sub) add(x);
  for (const x of active()) if (picks.length < n && x.cat === cat) add(x);
  return picks.slice(0, n);
}

// Renders the sheet's rich description (emoji headings, "title: text" bullets).
function richText(text) {
  const out = []; let list = [];
  const flush = () => { if (list.length) { out.push(html`<ul class="feat">${list}</ul>`); list = []; } };
  for (const line of String(text || '').split('\n').map((l) => l.trim()).filter(Boolean)) {
    const m2 = line.match(/^([^:]{2,40}):\s*(.+)$/);
    // A short line with no sentence-ending period is a heading (the sheet's emoji markers are stripped).
    if ((/^\p{Extended_Pictographic}/u.test(line) || !/[.:]$/.test(line)) && line.length < 70 && !m2) { flush(); out.push(html`<h3 class="rt-h">${line}</h3>`); }
    else if (m2) list.push(html`<li><b>${m2[1]}:</b> ${m2[2]}</li>`);
    else { flush(); out.push(html`<p>${line}</p>`); }
  }
  flush(); return out;
}

// Price per ml and saving vs the smallest size — an honest comparison, computed from the real prices.
const ml = (label) => { const n = parseFloat(String(label).replace(/[^\d.]/g, '')); if (!n) return 0; return /ליטר|l\b/i.test(label) ? n * 1000 : n; };
// Honest compare price: only a real before-sale price is crossed out (oils show their per-ml saving as a % next to each size).
// Which colour a photo shows, read from the file names: the word where the colour photos differ
// (say-100-white-front / say-100-gray-front → white / gray). Photos without that word suit every colour.
export function colourMap(p) {
  const opt = p.options?.find((o) => o.name?.he === 'צבע'); if (!opt || opt.values.length < 2) return null;
  const parts = opt.values.map((v) => (v.imgs?.[0] || '').replace(/^.*\//, '').replace(/(-sm)?\.webp$/, '').split('-'));
  if (parts.some((x) => x.length < 2)) return null;
  let k = 0; while (k < 12 && parts.every((x) => x[k] === parts[0][k])) k++;
  const tok = parts.map((x) => x[k]); if (tok.some((x) => !x) || new Set(tok).size !== tok.length) return null;
  const words = (src) => String(src || '').replace(/^.*\//, '').replace(/(-sm)?\.webp$/, '').split('-');
  const col = (src) => { const w = words(src); const i = tok.findIndex((x) => w.includes(x)); return i >= 0 ? opt.values[i].he : ''; };
  const ang = (src) => { const w = words(src); return w.filter((x) => !tok.includes(x)).join('-'); };
  return { col, ang, first: opt.values[0].he };
}
// Sale prices are club prices: a member sees the regular price crossed out; a guest sees the price members pay.
function cmpPrice(p, s, priceOf) {
  const club = clubOf(p, s);
  if (!club || !priceOf(s)) return { was: 0, save: 0, club: 0 };
  const save = Math.round((1 - club / p.was) * 100);
  return db.isMember() ? { was: p.was, save, sale: true, club } : { was: 0, save, club, guest: true };
}
// SAY 100 skins: one design is included with the device; every extra design is a paid add-on
// (catalog item "say-skin-extra" — its price is set in the admin like any product).
// The SAY 100 dressed in a skin (made from the skin's own artwork): assets/skins/skin-07.webp → assets/products/say100-skin-07.webp
// …and on the grey device: assets/products/say100-gray-skin-07.webp
export const skinOn = (img, grey) => String(img || '').replace(/^assets\/skins\/skin-(\d+)\.webp$/, `assets/products/say100-${grey ? 'gray-' : ''}skin-$1.webp`);
// Bundle photos: the SAY 100 face(s) in each shot, as four corners (top-left, top-right, bottom-right, bottom-left) on the 1254-px photo —
// the grey device stands at a slight angle, so its face is a gentle trapezoid. A picked skin is laid on them
// in the browser (app.js dressShot), so every bundle version, colour and skin mix shows the device as it will arrive.
export const DRESS_FACES = {"bnd-say100-1l":[[[240,210],[692,191],[694,986],[243,957]]],"bnd-say100-1l-white":[[[230,205],[764,205],[764,982],[230,982]]],"bnd-say100-2x500":[[[173,266],[568,247],[569,936],[176,909]]],"bnd-say100-2x500-white":[[[164,256],[650,256],[650,932],[164,932]]],"bnd-say100-4x250":[[[136,240],[522,217],[524,933],[138,910]]],"bnd-say100-4x250-white":[[[127,228],[616,228],[616,931],[127,931]]],"bnd-say100-5x100":[[[131,278],[504,264],[506,917],[130,894]]],"bnd-say100-5x100-white":[[[122,273],[583,273],[583,916],[122,916]]],"bnd-say100-3dev-3x500":[[[152,197],[405,189],[408,604],[154,600]],[[488,198],[740,188],[742,603],[490,602]],[[821,197],[1076,188],[1077,604],[821,601]]],"bnd-say100-3dev-3x500-white":[[[145,192],[444,192],[444,610],[145,610]],[[481,192],[779,192],[779,610],[481,610]],[[814,192],[1111,192],[1111,610],[814,610]]]};
// The flat panel inside each skin's photo (skin number NN in the assets/skins folder), [x0, y0, x1, y1].
export const SKIN_PANEL = { '01': [31,  42,  314,  475], '02': [29,  42,  311,  484], '03': [29,  43,  311,  475], '04': [28,  42,  311,  475], '05': [29,  42,  311,  475], '06': [29,  44,  311,  475], '07': [10,  15,  315,  509], '08': [31,  41,  308,  475], '09': [11,  15,  326,  509], '10': [29,  44,  309,  475], '11': [29,  44,  311,  484], '12': [29,  44,  309,  475], '13': [29,  44,  309,  484], '14': [30,  41,  313,  481], '15': [30,  42,  312,  483], '16': [33,  42,  311,  480], '17': [11,  15,  326,  509] };
export const facesOf = (src) => DRESS_FACES[String(src || '').split('/').pop().replace(/(-sm)?\.webp$/, '')] || [];
// A bag line's own photo: the bundle version (size) in the colour picked ("אפור מודרני · … · טפט: …").
export function lineShot(p, size, opt) {
  const z = p?.sizes?.find((x) => x.label === size); if (!z?.img) return '';
  const c = String(opt || '').split(' · ')[0].trim();
  return (z.cimg && z.cimg[c]) || z.img;
}
// The device colour named in a bag line (the part before the skins — a skin itself may be called "grey concrete").
const greyIn = (opt) => /אפור|gr[ae]y/i.test(String(opt || '').split(/(?:טפטים|טפט|Skins):/)[0]);
export const skinEach = () => { const x = db.product('say-skin-extra'); if (!x) return 0; const s = x.sizes[0]; return db.me()?.role === 'wholesale' && s.wholesale ? s.wholesale : s.price; };
// Free skins: one for every device in the version picked (the three-device bundle comes with three).
export const devicesIn = (p, size) => { const z = p.sizes.find((x) => x.label === size) || p.sizes[0]; return z?.devices || +(String(z?.label || '').match(/^(\d+)\s*(?:מכשירים|devices)/i) || [])[1] || 1; };
export const skinFree = (p, size) => (p.skinsFree ?? 1) * devicesIn(p, size);
export const skinFreeTxt = (n) => (n === 1 ? T('עיצוב אחד מתנה', 'One design free') : T(`${n} עיצובים מתנה · אחד לכל מכשיר`, `${n} designs free · one per device`));
export const skinGiftTxt = (n) => (n === 1 ? T('טפט מעוצב במתנה!', 'A designer skin, free!') : T(`${n} טפטים מעוצבים במתנה!`, `${n} designer skins, free!`));
export const skinGiftSub = (n) => (n === 1 ? T('בחרו עיצוב שילביש את המכשיר', 'Pick a design to dress your device') : T('עיצוב לכל מכשיר במארז · אפשר גם אותו עיצוב', 'A design for every device · the same one is fine too'));
// The skins as one swipeable row (it takes the gift banner's place, so the photo above stays in view).
function skinPicker(p, size) {
  const free = skinFree(p, size); const each = skinEach();
  const nav = (d, label, path) => html`<button type="button" class="sk-nav ${d > 0 ? 'next' : 'prev'}" data-action="sk-scroll" data-d="${d}" aria-label="${label}">${svgI(path)}</button>`;
  return html`<fieldset class="skins" aria-describedby="sk-n"><legend><span><b>${T('בחרו טפט למכשיר', 'Choose a skin')}</b><small><span id="sk-free">${skinFreeTxt(free)}</span>${each ? html` · ${T('כל נוסף', 'each extra')} <b class="sk-each">+${m(each)}</b>` : ''}<em id="sk-n" class="sk-n" aria-live="polite"></em></small></span><button type="button" class="sk-done" data-action="sk-open" aria-controls="sk-wrap">${T('סיום ✓', 'Done ✓')}</button></legend>
    <div class="sk-rail">${nav(-1, T('עיצובים קודמים', 'Previous designs'), '<path d="M9 6l6 6-6 6"/>')}<div class="sk-grid" data-free="${free}" data-each="${each}">${p.skins.map((k) => html`<label class="sk"><input type="checkbox" name="skin" value="${k.he}" data-input="skin" data-name="${L(k)}" data-on="${skinOn(k.img)}" data-on-g="${skinOn(k.img, true)}" data-art="${k.img}"><span><img src="${k.img}" alt="" loading="lazy" width="338" height="520"><b>${L(k)}</b></span></label>`)}</div>${nav(1, T('עיצובים נוספים', 'More designs'), '<path d="M15 6l-6 6 6 6"/>')}</div></fieldset>`;
}
// SAY 100 skins: a bright gift banner (three designs fanned out on a warm glow); the full choice opens on request, so the page stays short.
function skinGift(p, size) {
  const n = skinFree(p, size);
  return html`<div class="sk-box"><div class="sk-gift"><span class="skg-tag" aria-hidden="true">${T('מתנה', 'Gift')}</span>
    <span class="skg-t"><b>${skinGiftTxt(n)}</b><small>${skinGiftSub(n)}</small>
    <button type="button" class="skg-btn" data-action="sk-open" aria-expanded="false" aria-controls="sk-wrap">${T('בחירת עיצוב', 'Choose design')}</button></span>
    <span class="skg-im" aria-hidden="true"><i class="skg-glow"></i>${p.skins.slice(0, 3).map((k) => html`<img src="${k.img}" alt="" loading="lazy" width="338" height="520">`)}<i class="skg-sp s1">✦</i><i class="skg-sp s2">✦</i><i class="skg-sp s3">✦</i></span></div>
  <div class="sk-wrap" id="sk-wrap" hidden>${skinPicker(p, size)}</div></div>`;
}
// "Add to bag" with no skin picked: a friendly reminder with every design one tap away (or carry on, we send the favourite).
export function skinAsk(p, n = 1) {
  const many = n > 1;
  return html`<div class="modal-bg on-bg"><div class="oln up ska ${many ? 'many' : ''}" role="dialog" aria-modal="true" aria-labelledby="ska-t" aria-describedby="ska-s" data-n="${n}">
    <div class="up-top"><p class="up-ok ska-k">${giftSvg()} ${T('מתנה עם המכשיר', 'Free with the device')}</p><button class="up-x" data-action="modal-close" aria-label="${t('close')}">×</button></div>
    <img class="up-logo" src="assets/img/logo-wide.webp" alt="SAY Boutique" width="923" height="350">
    <h2 class="ska-t" id="ska-t">${many ? T('בחרו את הטפטים שלכם', 'Choose your skins') : T('בחרו את הטפט שלכם', 'Choose your skin')}</h2>
    <p class="ska-s" id="ska-s">${many ? T(`${n} עיצובים מגיעים עם המארז, אחד לכל מכשיר, בלי תוספת תשלום. בחרו עד ${n} עיצובים והוסיפו לסל.`, `${n} designs come with the bundle, one per device, at no extra cost. Pick up to ${n}, then add.`) : T('עיצוב אחד מגיע עם המכשיר, בלי תוספת תשלום. הקישו על העיצוב שאהבתם והוא נוסף להזמנה.', 'One design comes with the device at no extra cost. Tap the one you love to add it.')}</p>
    <div class="ska-grid">${p.skins.map((k) => html`<button type="button" class="ska-it" data-action="${many ? 'skin-ask-tog' : 'skin-ask-pick'}" data-v="${k.he}" ${raw(many ? 'aria-pressed="false"' : '')}><span class="ska-im"><img src="${k.img}" alt="" loading="lazy" width="338" height="520"></span><b>${L(k)}</b></button>`)}</div>
    ${many ? html`<button class="ska-go" type="button" data-action="skin-ask-done" disabled><span>${T('הוספה לסל', 'Add to bag')}</span> <em class="ska-c">0/${n}</em></button>` : ''}
    <button class="up-skip ska-skip" type="button" data-action="skin-ask-skip">${T('להמשיך בלי לבחור · נשלח את העיצוב האהוב ביותר', 'Continue without · we send the most-loved design')}</button>
  </div></div>`;
}
const giftSvg = () => raw('<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="8.5" width="17" height="4" rx=".8"/><path d="M5 12.5v7.2c0 .4.3.8.8.8h12.4c.5 0 .8-.4.8-.8v-7.2M12 8.5v12M12 8.5c-1.6-3.6-5.6-3.9-5.6-1.4 0 1.4 2.3 1.4 5.6 1.4zM12 8.5c1.6-3.6 5.6-3.9 5.6-1.4 0 1.4-2.3 1.4-5.6 1.4z"/></svg>');
// The skins named in a bag line ("…· טפט: ורוד פרחוני" or, for extra skins, just their names), as photos of the dressed device.
export function skinShots(pid, opt) {
  const own = db.product(pid); const pool = (own?.skins?.length ? own : db.product('say-100'))?.skins || [];
  if (!opt || !pool.length || !(own?.skins?.length || pid === 'say-skin-extra')) return [];
  const m2 = String(opt).match(/(?:טפטים|טפט|Skins):\s*([^·]+)/); const list = m2 ? m2[1] : pid === 'say-skin-extra' ? opt : '';
  const names = list.split(',').map((x) => x.trim()).filter(Boolean);
  const g = pid !== 'say-skin-extra' && greyIn(opt);
  return names.map((n) => pool.find((k) => k.he === n || k.en === n)).filter(Boolean).map((k) => skinOn(k.img, g));
}
// The same skins as their own artwork (laid on a bundle photo in the browser).
export function skinArts(pid, opt) {
  const own = db.product(pid); if (!own?.skins?.length || !opt) return [];
  const m2 = String(opt).match(/(?:טפטים|טפט|Skins):\s*([^·]+)/); if (!m2) return [];
  return m2[1].split(',').map((x) => x.trim()).filter(Boolean).map((n) => own.skins.find((k) => k.he === n || k.en === n)?.img).filter(Boolean);
}
// A bag / order line's picture: the device dressed in its skin when one was picked, else the product photo.
export function lineMedia(p, pid, opt, size) {
  const sh = p ? skinShots(pid, opt) : [];
  if (!p) return '';
  const shot = p.cat === 'bundles' ? lineShot(p, size, opt) : '';
  if (shot) {
    const arts = skinArts(pid, opt);
    // the bundle version and colour picked; with skins, its device(s) dressed in them once the photo is in (app.js)
    return arts.length && facesOf(shot).length
      ? html`<img src="${small(shot)}" data-dress="${small(shot)}" data-skins="${arts.join('|')}" alt="${L(p.name)}" width="1200" height="900" loading="lazy" decoding="async">`
      : html`${media(p, '', false, shot)}${sh.length ? html`<img class="ln-skin" src="${small(sh[0])}" alt="" loading="lazy" width="120" height="120">` : ''}`;
  }
  if (!sh.length) return media(p);
  return pid === 'say-100' || pid === 'say-skin-extra' ? media(p, '', false, sh[0]) : html`${media(p)}<img class="ln-skin" src="${small(sh[0])}" alt="" loading="lazy" width="120" height="120">`;
}

// Printed glass: shape first (rectangle / panoramic / square / custom), then the sizes of that shape.
const SHAPES = [['rect', 'מלבן', 'Rectangle', '<rect x="3" y="6" width="18" height="12" rx="1"/>'], ['pano', 'פנורמי', 'Panoramic', '<rect x="1.5" y="8.5" width="21" height="7" rx="1"/>'], ['square', 'ריבוע', 'Square', '<rect x="5" y="5" width="14" height="14" rx="1"/>'], ['custom', 'התאמה אישית', 'Custom', '<rect x="4" y="4" width="16" height="16" rx="1" stroke-dasharray="3 2.5"/><path d="M9 12h6M12 9v6"/>'], ['photo', 'מהתמונה שלכם', 'Your photo', '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.6"/><path d="M21 16l-5-5-8 8"/>']];
function glassPicker(p, priceOf) {
  const set = p.glass?.set || 1; const up = !!p.glass?.upload;
  const fileBlock = (sfx) => html`<div class="gl-up"><label class="gl-file" for="gl-f${sfx}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3"/></svg><span><b>${T('צירוף קובץ תמונה', 'Attach a photo')}</b><small class="gl-fname" id="gl-fn${sfx}">${T('JPG או PNG, באיכות הכי גבוהה שיש לכם', 'JPG or PNG, best quality you have')}</small></span><input type="file" id="gl-f${sfx}" accept="image/*" data-input="gl-file" data-sfx="${sfx}"></label><img class="gl-prev" id="gl-pv${sfx}" alt="" hidden>
      <div class="field"><label for="gl-cap${sfx}">${T('כיתוב על התמונה (רשות)', 'Text on the print (optional)')}</label><input class="input" id="gl-cap${sfx}" maxlength="80" placeholder="${T('למשל: משפחת כהן · ברוכים הבאים', 'e.g. The Cohens · Welcome')}"></div></div>`;
  const shapes = SHAPES.slice(0, 4);
  return html`<fieldset class="gl-shape"><legend>${T('בחרו צורה', 'Choose a shape')}</legend><div class="gl-shapes n${shapes.length}">${shapes.map(([k, h, e, ic], i) => html`<label class="gl-sh"><input type="radio" name="shape" value="${k}" data-input="gl-shape" ${raw(i ? '' : 'checked')}><span>${raw(`<svg viewBox="0 0 24 24" aria-hidden="true">${ic}</svg>`)}<b>${T(h, e)}</b></span></label>`)}</div>${up ? '' : html`<a class="gl-mine" href="#/shop/custom">${T('רוצים להדפיס תמונה משלכם?', 'Want to print your own photo?')} <b>${T('לעיצוב אישי', 'Your design')} ${he() ? '←' : '→'}</b></a>`}</fieldset>
    ${SHAPES.slice(0, 3).map(([k], gi) => html`<fieldset class="gl-sizes" data-shape="${k}" ${raw(gi ? 'hidden' : '')}><legend>${T('מידה (ס"מ)', 'Size (cm)')}${set > 1 ? html` <small>${set === 2 ? T('· מחיר לזוג', '· price per pair') : T('· מחיר לשלישייה', '· price per set of 3')}</small>` : ''}</legend>
      <div class="gl-grid">${p.sizes.filter((x) => x.shape === k).map((x, i) => html`<label class="gl-size"><input type="radio" name="size" value="${x.label}" data-input="size" data-price="${priceOf(x)}" data-was="0" data-save="0" ${raw(!gi && !i ? 'checked' : '')}><span><b dir="ltr">${x.dim.replace(' ס"מ', '')}</b><em>${m(priceOf(x))}</em></span></label>`)}</div></fieldset>`)}
    ${up ? html`<div class="gl-upwrap"><p class="gl-c-t">${T('התמונה שלכם', 'Your photo')}</p>${fileBlock('2')}</div>` : ''}
    <fieldset class="gl-hang"><label class="gl-hang-t"><input type="checkbox" name="hang" data-input="gl-hang"><span><b>${T('להוסיף ערכת תלייה', 'Add a hanging kit')}</b><small>+${m(10)}</small></span></label>
      <div class="gl-hcol" hidden>${[['שחור', 'Black', 'k'], ['כסף', 'Silver', 's'], ['זהב', 'Gold', 'g'], ['זהב מוברש', 'Brushed gold', 'b']].map(([h, e, c], i) => html`<label class="gl-hc"><input type="radio" name="hangc" value="${h}" ${raw(i ? '' : 'checked')}><span><i class="hc-${c}" aria-hidden="true"></i>${T(h, e)}</span></label>`)}</div></fieldset>
    <div class="gl-custom" hidden>
      <p class="gl-c-t" data-m="custom">${up ? T('ספרו לנו מה אתם צריכים — ונחזור עם הצעת מחיר.', 'Tell us what you need and we will send a quote.') : T('התאמה אישית לעיצוב הזה: מידה מדויקת, עובי זכוכית, כיתוב או הקדשה. ספרו לנו — ונחזור עם הדמיה והצעת מחיר.', 'This design made to measure: exact size, glass thickness, text or a dedication. Tell us and we will send a preview and a quote.')}</p>
      <div class="gl-c-row"><div class="field"><label for="gl-l">${T('אורך (ס"מ)', 'Length (cm)')}</label><input class="input" id="gl-l" inputmode="decimal" maxlength="6" placeholder="120"></div>
        <div class="field"><label for="gl-w">${T('רוחב (ס"מ)', 'Width (cm)')}</label><input class="input" id="gl-w" inputmode="decimal" maxlength="6" placeholder="80"></div>
        <div class="field"><label for="gl-t">${T('עובי', 'Thickness')}</label><select class="input" id="gl-t"><option value="6 מ&quot;מ – סטנדרט">${T('6 מ"מ – סטנדרט', '6 mm – standard')}</option><option value="עובי אחר">${T('עובי אחר', 'Other')}</option></select></div></div>
      ${up ? html`<div data-m="custom">${fileBlock('')}</div>` : ''}
      ${up ? '' : html`<div class="field" data-m="custom"><label for="gl-ded">${T('כיתוב או הקדשה על התמונה (רשות)', 'Text or a dedication on the print (optional)')}</label><input class="input" id="gl-ded" maxlength="120" placeholder="${T('למשל: לאבא ואמא באהבה · משפחת לוי · ברוכים הבאים', 'e.g. With love · The Levis · Welcome')}"></div>`}
      <div class="field"><label for="gl-n">${T('מה עוד חשוב לנו לדעת? (רשות)', 'Anything else? (optional)')}</label><textarea class="input" id="gl-n" rows="3" maxlength="400" placeholder="${up ? T('למשל: לוגו לעסק, צבעים מסוימים, מיקום על הקיר', 'e.g. a business logo, specific colours, where it hangs') : T('למשל: מסגור, גוון מסוים, מיקום על הקיר', 'e.g. framing, a colour tone, where it hangs')}"></textarea></div>
      <p class="err" id="gl-err" role="alert"></p>
      <button type="button" class="btn block gl-go" data-action="gl-quote" data-name="${L(p.name)}" data-up="${up ? '1' : ''}">${T('שליחת בקשה להצעת מחיר', 'Request a quote')}</button>
      <p class="gl-done" hidden>${T('מעולה! הבקשה מוכנה בוואטסאפ — נחזור אליכם עם הצעת מחיר.', 'Done — your request is ready on WhatsApp. We will reply with a quote.')}</p></div>`;
}
function glassDesc(p, std) {
  return html`<div class="gl-d" data-mode="std">${std}</div>
    <div class="gl-d" data-mode="custom" hidden><p><b>${T(`התאמה אישית — ${L(p.name)}`, `Made to measure — ${L(p.name)}`)}</b></p><p>${T('אותו עיצוב, בהתאמה מלאה לקיר שלכם: מידה מדויקת באורך וברוחב, עובי זכוכית לבחירה, ותוספת כיתוב או הקדשה אישית על התמונה.', 'The same design made for your wall: the exact length and width, the glass thickness you need, and your own text or dedication on the print.')}</p><p>${T('ממלאים את הפרטים ושולחים — ונחזור אליכם עם הדמיה והצעת מחיר לפני שמתחילים לייצר.', 'Fill in the details and send — we will reply with a preview and a quote before we make it.')}</p></div>`;
}
const FILM_COPY = {
  'nikita-g20-spray': [['לכלוך שומני קשה? מתמוסס בקלות.', 'Tough grease? Gone.'], ['לפני ואחרי עם NIKITA G20 — ממיס ומסיר שומנים מתשתיות שונות.', 'Before and after with NIKITA G20.']],
  'nikita-p10': [['גרפיטי על הקיר? נעלם.', 'Graffiti? Gone.'], ['לפני ואחרי עם NIKITA P10 — להסרה וניקוי גרפיטי ושאריות צבע.', 'Before and after with NIKITA P10.']],
  'say-car': [['כך נראה SAY car', 'Meet SAY car'], ['קטן, נטען ושקט — SAY car מבשם את הרכב, הארון או חדר קטן, בשלושה גוונים מעוצבים.', 'Small, rechargeable and silent — SAY car scents your car, wardrobe or a small room.']],
  'say-room-office': [['כך נראה SAY room & office', 'Meet SAY room & office'], ['קומפקטי ואלגנטי — ניחוח עדין ואחיד לחדר, למשרד או לקליניקה, בלבן או בשחור.', 'Compact and elegant — an even, gentle scent for a room, office or clinic.']],
  'say-100': [['כך נראה SAY 100', 'Meet SAY 100'], ['ריח של מלון יוקרה בסלון ובמשרד — הפצה יבשה ושקטה, בלבן נקי או באפור מודרני.', 'A luxury-hotel scent for your living room or office — dry, silent diffusion in white or grey.']],
  'say-mini': [['כך נראה SAY MINI', 'Meet SAY MINI'], ['קטן ומינימליסטי — עומד על המדף בבית ונצמד לפתח האוורור ברכב, בשחור, באדום או בלבן.', 'Small and minimal — on a shelf at home or clipped to the car vent, in black, red or white.']],
  'say-fresh': [['כך נראה SAY FRESH', 'Meet SAY FRESH'], ['עיצוב נקי ורך שמשתלב בסלון, בחדר ובמשרד — בכחול כהה או בלבן.', 'A clean, soft design for the living room, bedroom or office — in dark blue or white.']],
  'say-style': [['כך נראה SAY STYLE', 'Meet SAY STYLE'], ['עמוד גבוה ודק שהוא גם פריט עיצובי — בשחור, בלבן או בזהב.', 'A tall, slim column that is a design piece too — in black, white or gold.']],
  'say-ads': [['כך נראה SAY ADS', 'Meet SAY ADS'], ['מסך פרסום ומערכת בישום במכשיר אחד — המותג שלכם על המסך, והניחוח בכל החלל.', 'An ad screen and a scent system in one — your brand on screen, your scent in the space.']],
  'say-150': [['כך נראה SAY 150', 'Meet SAY 150'], ['עיצוב יהלום מרשים ושליטה מהאפליקציה — ריח של מלון בוטיק בכל הבית.', 'A striking diamond design with app control — a boutique-hotel scent through the whole home.']],
  'say-300': [['כך נראה SAY 300', 'Meet SAY 300'], ['עוצמה שקטה לחללים גדולים — לובי, חנות או משרד, בשליטה מלאה מהטלפון.', 'Quiet power for large spaces — lobby, shop or office, fully controlled from your phone.']],
  'say-400': [['כך נראה SAY 400', 'Meet SAY 400'], ['עמוד בישום מקצועי לאולמות ולובים — נוכחות יוקרתית וניחוח שממלא כל חלל.', 'A professional scent tower for halls and lobbies.']],
  'kit-14': [['כך נראית ערכת 14 התמציות', '14 scents. One journey.'], ['פותחים את הקופסה, מריחים, ומגלים את ריח החתימה שלכם — לפני שקונים בקבוק גדול.', 'Open the box, smell, and find your signature scent before buying a big bottle.']],
};
const FIT = {
  'say-car': ['רכב', 'חדר קטן', 'ארון בגדים', 'שירותים'], 'say-room-office': ['חדר שינה', 'משרד', 'חדר ילדים', 'שירותים', 'ארון'],
  'say-100': ['סלון', 'דירה', 'משרד', 'חנות קטנה', 'קליניקה'], 'say-150': ['סלון', 'בית', 'מסדרון', 'חדר שינה', 'קליניקה'],
  'say-300': ['לובי', 'משרד גדול', 'חנות', 'מסעדה', 'בית גדול'], 'say-400': ['לובי מלון', 'אולם', 'חנות גדולה', 'מסעדה', 'בניין משרדים'],
};
const spec = (p, ...keys) => { for (const k of keys) { const r = (p.specs || []).find(([a]) => a === k); if (r) return r[1]; } return ''; };
const shortV = (v) => String(v || '').replace(/\s*\(.*$/, '').replace(/^.*[–-]\s*(?=עד|\d)/, '').trim();
function specBoxes(p) {
  if (p.cat !== 'diffusers' || !p.specs?.length) return BENEFIT[p.id] ? html`<p class="pdp-benefit">${T(...BENEFIT[p.id])}</p>` : '';
  const cov = (spec(p, 'שטח כיסוי').match(/עד\s*[\d,]+\s*מ"[רק]/) || [shortV(spec(p, 'שטח כיסוי'))])[0];
  const ctl = spec(p, 'שליטה ובקרה', 'שליטה');
  const pow = shortV(spec(p, 'הספק', 'מקור כוח'));
  const fill = shortV(spec(p, 'קיבולת מכל שמן', 'קיבולת בקבוק שמן', 'קיבולת בקבוק מילוי'));
  const noise = spec(p, 'רמת רעש'); const noiseS = (noise.match(/\d+\s*dBA?/i) || [''])[0] ? `${T('עד', 'up to')} ${(noise.match(/\d+\s*dBA?/i))[0].replace(/\s+/g, '')}` : noise ? T('שקט במיוחד', 'Ultra quiet') : '';
  const src = spec(p, 'מקור כוח'); const srcS = /סוללה נטענת/.test(src) ? T('סוללה נטענת', 'Rechargeable') : /USB|סוללות/.test(src) ? T('USB או סוללות', 'USB or batteries') : '';
  // Every SAY diffuser pairs with the SAY app over Bluetooth (SAY 300 adds Wi-Fi).
  const ctlShort = /wi-?fi/i.test(ctl) ? T("Wi-Fi, בלוטות' ואפליקציה", 'Wi-Fi, Bluetooth & app') : T("בלוטות' ואפליקציה", 'Bluetooth & app');
  const powW = (pow.match(/\d+(?:\.\d+)?\s*W/i) || [''])[0].replace(/\s+/g, '');
  const powShort = powW || (/סוללה נטענת|נטענ/.test(pow + src) ? T('סוללה נטענת', 'Rechargeable') : /USB|סוללות/.test(pow + src) ? T('USB או סוללות', 'USB or batteries') : shortV(pow).split(/[ (]/)[0]);
  const covShort = /^\d/.test(String(cov)) ? T('עד ', 'up to ') + cov : String(cov).replace(/^עד\s*/, T('עד ', 'up to '));
  const items = [['<path d="M3 21V9l9-6 9 6v12"/><path d="M9 21v-6h6v6"/>', T('כיסוי', 'Coverage'), covShort], ['<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18.5h2"/>', T('שליטה', 'Control'), ctlShort],
    ['<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>', powW ? T('הספק', 'Power') : T('הפעלה', 'Power source'), powShort], ['<path d="M12 3s6 6.5 6 11a6 6 0 01-12 0c0-4.5 6-11 6-11z"/>', T('מילוי', 'Tank'), fill],
    ['<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9.5l4 5M21 9.5l-4 5"/>', T('רעש', 'Noise'), noiseS], ['<rect x="3" y="7" width="16" height="10" rx="2"/><path d="M21 10.5v3M7 10.5v3"/>', T('הפעלה', 'Power source'), srcS]].filter((x) => x[2]).slice(0, 4);
  return html`<ul class="pdp-specs n${items.length}">${items.map(([ic, k, v]) => html`<li>${raw(`<svg viewBox="0 0 24 24" aria-hidden="true">${ic}</svg>`)}<span><small>${k}</small><b>${v}</b></span></li>`)}</ul>`;
}
// The photo of a chosen colour / scent: the product's own, or for a bundle its diffuser in that colour.
const optPhoto = (p, v) => v.imgs?.[0] || (p.device && db.product(p.device)?.options?.[0]?.values.find((x) => x.he === v.he)?.imgs?.[0]) || '';
// A small card right under the colour choices showing the chosen colour, so it is seen without scrolling up to the gallery.
function optShot(p, opt) {
  const v = opt.values[0]; const src = optPhoto(p, v); if (!src) return '';
  const dev = !opt.values[0].imgs?.[0] && p.device && db.product(p.device);
  const sub = dev ? html`${T('המכשיר במארז', 'The diffuser in the bundle')} · ${L(dev.name)}` : opt.name?.he === 'צבע' ? T('כך זה נראה בצבע שבחרתם', 'How it looks in your colour') : L(p.name);
  return html`<figure class="op-shot ${dev ? '' : 'dup'}" aria-live="polite"><img src="${small(src)}" alt="${L(p.name)} — ${L(v)}" width="600" height="600" loading="lazy"><figcaption><b>${T(`ה${opt.name.he} שבחרתם`, `Your ${String(opt.name.en || 'choice').toLowerCase()}`)} · <span class="ops-l">${L(v)}</span></b><span>${sub}</span></figcaption></figure>`;
}
const fitBlock = (p) => FIT[p.id] ? html`<div class="fit"><b>${T('מתאים ל:', 'Suits:')}</b>${FIT[p.id].map((x) => html`<span>${x}</span>`)}${(spec(p, 'שטח כיסוי').match(/עד\s*[\d,]+\s*מ"[רק]/) || [])[0] ? html`<em>${(spec(p, 'שטח כיסוי').match(/עד\s*[\d,]+\s*מ"[רק]/))[0]}</em>` : ''}</div>` : '';

// The saving per ml against the 100 ml bottle (the everyday size); smaller sizes show none.
function perUnit(p, s, priceOf) {
  const base = p.sizes.find((x) => ml(x.label) === 100 && priceOf(x) > 0) || p.sizes.find((x) => ml(x.label)); const v = ml(s.label);
  if (!base || !v || s === base || v <= ml(base.label) || !priceOf(s) || !priceOf(base)) return { save: 0 };
  const save = Math.round((1 - priceOf(s) / v / (priceOf(base) / ml(base.label))) * 100);
  return { save: save >= 5 ? save : 0 };
}


// The device page's "complete it" row: each version of its bundles (opening on that version), the oil set, the discovery kit
// and, for a device with skins, an extra skin. Prices only as they are in the catalog; a version without one is "on request".
function bndTiles(p, bundles, ws) {
  const out = []; const cOf = (s) => s.cimg?.[p.options?.[0]?.values[0]?.he] || s.img;
  const price = (x, s) => { const v = ws && s.wholesale ? s.wholesale : shopPrice(x, s); return v > 0 ? m(v) : T('מחיר בהצעה אישית', 'Price on request'); };
  bundles.forEach((b) => b.sizes.forEach((s, i) => out.push({ href: `#/product/${b.id}/${i}`, img: cOf(s) || b.img, name: `${T('מארז', 'Bundle')} · ${s.label}`, price: price(b, s), tag: !i && clubOf(b, s) ? `-${Math.round((1 - s.price / b.was) * 100)}%` : '', club: !i && !!clubOf(b, s) })));
  const add = (id, name) => { const x = db.product(id); if (!x || x.active === false || !buyable(x)) return; const s = x.sizes[0]; out.push({ href: `#/product/${x.id}`, img: x.img, name: name || shortN(x), price: (priced(x).length > 1 ? T('החל מ־', 'from ') : '') + m(minPrice(x, ws)), tag: '' }); };
  add('bundle-5x100', T('מארז 5 תמציות', '5-oil set'));
  add('kit-14', T('ערכת 14 ריחות', '14-scent kit'));
  const sk = db.product('say-skin-extra');
  if (p.skins?.length && sk && sk.active !== false) out.push({ act: 'sk-show', img: p.skins[1]?.img || sk.img, name: T('טפט נוסף למכשיר', 'An extra skin'), price: `+${m(skinEach())}`, tag: '' });
  return out;
}
export function productPage(id, pre) {
  const p = db.product(id);
  if (!p || p.active === false) return null;
  const ws = db.me()?.role === 'wholesale';
  // Oils: the scent's own photo is the main picture and the bottles of each size follow it;
  // picking a size shows its bottle. They open on 250 ml, the size most homes start with.
  const oilScene = p.cat === 'oils' && !p.picks && p.sizes.some((s) => s.bottle);
  const pi = /^\d+$/.test(pre || '') && p.sizes[+pre] ? +pre : -1;
  const d0 = pi >= 0 ? pi : oilScene ? Math.max(0, p.sizes.findIndex((s) => ml(s.label) === 250 && s.price > 0)) : 0; const s0 = p.sizes[d0];
  const gallery = oilScene ? [...new Set([p.img, ...p.sizes.map((s) => s.bottle).filter(Boolean)])] : [...new Set([pi > 0 ? s0.img : '', p.pack, p.img, ...(p.gallery || [])].filter(Boolean))];
  const bundles = p.cat === 'diffusers' ? active().filter((x) => x.device === p.id && !x.addon) : [];
  const lead = (() => { const l = ((he() || !p.desc.en ? p.desc.he : p.desc.en) || '').split('\n')[0].trim(); const cut = l.indexOf('. '); return cut > 30 && cut < 140 ? l.slice(0, cut + 1) : l.length > 160 ? '' : l; })();
  // Bundle photos come in every diffuser colour: each picture opens in the colour that is picked first.
  const c0 = p.options?.[0]?.values[0]?.he; const cOf = (g) => p.sizes.find((s) => s.img === g && s.cimg)?.cimg;
  const gsrc = (g) => cOf(g)?.[c0] || g;
  const cmap = colourMap(p); const gcol = (g) => (cmap ? cmap.col(g) : ''); const ghide = () => false;   // every colour's photos stay in the gallery; the colour pick follows the photo
  const gshown = gallery.filter((g) => !ghide(g)).length;
  const opt = p.options?.[0];
  const priceOf = (s) => (ws && s.wholesale ? s.wholesale : shopPrice(p, s));
  const pickList = p.picks ? (p.pickFrom || []).map((x) => db.product(x)).filter(Boolean) : [];
  const q0 = !(s0.price > 0) && !p.glass; const n0 = sizePicks(p, s0); const pt = pickTexts(n0 || p.picks || 1, p.cat === 'bundles');
  const groups = [...new Set(pickList.map((x) => x.sub))];
  // Phones get the desktop arrangement: the choices on the right, the photo on the left, so a pick is seen at once.
  const optN = opt?.values.length || 0;
  const split = !p.quote && !p.glass && (p.sizes.length > 1 || (optN > 1 && optN <= 8));
  // Scent scenes: the square crop (with the scent's name) when the scene itself is wide.
  const scene0 = oilScene && p.thumb ? p.thumb : '';
  // Each colour's photos: its own, plus the gallery photos named with the same colour word (say-100-gray-left → grey).
  const optImgs = (() => {
    const vs = opt?.values || []; const segs = vs.map((v) => (v.imgs?.[0] || '').replace(/^.*\//, '').replace(/\.webp$/, '').split('-'));
    const k = segs.length > 1 && segs.every((x) => x.length > 1) ? segs[0].findIndex((x, i) => segs.some((y) => y[i] !== x)) : -1;
    return vs.map((v, i) => { const tok = k >= 0 ? segs[i][k] : ''; const own = v.imgs || [];
      return tok ? [...new Set([...own, ...gallery.filter((g) => g.replace(/^.*\//, '').replace(/\.webp$/, '').split('-').includes(tok))])] : own; });
  })();
  const dp = descParts((he() || !p.desc.en ? p.desc.he : p.desc.en) || '');
  const why = dp.find((s) => s.pts.length >= 3);
  const dev = p.device && db.product(p.device);
  const c0p = cmpPrice(p, s0, priceOf);
  const heart = svgI('<path d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 7.9 3.6 4.5 7.1 4.5c2 0 3.7 1.1 4.9 2.8 1.2-1.7 2.9-2.8 4.9-2.8 3.5 0 5.7 3.4 4.4 6.8-1.8 4.6-9.3 9.2-9.3 9.2z"/>');
  const cart = svgI('<path d="M3 4h2.2l2.1 10.2a1.5 1.5 0 001.5 1.2h8.6a1.5 1.5 0 001.5-1.1L21 8H6.1"/><circle cx="9.5" cy="19.5" r="1.3"/><circle cx="17" cy="19.5" r="1.3"/>');
  const acc = (title, body, open = false) => html`<details class="fold" ${raw(open ? 'open' : '')}><summary><span>${title}</span><i aria-hidden="true"></i></summary><div class="fold-b">${body}</div></details>`;
  return html`<div class="wrap"><div class="pdp pdp3 ${split ? 'split' : 'solo'} ${split && p.sizes.length < 2 ? 'c-only' : ''} ${p.glass ? 'wide nat' : ''}">
    <header class="pdp-head">
      <p class="pdp-pill">${p.sub ? subName(p.sub) : catName(p.cat)}</p>
      <h1>${p.cat === 'oils' && !p.picks ? html`<small class="insp">${INSPIRED.has(p.sub) ? T('תמצית שמן בהשראת', 'Fragrance oil inspired by') : T('תמצית שמן', 'Fragrance oil')}</small>` : ''}${L(p.name)}</h1>
      ${lead && !BENEFIT[p.id] ? html`<p class="pdp-lead">${lead}</p>` : BENEFIT[p.id] ? html`<p class="pdp-lead">${T(...BENEFIT[p.id])}</p>` : ''}
    </header>
    <div class="gx ${p.glass ? 'nat' : 'sq'} ${p.skins?.length ? 'gift' : ''}">
      <div class="gx-stage">${p.skins?.length ? giftRib() : ''}
        <div class="gx-track" aria-label="${T('תמונות המוצר', 'Product images')}">${gallery.map((g, i) => html`<figure class="gx-slide" data-i="${i}" data-col="${gcol(g)}" data-ang="${cmap ? cmap.ang(g) : ''}" ${raw(ghide(g) ? 'hidden' : '')}><img data-action="zoom" tabindex="0" src="${i === 0 && scene0 ? scene0 : gsrc(g)}" ${raw(i === 0 && scene0 ? `data-full="${g}"` : '')} data-cimg="${cOf(g) ? JSON.stringify(cOf(g)) : ''}" alt="${L(p.name)} ${i + 1}" width="1200" height="${p.glass ? 900 : 1200}" ${raw(i ? 'loading="lazy"' : 'fetchpriority="high"')} decoding="async"></figure>`)}</div>
        ${gallery.length > 1 ? html`<button type="button" class="gx-arr prev" data-action="pg-step" data-d="-1" aria-label="${T('התמונה הקודמת', 'Previous image')}">${svgI('<path d="M9 6l6 6-6 6"/>')}</button><button type="button" class="gx-arr next" data-action="pg-step" data-d="1" aria-label="${T('התמונה הבאה', 'Next image')}">${svgI('<path d="M15 6l-6 6 6 6"/>')}</button><p class="gx-count" aria-hidden="true"><span dir="ltr"><b id="pg-n">1</b> / <span id="pg-t">${gshown}</span></span></p>` : ''}
        ${p.quote || p.addon ? '' : html`<button type="button" class="gx-fav fav-btn" data-action="fav" data-id="${p.id}" aria-pressed="${db.isFav(p.id)}" aria-label="${T('שמירה במועדפים', 'Save to favourites')}">${heart}</button>`}
      </div>
      ${gallery.length > 1 ? html`<div class="gx-thumbs" role="group" aria-label="${T('תמונות המוצר', 'Product images')}">${gallery.map((g, i) => html`<button type="button" data-action="thumb" data-i="${i}" ${raw(ghide(g) ? 'hidden' : '')} aria-label="${T('תמונה', 'Image')} ${i + 1}" aria-pressed="${i === 0}"><img src="${small(i === 0 && scene0 ? scene0 : gsrc(g))}" alt="" loading="lazy" width="120" height="120"></button>`)}</div>` : ''}
      <p class="gx-note">${T('התמונות להמחשה בלבד · ייתכנו הבדלים קלים בגוון ובמראה', 'Photos are for illustration · slight differences in shade and look may occur')}</p>
    </div>
    <div class="pdp-info">
      ${p.quote ? html`<p class="price big" id="pdp-price">${T('מחיר בהתאמה אישית', 'Price on request')}</p>${opt ? html`<p class="q-opts"><b>${L(opt.name)}:</b>${opt.values.map((v) => html`<span>${L(v)}</span>`)}</p>` : ''}
        <div class="q-row"><a class="q-wa" href="${waLink(T('שלום, אשמח להצעת מחיר עבור ', 'Hello, I would like a quote for ') + L(p.name))}" target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 00-8.6 15.1L2 22l5-1.3A10 10 0 1012 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .1-1.7-.1a15 15 0 01-5.6-4.9c-.7-1-1.2-2.1-1.2-3.2 0-1 .5-1.6.8-1.9.2-.2.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.1.1.6-.1 1.1z" fill="currentColor"/></svg>${T('לקבלת הצעת מחיר בוואטסאפ', 'Get a quote on WhatsApp')}</a>
          <a class="q-tel" href="tel:+${PHONE_INTL}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h4l2 5-2.5 1.5a11 11 0 006 6L16 13l5 2v4a2 2 0 01-2 2A16 16 0 013 5a2 2 0 012-2"/></svg>${T('או התקשרו', 'Or call')} <b dir="ltr">${PHONE_DISPLAY}</b></a></div>` : html`
      <form data-form="add" data-id="${p.id}" novalidate>
        <div class="pdp-ch">
        ${p.glass ? glassPicker(p, priceOf) : p.sizes.length > 1 ? html`<fieldset class="sizes ch-sz"><legend>${p.cat === 'oils' ? T('בחרו נפח:', 'Choose a size:') : p.cat === 'bundles' ? T('בחרו את הרכב המארז:', 'Choose your bundle:') : T('בחרו גודל:', 'Choose a size:')}</legend>
          ${p.sizes.map((s, i) => { const v = perUnit(p, s, priceOf); return html`<label class="size-opt"><input type="radio" name="size" value="${s.label}" ${raw(i === d0 ? 'checked' : '')} data-input="size" data-img="${s.img || ''}" data-cimg="${s.cimg ? JSON.stringify(s.cimg) : ''}" data-bottle="${s.bottle ? small(s.bottle) : ''}" data-picks="${s.picks ?? ''}" data-unit="${p.picks ? unitMl(s.label) : ''}" data-q="${s.price > 0 ? '' : 1}" data-price="${priceOf(s)}" data-was="${cmpPrice(p, s, priceOf).was}" data-save="${cmpPrice(p, s, priceOf).save}" data-sale="${cmpPrice(p, s, priceOf).sale ? 1 : ''}" data-club="${cmpPrice(p, s, priceOf).guest ? m(cmpPrice(p, s, priceOf).club) : ''}" data-ws="${wsGate(p, s) ? 1 : ''}"><span><i class="ck" aria-hidden="true"></i><b>${s.label}</b>${wsGate(p, s) ? html`<em class="ws-t">${T('לסיטונאים', 'Wholesale')}</em>` : v.save ? html`<em>${T('חיסכון', 'Save')} ${v.save}%</em>` : ''}</span></label>`; })}
        </fieldset>` : html`<input type="hidden" name="size" value="${p.sizes[0].label}" data-unit="${p.picks ? unitMl(p.sizes[0].label) : ''}">`}
        ${opt ? html`<fieldset class="sizes ch-op ${opt.name?.he === 'ניחוח' ? 'scent' : 'colour'}"><legend>${opt.name?.he === 'צבע' && (p.cat === 'bundles' || p.cat === 'diffusers') ? T('צבע המכשיר:', 'Device colour:') : html`${L(opt.name)}:`}</legend>
          ${opt.values.map((v, i) => html`<label class="size-opt sw-opt"><input type="radio" name="opt" value="${v.he}" ${raw(i ? '' : 'checked')} data-input="opt" data-img="${v.imgs?.[0] || ''}" data-imgs="${optImgs[i].join('|')}" data-shot="${small(optPhoto(p, v))}"><span>${opt.name?.he === 'ניחוח' ? html`<i class="ck" aria-hidden="true"></i>` : html`<i class="sw ${swatch(v.he)}" aria-hidden="true"></i>`}<b>${L(v)}</b></span></label>`)}
        </fieldset>` : ''}
        </div>
        ${p.skins?.length ? skinGift(p, s0?.label) : ''}
        ${p.picks ? html`<fieldset class="picker pk" aria-describedby="pick-count" ${raw(n0 ? '' : 'hidden')}><legend class="pk-head"><span><b class="pk-ht">${pt.head}</b><small>${T('פתחו עולם ריח וסמנו את מה שמסקרן אתכם', 'Open a scent world and tap what intrigues you')}</small></span><span id="pick-count" class="pk-count" aria-live="polite">0/${n0 || p.picks}</span></legend>
          <p class="pk-hint">${pt.hint}</p>
          <span class="pk-bar" aria-hidden="true"><i id="pk-fill"></i></span>
          <div class="pk-xl" aria-live="polite" hidden></div>
          <button type="button" class="pk-surprise pk-fill" data-action="pk-fill" hidden><i class="pk-fill-ic" aria-hidden="true">+</i><span><b>${T('השלימו לי את השאר', 'Complete the rest for me')}</b><small id="pk-fill-t"></small></span></button>
          <label class="pk-surprise pk-sur"><input type="checkbox" name="surprise" data-input="surprise"><span><b>${T('הפתיעו אותי', 'Surprise me')}</b><span class="pk-st">${pt.sur}</span></span></label>
          <div class="pick-groups pk-groups" data-max="${n0 || p.picks}" data-base="${p.picks}">${groups.map((g, gi) => { const xs = pickList.filter((x) => x.sub === g); return html`<button type="button" class="pk-cat" data-action="pk-open" data-g="${gi}" aria-expanded="false" aria-controls="pkp-${gi}"><span class="pk-g-img"><img src="${small(subImg('oils', g))}" alt="" loading="lazy" width="80" height="80"></span><span class="pk-g-t"><b>${subName(g)}</b><small>${xs.length} ${T('ריחות', 'scents')}</small></span><em class="pk-g-n" data-g="${gi}"></em></button>
            <div class="pk-g pk-panel" id="pkp-${gi}" data-g="${gi}" hidden><header class="pk-ph"><b>${subName(g)}</b><button type="button" class="pk-x" data-action="pk-open" data-g="${gi}">${T('סגירה', 'Close')}</button></header><div class="pk-chips">${xs.map((x) => html`<label class="pick pk-chip"><input type="checkbox" name="pick" value="${x.name.he}" data-input="pick" data-g="${gi}" data-id="${x.id}" data-name="${L(x.name)}"><span>${L(x.name)}</span></label>`)}</div></div>`; })}</div>
        </fieldset>` : ''}
        <div class="pp-row"><div class="pp-col">${oilScene ? html`<p class="sel-v">${T('נפח נבחר:', 'Selected:')} <b class="szs-l">${s0.label}</b></p>` : ''}<div class="pp" id="pdp-price" aria-live="polite"><strong class="pp-now">${q0 ? T('מחיר בהצעה אישית', 'Price on request') : m(priceOf(s0))}</strong><span class="pp-was" ${raw(c0p.was ? '' : 'hidden')}><s>${c0p.was ? m(c0p.was) : ''}</s></span><span class="pp-sale" ${raw(c0p.sale && c0p.save ? '' : 'hidden')}>${crown()}<span class="pp-st">${c0p.save ? T(`מחיר מועדון · ${c0p.save}%-`, `Club price · ${c0p.save}% off`) : ''}</span></span>${ws ? html`<span class="ws">${t('wsPrice')}</span>` : ''}</div>${p.sizes.some((z) => cmpPrice(p, z, priceOf).guest) ? html`<button type="button" class="pp-club" data-action="join-club" ${raw(c0p.guest ? '' : 'hidden')}>${crown()}<span>${T('לחברי מועדון', 'Club members')} <b class="pp-cv">${c0p.guest ? m(c0p.club) : ''}</b></span><u>${T('הצטרפות חינם', 'Join free')}</u></button>` : ''}${p.cat === 'oils' && p.sizes.some((s) => perUnit(p, s, priceOf).save) ? html`<p class="pp-note">${T('החיסכון באחוזים: במחיר לכל מ"ל, לעומת בקבוק 100 מ"ל', 'Savings: price per ml, compared with the 100 ml bottle')}</p>` : ''}</div>
          <div class="qty" ${raw(q0 ? 'hidden' : '')}><button type="button" data-action="qty" data-d="-1" aria-label="${t('decrease')}">−</button><label class="sr-only" for="qty">${t('qty')}</label><input id="qty" name="qty" inputmode="numeric" value="1" maxlength="2"><button type="button" data-action="qty" data-d="1" aria-label="${t('increase')}">+</button></div></div>
        <div class="buy-row" ${raw(q0 ? 'hidden' : '')}><button class="btn buy-go" type="submit" ${raw(p.stock === 0 ? 'disabled' : '')}>${p.stock === 0 ? t('outStock') : html`${cart}<span>${t('addToCart')}</span>`}</button></div>
        ${p.sizes.some((s) => !(s.price > 0)) ? html`<div class="q-row q-size" ${raw(q0 ? '' : 'hidden')}><p class="q-size-t">${T('את ההרכב הזה נתמחר בשבילכם אישית — כתבו לנו ונחזור מיד.', 'This version is priced on request — message us and we will reply right away.')}</p><a class="q-wa" data-base="https://wa.me/${PHONE_INTL}?text=" data-msg="${T('שלום, אשמח להצעת מחיר עבור ', 'Hello, I would like a quote for ') + L(p.name)}" href="${waLink(T('שלום, אשמח להצעת מחיר עבור ', 'Hello, I would like a quote for ') + L(p.name) + quoteBits(p.sizes.length > 1 ? s0.label : '', opt?.values[0]?.he))}" target="_blank" rel="noopener noreferrer">${T('להצעת מחיר בוואטסאפ', 'Get a quote on WhatsApp')}</a></div>` : ''}
        ${p.sizes.some((z) => wsGate(p, z)) ? html`<div class="ws-row" hidden><p>${wsCta()}</p>${wsBtn()}</div>` : ''}
        <p class="err" id="add-err" role="alert"></p>
      </form>`}
      ${p.cat === 'oils' && !p.picks && db.product('kit-14') ? (() => { const kit = db.product('kit-14'); return html`<a class="pdp-kit" href="#/product/${kit.id}"><span><b>${T('עדיין מתלבטים בין הריחות?', 'Still choosing between scents?')}</b>${T(`ערכת התנסות 14 ריחות ב־${m(minPrice(kit))}`, `A 14-scent discovery kit for ${m(minPrice(kit))}`)}</span><i aria-hidden="true">${he() ? '←' : '→'}</i></a>`; })() : ''}
      ${p.cat === 'oils' && p.sizes.length > 2 ? html`<p class="unit-note">${T('ככל שהבקבוק גדול יותר — המחיר למ"ל נמוך יותר. האחוז מציין את החיסכון לעומת 10 מ"ל.', 'Bigger bottles cost less per ml — the % shows the saving vs 10 ml.')}</p>` : ''}
      ${p.cat === 'diffusers' ? specBoxes(p) : dev ? specBoxes(dev) : ''}
      <div class="pdp-why2${why ? '' : ' solo'}">${why ? html`<section class="pdp-why" aria-labelledby="why-t"><h2 id="why-t">${/^למה|^why/i.test(why.h) ? why.h : T(`למה לבחור ב־${L(p.name)}?`, `Why ${L(p.name)}?`)}</h2><ul>${why.pts.slice(0, 6).map((x) => html`<li>${x}</li>`)}</ul></section>` : ''}${rvCube(p)}</div>
      <section class="pdp-more" aria-labelledby="more-t"><h2 id="more-t">${T('מידע נוסף', 'More information')}</h2>
        ${dp.map((s, i) => (s.lines.length ? acc(i === 0 ? (p.cat === 'diffusers' ? T(`על ${L(p.name)}`, `About ${L(p.name)}`) : T('על המוצר', 'About')) : s.h, html`${i === 0 ? fitBlock(p) : ''}${i === 0 && p.glass && !p.glass.upload ? glassDesc(p, richText(s.lines.join('\n'))) : richText(s.lines.join('\n'))}`) : ''))}
        ${p.specs?.length ? acc(T('מפרט טכני', 'Specifications'), html`<table class="spec-tbl"><tbody>${p.specs.map(([k, v]) => html`<tr><th scope="row">${k}</th><td>${v}</td></tr>`)}</tbody></table>`) : ''}
        ${dev ? acc(T(`המכשיר במארז: ${L(dev.name)}`, `The diffuser in the box: ${L(dev.name)}`), html`<div class="dev-grid"><a class="dev-img" href="#/product/${dev.id}"><img src="${small(dev.pack || dev.img)}" alt="${L(dev.name)}" loading="lazy" width="600" height="600"></a><div class="dev-copy">${fitBlock(dev)}<div class="rich dev-rich">${richText((he() || !dev.desc.en ? dev.desc.he : dev.desc.en).split('\n').slice(0, 3).join('\n'))}</div>${dev.specs?.length ? html`<table class="spec-tbl"><tbody>${dev.specs.map(([k, v]) => html`<tr><th scope="row">${k}</th><td>${v}</td></tr>`)}</tbody></table>` : ''}<a class="u-link" href="#/product/${dev.id}">${T('לכל הפרטים על', 'Full details on')} ${L(dev.name)} <span aria-hidden="true">${arrow()}</span></a></div></div>`) : ''}
        ${p.cat === 'diffusers' || dev ? html`<a class="fold-link" href="#/guide">${T('מדריך שימוש ותחזוקה', 'Use & care guide')}<i aria-hidden="true">${he() ? '‹' : '›'}</i></a>` : ''}
      </section>
      ${p.cat === 'oils' && !p.picks ? html`<div class="pdp-mx">${matchBox('pdp')}</div>` : ''}
      ${bundles.length ? (() => { const tiles = bndTiles(p, bundles, ws); return html`<section class="pdp-bnd" aria-labelledby="pb-t"><p class="pb-h"><b id="pb-t">${T('השלימו את חוויית הריח שלכם', 'Complete your scent experience')}</b><span>${T(`מארזים ותוספות ל־${L(p.name)}`, `Bundles and extras for ${L(p.name)}`)} · ${tiles.length}</span></p>
        <div class="pb-row">${tiles.map((x) => { const in_ = html`<span class="pb-img"><img src="${x.act ? x.img : small(x.img)}" alt="" loading="lazy" width="160" height="160">${x.tag ? html`<i class="pb-tag${x.club ? ' club' : ''}">${x.club ? crown() : ''}${x.tag}</i>` : ''}</span><span class="pb-t"><b>${x.name}</b><small>${x.price}</small></span>`; return x.act ? html`<button type="button" class="pb pb-sk" data-action="${x.act}">${in_}</button>` : html`<a class="pb" href="${x.href}">${in_}</a>`; })}</div></section>`; })() : ''}
    </div>
  </div></div>
  ${p.video ? (() => { const fc = FILM_COPY[p.id] || [[L(p.name), L(p.name)], ['', '']]; return html`<section class="pfilm ${p.videoPortrait ? 'portrait' : ''}" aria-labelledby="pf-t"><div class="wrap"><div class="pf-in">
    <div class="pf-copy"><h2 id="pf-t">${T(...fc[0])}</h2><p>${T(...fc[1])}</p></div>
    <figure class="pf-vid"><video data-src="${FILM_M.has(p.video) ? filmSrc(p.video.replace(/\.mp4$/, '')) : p.video}" data-poster="${FILM_M.has(p.video) && p.videoPoster ? posterSrc(p.videoPoster.replace(/\.webp$/, '')) : p.videoPoster || ''}" muted loop playsinline preload="metadata" width="1280" height="720" aria-label="${T('סרטון', 'Film')} — ${L(p.name)}"></video>
      <button class="pf-tap" type="button" data-action="film-toggle" aria-label="${T('הפעלה או עצירה של הסרטון', 'Play or pause the film')}"></button>
      ${p.videoPortrait || p.videoSilent ? '' : html`<button class="pf-snd" type="button" data-action="film-sound" aria-pressed="false" aria-label="${T('הפעלת צליל', 'Turn sound on')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/><path class="snd-off" d="M17 9l4 6M21 9l-4 6"/><path class="snd-on" d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12"/></svg></button>`}</figure>
  </div></div></section>`; })() : ''}
  <div class="wrap">
  ${(() => { const cs = pageComps(p); return cs.length ? html`<section class="block pdp-comp pc3" aria-labelledby="comp-t"><h2 id="comp-t">${t('complements')}</h2><span class="rule"></span><div class="up-cards n${cs.length}">${cs.map((x, i) => upCard(x, i))}</div></section>` : ''; })()}
  ${rvSection(p)}
  <ul class="trust tr2 pdp-trust" aria-label="${T('ההבטחה שלנו', 'Our promise')}"><li>${raw('<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4"/></svg>')}<span><b>${T('14 יום', '14 days')}</b>${T('להחזרה', 'to return')}</span></li><li>${raw('<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 6h12v10H2zM14 10h4l3 3v3h-7"/><circle cx="6" cy="18" r="1.8"/><circle cx="17" cy="18" r="1.8"/></svg>')}<span><b>${T('משלוח עד הבית', 'Home delivery')}</b>${T('7-10 ימי עסקים', '7–10 business days')}</span></li>${p.cat === 'diffusers' || dev ? html`<li class="tr-war">${raw('<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="M9 12l2 2 4-4"/></svg>')}<span><b>${T('שנת אחריות', '1-year warranty')}</b>${T('יבואן רשמי', 'official importer')}</span></li>` : ''}<li class="tr-ssl">${raw('<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>')}<span><b>${T('תשלום מאובטח', 'Secure payment')}</b>SSL</span></li></ul>
  </div>`;
}

// Reviews on the product page: this product's published reviews first, then the shop's. Only reviews that staff
// published show; with none, the box invites the first one.
function pdpRv(p) {
  const all = db.approvedReviews(); const own = all.filter((r) => r.pid === p.id);
  const list = [...own, ...all.filter((r) => r.pid !== p.id)];
  return { own, list, avg: list.length ? list.reduce((a, r) => a + r.rating, 0) / list.length : 0 };
}
const cut = (s, n) => { s = String(s || '').trim(); return s.length > n ? s.slice(0, n).replace(/\s+\S*$/, '') + '…' : s; };
function rvCube(p) {
  const { list, avg } = pdpRv(p); const r = list[0];
  return html`<section class="pdp-rvc" aria-labelledby="rvc-t"><h2 id="rvc-t">${T('לקוחות ממליצים', 'Customers say')}</h2>
    ${r ? html`<p class="rvc-avg"><b>${avg.toFixed(1)}</b>${stars(Math.round(avg))}<small>${T(`${list.length} ביקורות`, `${list.length} reviews`)}</small></p>
      <blockquote class="rvc-q">${cut(r.text, 110)}</blockquote><p class="rvc-who">${r.name}${r.city ? html` · ${r.city}` : ''}</p>
      <button type="button" class="rvc-go" data-action="rv-go">${T('לכל הביקורות', 'All reviews')}<i aria-hidden="true">${he() ? '‹' : '›'}</i></button>`
    : html`<p class="rvc-avg rvc-none">${stars(0)}</p><p class="rvc-q">${T('קניתם? ספרו לאחרים איך זה אצלכם בבית.', 'Bought it? Tell others how it works in your home.')}</p>
      <button type="button" class="rvc-go" data-action="rv-go" data-f="1">${T('כתבו ביקורת', 'Write a review')}<i aria-hidden="true">${he() ? '‹' : '›'}</i></button>`}
  </section>`;
}
function rvSection(p) {
  const { own, list, avg } = pdpRv(p);
  return html`<section class="block pdp-rv" id="pdp-rv" aria-labelledby="prv-t"><h2 id="prv-t">${T('מה הלקוחות אומרים', 'What customers say')}</h2><span class="rule"></span>
    ${list.length ? html`<p class="rv-avg">${stars(Math.round(avg))}<b>${avg.toFixed(1)}</b> ${T(`מתוך ${list.length} ביקורות`, `from ${list.length} reviews`)}</p>
      <div class="prv-row">${list.slice(0, 8).map((r) => { const rp = r.pid && r.pid !== p.id ? db.product(r.pid) : null; return html`<figure class="rv-card">${stars(r.rating)}<blockquote>${r.text}</blockquote><figcaption><span class="rv-av" aria-hidden="true">${(r.name || '?').trim()[0]}</span><b>${r.name}</b>${r.city ? html`<small>${r.city}</small>` : ''}</figcaption>${rp ? html`<a class="prv-on" href="#/product/${rp.id}">${T('על', 'On')} ${L(rp.name)}</a>` : ''}</figure>`; })}</div>
      ${list.length > 8 || !own.length ? html`<p class="prv-all"><a href="#/reviews">${T('לכל הביקורות באתר', 'All reviews')}</a></p>` : ''}` : ''}
    <details class="prv-write" ${raw(list.length ? '' : 'open')}><summary>${T('כתבו ביקורת', 'Write a review')}</summary>
      <form data-form="review" novalidate class="rv-form"><input type="hidden" name="pid" value="${p.id}">
        <fieldset class="rv-rate"><legend>${T('איך היה?', 'How was it?')}</legend>${[5, 4, 3, 2, 1].map((n) => html`<input type="radio" id="prv${n}" name="rating" value="${n}"><label for="prv${n}" title="${n}">★</label>`)}</fieldset>
        <div class="row2"><div class="field"><label for="prv-name">${T('שם', 'Name')}</label><input class="input" id="prv-name" name="name" maxlength="60" autocomplete="name"></div>
        <div class="field"><label for="prv-city">${T('עיר', 'City')} <small>${T('(רשות)', '(optional)')}</small></label><input class="input" id="prv-city" name="city" maxlength="40"></div></div>
        <div class="field"><label for="prv-text">${T('מה הכי אהבתם?', 'What did you love most?')}</label><textarea class="input" id="prv-text" name="text" rows="3" maxlength="600"></textarea></div>
        <p class="err" role="alert"></p>
        <button class="btn" type="submit">${T('שליחת ביקורת', 'Send review')}</button>
      </form></details>
  </section>`;
}

// An icon from path data (stroke style is set in CSS).
const svgI = (d) => raw(`<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`);
// The sheet's description split for the product page: the opening part, then each titled part; a part's
// "title: text" lines also give its short points (the "why choose" checklist).
function descParts(text) {
  const parts = [{ h: '', lines: [], pts: [] }];
  for (const line of String(text || '').split('\n').map((l) => l.trim()).filter(Boolean)) {
    const pt = line.match(/^([^:]{2,40}):\s*(.+)$/);
    const head = !pt && line.length < 70 && (/^\p{Extended_Pictographic}/u.test(line) || /\?$/.test(line) || (/:$/.test(line) && line.length < 45) || !/[.:!]$/.test(line));
    if (head && (parts.length > 1 || parts[0].lines.length)) { parts.push({ h: line.replace(/^\p{Extended_Pictographic}\s*/u, '').replace(/:$/, '').trim(), lines: [], pts: [] }); continue; }
    const cur = parts[parts.length - 1]; cur.lines.push(line);
    if (pt && parts.length > 1) cur.pts.push(pt[1].trim());
  }
  return parts;
}

export function pickTexts(n, bundle) {
  return {
    head: n === 1 ? T('בחרו את הניחוח', 'Choose your scent') : T(`בחרו ${n} ניחוחות`, `Choose ${n} scents`),
    hint: bundle ? (n === 1 ? T('איזה ריח ימלא את הבית? בחרו את התמצית שתגיע במארז.', 'Which scent fills your home? Pick the oil for your bundle.') : T(`בחרו ${n} ריחות שיגיעו במארז — או שנבחר בשבילכם.`, `Pick ${n} scents for your bundle — or let us choose.`)) : T('בחרו את הריחות שאתם כבר מכירים, ואנחנו נעזור לכם להשלים את הערכה.', 'Pick the scents you know; we will help complete the kit.'),
    sur: n === 1 ? T('נבחר בשבילכם את הניחוח הכי אהוב שלנו', 'We pick our most-loved scent') : T(`נבחר בשבילכם את ${n} הניחוחות הכי אהובים`, `We pick our ${n} most-loved scents`),
  };
}

// " — version · option" for a WhatsApp quote message (single-unit labels say nothing, so they are left out).
// The bottle size inside a bundle version: "2×500 מ"ל" → 500, "1 ליטר" → 1000, "500 מ"ל + 2×250 מ"ל" → 250.
export function unitMl(label) {
  const s = String(label || ''); const v = (n, u) => (/ליטר|^l$/i.test(u) ? +n * 1000 : +n);
  const x = s.match(/×\s*(\d+(?:\.\d+)?)\s*(מ"ל|ml|ליטר|l)/i); if (x) return v(x[1], x[2]);
  const all = [...s.matchAll(/(\d+(?:\.\d+)?)\s*(מ"ל|ml|ליטר)/gi)]; const y = all[all.length - 1];
  return y ? v(y[1], y[2]) : 0;
}
// An oil in a given bottle size, with its real price (none when that size is not sold or has no price).
export function oilAt(id, unit) {
  const o = db.product(id); if (!o || !unit) return null; const ws = db.me()?.role === 'wholesale';
  const z = o.sizes.find((x) => ml(x.label) === unit && x.price > 0); if (!z) return null;
  return { id: o.id, label: z.label, price: ws && z.wholesale ? z.wholesale : z.price, name: L(o.name) };
}
export const quoteBits = (size, opt) => { const b = [size, opt].filter((x) => x && x !== 'יחידה'); return b.length ? ` — ${b.join(' · ')}` : ''; };

// ---------- Search ----------
const norm = (x) => String(x || '').toLowerCase().replace(/["'׳״\-–]/g, '').replace(/\s+/g, ' ').trim();
export function searchPanel() {
  const popular = ['קינג דיוד', 'SAY 150', 'ערכת התנסות', 'וניל', 'בלו שאנל', 'SAY Car'];
  return html`<button type="button" class="qs-bd" data-action="search-close" tabindex="-1" aria-hidden="true"></button>
    <div class="qs-p">
      <form id="search-form" role="search" class="qs-form"><label class="sr-only" for="sq">${t('search')}</label>
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>
        <input id="sq" type="search" autocomplete="off" enterkeyhint="search" placeholder="${T('חפשו ניחוח, מפיץ או מוצר', 'Search a scent, diffuser or product')}" data-input="sq" maxlength="60">
        <button type="button" class="qs-close" data-action="search-close" aria-label="${t('close')}"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      </form>
      <div class="qs-body" id="search-results" aria-live="polite">${searchResults('', popular)}</div>
    </div>`;
}
// ---------- Smart search: typos, final letters, quotes/hyphens, synonyms, model numbers ----------
const FINAL = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };
const SYN = [[/מפזר(י|ים)?/g, 'מפיצ'], [/מבשמ(ים)?/g, 'מפיצ'], [/דיפיוזר(ים)?/g, 'מפיצ'], [/diffusers?/g, 'מפיצ'], [/שמנ(י|ים)? ריח/g, 'תמצית'], [/\boils?\b/g, 'תמצית'], [/(^| )(סי|ספ)( |$)/g, '$1say$3'], [/(ל|ב)?(רכב|אוטו|מכונית)/g, 'car']];
export const snorm = (x) => String(x || '').toLowerCase().normalize('NFKD').replace(/[\u0591-\u05C7\u0300-\u036f]/g, '').replace(/[ךםןףץ]/g, (c) => FINAL[c]).replace(/["'׳״`´’‘“”\-–—_.,/()&+:;!?]/g, ' ').replace(/([a-z])(\d)/g, '$1 $2').replace(/(\d)([a-z])/g, '$1 $2').replace(/ו{2,}/g, 'ו').replace(/י{2,}/g, 'י').replace(/\s+/g, ' ').trim();
const qnorm = (q) => { let n = snorm(q); for (const [r, w] of SYN) n = n.replace(r, w); return n.replace(/\s+/g, ' ').trim(); };
const lev = (a, b) => { if (Math.abs(a.length - b.length) > 2) return 9; const d = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { let prev = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const t2 = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = t2; } } return d[b.length]; };
const hayOf = (p) => snorm(`${p.name.he} ${p.name.en} ${p.sub || ''} ${catName(p.cat)} ${p.cat === 'diffusers' ? 'מפיצ מפיצי ריח' : p.cat === 'oils' ? 'תמצית תמציות שמנ' : p.cat === 'bundles' ? 'מארז מארזים חבילה' : p.cat === 'hair' ? 'אוליר oliere שיער טיפוח' : p.cat === 'home' ? 'ניקיטה ניקוי ניקיון' : p.cat === 'glass' ? 'תמונה תמונות זכוכית קיר' : ''} ${p.desc?.he ? String(p.desc.he).split('\n')[0].slice(0, 160) : ''} ${(p.options?.[0]?.values || []).map((v) => v.he).join(' ')}`);
// Smart matching, everywhere there is a search box: Hebrew prefix letters (ה/ו/ב/ל/מ/ש/כ) on either side,
// plural endings, spaces typed or skipped, filler words, and small typos. Score: 0 = no match, 2 = exact words, 1 = fuzzy.
const PFX = 'והבכלמש';
const STOP = new Set(['של', 'עם', 'את', 'על', 'או', 'גם', 'the', 'of', 'and', 'with', 'for']);
const forms = (w) => {
  const out = [w];
  if (w.length > 3 && PFX.includes(w[0])) { const a = w.slice(1); out.push(a); if (a.length > 3 && 'הבלכמ'.includes(a[0]) && 'ושכלמ'.includes(w[0])) out.push(a.slice(1)); }
  const st = w.replace(/(יות|ים|ות|ה)$/, ''); if (st !== w && st.length >= 3) out.push(st);
  return out;
};
export function smartHit(hay, n) {
  if (!n) return 2;
  const ns = n.replace(/ /g, ''); if (ns.length >= 5 && hay.replace(/ /g, '').includes(ns)) return 2;
  let ws = n.split(' ').filter(Boolean); const core = ws.filter((w) => !STOP.has(w)); if (core.length) ws = core;
  const hw = [...new Set(hay.split(' '))].map(forms); let fuzzy = false;
  for (const w of ws) {
    const fs = forms(w);
    if (hay.includes(w) || fs.slice(1).some((f) => hay.includes(f))) continue;
    const hit = fs.some((f) => { const tol = f.length >= 8 ? 2 : f.length >= 3 ? 1 : 0; return tol && hw.some((g) => g.some((h) => lev(f, h.slice(0, f.length + 1)) <= tol || lev(f, h) <= tol)); });
    if (!hit) return 0; fuzzy = true;
  }
  return fuzzy ? 1 : 2;
}
export function matchProduct(p, q) { return smartHit(hayOf(p), qnorm(q)); }
export function searchResults(q, popular = ['קינג דיוד', 'SAY 150', 'ערכת התנסות', 'וניל', 'בלו שאנל', 'SAY Car']) {
  const n = qnorm(q);
  const catImg = (c) => active().find((p) => p.cat === c.id && p.img && !p.addon)?.img || c.img;
  if (!n) return html`<p class="qs-label">${T('חיפושים מומלצים', 'Suggested searches')}</p>
    <div class="qs-chips">${popular.map((p, i) => html`<button type="button" data-action="search-term" data-q="${p}">${i ? '' : html`<i aria-hidden="true">✦</i>`}${p}</button>`)}</div>
    <p class="qs-label">${T('קטגוריות', 'Categories')}</p>
    <div class="qs-cats">${CATEGORIES.filter((c) => c.img).map((c) => html`<a class="qs-cat" href="#/shop/${c.id}"><span class="qs-ci"><img src="${small(catImg(c))}" alt="" loading="lazy" width="96" height="96"></span><span class="qs-ct"><b>${c.id === 'oils' ? T('תמציות שמן', 'Fragrance oils') : L(c)}</b><small>${L({ he: c.descHe, en: c.descEn })}</small></span><i aria-hidden="true">${arrow()}</i></a>`)}</div>
    ${allRow()}`;
  const scored = active().map((p) => [p, matchProduct(p, q)]).filter(([, sc]) => sc);
  const exact = scored.filter(([, sc]) => sc === 2).map(([p]) => p);
  const res = (exact.length ? exact : scored.map(([p]) => p)).sort((a, b) => (snorm(L(b.name)).startsWith(n) ? 1 : 0) - (snorm(L(a.name)).startsWith(n) ? 1 : 0));
  const item = (p, i) => html`<a class="qs-item" href="#/product/${p.id}"><span class="qs-img ${p.fit === 'contain' ? 'contain' : ''}">${media(p)}</span><span class="qs-t"><small>${isOil(p) ? oilKick(p) : p.sub ? subName(p.sub) : catName(p.cat)}</small><b>${L(p.name)}</b>${priceTag(p)}</span><i aria-hidden="true">${arrow()}</i></a>`;
  if (!res.length) { const alt = active().filter((p) => p.tag === 'best').slice(0, 6);
    return html`<p class="qs-empty">${T('לא מצאנו התאמה מדויקת. מכירים את הריח ממקום אחר? שלחו לנו ונמצא את ההתאמה:', 'No exact match. Know the scent from elsewhere? Send it and we will find the match:')}</p>${matchBox('so', clean(q, 80))}<p class="qs-label">${T('ואולי אחד מאלה יתאים לכם', 'Or maybe one of these')}</p><div class="qs-grid">${alt.map(item)}</div>`; }
  return html`<p class="qs-label">${exact.length ? html`<b>${res.length}</b> ${T('תוצאות', 'results')}` : html`${T('אולי התכוונת:', 'Did you mean:')} <b>${L(res[0].name)}</b>`}</p>
    <div class="qs-grid">${res.slice(0, 12).map(item)}</div>
    ${res.length > 12 ? html`<a class="qs-more" href="#/shop">${T(`לכל ${res.length} התוצאות בחנות`, `All ${res.length} results in the shop`)} <span aria-hidden="true">${arrow()}</span></a>` : ''}`;
}

export function kitUpsell() {
  const kits = active().filter((p) => p.picks);
  if (!kits.length) return '';
  return html`<div class="modal-bg"><div class="modal shop-modal" role="dialog" aria-modal="true" aria-labelledby="up-t">
    <p class="eyebrow">${T('נוסף לסל', 'Added to cart')}</p>
    <h2 id="up-t">${T('ומה תפיצו בו? השלימו עם ערכת התנסות', 'What will you diffuse? Add a discovery kit')}</h2>
    <p class="muted">${T('המכשיר עובד עם תמציות שמן בלבד. ערכת התנסות היא הדרך הכי טובה למצוא את הניחוח שלכם.', 'The device works with fragrance oils only. A discovery kit is the best way to find your scent.')}</p>
    <div class="up-grid">${kits.map((k) => html`<a class="up" href="#/product/${k.id}" data-action="modal-close">${media(k)}<b>${L(k.name)}</b><span>${m(shopPrice(k, k.sizes[0]))}</span></a>`)}</div>
    <div class="bo-filters"><button class="btn ghost" data-action="modal-close">${T('המשך קנייה', 'Continue shopping')}</button><button class="btn" data-action="go-cart">${T('לסל הקניות', 'View cart')}</button></div>
  </div></div>`;
}

// ---------- Scent finder (3 questions → personal recommendation) ----------
const FINDER = {
  space: [
    ['room', 'חדר שינה או קליניקה', 'Bedroom or clinic', 'say-room-office', 'עד 20 מ"ר', 'Up to 20 m²'],
    ['home', 'סלון ובית', 'Living room & home', 'say-150', 'עד 150 מ"ר', 'Up to 150 m²'],
    ['office', 'משרד או חנות', 'Office or shop', 'say-100', 'עד 100 מ"ר', 'Up to 100 m²'],
    ['big', 'לובי, אולם או עסק גדול', 'Lobby or large venue', 'say-300', 'עד 300 מ"ר', 'Up to 300 m²'],
    ['car', 'רכב', 'Car', 'say-car', 'נייד ונטען', 'Portable'],
  ],
  mood: [
    ['בתי מלון ויוקרה', 'כמו לובי של מלון יוקרה', 'Like a luxury hotel lobby'],
    ['השראת בשמים יוקרתיים', 'בושם אייקוני שאני אוהב', 'An iconic perfume I love'],
    ['טבע וספא', 'רוגע, טבע וספא', 'Calm, nature & spa'],
    ['ניקיון ורעננות', 'נקי, רענן ואוורירי', 'Clean, fresh & airy'],
    ['מאפים ומתוקים', 'חם, מתוק ועוטף', 'Warm, sweet & cosy'],
    ['ניחוחות קלאסיים', 'קלאסי ועל־זמני', 'Classic & timeless'],
  ],
  power: [['soft', 'עדין — שירגישו כשנכנסים', 'Subtle — noticed on entry'], ['mid', 'מאוזן — נוכח כל הזמן', 'Balanced — always present'], ['strong', 'עוצמתי — ריח חתימה', 'Strong — a signature scent']],
};
export function finder(f = {}) {
  const step = !f.space ? 1 : !f.mood ? 2 : !f.power ? 3 : 4;
  const banners = db.SITE.site?.subBanners || {};
  const back = step > 1 && step < 4 ? html`<button class="u-link fd-back" data-action="fq-back">${T('חזרה', 'Back')}</button>` : '';
  const head = (q, sub) => html`<header class="fd-head"><p class="kicker latin">Scent finder · ${step}/3</p><div class="fd-bar" aria-hidden="true"><i class="s${step}"></i></div><h1>${q}</h1><p class="lead">${sub}</p></header>`;
  let body;
  if (step === 1) body = html`${head(T('איפה תרצו להשתמש במפיץ?', 'Where will you use the diffuser?'), T('נתאים מכשיר לגודל החלל.', 'We will match a device to your space.'))}
    <div class="fd-opts five">${FINDER.space.map(([k, he_, en, pid, sHe, sEn]) => { const p = db.product(pid); return html`<button class="fd-opt studio" data-action="fq" data-k="space" data-v="${k}">${p ? media(p, '', false, p.pack || p.img) : ''}<b>${T(he_, en)}</b><small>${T(sHe, sEn)}</small></button>`; })}</div>`;
  else if (step === 2) body = html`${head(T('איזה סוג ריח אתם אוהבים?', 'What kind of scent do you like?'), T('בחרו את הסגנון שהכי מתאים לכם.', 'Pick the style that suits you best.'))}
    <div class="fd-opts">${FINDER.mood.map(([k, he_, en]) => html`<button class="fd-opt photo" data-action="fq" data-k="mood" data-v="${k}">${banners[k] ? html`<img src="${small(banners[k])}" alt="" loading="lazy" width="640" height="300">` : ''}<b>${T(he_, en)}</b><small>${subName(k)}</small></button>`)}</div>`;
  else if (step === 3) body = html`${head(T('כמה חזק תרצו שהריח יהיה?', 'How strong should the scent be?'), T('את העוצמה אפשר תמיד לכוונן במכשיר.', 'You can always fine-tune the intensity.'))}
    <div class="fd-opts three">${FINDER.power.map(([k, he_, en], i) => html`<button class="fd-opt text" data-action="fq" data-k="power" data-v="${k}"><span class="fd-dots" aria-hidden="true">${[0, 1, 2].map((d) => html`<i class="${d <= i ? 'on' : ''}"></i>`)}</span><b>${T(he_, en)}</b></button>`)}</div>`;
  else {
    const sp = FINDER.space.find((x) => x[0] === f.space); const dev = db.product(sp[3]);
    const scents = active().filter((p) => p.sub === f.mood).slice(0, 3);
    const kit = db.product('kit-14');
    const tip = { soft: T('הפעלה של 10–15 שניות כל כמה דקות מספיקה לנוכחות עדינה.', 'Short bursts every few minutes give a subtle presence.'), mid: T('תזמנו עבודה בשעות שאתם בבית — ככה הריח נשאר רציף בלי בזבוז.', 'Schedule it for the hours you are home.'), strong: T('לריח חתימה, מקמו את המכשיר בגובה 1.2–1.5 מטר, הרחק מחלונות פתוחים.', 'For a signature scent, place it 1.2–1.5 m high, away from open windows.') }[f.power];
    body = html`<header class="fd-head"><p class="kicker latin">Your SAY ritual</p><h1>${T('ההמלצה שלנו בשבילכם', 'Our recommendation')}</h1><p class="lead">${T('לפי התשובות שלכם, אלה המכשיר והתמציות שמתאימים לכם.', 'Based on your answers, this device and these oils suit you.')}</p></header>
      <div class="fd-result">
        ${dev ? html`<a class="fd-dev studio" href="#/product/${dev.id}"><span class="fd-dev-img">${media(dev, '', false, dev.pack || dev.img)}</span><span><small>${T('המכשיר שלכם', 'Your device')}</small><b>${L(dev.name)}</b><em>${sp[T(4, 5)]}</em>${priceTag(dev)}</span></a>` : ''}
        <div class="fd-scents"><small>${T('הניחוחות שלכם', 'Your scents')} · ${subName(f.mood)}</small><div class="grid three">${scents.map(card)}</div></div>
      </div>
      <p class="fd-tip"><b>${T('טיפ:', 'Tip:')}</b> ${tip}</p>
      <div class="hero-cta">${kit ? html`<a class="btn" href="#/product/${kit.id}">${T('לא בטוחים? התחילו מערכת התנסות', 'Not sure? Start with a discovery kit')} · ${m(shopPrice(kit, kit.sizes[0]))}</a>` : ''}<button class="btn link" data-action="fq-reset">${T('להתחיל מחדש', 'Start over')}</button></div>`;
  }
  return html`<section class="finder wrap" aria-live="polite">${back}${body}</section><div class="block"></div>`;
}

const GUIDE = [
  ['place', ['איפה למקם את המפיץ', 'Where to place it'], [
    ['גובה', 'במקום גבוה ופתוח — מדף, שידה או קיר — כך שהערפל מתפזר באוויר ולא נבלע ברהיטים.', 'High and open — a shelf, sideboard or wall — so the mist spreads instead of hitting furniture.'],
    ['זרימת אוויר', 'ליד מעבר אוויר טבעי (כניסה, מסדרון, פתח מיזוג) — האוויר "סוחב" את הריח לכל החלל.', 'Near natural airflow (entrance, hallway, AC vent) — moving air carries the scent through the room.'],
    ['מה להימנע', 'לא צמוד לקיר או לווילון, לא מול חלון פתוח, ולא בשמש ישירה או ליד מקור חום.', 'Not against a wall or curtain, not facing an open window, not in direct sun or near heat.'],
    ['גודל החלל', 'התאימו מכשיר לגודל החלל: רכב וחדר קטן — SAY Car / room & office; בית — SAY 100 / 150; עסק ולובי — SAY 300 / 400.', 'Match the device to the space: car/small room — SAY Car or room & office; home — SAY 100/150; business — SAY 300/400.']]],
  ['use', ['הפעלה ומילוי', 'Use & refilling'], [
    ['מילוי', 'מוזגים את התמצית ישירות לבקבוק המכשיר — בלי מים ובלי דילול. לא ממלאים מעל הקו המסומן.', 'Pour the oil straight into the device bottle — no water, no dilution. Do not fill above the line.'],
    ['עוצמה ושעות', 'מתחילים בעוצמה נמוכה ומעלים בהדרגה. מומלץ להגדיר פעולה לסירוגין (למשל 30 שניות פעולה / 2 דקות הפסקה) ושעות פעילות באפליקציה או בלחצנים.', 'Start low and increase gradually. Use on/off cycles (e.g. 30s on / 2 min off) and set hours in the app or buttons.'],
    ['"הריח נפתח באוויר"', 'הריח בבקבוק אינו הריח בחלל — תנו למכשיר לעבוד 15–30 דקות לפני ששופטים את הניחוח.', 'The bottle is not the room — give it 15–30 minutes before judging the scent.'],
    ['החלפת ריח', 'לפני מעבר לתמצית אחרת — מרוקנים את השארית ומריצים את המכשיר כמה דקות ריק, כדי שהריחות לא יתערבבו.', 'Before switching oils, empty the rest and run the device empty for a few minutes so scents do not mix.']]],
  ['care', ['תחזוקה ושמירה', 'Care & maintenance'], [
    ['ניקוי', 'פעם בחודש — מנגבים את החלק החיצוני במטלית יבשה. אם הפיזור נחלש, מנקים את פתח הפיזור לפי הוראות היצרן המצורפות למכשיר.', 'Monthly — wipe the outside with a dry cloth. If output weakens, clean the outlet per the included instructions.'],
    ['אחסון התמצית', 'סוגרים היטב את הבקבוק ושומרים במקום קריר ומוצל, הרחק מהישג ידם של ילדים וחיות.', 'Close the bottle tightly; store cool and shaded, away from children and pets.'],
    ['בטיחות', 'התמצית מיועדת לפיזור באוויר בלבד — לא לשתייה ולא למריחה על העור. במגע עם העיניים — שוטפים במים.', 'For air diffusion only — not for drinking or skin. If it touches the eyes, rinse with water.'],
    ['צריכים עזרה?', 'שאלה על מיקום, עוצמה או בחירת ריח? כתבו לנו בוואטסאפ — נשמח לעזור.', 'A question about placement, strength or scent? WhatsApp us.']]],
];
export function guide() {
  const g = db.SITE.guide || '';
  if (g) return html`<div class="wrap legal rich"><p class="eyebrow">SAY Boutique</p><h1>${T('מדריך שימוש, מיקום ותחזוקה', 'Use, placement & care guide')}</h1>${richText(g)}</div><div class="block"></div>`;
  const ico = { place: '<path d="M12 21s-7-6.2-7-11a7 7 0 0114 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>', use: '<path d="M12 3s6 6.5 6 11a6 6 0 01-12 0c0-4.5 6-11 6-11z"/>', care: '<path d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6z"/><path d="M9 12l2 2 4-4"/>' };
  return html`<div class="gd"><header class="gd-h wrap"><p class="c3-k">SAY Boutique</p><h1>${T('מדריך שימוש, מיקום ותחזוקה', 'Use, placement & care guide')}</h1>
    <p>${T('כמה דקות קריאה — ותקבלו מהמכשיר את הריח הכי טוב, הכי אחיד והכי ארוך.', 'A few minutes of reading for the best, most even and longest-lasting scent.')}</p>
    <nav class="gd-toc">${GUIDE.map(([id, t2]) => html`<a href="#/guide" data-action="gd-jump" data-t="gd-${id}">${T(...t2)}</a>`)}</nav></header>
    <div class="wrap gd-in">${GUIDE.map(([id, t2, items], i) => html`<section class="gd-sec" id="gd-${id}"><h2><span>${raw(`<svg viewBox="0 0 24 24" aria-hidden="true">${ico[id]}</svg>`)}</span>${i + 1}. ${T(...t2)}</h2>
      <div class="gd-grid">${items.map(([h, he_, en]) => html`<article><b>${h}</b><p>${T(he_, en)}</p></article>`)}</div></section>`)}
      <p class="gd-wa"><a class="btn" href="${waLink(T('שלום, יש לי שאלה על המפיץ', 'Hi, I have a question about my diffuser'))}" target="_blank" rel="noopener noreferrer">${T('שאלה? כתבו לנו בוואטסאפ', 'Questions? WhatsApp us')}</a></p></div></div><div class="block"></div>`;
}

const TRUST = () => html`<ul class="trust3"><li><b>${T('14 יום', '14 days')}</b>${T('להחזרה', 'to return')}</li><li><b>${T('7-10 ימים', '7–10 days')}</b>${T('עד הבית', 'delivery')}</li><li><b>${T('וואטסאפ', 'WhatsApp')}</b>${T('תמיכה אישית', 'support')}</li></ul>`;
const isDirect = (p) => buyable(p) && !(p.picks || p.options?.length || p.sizes.length > 1);
// Bought from a small window (size / colour / quantity) without opening the product page.
export const quickable = (p) => buyable(p) && !p.picks && !p.glass && !p.skins?.length && (priced(p).length > 1 || (p.options?.[0]?.values?.length || 0) > 1);
export function cartDrawer() {
  const tt = db.cartTotals(); const u = db.me();
  const net = tt.subtotal - tt.discount;
  const left = Math.max(0, FREE_SHIP - net);
  const ratio = Math.min(1, net / FREE_SHIP);
  const count = tt.lines.reduce((a, l) => a + l.qty, 0);
  const pool = tt.lines.length ? complements(tt.lines[tt.lines.length - 1].p, 8).filter((x) => buyable(x) && !tt.lines.some((l) => l.pid === x.id)) : [];
  // Best add-on: the cheapest one that unlocks free shipping, else the first suggestion.
  const kit14 = db.product('kit-14'); const has10 = tt.lines.some((l) => ml(l.size) === 10) && kit14 && !tt.lines.some((l) => l.pid === kit14.id);
  const up = has10 ? kit14 : left ? (pool.filter((x) => minPrice(x) >= left).sort((a, b) => minPrice(a) - minPrice(b))[0] || pool[0]) : pool[0];
  return html`<header class="cd-head"><h2 id="cart-t">${t('cart')} <span>${count ? `(${count})` : ''}</span></h2>${tt.lines.length ? html`<button type="button" class="cd-edit-btn" data-action="cart-edit" aria-pressed="false">${T('עריכה', 'Edit')}</button>` : ''}<button class="icon-btn" data-action="cart-close" aria-label="${t('close')}"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button></header>
  <div class="drawer-body">
    ${tt.lines.length ? html`
      <div class="cd-ship ${left ? '' : 'done'}"><p>${left ? html`${T('עוד', 'Add')} <b>${m(left)}</b> ${T('ומשלוח חינם עד הבית', 'for free delivery')}` : html`<b>${T('יש! המשלוח עלינו', 'Free delivery unlocked')}</b>`}</p>
        <div class="progress" aria-hidden="true"><i class="pbar" data-ratio="${ratio}"></i></div></div>
      <div class="cd-bulk"><label class="cd-all"><input type="checkbox" data-input="cart-all"><span>${T('סימון הכל', 'Select all')}</span></label><button type="button" class="cd-rmsel" data-action="cart-rmsel" disabled>${T('הסרת המסומנים', 'Remove selected')} <em>0</em></button></div>
      ${tt.lines.map((l, i) => html`<div class="line cd-line"><label class="cd-sel"><input type="checkbox" data-input="cart-sel" value="${i}" aria-label="${T('סימון', 'Select')} ${itemName(l.p)}"></label>
        <a class="line-media" href="#/product/${l.p.id}" data-action="cart-close" tabindex="-1">${lineMedia(l.p, l.pid, l.opt, l.size)}</a>
        <div class="cd-info"><h3>${isOil(l.p) ? html`<small class="cd-k">${oilKick(l.p)}</small> ` : ''}${L(l.p.name)}</h3><small class="muted">${l.size === 'יחידה' || l.size === 'מארז' ? '' : l.size}${l.opt ? html` · ${l.opt.length > 40 ? l.opt.slice(0, 40) + '…' : l.opt}` : ''}</small>
          <div class="cd-row"><div class="qty"><button data-action="line-qty" data-i="${i}" data-d="-1" aria-label="${t('decrease')}">−</button><input class="cd-qin" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="2" aria-label="${t('qty')}" value="${l.qty}" data-input="cd-q" data-i="${i}"><button data-action="line-qty" data-i="${i}" data-d="1" aria-label="${t('increase')}">+</button></div><b>${m(l.price * l.qty)}</b></div>
          <button class="link-btn cd-rm" data-action="line-rm" data-i="${i}">${t('remove')}</button></div>
      </div>`)}
      ${up ? html`<div class="cd-up"><p class="cd-up-k">${has10 ? T('לוקחים 10 מ"ל? הרכיבו ערכה של 14 ריחות במחיר מוזל', 'Taking 10 ml? Build a 14-scent kit for less') : left && minPrice(up) >= left ? T('מוסיפים את זה — והמשלוח חינם', 'Add this and delivery is free') : T('לקוחות הוסיפו גם', 'Customers also added')}</p>
        <div class="cd-up-row"><span class="line-media">${media(up)}</span><span><b>${L(up.name)}</b><small>${m(minPrice(up))}</small></span>
        ${isDirect(up) ? html`<button class="cd-add" data-action="quick-add" data-id="${up.id}">${T('הוספה', 'Add')} +</button>` : quickable(up) ? html`<button class="cd-add" type="button" data-action="qb-open" data-id="${up.id}">${T('לבחירה', 'Choose')}</button>` : html`<a class="cd-add" href="#/product/${up.id}" data-action="cart-close">${T('לבחירה', 'Choose')}</a>`}</div></div>` : ''}
      ${!u && !tt.discount ? html`<a class="cd-club" href="#/account/register" data-action="join-club"><span aria-hidden="true">🎁</span><span><b>${T('מגיע לכם 15% הנחה על ההזמנה הזאת', 'You deserve 15% off this order')}</b>${T(`חוסכים ${m(Math.round(tt.subtotal * 0.15))} — הצטרפות חינם למועדון, 20 שניות`, `Save ${m(Math.round(tt.subtotal * 0.15))} — free to join, 20 seconds`)}</span></a>` : ''}
    ` : html`<div class="cd-empty cde"><span class="cde-ic" aria-hidden="true"><svg viewBox="0 0 48 48"><path d="M11 16h26l-2 25a3 3 0 01-3 2.8H16a3 3 0 01-3-2.8z"/><path d="M18 20v-6a6 6 0 0112 0v6"/><path d="M21 31.5c1.6 1.4 4.4 1.4 6 0" class="cde-s"/></svg></span>
      <h3 class="cde-h">${T('העגלה עדיין ריקה', 'Your bag is empty')}</h3><p class="cde-p">${T('הריח הבא שלכם מחכה בחנות.', 'Your next scent is waiting in the shop.')}</p>
      <a class="cde-go" href="#/shop" data-action="cart-close">${T('לחנות', 'To the shop')} <span aria-hidden="true">${arrow()}</span></a>
      <div class="cde-cats">${[['diffusers', 'say-150-white-front'], ['oils', 'oil-king-david'], ['bundles', 'bnd-say150-1l'], ['hair', 'ol-set-ce-all']].map(([id, im]) => { const c = CATEGORIES.find((x) => x.id === id); return c ? html`<a href="#/shop/${id}" data-action="cart-close"><span><img src="${small(`assets/products/${im}.webp`)}" alt="" loading="lazy" width="80" height="80"></span><b>${id === 'oils' ? T('תמציות', 'Oils') : id === 'bundles' ? T('מארזים', 'Bundles') : id === 'hair' ? T('טיפוח', 'Hair') : T('מפיצים', 'Diffusers')}</b></a>` : ''; })}</div>
      <a class="u-link cde-f" href="#/finder" data-action="cart-close">${T('לא בטוחים? מציאת הריח שלי', 'Not sure? Find my scent')}</a></div>`}
  </div>
  ${tt.lines.length ? html`<footer class="cd-foot">${totalsBlock(tt)}
    <a class="btn block cd-go" href="#/checkout" data-action="cart-close"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/></svg>${T('לתשלום מאובטח', 'Secure checkout')} · ${m(tt.total)}</a>
    ${TRUST()}<button class="link-btn cd-cont" data-action="cart-close">${t('continueShop')}</button></footer>` : ''}`;
}

export const totalsBlock = (tt) => html`<div class="totals">
  <div><span>${t('subtotal')}</span><span>${m(tt.subtotal)}</span></div>
  ${tt.clubSave > 0 ? html`<button type="button" class="tt-club" data-action="join-club">${crown()}<span>${T(`חברי מועדון משלמים ${m(tt.clubSave)} פחות על הסל הזה`, `Club members pay ${m(tt.clubSave)} less on this bag`)}</span><u>${T('הצטרפות חינם', 'Join free')}</u></button>` : ''}
  ${tt.discount ? html`<div><span>${t('discount')} (15%)</span><span>−${m(tt.discount)}</span></div>` : ''}
  ${tt.pointsOff ? html`<div><span>${T(`מימוש ${tt.pointsUsed} נקודות`, `${tt.pointsUsed} points`)}</span><span>−${m(tt.pointsOff)}</span></div>` : ''}
  <div><span>${t('shipping')}</span><span>${tt.shipping ? m(tt.shipping) : t('free')}</span></div>
  <div class="grand"><span>${t('total')}</span><span>${m(tt.total)}</span></div></div>`;

export function checkout() {
  const tt = db.cartTotals(); const u = db.me();
  if (!tt.lines.length) return html`<div class="wrap legal"><h1>${t('checkoutTitle')}</h1><p>${t('cartEmpty')}</p><a class="btn" href="#/shop">${t('continueShop')}</a></div>`;
  const f = (id, label, type = 'text', ac = '', req = true, val = '', ph = '') => html`<div class="field"><label for="${id}">${label}${req ? '' : html` <small>${T('(רשות)', '(optional)')}</small>`}</label><input class="input" id="${id}" name="${id}" type="${type}" autocomplete="${ac}" ${raw(req ? 'required aria-required="true"' : '')} value="${val}" placeholder="${ph}" maxlength="120" aria-describedby="${id}-e"><span class="err" id="${id}-e" aria-live="polite"></span></div>`;
  const left = Math.max(0, FREE_SHIP - (tt.subtotal - tt.discount));
  return html`<div class="co-page"><div class="wrap">
    <ol class="co-steps" aria-label="${T('שלבי ההזמנה', 'Order steps')}"><li class="done">${T('עגלה', 'Bag')}</li><li class="on" aria-current="step">${T('פרטים ומשלוח', 'Details & delivery')}</li><li>${T('אישור', 'Confirmation')}</li></ol>
    <h1 class="co-h">${T('עוד רגע והריח בדרך אליכם', 'Almost there — your scent is on its way')}</h1>
    <div class="checkout co">
    <form data-form="checkout" novalidate>
      ${!u ? html`<p class="co-login">${T('כבר חברי מועדון?', 'Already a member?')} <a href="#/account">${T('התחברו', 'Sign in')}</a> · <a href="#/account/register" data-action="join-club">${T('או הצטרפו וקבלו 15% הנחה', 'or join for 15% off')}</a></p>` : ''}
      <section class="co-box"><h2><span>1</span>${T('איך ניצור קשר?', 'How do we reach you?')}</h2>
        <div class="row2">${f('name', t('fullName'), 'text', 'name', true, u?.name || '')}${f('phone', t('phone'), 'tel', 'tel', true, u?.phone || '', '050-0000000')}</div>
        ${f('email', t('email'), 'email', 'email', true, u?.email || '', T('לשליחת אישור ההזמנה', 'For your order confirmation'))}</section>
      <section class="co-box"><h2><span>2</span>${T('לאן לשלוח?', 'Where to deliver?')}</h2>
        ${(() => { const ad = u ? (db.profileOf(u).full.addresses || []).find((a2) => a2.def) : null; return html`${ad ? html`<p class="co-saved">${T('מילאנו את הכתובת הראשית השמורה שלכם — אפשר לתקן כאן.', 'We filled in your saved main address — edit it here if needed.')}</p>` : ''}<div class="row2" data-def="${ad ? [ad.city, ad.street, ad.apt || ''].join('|') : ''}">${f('city', t('city'), 'text', 'address-level2', true, ad?.city || '')}${f('street', t('street'), 'text', 'street-address', true, ad?.street || '')}</div>
        ${f('apt', t('apt'), 'text', 'off', false, ad?.apt || '')}
        ${u && u.role === 'customer' ? html`<label class="check co-main"><input type="checkbox" name="saveAddr" checked><span id="co-main-t">${ad ? T('זו הכתובת הראשית שלי להזמנות הבאות', 'This is my main address for next orders') : T('לשמור ככתובת הראשית שלי להזמנות הבאות', 'Save as my main address for next orders')}</span></label>` : ''}`; })()}
        <details class="co-notes"><summary>${T('הוספת הערה לשליח', 'Add a note for the courier')}</summary><textarea class="input" id="notes" name="notes" rows="2" maxlength="300"></textarea></details>
        <p class="co-eta">${T('משלוח עד הבית תוך 7-10 ימים', 'Home delivery in 7–10 days')}${left ? '' : html` · <b>${T('חינם', 'free')}</b>`}</p></section>
      ${tt.pointsAvail >= 100 ? html`<label class="co-pts"><input type="checkbox" data-input="use-points" ${raw(db.usingPoints() ? 'checked' : '')}><span><b>${T(`יש לכם ${tt.pointsAvail} נקודות`, `You have ${tt.pointsAvail} points`)}</b>${T('לממש אותן בהזמנה הזאת (כל 100 נקודות = 10 ₪)', 'Use them on this order (100 points = ₪10)')}</span></label>` : u && u.role !== 'wholesale' ? html`<p class="co-pts-earn">${T(`על ההזמנה הזאת תצברו ${Math.floor(tt.total - tt.shipping)} נקודות`, `This order earns ${Math.floor(tt.total - tt.shipping)} points`)}</p>` : ''}
      <section class="co-box"><h2><span>3</span>${t('payment')}</h2><p class="muted">${db.LIVE ? T('התשלום בכרטיס אשראי, בדף המאובטח של חברת הסליקה קארדקום. פרטי הכרטיס לא עוברים דרכנו.', 'Card payment on the secure page of our payment company, Cardcom. Card details never pass through us.') : t('payNote')}</p>
        <label class="check"><input type="checkbox" name="agree" required aria-describedby="agree-e"><span>${t('agree')}<a href="#/terms" target="_blank" rel="noopener noreferrer">${t('terms')}</a>${t('and')}<a href="#/privacy" target="_blank" rel="noopener noreferrer">${t('privacy')}</a></span></label>
        <span class="err" id="agree-e" aria-live="polite"></span>
        <p class="co-err" id="co-err" role="alert" aria-live="assertive"></p>
        <button class="btn block co-go" type="submit"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/></svg>${db.LIVE ? T('לתשלום מאובטח', 'To secure payment') : t('placeOrder')} · ${m(tt.total)}</button>
        <p class="secure-note">${t('secure')}</p>${TRUST()}</section>
    </form>
    <aside class="summary co-sum" aria-label="${t('cart')}"><h2>${T('ההזמנה שלכם', 'Your order')}</h2>${tt.lines.map((l) => html`<div class="mini"><div class="line-media">${lineMedia(l.p, l.pid, l.opt, l.size)}<em>${l.qty}</em></div><div>${itemName(l.p)}<br><small class="muted">${l.size === 'יחידה' || l.size === 'מארז' ? '' : l.size}${l.opt ? html` ${l.opt}` : ''}</small></div><b>${m(l.price * l.qty)}</b></div>`)}<hr>${totalsBlock(tt)}
      <a class="co-help" href="${waLink(T('שלום, יש לי שאלה לגבי ההזמנה', 'Hi, I have a question about my order'))}" target="_blank" rel="noopener noreferrer">${T('שאלה לפני שמזמינים? כתבו לנו בוואטסאפ', 'A question first? WhatsApp us')}</a></aside>
  </div></div></div>`;
}

export function checkoutSubmit(form) { const c = checkoutData(form); return c ? db.placeOrder(c) : null; }
// The checkout form, checked; null (with the errors shown) when something is missing.
export function checkoutData(form) {
  const d = Object.fromEntries(new FormData(form));
  const errs = {};
  if (!valid.name(d.name)) errs.name = t('required');
  if (!valid.phone(d.phone)) errs.phone = t('badPhone');
  if (!valid.email(d.email)) errs.email = t('badEmail');
  if (!clean(d.city)) errs.city = t('required');
  if (!clean(d.street)) errs.street = t('required');
  if (!d.agree) errs.agree = t('mustAgree');
  form.querySelectorAll('.err').forEach((e) => (e.textContent = ''));
  form.querySelectorAll('[aria-invalid]').forEach((e) => e.removeAttribute('aria-invalid'));
  const keys = Object.keys(errs);
  if (keys.length) {
    keys.forEach((k) => { form.querySelector(`#${k}-e`).textContent = errs[k]; form.elements[k]?.setAttribute('aria-invalid', 'true'); });
    form.elements[keys[0]]?.focus(); return null;
  }
  const customer = { name: clean(d.name, 80), phone: normPhone(d.phone), email: clean(d.email, 120), city: clean(d.city, 60), street: clean(d.street, 120), apt: clean(d.apt, 40), notes: clean(d.notes, 300) };
  if (d.saveAddr && db.me()) db.saveMainAddress({ city: customer.city, street: customer.street, apt: customer.apt });
  return customer;
}
// Why a payment page could not open, in words for the customer.
export const payError = (code) => ({
  changed: T('הסכום בסל עודכן (מחיר או נקודות). בדקו את הסכום החדש ולחצו שוב.', 'The bag total was updated. Check the new total and try again.'),
  unavailable: T('אחד המוצרים בסל כבר לא זמין לרכישה באתר. הסירו אותו ונסו שוב.', 'An item in your bag is no longer available. Remove it and try again.'),
  tooMany: T('היו כמה ניסיונות ברצף. נסו שוב בעוד כמה דקות.', 'Too many attempts. Please try again in a few minutes.'),
  details: T('בדקו את הטלפון והמייל ונסו שוב.', 'Please check the phone and e-mail.'),
  notReady: T('התשלום באשראי עוד לא הופעל. אפשר להזמין בינתיים בוואטסאפ.', 'Card payment is not switched on yet. You can order on WhatsApp meanwhile.'),
  empty: t('cartEmpty'),
}[code] || T('לא הצלחנו לפתוח את דף התשלום. נסו שוב בעוד רגע או כתבו לנו בוואטסאפ.', 'We could not open the payment page. Try again shortly or WhatsApp us.'));
// Back from the payment page: checking, not completed, or still being confirmed.
export function payPage(kind, o) {
  if (kind === 'wait') return html`<div class="wrap od pay-st" tabindex="-1"><span class="pay-spin" aria-hidden="true"></span><h1>${T('מאשרים את התשלום…', 'Confirming your payment…')}</h1><p class="od-sub" role="status">${T('רק כמה שניות. אין צורך לרענן את הדף.', 'Just a few seconds. No need to refresh.')}</p></div><div class="block"></div>`;
  const wa = html`<a href="${waLink(T(`שלום, יש לי שאלה על תשלום${o?.num ? ` להזמנה #${o.num}` : ''}`, `Hi, a question about a payment${o?.num ? ` for order #${o.num}` : ''}`))}" target="_blank" rel="noopener noreferrer">${T('כתבו לנו בוואטסאפ', 'WhatsApp us')}</a>`;
  if (kind === 'failed') return html`<div class="wrap od pay-st" tabindex="-1"><span class="od-ok pay-x" aria-hidden="true">!</span><h1>${T('התשלום לא הושלם', 'The payment was not completed')}</h1>
    <p class="od-sub">${T('לא בוצע חיוב. הסל שלכם שמור — אפשר לנסות שוב, גם עם כרטיס אחר.', 'You were not charged. Your bag is saved — try again, with another card if you like.')}</p>
    <div class="od-cta"><a class="btn" href="#/checkout">${T('לנסות שוב', 'Try again')}</a><a class="btn ghost" href="#/">${T('לדף הבית', 'Home')}</a></div><p class="od-help">${T('צריכים עזרה? ', 'Need help? ')}${wa}</p></div><div class="block"></div>`;
  return html`<div class="wrap od pay-st" tabindex="-1"><span class="od-ok pay-q" aria-hidden="true">⏳</span><h1>${T('התשלום עדיין בבדיקה', 'Your payment is still being checked')}</h1>
    <p class="od-sub">${T('אם החיוב עבר, ההזמנה תאושר אוטומטית ותופיע באזור האישי. אין צורך לשלם שוב.', 'If the charge went through, the order is confirmed automatically and appears in your account. Do not pay again.')}${o?.num ? html` ${T('מספר הזמנה', 'Order')} <b dir="ltr">#${o.num}</b>.` : ''}</p>
    <div class="od-cta"><button class="btn" type="button" data-action="pay-recheck">${T('לבדוק שוב', 'Check again')}</button><a class="btn ghost" href="#/">${T('לדף הבית', 'Home')}</a></div><p class="od-help">${wa}</p></div><div class="block"></div>`;
}

export function orderDone(o) {
  return html`<div class="wrap od" tabindex="-1" id="done"><span class="od-ok" aria-hidden="true">✓</span><h1>${T('תודה על ההזמנה!', 'Thank you for your order!')}</h1>
    <p class="od-sub">${T('ההזמנה התקבלה. את פרטי ההזמנה והעדכונים תוכלו למצוא באזור האישי.', 'Your order was received. Details and updates are in your account.')}</p>
    <div class="od-card"><div class="od-row"><span>${t('orderNum')}</span><b dir="ltr">#${o.num}</b></div><div class="od-row"><span>${T('סטטוס', 'Status')}</span><b>${o.payment === 'paid' ? T('שולמה — בהכנה', 'Paid — being prepared') : T('התקבלה', 'Received')}</b></div>
      <ul class="od-items">${o.items.map((x) => html`<li><span>${skinShots(x.pid, x.opt).slice(0, 3).map((src) => html`<img class="od-sk" src="${small(src)}" alt="" loading="lazy" width="60" height="60">`)}${itemName(db.product(x.pid), x.name)}${x.size && x.size !== 'יחידה' && x.size !== 'מארז' ? ` · ${x.size}` : ''}${x.opt ? ` · ${x.opt}` : ''} × ${x.qty}</span><b>${m(x.price * x.qty)}</b></li>`)}</ul>
      <div class="od-row tot"><span>${t('total')}</span><b>${m(o.total)}</b></div>
      <p class="od-addr">${o.customer.name} · ${o.customer.street}, ${o.customer.city}</p></div>
    <div class="od-cta"><a class="btn" href="#/account">${T('ההזמנות שלי', 'My orders')}</a><a class="btn ghost" href="#/">${T('חזרה לדף הבית', 'Back home')}</a></div>
    <p class="od-help"><a href="${waLink(T(`שלום, הגעתי דרך אתר SAY BOUTIQUE ויש לי שאלה על הזמנה #${o.num}`, `Hi, a question about order #${o.num}`))}" target="_blank" rel="noopener noreferrer">${T('שאלה על ההזמנה? כתבו לנו בוואטסאפ', 'Question? WhatsApp us')}</a></p></div><div class="block"></div>`;
}

export function account(tab = 'login', aud = 'retail') {
  const u = db.me();
  if (u) return accountArea(u, tab);
  if (tab === 'forgot') return html`<div class="auth-page"><div class="auth glass"><div id="fg">${forgotStep(1)}</div></div></div>`;
  const isLogin = tab === 'login'; const wsMode = aud === 'ws' && !isLogin;
  const why = (id, he2, en2) => html`<small id="${id}" class="muted fld-why">${T(he2, en2)}</small>`;
  return html`<div class="auth-page"><div class="auth glass">
    <h1 class="auth-h">${wsMode ? T('פתיחת חשבון סיטונאי', 'Open a wholesale account') : T('כניסת לקוחות', 'Customer sign-in')}</h1>
    <p class="auth-sub">${wsMode ? T('לבעלי עסקים: מחירי סיטונאי, תמציות ב־5 ליטר והזמנות גדולות. אחרי ההרשמה נבדוק את הפרטים ונאשר את החשבון.', 'For businesses: wholesale prices, 5 L oils and large orders. After you sign up we review and approve the account.') : T('חברי מועדון: התחברו כדי לראות הזמנות והטבות. הצטרפות חינם עם 15% הנחה לקנייה הראשונה.', 'Club members: sign in for orders and perks. Free to join, 15% off your first order.')}</p>
    <div class="tabs" role="tablist"><button role="tab" aria-selected="${isLogin}" data-action="auth-tab" data-tab="login">${t('login')}</button><button role="tab" aria-selected="${!isLogin}" data-action="auth-tab" data-tab="register">${t('register')}</button></div>
    <form data-form="${isLogin ? 'login' : 'register'}" novalidate>
      ${isLogin ? '' : html`<div class="field"><label for="r-name">${t('fullName')} *</label><input class="input" id="r-name" name="name" autocomplete="name" required maxlength="80" aria-describedby="w-n">${why('w-n', 'כדי שנדע איך לפנות אליכם', 'So we know how to address you')}</div>
        <div class="field"><label for="r-phone">${t('phone')} *</label><input class="input" id="r-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" required maxlength="20" aria-describedby="w-p">${why('w-p', 'לעדכוני משלוח — ולשחזור החשבון בקוד SMS אם תשכחו סיסמה', 'For delivery updates and SMS account recovery')}</div>`}
      ${wsMode ? html`<div class="field"><label for="r-biz">${T('שם העסק', 'Business name')} *</label><input class="input" id="r-biz" name="biz" autocomplete="organization" required maxlength="80"></div><input type="hidden" name="wholesale" value="1">` : ''}
      <div class="field"><label for="a-email">${isLogin ? T('שם משתמש', 'Username') : t('email')} *</label><input class="input" id="a-email" name="email" type="${isLogin ? 'text' : 'email'}" autocomplete="${isLogin ? 'username' : 'email'}" autocapitalize="none" spellcheck="false" required maxlength="120" ${raw(isLogin ? 'aria-describedby="w-u"' : 'aria-describedby="w-e"')}>${isLogin ? why('w-u', 'האימייל או מספר הטלפון שאיתם נרשמתם', 'The e-mail or phone number you registered with') : why('w-e', 'זה גם שם המשתמש שלכם. לשם נשלח אישור הזמנה וקבלה', 'This is also your username; receipts go here')}</div>
      <div class="field"><label for="a-pass">${t('password')} *</label><span class="pw-wrap"><input class="input" id="a-pass" name="password" type="password" autocomplete="${isLogin ? 'current-password' : 'new-password'}" required minlength="${isLogin ? 1 : 6}" maxlength="128" aria-describedby="a-pass-h"><button type="button" class="cs-eye pw-eye" data-action="pw-eye" aria-pressed="false" aria-label="${T('הצגת הסיסמה', 'Show password')}">${csI('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>')}${csI('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/><path d="M4 20L20 4"/>')}</button></span><small id="a-pass-h" class="muted fld-why">${isLogin ? '' : t('badPass')}</small></div>
      ${isLogin ? '' : html`<div class="field"><label for="a-pass2">${T('אימות סיסמה', 'Confirm password')} *</label><input class="input" id="a-pass2" name="password2" type="password" autocomplete="new-password" required minlength="6" maxlength="128" aria-describedby="a-pass2-h"><small id="a-pass2-h" class="muted fld-why">${T('הקלידו שוב את אותה סיסמה', 'Type the same password again')}</small></div>`}
      ${isLogin ? html`<button type="button" class="fg-link" data-action="auth-tab" data-tab="forgot">${T('שכחתי סיסמה או שם משתמש', 'Forgot password or username')}</button>` : html`
        <div class="field"><label for="r-bd">${T('תאריך לידה', 'Birthday')} <em class="opt">${T('רשות', 'optional')}</em></label><input class="input" id="r-bd" name="birthday" type="date" aria-describedby="w-b">${why('w-b', 'כדי שנוכל לפנק אתכם ביום ההולדת', 'So we can treat you on your birthday')}</div>
        <fieldset class="reg-addr"><legend>${T('כתובת למשלוח', 'Delivery address')} <em class="opt">${T('רשות', 'optional')}</em></legend>
          <div class="row2"><div class="field"><label for="r-city">${t('city')}</label><input class="input" id="r-city" name="city" maxlength="60" autocomplete="address-level2"></div>
          <div class="field"><label for="r-street">${t('street')}</label><input class="input" id="r-street" name="street" maxlength="120" autocomplete="street-address"></div></div>
          <div class="field"><label for="r-apt">${T('דירה / קומה', 'Apt / floor')}</label><input class="input" id="r-apt" name="apt" maxlength="40"></div>
          ${why('w-a', 'כדי שבקופה הכול ימולא לבד — והזמנה תיקח פחות מדקה. אפשר גם להוסיף אחר כך', 'So checkout fills itself in — you can also add it later')}</fieldset>
        <label class="check"><input type="checkbox" name="newsletter"><span>${t('newsletter')}</span></label>
        <label class="check"><input type="checkbox" name="agree" required><span>${t('agree')}<a href="#/terms">${t('terms')}</a>${t('and')}<a href="#/privacy">${t('privacy')}</a> *</span></label>
        <p class="acc-priv">${T('הפרטים משמשים רק לטיפול בהזמנות ולהטבות המועדון, ולא מועברים לגורם אחר.', 'Your details are used only for orders and club perks.')}</p>`}
      <p class="err" id="auth-err" role="alert"></p>
      ${isLogin ? html`<p class="li-sec">${raw(LOCK_SVG)}<span>${T('כניסה מאובטחת בשני שלבים: אחרי הסיסמה נשלח קוד SMS לטלפון שלכם', 'Two-step sign-in: after your password we text a code to your phone')}</span></p>` : ''}
      <button class="btn block" type="submit">${isLogin ? t('login') : t('register')}</button>
    </form></div></div>`;
}

const LOCK_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 018 0v3"/><circle cx="12" cy="15.5" r="1.3"/></svg>';
// Sign-in, step 2: the code texted to the phone on the account.
// The 6-box code field, used by every SMS step (sign-in, sign-up, recovery).
const otpField = (id) => html`<div class="otp"><label class="sr-only" for="${id}">${T('קוד אימות בן 6 ספרות', '6-digit verification code')}</label><input class="fg-code otp-in" id="${id}" name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]*" maxlength="6" required dir="ltr"><div class="otp-cells" dir="ltr" aria-hidden="true">${[0, 1, 2, 3, 4, 5].map((i) => html`<i class="${i ? '' : 'cur'}"></i>`)}</div></div>`;
const otpHead = (to, code) => html`<p class="otp-sub">${T('הזינו את הקוד שקיבלתם ב־SMS', 'Enter the code we texted you')}</p><p class="otp-to">${to} · ${T('בתוקף 10 דקות', 'valid for 10 minutes')}</p>
    ${code ? html`<p class="fg-demo otp-demo"><span>${T('מצב הדגמה — ה־SMS עוד לא מחובר. הקוד:', 'Demo — SMS not connected. Code:')}</span> <code dir="ltr">${code}</code></p>` : ''}`;
const sentTo = (ph) => html`${T('נשלח למספר', 'Sent to')} <bdi dir="ltr">${ph}</bdi>`;
// Sign-in, step 2: the code texted to the phone on the account.
export function loginCodeStep(x = {}) {
  return html`<div class="li-step otp-step"><button type="button" class="fg-back" data-action="auth-tab" data-tab="login">${he() ? '→' : '←'} ${T('חזרה לכניסה', 'Back to sign-in')}</button>
    <p class="otp-k">${T('שלב 2 מתוך 2', 'Step 2 of 2')}</p><h1 class="otp-h">${T('אימות בקוד SMS', 'Verify with an SMS code')}</h1>
    ${otpHead(sentTo(x.phone), x.demoCode)}
    <form data-form="li-code" novalidate>${otpField('li-c')}<p class="err" id="li-err" role="alert"></p><button class="btn block" type="submit">${T('אימות וכניסה', 'Verify & sign in')}</button></form>
    <p class="otp-links"><button type="button" class="fg-link" data-action="li-resend" data-cool="30">${T('שלחו קוד חדש', 'Send a new code')}</button><span aria-hidden="true">·</span><a href="${waLink(T('שלום, הגעתי דרך אתר SAY BOUTIQUE ואין לי גישה לטלפון שרשום בחשבון', 'Hi, I cannot reach the phone on my account'))}" target="_blank" rel="noopener noreferrer">${T('אין לי גישה לטלפון', 'No access to my phone')}</a></p></div>`;
}

// The page an e-mailed reset link opens.
export function resetPage(ok) {
  return html`<div class="auth-page"><div class="auth glass">${ok ? html`<h1 class="auth-h">${T('קביעת סיסמה חדשה', 'Set a new password')}</h1><p class="auth-sub">${T('בחרו סיסמה חדשה — היא תישמר מיד ותיכנסו לחשבון.', 'Choose a new password — it is saved at once and you are signed in.')}</p>
    <form data-form="em-pass" novalidate><div class="field"><label for="em-p1">${T('סיסמה חדשה', 'New password')}</label><span class="pw-wrap"><input class="input" id="em-p1" name="p1" type="password" autocomplete="new-password" required minlength="6" maxlength="128"><button type="button" class="cs-eye pw-eye" data-action="pw-eye" aria-pressed="false" aria-label="${T('הצגת הסיסמה', 'Show password')}">${csI('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>')}${csI('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/><path d="M4 20L20 4"/>')}</button></span><small class="muted fld-why">${t('badPass')}</small></div>
      <div class="field"><label for="em-p2">${T('אימות סיסמה', 'Confirm password')}</label><input class="input" id="em-p2" name="p2" type="password" autocomplete="new-password" required maxlength="128"></div>
      <p class="err" id="fg-err" role="alert"></p><button class="btn block" type="submit">${T('שמירה וכניסה', 'Save & sign in')}</button></form>`
    : html`<h1 class="auth-h">${T('הקישור כבר לא בתוקף', 'This link has expired')}</h1><p class="auth-sub">${T('קישורי איפוס תקפים ל־30 דקות ולשימוש אחד. אפשר לבקש קישור חדש.', 'Reset links work once and for 30 minutes. Request a new one.')}</p><button class="btn block" type="button" data-action="auth-tab" data-tab="forgot">${T('בקשת קישור חדש', 'Request a new link')}</button>`}</div></div>`;
}
// Recovery: phone → SMS code → signed in, with an option to set a new password.
const maskPhone = (ph) => { const d = String(ph || '').replace(/\D/g, ''); return d.length >= 7 ? `${d.slice(0, 3)}-•••-${d.slice(-4)}` : ph; };
export function forgotStep(n, x = {}) {
  const head = (h, p2) => html`<button type="button" class="fg-back" data-action="auth-tab" data-tab="login">${he() ? '→' : '←'} ${T('חזרה לכניסה', 'Back to sign-in')}</button><h1 class="auth-h">${h}</h1><p class="auth-sub">${p2}</p>`;
  if (n === 'email') return html`${head(T('איפוס סיסמה במייל', 'Reset by e-mail'), T('הקלידו את המייל שאיתו נרשמתם — נשלח אליו קישור לקביעת סיסמה חדשה. הקישור תקף ל־30 דקות.', 'Enter your e-mail — we will send a link to set a new password. Valid for 30 minutes.'))}
    <div class="fg-tabs" role="tablist"><button type="button" role="tab" aria-selected="false" data-action="fg-method" data-m="sms">${T('בקוד SMS', 'By SMS')}</button><button type="button" role="tab" aria-selected="true">${T('בקישור למייל', 'By e-mail')}</button></div>
    <form data-form="fg-email" novalidate><div class="field"><label for="fg-em">${t('email')}</label><input class="input" id="fg-em" name="email" type="email" autocomplete="email" autocapitalize="none" required maxlength="120"></div>
      <p class="err" id="fg-err" role="alert"></p><button class="btn block" type="submit">${T('שלחו לי קישור לאיפוס', 'E-mail me a reset link')}</button></form>`;
  if (n === 'sent') return html`${head(T('בדקו את תיבת המייל', 'Check your inbox'), T('אם המייל רשום אצלנו, שלחנו אליו קישור לקביעת סיסמה חדשה. הקישור תקף ל־30 דקות. לא מצאתם? בדקו גם בספאם.', 'If the e-mail is registered, a reset link is on its way. Valid for 30 minutes.'))}
    ${x.demoLink ? html`<p class="fg-demo"><b>${T('מצב הדגמה', 'Demo mode')}</b>${T('שירות המייל עוד לא מחובר, לכן הקישור מוצג כאן:', 'E-mail is not connected yet, so the link is shown here:')} <a class="u-link" href="${x.demoLink}">${T('לקביעת סיסמה חדשה', 'Set a new password')}</a></p>` : ''}`;
  if (n === 1) return html`${head(T('שכחתם סיסמה או שם משתמש?', 'Forgot your password or username?'), T('קורה לכולם. הקלידו את מספר הטלפון שאיתו נרשמתם — נשלח אליו קוד אימות בן 6 ספרות.', 'It happens. Enter the phone you registered with — we will text you a 6-digit code.'))}
    ${db.LIVE ? '' : html`<div class="fg-tabs" role="tablist"><button type="button" role="tab" aria-selected="true">${T('בקוד SMS', 'By SMS')}</button><button type="button" role="tab" aria-selected="false" data-action="fg-method" data-m="email">${T('בקישור למייל', 'By e-mail')}</button></div>`}
    <form data-form="fg-phone" novalidate><div class="field"><label for="fg-ph">${t('phone')}</label><input class="input" id="fg-ph" name="phone" type="tel" inputmode="tel" autocomplete="tel" required maxlength="20" placeholder="05X-XXXXXXX"></div>
      <p class="err" id="fg-err" role="alert"></p><button class="btn block" type="submit">${T('שלחו לי קוד אימות', 'Text me a code')}</button></form>`;
  if (n === 2) return html`<div class="otp-step"><button type="button" class="fg-back" data-action="auth-tab" data-tab="login">${he() ? '→' : '←'} ${T('חזרה לכניסה', 'Back to sign-in')}</button>
    <p class="otp-k">${T('שחזור גישה', 'Account recovery')}</p><h1 class="otp-h">${T('הזינו את הקוד', 'Enter the code')}</h1>
    ${otpHead(html`${T('אם המספר', 'If')} <bdi dir="ltr">${maskPhone(x.phone)}</bdi> ${T('רשום אצלנו, הקוד בדרך', 'is registered, the code is on its way')}`, x.demoCode)}
    <form data-form="fg-code" novalidate>${otpField('fg-c')}<p class="err" id="fg-err" role="alert"></p><button class="btn block" type="submit">${T('אימות', 'Verify')}</button></form>
    <p class="otp-links"><button type="button" class="fg-link" data-action="fg-resend" data-cool="30">${T('שלחו קוד חדש', 'Send a new code')}</button><span aria-hidden="true">·</span><button type="button" class="fg-link" data-action="auth-tab" data-tab="forgot">${T('מספר אחר', 'Another number')}</button></p></div>`;
  return html`${head(T('אומתתם בהצלחה', 'You’re verified'), html`${T('שם המשתמש שלכם:', 'Your username:')} <b dir="ltr">${x.username}</b>`)}
    <button class="btn block gold" type="button" data-action="fg-login">${T('כניסה לחשבון עכשיו', 'Sign me in now')}</button>
    <p class="fg-or">${T('או קבעו סיסמה חדשה', 'or set a new password')}</p>
    <form data-form="fg-pass" novalidate><div class="field"><label for="fg-p1">${T('סיסמה חדשה', 'New password')}</label><span class="pw-wrap"><input class="input" id="fg-p1" name="p1" type="password" autocomplete="new-password" required minlength="6" maxlength="128"><button type="button" class="cs-eye pw-eye" data-action="pw-eye" aria-pressed="false" aria-label="${T('הצגת הסיסמה', 'Show password')}">${csI('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>')}${csI('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/><path d="M4 20L20 4"/>')}</button></span><small class="muted fld-why">${t('badPass')}</small></div>
      <div class="field"><label for="fg-p2">${T('אימות סיסמה', 'Confirm password')}</label><input class="input" id="fg-p2" name="p2" type="password" autocomplete="new-password" required maxlength="128"></div>
      <p class="err" id="fg-err" role="alert"></p><button class="btn block" type="submit">${T('שמירה וכניסה', 'Save & sign in')}</button></form>`;
}

// ---------- My account: dashboard, orders, addresses, profile ----------
const STEPS = ['new', 'processing', 'shipped', 'delivered'];
const track = (o) => { if (o.status === 'cancelled') return html`<p class="trk-x">${statusLabel('cancelled')}</p>`; const i = Math.max(0, STEPS.indexOf(o.status === 'ready' ? 'processing' : o.status));
  return html`<ol class="trk">${STEPS.map((st, k) => html`<li class="${k <= i ? 'on' : ''}"><i></i><span>${({ new: T('התקבלה', 'Received'), processing: T('אורזים לכם', 'Packing'), shipped: T('בדרך אליכם', 'On its way'), delivered: T('נמסרה', 'Delivered') })[st]}</span></li>`)}</ol>${o.tracking ? html`<p class="trk-no">${T('מספר מעקב', 'Tracking')}: <b dir="ltr">${o.tracking}</b></p>` : ''}`; };
const orderCard = (o, open = false) => html`<details class="oc" ${raw(open ? 'open' : '')}><summary><span><b dir="ltr">#${o.num}</b><small>${new Date(o.date).toLocaleDateString(getLang() === 'he' ? 'he-IL' : 'en-GB')}</small></span><span class="pill st-${o.status}">${statusLabel(o.status)}</span><strong>${m(o.total)}</strong></summary>
  ${track(o)}<ul class="oc-items">${o.items.map((x) => html`<li><span>${skinShots(x.pid, x.opt).slice(0, 3).map((src) => html`<img class="od-sk" src="${small(src)}" alt="" loading="lazy" width="60" height="60">`)}${itemName(db.product(x.pid), x.name)}${x.size && x.size !== 'יחידה' && x.size !== 'מארז' ? ` · ${x.size}` : ''}${x.opt ? ` · ${x.opt}` : ''} × ${x.qty}</span><b>${m(x.price * x.qty)}</b></li>`)}</ul>
  <p class="oc-addr">${o.customer.street}, ${o.customer.city}</p></details>`;
function accountArea(u, tab) {
  const back = html`<a class="acc-back" href="#/account">${he() ? '→' : '←'} ${T('האזור האישי שלי', 'My account')}</a>`;
  const { full, pct, missing } = db.profileOf(u);
  const mine = db.myOrders();
  const staff = { admin: '#/admin', products: '#/admin/products', orders: '#/orders', courier: '#/courier' }[u.role];
  if (tab === 'orders') return html`<div class="wrap acc">${back}<h1>${T('ההזמנות שלי', 'My orders')}</h1>${mine.length ? html`<div class="oc-list">${mine.map((o, i) => orderCard(o, !i))}</div>` : html`<p class="acc-empty">${T('עדיין אין כאן הזמנות. אפשר להתחיל לגלות את הקולקציה שלנו.', 'No orders yet.')} <a href="#/shop">${T('לחנות', 'Shop')}</a></p>`}</div>`;
  if (tab === 'addresses') { const ad = full.addresses || [];
    return html`<div class="wrap acc">${back}<h1>${T('הכתובות שלי', 'My addresses')}</h1>
      <div class="ad-list">${ad.map((a2, i) => html`<div class="ad ${a2.def ? 'def' : ''}"><p><b>${a2.label || T('כתובת', 'Address')}</b>${a2.def ? html`<em>${T('ברירת מחדל', 'Default')}</em>` : ''}</p><p>${a2.street}${a2.apt ? `, ${a2.apt}` : ''}, ${a2.city}</p>${a2.notes ? html`<p class="muted">${a2.notes}</p>` : ''}
        <div class="ad-acts">${a2.def ? '' : html`<button class="link-btn" data-action="ad-def" data-i="${i}">${T('הגדרה כברירת מחדל', 'Make default')}</button>`}<button class="link-btn danger" data-action="ad-del" data-i="${i}">${T('מחיקה', 'Delete')}</button></div></div>`)}</div>
      <form class="acc-form" data-form="address" novalidate><h2>${T('הוספת כתובת', 'Add an address')}</h2>
        <div class="row2"><div class="field"><label for="ad-l">${T('שם לכתובת', 'Label')}</label><input class="input" id="ad-l" name="label" maxlength="30" placeholder="${T('בית / עבודה', 'Home / Work')}"></div><div class="field"><label for="ad-c">${t('city')} *</label><input class="input" id="ad-c" name="city" maxlength="60" autocomplete="address-level2"></div></div>
        <div class="row2"><div class="field"><label for="ad-s">${t('street')} *</label><input class="input" id="ad-s" name="street" maxlength="120" autocomplete="street-address"></div><div class="field"><label for="ad-a">${T('דירה / קומה', 'Apt / floor')}</label><input class="input" id="ad-a" name="apt" maxlength="40"></div></div>
        <div class="field"><label for="ad-n">${T('הערות לשליח', 'Notes for the courier')}</label><input class="input" id="ad-n" name="notes" maxlength="120"></div>
        <p class="err" id="ad-err" role="alert"></p><button class="btn" type="submit">${T('שמירת הכתובת', 'Save address')}</button></form></div>`; }
  if (tab === 'profile') return html`<div class="wrap acc">${back}<h1>${T('הפרטים שלי', 'My details')}</h1>
      <form class="acc-form" data-form="profile" novalidate>
        <div class="field"><label for="pf-n">${t('fullName')}</label><input class="input" id="pf-n" name="name" value="${full.name || ''}" maxlength="80" autocomplete="name" placeholder="${T('כדי שנדע איך לפנות אליך', 'So we know how to address you')}"></div>
        <div class="field"><label for="pf-p">${t('phone')}</label><input class="input" id="pf-p" name="phone" type="tel" value="${full.phone || ''}" maxlength="20" autocomplete="tel" placeholder="${T('לעדכוני הזמנות ואימות החשבון', 'For order updates')}" required ${raw(db.LIVE ? 'disabled' : '')}><small class="muted">${db.LIVE ? T('אליו נשלח קוד ה־SMS בכל כניסה. לשינוי המספר כתבו לנו — מטעמי אבטחה.', 'Sign-in codes go here. To change it, contact us (security).') : T('אליו נשלח קוד ה־SMS בכל כניסה לחשבון', 'Your sign-in code is texted here')}</small></div>
        <div class="field"><label for="pf-e">${t('email')}</label><input class="input" id="pf-e" value="${full.email || ''}" disabled><small class="muted">${T('לקבלות ולהודעות חשבון. לשינוי אימייל פנו אלינו.', 'For receipts. Contact us to change it.')}</small></div>
        <div class="field"><label for="pf-b">${T('תאריך לידה (רשות)', 'Birthday (optional)')}</label><input class="input" id="pf-b" name="birthday" type="date" value="${full.birthday || ''}"><small class="muted">${T('כדי שנוכל לפנק אותך ביום ההולדת. לא חובה לרכישה.', 'So we can treat you on your birthday. Never required.')}</small></div>
        <label class="check"><input type="checkbox" name="newsletter" ${raw(full.newsletter ? 'checked' : '')}><span>${T('אשמח לקבל הטבות ועדכונים בוואטסאפ ובמייל', 'Send me offers by WhatsApp and email')}</span></label>
        <p class="acc-priv">${T('הפרטים משמשים רק לטיפול בהזמנות ולהטבות המועדון, ולא מועברים לגורם אחר.', 'Your details are used only for orders and club perks.')}</p>
        <p class="err" id="pf-err" role="alert"></p><button class="btn" type="submit">${T('שמירת הפרטים שלי', 'Save my details')}</button></form></div>`;
  const last = mine[0]; const first = (u.name || '').split(' ')[0];
  const miss = { name: T('שם', 'name'), phone: T('טלפון', 'phone'), email: T('אימייל', 'email'), birthday: T('תאריך לידה', 'birthday'), address: T('כתובת', 'address') };
  const tile = (href, ic, h, d) => html`<a class="acc-tile" href="${href}">${raw(`<svg viewBox="0 0 24 24" aria-hidden="true">${ic}</svg>`)}<b>${h}</b><small>${d}</small></a>`;
  return html`<div class="wrap acc">
    <header class="acc-h ${staff ? '' : 'has-card'}"><div class="acc-hi"><p class="c3-k hk">SAY CLUB · ${T('האזור האישי שלי', 'My account')}</p><h1>${T('שלום', 'Hello')}, ${first}</h1>${staff ? html`<a class="btn gold sm" href="${staff}">${t('backoffice')}</a>` : html`<p class="acc-pt2"><b>${db.pointsOf(u)}</b> ${T('נקודות בחשבון', 'points')} · <a href="#/club">${T('ההטבות שלי', 'My perks')}</a></p>`}</div>
      ${staff ? '' : html`<a class="acc-card" href="#/club" aria-label="SAY CLUB">${memberCard(u)}</a>`}</header>
    ${pct < 100 && u.role === 'customer' ? html`<div class="acc-prof"><div><b>${T(`הפרופיל שלך הושלם ${pct}%`, `Profile ${pct}% complete`)}</b><small>${T('נותרו כמה פרטים להשלמה', 'A few details left')}: ${missing.map((k) => miss[k]).join(', ')}</small><span class="acc-bar"><i style-w="${pct}"></i></span></div><a class="btn sm" href="${missing.includes('address') && missing.length === 1 ? '#/account/addresses' : '#/account/profile'}">${T('השלמת הפרופיל שלי', 'Complete my profile')}</a></div>` : ''}
    ${last ? html`<section class="acc-last"><h2>${T('ההזמנה האחרונה', 'Latest order')}</h2>${orderCard(last, true)}</section>` : ''}
    <div class="acc-tiles">
      ${tile('#/account/orders', '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>', T('ההזמנות שלי', 'My orders'), mine.length ? `${mine.length} ${T('הזמנות', 'orders')}` : T('עדיין אין הזמנות', 'No orders yet'))}
      ${tile('#/account/addresses', '<path d="M12 21s-7-6.2-7-11a7 7 0 0114 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>', T('הכתובות שלי', 'My addresses'), `${(full.addresses || []).length} ${T('שמורות', 'saved')}`)}
      ${tile('#/account/profile', '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.5 4.2-6.5 8-6.5s7 2 8 6.5"/>', T('הפרטים שלי', 'My details'), T('שם, טלפון ויום הולדת', 'Name, phone, birthday'))}
      ${tile('#/club', '<path d="M3 18h18l-2-10-5 4-2-6-2 6-5-4z"/>', 'SAY CLUB', `${db.pointsOf(u)} ${T('נקודות', 'points')}`)}
    </div>
    <p class="acc-foot"><a href="${waLink(T('שלום, הגעתי דרך אתר SAY BOUTIQUE ואשמח לעזרה עם החשבון שלי', 'Hi, I need help with my account'))}" target="_blank" rel="noopener noreferrer">${T('צריכים עזרה? כתבו לנו', 'Need help?')}</a><button class="link-btn" data-action="logout">${t('logout')}</button></p>
  </div>`;
}

// ---------- SAY CLUB page ----------
// The member's own club card: their name (Hebrew set as words, Latin in spaced capitals), a stable member number, VIP.
export function memberCard(u) {
  const full = u ? db.profileOf(u).full : {};
  const name = u ? String(full.name || u.name || '').trim().replace(/\s+/g, ' ').slice(0, 26) : '';
  const label = name || T('השם שלך', 'YOUR NAME'); const heb = /[\u0590-\u05FF]/.test(label);
  const no = u ? String(1000 + (parseInt(String(u.id).replace(/\D/g, '').slice(-4)) || 15)).slice(-4) : '0015';
  return html`<div class="mcard ${u ? 'mine' : ''}" role="img" aria-label="${T('כרטיס חבר SAY CLUB', 'SAY CLUB member card')} — ${label}"><span class="mc-shine"></span><img class="mc-logo" src="assets/img/logo-wide-light.webp" alt="" width="923" height="350"><span class="mc-chip"></span><span class="mc-label ${heb ? 'he' : ''}" dir="auto">${heb ? label : label.toUpperCase()}</span><span class="mc-no" dir="ltr">SAY · CLUB · ${no}</span><span class="mc-pct"><b>${u ? 'VIP' : '15%'}</b><small>${u ? T('חבר/ה', 'MEMBER') : T('הנחה', 'OFF')}</small></span></div>`;
}
export function clubPage() {
  const u = db.me(); const full = u ? db.profileOf(u).full : {};
  const perks = [['<rect x="3" y="9" width="18" height="12" rx="1"/><path d="M3 13h18M12 9v12M12 9C10 5 6 5 7 8c.5 1.3 3 1 5 1zm0 0c2-4 6-4 5-1-.5 1.3-3 1-5 1z"/>', T('15% הנחה לקנייה הראשונה', '15% off your first order'), T('מופעלת אוטומטית בקופה למצטרפים חדשים.', 'Applied automatically at checkout.')],
    ['<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5l1.4 2.9 3.1.4-2.3 2.2.6 3.1-2.8-1.5-2.8 1.5.6-3.1-2.3-2.2 3.1-.4z"/>', T('צבירת נקודות', 'Earn points'), T('נקודה על כל שקל ששילמתם; כל 100 נקודות = 10 ₪ בקנייה הבאה.', 'A point per shekel; 100 points = ₪10.')],
    ['<path d="M4 21h16M5 21v-7h14v7M8 14v-3h8v3M12 11V8M12 4.5c.8.9.8 1.8 0 2.5-.8-.7-.8-1.6 0-2.5z"/>', T('יום ההולדת שלך, הפינוק שלנו', 'Your birthday, our treat'), T('הטבה מיוחדת לחברים שעדכנו תאריך לידה, בהתאם לתנאי המועדון.', 'A special treat for members, per club terms.')]];
  return html`<div class="club-pg">
    <header class="cp-hero"><div class="wrap cp-in"><div class="cp-copy"><p class="c3-k">SAY CLUB</p><h1>${T('היוקרה משתלמת', 'Luxury pays off')}<br><em>${T('יותר מבפנים.', 'more on the inside.')}</em></h1>
      <p>${T('הצטרפו למועדון ותיהנו מהטבות מיוחדות ומתנת יום הולדת, בהתאם לתנאי המועדון.', 'Join for special perks and a birthday gift, per club terms.')}</p>
      ${u ? html`<p class="cp-pts"><b>${db.pointsOf(u)}</b> ${T('נקודות בחשבון', 'points')} · ${T(`שוות ${m(Math.floor(db.pointsOf(u) / 100) * 10)}`, `worth ${m(Math.floor(db.pointsOf(u) / 100) * 10)}`)}</p>` : html`<button class="hx-btn" data-action="join-club" type="button">${T('להצטרפות ל־SAY CLUB', 'Join SAY CLUB')}</button>`}</div>
      <div class="cp-card">${memberCard(u)}</div></div></header>
    <div class="wrap">
      <section class="cp-perks">${perks.map(([ic, h, d]) => html`<article>${raw(`<svg viewBox="0 0 24 24" aria-hidden="true">${ic}</svg>`)}<b>${h}</b><p>${d}</p></article>`)}</section>
      ${u ? html`<section class="cp-mine"><h2>${T('ההטבות שלי', 'My perks')}</h2><ul>
        ${full.firstOrderDiscount ? html`<li><b>${T('15% הנחה על ההזמנה הראשונה', '15% off your first order')}</b><small>${T('פעילה — תופעל אוטומטית בקופה', 'Active — applied at checkout')}</small></li>` : ''}
        <li><b>${db.pointsOf(u)} ${T('נקודות', 'points')}</b><small>${T('ניתן לממש בקופה מ־100 נקודות', 'Redeem at checkout from 100 points')}</small></li>
        <li><b>${T('הטבת יום הולדת', 'Birthday treat')}</b><small>${full.birthday ? T('נשלח אליך סמוך ליום ההולדת', 'Coming around your birthday') : html`${T('הוסיפו תאריך לידה כדי לקבל', 'Add your birthday to receive it')} — <a href="#/account/profile">${T('לעדכון', 'Update')}</a>`}</small></li></ul></section>` : ''}
      <section class="cp-new"><h2>${T('חדש ב־SAY CLUB', 'New in SAY CLUB')}</h2><p>${T('השקות ריחות, מארזים מיוחדים והטבות לחברים בלבד — יופיעו כאן ובהודעות למי שאישר קבלת עדכונים.', 'New scents, special bundles and member offers appear here.')}</p></section>
      <p class="cp-terms">${T('ההטבות כפופות לתנאי המועדון שבתקנון. הנחת ההצטרפות חד־פעמית ותקפה להזמנה הראשונה בלבד.', 'Perks are subject to the club terms. The welcome discount applies once, to the first order.')} <a href="#/terms">${t('terms')}</a></p>
    </div></div><div class="block"></div>`;
}

// ---------- SAY BUSINESS: four paths + inquiry form ----------
export function businessPage(path = '') {
  const PATHS = [['wholesale', T('סיטונאות', 'Wholesale'), T('לחברות ניהול, חברות ניקיון, חנויות ועסקים.', 'For management companies, cleaning firms and shops.'), 'assets/products/say-300-white-angle.webp'],
    ['branding', T('מיתוג אישי', 'Private label'), T('מוצרים במיתוג העסק שלכם — פרטים לאחר פנייה.', 'Products with your branding — details on request.'), 'assets/products/kit-4.webp'],
    ['stands', T('סטנדים בנקודות מכירה', 'Point-of-sale stands'), T('סטנד עם מוצרי דוגמה בחנות, ואספקת מוצרים למכירה במחיר סיטונאי.', 'A stand with samples, and stock at wholesale prices.'), 'assets/products/set-stand.webp'],
    ['rental', T('השכרת מפיצים', 'Diffuser rental'), T('השכרה חודשית הכוללת מילוי ושירות עד העסק.', 'Monthly rental with refills and service.'), 'assets/products/say-400-front.webp']];
  return html`<div class="biz">
    <header class="biz-h wrap"><p class="c3-k">SAY BUSINESS</p><h1>${T('צומחים יחד עם SAY BOUTIQUE', 'Grow with SAY BOUTIQUE')}</h1>
      <p>${T('מחירי סיטונאות לחברות ניהול, חברות ניקיון וחנויות, אפשרויות מיתוג אישי וסטנדים עם מוצרי דוגמה לנקודות מכירה.', 'Wholesale prices, private label and point-of-sale stands.')}</p></header>
    <div class="wrap biz-paths">${PATHS.map(([k, h, d, img]) => html`<a class="biz-p ${path === k ? 'on' : ''}" href="#/business/${k}"><span class="biz-img"><img src="${img}" alt="" loading="lazy" width="500" height="400"></span><b>${h}</b><small>${d}</small></a>`)}</div>
    <section class="wrap biz-form-w" id="biz-form"><h2>${T('השאירו פרטים ונחזור אליכם', 'Leave your details')}</h2>
      <form class="acc-form" data-form="biz" novalidate>
        <div class="field"><label for="bz-k">${T('תחום עניין', 'Interest')} *</label><select class="input" id="bz-k" name="kind">${PATHS.map(([k, h]) => html`<option value="${k}" ${raw(path === k ? 'selected' : '')}>${h}</option>`)}</select></div>
        <div class="row2"><div class="field"><label for="bz-t">${T('סוג העסק', 'Business type')} *</label><input class="input" id="bz-t" name="type" maxlength="60" placeholder="${T('חנות, חברת ניהול, משרד…', 'Shop, management company…')}"></div><div class="field"><label for="bz-c">${t('city')} *</label><input class="input" id="bz-c" name="city" maxlength="60"></div></div>
        <div class="row2"><div class="field"><label for="bz-n">${T('איש קשר', 'Contact name')} *</label><input class="input" id="bz-n" name="name" maxlength="80" autocomplete="name"></div><div class="field"><label for="bz-p">${t('phone')} *</label><input class="input" id="bz-p" name="phone" type="tel" maxlength="20" autocomplete="tel"></div></div>
        <div class="field"><label for="bz-m">${T('ספרו לנו על הצורך', 'Tell us what you need')}</label><textarea class="input" id="bz-m" name="msg" rows="3" maxlength="600"></textarea></div>
        <label class="check"><input type="checkbox" name="agree"><span>${t('agree')}<a href="#/privacy">${t('privacy')}</a> *</span></label>
        <p class="err" id="bz-err" role="alert"></p>
        <button class="btn" type="submit">${T('שליחה בוואטסאפ', 'Send via WhatsApp')}</button>
        <small class="muted">${T('ההודעה תיפתח בוואטסאפ מוכנה לשליחה — אתם מחליטים אם לשלוח.', 'The message opens ready in WhatsApp — you decide to send.')}</small></form></section>
  </div><div class="block"></div>`;
}

export const statusLabel = (s) => ({
  he: { new: 'חדשה', processing: 'באריזה', ready: 'מוכנה למשלוח', shipped: 'בדרך', delivered: 'נמסרה', cancelled: 'בוטלה' },
  en: { new: 'New', processing: 'Processing', ready: 'Ready', shipped: 'Shipped', delivered: 'Delivered', cancelled: 'Cancelled' },
})[getLang()][s] || s;

// Finish a verified sign-up (account page): create the account, then birthday + address if given.
export async function finishSignup(reg) {
  await db.register(reg);
  const bd = /^\d{4}-\d{2}-\d{2}$/.test(reg.birthday || '') ? reg.birthday : '';
  const ad = clean(reg.city, 60) && clean(reg.street, 120) ? [{ label: T('בית', 'Home'), city: clean(reg.city, 60), street: clean(reg.street, 120), apt: clean(reg.apt, 40), notes: '', def: true }] : [];
  if (!db.LIVE && (bd || ad.length)) db.updateMe({ ...(bd ? { birthday: bd } : {}), ...(ad.length ? { addresses: ad } : {}) });
}
export function signupCodeStep(phone, demoCode, ctx = 'page') {
  const pop = ctx !== 'page';
  return html`<div class="su-step otp-step">${pop ? '' : html`<button type="button" class="fg-back" data-action="su-back">${he() ? '→' : '←'} ${T('תיקון הפרטים', 'Edit my details')}</button>`}
    ${pop ? '' : html`<p class="otp-k">${T('שלב אחרון', 'Last step')}</p>`}<h2 class="otp-h" id="${pop ? 'pr-t' : 'su-h'}">${T('אימות מספר הטלפון', 'Verify your phone')}</h2>
    ${otpHead(sentTo(maskPhone(phone)), demoCode)}
    <form data-form="su-code" novalidate>${otpField('su-c')}<p class="err" id="su-err" role="alert"></p><button class="btn block" type="submit">${T('אימות והצטרפות', 'Verify & join')}</button></form>
    <p class="otp-links"><button type="button" class="fg-link" data-action="su-resend" data-cool="30">${T('שלחו לי קוד חדש', 'Send me a new code')}</button><span aria-hidden="true">·</span><button type="button" class="fg-link" data-action="su-back">${T('שינוי מספר הטלפון', 'Change phone number')}</button></p></div>`;
}

// ---------- SAY Club sheet: floating member cards, join form, welcome ----------
const csI = (d) => raw(`<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`);
const BOW = '<svg class="cs-bow" viewBox="0 0 64 40" aria-hidden="true"><defs><linearGradient id="csbg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F7E9C6"/><stop offset=".55" stop-color="#C9A766"/><stop offset="1" stop-color="#8A6A36"/></linearGradient></defs><g fill="url(#csbg)"><path d="M32 20C22 3 5 5 9 16c3 8 17 6 23 4z"/><path d="M32 20C42 3 59 5 55 16c-3 8-17 6-23 4z"/><path d="M30 22l-8 17 5-2 2 3 4-17z"/><path d="M34 22l8 17-5-2-2 3-4-17z"/><rect x="28" y="16" width="8" height="8" rx="2.5"/></g><path d="M13 12c6-2 12 1 16 6M51 12c-6-2-12 1-16 6" fill="none" stroke="#6b5026" stroke-opacity=".45" stroke-width="1.1"/></svg>';
const CROWN = '<svg class="cs-crown" viewBox="0 0 32 24" aria-hidden="true"><path d="M3 7.5l6.4 5.6L16 3l6.6 10.1L29 7.5l-2.6 11.8H5.6z" fill="url(#csbg)"/><path d="M5.6 21.6h20.8" stroke="url(#csbg)" stroke-width="2" stroke-linecap="round"/><circle cx="3" cy="7" r="1.6" fill="#F7E9C6"/><circle cx="16" cy="2.6" r="1.7" fill="#F7E9C6"/><circle cx="29" cy="7" r="1.6" fill="#F7E9C6"/></svg>';
const GIFT = '<svg class="cs-gift" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.6" y="9.5" width="16.8" height="11" rx="1"/><path d="M2.6 9.5h18.8M12 9.5v11M12 9.5C10 4.6 6.2 4.4 6.9 7.6 7.3 9.3 12 9.5 12 9.5zm0 0c2-4.9 5.8-5.1 5.1-1.9-.4 1.7-5.1 1.9-5.1 1.9z"/></svg>';
const BURST = '<svg class="cs-burst" viewBox="0 0 40 30" aria-hidden="true"><path d="M7 27L3 8M17 25l5-20M25 28l12-9"/></svg>';
const LOCK = '<svg class="cs-lock" viewBox="0 0 32 32" aria-hidden="true"><defs><linearGradient id="cslg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F7E9C6"/><stop offset=".55" stop-color="#C9A766"/><stop offset="1" stop-color="#8A6A36"/></linearGradient></defs><rect x="6.5" y="13.5" width="19" height="14" rx="3.2" fill="url(#cslg)"/><path d="M10.5 13.5V10a5.5 5.5 0 0111 0v3.5" fill="none" stroke="url(#cslg)" stroke-width="2.6" stroke-linecap="round"/><circle cx="16" cy="19.6" r="2" fill="#16130F"/><path d="M16 21v2.6" stroke="#16130F" stroke-width="1.8" stroke-linecap="round"/></svg>';
// mode: 'big' — intro and welcome, two floating cards; 'sm' — the form, one compact card; 'lock' — the code step.
export const clubArt = (mode = '') => html`<div class="cs-art ${mode === true ? 'big' : mode}" aria-hidden="true"><span class="cs-glow"></span><span class="cs-orb"></span>
    ${mode === 'sm' || mode === 'lock' ? '' : html`<span class="cs-card back">${raw(GIFT)}</span>`}
    <span class="cs-card front">${raw(mode === 'lock' ? LOCK : CROWN)}<b>SAY CLUB</b>${mode === 'lock' ? '' : raw(BOW)}</span>
    <span class="cs-orb f"></span>${raw(BURST)}${[1, 2, 3, 4, 5, 6].map((i) => html`<i class="cs-sp s${i}">✦</i>`)}</div>`;
const csX = () => html`<button class="promo-x" type="button" data-action="promo-close" aria-label="${t('close')}">${csI('<path d="M6 6l12 12M18 6L6 18"/>')}</button><i class="cs-grip" aria-hidden="true"></i>`;
// The join step; `v` refills it when coming back to change the phone number.
export function clubJoin(v = {}) {
  const fld = (name, icon, type, ac, ph, max) => html`<label class="cs-in">${csI(icon)}<input name="${name}" type="${type}" autocomplete="${ac}" required maxlength="${max}" placeholder="${ph}" aria-label="${ph}" value="${v[name] || (name === 'password2' ? v.password : '') || ''}" ${raw(type === 'tel' ? 'inputmode="tel"' : type === 'email' ? 'autocapitalize="none" spellcheck="false"' : '')}>${type === 'password' ? html`<button type="button" class="cs-eye" data-action="pw-eye" aria-pressed="false" aria-label="${T('הצגת הסיסמה', 'Show password')}">${csI('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>')}${csI('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/><path d="M4 20L20 4"/>')}</button>` : ''}</label>`;
  return html`<h2 id="pr-t" class="cs-h sr-only">${T('הצטרפות למועדון', 'Join the club')}</h2>
    <form class="cs-form" data-form="club-join" novalidate>
      ${fld('name', '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.5 4.2-6.5 8-6.5s7 2 8 6.5"/>', 'text', 'name', T('שם מלא', 'Full name'), 80)}
      ${fld('email', '<rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="M3.5 6.5l8.5 6 8.5-6"/>', 'email', 'email', T('כתובת מייל', 'Email address'), 120)}
      ${fld('phone', '<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18.5h2"/>', 'tel', 'tel', T('מספר טלפון נייד (לקבלת קוד)', 'Mobile number (for the code)'), 15)}
      ${fld('password', '<rect x="5" y="10.5" width="14" height="10" rx="1.5"/><path d="M8 10.5V8a4 4 0 018 0v2.5"/>', 'password', 'new-password', T('סיסמה (6 תווים לפחות)', 'Password (6+ characters)'), 80)}
      ${fld('password2', '<rect x="5" y="10.5" width="14" height="10" rx="1.5"/><path d="M8 10.5V8a4 4 0 018 0v2.5"/><path d="M9.5 15.5l1.8 1.8 3.4-3.6"/>', 'password', 'new-password', T('אימות סיסמה (הקלידו שוב)', 'Confirm password'), 80)}
      <label class="cs-check"><input type="checkbox" name="newsletter" ${raw(v.newsletter ? 'checked' : '')}><span>${T('אני רוצה לקבל עדכונים על מוצרים חדשים והטבות', 'Send me news about new products and offers')}</span></label>
      <p class="cc-err" role="alert"></p>
      <button class="cs-go" type="submit">${T('שלחו לי קוד אימות', 'Text me a code')}</button>
      <p class="cs-fine">${T('בהצטרפות אתם מאשרים את', 'By joining you accept the')} <a href="#/terms" data-action="promo-close">${T('התקנון', 'terms')}</a> ${T('ואת', 'and')} <a href="#/privacy" data-action="promo-close">${T('מדיניות הפרטיות', 'privacy policy')}</a></p>
    </form>
    <p class="cs-links"><a href="#/account" data-action="promo-close">${T('כבר חברים? התחברות', 'Already a member? Sign in')}</a></p>`;
}
export const clubIntro = () => html`${csX()}${clubArt('big')}<div class="cs-body cs-intro">
    <h2 id="pr-t" class="cs-h">${T('מצטרפים ל־SAY CLUB', 'Join SAY CLUB')}</h2>
    <p class="cs-big">${T('15% הנחה בקנייה הראשונה', '15% off your first order')}</p>
    <p class="cs-note">${T('ועוד נקודות על כל קנייה ומתנה ביום ההולדת', 'Plus points on every order and a birthday gift')}</p>
    <button class="cs-goldbtn" type="button" data-action="club-start">${T('מצטרפים למועדון', 'Join the club')}</button>
    <p class="cs-links"><a href="#/account" data-action="promo-close">${T('כבר חברים? התחברות', 'Already a member? Sign in')}</a></p></div>`;
export const clubSheet = (v = {}) => html`${csX()}${clubArt('sm')}<div class="cs-body cs-formstep">${clubJoin(v)}</div>`;
export const clubCode = (phone, demoCode) => html`${csX()}${clubArt('lock')}<div class="cs-body">${signupCodeStep(phone, demoCode, 'popup')}</div>`;
export const clubWelcome = () => html`${csX()}${clubArt('big')}<div class="cs-body cs-done">
    <h2 id="pr-t" class="cs-h">${T('מזל טוב, אתם חברים!', 'Congratulations, you’re in!')}</h2>
    <p class="cs-big">${T('15% הנחה בקנייה הראשונה', '15% off your first order')}</p>
    <p class="cs-note">${T('ההנחה תחול אוטומטית בקופה.', 'Applied automatically at checkout.')}</p>
    <a class="cs-goldbtn" href="#/shop" data-action="promo-close">${T('לקנייה הראשונה שלי', 'Shop my first order')}</a></div>`;
// Messages for errors that can come from the server (sign-in, sign-up, recovery).
export const authErr = (c) => ({
  network: T('אין חיבור לשרת. בדקו את האינטרנט ונסו שוב.', 'Cannot reach the server. Check your connection.'),
  server: T('משהו השתבש אצלנו. נסו שוב בעוד רגע.', 'Something went wrong. Please try again shortly.'),
  smsFailed: T('לא הצלחנו לשלוח SMS כרגע. נסו שוב בעוד רגע.', 'We could not send the SMS. Please try again shortly.'),
  dailyCap: T('שירות ה־SMS עמוס כרגע. נסו שוב מאוחר יותר או כתבו לנו בוואטסאפ.', 'SMS is busy right now. Try later or message us.'),
  captcha: T('לא הצלחנו לוודא שאתם לא רובוט. רעננו את הדף ונסו שוב.', 'The robot check failed. Refresh and try again.'),
  tooMany: T('נשלחו כבר כמה קודים. נסו שוב בעוד כרבע שעה.', 'Several codes were sent. Try again in 15 minutes.'),
  locked: T('יותר מדי ניסיונות. מטעמי אבטחה האימות ננעל ל־15 דקות.', 'Too many attempts. Locked for 15 minutes.'),
  expired: T('הקוד פג תוקף. בקשו קוד חדש.', 'The code expired. Request a new one.'),
  badCode: T('הקוד שגוי. בדקו ונסו שוב.', 'Wrong code. Please try again.'),
  exists: t('exists'), phoneExists: t('phoneExists'), phone: t('badPhone'), email: t('badEmail'), pass: t('badPass'), weak: t('weakPass'), biz: T('כתבו את שם העסק', 'Please enter the business name'), pass2: T('הסיסמאות לא תואמות — הקלידו את אותה סיסמה בשני השדות', 'The passwords don’t match'),
})[c] || t('required');
export async function authSubmit(form, kind) {
  const d = Object.fromEntries(new FormData(form)); const err = form.querySelector('#auth-err');
  err.textContent = '';
  try {
    if (kind === 'login' || kind === 'staff-login') {
      if (!String(d.email).trim() || !d.password) throw new Error('fail');
      return { mfa: await db.login(d.email, d.password) };

    } else {
      if (!valid.name(d.name)) throw new Error('name');
      if (!valid.phone(d.phone)) throw new Error('phone');
      if (!valid.email(d.email)) throw new Error('email');
      if (!valid.password(d.password)) throw new Error('pass');
      if (weakPass(d.password, d.email, d.phone)) throw new Error('weak');
      if (d.password !== d.password2) throw new Error('pass2');
      if (d.wholesale && !clean(d.biz || '', 80)) throw new Error('biz');
      if (!d.agree) throw new Error('agree');
      const reg = { name: clean(d.name, 80), phone: normPhone(d.phone), email: clean(d.email, 120), password: d.password, wholesale: !!d.wholesale, biz: clean(d.biz, 80), newsletter: !!d.newsletter, birthday: d.birthday, city: d.city, street: d.street, apt: d.apt };
      db.precheckSignup(reg.email, reg.phone);
      return { otp: reg };
    }
    return true;
  } catch (e) {
    err.textContent = { 'not-ws': T('החשבון הזה הוא חשבון לקוח פרטי. אם ביקשתם חשבון סיטונאי — הוא ממתין לאישור.', 'This is a retail account. Wholesale requests await approval.'), 'use-staff': T('זהו חשבון צוות — היכנסו דרך "כניסת צוות".', 'This is a staff account — use Staff sign-in.'), 'use-customer': T('זהו חשבון לקוח — היכנסו דרך "כניסת לקוחות".', 'This is a customer account — use Customer sign-in.'), fail: t('loginFail'), locked: t('locked'), noPhone: T('לחשבון הזה לא שמור מספר טלפון לאימות. כתבו לנו ונעדכן אותו.', 'This account has no phone for verification. Contact us to add one.'), exists: t('exists'), name: t('fullName') + ': ' + t('required'), phone: t('badPhone'), email: t('badEmail'), pass: t('badPass'), weak: t('weakPass'), biz: T('כתבו את שם העסק', 'Please enter the business name'), pass2: T('הסיסמאות לא תואמות — הקלידו את אותה סיסמה בשני השדות', 'The passwords don’t match'), phoneExists: t('phoneExists'), tooMany: T('נשלחו כבר כמה קודים. נסו שוב בעוד כרבע שעה.', 'Several codes were sent. Try again in 15 minutes.'), locked2: t('locked'), biz: t('bizName') + ': ' + t('required'), agree: t('mustAgree') }[e.message] || (['network', 'server', 'smsFailed', 'dailyCap', 'captcha'].includes(e.message) ? authErr(e.message) : t('loginFail'));
    return false;
  }
}

export function contact() {
  const topics = [
    [T('ייעוץ בבחירת ריח', 'Choosing a scent'), T('לא בטוחים איזה ניחוח מתאים לבית, למשרד או לעסק? ספרו לנו על החלל ונמליץ.', 'Tell us about your space and we will recommend a scent.'), T('שלום, אשמח להמלצה על ניחוח', 'Hello, I would like a scent recommendation')],
    [T('התאמת מכשיר לחלל', 'Matching a device'), T('גודל החלל, תקרה, מיזוג — נעזור לבחור את המפיץ הנכון ואת עוצמת הפיזור.', 'Room size, ceiling, A/C — we will help you pick the right diffuser.'), T('שלום, אשמח לעזרה בבחירת מפיץ ריח', 'Hello, I need help choosing a diffuser')],
    [T('הזמנה קיימת', 'An existing order'), T('מעקב משלוח, שינוי כתובת או כל שאלה על הזמנה. ציינו את מספר ההזמנה.', 'Tracking, address changes or any order question — include your order number.'), T('שלום, יש לי שאלה לגבי הזמנה מספר ', 'Hello, I have a question about order #')],
    [T('לעסקים וסיטונאים', 'Business & wholesale'), T('מלונות, משרדים, חנויות וספא — מחירון סיטונאי, מיתוג וליווי אישי.', 'Hotels, offices, shops and spas — wholesale pricing and branding.'), T('שלום, אשמח לפרטים על רכישה לעסק', 'Hello, I would like details for a business purchase')],
  ];
  return html`<div class="contact-page">
    <header class="shop-head wrap"><nav class="crumbs" aria-label="${T('מיקום בעמוד', 'Breadcrumb')}"><a href="#/">${t('home')}</a><span aria-hidden="true">/</span>${t('contact')}</nav>
      <h1>${T('נשמח לדבר איתכם', 'Let’s talk')}</h1>
      <p class="lead">${T('אנחנו זמינים בוואטסאפ לכל שאלה — מבחירת הניחוח הראשון ועד הזמנה לעסק.', 'We are on WhatsApp for anything — from your first scent to a business order.')}</p></header>
    <div class="wrap">
      <div class="topics">${topics.map(([h, p, msg]) => html`<a class="topic" href="${waLink(msg)}" target="_blank" rel="noopener noreferrer"><b>${h}</b><p>${p}</p><span class="u-link">${T('לשיחה בוואטסאפ', 'Chat on WhatsApp')} <span aria-hidden="true">${he() ? '←' : '→'}</span></span></a>`)}</div>
      <p class="contact-cta"><a class="btn" href="${waLink(T('שלום SAY Boutique, אשמח לעזרה', 'Hello SAY Boutique'))}" target="_blank" rel="noopener noreferrer">${T('פתיחת שיחה בוואטסאפ', 'Open WhatsApp chat')}</a></p>
    </div></div><div class="block"></div>`;
}

export function about() {
  const pts = [[T('5 שנות פעילות', '5 years in business'), T('ניסיון בהתאמת ריח לבתים ולעסקים.', 'Experience matching scents to homes and businesses.')], [T('מחירי יבואן לצרכן', 'Importer prices'), T('יבוא ישיר של מפיצי ריח בעיצוב אישי.', 'Direct import of designer diffusers.')], [T('מבחר עצום של ניחוחות', 'A huge choice of scents'), T('תמציות שמן לכל אווירה וחלל.', 'Fragrance oils for every space.')], [T('שירות בפריסה ארצית', 'Nationwide service'), T('כולל השכרה חודשית עם מילוי ושירות עד הלקוח.', 'Including monthly rental with refills.')]];
  return html`<div class="ab"><header class="ab-h"><div class="wrap ab-in"><div><p class="c3-k">${t('storyEyebrow')} · ${t('slogan')}</p><h1>${T('ריח הוא הדבר הראשון שמרגישים.', 'Scent is the first thing you feel.')}</h1>
    <p>${T('כבר 5 שנים שאנחנו ב־SAY BOUTIQUE מביאים פתרונות ריח איכותיים לבית ולעסק, עם מפיצי ריח בעיצוב אישי, מגוון עצום של ניחוחות ומחירי יבואן לצרכן.', 'For 5 years SAY BOUTIQUE has brought quality scent solutions to homes and businesses, with designer diffusers, a huge choice of scents and importer prices.')}</p>
    <p>${T('אנחנו עוזרים לכל לקוח למצוא את הניחוח שמתאים לאופי החלל שלו, ומציעים גם שירותי השכרה חודשיים הכוללים מילוי ושירות עד הלקוח. לצד עולם הריח תמצאו אצלנו גם מוצרי שיער וטיפוח, ניקיון, כביסה ואווירה לבית.', 'We help every customer find the scent that suits their space, and offer monthly rental with refills and service. Alongside scent you will find hair care, cleaning, laundry and home ambience.')}</p>
    <div class="hx-cta"><a class="hx-btn" href="#/shop">${T('לגלות את הקולקציה', 'Discover the collection')}</a><a class="u-link" href="#/contact">${t('contact')}</a></div></div>
    <figure class="ab-art"><img src="assets/img/logo-wide-light.webp" alt="SAY BOUTIQUE" width="923" height="350"></figure></div></header>
    <div class="wrap"><ul class="ab-pts">${pts.map(([h, d]) => html`<li><b>${h}</b><span>${d}</span></li>`)}</ul></div></div>${clubBlock()}`;
}

export function wholesalePage() {
  const banners = db.SITE.site?.subBanners || {};
  const P = 'assets/products/';
  const seg = [
    [T('מלונות וצימרים', 'Hotels & B&Bs'), T('האורח זוכר את הריח עוד לפני החדר.', 'Guests remember the scent before the room.'), banners['בתי מלון ויוקרה']],
    [T('חנויות ורשתות', 'Shops & chains'), T('לקוח שנעים לו — נשאר יותר זמן.', 'Comfortable shoppers stay longer.'), banners['חנויות ורשתות מובילות']],
    [T('קליניקות וספא', 'Clinics & spas'), T('רוגע מתחיל כבר בדלת.', 'Calm starts at the door.'), banners['טבע וספא']],
    [T('משרדים', 'Offices'), T('צוות רענן, פגישות נעימות.', 'Fresh team, pleasant meetings.'), banners['ניקיון ורעננות']],
  ];
  const steps = [
    [T('מדברים', 'We talk'), T('הודעה קצרה בוואטסאפ: איזה עסק, כמה מטרים, איזו אווירה.', 'A quick WhatsApp: business type, size, vibe.')],
    [T('מריחים', 'You sniff'), T('שולחים לכם דוגמיות — בוחרים את הריח שיהיה החתימה שלכם.', 'We send samples — pick your signature scent.')],
    [T('מתקינים', 'We install'), T('מגיעים, מתקינים את הסטנד ומכוונים עוצמה ושעות.', 'We arrive, install and tune intensity and hours.')],
    [T('נהנים', 'You enjoy'), T('ממלאים תמציות במחיר סיטונאי — ואנחנו זמינים תמיד.', 'Refills at wholesale prices — we are always here.')],
  ];
  return html`<div class="ws-page" data-qt="ws">
  <header class="wsx">
    <div class="wsx-in wrap">
      <div class="wsx-copy">
        <p class="wsx-k">${T('SAY לעסקים', 'SAY for business')}</p>
        <h1>${T('הרושם הראשון', 'The first impression')}<br><em>${T('מתחיל באוויר.', 'is in the air.')}</em></h1>
        <p class="wsx-lead">${T('לקוחות שוכחים מה אמרתם להם, אבל זוכרים איך הרגישו אצלכם. ריח חתימה הופך כניסה רגילה לחוויה של מלון יוקרה — ואנחנו דואגים לכל השאר.', 'Customers forget what you said, but remember how they felt. A signature scent turns an ordinary entrance into a luxury-hotel moment — we handle the rest.')}</p>
        <div class="wsx-cta">
          <a class="wsx-btn" href="${waLink()}" target="_blank" rel="noopener noreferrer">${T('לקבלת הצעה בוואטסאפ', 'Get a quote on WhatsApp')}</a>
          <a class="wsx-link" href="#/wholesale" data-action="gd-jump" data-t="ws-gal">${T('למכשירים לעסקים', 'See the business line')}</a>
        </div>
        <p class="wsx-note2">${T('שיחה קצרה, בלי התחייבות. אתם מריחים קודם — מחליטים אחר כך.', 'A short chat, no commitment. You smell first, decide later.')}</p>
        <ul class="wsx-facts">
          <li><b>${T('התקנה', 'Installed')}</b><span>${T('אצלכם בעסק', 'at your place')}</span></li>
          <li><b>${T('דוגמיות', 'Samples')}</b><span>${T('לפני שמחליטים', 'before you decide')}</span></li>
          <li><b>${T('החל מ־5 ליטר', 'From 5 L')}</b><span>${T('מילוי במחיר סיטונאי', 'wholesale refills')}</span></li>
        </ul>
      </div>
      <figure class="wsx-art"><img src="${P}hero-diffusers-m.webp" alt="${T('מפיצי SAY על משטח אבן', 'SAY diffusers on a stone counter')}" width="1280" height="720"></figure>
    </div>
  </header>
  <section class="wrap ws-sec qt-sec" id="ws-gal"><p class="kicker">${T('הקולקציה לעסקים', 'The business line')}</p><h2>${T('מכשיר לכל חלל', 'A device for every space')}</h2>
    <p class="qt-sub">${T('הקישו על מכשיר לפרטים, בחרו צבע וכמות — והוסיפו להצעת המחיר.', 'Tap a device for details, pick colour and quantity — add it to your quote.')}</p>
    ${quoteDevices('ws')}</section>
  <section class="wrap ws-sec qt-sec" id="ws-oils"><p class="kicker">${T('תמציות בסיטונאות', 'Wholesale oils')}</p><h2>${T('כל הריחות · 5 ליטר ומעלה', 'Every scent · 5 L and up')}</h2>
    <p class="qt-sub">${T('בסיטונאות התמציות מגיעות במכלים של 5 ליטר. בחרו כמה ליטרים מכל ריח והוסיפו להצעה.', 'Wholesale oils come in 5-litre containers. Choose how many litres of each and add them to the quote.')}</p>
    ${quoteOils()}</section>
  <section class="wrap ws-sec"><h2>${T('ארבעה צעדים, אפס כאב ראש', 'Four steps, zero hassle')}</h2>
    <ol class="ws-steps">${steps.map(([h, d], i) => html`<li><span>${i + 1}</span><b>${h}</b><p>${d}</p></li>`)}</ol></section>
  <section class="wrap ws-sec"><h2>${T('למי זה מתאים', 'Who it is for')}</h2>
    <div class="ws-seg">${seg.map(([h, d, img]) => html`<div class="ws-card">${img ? html`<span class="ws-img"><img src="${small(img)}" alt="" loading="lazy" width="320" height="240"></span>` : ''}<b>${h}</b><p>${d}</p></div>`)}</div></section>
  <section class="wrap ws-cta"><h2>${T('איזה ריח יהיה החתימה של העסק שלכם?', 'What will your signature scent be?')}</h2><p>${T('הודעה אחת — ואנחנו לוקחים את זה מכאן.', 'One message — we take it from there.')}</p>
    <a class="btn wa-btn wa-gold" href="${waLink()}" target="_blank" rel="noopener noreferrer">${raw(WA_SVG)}<span>WhatsApp · <span dir="ltr">${PHONE_DISPLAY}</span></span></a></section>
  ${quoteBar('ws')}</div><div class="block"></div>`;
}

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
    ${quoteDevices('rent')}</section>

  <section class="rt-who wrap"><h2>${T('איפה זה עובד הכי טוב', 'Where it works best')}</h2>
    <div class="rt-wgrid">${who.map(([h, e, d, de, img]) => html`<a class="rt-w" href="${waWho(T(h, e), img)}" target="_blank" rel="noopener noreferrer"><img src="${img}" alt="" loading="lazy" width="600" height="600"><span><b>${T(h, e)}</b>${T(d, de)}</span></a>`)}</div></section>

  <section class="rt-steps wrap"><h2>${T('שלושה צעדים. אחר כך זה פשוט עובד.', 'Three steps. Then it just works.')}</h2>
    <ol>${steps.map(([h, e, d, de], i) => html`<li><span>${i + 1}</span><b>${T(h, e)}</b><p>${T(d, de)}</p></li>`)}</ol></section>

  <section class="rt-end"><div class="wrap"><h2>${T('איזה ריח יקבל את הלקוחות שלכם מחר בבוקר?', 'Which scent will greet your customers tomorrow?')}</h2>
    <a class="rt-btn light" href="${wa}" target="_blank" rel="noopener noreferrer">${T('בואו נדבר בוואטסאפ', 'Chat on WhatsApp')}</a><p>${PHONE_DISPLAY}</p></div></section>
  ${quoteBar('rent')}</div>`;
}

const stars = (n) => html`<span class="stars" aria-label="${n} ${T('מתוך 5', 'of 5')}">${[1, 2, 3, 4, 5].map((i) => html`<i class="${i <= n ? 'on' : ''}">★</i>`)}</span>`;
export function reviewsPage() {
  const list = db.approvedReviews();
  const avg = list.length ? (list.reduce((a, r) => a + r.rating, 0) / list.length) : 0;
  return html`<div class="rv">
  <header class="rv-hero wrap"><p class="rt-k">${T('לקוחות ממליצים', 'Customer reviews')}</p>
    <h1>${T('הבית שלהם כבר מריח כמו מלון.', 'Their homes already smell like a hotel.')}</h1>
    ${list.length ? html`<p class="rv-avg">${stars(Math.round(avg))}<b>${avg.toFixed(1)}</b> ${T(`מתוך ${list.length} ביקורות`, `from ${list.length} reviews`)}</p>` : html`<p class="rv-sub">${T('כאן יופיעו החוויות של הלקוחות שלנו. קניתם אצלנו? נשמח לשמוע איך הריח מרגיש אצלכם.', 'Customer experiences will appear here. Bought from us? We would love to hear how it feels at home.')}</p>`}
  </header>
  <div class="wrap">
    ${list.length ? html`<div class="rv-grid">${list.map((r) => html`<figure class="rv-card">${stars(r.rating)}<blockquote>${r.text}</blockquote><figcaption><span class="rv-av" aria-hidden="true">${(r.name || '?').trim()[0]}</span><b>${r.name}</b>${r.city ? html`<small>${r.city}</small>` : ''}</figcaption></figure>`)}</div>` : ''}
    <section class="rv-form-box"><h2>${T('ספרו לנו על החוויה שלכם', 'Tell us about your experience')}</h2>
      <form data-form="review" novalidate class="rv-form">
        <fieldset class="rv-rate"><legend>${T('איך היה?', 'How was it?')}</legend>${[5, 4, 3, 2, 1].map((n) => html`<input type="radio" id="rv${n}" name="rating" value="${n}"><label for="rv${n}" title="${n}">★</label>`)}</fieldset>
        <div class="row2"><div class="field"><label for="rv-name">${T('שם', 'Name')}</label><input class="input" id="rv-name" name="name" maxlength="60" autocomplete="name"></div>
        <div class="field"><label for="rv-city">${T('עיר', 'City')} <small>${T('(רשות)', '(optional)')}</small></label><input class="input" id="rv-city" name="city" maxlength="40"></div></div>
        <div class="field"><label for="rv-text">${T('מה הכי אהבתם?', 'What did you love most?')}</label><textarea class="input" id="rv-text" name="text" rows="4" maxlength="600"></textarea></div>
        <p class="err" id="rv-err" role="alert"></p>
        <button class="btn" type="submit">${T('שליחת ביקורת', 'Send review')}</button>
      </form></section>
  </div></div><div class="block"></div>`;
}

// Checkout: a device without an oil to fill it.
export const needsOil = () => { const ls = db.cartTotals().lines; return ls.some((l) => l.p.cat === 'diffusers') && !ls.some((l) => l.p.cat === 'oils' || l.p.picks || /1l|5x100|kit/.test(l.p.id)); };
export function oilNudge(ctx = 'checkout') {
  const pick = ['oil-king-david', 'oil-hilton', 'oil-white-tea'].map((id) => db.product(id)).filter((p) => p && p.active !== false);
  const kit = db.product('kit-14');
  const sz = (p) => p.sizes.find((x) => x.label === '100 מ"ל') || p.sizes[0];
  return html`<div class="modal-bg on-bg"><div class="oln" role="dialog" aria-modal="true" aria-labelledby="on-t">
    <button class="on-x" data-action="modal-close" aria-label="${t('close')}">×</button>
    <p class="c3-k hk">${ctx === 'add' ? T('✓ המפיץ נוסף לסל', '✓ Added to your bag') : T('רגע לפני שמסיימים', 'One moment')}</p>
    <h2 id="on-t">${T('איזו אווירה מתאימה לכם?', 'Which mood suits you?')}</h2>
    <p class="on-sub">${T('המפיץ מגיע בלי תמצית ריח. בחרו תמצית עכשיו — ותוכלו להפעיל אותו כבר ביום שהחבילה מגיעה. הכי אהובות אצלנו:', 'The diffuser ships without oil. Pick one now and switch it on the day it arrives. Our most-loved:')}</p>
    <div class="on-list">${pick.map((p) => html`<div class="on-it"><button type="button" class="on-img" data-action="qv-open" data-id="${p.id}" aria-label="${L(p.name)}" aria-haspopup="dialog">${media(p)}</button><span class="on-t"><b>${L(p.name)}</b><small>${sz(p).label} · ${m(sz(p).price)}</small></span><button class="on-add" data-action="oil-add" data-id="${p.id}" data-size="${sz(p).label}">${T('הוספה', 'Add')} +</button></div>`)}
      ${kit ? html`<div class="on-it kit"><span class="on-img">${media(kit)}</span><span class="on-t"><b>${T('לא בטוחים איזה ריח?', 'Not sure which scent?')}</b><small>${T('ערכת 14 ריחות', '14-scent kit')} · ${m(minPrice(kit))}</small></span><a class="on-add" href="#/product/${kit.id}" data-action="modal-close">${T('לבחירה', 'Choose')}</a></div>` : ''}</div>
    <button type="button" class="on-more" data-action="all-oils"><span><b>${T('מחפשים ריח אחר?', 'Looking for another scent?')}</b><small>${T(`לכל ${active().filter((p) => p.cat === 'oils' && !p.picks).length} התמציות — מלונות, בשמים, טבע ומתוקים`, 'All our oils — hotels, perfumes, nature and sweet')}</small></span><i aria-hidden="true">${arrow()}</i></button>
    <button class="on-skip" data-action="${ctx === 'add' ? 'oil-later' : 'oil-skip'}">${ctx === 'add' ? T('אולי אחר כך — להמשיך לקנות', 'Maybe later — keep shopping') : T('להמשיך בלי תמצית', 'Continue without oil')}</button>
  </div></div>`;
}

// After adding a custom glass print: the photo still has to reach us (no upload server yet).
export function glassFileNote() {
  return html`<div class="modal-bg on-bg"><div class="oln gfn" role="dialog" aria-modal="true" aria-labelledby="gfn-t">
    <button class="on-x" data-action="modal-close" aria-label="${t('close')}">×</button>
    <p class="c3-k hk">${T('✓ נוסף לסל', '✓ Added to your bag')}</p><h2 id="gfn-t">${T('עוד צעד קטן — שלחו לנו את התמונה', 'One more step — send us the photo')}</h2>
    <p class="on-sub">${T('כדי שנתחיל לעבוד על ההדפסה, שלחו את הקובץ בוואטסאפ. בטלפון הוא יצורף לבד.', 'Send the file on WhatsApp so we can start. On a phone it attaches automatically.')}</p>
    <button class="btn block gold" type="button" data-action="gl-share">${T('שליחת התמונה בוואטסאפ', 'Send the photo on WhatsApp')}</button>
    <button class="on-skip" data-action="oil-later">${T('אשלח אחר כך — להמשך הקנייה', 'Later — keep shopping')}</button></div></div>`;
}

// The "added to bag" sheet, in the owner's mockup: the best-value upgrade on a dark card (a set that holds what was
// just added, the device's bundle, a bigger bottle or a bigger print), three things that complete it, then checkout.
const shortN = (x) => { const n = L(x.short || x.name); if (x.cat === 'home') return n.split(' — ')[0]; if (x.cat !== 'hair') return n; const a = n.split(' — '); return a.length > 1 ? a[1] : n.replace(/\s+[A-Za-zÀ-ÿ'’][A-Za-zÀ-ÿ'’ ]+$/, '') || n; };
const pr = (x, label) => db.priceOf(x, label);
const wsUser = () => db.me()?.role === 'wholesale';
const fmtX = (r) => (Math.round(r * 10) / 10).toString();
export function dealFor(p, size) {
  const he2 = he();
  if (p.cat === 'hair') {
    const mine = p.setItems || [p.id];
    const sets = active().filter((x) => x.setItems && x.id !== p.id && x.setItems.length > mine.length && mine.every((i2) => x.setItems.includes(i2)) && buyable(x) && clubOf(x));
    sets.sort((a, b) => Math.abs(a.setItems.length - 3) - Math.abs(b.setItems.length - 3) || a.setItems.length - b.setItems.length);
    const x = sets[0]; if (!x) return realDeal(p);
    const now = pr(x, x.sizes[0].label); const parts = L(x.name).split(' — ');
    return { x, size: x.sizes[0].label, swap: true, now, was: wsUser() ? 0 : x.was, save: wsUser() ? 0 : x.was - now,
      title: x.setItems.length >= 3 ? T('שגרת טיפוח מושלמת', 'The complete routine') : T('הזוג המשלים', 'The perfect pair'), sub: parts[1] || L(x.name), kick: (parts[0] || '').replace(/^ערכת\s*/, ''), cta: T('שדרוג למארז המלא', 'Upgrade to the full set') };
  }
  if (p.cat === 'diffusers') {
    const b = active().find((x) => x.cat === 'bundles' && x.device === p.id && x.sizes[0]?.price > 0);
    const b0 = b || active().find((x) => x.cat === 'bundles' && x.device === p.id);
    if (!b && b0) return { x: b0, size: b0.sizes[0].label, go: true, now: 0, was: 0, save: 0, title: T('מכשיר ותמציות במארז אחד', 'Device and oils in one bundle'), sub: `${L(p.short || p.name)} + ${T('תמציות לבחירה', 'oils of your choice')}`, kick: '', cta: T('למארז המשתלם', 'See the bundle') };
    if (!b) return realDeal(p);
    const now = pr(b, b.sizes[0].label); const oil = db.product('oil-king-david'); const sep = pr(p, p.sizes[0].label) + (oil ? pr(oil, '1 ליטר') : 0);
    const was = wsUser() ? 0 : (b.was || sep); if (!(was > now) && !wsUser() && !clubOf(b)) return realDeal(p);
    return { x: b, size: b.sizes[0].label, go: true, now, was, save: was ? was - now : 0, title: T('מכשיר ותמצית במארז אחד', 'Device and oil in one bundle'), sub: `${L(p.short || p.name)} + ${T('תמצית 1 ליטר לבחירה', '1 L oil of your choice')}`, kick: '', cta: T('שדרוג למארז', 'Upgrade to the bundle') };
  }
  // A bigger bottle (oils) or a bigger print (glass): the next size up, with the honest gain — no invented "was" price.
  const up = (list, key) => { const k = list.findIndex((z) => z.label === size); return k >= 0 && k < list.length - 1 ? [list[k], list[k + 1]] : null; };
  if ((p.cat === 'oils' && !p.picks) || p.cat === 'glass' || p.cat === 'custom') {
    const cur0 = p.sizes.find((z) => z.label === size); if (!cur0) return realDeal(p);
    const list = p.sizes.filter((z) => z.price > 0 && !wsGate(p, z) && (p.cat === 'oils' || z.shape === cur0.shape));
    const pair = up(list); if (!pair) return realDeal(p); const [a, b2] = pair; const pa = pr(p, a.label), pb = pr(p, b2.label);
    if (p.cat === 'oils') {
      const r = ml(b2.label) / ml(a.label); const per = Math.round((1 - (pb / ml(b2.label)) / (pa / ml(a.label))) * 100);
      return { x: p, size: b2.label, swap: true, now: pb, was: 0, save: 0, extra: pb - pa, pct: per > 0 ? per : 0, img: b2.bottle || '',
        title: T(`שדרוג ל־${b2.label}`, `Upgrade to ${b2.label}`), sub: T(`פי ${fmtX(r)} יותר מאותו ריח${per > 0 ? ` · ${per}% פחות לכל מ"ל` : ''}`, `${fmtX(r)}× more of the same scent`), kick: L(p.name), cta: T('שדרוג לבקבוק הגדול', 'Upgrade to the bigger bottle') };
    }
    const area = (z) => { const n = String(z.dim).match(/(\d+)\s*×\s*(\d+)/); return n ? +n[1] * +n[2] : 0; };
    const g = area(a) ? Math.round((area(b2) / area(a) - 1) * 100) : 0;
    return { x: p, size: b2.label, swap: true, now: pb, was: 0, save: 0, extra: pb - pa,
      title: T(`שדרוג ל־${b2.dim || b2.label}`, `Upgrade to ${b2.dim}`), sub: p.cat === 'custom' ? T(`תמונה גדולה ב־${g}% על הקיר — נוכחות של גלריה`, `${g}% more picture on the wall`) : T(`תמונה גדולה ב־${g}% על הקיר — אותו עיצוב, נוכחות של גלריה`, `${g}% more picture on the wall`), kick: L(p.name), cta: T('שדרוג למידה הגדולה', 'Upgrade the size') };
  }
  return realDeal(p);
}
// A matching item that is really on sale (its own catalogue "was" price) — never a made-up discount.
const DEAL_FIRST = { bundles: ['bundle-5x100', 'kit-14'], oils: ['bundle-5x100', 'kit-14'], diffusers: ['kit-14', 'bundle-5x100'] };
function realDeal(p) {
  const cart = db.cart(); const seen = new Set();
  const list = [...(DEAL_FIRST[p.cat] || []).map((id) => db.product(id)), ...complements(p, 12), ...active().filter((x) => x.cat === (p.cat === 'custom' ? 'glass' : p.cat))];
  const x = list.find((y) => { if (!y || seen.has(y.id)) return false; seen.add(y.id); return y.id !== p.id && !(p.setItems || []).includes(y.id) && !(y.setItems && p.setItems && y.setItems.every((i2) => p.setItems.includes(i2))) && !y.addon && y.active !== false && buyable(y) && y.sizes[0]?.price > 0 && y.was > y.sizes[0].price && !cart.some((l) => l.pid === y.id); });
  if (!x) return null;
  const size = x.sizes[0].label; const now = pr(x, size); const ws = wsUser();
  const was = ws ? 0 : x.was; const direct = isDirect(x);
  return { x, size, add: direct, nav: !direct, now, was, save: was > now ? was - now : 0,
    title: T('משלים במחיר מועדון', 'A matching item at club price'), sub: /\d/.test(size) && !shortN(x).includes(size) ? `${shortN(x)} · ${size}` : shortN(x), kick: '', cta: direct ? (db.isMember() ? T('הוספה במחיר מועדון', 'Add at the club price') : T('הוספה לסל', 'Add to bag')) : T('לבחירה', 'Choose') };
}
// A deal on a sale item is a club deal: members see the saving; guests see the price members pay.
function clubDeal(d) {
  if (!d?.x || d.x.id === undefined) return d;
  const c = d.size === d.x.sizes[0]?.label ? clubOf(d.x) : 0; if (!c) return d;
  if (db.isMember()) return { ...d, club: c, mem: true };
  return { ...d, was: 0, save: 0, club: c };
}
// Three things that complete what was just added — same line, the right oils, glass that goes with glass.
export function upCards(p, deal) {
  const out = []; const seen = new Set([p.id, deal?.x?.id]); const cart = db.cart();
  const push = (x, addon) => { if (!x || seen.has(x.id) || x.active === false || (x.addon && !addon) || !buyable(x) || cart.some((l) => l.pid === x.id)) return; seen.add(x.id); out.push(x); };
  const best = (f) => active().filter(f).sort((a, b) => (POP[b.id] || 0) - (POP[a.id] || 0));
  const OILS = ['oil-king-david', 'oil-white-tea', 'oil-hilton', 'oil-luxury-hotel', 'oil-queen-of-sheba'];
  if (p.cat === 'hair') { (p.related || []).forEach((id) => push(db.product(id))); best((x) => x.cat === 'hair' && x.sub === p.sub).forEach((x) => push(x)); }
  else if (p.cat === 'diffusers' || p.cat === 'bundles') { OILS.forEach((id) => out.length < 2 && push(db.product(id))); push(db.product('kit-14')); }
  else if (p.cat === 'oils' && p.picks) OILS.forEach((id) => push(db.product(id)));
  else if (p.cat === 'oils') { best((x) => x.cat === 'oils' && !x.picks && x.sub === p.sub).slice(0, 4).forEach((x) => out.length < 1 && push(x)); push(db.product('kit-14')); push(db.product('say-100')); OILS.forEach((id) => push(db.product(id))); }
  else if (p.cat === 'glass' || p.cat === 'custom') { push(db.product('glass-hangers'), true); best((x) => x.cat === 'glass' && x.sub === p.sub).forEach((x) => push(x)); best((x) => x.cat === 'glass').forEach((x) => push(x)); }
  else if (p.cat === 'home') best((x) => x.cat === 'home' && x.sub === p.sub).forEach((x) => push(x));
  else complements(p, 6).forEach((x) => push(x));
  return out.slice(0, 3);
}
const POP = { 'oil-king-david': 9, 'oil-hilton': 8, 'oil-white-tea': 8, 'oil-luxury-hotel': 7, 'oil-queen-of-sheba': 6, 'kit-14': 9, 'say-100': 8, 'say-150': 9 };
const UP_T = {
  hair: [['שדרגו את חוויית הטיפוח וחסכו יותר', 'Upgrade your routine and save more'], ['אולי תרצו להשלים את הטיפוח?', 'Complete the routine?']],
  diffusers: [['השלימו את חוויית הריח וחסכו יותר', 'Complete the scent experience and save'], ['איזו אווירה מתאימה לכם?', 'Which mood suits you?']],
  bundles: [['השלימו את חוויית הריח', 'Complete the scent experience'], ['איזו אווירה מתאימה לכם?', 'Which mood suits you?']],
  oils: [['יותר ריח, פחות לכל מ"ל', 'More scent, less per ml'], ['אולי תרצו להשלים את חוויית הריח?', 'Complete the scent experience?']],
  glass: [['השלימו את המראה על הקיר', 'Complete the look on your wall'], ['אולי תרצו להשלים את הקיר?', 'Complete the wall?']],
  custom: [['השלימו את המראה על הקיר', 'Complete the look on your wall'], ['אולי תרצו להשלים את הקיר?', 'Complete the wall?']],
  home: [['השלימו את הניקיון בבית', 'Complete the clean'], ['אולי תרצו להשלים את הניקיון?', 'Complete the clean?']],
};
const cartSvg = () => raw('<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h2.2l2.1 10.2a1.5 1.5 0 001.5 1.2h8.6a1.5 1.5 0 001.5-1.1L21 8H6.1"/><circle cx="9.5" cy="19.5" r="1.3"/><circle cx="17" cy="19.5" r="1.3"/></svg>');
const s100 = (x) => (x.cat === 'oils' && !x.picks ? x.sizes.find((z) => ml(z.label) === 100 && z.price > 0) : null);
// A compact product card (three in a row): in the added-to-cart sheet (ctx = what was just added) and on the product page (no ctx).
function upCard(x, i, ctx = null) {
  const z = s100(x); const p = ctx?.p; const swap = p && p.cat === 'hair' && x.setItems?.includes(p.id) && isDirect(x);
  const ws = wsUser(); const price = z ? pr(x, z.label) : minPrice(x, ws); const many = !z && priced(x).length > 1;
  const club = !ws && !z && !many ? clubOf(x) : 0; const was = club && db.isMember() ? x.was : 0;
  const close = ctx ? raw('data-action="modal-close"') : '';
  const btn = swap ? html`<button class="up-b" type="button" data-action="up-swap" data-from="${p.id}" data-fsize="${ctx.size}" data-fopt="${ctx.opt}" data-to="${x.id}" data-size="${x.sizes[0].label}">${T('שדרוג', 'Upgrade')} <span aria-hidden="true">${arrow()}</span></button>`
    : z ? html`<button class="up-b" type="button" data-action="qv-open" data-id="${x.id}" aria-haspopup="dialog">${T('לבחירה', 'Choose')} <span aria-hidden="true">${arrow()}</span></button>`
    : isDirect(x) || x.id === 'glass-hangers' ? html`<button class="up-b" type="button" data-action="added-add" data-id="${x.id}" data-size="">+ ${T('הוספה', 'Add')}</button>`
    : quickable(x) ? html`<button class="up-b" type="button" data-action="qb-open" data-id="${x.id}" aria-haspopup="dialog">${T('לבחירה', 'Choose')} <span aria-hidden="true">${arrow()}</span></button>`
    : html`<a class="up-b" href="#/product/${x.id}" ${close}>${T('לבחירה', 'Choose')} <span aria-hidden="true">${arrow()}</span></a>`;
  const sub = z ? z.label : x.cat === 'home' && L(x.name).includes(' — ') ? L(x.name).split(' — ')[1] : x.id === 'glass-hangers' ? T('בצבע שחור', 'In black') : '';
  const pic = z ? html`<button type="button" class="up-ci" data-action="qv-open" data-id="${x.id}" aria-label="${L(x.name)}" aria-haspopup="dialog">${media(x)}</button>`
    : ctx ? html`<span class="up-ci">${media(x)}</span>` : html`<a class="up-ci" href="#/product/${x.id}" aria-label="${L(x.name)}">${media(x)}</a>`;
  return html`<div class="up-c ${i ? '' : 'rec'}">${i ? '' : html`<i class="up-rib">${T('מומלץ', 'Top pick')}</i>`}${pic}<small class="up-ck">${isOil(x) ? oilKick(x) : cardKicker(x)}</small><b class="up-cn">${shortN(x)}</b><small class="up-cs">${sub}</small><span class="up-cp">${many ? T('מ־', 'from ') : ''}${m(price)}${was ? html` <s class="up-cw">${m(was)}</s>` : ''}</span>${club ? clubMark(x, x.sizes[0], 'up-cc') : ''}${btn}</div>`;
}
// The product page's "goes well with": the same three picks as the sheet, no sideways scrolling.
function pageComps(p) {
  const out = upCards(p, null);
  if (out.length < 3) complements(p, 10).forEach((x) => { if (out.length < 3 && x.id !== p.id && !out.some((y) => y.id === x.id) && buyable(x)) out.push(x); });
  return out.slice(0, 3);
}
export function addedModal(p, size = p.sizes[0]?.label, opt = '') {
  const deal = clubDeal(dealFor(p, size)); const cards = upCards(p, deal);
  const tt = UP_T[p.cat] || UP_T.diffusers; const noOil = p.cat === 'diffusers' && needsOil();
  // Escaped: sizes such as 250 מ"ל carry a quote mark, which used to cut the attribute short (the old line then stayed in the bag).
  const from = () => `data-from="${esc(p.id)}" data-fsize="${esc(size)}" data-fopt="${esc(opt)}"`;
  const card = (x, i) => upCard(x, i, { p, size, opt });
  const dimg = deal ? (deal.img ? html`<img src="${small(deal.img)}" alt="" loading="lazy">` : media(deal.x)) : '';
  return html`<div class="modal-bg on-bg"><div class="oln up up-${p.cat}" role="dialog" aria-modal="true" aria-labelledby="up-t" aria-describedby="up-ok">
    <div class="up-top"><p class="up-ok" id="up-ok"><span aria-hidden="true">✓</span> ${T('המוצר נוסף לסל בהצלחה', 'Added to your bag')}</p><button class="up-x" data-action="modal-close" aria-label="${t('close')}">×</button></div>
    <img class="up-logo" src="assets/img/logo-wide.webp" alt="SAY Boutique" width="923" height="350">
    <h2 class="up-t" id="up-t"><span>${T('רגע לפני שממשיכים...', 'One moment before you go...')}</span></h2>
    <p class="up-st">${noOil ? T('המפיץ מגיע בלי תמצית — שדרגו למארז וחסכו, או בחרו ריח', 'The diffuser ships without oil — upgrade and save, or pick a scent') : T(...tt[0])}</p>
    ${deal ? html`<div class="up-deal">
      <span class="up-di">${dimg}</span>
      <div class="up-dt"><em class="up-badge"><span aria-hidden="true">★</span> ${T('הבחירה המשתלמת ביותר', 'The best value')}</em>
        <b class="up-dh">${deal.title}</b><small class="up-ds">${deal.sub}</small>
        <div class="up-dp">${deal.now > 0 ? html`<span class="up-now">${m(deal.now)}</span>` : html`<span class="up-now up-ask">${T('מחיר מיוחד במארז', 'Special bundle price')}</span>`}<span class="up-dw">${deal.club ? (deal.mem ? html`<i class="up-club on">${crown()}${T('מחיר מועדון', 'Club price')}</i>` : html`<i class="up-club">${crown()}${T('חברי מועדון', 'Members')} ${m(deal.club)}</i>`) : ''}${deal.was ? html`<s>${m(deal.was)}</s>` : ''}${deal.save > 0 ? html`<i class="up-save">${T('חיסכון', 'Save')} ${m(deal.save)}</i>` : deal.extra > 0 ? html`<i class="up-save">${T('רק', 'only')} +${m(deal.extra)}</i>` : ''}</span></div></div>
      ${deal.add ? html`<button class="up-go" type="button" data-action="added-add" data-id="${deal.x.id}" data-size="${deal.size}">${deal.cta} <span aria-hidden="true">${arrow()}</span></button>`
        : deal.nav ? html`<a class="up-go" href="#/product/${deal.x.id}" data-action="modal-close">${deal.cta} <span aria-hidden="true">${arrow()}</span></a>`
        : deal.go ? html`<button class="up-go" type="button" data-action="up-go" ${raw(from())} data-to="${deal.x.id}">${deal.cta} <span aria-hidden="true">${arrow()}</span></button>`
        : html`<button class="up-go" type="button" data-action="up-swap" ${raw(from())} data-to="${deal.x.id}" data-size="${deal.size}" data-opt="${deal.x.id === p.id ? opt : ''}">${deal.cta} <span aria-hidden="true">${arrow()}</span></button>`}
    </div>` : ''}
    ${cards.length ? html`<p class="up-h"><span>${T(...tt[1])}</span></p><div class="up-cards n${cards.length}">${cards.map(card)}</div>` : ''}
    ${['diffusers', 'bundles', 'oils'].includes(p.cat) ? allRow() : ''}
    <button class="up-cart" type="button" data-action="added-cart">${cartSvg()}<span>${T('מעבר לסל ולתשלום', 'Go to bag & checkout')}</span></button>
    <button class="up-skip" type="button" data-action="modal-close">${T('המשך קנייה', 'Keep shopping')}</button>
  </div></div>`;
}

export const WA_SVG = '<svg viewBox="0 0 32 32" aria-hidden="true" fill="currentColor"><path d="M16 3a13 13 0 00-11.2 19.6L3 29l6.6-1.7A13 13 0 1016 3zm0 23.6a10.6 10.6 0 01-5.4-1.5l-.4-.2-3.9 1 1-3.8-.2-.4A10.6 10.6 0 1116 26.6zm5.8-7.9c-.3-.2-1.9-.9-2.2-1s-.5-.2-.7.2-.8 1-1 1.2-.4.2-.7 0a8.7 8.7 0 01-4.3-3.8c-.3-.5.3-.5.9-1.6.1-.2 0-.4 0-.5l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6a1.2 1.2 0 00-.9.4 3.6 3.6 0 00-1.1 2.7 6.3 6.3 0 001.3 3.3 14.4 14.4 0 005.5 4.9c2 .9 2.9 1 3.9.8a3.3 3.3 0 002.2-1.5 2.7 2.7 0 00.2-1.5c-.1-.1-.3-.2-.6-.3z"/></svg>';
// ---------- Business quote (rental / wholesale) ----------
// Devices as square tiles that open a short product window (photos, specs, colour, quantity); wholesale scents in rows
// (5-litre containers only). Everything picked gathers in a quote that goes out as one WhatsApp message — no prices invented.
const QT_KEY = { rent: 'say9_qt_rent', ws: 'say9_qt_ws' };
export function qtGet(kind) { try { const l = JSON.parse(localStorage.getItem(QT_KEY[kind]) || '[]'); return Array.isArray(l) ? l.filter((i) => i && db.product(i.pid) && i.qty > 0).slice(0, 80) : []; } catch { return []; } }
export function qtSet(kind, list) { try { localStorage.setItem(QT_KEY[kind], JSON.stringify(list.slice(0, 80))); } catch {} }
export function qtAdd(kind, it, set = false) {
  const l = qtGet(kind); const ex = l.find((x) => x.k === it.k && x.pid === it.pid && (x.opt || '') === (it.opt || ''));
  if (ex) ex.qty = Math.min(99, set ? it.qty : ex.qty + it.qty); else l.push({ k: it.k, pid: it.pid, opt: it.opt || '', qty: Math.min(99, it.qty) });
  qtSet(kind, l); return l;
}
const QT_DEV = { rent: ['say-400', 'say-300', 'say-ads', 'say-150', 'say-100', 'say-style', 'say-fresh', 'say-room-office'], ws: ['say-400', 'say-300', 'say-ads', 'say-150', 'say-100', 'say-style', 'say-fresh', 'say-room-office', 'say-mini', 'say-car'] };
const qtDevices = (kind) => QT_DEV[kind].map((id) => db.product(id)).filter((p) => p && p.active !== false);
const areaOf = (p) => { const a = String(p.sub || '').split(/\s[–-]\s/)[1] || ''; if (he() || !a) return a; const m = a.match(/(עד|מעל)\s*(\d+)/); return m ? `${m[1] === 'עד' ? 'Up to' : 'Over'} ${m[2]} m²` : ''; };
const absUrl = (src) => { try { return new URL(src, location.href).href; } catch { return src; } };
export function quoteDevices(kind) {
  const l = qtGet(kind); const n = (p) => l.filter((i) => i.k === 'dev' && i.pid === p.id).reduce((a, i) => a + i.qty, 0);
  const devs = qtDevices(kind);
  return html`<div class="qd-grid${devs.length % 5 ? ' c4' : ''}">${devs.map((p) => html`<button type="button" class="qd" data-action="qt-open" data-pid="${p.id}" aria-haspopup="dialog">
    <span class="qd-im">${media(p)}<em class="qd-n" ${raw(n(p) ? '' : 'hidden')}>×${n(p)}</em></span><b>${L(p.name)}</b><small>${areaOf(p) || subName(p.sub || '')}</small><i class="qd-plus" aria-hidden="true">+</i></button>`)}</div>`;
}
export function quoteOils() {
  const all = allScents(); const l = qtGet('ws');
  return html`<div class="qo-box"><label class="ao-s qo-s"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><input class="ao-q" type="search" data-input="qo-q" placeholder="${T(`חיפוש בין ${all.length} הריחות…`, `Search ${all.length} scents…`)}" aria-label="${T('חיפוש תמצית', 'Search scents')}" autocomplete="off"></label>
    <ul class="qo-list${all.length > 12 ? ' clip' : ''}">${all.map((p) => { const it = l.find((i) => i.k === 'oil' && i.pid === p.id); const q = it ? it.qty : 1; return html`<li class="qo ${it ? 'in' : ''}" data-pid="${p.id}" data-n="${q}">
      <span class="qo-im"><img src="${small(p.img)}" alt="" loading="lazy" width="96" height="96"></span><span class="qo-t"><b>${shortN(p)}</b><small>${p.sub ? subName(p.sub) : ''}</small></span>
      <span class="qo-step"><button type="button" data-action="qo-step" data-d="-1" aria-label="${T('פחות', 'Less')}">−</button><label class="qo-l"><input class="qo-in" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="3" value="${q * 5}" data-input="qo-n" aria-label="${T('ליטרים', 'Litres')} — ${shortN(p)}"><span>${T('ליטר', 'L')}</span></label><button type="button" data-action="qo-step" data-d="1" aria-label="${T('עוד', 'More')}">+</button></span>
      <button type="button" class="qo-add" data-action="qo-add" aria-label="${T('הוספה להצעה', 'Add to quote')} — ${shortN(p)}">${it ? T('✓ בהצעה', '✓ Added') : T('+ הוספה', '+ Add')}</button></li>`; })}</ul>
    ${all.length > 12 ? html`<button type="button" class="qo-more" data-action="qo-all">${T(`הצגת כל ${all.length} הריחות`, `Show all ${all.length} scents`)} <span aria-hidden="true">↓</span></button>` : ''}
    <div class="qo-none" hidden><p>${T('לא מצאנו ריח בשם הזה — כתבו לנו אותו ונמצא התאמה.', 'No scent by that name — write it to us and we will find a match.')}</p>${matchBox('qo')}</div></div>`;
}
export function quoteBarIn(kind) {
  const l = qtGet(kind); const dev = l.filter((i) => i.k === 'dev').reduce((a, i) => a + i.qty, 0); const oil = l.filter((i) => i.k === 'oil');
  const parts = [dev ? T(`${dev} ${dev === 1 ? 'מכשיר' : 'מכשירים'}`, `${dev} device${dev === 1 ? '' : 's'}`) : '', oil.length ? T(`${oil.length} ${oil.length === 1 ? 'ריח' : 'ריחות'} · ${oil.reduce((a, i) => a + i.qty * 5, 0)} ליטר`, `${oil.length} scent${oil.length === 1 ? '' : 's'} · ${oil.reduce((a, i) => a + i.qty * 5, 0)} L`) : ''].filter(Boolean);
  return html`<button type="button" class="qt-go" data-action="qt-sheet"><span class="qt-c">${l.length}</span><span class="qt-t"><b>${T('הצעת המחיר שלי', 'My quote')}</b><small>${parts.join(' · ')}</small></span><em>${T('לקבלת הצעה', 'Get a quote')} <span aria-hidden="true">${arrow()}</span></em></button>`;
}
const quoteBar = (kind) => html`<div id="qt-bar" class="qt-bar" ${raw(qtGet(kind).length ? '' : 'hidden')}>${quoteBarIn(kind)}</div>`;
export function quoteModal(pid, kind) {
  const p = db.product(pid); if (!p) return '';
  const cmap = colourMap(p);
  const pics = [...new Set([p.pack, p.img, ...(p.gallery || [])].filter(Boolean))];
  const pcol = (g) => (cmap ? cmap.col(g) : ''); const phide = () => false;
  const lead = ((he() || !p.desc?.en ? p.desc?.he : p.desc.en) || '').split('\n')[0].split('. ')[0];
  const col = p.options?.find((o) => o.name?.he === 'צבע');
  const many = pics.filter((g) => !phide(g)).length > 1;
  return html`<div class="modal-bg on-bg"><div class="oln up qm" role="dialog" aria-modal="true" aria-labelledby="qm-t" data-pid="${p.id}">
    <div class="up-top"><p class="up-ok qm-k">${kind === 'rent' ? T('מסלול השכרה לעסקים', 'Business rental plan') : T('סיטונאות לעסקים', 'Wholesale for business')}</p><button class="up-x" data-action="modal-close" aria-label="${t('close')}">×</button></div>
    <div class="qm-grid">
      <div class="qm-media">
        <div class="qm-stage"><div class="qm-gal" tabindex="0" aria-label="${T('תמונות', 'Photos')}">${pics.map((src, i) => html`<figure class="qm-s" data-i="${i}" data-col="${pcol(src)}" data-ang="${cmap ? cmap.ang(src) : ''}" ${raw(phide(src) ? 'hidden' : '')}><img src="${small(src)}" alt="${L(p.name)}" ${raw(i ? 'loading="lazy"' : '')} width="600" height="600"></figure>`)}</div>
          ${many ? html`<button type="button" class="qm-arr prev" data-action="qm-step" data-d="-1" aria-label="${T('התמונה הקודמת', 'Previous image')}">${svgI('<path d="M9 6l6 6-6 6"/>')}</button><button type="button" class="qm-arr next" data-action="qm-step" data-d="1" aria-label="${T('התמונה הבאה', 'Next image')}">${svgI('<path d="M15 6l-6 6 6 6"/>')}</button>` : ''}</div>
        ${many ? html`<div class="qm-ths" role="group" aria-label="${T('תמונות', 'Photos')}">${pics.map((src, i) => html`<button type="button" data-action="qm-th" data-i="${i}" aria-pressed="${i === 0}" ${raw(phide(src) ? 'hidden' : '')} aria-label="${T('תמונה', 'Image')} ${i + 1}"><img src="${small(src)}" alt="" loading="lazy" width="90" height="90"></button>`)}</div>` : ''}
      </div>
      <div class="qm-info">
        <h2 class="qm-t" id="qm-t">${L(p.name)}</h2>
        ${areaOf(p) ? html`<p class="qm-area">${he() ? html`${subName(p.sub)} · <b>${areaOf(p)}</b>` : subName(p.sub)}</p>` : ''}
        ${lead ? html`<p class="qm-lead">${lead.replace(/\.$/, '')}.</p>` : ''}
        ${p.specs?.length ? html`<table class="spec-tbl qm-spec"><tbody>${p.specs.slice(0, 5).map(([k, v]) => html`<tr><th scope="row">${k}</th><td>${v}</td></tr>`)}</tbody></table>` : ''}
        ${col ? html`<fieldset class="qm-col"><legend>${T('צבע', 'Colour')}</legend>${col.values.map((v, i) => html`<label><input type="radio" name="qm-c" value="${v.he}" data-input="qm-c" ${raw(i ? '' : 'checked')}><span><i class="sw ${swatch(v.he)}" aria-hidden="true"></i>${L(v)}</span></label>`)}</fieldset>` : ''}
        <div class="qm-row"><span class="qm-l">${T('כמות', 'Quantity')}</span><span class="qo-step qm-step"><button type="button" data-action="qm-step-n" data-d="-1" aria-label="${T('פחות', 'Less')}">−</button><input id="qm-n" class="qm-in" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="2" value="1" data-n="1" data-input="qm-n" aria-label="${T('כמות', 'Quantity')}"><button type="button" data-action="qm-step-n" data-d="1" aria-label="${T('עוד', 'More')}">+</button></span></div>
        <button class="up-go qm-add" type="button" data-action="qt-add" data-pid="${p.id}">${T('הוספה להצעת מחיר', 'Add to quote')} <span aria-hidden="true">${arrow()}</span></button>
        <p class="qm-done" role="status" hidden><b>✓ ${T('נוסף להצעת המחיר', 'Added to your quote')}</b><span><button type="button" data-action="modal-close">${T('המשך בחירה', 'Keep choosing')}</button><button type="button" data-action="qt-sheet">${T('לצפייה בהצעה', 'View the quote')}</button></span></p>
        <a class="up-skip" href="#/product/${p.id}" data-action="modal-close">${T('לעמוד המוצר המלא', 'Full product page')}</a>
      </div>
    </div>
  </div></div>`;
}
export function quoteLines(kind) {
  const l = qtGet(kind);
  return html`${l.map((i, n) => { const p = db.product(i.pid); return html`<li class="ql"><span class="ql-im"><img src="${small(p.img)}" alt="" loading="lazy" width="96" height="96"></span>
    <span class="ql-t"><b>${i.k === 'oil' ? `${T('תמצית', 'Oil')} ${shortN(p)}` : L(p.name)}</b><small>${i.k === 'oil' ? T(`${i.qty} × 5 ליטר`, `${i.qty} × 5 L`) : i.opt || areaOf(p)}</small></span>
    <span class="qo-step"><button type="button" data-action="ql-step" data-i="${n}" data-d="-1" aria-label="${T('פחות', 'Less')}">−</button><label class="qo-l"><input class="ql-in" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="3" value="${i.k === 'oil' ? i.qty * 5 : i.qty}" data-input="ql-n" data-i="${n}" aria-label="${T('כמות', 'Quantity')} — ${L(p.name)}">${i.k === 'oil' ? html`<span>${T('ל׳', 'L')}</span>` : ''}</label><button type="button" data-action="ql-step" data-i="${n}" data-d="1" aria-label="${T('עוד', 'More')}">+</button></span>
    <button type="button" class="ql-x" data-action="ql-rm" data-i="${n}" aria-label="${T('הסרה', 'Remove')} — ${L(p.name)}">×</button></li>`; })}`;
}
export function quoteSheet(kind) {
  return html`<div class="modal-bg on-bg"><div class="oln up qs-sheet" role="dialog" aria-modal="true" aria-labelledby="qsh-t">
    <div class="up-top"><p class="up-ok">${T('כמעט שם', 'Almost there')}</p><button class="up-x" data-action="modal-close" aria-label="${t('close')}">×</button></div>
    <img class="up-logo" src="assets/img/logo-wide.webp" alt="SAY Boutique" width="923" height="350">
    <h2 class="lx-t" id="qsh-t">${T('הצעת המחיר שלי', 'My quote')}</h2>
    <p class="ska-s">${kind === 'rent' ? T('מסלול השכרה חודשי: מכשיר, ריח חדש כל חודש ותחזוקה מלאה. בדקו את הכמויות ושלחו — נחזור אליכם עם הצעה מסודרת.', 'Monthly rental: device, a new scent every month and full maintenance. Check the quantities and send — we will reply with a proper offer.') : T('מחירי סיטונאות לעסקים. תמציות מ־5 ליטר ומעלה. בדקו את הכמויות ושלחו — נחזור אליכם עם הצעה מסודרת.', 'Wholesale prices for business. Oils from 5 L. Check the quantities and send — we will reply with a proper offer.')}</p>
    <ul class="ql-list" id="ql">${quoteLines(kind)}</ul>
    <form class="qf" data-form="quote" data-kind="${kind}" novalidate>
      <div class="row2"><div class="field"><label for="qf-b">${T('שם העסק', 'Business name')} <em class="opt">${T('רשות', 'optional')}</em></label><input class="input" id="qf-b" name="biz" maxlength="80" autocomplete="organization"></div>
      <div class="field"><label for="qf-c">${t('city')} <em class="opt">${T('רשות', 'optional')}</em></label><input class="input" id="qf-c" name="city" maxlength="60" autocomplete="address-level2"></div></div>
      <div class="field"><label for="qf-n">${T('הערות', 'Notes')} <em class="opt">${T('רשות', 'optional')}</em></label><input class="input" id="qf-n" name="note" maxlength="300" placeholder="${T('גודל החלל, מועד מבוקש…', 'Space size, preferred date…')}"></div>
      <button class="btn wa-btn wa-gold block" type="submit">${raw(WA_SVG)}<span>${T('שליחת בקשה להצעת מחיר', 'Send quote request')}</span></button>
      <p class="qf-fine">${T('ההודעה נפתחת בוואטסאפ עם כל הפרטים — אתם רק לוחצים שליחה.', 'The message opens in WhatsApp with every detail — you just tap send.')}</p>
    </form>
  </div></div>`;
}
export function quoteText(kind, d) {
  const l = qtGet(kind); const heb = he();
  const lines = l.map((i, n) => { const p = db.product(i.pid);
    return i.k === 'oil' ? `${n + 1}. ${heb ? 'תמצית' : 'Oil'} ${p.name.he} — ${i.qty * 5} ${heb ? 'ליטר' : 'L'} (${i.qty} × 5 ${heb ? 'ליטר' : 'L'})`
      : `${n + 1}. ${p.name.he}${i.opt ? ` · ${i.opt}` : ''} × ${i.qty}\n   ${heb ? 'תמונה' : 'Photo'}: ${absUrl(p.options?.[0]?.values?.find((v) => v.he === i.opt)?.imgs?.[0] || p.pack || p.img)}`; });
  const head = heb ? `היי, אני מעוניין/ת לקבל הצעת מחיר עבור ההזמנה שבחרתי (${kind === 'rent' ? 'מסלול השכרה חודשי' : 'סיטונאות'}):` : `Hi, I would like a quote for the order I picked (${kind === 'rent' ? 'monthly rental' : 'wholesale'}):`;
  const extra = [d.biz ? `${heb ? 'שם העסק' : 'Business'}: ${d.biz}` : '', d.city ? `${heb ? 'עיר' : 'City'}: ${d.city}` : '', d.note ? `${heb ? 'הערות' : 'Notes'}: ${d.note}` : ''].filter(Boolean);
  return [head, '', ...lines, ...(extra.length ? ['', ...extra] : [])].join('\n');
}
// Every scent, one tap away: the entry row (three little bottles and the count) and the window itself —
// photos in a grid, a small search, worlds as chips, add the 100 ml straight from the window.
const allScents = () => active().filter((x) => x.cat === 'oils' && !x.picks && buyable(x)).sort((a, b) => (POP[b.id] || 0) - (POP[a.id] || 0));
function allRow() {
  const all = allScents(); if (!all.length) return '';
  return html`<button type="button" class="up-all" data-action="all-oils"><span class="ua-th" aria-hidden="true">${all.slice(0, 3).map((x) => html`<img src="${small(x.img)}" alt="" loading="lazy" width="48" height="48">`)}</span>
    <span class="ua-t"><b>${T(`לכל ${all.length} התמציות`, `All ${all.length} scents`)}</b><small>${T('עם תמונות וחיפוש — מלונות, בשמים, טבע ומתוקים', 'With photos and search — hotels, perfumes, nature, sweet')}</small></span><i aria-hidden="true">${arrow()}</i></button>`;
}
export function allOils() {
  const all = allScents(); const subs = [...new Set(all.map((x) => x.sub).filter(Boolean))];
  const ws = wsUser();
  return html`<div class="ao" role="dialog" aria-modal="true" aria-labelledby="ao-t">
    <div class="ao-top"><button type="button" class="ao-back" data-action="ao-close" aria-label="${T('חזרה', 'Back')}"><span aria-hidden="true">${he() ? '→' : '←'}</span></button>
      <h2 class="ao-h" id="ao-t">${T('כל התמציות', 'All scents')} <small>${all.length}</small></h2><span class="ao-sp" aria-hidden="true"></span></div>
    <label class="ao-s"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><input class="ao-q" type="search" data-input="ao-q" placeholder="${T('חיפוש ריח, מלון או בושם…', 'Search a scent, hotel or perfume…')}" aria-label="${T('חיפוש תמצית', 'Search scents')}" autocomplete="off" enterkeyhint="search"></label>
    <div class="ao-chips" role="group" aria-label="${T('עולמות ריח', 'Scent worlds')}"><button type="button" class="ao-c on" data-action="ao-sub" data-s="" aria-pressed="true">${T('הכל', 'All')}</button>${subs.map((s) => html`<button type="button" class="ao-c" data-action="ao-sub" data-s="${s}" aria-pressed="false">${subName(s)}</button>`)}</div>
    <div class="ao-body"><div class="ao-grid">${all.map((x) => { const z = s100(x); const pr0 = z ? (ws && z.wholesale ? z.wholesale : z.price) : minPrice(x, ws); return html`<div class="ao-it" data-pid="${x.id}" data-s="${x.sub || ''}">
      <button type="button" class="ao-im" data-action="qv-open" data-id="${x.id}" aria-label="${L(x.name)}" aria-haspopup="dialog"><img src="${small(x.img)}" alt="" loading="lazy" width="300" height="300"></button>
      ${isOil(x) ? html`<small class="ao-k">${oilKick(x)}</small>` : ''}<b class="ao-n">${shortN(x)}</b><small class="ao-p">${z ? z.label : T('החל מ־', 'from ')} · ${m(pr0)}</small>
      <button type="button" class="ao-add" data-action="qv-open" data-id="${x.id}" aria-haspopup="dialog" aria-label="${T('בחירת גודל', 'Choose a size')} — ${shortN(x)}">${T('לבחירה', 'Choose')}</button></div>`; })}</div>
    <p class="ao-none" hidden>${T('לא מצאנו ריח בשם הזה. אולי הוא מוכר לכם ממקום אחר? שלחו לנו ונמצא את ההתאמה:', 'No scent by that name. Know it from somewhere else? Send it and we will find the match:')}</p>
    ${matchBox('ao')}</div>
  </div>`;
}
// A scent's quick view: its photo, every size with its price (and the saving per ml) and a strip of all the scents to browse —
// opened from the complementary picks, the oil sheet and the all-scents window, so a size is chosen without leaving the sheet.
const CHEV = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
const cartN = () => db.cart().reduce((a, l) => a + l.qty, 0);
export function oilQuick(id, want = '') {
  const all = allScents(); const i = Math.max(0, all.findIndex((x) => x.id === id)); const p = all[i]; if (!p) return '';
  const ws = wsUser(); const pv = (z) => (ws && z.wholesale ? z.wholesale : shopPrice(p, z));
  const sizes = p.sizes.filter((z) => pv(z) > 0); if (!sizes.length) return '';
  const cur = sizes.find((z) => z.label === want) || sizes.find((z) => ml(z.label) === 100) || sizes[0];
  const lead = ((he() || !p.desc?.en ? p.desc?.he : p.desc.en) || '').split('\n')[0].split('. ')[0].replace(/\.$/, '');
  const nb = (d) => all[(i + d + all.length) % all.length];
  return html`<div class="qv" role="dialog" aria-modal="true" aria-labelledby="qv-t" data-pid="${p.id}">
    <div class="qv-top"><button type="button" class="qv-x" data-action="qv-close" aria-label="${t('close')}">×</button><span class="qv-n" aria-live="polite">${i + 1} / ${all.length}</span><span class="qv-tr"><a class="qv-full" href="#/product/${p.id}" data-action="modal-close">${T('לעמוד המלא', 'Full page')}</a><button type="button" class="qv-cart" data-action="go-cart" aria-label="${t('cart')}">${cartSvg()}<em class="qv-cn" ${raw(cartN() ? '' : 'hidden')}>${cartN() || ''}</em></button></span></div>
    <div class="qv-stage">
      <figure class="qv-im"><img src="${small(p.img)}" alt="${L(p.name)}" width="1200" height="675" decoding="async">${cur.bottle ? html`<img class="qv-bt" src="${small(cur.bottle)}" alt="" width="300" height="300">` : html`<img class="qv-bt" alt="" width="300" height="300" hidden>`}</figure>
      <button type="button" class="qv-nav prev" data-action="qv-go" data-to="${nb(-1).id}" aria-label="${T('הריח הקודם', 'Previous scent')}: ${shortN(nb(-1))}">${raw(CHEV)}</button>
      <button type="button" class="qv-nav next" data-action="qv-go" data-to="${nb(1).id}" aria-label="${T('הריח הבא', 'Next scent')}: ${shortN(nb(1))}">${raw(CHEV)}</button>
    </div>
    <div class="qv-body">
      ${p.sub && !isOil(p) ? html`<p class="qv-k">${subName(p.sub)}</p>` : ''}
      <h2 class="qv-t" id="qv-t">${isOil(p) ? html`<small class="qv-ik">${oilKick(p)}</small> ` : ''}${L(p.name)}</h2>
      ${lead ? html`<p class="qv-lead">${lead}.</p>` : ''}
      <div class="qv-sz" role="radiogroup" aria-label="${T('גודל', 'Size')}">${sizes.map((z) => { const sv = perUnit(p, z, pv).save; return html`<label class="qv-s"><input type="radio" name="qv-size" value="${z.label}" data-input="qv-size" data-ws="${wsGate(p, z) ? 1 : ''}" data-price="${pv(z)}" data-bottle="${z.bottle ? small(z.bottle) : ''}" ${raw(z === cur ? 'checked' : '')}><span><b>${z.label}</b><small>${wsGate(p, z) ? T('לסיטונאים', 'Wholesale') : m(pv(z))}</small>${sv && !wsGate(p, z) ? html`<i>-${sv}%</i>` : ''}</span></label>`; })}</div>
      ${sizes.some((z) => wsGate(p, z)) ? html`<div class="qv-ws" hidden><p>${wsCta()}</p></div>` : ''}
      ${qtyBox()}
      <button type="button" class="qv-add" data-action="qv-add" data-id="${p.id}" data-size="${cur.label}" data-price="${pv(cur)}" data-done="${T('✓ נוסף לסל — אפשר להמשיך לדפדף', '✓ Added — keep browsing')}">${cartSvg()}<span class="qv-al">${T('הוספה לסל', 'Add to bag')} · <b class="qv-pr">${m(pv(cur))}</b></span><span class="qv-wl">${T('הרשמה כסיטונאי', 'Open a wholesale account')} ←</span></button>
    </div>
    <p class="qv-sh"><span>${T('דפדפו בין כל הריחות', 'Browse every scent')}</span></p>
    <div class="qv-strip">${all.map((x, k) => html`<button type="button" class="qv-th ${k === i ? 'on' : ''}" data-action="qv-go" data-to="${x.id}" aria-label="${L(x.name)}" ${raw(k === i ? 'aria-current="true"' : '')}><img src="${small(x.thumb || x.img)}" alt="" loading="lazy" width="96" height="96"></button>`)}</div>
  </div>`;
}
// Quantity with − / + and typing.
const qtyBox = () => html`<div class="qb-q"><span class="qb-ql">${T('כמות', 'Quantity')}</span><span class="qo-step qb-step"><button type="button" data-action="qb-n" data-d="-1" aria-label="${t('decrease')}">−</button><input class="qb-n" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="2" value="1" data-input="qb-n" aria-label="${t('qty')}"><button type="button" data-action="qb-n" data-d="1" aria-label="${t('increase')}">+</button></span></div>`;
// Quick buy from any card: size, colour and quantity in a small window — straight to the bag, no product page.
export function quickBuy(id) {
  const p = db.product(id); if (!p || !buyable(p)) return '';
  const ws = wsUser(); const pv = (z) => (ws && z.wholesale ? z.wholesale : shopPrice(p, z));
  const sizes = priced(p); const cur = sizes[0];
  const o = p.options?.[0]; const vals = o?.values || []; const c0 = vals[0];
  const pic = c0?.imgs?.[0] || cur.img || p.img;
  const lead = ((he() || !p.desc?.en ? p.desc?.he : p.desc.en) || '').split('\n')[0].split('. ')[0].replace(/\.$/, '');
  const club = !ws && sizes.length === 1 ? clubOf(p, cur) : 0;
  return html`<div class="qv qb" role="dialog" aria-modal="true" aria-labelledby="qv-t" data-pid="${p.id}">
    <div class="qv-top"><button type="button" class="qv-x" data-action="qv-close" aria-label="${t('close')}">×</button><span class="qv-tr"><a class="qv-full" href="#/product/${p.id}" data-action="modal-close">${T('לעמוד המלא', 'Full page')}</a><button type="button" class="qv-cart" data-action="go-cart" aria-label="${t('cart')}">${cartSvg()}<em class="qv-cn" ${raw(cartN() ? '' : 'hidden')}>${cartN() || ''}</em></button></span></div>
    <div class="qb-grid"><figure class="qb-im"><img class="qb-img" src="${small(pic)}" alt="${L(p.name)}" width="800" height="800" decoding="async"></figure>
    <div class="qv-body">
      <p class="qv-k">${cardKicker(p)}</p>
      <h2 class="qv-t" id="qv-t">${L(p.name)}</h2>
      ${lead ? html`<p class="qv-lead">${lead}.</p>` : ''}
      ${sizes.length > 1 ? html`<div class="qv-sz" role="radiogroup" aria-label="${T('גודל', 'Size')}">${sizes.map((z) => html`<label class="qv-s"><input type="radio" name="qb-size" value="${z.label}" data-input="qb-size" data-price="${pv(z)}" data-img="${z.img ? small(z.img) : ''}" ${raw(z === cur ? 'checked' : '')}><span><b>${z.label}</b><small>${m(pv(z))}</small></span></label>`)}</div>` : ''}
      ${vals.length > 1 ? html`<div class="qb-cols" role="radiogroup" aria-label="${L(o.name)}">${vals.map((v) => html`<label class="qb-c"><input type="radio" name="qb-col" value="${v.he}" data-input="qb-col" data-img="${v.imgs?.[0] ? small(v.imgs[0]) : ''}" ${raw(v === c0 ? 'checked' : '')}><span><i class="qb-sw ${swatch(v.he)}" aria-hidden="true"></i>${L(v)}</span></label>`)}</div>` : ''}
      ${club ? clubMark(p, cur, 'qb-cm') : ''}
      ${qtyBox()}
      <button type="button" class="qv-add qb-add" data-action="qb-add" data-done="${T('✓ נוסף לסל — אפשר להמשיך', '✓ Added — keep browsing')}" data-id="${p.id}" data-size="${cur.label}" data-opt="${c0?.he || ''}" data-price="${pv(cur)}">${cartSvg()}<span class="qv-al">${T('הוספה לסל', 'Add to bag')} · <b class="qv-pr">${m(pv(cur))}</b></span></button>
    </div></div></div>`;
}
// "Know a scent from somewhere else?" — a hotel lobby, a shop, a perfume: send the name and we look for our closest match.
export function matchBox(k = 'x', q = '') {
  return html`<form class="mx" data-form="match" novalidate><span class="mx-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M9 3h6M10 3v3.2a5.5 5.5 0 00-3.5 5.1V18a3 3 0 003 3h5a3 3 0 003-3v-6.7A5.5 5.5 0 0014 6.2V3"/><path d="M6.6 13.5h10.8"/></svg></span>
    <span class="mx-t"><b>${T('מכירים ריח ממקום אחר?', 'Know a scent from somewhere else?')}</b><small>${T('מלון, חנות או בושם שאהבתם — כתבו את השם ונבדוק עבורכם את ההתאמה הקרובה ביותר אצלנו.', 'A hotel, a shop, a perfume you loved — write its name and we will find our closest match.')}</small></span>
    <span class="mx-row"><label class="sr-only" for="mx-n-${k}">${T('שם הריח או המקום', 'Scent or place name')}</label><input id="mx-n-${k}" name="scent" value="${q}" maxlength="80" placeholder="${T('למשל: הלובי של מלון…, בושם…', 'e.g. a hotel lobby, a perfume…')}" autocomplete="off">
      <button type="submit" class="mx-go">${T('בדקו לי התאמה', 'Find my match')}</button></span><span class="mx-err" role="alert"></span></form>`;
}

// Favourites: what the visitor saved with the heart on a product page.
export function favorites() {
  const items = db.favs().map((id) => db.product(id)).filter((p) => p && p.active !== false);
  return html`<div class="wrap fav-page"><header class="lst-h"><span class="lst-k latin">FAVOURITES</span><h1>${T('המועדפים שלי', 'My favourites')}</h1><i class="lst-orn" aria-hidden="true"></i></header>
    ${items.length ? html`<div class="grid shop-grid">${items.map((p) => card(p))}</div>` : html`<div class="empty"><p>${T('עוד לא שמרתם מוצרים. לחצו על הלב בעמוד מוצר כדי לשמור אותו כאן.', 'Nothing saved yet. Tap the heart on a product page to keep it here.')}</p><a class="btn" href="#/shop">${T('לחנות', 'To the shop')}</a></div>`}</div><div class="block"></div>`;
}
