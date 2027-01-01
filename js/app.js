import { html, raw, render, $, $$, toast, trapFocus, debounce, valid, weakPass, clean, money, PHONE_DISPLAY, PHONE_INTL, normPhone } from './util.js?v=270101123544';
import { t, getLang, setLang, applyLang } from './i18n.js?v=270101123544';
import { CATEGORIES } from './data.js?v=270101123544';
import * as db from './db.js?v=270101123544';
import * as S from './views-shop.js?v=270101123544';
import * as Lg from './views-legal.js?v=270101123544';
import * as A from './views-admin.js?v=270101123544';
import * as B from './views-biz.js?v=270101123544';

// Clickjacking guard: GitHub Pages cannot send frame-ancestors, so refuse to run inside a foreign frame.
if (window.top !== window.self) { try { window.top.location = window.self.location.href; } catch { document.documentElement.innerHTML = ''; } throw new Error('framed'); }

const app = $('#app');
const state = { bz: { cat: '', q: '', lim: 36 }, f: {}, sel: new Set(), pv: 'grid', finder: {}, q: '', sort: 'pop', authTab: 'login', range: 6, pcat: '', pq: '', uq: '', ur: '', ov: 'queue', om: 'all', metric: 'rev', os: '', oq: '', ctab: 'todo', lastOrder: null };
const ICONS = {
  search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
  user: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/></svg>',
  bag: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l-1 13H6z"/><path d="M9 8V6a3 3 0 016 0v2"/></svg>',
  menu: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h18M3 12h18M3 17h18"/></svg>',
  wa: '<svg viewBox="0 0 32 32" aria-hidden="true" fill="currentColor"><path d="M16 3a13 13 0 00-11.2 19.6L3 29l6.6-1.7A13 13 0 1016 3zm0 23.6a10.6 10.6 0 01-5.4-1.5l-.4-.2-3.9 1 1-3.8-.2-.4A10.6 10.6 0 1116 26.6zm5.8-7.9c-.3-.2-1.9-.9-2.2-1s-.5-.2-.7.2-.8 1-1 1.2-.4.2-.7 0a8.7 8.7 0 01-4.3-3.8c-.3-.5.3-.5.9-1.6.1-.2 0-.4 0-.5l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6a1.2 1.2 0 00-.9.4 3.6 3.6 0 00-1.1 2.7 6.3 6.3 0 001.3 3.3 14.4 14.4 0 005.5 4.9c2 .9 2.9 1 3.9.8a3.3 3.3 0 002.2-1.5 2.7 2.7 0 00.2-1.5c-.1-.1-.3-.2-.6-.3z"/></svg>',
  a11y: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><circle cx="12" cy="4" r="2"/><path d="M19 8.5l-5 1v4l2.5 7h-2l-2-5.5h-1l-2 5.5h-2L10 13.5v-4l-5-1 .4-1.8L12 8l6.6-1.3z"/></svg>',
};

// ---------- Layout ----------
function header() {
  const n = db.cart().reduce((a, l) => a + l.qty, 0); const route = location.hash;
  const navLink = (href, label) => html`<a href="${href}" ${raw(route === href || (href === '#/' && !route.slice(2)) || (href !== '#/' && route.startsWith(href)) ? 'aria-current="page"' : '')}>${label}</a>`;
  const msgs = ['tick1', 'tick2', 'tick3', 'tick4', 'tick5'];
  return html`<a class="skip" href="#main">${t('skip')}</a>
  <div class="ticker" role="region" aria-label="${getLang() === 'he' ? 'הודעות' : 'Announcements'}"><div class="wrap">
    <div class="ticker-track" aria-live="off">${msgs.map((k, i) => html`<p class="ticker-msg ${i ? '' : 'on'}" ${raw(i ? 'aria-hidden="true"' : '')}>${k === 'tick5' ? html`<a href="tel:+${PHONE_INTL}">${t(k)}</a>` : k === 'tick1' ? html`<span>${t(k)}</span><a class="tk-more" href="#/terms">${getLang() === 'he' ? 'לפרטים' : 'Details'}</a>` : (k === 'tick3' || k === 'tick4') && !db.me() ? html`<button class="tk-join" data-action="join-club" type="button">${t(k)}<span>${getLang() === 'he' ? 'להצטרפות' : 'Join'}</span></button>` : html`<span>${t(k)}</span>`}</p>`)}</div></div></div>
  <header class="hdr"><div class="wrap">
    ${clubTab()}
    <button class="icon-btn menu-btn" data-action="menu" aria-label="${t('menu')}" aria-expanded="false" aria-controls="nav">${raw(ICONS.menu)}</button>
    <button class="icon-btn m-search" data-action="search-open" aria-label="${t('search')}" aria-haspopup="dialog">${raw(ICONS.search)}</button>
    <nav class="nav" id="nav" aria-label="${t('menu')}">
      <div class="mn-bar"><div class="mn-tick" aria-live="off"><small>SAY BOUTIQUE</small>${(getLang() === 'he' ? ['משלוח חינם בהזמנה מעל 299 ₪', '15% הנחה בהזמנה הראשונה למצטרפים', 'מחירי יבואן — ישר אליכם הביתה', 'החזרה עד 14 יום, בלי שאלות'] : ['Free shipping over ₪299', '15% off your first order for members', 'Importer prices, delivered home', '14-day returns']).map((x, i) => html`<p class="${i ? '' : 'on'}">${x}</p>`)}</div>
      <button class="icon-btn nav-close" data-action="menu-close" aria-label="${t('close')}"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button></div>
      <span class="mn-desk">${navLink('#/wholesale', getLang() === 'he' ? 'סיטונאים ומפיצים' : 'Wholesale & distributors')}${navLink('#/stores', getLang() === 'he' ? 'חנויות ועסקים' : 'Shops & businesses')}${navLink('#/rental', getLang() === 'he' ? 'השכרה' : 'Rental')}</span>
      ${mobileMenu()}
    </nav>
    <div class="nav-bg" data-action="menu-close" aria-hidden="true"></div>
    <a class="brand logo" href="#/" aria-label="SAY Boutique — ${t('home')}"><img src="assets/img/logo-wide.webp" alt="SAY Boutique — Luxury Home Fragrances" width="923" height="350" fetchpriority="high"></a>
    <div class="tools">
      <a class="tool-link" href="#/reviews">${getLang() === 'he' ? 'ביקורות' : 'Reviews'}</a><a class="tool-link" href="#/contact">${t('contact')}</a>
      <button class="icon-btn lang-btn" data-action="lang" lang="${getLang() === 'he' ? 'en' : 'he'}" aria-label="${t('langLabel')}">${getLang() === 'he' ? 'EN' : 'עב'}</button>
      <button class="icon-btn" data-action="search-open" aria-label="${t('search')}" aria-haspopup="dialog">${raw(ICONS.search)}</button>
      <a class="icon-btn m-ws m-lab" href="#/wholesale" aria-label="${t('wholesale')}"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 012-2h2a2 2 0 012 2v2M3 13h18"/></svg><small>${t('wholesale')}</small></a><a class="icon-btn m-lab" href="#/account" aria-label="${t('account')}">${raw(ICONS.user)}<small>${getLang() === 'he' ? 'כניסה' : 'Sign in'}</small></a>
      <button class="icon-btn m-lab" data-action="cart-open" aria-label="${t('cart')} (${n})" aria-haspopup="dialog">${raw(ICONS.bag)}<small>${getLang() === 'he' ? 'סל' : 'Bag'}</small>${n ? html`<span class="badge" aria-hidden="true">${n}</span>` : ''}</button>
    </div></div>
    <nav class="cat-nav" aria-label="${getLang() === 'he' ? 'קטגוריות מוצרים' : 'Product categories'}"><ul class="cn-row">${CATEGORIES.map((c) => { const subs = (db.SITE.subs?.[c.he] || []).filter((s2) => db.products().some((p) => p.active !== false && p.sub === s2)); const nm = c.id === 'custom' ? (getLang() === 'he' ? 'עיצוב אישי' : 'Custom design') : c.id === 'bundles' ? (getLang() === 'he' ? 'מארזים' : 'Bundles') : c[getLang()];
      return html`<li class="${subs.length > 1 ? 'has-sub' : ''}">${navLink('#/shop/' + c.id, nm)}${subs.length > 1 ? html`<div class="cn-sub"><div class="cn-in ${subs.length > 7 ? 'two' : ''}">${subs.map((s2) => html`<a href="#/shop/${c.id}/${encodeURIComponent(s2)}">${S.subName(s2)}</a>`)}<a class="cn-all" href="#/shop/${c.id}">${getLang() === 'he' ? 'לכל המוצרים בקטגוריה' : 'Everything in'} ${getLang() === 'he' ? '' : nm} <span aria-hidden="true">${getLang() === 'he' ? '←' : '→'}</span></a></div></div>` : ''}</li>`; })}</ul></nav></header>`;
}

// SAY CLUB tab: rises from the header into the top bar, on the end side. Guests see the 15% offer, members their points.
function clubTab() {
  const u = db.me(); const he = getLang() === 'he';
  if ((u?.role && u.role !== 'customer') || /^#\/(checkout|done)/.test(location.hash)) return '';
  const pts = u ? db.pointsOf(u) : 0;
  // A glowing gold pill in the top bar (owner's mockup): crown, SAY CLUB, the club's name, a chevron.
  return html`<button class="club-pill ${u ? 'is-m' : ''}" data-action="join-club" type="button" aria-label="${u ? (he ? `SAY CLUB — המועדון שלי, ${pts} נקודות` : `SAY CLUB — my club, ${pts} points`) : (he ? 'SAY CLUB — מועדון החברים: הצטרפו וקבלו 15% הנחה' : 'SAY CLUB — join and get 15% off')}"><i class="cp-glint" aria-hidden="true"></i><svg class="cp-crown" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18.5h18M4 16l-1.2-9 5.2 4 4-6.5 4 6.5 5.2-4L20 16z"/><circle cx="12" cy="4.6" r="1"/><circle cx="2.8" cy="6.6" r=".9"/><circle cx="21.2" cy="6.6" r=".9"/></svg><span class="cp-w"><b class="latin">SAY CLUB</b><small>${u ? (he ? `המועדון שלי · ${pts} נק׳` : `My club · ${pts} pts`) : (he ? 'מועדון החברים' : 'Members club')}</small></span><span class="cp-ch" aria-hidden="true">${he ? '‹' : '›'}</span></button>`;
}

// Mobile menu: guide, don't list. One clear next step, visual categories, social proof, reassurance.
function mobileMenu() {
  const he = getLang() === 'he'; const T2 = (a, b) => (he ? a : b);
  const all = db.products().filter((p) => p.active !== false);
  const cats = ['diffusers', 'oils', 'hair', 'home', 'glass', 'bundles'].map((id) => CATEGORIES.find((c) => c.id === id)).filter(Boolean).map((c) => ({ ...c, n: all.filter((p) => p.cat === c.id && !p.addon).length }));
  const best = all.filter((p) => p.tag === 'best').slice(0, 3);
  const sm = (x) => (x || '').replace(/(?<!-sm)\.webp$/, '-sm.webp');
  const hr = new Date().getHours();
  const hello = hr < 12 ? T2('בוקר טוב', 'Good morning') : hr < 18 ? T2('צהריים טובים', 'Good afternoon') : T2('ערב טוב', 'Good evening');
  const u = db.me();
  return html`<div class="mnp">
    <div class="mnp-top"><a class="mnp-logo" href="#/" aria-label="SAY Boutique"><img src="assets/img/logo-wide.webp" alt="SAY Boutique" width="923" height="350" loading="lazy"></a></div>
    <p class="mnp-hello">${hello}${u ? `, ${u.name.split(' ')[0]}` : ''} <span aria-hidden="true">✦</span></p>
    <h2 class="mnp-q">${T2('איזה ריח בא לכם היום?', 'What will you smell like today?')}</h2>
    <button class="mnp-search" data-action="search-open" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>${T2('חפשו מלון, בושם או מכשיר…', 'Search a hotel, perfume or device…')}</button>
    <p class="mnp-h">${T2('קטגוריות', 'Shop by category')}<a href="#/shop">${T2('לכל החנות', 'Shop all')}</a></p>
    <div class="mnp-cats">${cats.map((c, k) => html`<a class="mnp-cat" href="#/shop/${c.id}" style-d="${k}"><span class="mnp-ci"><img data-src="${sm(c.id === 'diffusers' ? 'assets/products/say-150-white-front.webp' : c.id === 'bundles' ? 'assets/products/bnd-say150-1l.webp' : c.img)}" alt="" loading="lazy" width="200" height="200"></span><b>${c[getLang()]}</b><small>${c.n ? `${c.n} ${T2('מוצרים', 'items')}` : T2('בקרוב', 'Soon')}</small></a>`)}</div>
    <a class="mnp-deal" href="#/shop/bundles"><span class="mnp-deal-k">${T2('מבצעים', 'Deals')}</span><b>${T2('מארזים במחיר מיוחד', 'Bundles at a special price')}</b><small>${T2('+ 15% לחברי מועדון בהזמנה ראשונה · צבירת נקודות בכל רכישה', '+ 15% off a first order · points on every purchase')}</small></a>
    <p class="mnp-h">${T2('לעסקים', 'For business')}</p>
    <div class="mnp-biz"><a href="#/wholesale"><span class="mnp-ci"><img data-src="${sm('assets/products/oil-bottle-1l.webp')}" alt="" loading="lazy" width="200" height="200"></span><b>${T2('סיטונאים ומפיצים', 'Wholesale & distributors')}</b><small>${T2('כל הקטלוג · ג׳ריקנים 5 ליטר', 'Whole catalog · 5 L jerrycans')}</small></a>
      <a href="#/stores"><span class="mnp-ci"><img data-src="${sm('assets/products/set-stand.webp')}" alt="" loading="lazy" width="200" height="200"></span><b>${T2('חנויות ועסקים', 'Shops & businesses')}</b><small>${T2('מוצרים ממותגים, לפי קרטונים', 'Branded, by the carton')}</small></a>
      <a href="#/rental"><span class="mnp-ci"><img data-src="${sm('assets/products/say-400-front.webp')}" alt="" loading="lazy" width="200" height="200"></span><b>${T2('השכרה', 'Rental')}</b><small>${T2('מכשיר, ריח ותחזוקה בחודשי', 'Device, scent and care, monthly')}</small></a></div>
    ${best.length ? html`<p class="mnp-h">${T2('הכי אהובים עכשיו', 'Loved right now')}</p>
    <div class="mnp-best">${best.map((p) => html`<a href="#/product/${p.id}"><span><img data-src="${sm(p.img)}" alt="" loading="lazy" width="120" height="120"></span><b>${p.name?.[getLang()] || p.name?.he}</b><em>${T2('רב מכר', 'Bestseller')}</em></a>`)}</div>` : ''}
    <button class="mnp-lang" data-action="lang" type="button">${he ? 'English' : 'עברית'}</button>
    <button class="mnp-join" data-action="join-club" type="button"><span>✦</span>${T2('הצטרפות למועדון החברים — 15% הנחה', 'Join the club — 15% off')}</button>
    <nav class="mnp-links" aria-label="${T2('עוד', 'More')}"><a href="#/club">SAY CLUB</a><a href="#/business">SAY BUSINESS · ${T2('לעסקים', 'for business')}</a><a href="#/wholesale">${T2('סיטונאים ומפיצים', 'Wholesale & distributors')}</a><a href="#/stores">${T2('חנויות ועסקים', 'Shops & businesses')}</a><a href="#/rental">${T2('השכרה', 'Rental')}</a><a href="#/favorites">${T2('המועדפים שלי', 'My favourites')}</a><a href="#/reviews">${T2('לקוחות ממליצים', 'Reviews')}</a><a href="#/about">${t('about')}</a><a href="#/contact">${t('contact')}</a><a href="#/wholesale" class="mnp-sup">${T2('כניסה לספקים', 'Supplier login')}</a><a href="#/account">${u ? T2('החשבון שלי', 'My account') : T2('התחברות / הצטרפות למועדון', 'Sign in / join the club')}</a></nav>
    <ul class="mnp-trust"><li><b>${T2('משלוח חינם', 'Free shipping')}</b>${T2('מעל 299 ₪', 'over ₪299')}</li><li><b>${T2('14 יום', '14 days')}</b>${T2('להחזרה', 'returns')}</li><li><b>${T2('מחיר יבואן', 'Importer')}</b>${T2('ישר לצרכן', 'prices')}</li></ul>
    <a class="mnp-wa" href="https://wa.me/${PHONE_INTL}" target="_blank" rel="noopener noreferrer"><span class="mnp-dot" aria-hidden="true"></span><span><b>${T2('צריכים עזרה בבחירה?', 'Need help choosing?')}</b>${T2('כתבו לנו בוואטסאפ, אנחנו עונים מהר', 'WhatsApp us, we reply fast')}</span></a>
  </div>`;
}

function footNav() {
  const he = getLang() === 'he'; const T2 = (a, b) => (he ? a : b);
  const all = db.products().filter((p) => p.active !== false);
  const live = CATEGORIES.filter((c) => all.some((p) => p.cat === c.id));
  // Same set as the menu: the custom-design category lives inside glass.
  const shown = CATEGORIES.filter((c) => c.id !== 'custom' && live.includes(c));
  const soon = CATEGORIES.filter((c) => !live.includes(c));
  const col = (title, links) => html`<div class="fn-col"><h2>${title}</h2><ul>${links.map(([h, l]) => html`<li><a href="${h}"><span>${l}</span></a></li>`)}</ul></div>`;
  return html`<nav class="fn" aria-label="${T2('ניווט תחתון', 'Footer')}">
    <div class="fn-col fn-shop"><h2>${t('shop')}</h2>
      <ul class="fn-cats">${shown.map((c) => html`<li><a href="#/shop/${c.id}">${c.img ? html`<img src="${c.img.replace(/\.webp$/, '-sm.webp')}" alt="" width="40" height="40" loading="lazy">` : ''}<span>${c[getLang()]}${live.includes(c) ? '' : html`<em class="fn-new">${T2('בקרוב', 'Soon')}</em>`}</span></a></li>`)}<li><a href="#/wholesale"><img src="assets/products/set-stand-sm.webp" alt="" width="40" height="40" loading="lazy"><span>${T2('סיטונאות', 'Wholesale')}</span></a></li><li><a href="#/business"><img src="assets/products/circ-biz-sm.webp" alt="" width="40" height="40" loading="lazy"><span>${T2('לחנויות ובתי עסק', 'For shops & businesses')}</span></a></li></ul>
      ${soon.length ? html`<p class="fn-soon"><b>${T2('בקרוב', 'Coming soon')}</b>${soon.map((c) => c[getLang()]).join(' · ')}</p>` : ''}</div>
    ${col(t('service'), [['#/contact', t('contact')], ['#/account', T2('האזור האישי שלי', 'My account')], ['#/favorites', T2('המועדפים שלי', 'My favourites')], ['#/club', 'SAY CLUB'], ['#/business', 'SAY BUSINESS'], ['#/wholesale', T2('סיטונאים ומפיצים', 'Wholesale & distributors')], ['#/stores', T2('חנויות ועסקים', 'Shops & businesses')], ['#/rental', T2('השכרה', 'Rental')], ['#/finder', T2('מציאת הריח שלי', 'Scent finder')]])}
    ${col(t('info'), [['#/about', t('about')], ['#/returns', t('returns')], ['#/terms', t('terms')], ['#/privacy', t('privacy')], ['#/accessibility', t('accessibility')]])}
  </nav>`;
}

// Instagram, Facebook and TikTok (links live in data/site.json → site.social; one without a link waits, greyed).
const SOCIAL = [['instagram', 'Instagram', '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.3" cy="6.7" r="1" fill="currentColor" stroke="none"/>'],
  ['facebook', 'Facebook', '<path d="M14 8.5h2.5V5H14a3.5 3.5 0 00-3.5 3.5V11H8v3.5h2.5V21H14v-6.5h2.5L17 11h-3V9a.5.5 0 01.5-.5z"/>'],
  ['tiktok', 'TikTok', '<path d="M14 3.5v11.2a3.3 3.3 0 11-3.3-3.3M14 3.5c.4 2.6 2.2 4.4 5 4.7"/>']];
function socialRow() {
  const links = db.SITE.site?.social || {}; const he = getLang() === 'he';
  return html`<div class="fc-soc"><span class="fcs-l">${he ? 'עקבו אחרינו' : 'Follow us'}</span><ul>${SOCIAL.map(([k, name, path]) => { const u = /^https:\/\//.test(links[k] || '') ? links[k] : '';
    const ic = raw(`<svg viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`);
    return html`<li>${u ? html`<a class="fcs" href="${u}" target="_blank" rel="noopener noreferrer" aria-label="${name}">${ic}</a>` : html`<span class="fcs off" role="img" aria-label="${name} — ${he ? 'בקרוב' : 'soon'}" title="${he ? 'בקרוב' : 'Soon'}">${ic}</span>`}</li>`; })}</ul></div>`;
}
function footer() {
  const y = new Date().getFullYear();
  return html`<footer class="ftr"><div class="wrap">
    <div class="ftr-grid">
      <div><a class="brand logo" href="#/" aria-label="SAY Boutique"><img src="assets/img/logo-wide-light.webp" alt="SAY Boutique — Luxury Home Fragrances" width="923" height="350" loading="lazy"></a><p class="ftr-say"><b>${t('slogan')}</b><span>${t('sloganSub')}</span></p>
        <p class="ftr-contact fc2"><a class="fc-cta" href="https://wa.me/${PHONE_INTL}?text=${encodeURIComponent(getLang() === 'he' ? 'שלום, אשמח לעזרה משירות הלקוחות של SAY BOUTIQUE' : 'Hi, I would like help from SAY BOUTIQUE customer service')}" target="_blank" rel="noopener noreferrer">${raw(ICONS.wa)}<span>${getLang() === 'he' ? 'שירות לקוחות' : 'Customer service'}</span></a><a class="fc-cta fc-ws" href="https://wa.me/${PHONE_INTL}?text=${encodeURIComponent(getLang() === 'he' ? 'שלום, אשמח לקבל הצעת מחיר סיטונאית' : 'Hi, I would like a wholesale price quote')}" target="_blank" rel="noopener noreferrer">${raw('<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 012-2h2a2 2 0 012 2v2M3 13h18"/></svg>')}<span>${getLang() === 'he' ? 'הצעת מחיר סיטונאים' : 'Wholesale quote'}</span></a></p>
        ${socialRow()}</div>
      ${footNav()}
    </div>
    <div class="ftr-bottom"><span>© ${y} SAY Boutique · ${t('rights')}</span>
      <a class="credit" href="https://arielyosupov-webdesign.com" target="_blank" rel="noopener noreferrer">${t('builtBy')}</a></div>
  </div></footer>
  <button class="fab fab-top" data-action="top" aria-label="${getLang() === 'he' ? 'חזרה לראש העמוד' : 'Back to top'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 14l6-6 6 6"/></svg></button>
  ${db.me()?.role && db.me().role !== 'customer' ? '' : html`<button class="vipf" data-action="join-club" type="button" aria-label="SAY CLUB — ${getLang() === 'he' ? 'יש הפתעות ששמורות רק לחברים' : 'Surprises for members only'}"><span class="vc v1" aria-hidden="true"></span><span class="vc v2" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M3 18h18l-2-10-5 4-2-6-2 6-5-4z"/></svg><b>CLUB</b></span></button>`}
  <a class="fab fab-wa" href="https://wa.me/${PHONE_INTL}?text=${encodeURIComponent(getLang() === 'he' ? 'שלום, הגעתי דרך אתר SAY BOUTIQUE ואשמח לעזרה' : 'Hi, I came from the SAY BOUTIQUE website')}" target="_blank" rel="noopener noreferrer" aria-label="${t('whatsapp')} ${PHONE_DISPLAY}">${raw(ICONS.wa)}</a>
  <button class="fab fab-a11y" data-action="a11y" aria-label="${t('a11yTitle')}" aria-expanded="false" aria-controls="a11y-panel">${raw(ICONS.a11y)}</button>
  ${a11yPanel()}
  <div class="drawer-bg" data-action="cart-close"></div>
  <aside class="drawer" role="dialog" aria-modal="true" aria-labelledby="cart-t" id="drawer"></aside>`;
}

// ---------- Accessibility widget ----------
const A11Y = ['contrast', 'dark', 'gray', 'links', 'font', 'stop', 'cursor'];
const a11yState = (() => { try { return JSON.parse(localStorage.getItem('say_a11y')) || { fs: 0 }; } catch { return { fs: 0 }; } })();
function applyA11y() {
  const c = document.documentElement.classList;
  A11Y.forEach((k) => c.toggle('a11y-' + k, !!a11yState[k]));
  ['fs-1', 'fs-2', 'fs-3'].forEach((k, i) => c.toggle(k, a11yState.fs === i + 1));
  try { localStorage.setItem('say_a11y', JSON.stringify(a11yState)); } catch {}
}
function a11yPanel() {
  const labels = { contrast: 'contrast', dark: 'dark', gray: 'gray', links: 'links', font: 'readable', stop: 'stopAnim', cursor: 'bigCursor' };
  return html`<div class="a11y-panel" id="a11y-panel" role="dialog" aria-labelledby="a11y-t"><h2 id="a11y-t">${t('a11yTitle')}</h2><div class="a11y-grid">
    <button data-action="fs" data-d="1">A+ ${t('fontUp')}</button><button data-action="fs" data-d="-1">A− ${t('fontDown')}</button>
    ${A11Y.map((k) => html`<button data-action="a11y-t" data-k="${k}" aria-pressed="${!!a11yState[k]}">${t(labels[k])}</button>`)}
    <button data-action="a11y-reset">${t('reset')}</button></div>
    <p><a href="#/accessibility">${t('a11yStatement')}</a></p><button class="btn sm ghost" data-action="a11y">${t('close')}</button></div>`;
}

// ---------- Ticker ----------
let tickTimer, tickIdx = 0, tickPaused = false;
function stepTicker(d) {
  const ms = $$('.ticker-msg'); if (!ms.length) return;
  const cur = Math.max(0, ms.findIndex((m) => m.classList.contains('on')));
  tickIdx = (cur + d + ms.length) % ms.length;
  ms.forEach((m, k) => { m.classList.toggle('on', k === tickIdx); if (k === tickIdx) m.removeAttribute('aria-hidden'); else m.setAttribute('aria-hidden', 'true'); });
}
let mnTimer;
function startMenuTicker() {
  clearInterval(mnTimer); if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  mnTimer = setInterval(() => { const ps = $$('.mn-tick p'); if (!ps.length || !$('#nav.open')) return; const i = ps.findIndex((x) => x.classList.contains('on')); ps.forEach((x, k) => x.classList.toggle('on', k === (i + 1) % ps.length)); }, 3000);
}
function startTicker() {
  startMenuTicker();
  clearInterval(tickTimer);
  if (tickPaused || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  tickTimer = setInterval(() => {
    // Pauses while hovered/focused or when "stop animations" is on (WCAG 2.2.2).
    if (document.documentElement.classList.contains('a11y-stop') || $('.ticker:hover, .ticker:focus-within')) return;
    stepTicker(1);
  }, 4500);
}

// ---------- Hero slides ----------
let slideTimer, slideIdx = 0;
// Bring a product-gallery slide into view: the gallery is one photo at a time (swipe, arrows, thumbnails).
// page: also scroll the page up to the photo when it is out of view.
let choiceMove = 0; // when a choice moved the gallery (so the gallery does not pick a choice back)
let galleryPick = false; // a choice being picked by the photo on screen
// While the skins row is open, keep the product photo and the row on screen together, above the pinned buy bar.
function fitPhotoRail(behavior) {
  const rail = $('.sk-box.open .sk-wrap'); const sw = $('.gx-track'); if (!rail || !sw) return false;
  const hb = Math.max(0, $('.hdr')?.getBoundingClientRect().bottom || 0) + 8; const bar = $('.buy-bar'); const bt = bar && getComputedStyle(bar).visibility !== 'hidden' ? bar.getBoundingClientRect().top : innerHeight;
  const low = Math.min(innerHeight, bt) - 6; const r = sw.getBoundingClientRect(); const q = rail.getBoundingClientRect();
  if (r.top >= hb && q.bottom <= low) return true;
  const d = Math.min(r.top - hb, Math.max(0, q.bottom - low)); if (Math.abs(d) > 2) window.scrollTo({ top: scrollY + d, behavior });
  return true;
}
// Gallery slides on show. Every colour's photos stay in the gallery: a colour pick jumps to that colour's photo
// (the same angle when there is one), and swiping into another colour's photos picks that colour.
const visSlides = (sw = $('.gx-track')) => (sw ? $$('.gx-slide', sw).filter((x) => !x.hidden) : []);
function colourSlides(c) {
  const sw = $('.gx-track'); if (!sw || !$('.gx-slide[data-col]:not([data-col=""])', sw)) return null;
  const vis = visSlides(sw); const cur = vis[Math.round(Math.abs(sw.scrollLeft) / (sw.clientWidth || 1))];
  if (cur?.dataset.col === c) return null;   // already on that colour
  const ang = cur?.dataset.ang; const all = vis.filter((x) => x.dataset.i);
  return (ang && all.find((f) => f.dataset.col === c && f.dataset.ang === ang)) || all.find((f) => f.dataset.col === c) || null;
}
function goSlide(f, page = false) {
  const sw = $('.gx-track'); if (!f || !sw) return;
  const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  sw.scrollTo({ left: f.offsetLeft - sw.offsetLeft, behavior });
  if (page) {
    const hb = Math.max(0, $('.hdr')?.getBoundingClientRect().bottom || 0) + 10; const r = sw.getBoundingClientRect();
    if (fitPhotoRail(behavior)) return;
    if (r.top < hb || r.bottom > innerHeight) window.scrollTo({ top: r.top + scrollY - hb, behavior });
  }
}
// A photo that shows one of the choices (a bundle version, a bottle size, a colour, a scent) picks that choice,
// so the details always match the photo on screen.
const bare = (x) => String(x || '').replace(/-sm\.webp$/, '.webp');
function pickFromSlide(f) {
  const im = f && f.dataset.i && $('img[data-action="zoom"]', f); if (!im) return;
  const src = bare(im.getAttribute('src'));
  const hit = (el, list) => !el.checked && list.some((x) => x && bare(x) === src);
  const el = $$('input[data-input="size"][type="radio"]').find((x) => hit(x, [colourImg(x), x.dataset.img, x.dataset.bottle]))
    || $$('input[data-input="opt"]').find((x) => hit(x, (x.dataset.imgs || x.dataset.img || '').split('|')));
  // a photo of another colour (any angle) picks that colour
  const col = !el && f.dataset.col ? $$('input[data-input="opt"]').find((x) => x.value === f.dataset.col) : null;
  if (col && !col.checked) return pickOpt(col);
  if (!el) return;
  el.checked = true; galleryPick = true;
  try { el.dispatchEvent(new Event('change', { bubbles: true })); } finally { galleryPick = false; }
}
function pickOpt(el) { el.checked = true; galleryPick = true; try { el.dispatchEvent(new Event('change', { bubbles: true })); } finally { galleryPick = false; } }
// The design a customer just picked (e.g. a SAY 100 skin), shown as the first gallery slide.
function showPick(src, name) {
  const sw = $('.gx-track'); if (!sw) return;
  let f = $('.gx-pick', sw);
  if (!f) {
    f = document.createElement('figure'); f.className = 'gx-slide gx-pick';
    const im = document.createElement('img'); im.setAttribute('data-action', 'zoom'); im.tabIndex = 0; im.width = 1200; im.height = 1200; im.decoding = 'async';
    const cap = document.createElement('figcaption'); f.append(im, cap); sw.prepend(f);
  }
  const im = $('img', f); im.src = src; im.alt = name;
  $('figcaption', f).textContent = (getLang() === 'he' ? 'כך זה ייראה אצלכם · ' : 'How it will look · ') + name;
  choiceMove = Date.now(); goSlide(f, true);
}

function showSlide(i) {
  const ss = $$('.slide, .hh-s'); if (!ss.length) return;
  slideIdx = (i + ss.length) % ss.length;
  // Never reveal a slide whose image hasn't finished loading — keep the current one instead.
  const img = ss[slideIdx].querySelector('img');
  if (img && !img.complete) { const prev = (slideIdx - 1 + ss.length) % ss.length; img.addEventListener('load', () => showSlide(slideIdx), { once: true }); slideIdx = prev; return; }
  ss.forEach((s, k) => s.classList.toggle('on', k === slideIdx));
  $$('.dots button').forEach((b, k) => b.setAttribute('aria-current', k === slideIdx));
  const n = $('#slide-n'); if (n) n.textContent = String(slideIdx + 1).padStart(2, '0');
  $$('.h-progress i, .h-dots i').forEach((b, k) => b.classList.toggle('on', k === slideIdx));
  $$('.hh-c').forEach((o, k) => o.classList.toggle('on', k === slideIdx));
  $$('.hh-t').forEach((o, k) => { const on = k === slideIdx; o.classList.toggle('on', on); if (on) o.removeAttribute('aria-hidden'); else o.setAttribute('aria-hidden', 'true'); o.querySelectorAll('a').forEach((a) => (on ? a.removeAttribute('tabindex') : a.setAttribute('tabindex', '-1'))); });
  $$('.hh-s video').forEach((v, k) => { if (k === slideIdx) { v.preload = 'auto'; if (!(matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('a11y-stop'))) v.play().catch(() => {}); } else v.pause(); });
  if (!$('.hh')) $$('.h-offer').forEach((o, k) => o.classList.toggle('on', k === slideIdx));
  const cap = $('#slide-cap'); const sl = S.HERO_SLIDES?.[slideIdx];
  if (cap && sl) { cap.textContent = sl[getLang()]; cap.href = '#/product/' + sl.pid; }
}
// Photo viewer: all the product's photos in a swipe slider. A tap (or click) on the photo zooms in and out; so do a pinch,
// a double tap and the mouse wheel. While zoomed the photo pans by dragging (the slider holds still until zoomed out).
// A tap on the dark area around the photo closes the viewer.
function pinchZoom(box, viewer) {
  const img = $('img', box); let k = 1, x = 0, y = 0, start = null, lastTap = 0, lastTouch = 0, tapT = 0, moved = false, multi = false;
  const toggle = () => { k = k > 1 ? 1 : 2.5; x = 0; y = 0; apply(true); };
  const clamp = () => { k = Math.min(4, Math.max(1, k)); const r = img.getBoundingClientRect(); const bw = (r.width / (k || 1)) * (k - 1) / 2, bh = (r.height / (k || 1)) * (k - 1) / 2; x = Math.max(-bw, Math.min(bw, x)); y = Math.max(-bh, Math.min(bh, y)); if (k === 1) { x = 0; y = 0; } };
  const apply = (anim) => { img.style.transition = anim ? 'transform .25s ease' : 'none'; img.style.transform = `translate(${x}px,${y}px) scale(${k})`; viewer.classList.toggle('zoomed', k > 1); };
  box._reset = () => { if (k === 1) return; k = 1; x = 0; y = 0; apply(false); };
  const dist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  box.addEventListener('touchstart', (e) => {
    lastTouch = Date.now();
    if (e.touches.length === 2) { multi = true; clearTimeout(tapT); start = { d: dist(e.touches), k, x, y }; }
    else if (e.touches.length === 1) { moved = false; multi = false; const now = Date.now(); if (now - lastTap < 280) { clearTimeout(tapT); toggle(); lastTap = 0; start = null; return; } lastTap = now; start = { px: e.touches[0].clientX, py: e.touches[0].clientY, x, y }; }
  }, { passive: true });
  box.addEventListener('touchmove', (e) => {
    if (!start) return;
    if (e.touches.length === 1 && start.px !== undefined && Math.hypot(e.touches[0].clientX - start.px, e.touches[0].clientY - start.py) > 8) moved = true;
    if (e.touches.length === 2 && start.d) { e.preventDefault(); k = start.k * dist(e.touches) / start.d; clamp(); apply(false); }
    else if (e.touches.length === 1 && start.px !== undefined && k > 1) { e.preventDefault(); x = start.x + e.touches[0].clientX - start.px; y = start.y + e.touches[0].clientY - start.py; clamp(); apply(false); }
  }, { passive: false });
  box.addEventListener('touchend', (e) => {
    if (e.touches.length) return;
    // A clean single tap on the photo zooms (after a moment, so a double tap counts once).
    if (start && start.px !== undefined && !moved && !multi && e.target === img) { clearTimeout(tapT); tapT = setTimeout(toggle, 280); }
    start = null; clamp(); apply(true);
  }, { passive: true });
  let down = null;
  box.addEventListener('click', (e) => { if (Date.now() - lastTouch < 800 || e.target !== img) return; if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) return; toggle(); });
  box.addEventListener('wheel', (e) => { e.preventDefault(); k *= e.deltaY < 0 ? 1.15 : 0.87; clamp(); apply(false); }, { passive: false });
  let drag = null;
  box.addEventListener('mousedown', (e) => { down = { x: e.clientX, y: e.clientY }; if (k > 1 && e.target === img) { drag = { px: e.clientX, py: e.clientY, x, y }; e.preventDefault(); } });
  viewer.addEventListener('mousemove', (e) => { if (!drag) return; x = drag.x + e.clientX - drag.px; y = drag.y + e.clientY - drag.py; clamp(); apply(false); });
  viewer.addEventListener('mouseup', () => { drag = null; });
}
function openViewer(el) {
  const he = getLang() === 'he'; const track = el.closest('.gx-track');
  const imgs = track ? $$('.gx-slide:not([hidden]) img[data-action="zoom"]', track) : [el];
  const at = Math.max(0, imgs.indexOf(el)); const n = imgs.length;
  const full = (i) => i.dataset.full || (i.getAttribute('src') || '').replace(/-sm\.webp$/, '.webp');
  const arr = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const w = document.createElement('div'); w.className = 'lbx'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-label', el.alt || 'image');
  render(w, html`<button class="lbx-x" data-action="lbx-close" aria-label="${t('close')}">×</button>
    <div class="lbx-track">${imgs.map((im, i) => html`<div class="lbx-in" data-i="${i}"><img src="${full(im)}" alt="${im.alt}" draggable="false" decoding="async" ${raw(Math.abs(i - at) <= 1 ? '' : 'loading="lazy"')}></div>`)}</div>
    ${n > 1 ? html`<button class="lbx-arr prev" type="button" data-action="lbx-step" data-d="-1" aria-label="${he ? 'התמונה הקודמת' : 'Previous photo'}">${raw(arr('M9 6l6 6-6 6'))}</button><button class="lbx-arr next" type="button" data-action="lbx-step" data-d="1" aria-label="${he ? 'התמונה הבאה' : 'Next photo'}">${raw(arr('M15 6l-6 6 6 6'))}</button><p class="lbx-n"><span dir="ltr"><b>${at + 1}</b> / ${n}</span></p>` : ''}
    <p class="lbx-hint">${he ? 'הקשה על התמונה להגדלה · על הרקע לסגירה' : 'Tap the photo to zoom · outside to close'}</p>`);
  document.body.append(w); document.body.classList.add('no-scroll');
  const tr = $('.lbx-track', w); const slides = $$('.lbx-in', w);
  slides.forEach((sl) => pinchZoom(sl, w));
  const idx = () => Math.round(Math.abs(tr.scrollLeft) / (tr.clientWidth || 1));
  const goTo = (i, behavior = 'smooth') => { const sl = slides[Math.max(0, Math.min(n - 1, i))]; if (sl) tr.scrollBy({ left: sl.getBoundingClientRect().left - tr.getBoundingClientRect().left, behavior }); };
  const near = (i) => [i - 1, i, i + 1].forEach((j) => { const im = slides[j] && $('img', slides[j]); if (im && im.loading === 'lazy') im.loading = 'eager'; });
  w._step = (d) => goTo(idx() + d);
  goTo(at, 'auto');
  let last = at; tr.addEventListener('scroll', () => { const i = idx(); if (i === last) return; slides[last]?._reset?.(); last = i; near(i); const b = $('.lbx-n b', w); if (b) b.textContent = i + 1; }, { passive: true });
  w.addEventListener('keydown', (e) => { if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return; e.preventDefault(); w._step((e.key === 'ArrowLeft') === (document.dir === 'rtl') ? 1 : -1); });
  w._rel = trapFocus(w, () => $('.lbx-x', w)?.click());
  // The dark area around the photo closes the viewer — only on a clean tap, never at the end of a swipe or pinch.
  let down = null;
  w.addEventListener('pointerdown', (e) => { down = e.isPrimary ? { x: e.clientX, y: e.clientY } : null; }, true);
  w.addEventListener('click', (e) => {
    if (e.target.closest('img, button, a, .lbx-n')) return;
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 10) return;
    $('.lbx-x', w)?.click();
  });
}
// The page itself stays at its size (no pinch or double-tap zoom that shifts the layout): text grows from the
// accessibility menu, and photos zoom in the photo viewer.
['gesturestart', 'gesturechange'].forEach((ev) => document.addEventListener(ev, (e) => e.preventDefault(), { passive: false }));
// Swipe on the hero image (touch + mouse drag).
let mx = null;
document.addEventListener('mousedown', (e) => { if (e.target.closest('.h-slides')) { mx = e.clientX; e.preventDefault(); } });
document.addEventListener('mouseup', (e) => { if (mx === null) return; const dx = e.clientX - mx; mx = null; if (Math.abs(dx) < 40) return; showSlide(slideIdx + (dx < 0 ? 1 : -1)); clearInterval(slideTimer); });
let tx = null, ty = 0;
document.addEventListener('touchstart', (e) => { if (e.target.closest('.hx, .hh-media') && e.touches.length === 1) { tx = e.touches[0].clientX; ty = e.touches[0].clientY; } }, { passive: true });
document.addEventListener('touchend', (e) => {
  if (tx === null) return; const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty; tx = null;
  if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.3) return;
  const fwd = document.dir === 'rtl' ? dx > 0 : dx < 0; showSlide(slideIdx + (fwd ? 1 : -1)); clearInterval(slideTimer);
  if (e.target.closest('.h-offer, .hh-c')) { const a = e.target.closest('.h-offer, .hh-c'); a.dataset.swiped = '1'; setTimeout(() => delete a.dataset.swiped, 400); }
}, { passive: true });
document.addEventListener('click', (e) => { const a = e.target.closest('.h-offer[data-swiped], .hh-c[data-swiped]'); if (a) e.preventDefault(); }, true);
// A link to the page already on screen (the logo on the home page, a category in the menu while on it…):
// close what is open over the page and glide back to its top, instead of doing nothing.
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#/"], a[href="#"]'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target) return;
  const href = a.getAttribute('href'); const cur = location.hash || '#/'; const home = (h) => h === '#/' || h === '#';
  if (href !== cur && !(home(href) && home(cur))) return;
  e.preventDefault();
  if ($('#nav')?.classList.contains('open')) { menuY = 0; closeMenu(); }
  if (document.body.classList.contains('cart-open')) closeCart();
  if ($('#modal')) closeModal();
  window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
});
// Category circles row: gentle auto-scroll on phones, pauses when touched.
let catTimer, catHold = 0;
function startCatRail() {
  clearInterval(catTimer);
  const r = $('.h-cats2 > div'); if (!r || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  r.addEventListener('touchstart', () => { catHold = Date.now() + 6000; }, { passive: true });
  catTimer = setInterval(() => {
    if (!document.body.contains(r)) return clearInterval(catTimer);
    if (Date.now() < catHold || r.scrollWidth <= r.clientWidth + 4 || document.documentElement.classList.contains('a11y-stop')) return;
    const dir = document.dir === 'rtl' ? -1 : 1; const step = (r.firstElementChild?.offsetWidth || 90) + 10;
    if (Math.abs(r.scrollLeft) + r.clientWidth >= r.scrollWidth - 4) r.scrollTo({ left: 0, behavior: 'smooth' });
    else r.scrollBy({ left: dir * step, behavior: 'smooth' });
  }, 2200);
}
let filmObs;
function filmAutoplay() {
  filmObs?.disconnect(); const vids = $$('.pf-vid video'); if (!vids.length) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('a11y-stop');
  filmObs = new IntersectionObserver((es) => es.forEach((x) => { const v = x.target; if (still || v.dataset.user === 'paused') return; if (x.isIntersecting) v.play().catch(() => {}); else v.pause(); v.parentElement.classList.toggle('paused', v.paused); }), { threshold: 0.55 });
  vids.forEach((v) => filmObs.observe(v));
}
function reelMotion() { filmAutoplay(); if (matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('a11y-stop')) $$('.cat-film video, .ch-media video').forEach((v) => { v.pause(); v.removeAttribute('autoplay'); }); const v = $('.rl-vid video'); if (v && (matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('a11y-stop'))) { v.pause(); v.removeAttribute('autoplay'); } }
function floaters() {
  let hid = false; try { hid = !!sessionStorage.getItem('say_vipf'); } catch {}
  if (hid || /^#\/(checkout|account|done|club)/.test(location.hash)) $('.vipf')?.remove();
  const top = $('.fab-top'); if (top) { const f = () => top.classList.toggle('show', window.scrollY > 500); window.removeEventListener('scroll', window.__topf || f); window.__topf = f; window.addEventListener('scroll', f, { passive: true }); f(); }
}
function startSlides() {
  clearInterval(slideTimer); slideIdx = 0;
  if (!$('.slide, .hh-s') || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  slideTimer = setInterval(() => { if (!tickPaused) showSlide(slideIdx + 1); }, $('.hh-s') ? 7000 : 5500);
}

// ---------- Consent ----------
// ---------- SAY CLUB invitation: once, after a calm 20 seconds of browsing, then not again for three days ----------
const POP_KEY = 'say_club_pop';
function maybePromo(delay = 20000, force = false) {
  if (!force) {
    let last = 0; try { last = +localStorage.getItem(POP_KEY) || 0; if (sessionStorage.getItem(POP_KEY)) return; } catch {}
    if (Date.now() - last < 3 * 864e5) return;
  }
  setTimeout(function show() {
    if (db.me() || $('#promo') || (!force && /^#\/(account|admin|orders|courier|checkout|club)/.test(location.hash))) return;
    if (document.body.classList.contains('cart-open') || document.body.classList.contains('menu-open') || $('#modal') || $('#search-ov') || document.hidden) { setTimeout(show, 4000); return; }
    if (!force) { try { localStorage.setItem(POP_KEY, String(Date.now())); sessionStorage.setItem(POP_KEY, '1'); } catch {} }
    openSheet(force ? S.clubSheet() : S.clubIntro());
  }, delay);
}
// The club sheet (join → code → welcome). On an unprompted pop-up the close button waits `xDelay` ms.
function openSheet(inner, xDelay = 0, cls = '') {
  closePromo(false); $('#promo-out')?.remove();
  const w = document.createElement('div'); w.id = 'promo'; w.className = 'promo-bg';
  render(w, html`<div class="supromo cs ${cls}" role="dialog" aria-modal="true" aria-labelledby="pr-t" tabindex="-1">${inner}</div>`);
  const x = $('.promo-x', w); if (x && xDelay) { x.hidden = true; setTimeout(() => { x.hidden = false; x.classList.add('show'); }, xDelay); }
  document.body.append(w); lockPage(); requestAnimationFrame(() => w.classList.add('in'));
  w.addEventListener('click', (e) => { if (e.target === w && !$('.promo-x', w)?.hidden) closePromo(); });
  promoRelease = trapFocus(w.firstElementChild, closePromo);
  setTimeout(() => w.firstElementChild?.focus({ preventScroll: true }), 40); // the sheet, not a field: no keyboard pops up on phones
}
const sheetStep = (tpl) => { const s = $('#promo .supromo'); if (!s) return null; render(s, tpl); s.scrollTop = 0; const x = $('.promo-x', s); if (x) x.classList.add('show'); return s; };
const showWelcome = (box) => { if (box) { box.classList.add('done'); render(box, S.clubWelcome()); } else openSheet(S.clubWelcome(), 0, 'done'); $('#promo .supromo')?.focus({ preventScroll: true }); };
let promoRelease;
// Closing glides the sheet away; opening another step replaces it at once.
function closePromo(soft = true) {
  const w = $('#promo'); if (!w) return;
  promoRelease?.(); promoRelease = null; unlockPage();
  if (!soft || matchMedia('(prefers-reduced-motion: reduce)').matches) { w.remove(); return; }
  w.id = 'promo-out'; w.classList.remove('in'); w.classList.add('out'); setTimeout(() => w.remove(), 480);
}

function maybeConsent() {
  try { if (JSON.parse(localStorage.getItem('say_consent') || 'null')?.v) return; } catch {}   // already answered on this device
  if (db.me() || location.hash.match(/^#\/(admin|orders|courier)/)) return;
  setTimeout(() => {
    if ($('.consent') || db.me() || /^#\/(admin|orders|courier)/.test(location.hash)) return;
    const d = document.createElement('div');
    d.className = 'consent'; d.setAttribute('role', 'region'); d.setAttribute('aria-labelledby', 'cs-t'); d.setAttribute('aria-live', 'polite');
    render(d, html`<button class="consent-x" data-action="consent" data-v="essential" aria-label="${t('close')}"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button>
      <span class="consent-ic" aria-hidden="true"><img src="assets/img/mark.webp" alt="" width="44" height="38"></span>
      <p><b id="cs-t">${t('consentTitle')}</b> ${t('consentText')}<a href="#/terms">${t('terms')}</a> ${getLang() === 'he' ? 'ואת' : 'and the'} <a href="#/privacy">${t('privacy')}</a>.</p>
      <div class="actions"><button class="btn sm" data-action="consent" data-v="all">${t('accept')}</button></div>`);
    document.body.append(d); requestAnimationFrame(() => document.documentElement.style.setProperty('--cs-h', d.offsetHeight + 'px'));
    d.addEventListener('click', (e) => { const b = e.target.closest('[data-action="consent"]'); if (!b) return; try { localStorage.setItem('say_consent', JSON.stringify({ v: b.dataset.v, at: Date.now() })); } catch {} d.classList.add('out'); setTimeout(() => d.remove(), 350); });
  }, 5000);
}

// ---------- Router ----------
const STAFF = { admin: ['admin', 'products'], orders: ['orders'], courier: ['courier', 'orders'] };
function route() {
  const parts = (location.hash.slice(2) || '').split('/').map(decodeURIComponent);
  const [a, b] = parts;
  const isBO = ['admin', 'orders', 'courier'].includes(a);
  document.body.classList.toggle('is-home', !a); // the home header floats over the hero photo
  if (document.body.classList.contains('cart-open')) closeCart(true); closeModal(); closeSearch(); qcClosed(); $$('body > .qc-tab, body > .qc').forEach((e) => e.remove());
  if (isBO) {
    if (!db.can(STAFF[a])) { state.authTab = 'login'; state.after = location.hash; location.hash = '#/account'; return; }
    let v;
    if (a === 'admin' && db.me().role === 'products' && b !== 'products') { location.hash = '#/admin/products'; return; }
    if (a === 'admin') v = b === 'products' ? A.productsAdmin(state.pcat, state.pq, state.pv, state.plim) : b === 'reports' ? A.reports(state.range, state.rall) : b === 'users' ? A.usersAdmin(state.uq, state.ur, state.ulim) : b === 'team' ? A.teamAdmin() : b === 'reviews' ? A.reviewsAdmin() : b === 'quotes' ? A.quotesAdmin({ qs: state.qs, qk: state.qk }) : b === 'biz' ? A.bizAdmin(state.bizList || null, state.bizPre) : A.dashboard(state.metric);
    if (a === 'admin' && b === 'biz' && !state.bizList) db.bizAccounts().then((l) => { state.bizList = l; if (location.hash === '#/admin/biz') rerender(); }).catch(() => { state.bizList = []; });
    if (a === 'orders') v = A.ordersBoard({ view: state.ov, month: state.om, q: state.oq, status: state.os, sel: state.sel, chan: state.oc || 'all' });
    if (a === 'courier') v = A.courierView(state.ctab);
    $('.consent')?.remove(); closePromo();
    render(app, v); applyStyleAttrs(); boEnhance(); document.title = 'SAY · Back Office'; liveFresh(true); if (a === 'orders' && state.focusOrder) setTimeout(showFocusOrder, 60); boWatch(); return;
  }
  let v, title = 'SAY Boutique';
  switch (a || '') {
    case '': v = S.home(); title = getLang() === 'he' ? 'SAY Boutique | הריח של ישראל' : 'SAY Boutique | The Scent of Israel'; break;
    case 'shop': v = S.shop(b, state.q, state.sort, parts[2] || '', state.f); title = `${t('shop')} | SAY Boutique`; break;
    case 'product': v = S.productPage(b, parts[2]); if (v) title = `${(db.product(b).name[getLang()])} | SAY Boutique`; break;
    case 'checkout': v = S.checkout(); if (db.LIVE) db.syncPerks().then((ch) => { if (ch && location.hash.startsWith('#/checkout')) rerender(); }).catch(() => {}); break;
    case 'done': v = state.lastOrder ? S.orderDone(state.lastOrder) : S.home(); break;
    case 'paid': if (!state.pay) state.pay = db.pendingPay(); v = state.pay ? S.payPage(state.payView || 'wait', state.payOrder) : S.home(); if (state.pay && !state.payView) checkPay(); break;
    case 'reset': state.emToken = b || ''; v = S.resetPage(true); title = (getLang() === 'he' ? 'סיסמה חדשה' : 'New password') + ' | SAY Boutique'; db.emailResetValid(b).then((ok) => { if (!ok && location.hash.startsWith('#/reset/')) render($('.auth-page')?.parentElement || app, S.resetPage(false)); }); break;
    case 'account': if (b === 'register' || (b === 'ws' && !db.me())) state.authTab = 'register'; if (db.isBiz() && !['addresses', 'profile'].includes(b)) { v = B.bizAccountPage(); if (db.LIVE) { liveFresh(); if (db.quotesStale()) db.syncQuotes().then(() => { if (location.hash.startsWith('#/account')) rerender(); }); } break; } v = S.account(db.me() && ['orders', 'addresses', 'profile'].includes(b) ? b : state.authTab, b === 'ws' ? 'ws' : 'retail'); if (db.me()) liveFresh(); break;
    case 'club': v = S.clubPage(); break;
    case 'business': v = S.businessPage(b || ''); break;
    case 'contact': v = S.contact(); break;
    case 'about': v = S.about(); break;
    case 'wholesale': case 'stores': case 'rental': {
      const k = a === 'wholesale' ? 'ws' : a === 'stores' ? 'shop' : 'rent';
      if (state.bzKind !== k) { state.bzKind = k; state.bz = { cat: '', q: '', lim: 36 }; }
      v = k === 'ws' ? B.wholesalePage(state.bz) : k === 'shop' ? B.storesPage(state.bz) : B.rentalPage();
      title = `${B.KINDS[k][getLang()] || B.KINDS[k].he} | SAY Boutique`;
      if (b === 'p' && db.product(parts[2])) state.bzOpen = parts[2];   // a shared product link opens its window
      break;
    }
    case 'reviews': v = S.reviewsPage(); break;
    case 'guide': v = S.guide(); break;
    case 'favorites': v = S.favorites(); title = (getLang() === 'he' ? 'המועדפים שלי' : 'My favourites') + ' | SAY Boutique'; break;
    case 'staff': location.hash = '#/account'; return;
    case 'finder': v = S.finder(state.finder); title = (getLang() === 'he' ? 'מציאת הריח שלי' : 'Scent finder') + ' | SAY Boutique'; break;
    case 'terms': v = Lg.terms(); break;
    case 'returns': v = Lg.returns(); break;
    case 'privacy': v = Lg.privacy(); break;
    case 'accessibility': v = Lg.accessibility(); break;
  }
  if (!v) v = html`<div class="wrap legal"><h1>404</h1><p>${t('notFound')}</p><a class="btn" href="#/">${t('backHome')}</a></div>`;
  render(app, html`${header()}<main id="main" tabindex="-1">${v}</main>${footer()}`);
  $$('#main .qc-tab, #main .qc').forEach((e) => document.body.append(e));   // above the header, outside the page's layer
  if (state.bzOpen) { const pid = state.bzOpen; state.bzOpen = ''; setTimeout(() => { modal(B.bizModal(pid, qk())); qmWire(); bzSync(); }, 60); }
  document.title = title;
  if (matchMedia('(max-width:800px)').matches) $$('.ftr-col').forEach((d) => d.removeAttribute('open'));
  const sw = $('.gx-track'); if (sw) {
    // Counter and thumbnails follow the photo; when the swipe settles, the photo picks its choice.
    let last = 0, tm;
    const mark = (i) => {
      const n = $('#pg-n'); if (n) n.textContent = Math.max(0, visSlides(sw).filter((x) => x.dataset.i).findIndex((x) => +x.dataset.i === i)) + 1;
      const rail = $('.gx-thumbs'); if (!rail) return;
      const bs = $$('button', rail); bs.forEach((x) => x.setAttribute('aria-pressed', +x.dataset.i === i));
      const b = bs.find((x) => +x.dataset.i === i); if (b && rail.scrollWidth > rail.clientWidth + 2) { const r = b.getBoundingClientRect(), rr = rail.getBoundingClientRect(); rail.scrollBy({ left: r.left + r.width / 2 - (rr.left + rr.width / 2), behavior: 'smooth' }); }
    };
    sw.addEventListener('scroll', () => {
      const f = visSlides(sw)[Math.round(Math.abs(sw.scrollLeft) / sw.clientWidth)];
      if (f?.dataset.i && +f.dataset.i !== last) { last = +f.dataset.i; mark(last); }
      sw.closest('.gx')?.classList.toggle('on-pick', !!f?.classList.contains('gx-pick')); // its own caption takes the counter's place
      clearTimeout(tm); tm = setTimeout(() => { if (Date.now() - choiceMove > 1200) pickFromSlide(f); }, 160);
    }, { passive: true });
  }
  applyA11y(); applyStyleAttrs(); centerTabs(); startTicker(); bars(); startSlides(); startCatRail(); reelMotion(); floaters(); observeReveal(); observeBuy(); watchRails(); markCached(); fitPrices(); settleFilms(); if (menuPics) loadMenuPics();
}

// Films wait for the photos in view: the still frame shows at once and the film follows, so the photos never queue
// behind megabytes of video on a phone connection.
let settleTok = 0;
function settleFilms() {
  const tok = ++settleTok; const vids = $$('video[data-src], video[data-poster]'); if (!vids.length) return;
  const go = () => { if (tok !== settleTok) return; $$('video[data-poster]').forEach((v) => { v.poster = v.dataset.poster; v.removeAttribute('data-poster'); }); $$('video[data-src]').forEach((v) => { v.src = v.dataset.src; v.removeAttribute('data-src'); if (v.autoplay && !v.closest('.hh-s:not(.on)')) v.play().catch(() => {}); }); filmAutoplay(); };
  const waiting = $$('#main img').filter((i) => !i.complete && i.getBoundingClientRect().top < innerHeight * 1.2 && i.getBoundingClientRect().bottom > 0);
  if (!waiting.length) { setTimeout(go, 150); return; }
  let left = waiting.length; const one = () => { if (--left <= 0) go(); };
  waiting.forEach((i) => { i.addEventListener('load', one, { once: true }); i.addEventListener('error', one, { once: true }); });
  setTimeout(go, 2500);
}
// The phone menu's photos load once the page itself has settled (or the moment the menu opens).
let menuPics = false;
function loadMenuPics() { menuPics = true; $$('#nav img[data-src]').forEach((i) => { i.src = i.dataset.src; i.removeAttribute('data-src'); }); }
addEventListener('load', () => setTimeout(() => (window.requestIdleCallback || setTimeout)(loadMenuPics), 3000), { once: true });

// Card price rows stay on one line: where a sale row is too wide, drop the sale pill, then (rarely) the struck price.
function fitPrices() {
  requestAnimationFrame(() => {
    const all = $$('.card.pc .cp .price'); all.forEach((x) => x.classList.remove('fit1', 'fit2'));
    const over = (x) => x.scrollWidth > x.clientWidth + 1;
    const a = all.filter(over); a.forEach((x) => x.classList.add('fit1'));
    a.filter(over).forEach((x) => x.classList.add('fit2'));
  });
}
let fitT; addEventListener('resize', () => { clearTimeout(fitT); fitT = setTimeout(fitPrices, 200); });
document.fonts?.ready.then(fitPrices);

// Category tabs: the open category sits in the middle of the row, not cut off at its edge.
function centerTabs() {
  $$('.cat-pills[data-center]').forEach((row) => { const a = row.querySelector('[aria-current="true"]'); if (!a) return;
    const r = row.getBoundingClientRect(), b = a.getBoundingClientRect(); row.scrollLeft += (b.left + b.width / 2) - (r.left + r.width / 2); });
}
// Back office: cards rise in as they scroll into view, numbers count up once per page visit.
let boObs, boLast = '';
function boEnhance() {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('a11y-stop');
  const els = $$('.ax .ax-r'); const fresh = boLast !== location.hash; boLast = location.hash;
  if (still || !fresh || !('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('in')); return; }
  const he2 = getLang() === 'he';
  const count = (el) => { const to = +el.dataset.count; if (!to || el.dataset.done) return; el.dataset.done = '1'; const fmt = el.dataset.fmt === 'm' ? (v) => money(v, getLang()) : (v) => Math.round(v).toLocaleString(he2 ? 'he-IL' : 'en-GB'); const t0 = performance.now(); const dur = 900;
    const step = (t) => { const k = Math.min(1, (t - t0) / dur); el.textContent = fmt(Math.round(to * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); };
  boObs?.disconnect();
  boObs = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; e.target.classList.add('in'); $$('.ax-num[data-count]', e.target).forEach(count); boObs.unobserve(e.target); }), { rootMargin: '0px 0px -6% 0px' });
  els.forEach((e) => boObs.observe(e));
}
// Fade-in on scroll (skipped when reduced motion / a11y "stop animations" is on).
let revealObs;
function observeReveal() {
  const els = $$('.reveal');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('a11y-stop');
  if (still || !('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('in')); return; }
  revealObs?.disconnect();
  revealObs = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); revealObs.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  els.forEach((e) => revealObs.observe(e));
}
// Scent-library preview follows hover/focus.
const famPreview = (e) => { const a = e.target.closest?.('[data-fam-img]'); const img = $('#fam-preview'); if (!a || !img) return; img.src = a.dataset.famImg; $$('[data-fam-img]').forEach((x) => x.classList.toggle('on', x === a)); };
document.addEventListener('mouseover', famPreview); document.addEventListener('focusin', famPreview);
// Header tucks away while scrolling down and returns on scroll up.
let lastY = 0;
addEventListener('scroll', () => {
  const y = scrollY; const b = document.body;
  b.classList.toggle('scrolled', y > 40);

  lastY = y;
}, { passive: true });

// Product page: a pinned bar with the live price and a gold "add to cart" whenever the main button is out of view
// (on phones also before it is reached, so the button is always at hand).
let buyObs;
let swapPending = null; // an upgrade picked in the bag sheet that still needs a choice on the product page
// Takes one of the line that an upgrade replaces out of the bag.
// Takes the replaced item out of the bag: one unit, or the whole line (an upgrade to the bigger bottle swaps every unit). Returns how many left.
function dropLine({ from, fsize, fopt }, all = false) { const c = db.cart(); const i = c.findIndex((l) => l.pid === from && l.size === fsize && (l.opt || '') === (fopt || '')); if (i < 0) return 0; const n = all ? c[i].qty : 1; if (c[i].qty > n) c[i].qty -= n; else c.splice(i, 1); db.saveCart(c); return n; }
function observeBuy() {
  buyObs?.disconnect(); $('.buy-bar')?.remove();
  const btn = $('form[data-form="add"] [type="submit"]'); const p = location.hash.startsWith('#/product/') && db.product(location.hash.split('/')[2]);
  if (!btn || !p) return;
  const bar = document.createElement('div'); bar.className = 'buy-bar'; bar.setAttribute('aria-hidden', 'true');
  render(bar, html`<div class="wrap"><span class="bb-name">${p.name[getLang()]}</span><span class="bb-price"><b class="bb-now" id="bb-price"></b><s class="bb-was"></s></span><button class="btn bb-go" data-action="buy-bar" tabindex="-1"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h2.2l2.1 10.2a1.5 1.5 0 001.5 1.2h8.6a1.5 1.5 0 001.5-1.1L21 8H6.1"/><circle cx="9.5" cy="19.5" r="1.3"/><circle cx="17" cy="19.5" r="1.3"/></svg><span>${t('addToCart')}</span></button></div>`);
  document.body.append(bar); barPrice();
  const phone = matchMedia('(max-width:860px)');
  buyObs = new IntersectionObserver(([e]) => bar.classList.toggle('on', !e.isIntersecting && (e.boundingClientRect.top < 0 || phone.matches)));
  buyObs.observe(btn);
}
// The skins open as one swipeable row in place of the gift banner, so the photo above stays in view while choosing.
function skinRail(open) {
  const w = $('#sk-wrap'); const box = w?.closest('.sk-box'); if (!w) return; const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  w.hidden = !open; box?.classList.toggle('open', open); $('.skg-btn')?.setAttribute('aria-expanded', String(open));
  if (open) {
    const g = $('.sk-grid', w); const on = $('[data-input="skin"]:checked', w)?.closest('.sk');
    if (g && on) { const a = on.getBoundingClientRect(); const c = g.getBoundingClientRect(); g.scrollBy({ left: a.left + a.width / 2 - (c.left + c.width / 2), behavior: 'auto' }); }
    requestAnimationFrame(() => fitPhotoRail(calm ? 'auto' : 'smooth'));
    $('[data-input="skin"]', on || w)?.focus({ preventScroll: true });
  } else $('.skg-btn')?.focus({ preventScroll: true });
}
// The pinned bar repeats the price (and the struck price) of the version on screen; it steps aside for a version priced on request.
function barPrice() {
  const bar = $('.buy-bar'); if (!bar) return;
  $('.bb-now', bar).textContent = $('.pp-now')?.textContent || '';
  const was = $('.pp-was'); $('.bb-was', bar).textContent = was && !was.hidden ? $('s', was)?.textContent || '' : '';
  bar.classList.toggle('off', !!$('.pdp .buy-row')?.hidden || !!$('.pdp .buy-row .btn')?.disabled);
}
function go() {
  const run = () => {
    const prevY = lockY ?? scrollY; unlockPage(false); route();
    if (!go.keep) { scrollTo({ top: 0, behavior: 'instant' }); $('#main')?.focus({ preventScroll: true }); } else scrollTo({ top: prevY, behavior: 'instant' });
    go.keep = false;
  };
  // Moving between pages: a soft cross-fade (the old page fades out, the new one rises in) where the browser supports it.
  const soft = !go.keep && go.ready && document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches && !document.documentElement.classList.contains('a11y-stop');
  go.ready = true;
  if (!soft) { run(); return; }
  const root = document.documentElement; root.classList.add('vt');
  const soft_run = () => { run(); $('#main')?.classList.add('vt-in'); }; // the cross-fade already brings the page in
  try { const vt = document.startViewTransition(soft_run); vt.ready.catch(() => {}); vt.finished.finally(() => root.classList.remove('vt')); } catch { root.classList.remove('vt'); run(); }   // a skipped transition (fast taps) is not an error
}
const rerender = () => { go.keep = true; go(); };
// Live: orders (back office, my account) and club points come from the server; the page redraws when they arrive.
let freshBusy = false;
function afterLogin(u) {
  const back = state.after; state.after = '';
  const a = back && (back.slice(2).split('/')[0] || '');
  if (back && STAFF[a] && db.can(STAFF[a])) return back;
  if (back && !STAFF[a] && !db.STAFF_ROLES.includes(u.role)) return back;   // e.g. the wholesale page, to see their prices
  return { admin: '#/admin', products: '#/admin/products', orders: '#/orders', courier: '#/courier' }[u.role] || '#/account';
}
// The order from the owner's SMS: open it once the orders are loaded, and make its card glow.
function showFocusOrder() {
  const num = state.focusOrder; if (!num || !location.hash.startsWith('#/orders')) return;
  const o = db.orders().find((x) => x.num === num);
  if (!o) { if (!db.LIVE || !db.ordersStale()) state.focusOrder = 0; return; }   // live: wait for the list, the next render tries again
  state.focusOrder = 0;
  const el = $(`[data-action="order-view"][data-id="${o.id}"]`);
  if (el) { el.classList.add('o-flash'); el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
  modal(A.orderModal(o.id));
}
const genPw = () => { const a = 'abcdefghjkmnpqrstuvwxyz23456789'; const r = crypto.getRandomValues(new Uint32Array(8)); return [...r].map((n) => a[n % a.length]).join(''); };
const bizErr = (er) => { const he = getLang() === 'he'; const m = er?.message || '';
  return ({ exists: he ? 'כבר יש חשבון עם האימייל הזה' : 'Email already registered', phoneExists: he ? 'כבר יש חשבון עם הטלפון הזה' : 'Phone already registered', notReady: he ? 'הסליקה עוד לא מחוברת (חסרים פרטי Cardcom)' : 'Payments not connected yet', paid: he ? 'ההזמנה כבר שולמה' : 'Already paid', empty: he ? 'לא נשארו פריטים בהזמנה' : 'No items left', total: he ? 'הסכום חייב להיות גדול מ־0' : 'Total must be above 0', details: he ? 'חסרים פרטים' : 'Missing details', pass: he ? 'סיסמה לא תקינה' : 'Invalid password', denied: he ? 'אין הרשאה' : 'Not allowed', network: he ? 'אין חיבור — נסו שוב' : 'No connection — try again' })[m] || (he ? 'משהו השתבש, נסו שוב' : 'Something went wrong, try again'); };
function qoSum() { const rows = $$('#qo-rows .be-row'); if (!rows.length) return; const t = rows.reduce((a, r) => a + (+$('[name="qty"]', r).value || 0) * (+$('[name="price"]', r).value || 0), 0); const o = $('#qo-sum'); if (o) o.textContent = t ? new Intl.NumberFormat(getLang() === 'he' ? 'he-IL' : 'en-IL', { style: 'currency', currency: 'ILS', maximumFractionDigits: 2 }).format(t) : '—'; }
function liveFresh(bo = false) {
  if (!db.LIVE || freshBusy) return;
  const jobs = [];
  if (db.ordersStale()) jobs.push(db.syncOrders());
  if (bo && db.can(['admin', 'orders']) && db.quotesStale()) jobs.push(db.syncQuotes());
  if (bo && db.can(['products']) && !state.costs) { state.costs = true; jobs.push(db.loadCosts()); }
  if (!bo && db.perksStale()) jobs.push(db.syncPerks().catch(() => {}));
  if (!jobs.length) return;
  freshBusy = true; const h = location.hash;
  Promise.all(jobs).finally(() => { freshBusy = false; if (location.hash === h) rerender(); });
}
// Back office: a popup for every new order or quote request (checked every 45 seconds), and once a day a reminder
// of offers that were sent and not answered yet (for up to a week, until "I made contact").
const boSeen = () => { try { return JSON.parse(localStorage.getItem('say9_boseen') || 'null'); } catch { return null; } };
function boWatch() {
  if (!db.can(['admin', 'orders'])) return;
  if (!boWatch.t) boWatch.t = setInterval(() => { if (!document.hidden && /^#\/(admin|orders)/.test(location.hash)) { if (db.LIVE) Promise.all([db.syncOrders(), db.syncQuotes()]).then(boCheck, () => {}); else boCheck(); } }, 45_000);
  boCheck();
  const day = new Date().toDateString();
  clearTimeout(boWatch.r);   // wait for the page to settle (sign-in redirects render twice)
  boWatch.r = setTimeout(() => { if (/^#\/(admin|orders)/.test(location.hash) && localStorage.getItem('say9_remind') !== day && (db.followUps().length || db.quotes().some((q) => q.status === 'new')) && !$('#modal')) { localStorage.setItem('say9_remind', day); modal(A.remindModal()); } }, 1200);
}
function boCheck() {
  if (!db.can(['admin', 'orders'])) return;
  const seen = boSeen(); const now = Date.now();
  const os = db.orders().filter((o) => o.status === 'new' || o.status === 'awaiting'); const qs = db.quotes().filter((q) => q.status === 'new');
  if (!seen) { localStorage.setItem('say9_boseen', JSON.stringify({ at: now, ids: [] })); return; } // first visit on this device: no flood of old items
  const fresh = [...os.filter((o) => o.date > seen.at && !seen.ids.includes(o.id)).map((o) => ({ type: 'o', id: o.id, num: o.num, who: o.customer.company || o.customer.name, total: o.total, at: o.date })),
    ...qs.filter((q) => q.date > seen.at && !seen.ids.includes(q.id)).map((q) => ({ type: 'q', id: q.id, num: q.num, who: q.customer.company || q.customer.name, at: q.date }))].sort((x, y) => y.at - x.at);
  if (!fresh.length) return;
  localStorage.setItem('say9_boseen', JSON.stringify({ at: seen.at, ids: [...fresh.map((x) => x.id), ...seen.ids].slice(0, 200) }));
  $('.np')?.remove(); const w = document.createElement('div'); render(w, A.newPop(fresh)); document.body.append(w.firstElementChild);
  try { navigator.vibrate?.(120); } catch {}
  if (/^#\/(admin|orders)/.test(location.hash) && !$('#modal')) rerender();
}
// Back from Cardcom: ask the shop a few times (the bank's answer can take a moment), then show the result.
async function checkPay() {
  const p = state.pay; if (!p || checkPay.busy) return; checkPay.busy = true;
  let o = null;
  try {
    for (let i = 0; i < (p.failed ? 1 : 8); i++) {
      try { o = await db.payStatus(p.id, p.key); } catch (e) { if (e.message === 'notFound') break; }
      if (o && o.payment !== 'pending') break;
      await new Promise((r) => setTimeout(r, i < 3 ? 1500 : 3000));
    }
  } finally { checkPay.busy = false; }
  if (state.pay !== p) return;
  state.payOrder = o;
  if (o?.payment === 'paid') { state.lastOrder = o; state.pay = null; state.payView = ''; refreshCart(); if (location.hash.startsWith('#/paid')) location.replace('#/done'); return; }
  state.payView = o?.payment === 'failed' || p.failed ? 'failed' : 'pending';
  if (location.hash.startsWith('#/paid')) rerender();
}
const bars = () => $$('.pbar').forEach((b) => (b.style.transform = `scaleX(${b.dataset.ratio})`));

// ---------- Cart drawer ----------
let releaseDrawer;
let lockY = null;
function lockPage() { if (lockY !== null || document.body.classList.contains('menu-open')) return; lockY = window.scrollY; document.body.style.top = `-${lockY}px`; document.body.classList.add('page-lock'); }
function unlockPage(restore = true) { if (lockY === null) return; const y = lockY; lockY = null; document.body.classList.remove('page-lock'); document.body.style.top = ''; if (restore) window.scrollTo({ top: y, behavior: 'instant' }); }
const deskCart = () => matchMedia('(min-width: 901px)').matches;
let cartLock = false;
function openCart() {
  const d = $('#drawer'); if (!d) return;
  render(d, S.cartDrawer()); bars();
  if (document.body.classList.contains('cart-open')) return;
  const side = deskCart(); document.body.classList.add('cart-open'); document.body.classList.toggle('cart-side', side); d.setAttribute('aria-modal', String(!side));
  if (side) {
    const prev = document.activeElement; const key = (e) => { if (e.key === 'Escape' && !$('#modal') && !$('#search-ov')) closeCart(); };
    document.addEventListener('keydown', key); releaseDrawer = () => { document.removeEventListener('keydown', key); if (prev?.isConnected && d.contains(document.activeElement)) prev.focus({ preventScroll: true }); };
    $('[data-action="cart-close"]', d)?.focus({ preventScroll: true });
  } else { cartLock = true; lockPage(); releaseDrawer = trapFocus(d, closeCart); }
}
function closeCart(nav) { document.body.classList.remove('cart-open', 'cart-side'); releaseDrawer?.(); releaseDrawer = null; if (cartLock) { cartLock = false; unlockPage(!nav); } }
const refreshCart = () => { const d = $('#drawer'); if (d && document.body.classList.contains('cart-open')) { render(d, S.cartDrawer()); bars(); } const n = db.cart().reduce((a, l) => a + l.qty, 0); const btn = $('[data-action="cart-open"]'); if (btn) { btn.setAttribute('aria-label', `${t('cart')} (${n})`); $('.badge', btn)?.remove(); if (n) btn.insertAdjacentHTML('beforeend', `<span class="badge" aria-hidden="true">${n}</span>`); } };
document.addEventListener('cart', refreshCart);
document.addEventListener('cart', () => { const n = db.cart().reduce((a, l) => a + l.qty, 0); $$('.qv-cn').forEach((e) => { e.textContent = n || ''; e.hidden = !n; }); });

// ---------- Added to the bag: no jump to the bag — the photo shrinks and flies into the bag icon, which gives a little shake ----------
const FLY_CALM = matchMedia('(prefers-reduced-motion: reduce)');
const onScreen = (r) => r && r.width > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
// Where the photo lands: the bag in the open quick view, the sheet's own bag button, else the header bag.
function cartTarget() {
  const vis = (e) => e && onScreen(e.getBoundingClientRect());
  if ($('#modal .qv-bg:not(.bye)')) { const q = $$('#modal .qv-bg:not(.bye) .qv-cart').pop(); return vis(q) ? q : null; }
  if ($('#modal')) { const u = $('#modal .up-cart'); return vis(u) ? u : null; }
  if (document.body.classList.contains('cart-open')) return null;
  const h = $$('[data-action="cart-open"]').find(vis); return h || null;
}
function shakeCart(t) { if (!t) return; t.classList.remove('cart-hit'); void t.offsetWidth; t.classList.add('cart-hit'); clearTimeout(t._hit); t._hit = setTimeout(() => t.classList.remove('cart-hit'), 900); }
// src: the product photo (or what holds it); from: where to start when that photo is off screen (the button just tapped).
function flyToCart(src, from) {
  const im = src ? (src.matches?.('img, video') ? src : src.querySelector?.('img, video')) : null;
  const url = im ? (im.tagName === 'VIDEO' ? im.poster : im.currentSrc || im.src) : '';
  let box = (im || src)?.getBoundingClientRect?.(); if (!onScreen(box) && from) box = from.getBoundingClientRect();
  requestAnimationFrame(() => {
    const to = cartTarget(); if (!to) return;
    if (FLY_CALM.matches || !onScreen(box) || !url) { shakeCart(to); return; }
    const r = to.getBoundingClientRect(); const sz = Math.round(Math.min(170, Math.max(64, Math.min(box.width, box.height))));
    const x0 = box.left + box.width / 2 - sz / 2, y0 = box.top + box.height / 2 - sz / 2;
    const dx = r.left + r.width / 2 - (x0 + sz / 2), dy = r.top + r.height / 2 - (y0 + sz / 2);
    const g = document.createElement('div'); g.className = 'fly'; g.setAttribute('aria-hidden', 'true');
    const i = new Image(); i.alt = ''; i.decoding = 'async'; i.src = url; g.append(i);
    Object.assign(g.style, { left: `${x0}px`, top: `${y0}px`, width: `${sz}px`, height: `${sz}px` });
    document.body.append(g);
    const k = 24 / sz; const T0 = 760;
    const ax = g.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(0)', offset: 0.18 }, { transform: `translateX(${dx}px)` }], { duration: T0, easing: 'cubic-bezier(.5,0,.25,1)', fill: 'forwards' });
    i.animate([{ transform: 'translateY(0) scale(1)', opacity: 1, borderRadius: '18px' }, { transform: 'translateY(0) scale(.62)', opacity: 1, borderRadius: '22px', offset: 0.18 }, { transform: `translateY(${dy}px) scale(${k})`, opacity: 0.9, borderRadius: '50%' }], { duration: T0, easing: 'cubic-bezier(.6,0,.75,.55)', fill: 'forwards' });
    ax.finished.then(() => { g.remove(); shakeCart(to); }).catch(() => g.remove());
  });
  return FLY_CALM.matches ? 0 : 780;
}
// The photo on screen in the product gallery.
const galleryShot = () => { const g = $('.pdp .gx-stage'); if (!g) return null; const gr = g.getBoundingClientRect(); let best = null, bs = 0;
  $$('img', g).forEach((i) => { const r = i.getBoundingClientRect(); const w = Math.min(r.right, gr.right) - Math.max(r.left, gr.left), h = Math.min(r.bottom, gr.bottom) - Math.max(r.top, gr.top); const a = w > 0 && h > 0 ? w * h : 0; if (a > bs) { bs = a; best = i; } }); return best; };

// Bar widths / heat levels are passed as data attributes and applied through CSSOM (strict CSP: no inline style attributes).
function applyStyleAttrs(root = document) {
  $$('[style-w]', root).forEach((e) => (e.style.width = e.getAttribute('style-w') + '%'));
  $$('[style-a]', root).forEach((e) => e.style.setProperty('--a', e.getAttribute('style-a')));
  $$('[style-h]', root).forEach((e) => e.style.setProperty('--h', e.getAttribute('style-h') / 100));
  $$('[style-d]', root).forEach((e) => e.style.setProperty('--d', e.getAttribute('style-d')));
}

// Images: mark loaded ones (fade-in, hover swaps only when ready) and retry a failed image once.
const fitArch = (i) => { const a = i.closest('.lbl-arch'); if (a && i.classList.contains('m1') && i.naturalWidth) a.classList.toggle('wide', i.naturalWidth / i.naturalHeight > 1.3); };
document.addEventListener('load', (e) => { if (e.target.tagName === 'IMG') { e.target.classList.add('ld'); fitArch(e.target); } }, true);
document.addEventListener('error', (e) => {
  const i = e.target; if (i.tagName !== 'IMG' || i.dataset.retry) return;
  i.dataset.retry = '1'; const src = i.getAttribute('src'); i.removeAttribute('srcset');
  setTimeout(() => { i.src = src + (src.includes('?') ? '&' : '?') + 'r=' + Date.now(); }, 400);
}, true);
// Images already in cache fire 'load' before listeners see them.
const markCached = () => $$('img').forEach((i) => { if (i.complete && i.naturalWidth) { i.classList.add('ld'); fitArch(i); } });
// Horizontal rails: native lazy-loading ignores sideways scrolling, so load a rail's images once it nears the viewport.
const railObs = 'IntersectionObserver' in window ? new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) { en.target.querySelectorAll('img[loading="lazy"]').forEach((im) => (im.loading = 'eager')); railObs.unobserve(en.target); } }), { rootMargin: '300px' }) : null;
const watchRails = () => railObs && $$('.rail').forEach((r) => railObs.observe(r));

// ---------- Back-office command palette (Ctrl/⌘+K) ----------
let ckRelease;
function openPalette() {
  if ($('#cmdk')) return;
  const w = document.createElement('div'); w.id = 'cmdk'; w.className = 'cmdk-bg';
  render(w, html`<div class="cmdk" role="dialog" aria-modal="true" aria-label="${getLang() === 'he' ? 'חיפוש ופקודות' : 'Search & commands'}">
    <input id="ck-q" type="search" autocomplete="off" placeholder="${getLang() === 'he' ? 'מה לעשות? חפשו הזמנה, מוצר, לקוח או פעולה' : 'Search orders, products, customers or actions'}" data-input="ck-q">
    <div class="ck-list" id="ck-list">${A.palette('')}</div>
    <p class="ck-foot"><kbd>↑</kbd><kbd>↓</kbd> ${getLang() === 'he' ? 'ניווט' : 'navigate'} · <kbd>Enter</kbd> ${getLang() === 'he' ? 'בחירה' : 'select'} · <kbd>Esc</kbd> ${getLang() === 'he' ? 'סגירה' : 'close'}</p></div>`);
  document.body.append(w); markActive(0);
  ckRelease = trapFocus(w.firstElementChild, closePalette);
  setTimeout(() => $('#ck-q')?.focus(), 30);
}
function closePalette() { const w = $('#cmdk'); if (!w) return; w.remove(); ckRelease?.(); ckRelease = null; }
function markActive(i) { const it = $$('#ck-list .ck-i'); it.forEach((x, k) => x.classList.toggle('act', k === i)); it[i]?.scrollIntoView({ block: 'nearest' }); }
document.addEventListener('keydown', (e) => {
  const bo = /^#\/(admin|orders|courier)/.test(location.hash);
  if (bo && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); $('#cmdk') ? closePalette() : openPalette(); return; }
  if (!$('#cmdk')) return;
  const it = $$('#ck-list .ck-i'); let i = it.findIndex((x) => x.classList.contains('act'));
  if (e.key === 'ArrowDown') { e.preventDefault(); markActive(Math.min(it.length - 1, i + 1)); }
  if (e.key === 'ArrowUp') { e.preventDefault(); markActive(Math.max(0, i - 1)); }
  if (e.key === 'Enter' && e.target.id === 'ck-q') { e.preventDefault(); it[i]?.click(); }
});

// ---------- Search overlay ----------
let releaseSearch;
function openSearch() {
  closeSearch();
  const w = document.createElement('div'); w.className = 'search-ov'; w.id = 'search-ov';
  w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-label', t('search'));
  render(w, S.searchPanel());
  document.body.append(w); document.body.classList.add('no-scroll');
  requestAnimationFrame(() => w.classList.add('in'));
  releaseSearch = trapFocus(w, closeSearch);
  setTimeout(() => $('#sq')?.focus(), 60);
}
function closeSearch() {
  const w = $('#search-ov'); if (!w) return;
  document.body.classList.remove('no-scroll'); w.remove(); releaseSearch?.(); releaseSearch = null;
}
const runSearch = debounce((q) => { const r = $('#search-results'); if (r) render(r, S.searchResults(q)); }, 120);

// ---------- Mobile menu drawer: locked page, inner scroll, swipe/backdrop/Esc to close, position restored ----------
let menuY = 0, menuRelease = null;
function openMenu() {
  const nav = $('#nav'); if (!nav || nav.classList.contains('open')) return;
  menuY = window.scrollY; document.body.style.top = `-${menuY}px`; document.body.classList.add('menu-open');
  loadMenuPics(); nav.classList.add('open'); nav.scrollTop = 0; $('[data-action="menu"]')?.setAttribute('aria-expanded', 'true');
  menuRelease = trapFocus(nav, closeMenu);
}
function closeMenu() {
  const nav = $('#nav'); if (!nav || !nav.classList.contains('open')) return;
  nav.classList.remove('open'); document.body.classList.remove('menu-open'); document.body.style.top = '';
  window.scrollTo({ top: menuY, behavior: 'instant' }); $('[data-action="menu"]')?.setAttribute('aria-expanded', 'false'); menuRelease?.(); menuRelease = null;
}
// Drag-to-close: the drawer follows the finger from anywhere on screen; release past 30% (or a quick flick) closes it.
let drag = null;
document.addEventListener('touchstart', (e) => {
  if (e.touches.length !== 1) return;
  const m = $('#nav')?.classList.contains('open'); const c = !m && document.body.classList.contains('cart-open') && !$('#modal');
  if (!m && !c) return; const nav = m ? $('#nav') : $('#drawer');
  if (c && e.target.closest('.cd-recs, .rail, input, .qty')) return;
  drag = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now(), dx: 0, axis: null, w: nav.offsetWidth, cart: c, el: nav, bg: m ? $('.nav-bg') : $('.drawer-bg') };
}, { passive: true });
document.addEventListener('touchmove', (e) => {
  if (!drag) return; const nav = drag.el; const bg = drag.bg;
  const dx = e.touches[0].clientX - drag.x, dy = e.touches[0].clientY - drag.y;
  if (!drag.axis) { if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return; drag.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'; if (drag.axis === 'x') { nav.classList.add('dragging'); bg?.classList.add('dragging'); } }
  if (drag.axis !== 'x') { if (!drag.cart && !e.target.closest('#nav')) e.preventDefault(); return; }
  e.preventDefault();
  const dir = (document.dir === 'rtl' ? 1 : -1) * (drag.cart ? -1 : 1); const off = Math.max(0, dx * dir); drag.dx = off;
  nav.style.setProperty('transform', `translateX(${off * dir}px)`, 'important'); if (bg) bg.style.setProperty('opacity', String(Math.max(0, 1 - off / drag.w)), 'important');
}, { passive: false });
document.addEventListener('touchend', () => {
  if (!drag) return; const d = drag; const nav = d.el; const bg = d.bg; drag = null;
  if (d.axis !== 'x') return;
  nav.classList.remove('dragging'); bg?.classList.remove('dragging'); nav.style.removeProperty('transform'); bg?.style.removeProperty('opacity');
  const fast = d.dx / Math.max(1, Date.now() - d.t) > 0.5;
  if (d.dx > d.w * 0.3 || (fast && d.dx > 40)) (d.cart ? closeCart : closeMenu)();
}, { passive: true });
window.addEventListener('hashchange', () => { if ($('#nav')?.classList.contains('open')) { menuY = 0; closeMenu(); } });

// ---------- Modal ----------
let releaseModal;
function modal(tpl) { closeModal(true); const w = document.createElement('div'); w.id = 'modal'; render(w, tpl); document.body.append(w); releaseModal = trapFocus(w.firstElementChild, escModal); lockPage(); }
// Escape closes the top layer first (a scent's quick view, the all-scents window), then the sheet.
function escModal() { const top = $$('#modal .ao-bg:not(.bye), #modal .qv-bg:not(.bye)').pop(); if (top) closeLayer(top); else closeModal(); }
// Closing fades the popup out (a swap to another popup, `keep`, is instant). The fading copy loses its id at once,
// so nothing mistakes it for the open popup.
function closeModal(keep) {
  const m = $('#modal'); const had = !!m;
  if (m) { if (keep || matchMedia('(prefers-reduced-motion: reduce)').matches) m.remove(); else { m.removeAttribute('id'); m.classList.add('modal-out'); m.inert = true; setTimeout(() => m.remove(), 260); } }
  releaseModal?.(); releaseModal = null; if (had && !keep && !(document.body.classList.contains('cart-open') && cartLock) && !$('#promo')) unlockPage(); }

// ---------- Events (delegated; no inline handlers → strict CSP) ----------
document.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-action]'); if (!el) return;
  const { action, id } = el.dataset;
  if (el.closest('#cmdk') && action !== 'cmdk-close') closePalette();
  switch (action) {
    case 'lang': setLang(getLang() === 'he' ? 'en' : 'he'); rerender(); break;
    case 'menu': openMenu(); break;
    case 'menu-close': closeMenu(); break;
    case 'cart-open': if (document.body.classList.contains('cart-side')) closeCart(); else openCart(); break;
    case 'search-open': if ($('#nav').classList.contains('open')) { $('#nav').classList.remove('open'); $('[data-action="menu"]').setAttribute('aria-expanded', 'false'); } openSearch(); break;
    case 'filter-open': modal(S.filterSheet(state.f, location.hash.split('/')[2] || '')); break;
    case 'filter-clear': state.f = {}; rerender(); break;
    case 'pk-fill': { const box = $('.pk-groups'); const max = +box.dataset.max; const all = $$('[data-input="pick"]'); let need = max - all.filter((c) => c.checked && !c.dataset.x).length; if (need <= 0) break;
      const rank = (c) => (/מלון|hotel/i.test(c.closest('.pk-g')?.textContent || '') ? 0 : 1); const pool = all.filter((c) => !c.checked && !c.disabled).sort((a, b) => rank(a) - rank(b));
      if (pool.length < need) { toast(getLang() === 'he' ? 'לא הצלחנו להשלים את הערכה כרגע. בחרו ניחוח אחר או נסו שוב.' : 'Could not complete the kit.'); break; }
      pool.slice(0, need).forEach((c) => { c.checked = true; c.closest('.pk-chip')?.classList.add('auto');  });
      pool[need - 1].dispatchEvent(new Event('change', { bubbles: true })); toast(getLang() === 'he' ? 'השלמנו לכם את הערכה — אפשר להחליף כל ריח' : 'Kit completed — swap any scent'); break; }
    case 'pk-swap': { const a = pkIn(el.dataset.from), b = pkIn(el.dataset.to); $('.pk-pop')?.remove(); if (a) { a.checked = false; a.closest('.pk-chip')?.classList.remove('auto'); } if (b) { b.checked = true; b.dispatchEvent(new Event('change', { bubbles: true })); b.nextElementSibling?.focus?.(); } toast(getLang() === 'he' ? 'הניחוח הוחלף' : 'Scent swapped'); break; }
    case 'pk-xtra': { const b = pkIn(el.dataset.v); $('.pk-pop')?.remove(); if (!b) break; b.checked = true; b.dataset.x = '1'; b.closest('.pk-chip')?.classList.add('xtra'); b.dispatchEvent(new Event('change', { bubbles: true })); toast(getLang() === 'he' ? 'נוספה תמצית נוספת למארז' : 'Extra scent added'); break; }
    case 'pk-xrm': { const b = pkIn(el.dataset.v); if (b) { b.checked = false; b.dispatchEvent(new Event('change', { bubbles: true })); } break; }
    case 'pk-pop-x': $('.pk-pop')?.remove(); break;
    case 'vipf-x': try { sessionStorage.setItem('say_vipf', '1'); } catch {} document.querySelector('.vipf')?.remove(); break;
    case 'ad-def': case 'ad-del': { const cur = (db.profileOf().full.addresses || []).slice(); const i = +el.dataset.i; if (action === 'ad-del') cur.splice(i, 1); else cur.forEach((x, k) => (x.def = k === i)); if (cur.length && !cur.some((x) => x.def)) cur[0].def = true; db.updateMe({ addresses: cur }); rerender(); break; }
    case 'zoom': openViewer(el); break;
    case 'lbx-step': $('.lbx')?._step?.(+el.dataset.d || 1); break;
    case 'lbx-close': { const w = $('.lbx'); w?._rel?.(); w?.remove(); document.body.classList.remove('no-scroll'); break; }
    case 'top': window.scrollTo({ top: 0, behavior: 'smooth' }); break;
    case 'club-start': { const sh = sheetStep(S.clubSheet()); sh?.focus({ preventScroll: true }); break; }
    case 'pw-eye': { const i = el.closest('.cs-in, .field')?.querySelector('input'); if (!i) break; const show = i.type === 'password'; i.type = show ? 'text' : 'password'; el.setAttribute('aria-pressed', String(show)); el.setAttribute('aria-label', getLang() === 'he' ? (show ? 'הסתרת הסיסמה' : 'הצגת הסיסמה') : (show ? 'Hide password' : 'Show password')); break; }
    case 'join-club': e.preventDefault(); if (document.body.classList.contains('cart-open')) $('[data-action="cart-close"]')?.click(); if ($('#nav')?.classList.contains('open')) $('[data-action="menu-close"]')?.click(); if (db.me()) { location.hash = '#/club'; break; } maybePromo(0, true); break;
    case 'gd-jump': e.preventDefault(); document.getElementById(el.dataset.t)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); break;
    case 'oil-add': { db.addToCart(id, el.dataset.size, 1); flyToCart(el.closest('.on-it')?.querySelector('img') || el, el); closeModal(); if (location.hash.startsWith('#/checkout')) rerender(); toast(getLang() === 'he' ? 'התמצית נוספה להזמנה' : 'Oil added'); break; }
    case 'oil-skip': { closeModal(); const f = $('form[data-form="checkout"]'); f?.requestSubmit(); break; }
    case 'cat-jump': { const t = document.querySelector(el.dataset.to); if (t) t.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); break; }
    case 'gl-quote': {
      const he = getLang() === 'he'; const num = (id) => parseFloat(String($(id)?.value || '').replace(',', '.'));
      const L2 = num('#gl-l'), W2 = num('#gl-w'); const err = $('#gl-err');
      if (!(L2 > 0 && L2 <= 600) || !(W2 > 0 && W2 <= 600)) { err.textContent = he ? 'נא לכתוב אורך ורוחב בסנטימטרים' : 'Please enter length and width in cm'; break; }
      const photo = $('[name="shape"]:checked')?.value === 'photo' || !!el.dataset.up;
      err.textContent = ''; const th = clean($('#gl-t')?.value || '', 40); const cap = photo ? clean($('#gl-cap')?.value || '', 80) : ''; const ded = photo ? '' : clean($('#gl-ded')?.value || '', 120); const note = clean($('#gl-n')?.value || '', 400); const fl = photo ? $('#gl-f')?.files?.[0] : null;
      if (photo && !el.dataset.up && !fl) { err.textContent = he ? 'צרפו את התמונה שתרצו להדפיס' : 'Please attach your photo'; break; }
      const hang = $('[name="hang"]')?.checked ? clean($('[name="hangc"]:checked')?.value || '', 20) : '';
      const txt = `שלום, אשמח להצעת מחיר ${photo && !el.dataset.up ? 'להדפסת תמונה שלי על זכוכית' : 'לתמונת זכוכית בהתאמה אישית'}\n${el.dataset.name && !(photo && !el.dataset.up) ? `דגם: ${clean(el.dataset.name, 80)}\n` : ''}מידה: ${L2} × ${W2} ס"מ\nעובי: ${th || '6 מ"מ – סטנדרט'}${cap ? `\nכיתוב: ${cap}` : ''}${ded ? `\nכיתוב / הקדשה: ${ded}` : ''}${hang ? `\nערכת תלייה: ${hang}` : ''}${note ? `\nהערות: ${note}` : ''}${fl ? '\n(מצורפת תמונה)' : ''}`;
      shareToWhatsApp(txt, fl);
      const done = $('.gl-done'); if (done) done.hidden = false; break; }
    case 'gl-share': { shareToWhatsApp(getLang() === 'he' ? 'שלום, מצורפת התמונה להזמנת תמונת הזכוכית שלי' : 'Hi, here is the photo for my glass order', state.glFile); break; }
    case 'film-toggle': { const v = el.parentElement.querySelector('video'); if (v.paused) { v.play().catch(() => {}); v.dataset.user = ''; } else { v.pause(); v.dataset.user = 'paused'; } el.parentElement.classList.toggle('paused', v.paused); break; }
    case 'film-sound': { const v = el.parentElement.querySelector('video'); v.muted = !v.muted; if (!v.muted && v.paused) v.play().catch(() => {}); el.setAttribute('aria-pressed', String(!v.muted)); el.classList.toggle('on', !v.muted); el.setAttribute('aria-label', getLang() === 'he' ? (v.muted ? 'הפעלת צליל' : 'השתקה') : (v.muted ? 'Turn sound on' : 'Mute')); break; }
    case 'reel-toggle': { const v = el.parentElement.querySelector('video'); const he = getLang() === 'he'; if (v.paused) { v.play(); el.setAttribute('aria-pressed', 'false'); el.setAttribute('aria-label', he ? 'עצירת הסרטון' : 'Pause video'); el.classList.remove('paused'); } else { v.pause(); el.setAttribute('aria-pressed', 'true'); el.setAttribute('aria-label', he ? 'הפעלת הסרטון' : 'Play video'); el.classList.add('paused'); } break; }
    case 'rv-ok': db.setReview(id, 'approved'); rerender(); break;
    case 'rv-hide': db.setReview(id, 'hidden'); rerender(); break;
    case 'rv-del': if (confirm(getLang() === 'he' ? 'למחוק את הביקורת?' : 'Delete review?')) { db.deleteReview(id); rerender(); } break;
    case 'mood': { const k = el.dataset.k; const cur = state.f.notes || []; state.f = { ...state.f, notes: cur.includes(k) ? cur.filter((x) => x !== k) : [k] }; rerender(); setTimeout(() => $('#oz-all')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60); break; }
    case 'cmdk-open': openPalette(); break;
    case 'cmdk-close': closePalette(); break;
    case 'goto-new': closePalette(); state.os = 'new'; state.ov = 'queue'; location.hash = '#/orders'; rerender(); break;
    case 'pv': state.pv = el.dataset.v; rerender(); break;
    case 'noop': { const cb = el.querySelector('input'); if (cb && e.target !== cb) { cb.checked = !cb.checked; cb.dispatchEvent(new Event('change', { bubbles: true })); } break; }
    case 'sel-clear': state.sel.clear(); rerender(); break;
    case 'bulk-print': {
      let area = $('#print-area'); if (!area) { area = document.createElement('div'); area.id = 'print-area'; document.body.append(area); }
      render(area, A.packingSlips([...state.sel])); document.body.classList.add('printing');
      addEventListener('afterprint', () => document.body.classList.remove('printing'), { once: true }); print(); break;
    }
    case 'promo-close': closePromo(); break;
    case 'promo-join': closePromo(); state.authTab = 'register'; break;
    case 'fq': state.finder = { ...state.finder, [el.dataset.k]: el.dataset.v }; go(); break;
    case 'fq-back': { const f = state.finder; if (f.mood) delete f.mood; else delete f.space; go(); break; }
    case 'fq-reset': state.finder = {}; go(); break;
    case 'fq-start': state.finder = { space: el.dataset.v }; location.hash = '#/finder'; break;
    case 'metric': state.metric = el.dataset.k; rerender(); break;
    case 'range': state.range = +el.dataset.n; rerender(); break;
    case 'rall': state.rall = !state.rall; rerender(); break;
    case 'ax-more': { const sh = $('#ax-more'); if (sh) { sh.hidden = !sh.hidden; $$('[data-action="ax-more"][aria-expanded]').forEach((b) => b.setAttribute('aria-expanded', String(!sh.hidden))); if (!sh.hidden) sh.querySelector('a,button:not(.ax-sheet-bg)')?.focus(); } break; }
    case 'pcat': state.pcat = el.dataset.c; state.plim = 0; rerender(); break;
    case 'utab': state.ur = el.dataset.t; state.ulim = 0; rerender(); break;
    case 'more': { const k = el.dataset.k; if (k === 'plim' || k === 'ulim') { state[k] = +el.dataset.n || 0; rerender(); } break; }
    case 'cust-open': if (e.target.closest('[data-action="approve-ws"]')) break; modal(A.customerDrawer(id)); break;
    case 'staff-open': modal(A.staffDrawer(id, el.dataset.role)); break;
    case 'os-tab': state.os = el.dataset.s; rerender(); break;
    case 'user-find': state.uq = el.dataset.q; state.ur = ''; location.hash = '#/admin/users'; rerender(); break;
    case 'approve-ws': db.updateUser(id, { role: 'wholesale', wsRequest: false }); toast(getLang() === 'he' ? 'החשבון אושר כסיטונאי' : 'Approved as wholesale'); rerender(); break;
    case 'size-add': { const tpl = $('#srow-t'); $('#srows').append(tpl.content.cloneNode(true)); $('#srows .srow:last-child input').focus(); break; }
    case 'size-rm': { const rows = $$('#srows .srow'); if (rows.length > 1) el.closest('.srow').remove(); break; }
    case 'buy-bar': $('form[data-form="add"] [type="submit"]')?.click(); break;
    case 'search-close': closeSearch(); break;
    case 'search-term': { const i = $('#sq'); i.value = el.dataset.q; runSearch(el.dataset.q); i.focus(); break; }
    case 'cart-close': closeCart(); break;
    case 'slide': showSlide(+el.dataset.i); clearInterval(slideTimer); break;
    case 'slide-step': showSlide(slideIdx + +el.dataset.d); clearInterval(slideTimer); break;
    case 'thumb': goSlide($(`.gx-slide[data-i="${+el.dataset.i}"]`)); break;
    // Gallery arrows step through the photos in place; the expand button opens the photo in view full screen.
    case 'pg-step': { const v = visSlides().filter((x) => x.dataset.i); const n = v.length; if (!n) break; const cur = +($('#pg-n')?.textContent || 1) - 1; goSlide(v[(cur + +el.dataset.d + n) % n]); break; }
    case 'pg-zoom': { const i = +($('#pg-n')?.textContent || 1) - 1; $('img[data-action="zoom"]', visSlides().filter((x) => x.dataset.i)[i] || document.createElement('i'))?.click(); break; }
    // Business pages: open a product, set quantities (volumes for oils), add to the quote, share its link.
    case 'bz-open': { modal(B.bizModal(el.dataset.pid, qk())); qmWire(); bzSync(); break; }
    case 'qm-step': { const g = $('.qm-gal'); const v = qmVis(); if (!g || !v.length) break; const i = qmAt(); qmGo(v[(i + +el.dataset.d + v.length) % v.length]); break; }
    case 'qm-th': { const f = $(`.qm-s[data-i="${el.dataset.i}"]`); if (f) qmGo(f); break; }
    case 'bz-step': { const box = el.closest('.bz'); const inp = $('input', el.closest('.qo-step')); const p = db.product(box?.dataset.pid); if (!inp || !p) break;
      inp.value = B.stepQty(box.dataset.kind, p, parseInt(inp.value) || 0, +el.dataset.d); bzSync(); break; }
    case 'bz-add': { const box = el.closest('.bz'); const k = box?.dataset.kind; const p = db.product(el.dataset.pid); if (!p || !k) break; const he = getLang() === 'he';
      const rows = $$('.bz-v', box);
      if (rows.length) rows.forEach((r) => B.qcPut(k, { pid: p.id, size: r.dataset.size, qty: B.fitQty(k, p, $('input', r).value) }, true));
      else { const n = B.fitQty(k, p, $('#bz-one', box)?.value) || B.fitQty(k, p, 1); const size = $('#bz-sz', box)?.value || (p.sizes.length === 1 ? p.sizes[0].label : B.kindSizes(k, p)[0]?.label || '');
        B.qcPut(k, { pid: p.id, size, opt: $('input[name="qm-c"]:checked', box)?.value || '', qty: n }); }
      qcRefresh(true); const dn = $('.qm-done', box); if (dn) dn.hidden = false; el.classList.add('done');
      toast(he ? `עודכן בהצעת המחיר · ${p.name.he}` : 'Quote updated'); break; }
    case 'bz-share': { const p = db.product(el.dataset.pid); if (!p) break; const path = B.KINDS[qk()].path; const url = `${location.origin}${location.pathname}#/${path}/p/${p.id}`; const he = getLang() === 'he';
      if (navigator.share) navigator.share({ title: `${p.name.he} | SAY Boutique`, url }).catch(() => {});
      else navigator.clipboard?.writeText(url).then(() => toast(he ? 'הקישור הועתק' : 'Link copied'), () => prompt(he ? 'העתיקו את הקישור:' : 'Copy the link:', url));
      break; }
    case 'bc-cat': { state.bz.cat = el.dataset.c; state.bz.lim = 36; $$('.bc-chip').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.c === state.bz.cat))); bcGrid();
      if (el.dataset.jump) $('#bz-cat')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); break; }
    case 'bc-more': { state.bz.lim += 36; bcGrid(); break; }
    case 'bz-login': { state.after = location.hash; state.authTab = 'login'; break; }
    case 'qc-toggle': { qcOpen(!document.body.classList.contains('qc-open')); break; }
    case 'qc-open': { closeModal(); qcOpen(true); break; }
    case 'qc-step': case 'qc-rm': { const k = qk(); const l = B.qcGet(k); const i = +el.dataset.i; const it = l[i]; const p = it && db.product(it.pid); if (!p) break;
      it.qty = action === 'qc-rm' ? 0 : B.stepQty(k, p, it.qty, +el.dataset.d); B.qcSet(k, l); qcRefresh(); break; }
    case 'qc-step-to': { qcBody(el.dataset.s, { mode: el.dataset.m }); break; }
    // Every scent in a window of its own: over the sheet it was opened from (back returns to it), or on its own.
    case 'all-oils': openLayer('ao-bg', S.allOils(), '.ao-back', el); break;
    case 'ao-close': closeLayer(el); break;
    case 'qv-open': { const v = S.oilQuick(id); if (v) openLayer('qv-bg', v, '.qv-x', el); break; }
    case 'qv-close': closeLayer(el); break;
    case 'rv-go': { const s = $('#pdp-rv'); if (!s) break; const w = $('.prv-write', s); if (el.dataset.f && w) w.open = true;
      s.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' }); if (el.dataset.f && w) setTimeout(() => $('input[name="rating"]', w)?.focus({ preventScroll: true }), calm() ? 0 : 600); break; }
    case 'qv-go': qvGo(el.dataset.to, el.classList.contains('qv-nav') ? (el.classList.contains('prev') ? -1 : 1) : 0); break;
    case 'qb-open': { const x = db.product(id); if (!x) break; const v = S.isOil(x) ? S.oilQuick(id) : S.quickBuy(id); if (!v) { location.hash = '#/product/' + id; break; } openLayer('qv-bg', v, '.qv-x', el); break; }
    case 'qb-n': { const i = $('.qb-n', el.closest('.qv')); if (!i) break; i.value = Math.max(1, Math.min(99, (parseInt(i.value) || 1) + +el.dataset.d)); qbPrice(i); break; }
    case 'qb-add': { const x = db.product(id); if (!x) break; const w0 = el.closest('.qv'); const n = Math.max(1, Math.min(99, parseInt($('.qb-n', w0)?.value) || 1));
      db.addToCart(id, el.dataset.size, n, el.dataset.opt || ''); refreshCart?.(); flyToCart($('.qb-img', w0), el);
      toast(`${t('added')}: ${S.itemName(x)}${n > 1 ? ` × ${n}` : ''}`); el.classList.add('done'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('done'), 1800); break; }
    case 'qv-add': { const x = db.product(id); if (!x) break; if (el.dataset.ws) { closeModal(); location.hash = '#/account/ws'; break; } const qn = Math.max(1, Math.min(99, parseInt($('.qb-n', el.closest('.qv'))?.value) || 1)); db.addToCart(id, el.dataset.size, qn, ''); refreshCart?.(); const w0 = el.closest('.qv'); flyToCart($('.qv-bt:not([hidden])', w0) || $('.qv-im img', w0), el);
      toast(`${t('added')}: ${S.itemName(x)} · ${el.dataset.size}${qn > 1 ? ` × ${qn}` : ''}`); el.classList.add('done'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('done'), 1800); break; }
    case 'ao-sub': { $$('.ao-c').forEach((c) => { const on = c === el; c.classList.toggle('on', on); c.setAttribute('aria-pressed', String(on)); }); aoFilter(); break; }
    case 'sk-show': case 'sk-open': { const w = $('#sk-wrap'); if (!w) break; const open = action === 'sk-show' ? true : w.hidden; skinRail(open); break; }
    case 'sk-scroll': { const g = el.parentElement.querySelector('.sk-grid'); if (g) g.scrollBy({ left: (+el.dataset.d) * (document.dir === 'rtl' ? -1 : 1) * g.clientWidth * 0.8, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); break; }
    case 'fav': { const on = db.toggleFav(el.dataset.id); el.setAttribute('aria-pressed', String(on)); toast(getLang() === 'he' ? (on ? 'נשמר במועדפים' : 'הוסר מהמועדפים') : (on ? 'Saved to favourites' : 'Removed from favourites')); break; }
    case 'go-cart': closeModal(); openCart(); break;
    case 'qa-step': { const n = el.closest('.qa')?.querySelector('.qa-n'); if (n) n.value = Math.max(1, Math.min(99, (parseInt(n.value) || 1) + +el.dataset.d)); break; }
    case 'quick-add': { const p = db.product(id); const n = Math.max(1, Math.min(99, parseInt(el.closest('.qa')?.querySelector('.qa-n')?.value) || 1)); db.addToCart(id, p.sizes[0].label, n, p.options?.[0]?.values?.[0]?.he || ''); refreshCart?.(); toast(`${t('added')}: ${S.itemName(p)}${n > 1 ? ` × ${n}` : ''}`); const q = el.closest('.qa')?.querySelector('.qa-n'); if (q) q.value = '1';
      const wait = flyToCart(el.closest('.card, .pc, article, li')?.querySelector('img') || el, el); el.disabled = true;
      setTimeout(() => { el.disabled = false; if (!document.body.classList.contains('cart-side')) modal(S.addedModal(p, p.sizes[0].label, p.options?.[0]?.values?.[0]?.he || '')); }, wait); break;
      if (!document.body.classList.contains('cart-open')) openCart(); break; }
    case 'oil-later': closeModal(); break;
    case 'added-add': { const x = db.product(id); if (!x) break; db.addToCart(id, el.dataset.size || x.sizes[0].label, 1, el.dataset.size ? '' : x.options?.[0]?.values?.[0]?.he || ''); refreshCart?.(); flyToCart(el.closest('.up-c, .up-deal')?.querySelector('img, video') || el, el); toast(`${t('added')}: ${S.itemName(x)}`); el.textContent = el.classList.contains('up-go') ? (getLang() === 'he' ? '✓ נוסף לסל' : '✓ Added') : '✓'; el.disabled = true; break; }
    case 'added-cart': closeModal(); openCart(); break;
    // Upgrade in place: the line just added gives way to the set, the bigger bottle or the bigger print.
    case 'up-swap': { const to = db.product(el.dataset.to); if (!to) break; const n = dropLine({ from: el.dataset.from, fsize: el.dataset.fsize, fopt: el.dataset.fopt || '' }, true) || 1;
      db.addToCart(to.id, el.dataset.size || to.sizes[0].label, n, el.dataset.opt || ''); refreshCart?.(); flyToCart(el.closest('.oln')?.querySelector('.up-di img, .up-di video') || el, el); closeModal();
      toast(getLang() === 'he' ? `שודרג: ${S.itemName(to)}${el.dataset.size && to.sizes.length > 1 ? ` · ${el.dataset.size}` : ''}` : `Upgraded: ${to.name.en}`); break; }
    // Upgrade that needs a choice first (a bundle's oil): open it, and swap once it is added.
    case 'up-go': { swapPending = { from: el.dataset.from, fsize: el.dataset.fsize, fopt: el.dataset.fopt || '', to: el.dataset.to }; closeModal(); location.hash = '#/product/' + el.dataset.to; break; }
    case 'skin-ask-pick': { const f = $('form[data-form="add"]'); const c = f && $$('[data-input="skin"]', f).find((x) => x.value === el.dataset.v); closeModal(); if (c) { c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true })); } f?.requestSubmit(); break; }
    // Several free skins (one per device): pick up to that many in the reminder, then add them all at once.
    case 'skin-ask-tog': { const w = el.closest('.ska'); const n = +w.dataset.n || 1; const on = el.getAttribute('aria-pressed') !== 'true'; if (on && $$('.ska-it[aria-pressed="true"]', w).length >= n) { toast(getLang() === 'he' ? `אפשר לבחור עד ${n} עיצובים מתנה · עוד עיצובים אפשר להוסיף בדף המוצר` : `Up to ${n} free designs`); break; } el.setAttribute('aria-pressed', String(on)); const k = $$('.ska-it[aria-pressed="true"]', w).length; const c = $('.ska-c', w); if (c) c.textContent = `${k}/${n}`; const g = $('.ska-go', w); if (g) g.disabled = !k; break; }
    case 'skin-ask-done': { const w = el.closest('.ska'); const vs = $$('.ska-it[aria-pressed="true"]', w).map((b) => b.dataset.v); const f = $('form[data-form="add"]'); closeModal(); if (!f) break; $$('[data-input="skin"]', f).forEach((c) => { if (vs.includes(c.value) && !c.checked) { c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true })); } }); f.requestSubmit(); break; }
    case 'skin-ask-skip': { const f = $('form[data-form="add"]'); closeModal(); if (f) { f.dataset.skinOk = '1'; f.requestSubmit(); } break; }
    case 'cart-edit': { const d = $('#drawer'); const on = !d.classList.contains('editing'); d.classList.toggle('editing', on); el.setAttribute('aria-pressed', String(on)); el.textContent = on ? (getLang() === 'he' ? 'סיום' : 'Done') : (getLang() === 'he' ? 'עריכה' : 'Edit'); if (!on) $$('[data-input="cart-sel"], [data-input="cart-all"]').forEach((c) => (c.checked = false)); cartSelCount(); break; }
    case 'cart-rmsel': { const idx = $$('[data-input="cart-sel"]:checked').map((c) => +c.value); if (!idx.length) break; const c = db.cart().filter((_, i) => !idx.includes(i)); db.saveCart(c); toast(getLang() === 'he' ? `${idx.length} פריטים הוסרו מהסל` : `${idx.length} removed`); if (!c.length) $('#drawer')?.classList.remove('editing'); else { $('#drawer')?.classList.add('editing'); const b2 = $('[data-action="cart-edit"]'); if (b2) { b2.textContent = getLang() === 'he' ? 'סיום' : 'Done'; b2.setAttribute('aria-pressed', 'true'); } } break; }
    case 'pk-open': { const g = el.dataset.g; const panel = $(`#pkp-${g}`); if (!panel) break; const open = panel.hidden; $$('.pk-panel').forEach((x) => (x.hidden = true)); $$('.pk-cat').forEach((x) => x.setAttribute('aria-expanded', 'false')); if (open) { panel.hidden = false; $(`.pk-cat[data-g="${g}"]`)?.setAttribute('aria-expanded', 'true'); panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } break; }
    case 'fg-method': { state.fg = null; render($('#fg'), S.forgotStep(el.dataset.m === 'email' ? 'email' : 1)); break; }
    case 'qty': { const i = $('#qty'); i.value = Math.max(1, Math.min(99, (parseInt(i.value) || 1) + +el.dataset.d)); break; }
    case 'line-qty': { const c = db.cart(); const l = c[+el.dataset.i]; if (!l) break; l.qty += +el.dataset.d; if (l.qty < 1) c.splice(+el.dataset.i, 1); db.saveCart(c); break; }
    case 'line-rm': { const c = db.cart(); c.splice(+el.dataset.i, 1); db.saveCart(c); break; }
    case 'ticker-toggle': tickPaused = !tickPaused; el.setAttribute('aria-pressed', tickPaused); el.setAttribute('aria-label', tickPaused ? t('play') : t('pause'));  startTicker(); break;
    case 'tick-step': stepTicker(+el.dataset.d); startTicker(); break;
    case 'a11y': { const p = $('#a11y-panel'); const open = !p.classList.contains('open'); p.classList.toggle('open', open); $('.fab-a11y').setAttribute('aria-expanded', open); if (open) $('button', p).focus(); else $('.fab-a11y').focus(); break; }
    case 'fs': a11yState.fs = Math.max(0, Math.min(3, (a11yState.fs || 0) + +el.dataset.d)); applyA11y(); break;
    case 'a11y-t': a11yState[el.dataset.k] = !a11yState[el.dataset.k]; el.setAttribute('aria-pressed', a11yState[el.dataset.k]); applyA11y(); break;
    case 'a11y-reset': Object.keys(a11yState).forEach((k) => delete a11yState[k]); a11yState.fs = 0; applyA11y(); $$('[data-action="a11y-t"]').forEach((b) => b.setAttribute('aria-pressed', 'false')); break;
    case 'auth-tab': state.authTab = el.dataset.tab; state.fg = null; if (location.hash !== '#/account') location.hash = '#/account'; else rerender(); break;
    case 'su-resend': (async () => { const su = state.su; if (!su) return; try { const r = await db.requestSignupCode(su.reg.phone, su.reg.email, $('.su-step')); if (su.ctx === 'page') render($('.auth'), S.signupCodeStep(su.reg.phone, r.demoCode, su.ctx)); else sheetStep(S.clubCode(su.reg.phone, r.demoCode)); toast(getLang() === 'he' ? 'נשלח קוד חדש' : 'New code sent'); } catch (x) { toast(S.authErr(x.message)); } })(); break;
    case 'su-back': { const su = state.su; state.su = null; if (su?.ctx === 'popup') { const b = sheetStep(S.clubSheet(su.reg)); if (b) { const ph = $('input[name="phone"]', b); ph?.focus(); ph?.select(); } break; } state.authTab = 'register'; rerender(); const v = state.suForm || {}; for (const [k2, val] of Object.entries(v)) { const inp = document.querySelector(`form[data-form="register"] [name="${k2}"]`); if (!inp) continue; if (inp.type === 'checkbox') inp.checked = !!val; else if (k2 !== 'password') inp.value = val; } break; }
    case 'li-resend': (async () => { const he = getLang() === 'he'; try { const r = await db.resendLoginCode(); render($('.auth'), S.loginCodeStep(r)); $('#li-c')?.focus(); toast(he ? 'נשלח קוד חדש' : 'New code sent'); } catch (x) { if (x.message === 'expired') { toast(he ? 'הזמן לאימות עבר. היכנסו שוב.' : 'Time is up. Please sign in again.'); state.authTab = 'login'; rerender(); } else toast(S.authErr(x.message)); } })(); break;
    case 'fg-resend': (async () => { try { const r = await db.requestReset(state.fg?.phone, $('#fg')); render($('#fg'), S.forgotStep(2, { phone: state.fg?.phone, demoCode: r.demoCode })); toast(getLang() === 'he' ? 'נשלח קוד חדש' : 'New code sent'); } catch (x) { toast(S.authErr(x.message)); } })(); break;
    case 'fg-login': (async () => { try { await db.finishReset(state.fg?.token); state.fg = null; state.authTab = 'login'; location.hash = '#/account'; rerender(); } catch (x) { if (['network', 'server'].includes(x.message)) { toast(S.authErr(x.message)); return; } toast(getLang() === 'he' ? 'האימות פג תוקף. נסו שוב.' : 'Verification expired.'); state.authTab = 'forgot'; rerender(); } })(); break;
    case 'logout': db.logout(); location.hash = '#/'; rerender(); break;
    // back office
    case 'edit-product': modal(A.productForm(id ? db.product(id) : null)); break;
    case 'del-product': if (confirm(getLang() === 'he' ? 'למחוק את המוצר?' : 'Delete product?')) { db.deleteProduct(id); closeModal(); rerender(); } break;
    case 'modal-close': closeModal(); break;
    case 'block-user': { const u = db.users().find((x) => x.id === id); db.updateUser(id, { blocked: !u.blocked }); closeModal(); toast(getLang() === 'he' ? 'עודכן' : 'Updated'); rerender(); break; }
    case 'del-user': if (confirm(getLang() === 'he' ? 'למחוק את המשתמש לצמיתות?' : 'Delete user permanently?')) { db.deleteUser(id); closeModal(); rerender(); } break;
    case 'order-view': modal(A.orderModal(id)); break;
    case 'oc-tab': state.oc = el.dataset.c; rerender(); break;
    case 'qs-tab': state.qs = el.dataset.s; if (!location.hash.startsWith('#/admin/quotes')) location.hash = '#/admin/quotes'; else rerender(); break;
    case 'quote-view': if (e.target.closest('a')) break; $('.np')?.remove(); modal(A.quoteDrawer(id)); break;
    case 'quote-set': {
      const now = Date.now(); const st = el.dataset.s;
      db.patchQuote(id, st === 'contacted' ? { status: db.quotes().find((q) => q.id === id)?.status === 'offer' ? 'offer' : 'contacted', contactedAt: now } : { status: st });
      toast(getLang() === 'he' ? 'עודכן' : 'Updated');
      if (el.dataset.pop) { el.closest('li')?.remove(); if (!$('.rm-l li')) closeModal(); } else { closeModal(); modal(A.quoteDrawer(id)); }
      if (location.hash.startsWith('#/admin')) { const m = $('#modal'); if (!m) rerender(); }
      break;
    }
    case 'quote-acct': {
      const q = db.quotes().find((x) => x.id === id); if (!q) break; const c = q.customer;
      state.bizPre = { biz: c.company || '', vat: c.vat || '', name: c.name || '', phone: c.phone || '', email: c.email || '', role: q.kind === 'ws' ? 'wholesale' : 'shop', password: genPw() };
      closeModal(); location.hash = '#/admin/biz'; break;
    }
    case 'qo-line': { const t = $('#qo-t'); if (t) $('#qo-rows').append(t.content.cloneNode(true)); qoSum(); break; }
    case 'bn-gen': { const i = $('#bn-pw'); if (i) i.value = genPw(); break; }
    case 'np-close': el.closest('.np')?.remove(); break;
    case 'biz-again': e.preventDefault(); state.bizPre = {}; rerender(); break;
    case 'np-order': el.closest('.np')?.remove(); state.focusOrder = db.orders().find((o) => o.id === id)?.num || 0; if (location.hash.startsWith('#/orders')) showFocusOrder(); else location.hash = '#/orders'; break;
    case 'biz-paid': {
      if (!confirm(getLang() === 'he' ? (el.dataset.m === 'cash' ? 'לסמן שההזמנה שולמה במזומן?' : 'לסמן שההזמנה שולמה בהעברה בנקאית?') : 'Mark this order as paid?')) break;
      db.markPaid(id, el.dataset.m).then(() => { toast(getLang() === 'he' ? 'סומן כשולם' : 'Marked as paid'); closeModal(); rerender(); modal(A.orderModal(id)); }, (er) => toast(bizErr(er)));
      break;
    }
    case 'biz-paylink': {
      el.disabled = true;
      db.payLink(id).then((r) => {
        const box = $('#bz-link'); if (!box) return; const o = db.orders().find((x) => x.id === id);
        box.hidden = false;
        if (r.demo || !r.url) { box.textContent = getLang() === 'he' ? 'בתצוגה המקדימה אין חיבור לסליקה. באתר החי ייווצר כאן קישור מאובטח לתשלום בכרטיס (אפשר בתשלומים).' : 'No payment connection in the preview. On the live site a secure card link appears here.'; return; }
        const txt = (getLang() === 'he' ? `שלום ${o?.customer.name || ''}, כאן SAY Boutique. קישור מאובטח לתשלום על הזמנה #${o?.num || ''}: ` : `SAY Boutique — payment link for order #${o?.num || ''}: `) + r.url;
        render(box, html`<b>${getLang() === 'he' ? 'הקישור מוכן' : 'Link ready'}</b><div>${r.url}</div><div class="qa wrap-qa"><button class="btn sm ghost" data-action="copy-text" data-text="${r.url}">${getLang() === 'he' ? 'העתקה' : 'Copy'}</button><a class="btn sm gold" href="${A.waHref(o?.customer.phone, txt)}" target="_blank" rel="noopener noreferrer">${getLang() === 'he' ? 'שליחה בוואטסאפ' : 'Send on WhatsApp'}</a></div>`);
      }, (er) => toast(bizErr(er))).finally(() => { el.disabled = false; });
      break;
    }
    case 'copy-text': navigator.clipboard?.writeText(el.dataset.text).then(() => toast(getLang() === 'he' ? 'הועתק' : 'Copied'), () => {}); break;
    case 'order-status': db.setOrderStatus(id, el.dataset.s, db.me()?.name); toast(getLang() === 'he' ? 'הסטטוס עודכן' : 'Status updated'); { const keep = el.dataset.keep; closeModal(); rerender(); if (keep) modal(A.orderModal(id)); } break;
    case 'clear-demo': if (confirm(getLang() === 'he' ? 'למחוק את כל לקוחות והזמנות הדמו? (מומלץ לפני העלייה לאוויר)' : 'Delete all demo customers and orders?')) { db.clearDemoData(); toast(getLang() === 'he' ? 'נשמר' : 'Saved'); rerender(); } break;
    case 'notes-read': db.markNotesRead(); rerender(); break;
    case 'pay-recheck': state.payView = ''; rerender(); break;
    case 'ov': state.ov = el.dataset.v; rerender(); break;
    case 'ctab': state.ctab = el.dataset.t; rerender(); break;
    case 'print': print(); break;
    case 'export-csv': { const blob = new Blob([A.reportCSV(+el.dataset.range)], { type: 'text/csv;charset=utf-8' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `say-report-${Date.now()}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); break; }
    case 'chg-pass': {
      const pw = prompt(getLang() === 'he' ? 'סיסמה חדשה (6 תווים לפחות):' : 'New password (6+ characters):');
      if (pw && weakPass(pw)) toast(t('weakPass')); else if (pw && valid.password(pw)) { await db.changePassword(db.me().id, pw); toast(getLang() === 'he' ? 'נשמר' : 'Saved'); rerender(); } else if (pw) toast(t('badPass'));
      break;
    }
  }
});

document.addEventListener('click', (e) => {
  const zoom = e.target.closest('[data-zoom]'); if (zoom && zoom.querySelector('img')) zoom.classList.toggle('zoom');
  if (e.target.classList?.contains('modal-bg')) closeModal();
  if (e.target.id === 'promo') closePromo();
  const p = $('#a11y-panel'); if (p?.classList.contains('open') && !e.target.closest('#a11y-panel,.fab-a11y')) { p.classList.remove('open'); $('.fab-a11y')?.setAttribute('aria-expanded', 'false'); }
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { const sh = $('#ax-more'); if (sh && !sh.hidden) { sh.hidden = true; return; } const p = $('#a11y-panel'); if (p?.classList.contains('open')) $('.fab-a11y').click(); } });

document.addEventListener('sync-fail', (e) => toast(getLang() === 'he' ? (e.detail === 'expired' ? 'פג תוקף הכניסה — היכנסו שוב כדי לשמור.' : 'השינוי לא נשמר בשרת. בדקו את החיבור ונסו שוב.') : 'Not saved on the server. Please try again.'));
const searchDeb = debounce(() => rerender(), 250);
const boSearchDeb = debounce((v) => { const r = $('#bo-results'); if (!r) return; const out = A.boSearch(v); render(r, out); r.hidden = !v || v.length < 2; }, 120);
document.addEventListener('click', (e) => { const r = $('#bo-results'); if (r && !e.target.closest('.bo-search')) r.hidden = true; });
document.addEventListener('input', (e) => {
  const el = e.target; const k = el.dataset.input; if (!k) return;
  const v = clean(el.value, 60);
  if (k === 'search') { state.q = v; searchDeb(); keepFocus('#q'); }
  if (k === 'sq') runSearch(v);
  if (k === 'cat-q') { let n = 0; $$('.shop-grid > .card').forEach((c) => { const p = db.product(c.dataset.pid); const ok = !v || (p && fits(p, v)); c.hidden = !ok; if (ok) n++; }); const cnt = $('.toolbar2 .count b'); if (cnt) cnt.textContent = n; const none = $('.cat-none'); if (none) none.hidden = !!n; }
  if (k === 'ao-q') aoFilter();
  if (k === 'bc-q') { state.bz.q = v; state.bz.lim = 36; bcDeb(); }
  if (k === 'oz-q') { let n = 0; $$('.ox-grid > .card').forEach((c) => { const p = db.product(c.dataset.pid); const ok = !v || (p && fits(p, v)); c.hidden = !ok; if (ok) n++; }); const cnt = $('#oz-all .count b'); if (cnt) cnt.textContent = n; const mi = $('#mx-n-oz'); if (mi && !n && v) mi.value = v; }
  if (k === 'pq') { state.pq = v; state.plim = 0; searchDeb(); keepFocus('#pq'); }
  if (k === 'uq') { state.uq = v; state.ulim = 0; searchDeb(); keepFocus('#uq'); }
  if (k === 'oq') { state.oq = v; searchDeb(); keepFocus('#oq'); }
  if (k === 'bo-q') boSearchDeb(v);
  if (k === 'ck-q') { const l = $('#ck-list'); if (l) { render(l, A.palette(v)); markActive(0); } }
});
document.addEventListener('input', (e) => { if (e.target.closest?.('#qo-rows')) qoSum(); });
document.addEventListener('input', (e) => {
  const el = e.target; if (!el.classList?.contains('fg-code')) return;
  const v = el.value.replace(/\D/g, '').slice(0, 6); if (v !== el.value) el.value = v;
  $$('.otp-cells i', el.parentElement).forEach((c, k) => { c.textContent = v[k] || ''; c.classList.toggle('full', !!v[k]); c.classList.toggle('cur', k === Math.min(v.length, 5)); });
  const er = el.form?.querySelector('.err'); if (er?.textContent) er.textContent = '';
  if (v.length === 6 && !e.isComposing) el.form?.requestSubmit();
});
const armCool = () => $$('[data-cool]:not([data-armed])').forEach((b) => {
  b.dataset.armed = '1'; const lbl = b.textContent; let n = +b.dataset.cool || 30; b.disabled = true;
  const tick = () => { if (!document.contains(b) || n <= 0) { clearInterval(iv); b.disabled = false; b.textContent = lbl; return; } b.textContent = getLang() === 'he' ? `שליחה מחדש בעוד ${n} שניות` : `Resend in ${n}s`; n--; };
  const iv = setInterval(tick, 1000); tick();
});
new MutationObserver(() => { if (document.querySelector('[data-cool]:not([data-armed])')) armCool(); }).observe(document.body, { childList: true, subtree: true });
document.addEventListener('input', (e) => {
  const f = e.target.closest?.('form[data-form="checkout"]'); if (!f || !['city', 'street', 'apt'].includes(e.target.name)) return;
  const def = f.querySelector('[data-def]')?.dataset.def; const lbl = $('#co-main-t'); if (!def || !lbl) return;
  const now = [f.city.value.trim(), f.street.value.trim(), f.apt.value.trim()].join('|'); const he = getLang() === 'he';
  lbl.textContent = now === def ? (he ? 'זו הכתובת הראשית שלי להזמנות הבאות' : 'This is my main address for next orders') : (he ? 'לשמור את השינוי ככתובת הראשית שלי להזמנות הבאות' : 'Save this change as my main address');
});
// Search filters: when some products match the words exactly, typo-guesses are left out.
const smartBest = (() => { let k = null, b = 0; return (v) => { if (v !== k) { k = v; b = Math.max(0, ...db.products().filter((p) => p.active !== false).map((p) => S.matchProduct(p, v))); } return b; }; })();
const fits = (p, v) => { const sc = S.matchProduct(p, v); return sc > 0 && sc >= smartBest(v); };
// Typed quantities (cards, quick buy, bag, quote): digits only while typing; the number is applied on leaving the field or Enter.
const QTY_IN = ['qty-n', 'qb-n', 'bz-n', 'qc-n', 'cd-q'];
function qbPrice(i) { const w = i.closest('.qv'); const b = w && $('.qv-add', w); const pr = w && $('.qv-pr', w); if (!b || !pr || !+b.dataset.price) return; pr.textContent = money(+b.dataset.price * Math.max(1, parseInt(i.value) || 1), getLang()); }
document.addEventListener('input', (e) => { const el = e.target; if (!QTY_IN.includes(el.dataset?.input)) return; const v = el.value.replace(/\D/g, '').slice(0, el.maxLength > 0 ? el.maxLength : 3); if (v !== el.value) el.value = v; if (el.dataset.input === 'qb-n' && v) qbPrice(el); });
document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && QTY_IN.includes(e.target.dataset?.input)) { e.preventDefault(); e.target.blur(); } });
document.addEventListener('change', (e) => {
  const el = e.target; const k = el.dataset?.input; if (!QTY_IN.includes(k)) return;
  const n0 = parseInt(el.value, 10); const he = getLang() === 'he';
  if (k === 'qty-n' || k === 'qb-n') { el.value = Math.max(1, Math.min(99, n0 || 1)); if (k === 'qb-n') qbPrice(el); return; }
  if (k === 'bz-n') { const box = el.closest('.bz'); const p = db.product(box?.dataset.pid); if (!p) return; const fit = B.fitQty(box.dataset.kind, p, n0); const v = fit || (el.id === 'bz-one' ? B.fitQty(box.dataset.kind, p, 1) : 0);
    if (n0 && v !== n0) toast(he ? 'הכמות עוגלה לפי המינימום והקרטון של המוצר' : 'Rounded to the product\'s minimum and carton'); el.value = v; bzSync(); return; }
  if (k === 'qc-n') { const kk = qk(); const l = B.qcGet(kk); const it = l[+el.dataset.i]; const p = it && db.product(it.pid); if (!p) return; if (isNaN(n0)) { el.value = it.qty; return; }
    const v = B.fitQty(kk, p, n0); if (n0 && v !== n0) toast(he ? 'הכמות עוגלה לפי המינימום והקרטון של המוצר' : 'Rounded to the product\'s minimum and carton'); it.qty = v; B.qcSet(kk, l); qcRefresh(); return; }
  if (k === 'cd-q') { const c = db.cart(); const l = c[+el.dataset.i]; if (!l) return; if (isNaN(n0)) { el.value = l.qty; return; } if (n0 < 1) c.splice(+el.dataset.i, 1); else l.qty = Math.min(99, n0); db.saveCart(c); return; }
});
// Send text (and a photo when the device can share files) to WhatsApp. Without file sharing, WhatsApp opens with the text and the photo is attached in the chat.
function shareToWhatsApp(text, file) {
  if (file && navigator.canShare?.({ files: [file] })) { navigator.share({ files: [file], text }).catch(() => {}); return; }
  window.open(`https://wa.me/${PHONE_INTL}?text=${encodeURIComponent(text + (file ? (getLang() === 'he' ? '\n(אצרף את התמונה כאן בצ׳אט)' : '\n(I will attach the photo here)') : ''))}`, '_blank', 'noopener');
}
function cartSelCount() { const n = $$('[data-input="cart-sel"]:checked').length; const b = $('[data-action="cart-rmsel"]'); if (b) { b.disabled = !n; const e = $('em', b); if (e) e.textContent = n; } const all = $('[data-input="cart-all"]'); const tot = $$('[data-input="cart-sel"]').length; if (all) all.checked = !!tot && n === tot; }
function keepFocus(sel) { setTimeout(() => { const i = $(sel); if (i && document.activeElement !== i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 300); }
// Show the gallery picture of the chosen option / version (or put it in the first photo if the gallery lacks it).
function jumpToImg(src) {
  if (galleryPick) return; // the customer is already looking at it
  const want = bare(src); const slides = $$('.gx-slide[data-i]').filter((x) => !x.hidden); let f = slides.find((x) => bare($('img[data-action="zoom"]', x)?.getAttribute('src')) === want);
  if (!f && slides[0]) { const im = $('img[data-action="zoom"]', slides[0]); im.src = src; im.removeAttribute('data-full'); const t = $('.gx-thumbs button[data-i="0"] img'); if (t) t.src = /-sm\.webp$/.test(t.getAttribute('src') || '') ? src.replace(/\.webp$/, '-sm.webp') : src; f = slides[0]; }
  choiceMove = Date.now(); goSlide(f);
}
// Quote popup photos: one uncropped photo at a time, thumbnails below; a colour pick shows that colour's photos.
const qmVis = () => $$('.qm-s').filter((f) => !f.hidden);
const qmAt = () => { const g = $('.qm-gal'); const v = qmVis(); if (!g || !v.length) return 0; return Math.max(0, Math.min(v.length - 1, Math.round(Math.abs(g.scrollLeft) / (g.clientWidth || 1)))); };
function qmMark() {
  const v = qmVis(); const f = v[qmAt()]; $$('.qm-ths button').forEach((b) => b.setAttribute('aria-pressed', String(!!f && b.dataset.i === f.dataset.i)));
  const r = f?.dataset.col && $$('input[name="qm-c"]').find((x) => x.value === f.dataset.col); if (r && !r.checked) r.checked = true;   // the colour follows the photo
}
function qmGo(f, instant) { const g = $('.qm-gal'); if (!g || !f) return; g.scrollTo({ left: f.offsetLeft - g.offsetLeft, behavior: instant || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); setTimeout(qmMark, instant ? 0 : 380); }
function qmWire() { const g = $('.qm-gal'); if (!g) return; let tm; g.addEventListener('scroll', () => { clearTimeout(tm); tm = setTimeout(qmMark, 90); }, { passive: true }); }
function qmColour(c) {
  const g = $('.qm-gal'); if (!g || !$('.qm-s[data-col]:not([data-col=""])', g)) return;
  const v = qmVis(); const cur = v[qmAt()]; if (cur?.dataset.col === c) return; const ang = cur?.dataset.ang;
  const to = (ang && v.find((f) => f.dataset.col === c && f.dataset.ang === ang)) || v.find((f) => f.dataset.col === c); if (to) qmGo(to);
}
// Business pages: which page (wholesale / shops / rental); the side cart, the card counts and the product window follow the list.
const qk = () => ({ ws: 'ws', shop: 'shop', rent: 'rent' })[$('[data-qt]')?.dataset.qt] || 'ws';
const bcGrid = () => { const g = $('#bc-grid'); if (g) { render(g, B.bizCards(qk(), state.bz.cat, state.bz.q, state.bz.lim)); markCached(); } };
const bcDeb = debounce(bcGrid, 160);
let qcRelease = null;
function qcOpen(on) {
  const d = $('#qc'); const tab = $('.qc-tab'); if (!d) return;
  document.body.classList.toggle('qc-open', on); d.inert = !on; tab?.setAttribute('aria-expanded', String(on));
  if (on) { qcBody('list'); const phone = matchMedia('(max-width: 899px)').matches; if (phone) lockPage();
    const key = (e) => { if (e.key === 'Escape' && !$('#modal')) qcOpen(false); }; document.addEventListener('keydown', key);
    qcRelease = () => { document.removeEventListener('keydown', key); if (phone) unlockPage(); }; setTimeout(() => $('.qc-x', d)?.focus({ preventScroll: true }), 60); }
  else { qcRelease?.(); qcRelease = null; if (d.contains(document.activeElement)) tab?.focus({ preventScroll: true }); }
}
function qcClosed() { if (qcRelease) { qcRelease(); qcRelease = null; } document.body.classList.remove('qc-open'); }
function qcBody(step = 'list', extra = {}) { const b = $('#qc-in'); if (!b) return; state.qcStep = step; render(b, B.qcBody(qk(), step, extra)); b.scrollTop = 0; if (step === 'form') setTimeout(() => $('#qf-co')?.focus({ preventScroll: true }), 40); }
function qcRefresh(pop) {
  const k = qk(); const l = B.qcGet(k);
  const n = $('.qc-n'); if (n) { n.textContent = l.length; n.hidden = !l.length; }
  const tab = $('.qc-tab'); if (pop && tab && !matchMedia('(prefers-reduced-motion: reduce)').matches) tab.animate([{ transform: 'translateY(-50%) scale(1)' }, { transform: 'translateY(-50%) scale(1.12)' }, { transform: 'translateY(-50%) scale(1)' }], { duration: 480, easing: 'ease-out' });
  const units = (pid) => l.filter((i) => i.pid === pid).reduce((a, i) => a + i.qty, 0);
  $$('[data-action="bz-open"][data-pid]').forEach((t) => { const b = $('.bcard-n, .qd-n', t); if (!b) return; const u = units(t.dataset.pid); b.hidden = !u; b.textContent = `×${u}`; });
  if (document.body.classList.contains('qc-open') && (state.qcStep || 'list') === 'list') qcBody('list');
}
// Product window: the total of the chosen volumes, and the price of one unit for an account that sees prices.
function bzSync() {
  const box = $('#modal .bz'); if (!box) return; const he = getLang() === 'he';
  const rows = $$('.bz-v', box); const sum = $('#bz-sum', box);
  if (rows.length && sum) { let n = 0, ml = 0, cost = 0, missing = 0; rows.forEach((r) => { const q = parseInt($('input', r).value) || 0; if (!q) return; n += q; ml += B.mlOf(r.dataset.size) * q; const pr = +r.dataset.price; if (pr) cost += pr * q; else missing++; });
    sum.textContent = n ? (he ? `סה״כ ${n} יח׳ · ${+(ml / 1000).toFixed(2)} ליטר` : `Total ${n} units · ${+(ml / 1000).toFixed(2)} L`) + (cost && !missing ? ` · ${money(cost, getLang())}` : '') : (he ? 'בחרו כמה מכל נפח' : 'Choose how many of each volume'); }
  const each = $('#bz-each', box); if (each) { const o = $('#bz-sz option:checked', box); const p = db.product(box.dataset.pid); const pr = o ? +o.dataset.price : p ? db.bizPrice(p.sizes[0], B.bizRole(box.dataset.kind)) : 0; each.textContent = pr ? `· ${money(pr, getLang())} ${he ? 'ליח׳' : 'each'}` : ''; }
}
// The all-scents window: search and world chips together; nothing found -> the "find my match" box takes the words.
// Layers over the open sheet (all scents, then a scent's quick view): whatever is beneath goes inert until the top one closes.
function openLayer(cls, tpl, focus, from) {
  const w = document.createElement('div'); w.className = cls; render(w, tpl); w._from = from || null;
  if (!$('#modal .modal-bg')) modal(html`<div class="modal-bg ao-solo"></div>`);
  const host = $('#modal .modal-bg'); [...host.children].forEach((c) => { c.inert = true; });
  host.append(w); requestAnimationFrame(() => requestAnimationFrame(() => w.classList.add('on'))); setTimeout(() => $(focus, w)?.focus({ preventScroll: true }), 40);
  if (cls === 'qv-bg') { qvStrip(false); qvPrefetch(); }
}
// A layer slides and fades away (the same way it came) before it is removed.
function closeLayer(el) {
  const w = el.closest('.ao-bg, .qv-bg'); const host = $('#modal .modal-bg');
  if (!w || !host) { closeModal(); return; }
  const from = w._from; const rest = [...host.children].filter((c) => c !== w && !c.classList.contains('bye'));
  if (!rest.length) { closeModal(); return; }
  w.classList.add('bye'); w.classList.remove('on'); w.inert = true; setTimeout(() => w.remove(), 380);
  rest[rest.length - 1].inert = false; if (from?.isConnected) from.focus({ preventScroll: true });
}
// The quick view moves to another scent in place: the text and the strip follow at once, and the new photo glides in
// over the old one only once it is ready — no blank flash, no jump to the top, no strip racing from the start.
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function qvGo(to, dir = 0) {
  const w = $('#modal .qv-bg:not(.bye)'); const q = w && $('.qv', w); if (!q || !to || q.dataset.pid === to) return;
  const size = $('input[name="qv-size"]:checked', q)?.value || ''; const v = S.oilQuick(to, size); if (!v) return;
  const t = document.createElement('div'); render(t, v); const n = $('.qv', t); if (!n) return;
  const ths = $$('.qv-th', q);
  if (!dir) dir = ths.findIndex((b) => b.dataset.to === to) >= ths.findIndex((b) => b.classList.contains('on')) ? 1 : -1;
  const fromStrip = !!document.activeElement?.closest?.('.qv-strip');
  q.dataset.pid = n.dataset.pid;
  for (const s of ['.qv-n', '.qv-full']) { const a = $(s, q), b = $(s, n); if (a && b) a.replaceWith(b); }
  $$('.qv-nav', q).forEach((b) => { const nb = $(`.qv-nav.${b.classList.contains('next') ? 'next' : 'prev'}`, n); if (nb) { b.dataset.to = nb.dataset.to; b.setAttribute('aria-label', nb.getAttribute('aria-label')); } });
  const body = $('.qv-body', q), nbody = $('.qv-body', n);
  if (body && nbody) { body.replaceWith(nbody); if (!calm()) nbody.animate([{ opacity: 0.3, transform: 'translateY(5px)' }, { opacity: 1, transform: 'none' }], { duration: 340, easing: 'cubic-bezier(.2,.7,.2,1)' }); }
  ths.forEach((b) => { const on = b.dataset.to === to; b.classList.toggle('on', on); if (on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
  qvStrip(true);
  if (fromStrip && q.scrollTop > 30) q.scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' });
  if (!q.contains(document.activeElement)) $('.qv-x', q)?.focus({ preventScroll: true });
  // the photo (and the bottle badge) cross-fade in once decoded; a newer step wins over an older one
  const fig = $('.qv-im', q); const img = $('.qv-im > img:first-child', n); const nbt = $('.qv-bt', n); if (!fig || !img) return;
  const tok = (w._nav = (w._nav || 0) + 1);
  const dx = (document.dir === 'rtl' ? -1 : 1) * dir * 22;
  Promise.race([img.decode ? img.decode() : Promise.resolve(), new Promise((r) => setTimeout(r, 700))]).catch(() => {}).then(() => {
    if (w._nav !== tok || !fig.isConnected) return;
    const old = [...fig.querySelectorAll(':scope > img:not(.qv-bt)')]; const bt = $('.qv-bt', fig);
    img.classList.add('qv-in'); fig.insertBefore(img, bt);
    const done = () => { if (w._nav !== tok) return; old.forEach((o) => o.remove()); img.classList.remove('qv-in'); };
    if (calm()) done(); else img.animate([{ opacity: 0, transform: `translateX(${dx}px) scale(1.025)` }, { opacity: 1, transform: 'none' }], { duration: 460, easing: 'cubic-bezier(.2,.7,.2,1)' }).finished.then(done, done);
    if (bt && nbt) { const src = nbt.getAttribute('src'); bt.hidden = !src; if (src && bt.getAttribute('src') !== src) { bt.src = src; if (!calm()) bt.animate([{ opacity: 0, transform: 'scale(.9)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: 120, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' }); } }
  });
  qvPrefetch();
}
// Load the photos of the scents on either side ahead of time, so the next step is instant.
function qvPrefetch() {
  $$('#modal .qv-bg:not(.bye) .qv-nav').forEach((b) => { const p = db.product(b.dataset.to); if (p?.img) { const i = new Image(); i.decoding = 'async'; i.src = S.small(p.img); } });
}
function qvStrip(smooth) {
  const th = $('.qv-th.on'); const st = th?.parentElement; if (!th || !st) return;
  const left = th.offsetLeft - (st.clientWidth - th.offsetWidth) / 2;
  st.scrollTo({ left, behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto' });
}
// Swipe the scent photo (or use the arrow keys) to move between scents.
let qvX = null;
document.addEventListener('touchstart', (e) => { const f = e.target.closest?.('.qv-im'); qvX = f ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
document.addEventListener('touchend', (e) => {
  if (!qvX) return; const t0 = e.changedTouches[0]; const dx = t0.clientX - qvX[0]; const dy = t0.clientY - qvX[1]; qvX = null;
  if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.3) return;
  const fwd = getLang() === 'he' ? dx > 0 : dx < 0; $(`.qv-nav.${fwd ? 'next' : 'prev'}`)?.click();
}, { passive: true });
document.addEventListener('keydown', (e) => {
  if (!$('#modal .qv-bg:not(.bye)') || !['ArrowLeft', 'ArrowRight'].includes(e.key) || e.target.closest?.('input[type="radio"]')) return;
  const fwd = (e.key === 'ArrowLeft') === (getLang() === 'he'); $(`.qv-nav.${fwd ? 'next' : 'prev'}`)?.click(); e.preventDefault();
});
function aoFilter() {
  const box = $('.ao'); if (!box) return; const q = clean($('.ao-q', box)?.value || '', 60); const s = $('.ao-c.on', box)?.dataset.s || ''; let n = 0;
  $$('.ao-it', box).forEach((it) => { const p = db.product(it.dataset.pid); const ok = (!s || it.dataset.s === s) && (!q || (p && fits(p, q))); it.hidden = !ok; if (ok) n++; });
  const none = $('.ao-none', box); if (none) none.hidden = n > 0; const mi = $('.mx input', box); if (mi && !n && q) mi.value = q;
}
// Bundle photos exist in every diffuser colour (data-cimg: colour -> photo).
const curColour = () => $('input[name="opt"]:checked')?.value || '';
// A skin's preview on the device in the picked colour (white / grey).
const skinSrc = (c) => (/אפור|gr[ae]y/i.test(curColour()) && c.dataset.onG) || c.dataset.on || $('img', c.closest('.sk'))?.getAttribute('src') || '';
// The skin(s) picked, shown on the device as the first gallery slide: the SAY 100 photo already dressed,
// or — on a bundle — the version and colour on screen, its device(s) dressed right here in the browser.
let dressTok = 0;
function showSkins(just) {
  const on = $$('[data-input="skin"]:checked'); const tok = ++dressTok;
  if (!on.length) { $('.gx-pick')?.remove(); return; }
  const last = just?.checked ? just : on[on.length - 1]; const nm = (c) => c.dataset.name || c.value;
  const sz = $('input[name="size"]:checked'); const base = sz ? colourImg(sz) || sz.dataset.img || '' : '';
  const faces = base ? S.facesOf(base).length : 0;
  if (!faces) { showPick(skinSrc(last), nm(last)); return; }
  const list = faces > 1 ? on : [last];
  dressShot(base, list.map((c) => c.dataset.art)).then((u) => { if (tok === dressTok) showPick(u, list.map(nm).join(' · ')); })
    .catch(() => { if (tok === dressTok) showPick(skinSrc(last), nm(last)); });
}
// Lay skin artwork on the SAY 100 face(s) of a photo: cut to the face, lit by the face's own light (the photo's face shrunk
// to a few pixels and stretched back — a soft blur any browser can do), a fine inner shadow along the bezel and a faint gloss.
const dressCache = new Map();
const loadImg = (src) => new Promise((ok, no) => { const i = new Image(); i.decoding = 'async'; i.onload = () => ok(i); i.onerror = no; i.src = src; });
function rrect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
// The unit square onto a four-corner face (a projective map), so a skin follows the device's angle.
function sqToQuad(q) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q;
  const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3;
  let g = 0, h = 0; if (Math.abs(sx) > 1e-9 || Math.abs(sy) > 1e-9) { const den = dx1 * dy2 - dx2 * dy1; g = (sx * dy2 - dx2 * sy) / den; h = (dx1 * sy - sx * dy1) / den; }
  const a = x1 - x0 + g * x1, b = x3 - x0 + h * x3, d = y1 - y0 + g * y1, e = y3 - y0 + h * y3;
  return (u, v) => { const w = g * u + h * v + 1; return [(a * u + b * v + x0) / w, (d * u + e * v + y0) / w]; };
}
const det3 = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
const solve3 = (S, r) => { const D = det3(S); return [0, 1, 2].map((k) => det3(S.map((row, i) => row.map((v, j) => (j === k ? r[i] : v)))) / D); };
// One triangle of the texture onto one triangle of the photo (a hair larger, so the seams close).
function texTri(c, img, s, d) {
  const cx = (d[0][0] + d[1][0] + d[2][0]) / 3, cy = (d[0][1] + d[1][1] + d[2][1]) / 3;
  const ex = (p) => { const dx = p[0] - cx, dy = p[1] - cy, l = Math.hypot(dx, dy) || 1; return [p[0] + (dx / l) * 0.9, p[1] + (dy / l) * 0.9]; };
  const S = s.map(([x, y]) => [x, y, 1]); const [A, C, E] = solve3(S, d.map((p) => p[0])); const [B, D, F] = solve3(S, d.map((p) => p[1]));
  if (![A, B, C, D, E, F].every(Number.isFinite)) return;
  const e = d.map(ex); c.save(); c.beginPath(); c.moveTo(e[0][0], e[0][1]); c.lineTo(e[1][0], e[1][1]); c.lineTo(e[2][0], e[2][1]); c.closePath(); c.clip();
  c.setTransform(A, B, C, D, E, F); c.drawImage(img, 0, 0); c.restore();
}
// A rounded rectangle drawn in the face's own (flat) space and carried onto the photo, padded by `pad` flat pixels.
function quadPath(c, H, fw, fh, r, pad = 0) {
  const u = (x) => (x + 0) / fw, pts = [];
  const arc = (cx, cy, a0) => { for (let i = 0; i <= 6; i++) { const t = a0 + (i / 6) * (Math.PI / 2); pts.push([cx + Math.cos(t) * (r + pad), cy + Math.sin(t) * (r + pad)]); } };
  arc(fw - r, r, -Math.PI / 2); arc(fw - r, fh - r, 0); arc(r, fh - r, Math.PI / 2); arc(r, r, Math.PI);
  c.beginPath(); pts.forEach(([x, y], i) => { const [X, Y] = H(u(x), y / fh); i ? c.lineTo(X, Y) : c.moveTo(X, Y); }); c.closePath();
}
function dressShot(base, arts) {
  const key = base + '|' + arts.join(',');
  if (!dressCache.has(key)) dressCache.set(key, (async () => {
    const faces = S.facesOf(base); if (!faces.length || !arts.length) throw new Error('nothing to dress');
    const [im, ...sk] = await Promise.all([loadImg(base), ...arts.map(loadImg)]);
    const W = im.naturalWidth; const H0 = im.naturalHeight; const k = W / 1254;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H0; const c = cv.getContext('2d'); c.drawImage(im, 0, 0);
    const photo = c.getImageData(0, 0, W, H0).data;
    faces.forEach((f, n) => {
      const Q = f.map(([x, y]) => [x * k, y * k]); const H = sqToQuad(Q);
      const len = (p, q2) => Math.hypot(p[0] - q2[0], p[1] - q2[1]);
      const fw = Math.round((len(Q[0], Q[1]) + len(Q[3], Q[2])) / 2); const fh = Math.round((len(Q[0], Q[3]) + len(Q[1], Q[2])) / 2); const r = Math.round(fw * 0.058);
      const art = sk[n % sk.length]; const id = (arts[n % arts.length].match(/skin-(\d+)/) || [])[1];
      let [px0, py0, px1, py1] = S.SKIN_PANEL[id] || [0, 0, art.naturalWidth, art.naturalHeight];
      const pw = px1 - px0; const ph = py1 - py0; const want = fw / fh;
      if (pw / ph > want) { const w2 = ph * want; px0 += (pw - w2) / 2; px1 = px0 + w2; } else { const h2 = pw / want; py0 += (ph - h2) / 2; py1 = py0 + h2; }
      // The face's own light, read from the photo through the same corners (a 6-wide grid, contrast lifted around its median).
      const sw = 6; const sh = Math.max(6, Math.round(6 * fh / fw)); const rw = Math.max(2, Math.round(fw / 14));
      const lc = document.createElement('canvas'); lc.width = sw; lc.height = sh; const lx = lc.getContext('2d'); const d = lx.createImageData(sw, sh); const lum = [];
      for (let j = 0; j < sh; j++) for (let i = 0; i < sw; i++) {
        const [X, Y] = H((i + 0.5) / sw, (j + 0.5) / sh); let t = 0, m = 0;
        for (let yy = Math.max(0, Math.round(Y - rw)); yy <= Math.min(H0 - 1, Math.round(Y + rw)); yy += 2) for (let xx = Math.max(0, Math.round(X - rw)); xx <= Math.min(W - 1, Math.round(X + rw)); xx += 2) { const o = (yy * W + xx) * 4; t += 0.299 * photo[o] + 0.587 * photo[o + 1] + 0.114 * photo[o + 2]; m++; }
        lum.push(m ? t / m : 128);
      }
      const med = [...lum].sort((a, b) => a - b)[lum.length >> 1];
      lum.forEach((v, q2) => { const g = Math.max(0, Math.min(255, 128 + (v - med) * 1.6)); d.data[q2 * 4] = d.data[q2 * 4 + 1] = d.data[q2 * 4 + 2] = g; d.data[q2 * 4 + 3] = 255; });
      lx.putImageData(d, 0, 0);
      // The skin, flat: cut to the face's shape, lit, a fine inner shadow along the bezel and a faint gloss.
      const fc = document.createElement('canvas'); fc.width = fw; fc.height = fh; const fx = fc.getContext('2d'); fx.imageSmoothingQuality = 'high';
      fx.drawImage(art, px0, py0, px1 - px0, py1 - py0, 0, 0, fw, fh);
      fx.globalCompositeOperation = 'overlay'; fx.globalAlpha = 0.55; fx.drawImage(lc, 0, 0, fw, fh);
      fx.globalCompositeOperation = 'source-over'; fx.globalAlpha = 1;
      fx.save(); rrect(fx, 0, 0, fw, fh, r); fx.clip(); fx.shadowColor = 'rgba(0,0,0,.22)'; fx.shadowBlur = 12 * k; fx.lineWidth = 20 * k; fx.strokeStyle = '#000';
      rrect(fx, -10 * k, -10 * k, fw + 20 * k, fh + 20 * k, r + 10 * k); fx.stroke(); fx.restore();
      const lam = 0.9 / (1 / fw ** 2 + 1 / fh ** 2); const gl = fx.createLinearGradient(0, 0, lam / fw, lam / fh);
      gl.addColorStop(0, 'rgba(255,255,255,.12)'); gl.addColorStop(1, 'rgba(255,255,255,0)'); fx.fillStyle = gl; fx.fillRect(0, 0, fw, fh);
      // Then onto the photo through the four corners, in small triangles, inside the face's rounded outline.
      const NX = 10, NY = Math.max(10, Math.round(10 * fh / fw)); const grid = [];
      for (let j = 0; j <= NY; j++) { grid.push([]); for (let i = 0; i <= NX; i++) grid[j].push([H(i / NX, j / NY), [(i / NX) * fw, (j / NY) * fh]]); }
      c.save(); quadPath(c, H, fw, fh, r); c.clip();
      for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
        const p00 = grid[j][i], p10 = grid[j][i + 1], p01 = grid[j + 1][i], p11 = grid[j + 1][i + 1];
        texTri(c, fc, [p00[1], p10[1], p11[1]], [p00[0], p10[0], p11[0]]);
        texTri(c, fc, [p00[1], p11[1], p01[1]], [p00[0], p11[0], p01[0]]);
      }
      c.restore();
    });
    const blob = await new Promise((ok) => { try { cv.toBlob(ok, 'image/jpeg', 0.9); } catch { ok(null); } });
    return blob ? URL.createObjectURL(blob) : cv.toDataURL('image/jpeg', 0.9);
  })().catch((e) => { dressCache.delete(key); throw e; }));
  return dressCache.get(key);
}
// Bag and order lines of a bundle with skins: dress their photo once it is on the page.
function dressImgs() {
  $$('img[data-dress]:not([data-dressed])').forEach((im) => {
    im.dataset.dressed = '1';
    dressShot(im.dataset.dress, (im.dataset.skins || '').split('|').filter(Boolean)).then((u) => { im.src = u; }).catch(() => {});
  });
}
new MutationObserver(() => { if (document.querySelector('img[data-dress]:not([data-dressed])')) requestAnimationFrame(dressImgs); }).observe(document.body, { childList: true, subtree: true });
const colourImg = (el) => { try { return JSON.parse(el.dataset.cimg || '{}')[curColour()] || ''; } catch { return ''; } };
// Repaint every gallery picture (and its thumbnail) in the picked colour; true when the gallery has colour photos.
function recolour() {
  let any = false;
  $$('.gx-slide img[data-cimg]').forEach((im) => {
    const src = colourImg(im); if (!src) return; any = true;
    if (im.getAttribute('src') === src) return;
    im.src = src; const t = $(`.gx-thumbs button[data-i="${im.closest('.gx-slide')?.dataset.i}"] img`);
    if (t) t.src = /-sm\.webp$/.test(t.getAttribute('src') || '') ? src.replace(/\.webp$/, '-sm.webp') : src;
  });
  return any;
}
// The colour / scent card under the choices follows the pick.
function optCard(el) {
  const c = $('.op-shot'); const s = el.dataset.shot; if (!c || !s) return;
  const im = $('img', c); const name = el.closest('label')?.textContent.trim() || el.value;
  im.src = s; im.alt = `${$('.pdp-info h1')?.textContent.trim() || ''} — ${name}`; $('.ops-l', c).textContent = name;
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) im.animate([{ opacity: 0.2, transform: 'scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 360, easing: 'ease-out' });
}
// The WhatsApp quote link names exactly what is chosen: version and scent / colour.
// The free skins follow the version picked: one per device (three on the three-device bundle).
function skinFreeSync(size) {
  const f = pkForm(); const g = $('.sk-grid'); const p = f && db.product(f.dataset.id); if (!g || !p?.skins?.length) return;
  size = size || f.querySelector('input[name="size"]:checked')?.value || f.querySelector('input[name="size"]')?.value; const n = S.skinFree(p, size);
  if (+g.dataset.free === n) return; g.dataset.free = n;
  const t1 = $('#sk-free'); if (t1) t1.textContent = S.skinFreeTxt(n);
  const gb = $('.sk-gift .skg-t b'); if (gb) gb.textContent = S.skinGiftTxt(n);
  const sm = $('.sk-gift:not(.done) .skg-t small'); if (sm) sm.textContent = S.skinGiftSub(n);
  const c = $('[data-input="skin"]', g); if (c) c.dispatchEvent(new Event('change', { bubbles: true }));
}
function quoteLink() {
  const a = $('.q-size a.q-wa'); const f = a?.closest('form'); if (!f) return;
  const size = $$('input[name="size"][type="radio"]', f).length ? f.querySelector('input[name="size"]:checked')?.value : '';
  const he = getLang() === 'he'; const sur = f.querySelector('[data-input="surprise"]')?.checked;
  const picks = $$('[data-input="pick"]:checked:not([data-x])', f).map((c) => c.value); const xs = $$('[data-input="pick"][data-x]:checked', f).map((c) => c.value);
  const sk = $$('[data-input="skin"]:checked', f).map((c) => c.value);
  const more = (sur ? `\n${he ? 'ניחוחות: הפתיעו אותי' : 'Scents: surprise me'}` : picks.length ? `\n${he ? 'ניחוחות' : 'Scents'}: ${picks.join(', ')}` : '') + (xs.length ? `\n${he ? 'תמציות נוספות' : 'Extra scents'}: ${xs.join(', ')}` : '') + (sk.length ? `\n${he ? (sk.length > 1 ? 'טפטים' : 'טפט') : 'Skins'}: ${sk.join(', ')}` : '');
  a.href = a.dataset.base + encodeURIComponent(a.dataset.msg + S.quoteBits(size, f.querySelector('input[name="opt"]:checked')?.value) + more);
}
// ---- Bundle scents: the included ones, a swap when they are all picked, and extra scents priced by the version's bottle size ----
const pkForm = () => $('.pdp form[data-form="add"]');
const pkSize = () => { const f = pkForm(); return f && (f.querySelector('input[name="size"]:checked') || f.querySelector('input[name="size"][type="hidden"]')); };
const pkIn = (v) => $$('[data-input="pick"]').find((c) => c.value === v);
function unX(c) { delete c.dataset.x; c.closest('.pk-chip')?.classList.remove('xtra'); c.nextElementSibling?.removeAttribute('data-tag'); }
function pkExtras() {
  const box = $('.pk-xl'); if (!box) return; const he = getLang() === 'he'; const sz = pkSize(); const unit = +(sz?.dataset.unit || 0);
  const xs = $$('[data-input="pick"][data-x]:checked').map((c) => ({ c, o: S.oilAt(c.dataset.id, unit) }));
  xs.filter((x) => !x.o).forEach(({ c }) => { unX(c); c.checked = false; });
  const ok = xs.filter((x) => x.o); const sum = ok.reduce((a, x) => a + x.o.price, 0);
  ok.forEach(({ c, o }) => c.nextElementSibling?.setAttribute('data-tag', '+' + money(o.price, getLang())));
  box.hidden = !ok.length;
  render(box, html`<p class="pk-xh">${he ? 'תמציות נוספות' : 'Extra scents'}</p>${ok.map(({ c, o }) => html`<div class="pk-xr"><span><b>${c.dataset.name || c.value}</b><small>${o.label}</small></span><em>+${money(o.price, getLang())}</em><button type="button" class="pk-xrm" data-action="pk-xrm" data-v="${c.value}" aria-label="${he ? 'הסרת' : 'Remove'} ${c.dataset.name || c.value}">×</button></div>`)}`);
  const pc = $('#pick-count'); if (pc) pc.dataset.x = ok.length ? `+${ok.length}` : '';
  const now = $('.pp-now'); const q = !!sz?.dataset.q;
  if (now && !q && sz?.dataset.price) now.textContent = money(+sz.dataset.price + sum, getLang());
  let note = $('.pp-xt'); if (!note && sum) { note = document.createElement('span'); note.className = 'pp-xt'; $('#pdp-price')?.append(note); }
  if (note) { note.hidden = !sum || q; note.textContent = sum ? (he ? `כולל ${ok.length === 1 ? 'תמצית נוספת' : ok.length + ' תמציות נוספות'} · +${money(sum, 'he')}` : `incl. ${ok.length} extra · +${money(sum, 'en')}`) : ''; }
  barPrice(); quoteLink();
}
// All the included scents are picked and another is tapped: offer to swap, or to add it as an extra bottle at its real price.
function pkPop(el, max) {
  $('.pk-pop')?.remove(); const he = getLang() === 'he'; const panel = el.closest('.pk-g'); if (!panel) return;
  const o = S.oilAt(el.dataset.id, +(pkSize()?.dataset.unit || 0)); const nm = el.dataset.name || el.value;
  const base = $$('[data-input="pick"]:checked:not([data-x])');
  const pop = document.createElement('div'); pop.className = 'pk-pop'; pop.setAttribute('role', 'group'); pop.setAttribute('aria-label', he ? 'החלפה או תוספת' : 'Swap or add');
  render(pop, html`<p class="pk-pop-t">${he ? (max === 1 ? 'כבר בחרתם את הניחוח שכלול במארז' : `כבר בחרתם את ${max} הניחוחות שכלולים במארז`) : (max === 1 ? 'You already picked the included scent' : `You already picked the ${max} included scents`)}</p>
    <p class="pk-pop-s">${he ? `מה נעשה עם ${nm}?` : `What shall we do with ${nm}?`}</p>
    <div class="pk-pop-sw"><span>${he ? (max === 1 ? 'החלפה' : 'להחליף במקום') : 'Swap'}</span>${base.map((c) => html`<button type="button" data-action="pk-swap" data-from="${c.value}" data-to="${el.value}"><s>${c.dataset.name || c.value}</s><i aria-hidden="true">${he ? '←' : '→'}</i><b>${nm}</b></button>`)}</div>
    ${o ? html`<button type="button" class="pk-pop-add" data-action="pk-xtra" data-v="${el.value}"><i aria-hidden="true">+</i><span><b>${he ? 'להוסיף כתמצית נוספת' : 'Add as an extra scent'}</b><small>${nm} · ${o.label}</small></span><em>+${money(o.price, getLang())}</em></button>` : ''}
    <button type="button" class="pk-pop-x" data-action="pk-pop-x">${he ? 'ביטול' : 'Cancel'}</button>`);
  const ph = panel.querySelector('.pk-ph'); if (ph) ph.after(pop); else panel.prepend(pop);
  requestAnimationFrame(() => { pop.classList.add('on'); pop.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); pop.querySelector('button')?.focus({ preventScroll: true }); });
}
// Bundle versions hold different numbers of scents: re-size the scent picker (0 = no oils in this version).
function setPicks(n) {
  const box = $('.pick-groups'); if (!box) return; const fs = box.closest('.pk'); if (fs) fs.hidden = !n; $('.pk-pop')?.remove();
  if (!n) { $$('[data-input="pick"][data-x]').forEach((c) => { unX(c); c.checked = false; }); pkExtras(); return; }
  if (+box.dataset.max === n) { pkExtras(); return; }
  box.dataset.max = n; const base = $$('[data-input="pick"]:checked:not([data-x])');
  base.slice(n).forEach((c) => { c.checked = false; c.closest('.pk-chip')?.classList.remove('auto'); });
  // A bigger version: extra scents become included ones first.
  let room = n - Math.min(base.length, n); $$('[data-input="pick"][data-x]:checked').forEach((c) => { if (room > 0) { unX(c); room--; } });
  const pt = S.pickTexts(n, true); const h = $('.pk-ht'); if (h) h.textContent = pt.head; const hi = $('.pk-hint'); if (hi) hi.textContent = pt.hint; const st = $('.pk-st'); if (st) st.textContent = pt.sur;
  $('[data-input="surprise"]')?.dispatchEvent(new Event('change', { bubbles: true }));
  pkExtras();
}
document.addEventListener('change', (e) => {
  const el = e.target; const k = el.dataset.input; if (!k) return;
  const map = { sort: 'sort', range: 'range', pcat: 'pcat', ur: 'ur', om: 'om', os: 'os', qk: 'qk' };
  if (map[k]) { state[map[k]] = k === 'range' ? +el.value : el.value; rerender(); }
  if (k === 'size') {
    const fmt = (n) => new Intl.NumberFormat(getLang() === 'he' ? 'he-IL' : 'en-IL', { style: 'currency', currency: 'ILS', maximumFractionDigits: 0 }).format(n);
    const now = $('.pp-now'), was = $('.pp-was'), w = +el.dataset.was || 0;
    if (now) now.textContent = fmt(+el.dataset.price);
    if (was) { was.hidden = !w; $('s', was).textContent = w ? fmt(w) : ''; }
    const sl = $('.pp-sale'); if (sl) { sl.hidden = !el.dataset.sale || !+el.dataset.save; const st = $('.pp-st', sl); if (st) st.textContent = +el.dataset.save ? (getLang() === 'he' ? `מחיר מועדון · ${el.dataset.save}%-` : `Club price · ${el.dataset.save}% off`) : ''; }
    const pc = $('.pp-club'); if (pc) { pc.hidden = !el.dataset.club; const v = $('.pp-cv', pc); if (v) v.textContent = el.dataset.club || ''; }
    // Oils: the size is named next to the price (and its bottle photo is shown, below).
    $$('.szs-l').forEach((x) => (x.textContent = el.value));
    const k = $('.ml10'); if (k) k.hidden = !/^10\s*מ"ל$|^10\s*ml$/i.test(el.value.trim());
    // A version without a price is offered on request: no basket, a WhatsApp quote for exactly that version.
    const qs = $('.q-size');
    if (qs) {
      const q = !!el.dataset.q; qs.hidden = !q; const br = $('.pdp .buy-row'); if (br) br.hidden = q; const qy = $('.pdp .pp-row .qty'); if (qy) qy.hidden = q;
      if (q) { if (now) now.textContent = getLang() === 'he' ? 'מחיר בהצעה אישית' : 'Price on request'; if (was) was.hidden = true; if (sl) sl.hidden = true; }
    }
    const wr = $('.ws-row'); if (wr) { const g = !!el.dataset.ws; wr.hidden = !g; if (!el.dataset.q) { const br = $('.pdp .buy-row'); if (br) br.hidden = g; const qy = $('.pdp .pp-row .qty'); if (qy) qy.hidden = g; } }
    quoteLink();
    const shot = $('.sz-shot'); if (shot) { const b = el.dataset.bottle; shot.hidden = !b; if (b) { $('img', shot).src = b; $('.szs-l', shot).textContent = el.value; } }
    if (el.dataset.img) jumpToImg(colourImg(el) || el.dataset.img);
    else if (el.dataset.bottle) jumpToImg(el.dataset.bottle);
    barPrice();
    const pbox = $('.pick-groups'); if (pbox) setPicks(el.dataset.picks ? +el.dataset.picks : +pbox.dataset.base);
    if ($('.gx-pick')) showSkins();
    skinFreeSync(el.value);
  }
  if (k === 'qv-size') {
    const w = el.closest('.qv'); const b = $('.qv-add', w); if (b) { b.dataset.size = el.value; b.dataset.price = el.dataset.price; b.dataset.ws = el.dataset.ws || ''; b.classList.toggle('ws', !!el.dataset.ws); b.classList.remove('done'); }
    const nw = $('.qv-ws', w); if (nw) nw.hidden = !el.dataset.ws; const qb = $('.qb-q', w); if (qb) qb.hidden = !!el.dataset.ws;
    const pr = $('.qv-pr', w); if (pr) pr.textContent = money(+el.dataset.price * Math.max(1, parseInt($('.qb-n', w)?.value) || 1), getLang());
    const bt = $('.qv-bt', w); const nb = el.dataset.bottle;
    if (bt && !nb) bt.hidden = true;
    if (bt && nb && bt.getAttribute('src') !== nb) { const im = new Image(); im.src = nb; Promise.race([im.decode ? im.decode() : Promise.resolve(), new Promise((r) => setTimeout(r, 600))]).catch(() => {}).then(() => { if (el.checked) { bt.src = nb; bt.hidden = false; if (!calm()) bt.animate([{ opacity: 0, transform: 'scale(.9)' }, { opacity: 1, transform: 'none' }], { duration: 340, easing: 'cubic-bezier(.2,.7,.2,1)' }); } }); } else if (bt && nb) bt.hidden = false;
  }
  if (k === 'qb-size' || k === 'qb-col') {
    const w = el.closest('.qv'); const b = $('.qb-add', w); if (!b) return;
    if (k === 'qb-size') { b.dataset.size = el.value; b.dataset.price = el.dataset.price; } else b.dataset.opt = el.value;
    b.classList.remove('done'); if (el.dataset.img) { const im = $('.qb-img', w); if (im) im.src = el.dataset.img; }
    const q = $('.qb-n', w); if (q) qbPrice(q);
  }
  if (k === 'skin') {
    skinFreeSync();
    const he = getLang() === 'he'; const box = el.closest('.sk-grid'); const free = +box.dataset.free || 0; const each = +box.dataset.each || 0;
    const on = $$('[data-input="skin"]:checked', box); const extra = Math.max(0, on.length - free);
    $$('.sk', box).forEach((l) => l.removeAttribute('data-tag'));
    on.forEach((c, i) => c.closest('.sk').setAttribute('data-tag', i < free ? (he ? 'מתנה' : 'Free') : `+${money(each, getLang())}`));
    const n = $('#sk-n'); if (n) n.textContent = extra ? `${on.length} ${he ? 'עיצובים' : 'designs'} · +${money(extra * each, getLang())}` : on.length ? (he ? `${on.length === 1 ? 'עיצוב 1' : on.length + ' עיצובים'} · מתנה` : `${on.length} · free`) : '';
    showSkins(el); quoteLink();
    // The gift banner names what was picked.
    const g = $('.sk-gift'); if (g) { g.classList.toggle('done', on.length > 0); const sm = $('.skg-t small', g); if (sm) sm.textContent = on.length ? `${he ? 'נבחר' : 'Picked'}: ${on.map((c) => c.dataset.name || c.value).join(', ')}` : S.skinGiftSub(free); const bt = $('.skg-btn', g); if (bt) bt.textContent = on.length ? (he ? 'החלפת עיצוב' : 'Change design') : he ? 'בחירת עיצוב' : 'Choose design'; }
  }
  if (k === 'cart-all') { $$('[data-input="cart-sel"]').forEach((c) => (c.checked = el.checked)); cartSelCount(); }
  if (k === 'cart-sel') cartSelCount();
  if (k === 'gl-hang') { const c = $('.gl-hcol'); if (c) c.hidden = !el.checked; }
  if (k === 'gl-file') { const fl = el.files?.[0]; const sfx = el.dataset.sfx || ''; const pv = $('#gl-pv' + sfx); const fn = $('#gl-fn' + sfx);
    if (fl && !/^image\//.test(fl.type)) { el.value = ''; toast(getLang() === 'he' ? 'אפשר לצרף רק קובץ תמונה' : 'Images only'); return; }
    if (fl && fl.size > 25 * 1024 * 1024) { el.value = ''; toast(getLang() === 'he' ? 'הקובץ גדול מ־25MB' : 'File over 25MB'); return; }
    if (pv) { if (pv.src) URL.revokeObjectURL(pv.src); if (fl) { pv.src = URL.createObjectURL(fl); pv.hidden = false; } else pv.hidden = true; }
    if (fn && fl) fn.textContent = fl.name; state.glFile = fl || null; }
  if (k === 'gl-shape') {
    const custom = el.value === 'custom' || el.value === 'photo'; const mode = custom ? el.value : 'std';
    $$('.gl-custom [data-m]').forEach((x) => (x.hidden = !x.dataset.m.split(' ').includes(el.value)));
    $$('.gl-d').forEach((x) => (x.hidden = x.dataset.mode !== mode));
    $$('.gl-sizes').forEach((g) => (g.hidden = custom || g.dataset.shape !== el.value));
    const c = $('.gl-custom'); if (c) c.hidden = !custom; const br = $('.pdp .buy-row'); if (br) br.hidden = custom; const pp = $('#pdp-price'); if (pp) pp.hidden = custom; const uw = $('.gl-upwrap'); if (uw) uw.hidden = custom; const hg = $('.gl-hang'); if (hg) hg.hidden = custom;
    if (!custom) { const r = $(`.gl-sizes[data-shape="${el.value}"] input[name="size"]`); if (r) { r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); } }
    barPrice();
  }
  if (k === 'qm-c') { qmColour(el.value); return; }
  if (k === 'bz-sz') { bzSync(); return; }
  if (k === 'qc-del') { const f = el.form; const a = f && $('.qcf-addr', f); if (a) a.hidden = el.value === 'pickup'; return; }
  if (k === 'opt') {
    const sz = recolour() && $('input[name="size"]:checked');
    const img = sz ? colourImg(sz) || sz.dataset.img : el.dataset.img;
    const cf = colourSlides(el.value);
    if (galleryPick) { /* the photo on screen chose this colour: stay on it */ } else if (cf) { choiceMove = Date.now(); goSlide(cf); } else if (img && !$('.gx-slide[data-col]:not([data-col=""])')) jumpToImg(img);
    optCard(el); quoteLink();
    // A skin already picked: dress the device in the new colour.
    if ($('.gx-pick')) showSkins();
  }
  if (k === 'use-points') { db.setUsePoints(el.checked); rerender(); return; }
  if (k === 'pick' || k === 'surprise') {
    const box = $('.pick-groups'); const max = +box.dataset.max; const sur = $('[data-input="surprise"]').checked;
    if (k === 'pick' && el.dataset.x && !el.checked) unX(el);
    if (k === 'pick') $('.pk-pop')?.remove();
    if (k === 'pick' && el.checked && !el.dataset.x && $$('[data-input="pick"]:checked:not([data-x])').length > max) { el.checked = false; pkPop(el, max); }
    $$('[data-input="pick"]').forEach((c) => (c.disabled = sur && !c.dataset.x));
    const n = $$('[data-input="pick"]:checked:not([data-x])').length;
    $('#pick-count').textContent = sur ? (getLang() === 'he' ? 'נבחר' : 'Set') : `${n}/${max}`; const fill = $('#pk-fill'); const fb = $('.pk-fill'); if (fb) { fb.hidden = sur || n === 0 || n >= max; const ft = $('#pk-fill-t'); if (ft) ft.textContent = getLang() === 'he' ? `בחרתם ${n} — נשלים לכם עוד ${max - n} מהניחוחות הכי אהובים` : `You picked ${n} — we'll add ${max - n} of our most-loved scents`; }
    const sb = $('.pk-sur'); if (sb) sb.hidden = !sur && n > 0; if (fill) fill.style.width = (sur ? 100 : Math.round((n / max) * 100)) + '%';
    $('.pk')?.classList.toggle('done', sur || n === max); $('.pk-groups')?.classList.toggle('off', sur);
    $$('.pk-g-n').forEach((b) => { const c = $$(`[data-input="pick"][data-g="${b.dataset.g}"]:checked`).length; b.textContent = c ? c : ''; });
    pkExtras();
  }
  if (k === 'ws-toggle') $('#biz-f').hidden = !el.checked;
  if (k === 'sel') { el.checked ? state.sel.add(el.dataset.id) : state.sel.delete(el.dataset.id); rerender(); }
  if (k === 'sel-all') { $$('[data-input="sel"]').forEach((c) => (el.checked ? state.sel.add(c.dataset.id) : state.sel.delete(c.dataset.id))); rerender(); }
  if (k === 'bulk-status' && el.value) { const n = state.sel.size; state.sel.forEach((oid) => db.setOrderStatus(oid, el.value, db.me()?.name)); state.sel.clear(); toast(getLang() === 'he' ? `${n} הזמנות עודכנו` : `${n} orders updated`); rerender(); }
  if (k === 'p-stock') { const p = db.product(el.dataset.id); db.saveProduct({ ...p, stock: Math.max(0, parseInt(el.value) || 0) }); toast(getLang() === 'he' ? 'המלאי עודכן' : 'Stock updated'); }
  if (k === 'p-price') { const p = db.product(el.dataset.id); const v2 = Math.max(0, +el.value || 0); if (v2) { const sizes = p.sizes.map((x, i) => (i ? x : { ...x, price: v2 })); db.saveProduct({ ...p, sizes }); toast(getLang() === 'he' ? 'המחיר עודכן' : 'Price updated'); } }
  if (k === 'p-active') { const p = db.product(el.dataset.id); db.saveProduct({ ...p, active: el.checked }); toast(el.checked ? (getLang() === 'he' ? 'המוצר מוצג באתר' : 'Product is live') : (getLang() === 'he' ? 'המוצר הוסתר' : 'Product hidden')); rerender(); }
  if (k === 'role') { db.updateUser(el.dataset.id, { role: el.value, wsRequest: el.value === 'wholesale' ? false : undefined }); toast(getLang() === 'he' ? 'נשמר' : 'Saved'); }
  if (k === 'm-status') { db.setOrderStatus(el.dataset.id, el.value, db.me()?.name); toast(getLang() === 'he' ? 'נשמר' : 'Saved'); closeModal(); rerender(); }
  if (k === 'm-courier') { db.assignCourier(el.dataset.id, el.value); toast(getLang() === 'he' ? 'נשמר' : 'Saved'); }
});

document.addEventListener('submit', async (e) => {
  if (e.target.id === 'search-form') { e.preventDefault(); const first = $('#search-results a'); if (first) location.hash = first.getAttribute('href'); return; }
  const f = e.target; const kind = f.dataset.form; if (!kind) return;
  e.preventDefault();
  const btn = f.querySelector('[type="submit"]'); if (btn?.disabled) return;
  if (kind === 'add') {
    const d = new FormData(f); const qty = Math.max(1, Math.min(99, parseInt(d.get('qty')) || 1));
    const p = db.product(f.dataset.id); let opt = clean(d.get('opt') || '', 40);
    const sz = p.sizes.find((x) => x.label === d.get('size')); if (!p.glass && sz && !(sz.price > 0)) return;
    if (S.wsGate(p, sz)) { location.hash = '#/account/ws'; return; }
    const need = S.sizePicks(p, sz);
    if (need) {
      const picks = $$('[data-input="pick"]:checked:not([data-x])', f).map((x) => clean(x.value, 40));
      if (d.get('surprise')) opt = (opt ? opt + ' · ' : '') + (getLang() === 'he' ? 'הפתיעו אותי' : 'Surprise me');
      else if (picks.length !== need) { $('#add-err').textContent = getLang() === 'he' ? `יש לבחור ${need} ניחוחות (נבחרו ${picks.length})` : `Please choose ${need} scents (${picks.length} chosen)`; $('.picker').scrollIntoView({ block: 'center' }); return; }
      else opt = (opt ? opt + ' · ' : '') + picks.join(', ');
    }
    // A device that comes with a free skin: if none was picked, ask once (pick one, or carry on and we send the favourite).
    if (p.skins?.length && !d.getAll('skin').length && !f.dataset.skinOk) { modal(S.skinAsk(p, S.skinFree(p, d.get('size')))); return; }
    const skins = d.getAll('skin').map((x) => clean(x, 40)).slice(0, 20); const freeSk = S.skinFree(p, d.get('size')) * qty; const extraSk = skins.slice(freeSk);
    if (p.skins?.length) opt = (opt ? opt + ' · ' : '') + (getLang() === 'he' ? (skins.length > 1 ? 'טפטים: ' : 'טפט: ') : 'Skins: ') + (skins.length ? skins.join(', ') : (getLang() === 'he' ? 'האהוב ביותר' : 'most loved'));
    if (p.glass?.upload) { const cap = clean($('#gl-cap2')?.value || '', 80); const fl = $('#gl-f2')?.files?.[0]; if (!fl) { $('#add-err').textContent = getLang() === 'he' ? 'נא לצרף את התמונה שתרצו להדפיס' : 'Please attach your photo'; $('.gl-upwrap')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; } state.glFile = fl; opt = (opt ? opt + ' · ' : '') + (getLang() === 'he' ? 'קובץ: ' : 'File: ') + clean(fl.name, 60) + (cap ? ` · ${getLang() === 'he' ? 'כיתוב' : 'Text'}: ${cap}` : ''); }
    $('#add-err').textContent = '';
    const xtra = need ? $$('[data-input="pick"][data-x]:checked', f).map((c) => S.oilAt(c.dataset.id, +(pkSize()?.dataset.unit || 0))).filter(Boolean) : [];
    db.addToCart(f.dataset.id, d.get('size'), qty, opt);
    xtra.forEach((o) => db.addToCart(o.id, o.label, qty, ''));
    toast(xtra.length ? (getLang() === 'he' ? `נוסף לסל · כולל ${xtra.length === 1 ? 'תמצית נוספת' : xtra.length + ' תמציות נוספות'}` : `Added · with ${xtra.length} extra`) : t('added'));
    if (swapPending && swapPending.to === f.dataset.id) { dropLine(swapPending); swapPending = null; toast(getLang() === 'he' ? 'שודרג למארז — המכשיר הבודד הוסר מהסל' : 'Upgraded — the single device left the bag'); } else swapPending = null;
    if (p.glass && d.get('hang')) db.addToCart('glass-hangers', 'יחידה', qty, clean(d.get('hangc') || 'שחור', 20));
    if (extraSk.length && db.product('say-skin-extra')) db.addToCart('say-skin-extra', 'יחידה', extraSk.length, clean(extraSk.join(', '), 200));
    if (p.glass?.upload && state.glFile) { modal(S.glassFileNote()); return; }
    const wait = flyToCart(galleryShot() || $('.gx img'), e.submitter || $('.bb-go') || btn); if (btn) btn.disabled = true;
    setTimeout(() => { if (btn) btn.disabled = false; if (location.hash.startsWith('#/product/' + p.id)) modal(S.addedModal(p, d.get('size'), opt)); }, wait);
  }
  if (kind === 'club') {
    const email = clean(f.email.value, 120);
    if (!valid.email(email)) { f.email.setAttribute('aria-invalid', 'true'); toast(t('badEmail')); f.email.focus(); return; }
    db.joinClub(email); f.reset(); toast(t('joined')); $('#club-msg') && ($('#club-msg').textContent = t('joined'));
  }
  if (kind === 'club-join') {
    const he = getLang() === 'he'; const err = $('.cc-err', f); const v = (n) => clean(f.elements[n].value, 160);
    const d = { name: v('name'), phone: normPhone(v('phone')), email: v('email'), password: f.elements.password.value };
    const chk = [['name', valid.name(d.name), he ? 'נא למלא שם מלא' : 'Please enter your name'], ['phone', valid.phone(d.phone), he ? 'מספר טלפון נייד לא תקין' : 'Invalid mobile number'], ['email', valid.email(d.email), he ? 'כתובת אימייל לא תקינה' : 'Invalid email'], ['password', valid.password(d.password), he ? 'הסיסמה צריכה לפחות 6 תווים' : 'Password: at least 6 characters'], ['password', !weakPass(d.password, d.email, d.phone), t('weakPass')], ['password2', !f.elements.password2 || f.elements.password2.value === d.password, he ? 'הסיסמאות לא תואמות — הקלידו את אותה סיסמה בשני השדות' : 'The passwords don’t match']];
    chk.forEach(([n, ok]) => f.elements[n].toggleAttribute('aria-invalid', !ok));
    const bad = chk.find(([, ok]) => !ok);
    if (bad) { err.textContent = bad[2]; f.elements[bad[0]].focus(); return; }
    d.newsletter = !!f.elements.newsletter?.checked;
    btn.disabled = true;
    try { db.precheckSignup(d.email, d.phone); const r = await db.requestSignupCode(d.phone, d.email, f); state.su = { reg: d, ctx: 'popup' }; sheetStep(S.clubCode(d.phone, r.demoCode)); $('#su-c')?.focus(); }
    catch (x) { err.textContent = S.authErr(x.message); btn.disabled = false; }
    return;
  }
  if (kind === 'li-code') {
    const err = $('#li-err', f); const he = getLang() === 'he';
    const E = { locked: he ? 'יותר מדי ניסיונות. מטעמי אבטחה האימות ננעל ל־15 דקות.' : 'Too many attempts. Locked for 15 minutes.', expired: he ? 'הקוד פג תוקף. חזרו לכניסה ונסו שוב.' : 'The code expired. Please sign in again.', badCode: he ? 'הקוד שגוי. בדקו ונסו שוב.' : 'Wrong code. Please try again.' };
    if (!/^\d{6}$/.test(f.code.value.trim())) { err.textContent = he ? 'הקלידו את 6 הספרות שקיבלתם ב־SMS' : 'Enter the 6 digits from the SMS'; f.code.focus(); return; }
    btn.disabled = true;
    try { const u = await db.verifyLoginCode(f.code.value); toast(he ? `שלום ${(u.name || '').split(' ')[0]}, נכנסתם לחשבון` : 'Signed in'); location.hash = afterLogin(u); rerender(); }
    catch (x) { err.textContent = E[x.message] || S.authErr(x.message); f.code.select(); }
    finally { if (document.contains(btn)) btn.disabled = false; }
    return;
  }
  if (kind === 'su-code') {
    const err = $('#su-err', f); const he = getLang() === 'he'; const su = state.su; if (!su) return;
    const E = { locked: he ? 'יותר מדי ניסיונות. מטעמי אבטחה האימות ננעל ל־15 דקות.' : 'Too many attempts. Locked for 15 minutes.', expired: he ? 'הקוד פג תוקף. בקשו קוד חדש.' : 'The code expired. Request a new one.', badCode: he ? 'הקוד שגוי. בדקו ונסו שוב.' : 'Wrong code. Please try again.', exists: t('exists'), phoneExists: t('phoneExists') };
    btn.disabled = true;
    try { await db.verifySignupCode(su.reg.phone, f.code.value); if (su.ctx === 'page') await S.finishSignup(su.reg); else await db.register(su.reg); }
    catch (x) { err.textContent = E[x.message] || S.authErr(x.message); btn.disabled = false; f.code.select(); return; }
    state.su = null;
    if (su.ctx === 'page') { location.hash = '#/account'; rerender(); setTimeout(() => showWelcome(), 150); return; }
    showWelcome($('#promo .supromo')); rerender(); lockPage(); return;
  }
  if (kind === 'rv-edit') {
    const d = Object.fromEntries(new FormData(f));
    db.updateReview(f.dataset.id, { name: clean(d.name, 60), city: clean(d.city, 40), rating: Math.min(5, Math.max(1, parseInt(d.rating) || 5)), text: clean(d.text, 600), pid: d.pid && db.product(d.pid) ? d.pid : '' });
    toast(getLang() === 'he' ? 'נשמר' : 'Saved'); rerender(); return;
  }
  if (kind === 'review') {
    const d = Object.fromEntries(new FormData(f)); const err = $('.err', f); const he = getLang() === 'he';
    const r = { name: clean(d.name, 60), city: clean(d.city, 40), rating: Math.min(5, Math.max(1, parseInt(d.rating) || 0)), text: clean(d.text, 600) };
    if (d.pid && db.product(d.pid)) r.pid = d.pid;   // written on a product page
    if (!valid.name(r.name) || !d.rating || r.text.length < 10) { err.textContent = he ? 'נא למלא שם, דירוג וכמה מילים על החוויה' : 'Please add your name, a rating and a few words'; return; }
    db.addReview(r); f.innerHTML = `<p class="rv-thanks">${he ? 'תודה רבה! הביקורת תתפרסם אחרי אישור קצר.' : 'Thank you! Your review will appear after a quick check.'}</p>`; return;
  }
  if (kind === 'cat-search') { $('.toolbar2')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
  if (kind === 'fg-email') {
    const err = $('#fg-err', f); const em = clean(f.email.value, 120); if (!valid.email(em)) { err.textContent = t('badEmail'); return; }
    btn.disabled = true; try { const r = await db.requestEmailReset(em); render($('#fg'), S.forgotStep('sent', r)); } finally { if (document.contains(btn)) btn.disabled = false; } return;
  }
  if (kind === 'em-pass') {
    const err = $('#fg-err', f); const he = getLang() === 'he';
    if (!valid.password(f.p1.value)) { err.textContent = t('badPass'); return; } if (weakPass(f.p1.value)) { err.textContent = t('weakPass'); return; } if (f.p1.value !== f.p2.value) { err.textContent = he ? 'הסיסמאות אינן תואמות' : 'Passwords do not match'; return; }
    btn.disabled = true; try { await db.finishEmailReset(state.emToken, f.p1.value); state.emToken = null; toast(he ? 'הסיסמה החדשה נשמרה — אתם מחוברים' : 'New password saved — signed in'); location.hash = '#/account'; } catch { err.textContent = he ? 'הקישור כבר לא בתוקף. בקשו קישור חדש.' : 'This link has expired.'; } finally { if (document.contains(btn)) btn.disabled = false; } return;
  }
  if (kind === 'fg-phone' || kind === 'fg-code' || kind === 'fg-pass') {
    const err = $('#fg-err', f); const he = getLang() === 'he'; const E = { locked: he ? 'יותר מדי ניסיונות. מטעמי אבטחה האימות ננעל ל־15 דקות.' : 'Too many attempts. Locked for 15 minutes.', tooMany: he ? 'נשלחו כבר כמה קודים. נסו שוב בעוד כרבע שעה.' : 'Several codes were sent. Try again in 15 minutes.', expired: he ? 'הקוד פג תוקף. בקשו קוד חדש.' : 'The code expired. Request a new one.', badCode: he ? 'הקוד שגוי. בדקו ונסו שוב.' : 'Wrong code. Please try again.' };
    btn.disabled = true;
    try {
      if (kind === 'fg-phone') { const ph = normPhone(clean(f.phone.value, 20)); if (!valid.phone(ph)) { err.textContent = t('badPhone'); return; } const r = await db.requestReset(ph, f); state.fg = { phone: ph }; render($('#fg'), S.forgotStep(2, { phone: ph, demoCode: r.demoCode })); $('#fg-c')?.focus(); }
      if (kind === 'fg-code') { const r = await db.verifyReset(state.fg?.phone, f.code.value); state.fg = { ...state.fg, token: r.token }; render($('#fg'), S.forgotStep(3, r)); }
      if (kind === 'fg-pass') { if (!valid.password(f.p1.value)) { err.textContent = t('badPass'); return; } if (weakPass(f.p1.value, '', state.fg?.phone)) { err.textContent = t('weakPass'); return; } if (f.p1.value !== f.p2.value) { err.textContent = he ? 'הסיסמאות אינן תואמות' : 'Passwords do not match'; return; } await db.finishReset(state.fg?.token, f.p1.value); state.fg = null; state.authTab = 'login'; toast(he ? 'הסיסמה עודכנה — אתם מחוברים' : 'Password updated — signed in'); location.hash = '#/account'; rerender(); }
    } catch (x) { if (err) err.textContent = E[x.message] || S.authErr(x.message); f.elements.code?.select(); } finally { if (document.contains(btn)) btn.disabled = false; }
    return;
  }
  if (kind === 'oil-search') { $('#oz-all')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
  if (kind === 'checkout') {
    if (!state.oilAsked && S.needsOil()) { state.oilAsked = true; modal(S.oilNudge()); return; }
    if (db.LIVE) {
      const customer = S.checkoutData(f); if (!customer) return;
      const err = $('#co-err'); if (err) err.textContent = '';
      btn.disabled = true; btn.classList.add('busy'); btn.setAttribute('aria-busy', 'true');
      try { const r = await db.payOrder(customer); location.href = r.url; return; }   // on to Cardcom's secure page
      catch (e) {
        btn.disabled = false; btn.classList.remove('busy'); btn.removeAttribute('aria-busy');
        if (e.message === 'changed') { await db.loadCatalog(); await db.syncPerks(true).catch(() => {}); rerender(); }
        const box = $('#co-err'); if (box) { box.textContent = S.payError(e.message); box.scrollIntoView({ block: 'center', behavior: 'smooth' }); } else toast(S.payError(e.message));
      }
      return;
    }
    btn.disabled = true;
    try { const o = S.checkoutSubmit(f); if (o) { state.lastOrder = o; location.hash = '#/done'; } } finally { btn.disabled = false; }
  }
  if (kind === 'login' || kind === 'register') {
    btn.disabled = true;
    let ok = await S.authSubmit(f, kind); btn.disabled = false;
    if (ok && ok.mfa) { render($('.auth'), S.loginCodeStep(ok.mfa)); $('#li-c')?.focus(); return; }
    if (ok === true) { const u = db.me(); toast(getLang() === 'he' ? `שלום ${(u.name || '').split(' ')[0]}, נכנסתם לחשבון` : 'Signed in'); location.hash = afterLogin(u); rerender(); return; }
    if (ok && ok.otp) {
      try { const r = await db.requestSignupCode(ok.otp.phone, ok.otp.email, f); state.su = { reg: ok.otp, ctx: 'page', html: $('.auth').innerHTML }; state.suForm = Object.fromEntries(new FormData(f)); render($('.auth'), S.signupCodeStep(ok.otp.phone, r.demoCode, 'page')); $('#su-c')?.focus(); }
      catch (x) { $('#auth-err', f).textContent = S.authErr(x.message); }
      return;
    }
    if (ok) { const u = db.me(); location.hash = afterLogin(u); rerender(); }
  }
  if (kind === 'profile') {
    const d = Object.fromEntries(new FormData(f)); const err = $('#pf-err'); const he = getLang() === 'he';
    if (d.name && !valid.name(d.name)) { err.textContent = he ? 'נא למלא שם תקין' : 'Invalid name'; $('#pf-n').focus(); return; }
    if (!db.LIVE && !valid.phone(d.phone)) { err.textContent = he ? 'מספר הטלפון נדרש — אליו נשלח קוד הכניסה לחשבון' : 'A phone number is required — sign-in codes are sent to it'; $('#pf-p').focus(); return; }
    const bd = /^\d{4}-\d{2}-\d{2}$/.test(d.birthday || '') ? d.birthday : '';
    db.updateMe({ name: clean(d.name, 80), ...(db.LIVE ? {} : { phone: normPhone(d.phone) }), ...(bd ? { birthday: bd } : {}), newsletter: !!d.newsletter });
    toast(he ? 'הפרטים נשמרו' : 'Saved'); location.hash = '#/account'; return;
  }
  if (kind === 'address') {
    const d = Object.fromEntries(new FormData(f)); const err = $('#ad-err');
    if (!clean(d.city) || !clean(d.street)) { err.textContent = t('required'); return; }
    const cur = db.profileOf().full.addresses || []; const a2 = { label: clean(d.label, 30), city: clean(d.city, 60), street: clean(d.street, 120), apt: clean(d.apt, 40), notes: clean(d.notes, 120), def: !cur.length };
    db.updateMe({ addresses: [...cur, a2].slice(0, 8) }); toast(getLang() === 'he' ? 'הכתובת נשמרה' : 'Saved'); rerender(); return;
  }
  // Business side cart: a quote request (saved for the back office, then offered to WhatsApp) or, for a signed-in
  // shop / wholesale account, an order at its prices that waits for the owner's approval.
  if (kind === 'qc') {
    const k = f.dataset.kind; const order = f.dataset.mode === 'order'; const he = getLang() === 'he'; const err = $('.qcf-err', f); err.textContent = '';
    const list = B.qcGet(k); if (!list.length) { qcBody('list'); return; }
    const v = (n) => clean(f.elements[n]?.value || '', n === 'note' ? 500 : n === 'email' ? 120 : 80);
    const d = { company: v('company'), vat: v('vat').replace(/\D/g, '').slice(0, 9), name: v('name'), phone: normPhone(v('phone')), email: v('email').toLowerCase(),
      contact: f.elements.contact?.value || 'whatsapp', delivery: f.elements.delivery?.value === 'pickup' ? 'pickup' : 'ship', city: clean(f.elements.city?.value || '', 60), street: clean(f.elements.street?.value || '', 120), note: v('note') };
    const bad = !valid.name(d.name) ? ['name', he ? 'נא למלא שם איש קשר' : 'Please enter a contact name'] : !valid.phone(d.phone) ? ['phone', t('badPhone')] : d.email && !valid.email(d.email) ? ['email', he ? 'כתובת אימייל לא תקינה' : 'Invalid email'] : d.vat && !/^\d{8,9}$/.test(d.vat) ? ['vat', he ? 'ח.פ / ע.מ — 8 או 9 ספרות' : 'Company no. — 8 or 9 digits'] : d.delivery === 'ship' && order && (!d.city || !d.street) ? [d.city ? 'street' : 'city', he ? 'לאיזו כתובת לשלוח?' : 'Where should we deliver?'] : null;
    if (bad) { err.textContent = bad[1]; f.elements[bad[0]]?.focus(); return; }
    btn.disabled = true; btn.setAttribute('aria-busy', 'true');
    const E = { tooMany: he ? 'נשלחו כבר כמה בקשות בדקות האחרונות. נסו שוב עוד מעט, או כתבו לנו בוואטסאפ.' : 'Several requests were just sent. Try again shortly, or WhatsApp us.', network: he ? 'אין חיבור לאינטרנט. נסו שוב.' : 'No connection. Try again.',
      changed: he ? 'המחירים התעדכנו — בדקו את הסכום ושלחו שוב.' : 'Prices changed — check the total and send again.', noPrice: he ? 'לחלק מהפריטים אין מחיר — שלחו בקשה להצעת מחיר.' : 'Some items have no price — send a quote request.',
      min: he ? 'אחד הפריטים מתחת לכמות המינימום.' : 'An item is below its minimum.', carton: he ? 'אחד הפריטים לא בכמות של קרטונים מלאים.' : 'An item is not in full cartons.', unavailable: he ? 'אחד הפריטים כבר לא זמין — הסירו אותו ונסו שוב.' : 'An item is no longer available.' };
    try {
      if (order) {
        const tt = db.bizTotals(list, db.me()?.role);
        const r = await db.placeBizOrder(list, { name: d.name, company: d.company, vat: d.vat, phone: d.phone, email: d.email, delivery: d.delivery, city: d.city, street: d.street, notes: d.note }, tt.total);
        B.qcSet(k, []); qcRefresh(); qcBody('done', { mode: 'order', num: r.num, total: r.total });
      } else {
        const text = B.qcText(k, d); const r = await db.sendQuote(k, d, list);
        B.qcSet(k, []); qcRefresh(); qcBody('done', { mode: 'quote', num: r.num, wa: `https://wa.me/${PHONE_INTL}?text=${encodeURIComponent(text.replace(/:\n/, ` — ${he ? 'בקשה מספר' : 'request no.'} ${r.num}:\n`))}` });
      }
    } catch (x) { err.textContent = E[x.message] || (he ? 'השליחה לא הצליחה. נסו שוב, או כתבו לנו בוואטסאפ.' : 'Sending failed. Try again, or WhatsApp us.'); if (x.message === 'changed' && db.LIVE) await db.loadCatalog(); }
    finally { if (document.contains(btn)) { btn.disabled = false; btn.removeAttribute('aria-busy'); } }
    return;
  }
  // "Know a scent from somewhere else?": the name goes to WhatsApp and we look for the closest match.
  if (kind === 'match') {
    const he = getLang() === 'he'; const v = clean(f.scent?.value || '', 80); const err = $('.mx-err', f);
    if (v.length < 2) { if (err) err.textContent = he ? 'כתבו את שם הריח או המקום' : 'Write the scent or place name'; f.scent?.focus(); return; }
    if (err) err.textContent = '';
    const txt = he ? `שלום, אני מחפש/ת ריח שאני מכיר/ה ממקום אחר: "${v}"\nאשמח שתבדקו אם יש לכם תמצית תואמת. תודה!` : `Hi, I am looking for a scent I know from elsewhere: "${v}"\nCould you check whether you have a matching oil? Thanks!`;
    window.open(`https://wa.me/${PHONE_INTL}?text=${encodeURIComponent(txt)}`, '_blank', 'noopener'); toast(he ? 'ההודעה מוכנה בוואטסאפ — נחזור אליכם עם ההתאמה' : 'Message ready in WhatsApp'); return;
  }
  if (kind === 'biz') {
    const d = Object.fromEntries(new FormData(f)); const err = $('#bz-err'); const he = getLang() === 'he';
    if (!clean(d.type) || !clean(d.city) || !valid.name(d.name) || !valid.phone(d.phone)) { err.textContent = `${t('required')} / ${t('badPhone')}`; return; }
    if (!d.agree) { err.textContent = t('mustAgree'); return; }
    const kinds = { wholesale: 'סיטונאות', branding: 'מיתוג אישי', stands: 'סטנד לחנות', rental: 'השכרת מפיצים' };
    const txt = `שלום, הגעתי דרך אתר SAY BOUTIQUE ואני מתעניין/ת ב${kinds[d.kind] || 'שיתוף פעולה עסקי'}\nסוג העסק: ${clean(d.type, 60)}\nעיר: ${clean(d.city, 60)}\nאיש קשר: ${clean(d.name, 80)}\nטלפון: ${normPhone(d.phone)}${clean(d.msg) ? `\n${clean(d.msg, 600)}` : ''}`;
    window.open(`https://wa.me/${PHONE_INTL}?text=${encodeURIComponent(txt)}`, '_blank', 'noopener'); err.textContent = ''; toast(he ? 'ההודעה מוכנה בוואטסאפ' : 'Message ready in WhatsApp'); return;
  }
  if (kind === 'contact') {
    const d = Object.fromEntries(new FormData(f)); const err = $('#c-err');
    if (!valid.name(d.name) || !valid.phone(d.phone) || !clean(d.msg)) { err.textContent = `${t('required')} / ${t('badPhone')}`; return; }
    const txt = `שלום, הגעתי דרך אתר SAY BOUTIQUE\nשם: ${clean(d.name, 80)}\nטלפון: ${clean(d.phone, 20)}\n${clean(d.msg, 1000)}`;
    window.open(`https://wa.me/${PHONE_INTL}?text=${encodeURIComponent(txt)}`, '_blank', 'noopener');
    f.reset(); err.textContent = ''; toast(t('sent'));
  }
  if (kind === 'filter') { const d = new FormData(f); const sp = String(d.get('space') || '').slice(0, 80), co = String(d.get('color') || ''); state.f = { str: ['strong', 'soft'].includes(d.get('str')) ? d.get('str') : '', notes: d.getAll('notes').filter((x) => ['sweet', 'fresh', 'floral', 'rich'].includes(x)), stock: !!d.get('stock'), space: (db.SITE.subs?.['מפיצי ריח'] || []).includes(sp) ? sp : '', color: ['לבן', 'שחור', 'ברונזה', 'כסף'].includes(co) ? co : '', sub2: Object.values(db.SITE.subs || {}).flat().includes(String(d.get('sub2') || '')) ? String(d.get('sub2')) : '' }; closeModal(); rerender(); return; }
  if (kind === 'customer') {
    const d = Object.fromEntries(new FormData(f)); const err = $('#cd-err');
    if (!valid.name(d.name)) { err.textContent = t('required'); return; }
    if (d.email && !valid.email(d.email)) { err.textContent = t('badEmail'); return; }
    db.updateUser(f.dataset.id, { name: clean(d.name, 80), phone: normPhone(d.phone), email: clean(d.email, 120), biz: clean(d.biz, 80), note: clean(d.note, 400), newsletter: !!d.newsletter });
    closeModal(); toast(getLang() === 'he' ? 'פרטי הלקוח נשמרו' : 'Customer saved'); rerender();
  }
  if (kind === 'staff') {
    const d = Object.fromEntries(new FormData(f)); const err = $('#sd-err'); const id = f.dataset.id;
    if (!valid.name(d.name)) { err.textContent = t('required'); return; }
    if (!valid.email(d.email)) { err.textContent = t('badEmail'); return; }
    if (!valid.phone(d.phone)) { err.textContent = getLang() === 'he' ? 'נדרש טלפון נייד — אליו נשלח קוד הכניסה' : 'A mobile number is required for sign-in codes'; return; }
    if ((!id || d.password) && !valid.staffPassword(d.password)) { err.textContent = getLang() === 'he' ? 'לצוות: לפחות 8 תווים, אות ומספר' : 'Staff: 8+ chars, a letter and a digit'; return; }
    try {
      if (id) { db.updateUser(id, { name: clean(d.name, 80), email: clean(d.email, 120), phone: normPhone(d.phone), ...(d.role ? { role: d.role } : {}) }); if (d.password) await db.setPassword(id, d.password); }
      else await db.addStaff({ name: clean(d.name, 80), email: clean(d.email, 120), phone: normPhone(d.phone), role: d.role, password: d.password });
    } catch (x) { err.textContent = ['exists', 'phoneExists'].includes(x.message) ? t(x.message) : t('required'); return; }
    closeModal(); toast(getLang() === 'he' ? 'המשתמש נשמר' : 'User saved'); rerender();
  }
  if (kind === 'biz-edit') {
    const o = db.orders().find((x) => x.id === f.dataset.id); if (!o) return;
    const items = [...f.querySelectorAll('.be-row[data-n]')].map((r) => { const i = o.items[+r.dataset.n]; return i && { ...i, qty: Math.max(0, parseInt($('[name="qty"]', r).value) || 0), price: Math.max(0, +$('[name="price"]', r).value || 0) }; }).filter(Boolean);
    btn.disabled = true;
    try { await db.editBizOrder(o.id, items, +f.elements.ship.value || 0); toast(getLang() === 'he' ? 'ההזמנה עודכנה' : 'Order updated'); closeModal(); rerender(); modal(A.orderModal(o.id)); }
    catch (er) { $('#be-err').textContent = bizErr(er); } finally { btn.disabled = false; }
    return;
  }
  if (kind === 'quote-offer') {
    const q = db.quotes().find((x) => x.id === f.dataset.id); if (!q) return;
    const lines = [...f.querySelectorAll('#qo-rows .be-row')].map((r, n) => { const base = q.offer?.lines?.[n] || q.items[n] || {}; return { pid: base.pid || '', size: base.size || '', opt: base.opt || '', name: clean($('[name="name"]', r).value, 120), qty: Math.max(0, parseInt($('[name="qty"]', r).value) || 0), price: Math.max(0, Math.round((+$('[name="price"]', r).value || 0) * 100) / 100) }; }).filter((l) => l.name && l.qty > 0);
    if (!lines.length) { $('#qo-err').textContent = getLang() === 'he' ? 'יש להשאיר לפחות שורה אחת' : 'Keep at least one line'; return; }
    const go = e.submitter?.value || 'save'; const pay = ['link', 'transfer', 'cash'].includes(f.elements.pay.value) ? f.elements.pay.value : 'link'; const lead = clean(f.elements.lead.value, 60);
    const total = Math.round(lines.reduce((a, l) => a + l.price * l.qty, 0) * 100) / 100; const now = Date.now();
    const patch = { offer: { lines, pay, lead }, offerTotal: total || null, note: clean(f.elements.note.value, 1000) };
    if (go !== 'save') Object.assign(patch, { status: 'offer', offerSentAt: now, followUntil: now + 7 * 864e5 });
    db.patchQuote(q.id, patch);
    if (go === 'wa') window.open(A.waHref(q.customer.phone, A.offerText(q, lines, pay, lead)), '_blank', 'noopener');
    if (go === 'mail') location.href = `mailto:${q.customer.email}?subject=${encodeURIComponent(`SAY Boutique — הצעת מחיר ${q.num}`)}&body=${encodeURIComponent(A.offerText(q, lines, pay, lead))}`;
    toast(go === 'save' ? (getLang() === 'he' ? 'נשמר' : 'Saved') : (getLang() === 'he' ? 'ההצעה נשמרה. תזכורת תופיע כל יום עד שתסמנו ״יצרתי קשר״' : 'Offer saved. A daily reminder shows until you mark "contacted"'));
    closeModal(); rerender(); modal(A.quoteDrawer(q.id));
    return;
  }
  if (kind === 'biz-user') {
    const d = Object.fromEntries(new FormData(f)); const err = $('#bn-err');
    const v = { name: clean(d.name, 80), phone: clean(d.phone, 20), email: clean(d.email, 120).toLowerCase(), role: d.role === 'wholesale' ? 'wholesale' : 'shop', biz: clean(d.biz, 80), vat: String(d.vat || '').replace(/\D/g, '').slice(0, 9), password: String(d.password || '') };
    if (v.name.length < 2 || !/^0?5\d{8}$/.test(v.phone.replace(/\D/g, '')) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) { err.textContent = getLang() === 'he' ? 'יש למלא שם, טלפון נייד ואימייל תקינים' : 'Enter a valid name, mobile and email'; return; }
    if (v.password.length < 6) { err.textContent = getLang() === 'he' ? 'סיסמה של 6 תווים לפחות' : 'Password: 6+ characters'; return; }
    btn.disabled = true; err.textContent = '';
    try {
      await db.createBizUser(v); state.bizList = null; state.bizPre = {};
      const site = location.origin + location.pathname.replace(/index\.html$/, '');
      const msg = `שלום ${v.name}, פתחנו לכם חשבון עסקי ב־SAY Boutique 🌿\nכניסה: ${site}#/account\nשם משתמש: ${v.email}\nסיסמה: ${v.password}\nבחשבון תראו את המחירים שלכם ותוכלו להזמין ישירות.`;
      const box = $('#bn-done'); box.hidden = false; f.hidden = true;
      render(box, html`<b>${getLang() === 'he' ? 'החשבון נפתח ✓' : 'Account opened ✓'}</b><pre>${msg}</pre><div class="qa wrap-qa"><a class="btn sm gold" href="${A.waHref(v.phone, msg)}" target="_blank" rel="noopener noreferrer">${getLang() === 'he' ? 'שליחת הפרטים בוואטסאפ' : 'Send details on WhatsApp'}</a><button class="btn sm ghost" data-action="copy-text" data-text="${msg}">${getLang() === 'he' ? 'העתקה' : 'Copy'}</button><a class="btn sm ghost" href="#/admin/biz" data-action="biz-again">${getLang() === 'he' ? 'חשבון נוסף' : 'Another account'}</a></div>`);
      db.bizAccounts().then((l) => { state.bizList = l; }).catch(() => {});
    } catch (er) { err.textContent = bizErr(er); } finally { btn.disabled = false; }
    return;
  }
  if (kind === 'product') {
    const fd = new FormData(f); const d = Object.fromEntries(fd); const err = $('#pf-err');
    const multi = (s) => String(s ?? '').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, '').trim().slice(0, 4000); // keeps line breaks
    const L_ = fd.getAll('s_label'), P_ = fd.getAll('s_price'), S_ = fd.getAll('s_shop'), W_ = fd.getAll('s_ws'), C_ = fd.getAll('s_cost');
    const old = f.dataset.id ? db.product(f.dataset.id) : {};
    const price2 = (v) => Math.max(0, Math.round((+v || 0) * 100) / 100);
    // A size keeps what the form does not show (its bottle photo, its own picture…).
    const sizes = L_.map((l, i) => ({ ...((old.sizes || []).find((z) => z.label === clean(l, 30)) || {}), label: clean(l, 30), price: Math.max(0, +P_[i] || 0), shop: price2(S_[i]), wholesale: price2(W_[i]), cost: Math.max(0, +C_[i] || 0) })).filter((x) => x.label);
    const deal = /^\s*\d{1,3}\s*\+\s*\d{1,3}\s*$/.test(d.deal || '') ? d.deal.replace(/\s+/g, '') : '';
    const quote = !!old.quote && !sizes.some((x) => x.price > 0);
    if (!clean(d.he) || !sizes.length || (!quote && sizes.some((x) => !x.price))) { err.textContent = getLang() === 'he' ? 'יש למלא שם וגודל אחד לפחות עם מחיר' : 'Name and at least one priced size required'; return; }
    const img = clean(d.imgpick || d.img, 200);
    if (img && !/^(assets\/products\/[\w\-./]+|https:\/\/[\w\-./%?=&]+)$/.test(img)) { err.textContent = getLang() === 'he' ? 'נתיב התמונה אינו תקין' : 'Image path invalid'; return; }
    const id = f.dataset.id || (clean(d.en || d.he, 40).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'p') + '-' + Date.now().toString(36);
    db.saveProduct({ ...old, quote, id, cat: CATEGORIES.some((c) => c.id === d.cat) ? d.cat : 'oils', name: { he: clean(d.he, 120), en: clean(d.en, 120) }, desc: { he: multi(d.dhe), en: multi(d.den) },
      sizes, img, gallery: old.gallery || (img ? [img] : []), was: Math.max(0, +d.was || 0), strength: ['strong', 'soft'].includes(d.strength) ? d.strength : '', notes: fd.getAll('notes').filter((x) => ['sweet', 'fresh', 'floral', 'rich'].includes(x)), tag: d.tag === 'new' || d.tag === 'best' ? d.tag : '', active: !!d.active, stock: Math.max(0, parseInt(d.stock) || 0),
      min: Math.min(9999, Math.max(0, parseInt(d.min) || 0)) || undefined, carton: Math.min(9999, Math.max(0, parseInt(d.carton) || 0)) || undefined, deal: deal || undefined });
    closeModal(); toast(getLang() === 'he' ? 'המוצר נשמר' : 'Product saved'); rerender();
  }
});

// ---------- Boot ----------
applyLang(); applyA11y();
window.addEventListener('hashchange', go);
(async () => {
  const q = new URLSearchParams(location.search);
  if (db.LIVE && q.get('pay')) {   // back from Cardcom: remember the order, clean the address, show the payment result
    const [id, key] = q.get('pay').split('.');
    if (id && key) state.pay = { id, key, failed: q.has('failed') || q.has('cancel') };
    history.replaceState(null, '', location.pathname + '#/paid');
  }
  if (/^\d{1,9}$/.test(q.get('order') || '')) {   // the owner's SMS link: open the order in the back office
    state.focusOrder = +q.get('order');
    history.replaceState(null, '', location.pathname + '#/orders');
  }
  await db.loadCatalog();
  go();
  const staff = /^#\/(admin|orders|courier|account)/.test(location.hash);
  const seed = async () => { await db.seedDemo(); if (/^#\/(admin|orders|courier|account)/.test(location.hash)) rerender(); };
  if (staff) await seed(); else ('requestIdleCallback' in window ? requestIdleCallback(seed, { timeout: 4000 }) : setTimeout(seed, 1500));
  maybeConsent(); maybePromo();
})();
