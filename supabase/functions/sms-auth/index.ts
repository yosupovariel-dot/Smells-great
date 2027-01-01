////////////////////////////////////////////////////////////////////////
// SAY BOUTIQUE — sms-auth Edge Function.
//
// Sign-up and password recovery prove the phone with a 6-digit code texted to it.
// Customers (private, shop, wholesale) then sign in with the password alone. Staff (admin, orders, products,
// courier) also get a code at every sign-in, unless the secret STAFF_SMS is "0".
//
// Deploy with "Enforce JWT verification" OFF (this function checks the caller's session itself).
// Secrets (Supabase → Edge Functions → Secrets), never in the website code:
//   SMS_PROVIDER      micropay | 019 | twilio | log   ("log" writes the SMS to the function logs instead of sending — for testing)
//   MICROPAY_TOKEN    Micropay API token, SMS permission only   (micropay only)
//   MICROPAY_FROM     optional — sender for Micropay; leave unset to use the token's fixed sender
//   SMS_SENDER        sender name approved by the provider, e.g. SAYBOUTIQUE
//   SMS_019_USERNAME  019 account username          (019 only)
//   SMS_019_TOKEN     019 API token                  (019 only)
//   TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN            (Twilio only; SMS_SENDER or TWILIO_MESSAGING_SID)
//   TURNSTILE_SECRET  optional — Cloudflare Turnstile secret; when set, sign-up and recovery require the robot check
//   ALLOWED_ORIGINS   optional — comma-separated site addresses allowed to call this function
//   STAFF_SMS         optional — "0": staff sign in with the password alone too (not recommended)
//
// No imports: the file can be pasted as-is into the Supabase dashboard editor.

const env = (k: string): string => Deno.env.get(k) ?? '';
const fromJson = (k: string): string => {
  try { const o = JSON.parse(env(k)); return String(o.default ?? Object.values(o)[0] ?? ''); } catch { return ''; }
};
const SB_URL = env('SUPABASE_URL').replace(/\/+$/, '');
const SERVICE_KEY = fromJson('SUPABASE_SECRET_KEYS') || env('SUPABASE_SERVICE_ROLE_KEY');
const ANON_KEY = fromJson('SUPABASE_PUBLISHABLE_KEYS') || env('SUPABASE_ANON_KEY');

// ---------- small helpers ----------
type Json = Record<string, unknown>;
type Session = { access_token: string; refresh_token: string; expires_at: number };
type Account = { user_id: string; email: string; phone: string; blocked: boolean };
class Fail extends Error {}
const fail = (code: string): never => { throw new Fail(code); };

const keyHeaders = (key: string): Record<string, string> =>
  key.startsWith('eyJ') ? { apikey: key, Authorization: `Bearer ${key}` } : { apikey: key };

export const normPhone = (s: unknown): string => {
  let d = String(s ?? '').replace(/\D/g, '');
  if (d.startsWith('972')) d = '0' + d.slice(3);
  if (/^5\d{8}$/.test(d)) d = '0' + d;
  return d;
};
const isMobile = (p: string) => /^05\d{8}$/.test(p);
const isEmail = (s: string) => /^[^\s@<>]{1,64}@[^\s@<>]{1,255}\.[a-z]{2,}$/i.test(s) && s.length <= 120;
const clean = (s: unknown, n = 120) => String(s ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, n);
const maskPhone = (p: string) => `${p.slice(0, 3)}-•••-${p.slice(-4)}`;
// Passwords: at least 6 characters (convenient), but not the handful everyone guesses first.
const COMMON = new Set(('123456 1234567 12345678 123456789 1234567890 654321 987654321 111111 000000 11111111 00000000 ' +
  '123123 121212 112233 123321 147258 159753 246810 1q2w3e 1q2w3e4r q1w2e3 qwerty qwerty1 qwerty123 asdfgh zxcvbn qazwsx ' +
  'abcdef abc123 abcd1234 password password1 passw0rd iloveyou admin admin123 letmein shalom israel').split(' '));
export const weakPassword = (pw: string, email = '', phone = ''): boolean => {
  const p = pw.toLowerCase(); const digits = '0123456789012345678'; const rev = '9876543210987654321';
  return COMMON.has(p) || /^(.)\1+$/.test(p) || (/^\d+$/.test(p) && (digits.includes(p) || rev.includes(p)))
    || (!!phone && p.replace(/\D/g, '').length >= 6 && phone.includes(p.replace(/\D/g, '')) && /^[\d\s-]+$/.test(p))
    || (!!email && p === email.split('@')[0].toLowerCase());
};
const badPassword = (pw: string, email = '', phone = '') => pw.length < 6 || pw.length > 128 ? 'pass' : weakPassword(pw, email, phone) ? 'weak' : '';
const maskEmail = (e: string) => { const [n, d] = e.split('@'); return `${n.slice(0, 2)}${'•'.repeat(Math.min(6, Math.max(2, n.length - 2)))}@${d}`; };
const b64url = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const sha256hex = async (s: string) =>
  Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))).map((x) => x.toString(16).padStart(2, '0')).join('');
const claims = (jwt: string): Json => {
  try { return JSON.parse(atob(jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))); } catch { return {}; }
};
const pickSession = (s: Json): Session => ({
  access_token: String(s.access_token), refresh_token: String(s.refresh_token),
  expires_at: Number(s.expires_at) || Math.floor(Date.now() / 1000) + Number(s.expires_in || 3600),
});

// ---------- Supabase calls ----------
async function rpc<T>(fn: string, args: Json): Promise<T> {
  const r = await fetch(`${SB_URL}/rest/v1/rpc/${fn}`, {
    method: 'POST', headers: { ...keyHeaders(SERVICE_KEY), 'Content-Type': 'application/json' }, body: JSON.stringify(args),
  });
  if (!r.ok) throw new Error(`rpc ${fn}: ${r.status} ${await r.text()}`);
  const t = await r.text();
  return (t ? JSON.parse(t) : null) as T;
}
const PROFILE_COLS = 'id,email,phone,username,name,role,biz,vat_id,birthday,newsletter,addresses,created_at';
const STAFF = ['admin', 'orders', 'products', 'courier'];
async function profile(id: string): Promise<Json | null> {
  const r = await fetch(`${SB_URL}/rest/v1/profiles?id=eq.${encodeURIComponent(id)}&select=${PROFILE_COLS}`, { headers: keyHeaders(SERVICE_KEY) });
  if (!r.ok) throw new Error(`profile: ${r.status}`);
  return ((await r.json()) as Json[])[0] ?? null;
}
async function account(ident: string): Promise<Account | undefined> {
  return (await rpc<Account[]>('resolve_login', { p_ident: ident }))[0];
}
async function passwordGrant(email: string, password: string): Promise<Session | null> {
  const r = await fetch(`${SB_URL}/auth/v1/token?grant_type=password`, {
    method: 'POST', headers: { ...keyHeaders(ANON_KEY), 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }),
  });
  return r.ok ? pickSession(await r.json()) : null;
}
async function userOf(token: string): Promise<{ id: string; sid: string } | null> {
  if (!token) return null;
  const r = await fetch(`${SB_URL}/auth/v1/user`, { headers: { apikey: ANON_KEY, Authorization: `Bearer ${token}` } });
  if (!r.ok) return null;
  const u = (await r.json()) as Json; const sid = String(claims(token).session_id ?? '');
  return u.id && sid ? { id: String(u.id), sid } : null;
}
async function endSession(token: string) {
  await fetch(`${SB_URL}/auth/v1/logout?scope=local`, { method: 'POST', headers: { apikey: ANON_KEY, Authorization: `Bearer ${token}` } }).catch(() => {});
}
async function admin(method: string, path: string, body?: Json): Promise<{ status: number; data: Json }> {
  const r = await fetch(`${SB_URL}/auth/v1/admin/${path}`, {
    method, headers: { ...keyHeaders(SERVICE_KEY), 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined,
  });
  return { status: r.status, data: ((await r.json().catch(() => ({}))) ?? {}) as Json };
}
// A session for a user who proved the phone but chose not to set a new password (recovery → "sign me in now").
async function sessionWithoutPassword(email: string): Promise<Session> {
  const g = await admin('POST', 'generate_link', { type: 'magiclink', email });
  const hashed = String(g.data.hashed_token ?? (g.data.properties as Json | undefined)?.hashed_token ?? '');
  if (g.status >= 300 || !hashed) throw new Error(`generate_link: ${g.status}`);
  const r = await fetch(`${SB_URL}/auth/v1/verify`, {
    method: 'POST', headers: { ...keyHeaders(ANON_KEY), 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'magiclink', token_hash: hashed }),
  });
  if (!r.ok) throw new Error(`verify: ${r.status}`);
  return pickSession(await r.json());
}

// ---------- SMS ----------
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
// Every line starts with an invisible right-to-left mark, so phones lay the SMS out right-to-left
// (otherwise a line that starts with "SAY BOUTIQUE" is shown left-to-right and the Hebrew gets scrambled).
const rtl = (s: string) => s.split('\n').map((l) => (l ? '\u200F' + l : l)).join('\n');
// Kept within one SMS (70 Hebrew characters).
const smsText = (code: string) =>
  rtl((env('SMS_TEMPLATE') || 'SAY BOUTIQUE\n\nקוד האימות: {code}\nבתוקף 10 דקות · אין למסור לאיש').replace('{code}', code));

async function sendSms(phone: string, text: string): Promise<boolean> {
  const provider = env('SMS_PROVIDER') || '019';
  try {
    if (provider === 'log') { console.log(`[sms-auth] TEST MODE — SMS to ${maskPhone(phone)}: ${text}`); return true; }
    if (provider === 'micropay') {
      const m = await micropaySend(phone, text);
      if (m.ok) { console.log('[sms-auth] Micropay sent to', maskPhone(phone), '—', m.info); return true; }
      console.error('[sms-auth] Micropay refused —', m.info);
      return false;
    }
    if (provider === '019') {
      const r = await fetch('https://019sms.co.il/api', {
        method: 'POST',
        headers: { Authorization: `Bearer ${env('SMS_019_TOKEN')}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ sms: { user: { username: env('SMS_019_USERNAME') }, source: env('SMS_SENDER'), destinations: { phone: [{ _: phone }] }, message: text } }),
        signal: AbortSignal.timeout(10000),
      });
      const j = (await r.json().catch(() => null)) as Json | null;
      if (r.ok && j && Number(j.status) === 0) return true;
      console.error('[sms-auth] 019 refused', r.status, j?.status, j?.message);
      return false;
    }
    if (provider === 'twilio') {
      const sid = env('TWILIO_ACCOUNT_SID');
      const form = new URLSearchParams({ To: '+972' + phone.slice(1), Body: text });
      if (env('TWILIO_MESSAGING_SID')) form.set('MessagingServiceSid', env('TWILIO_MESSAGING_SID')); else form.set('From', env('SMS_SENDER'));
      const r = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
        method: 'POST', headers: { Authorization: 'Basic ' + btoa(`${sid}:${env('TWILIO_AUTH_TOKEN')}`) }, body: form, signal: AbortSignal.timeout(10000),
      });
      if (r.status === 201) return true;
      console.error('[sms-auth] Twilio refused', r.status, await r.text());
      return false;
    }
    console.error('[sms-auth] unknown SMS_PROVIDER', provider);
    return false;
  } catch (e) { console.error('[sms-auth] SMS error', e); return false; }
}
// Issue a code (all limits are enforced in the database) and text it.
async function issueAndSend(purpose: string, key: string, phone: string, ip: string, user: string | null) {
  const r = await rpc<{ status: string; code?: string }>('sms_issue', { p_purpose: purpose, p_key: key, p_phone: phone, p_ip: ip, p_user: user });
  if (r.status !== 'ok' || !r.code) fail(r.status);
  if (!(await sendSms(phone, smsText(r.code!)))) fail('smsFailed');
}

async function human(token: unknown, ip: string): Promise<boolean> {
  const secret = env('TURNSTILE_SECRET'); if (!secret) return true;
  if (!token) return false;
  const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST', body: new URLSearchParams({ secret, response: String(token), ...(ip ? { remoteip: ip } : {}) }),
  }).catch(() => null);
  return !!r && !!((await r.json().catch(() => ({}))) as Json).success;
}

// ---------- actions ----------
async function act(b: Json, ip: string, token: string): Promise<Json> {
  switch (b.action) {
    // Sign-in: username (e-mail, phone or staff username) + password. A customer is signed in at once; staff get a
    // session that can do nothing yet + an SMS code (step 2).
    case 'login-start': {
      const raw = clean(b.username, 120).toLowerCase(); const pw = String(b.password ?? '').slice(0, 128);
      if (!raw || !pw) fail('fail');
      const key = isMobile(normPhone(raw)) && !raw.includes('@') ? normPhone(raw) : raw;
      if (!(await rpc<boolean>('login_gate', { p_user_key: key, p_ip: ip }))) fail('locked');
      const acct = await account(key);
      const sess = await passwordGrant(acct?.email ?? 'nobody@invalid.invalid', pw);   // same work whether or not the user exists
      if (!acct || !sess) { await rpc('login_result', { p_user_key: key, p_ip: ip, p_ok: false }); fail('fail'); }
      await rpc('login_result', { p_user_key: key, p_ip: ip, p_ok: true });
      if (acct!.blocked) { await endSession(sess!.access_token); fail('fail'); }
      const sid = String(claims(sess!.access_token).session_id ?? '');
      // The phone was proven at sign-up: customers go straight in. Staff confirm with a code every time.
      const p = await profile(acct!.user_id);
      if (p && (!STAFF.includes(String(p.role)) || env('STAFF_SMS') === '0')) {
        await rpc('mark_verified', { p_session: sid, p_user: acct!.user_id });
        return { session: sess, profile: p };
      }
      try { await issueAndSend('login', sid, acct!.phone, ip, acct!.user_id); }
      catch (e) { await endSession(sess!.access_token); throw e; }
      return { session: sess, phone: maskPhone(acct!.phone) };
    }
    case 'login-resend': {
      const u = await userOf(token); if (!u) fail('expired');
      const p = await profile(u!.id); if (!p) fail('expired');
      await issueAndSend('login', u!.sid, String(p!.phone), ip, u!.id);
      return { phone: maskPhone(String(p!.phone)) };
    }
    // Sign-in, step 2: the code. Only now does the session open the account.
    case 'login-verify': {
      const u = await userOf(token); if (!u) fail('expired');
      const r = await rpc<{ status: string; user_id?: string }>('sms_check', { p_purpose: 'login', p_key: u!.sid, p_code: clean(b.code, 6) });
      if (r.status !== 'ok' || r.user_id !== u!.id) fail(r.status === 'ok' ? 'expired' : r.status);
      await rpc('mark_verified', { p_session: u!.sid, p_user: u!.id });
      return { profile: await profile(u!.id) };
    }

    // Sign-up: check the details, text a code; then create the account only after the code is right.
    case 'signup-send': {
      const email = clean(b.email).toLowerCase(); const phone = normPhone(b.phone);
      if (!isEmail(email)) fail('email');
      if (!isMobile(phone)) fail('phone');
      if (!(await human(b.captcha, ip))) fail('captcha');
      if ((await account(email))?.email === email) fail('exists');
      if (await account(phone)) fail('phoneExists');
      await issueAndSend('signup', phone, phone, ip, null);
      return { phone: maskPhone(phone) };
    }
    case 'signup-verify': {
      const email = clean(b.email).toLowerCase(); const phone = normPhone(b.phone); const pw = String(b.password ?? '');
      const name = clean(b.name, 80);
      if (name.length < 2) fail('name');
      if (!isEmail(email)) fail('email');
      if (!isMobile(phone)) fail('phone');
      const pwErr = badPassword(pw, email, phone); if (pwErr) fail(pwErr);
      const r = await rpc<{ status: string }>('sms_check', { p_purpose: 'signup', p_key: phone, p_code: clean(b.code, 6) });
      if (r.status !== 'ok') fail(r.status);
      const c = await admin('POST', 'users', { email, password: pw, email_confirm: true, user_metadata: { name } });
      if (c.status === 422 || c.status === 409) fail('exists');
      if (c.status >= 300 || !c.data.id) throw new Error(`create user: ${c.status} ${JSON.stringify(c.data)}`);
      const id = String(c.data.id);
      const bd = /^\d{4}-\d{2}-\d{2}$/.test(String(b.birthday ?? '')) ? String(b.birthday) : null;
      const a = (b.address ?? {}) as Json;
      const addr = clean(a.city, 60) && clean(a.street, 120)
        ? [{ label: 'בית', city: clean(a.city, 60), street: clean(a.street, 120), apt: clean(a.apt, 40), notes: '', def: true }] : [];
      const ins = await fetch(`${SB_URL}/rest/v1/profiles`, {
        method: 'POST', headers: { ...keyHeaders(SERVICE_KEY), 'Content-Type': 'application/json', Prefer: 'return=minimal' },
        body: JSON.stringify({ id, email, phone, name, birthday: bd, birthday_set_at: bd ? new Date().toISOString() : null, newsletter: !!b.newsletter, addresses: addr }),
      });
      if (!ins.ok) { await admin('DELETE', `users/${id}`); fail(ins.status === 409 ? 'phoneExists' : 'server'); }
      const sess = await passwordGrant(email, pw); if (!sess) throw new Error('sign-in after sign-up failed');
      await rpc('mark_verified', { p_session: String(claims(sess.access_token).session_id), p_user: id });   // the phone was just proven
      return { session: sess, profile: await profile(id) };
    }

    // Recovery: same answer whether or not the phone is registered; unregistered numbers are counted but never texted.
    case 'reset-send': {
      const phone = normPhone(b.phone); if (!isMobile(phone)) fail('phone');
      if (!(await human(b.captcha, ip))) fail('captcha');
      const acct = await account(phone);
      if (acct && !acct.blocked) await issueAndSend('reset', phone, phone, ip, acct.user_id);
      else { const r = await rpc<{ status: string }>('sms_issue', { p_purpose: 'reset', p_key: phone, p_phone: phone, p_ip: ip, p_user: null, p_dry: true }); if (r.status !== 'ok') fail(r.status); }
      return { phone: maskPhone(phone) };
    }
    case 'reset-verify': {
      const phone = normPhone(b.phone); if (!isMobile(phone)) fail('badCode');
      const r = await rpc<{ status: string; user_id?: string }>('sms_check', { p_purpose: 'reset', p_key: phone, p_code: clean(b.code, 6) });
      if (r.status !== 'ok' || !r.user_id) fail(r.status === 'ok' ? 'badCode' : r.status);
      const p = await profile(r.user_id!); if (!p) fail('badCode');
      const ticket = b64url(crypto.getRandomValues(new Uint8Array(32)));
      await rpc('reset_ticket_issue', { p_user: r.user_id, p_token_hash: await sha256hex(ticket) });
      return { ticket, username: maskEmail(String(p!.email)) };
    }
    case 'reset-finish': {
      const pw = b.password == null ? '' : String(b.password);
      if (pw && (pw.length < 6 || pw.length > 128)) fail('pass');
      if (pw && weakPassword(pw)) fail('weak');
      const id = await rpc<string | null>('reset_ticket_take', { p_token_hash: await sha256hex(String(b.ticket ?? '')) });
      if (!id) fail('expired');
      const p = await profile(id!); if (!p) fail('expired');
      let sess: Session | null;
      if (pw) {
        const u = await admin('PUT', `users/${id}`, { password: pw });
        if (u.status >= 300) throw new Error(`update password: ${u.status}`);
        sess = await passwordGrant(String(p!.email), pw);
      } else sess = await sessionWithoutPassword(String(p!.email));
      if (!sess) throw new Error('sign-in after recovery failed');
      await rpc('mark_verified', { p_session: String(claims(sess.access_token).session_id), p_user: id });
      await rpc('login_result', { p_user_key: String(p!.email), p_ip: '', p_ok: true });
      await rpc('login_result', { p_user_key: String(p!.phone), p_ip: '', p_ok: true });
      return { session: sess, profile: p };
    }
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
export async function handler(req: Request): Promise<Response> {
  const h = { ...cors(req), 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
  if (req.method !== 'POST') return new Response('{"error":"method"}', { status: 405, headers: h });
  const ip = (req.headers.get('cf-connecting-ip') || req.headers.get('x-real-ip') || req.headers.get('x-forwarded-for')?.split(',')[0] || '').trim().slice(0, 64);
  const token = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  let body: Json;
  try {
    const t = await req.text(); if (t.length > 8000) throw new Error('too large');
    body = JSON.parse(t); if (!body || typeof body !== 'object') throw new Error('bad body');
  } catch { return new Response('{"error":"bad"}', { status: 400, headers: h }); }
  if (Math.random() < 0.02) rpc('sms_housekeeping', {}).catch(() => {});   // old log rows are cleaned up now and then; no scheduler needed
  try {
    return new Response(JSON.stringify({ ok: true, ...(await act(body, ip, token)) }), { headers: h });
  } catch (e) {
    if (e instanceof Fail) return new Response(JSON.stringify({ error: e.message }), { headers: h });
    console.error('[sms-auth]', body.action, e);
    return new Response('{"error":"server"}', { status: 500, headers: h });
  }
}
Deno.serve(handler);
