// Quranic Skills LMS — server push sender (Cloudflare Worker).
//
// Why this exists (Majid, 2026-12-23): phone notification cards made
// by the app itself only appear while the app/browser is alive in the
// background. For a card to arrive when the app is fully closed, like
// WhatsApp, a server must send a Web Push message to the device. This
// worker is that server. It also serves the static LMS files through
// the ASSETS binding, so the site keeps working exactly as before.
//
// Flow: a signed-in LMS device that creates a notification (new
// notice, system item, device-approval request) POSTs /api/push-send
// with its Firebase ID token. The worker verifies the token and the
// caller's role (login index), reads pushSubscriptions with its
// Firebase service account (rules are own-only), keeps only
// the subscriptions whose role matches the audience, and sends each
// an encrypted Web Push message signed with the VAPID key.
//
// Secrets (Cloudflare dashboard -> Worker -> Settings -> Variables):
//   VAPID_PRIVATE_KEY  (secret) base64url P-256 private key
//   VAPID_PUBLIC_KEY   (text)   base64url uncompressed public key
//   VAPID_SUBJECT      (text)   e.g. mailto:admin@quranicskills.com
//   FIREBASE_SERVICE_ACCOUNT (secret) service-account JSON
//     ({client_email, private_key}) — security group 1: push
//     subscriptions are own-only in Firestore rules, so the worker
//     reads them with this service account, never with the caller's
//     token. Without it the worker falls back to the caller token,
//     which only works until the new rules are published.
// The public key must match QS_VAPID_PUBLIC_KEY in app.js.

const FIREBASE_PROJECT = 'quranic-skills-lms';
const JWKS_URL = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';

function b64urlToBytes(s) {
  s = String(s || '').replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function bytesToB64url(bytes) {
  let bin = '';
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  for (let i = 0; i < arr.length; i++) bin += String.fromCharCode(arr[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function concatBytes(parts) {
  let len = 0;
  parts.forEach(p => { len += p.length; });
  const out = new Uint8Array(len);
  let off = 0;
  parts.forEach(p => { out.set(p, off); off += p.length; });
  return out;
}

// ---- Firebase ID token verification (RS256 against Google JWKS) ----
let jwksCache = { at: 0, keys: null };
async function verifyFirebaseToken(token) {
  const parts = String(token || '').split('.');
  if (parts.length !== 3) return null;
  let header, payload;
  try {
    header = JSON.parse(new TextDecoder().decode(b64urlToBytes(parts[0])));
    payload = JSON.parse(new TextDecoder().decode(b64urlToBytes(parts[1])));
  } catch (e) { return null; }
  const now = Math.floor(Date.now() / 1000);
  if (payload.aud !== FIREBASE_PROJECT) return null;
  if (payload.iss !== 'https://securetoken.google.com/' + FIREBASE_PROJECT) return null;
  if (!payload.exp || payload.exp < now || !payload.sub) return null;
  if (!jwksCache.keys || Date.now() - jwksCache.at > 3600e3) {
    const res = await fetch(JWKS_URL);
    if (!res.ok) return null;
    const data = await res.json();
    jwksCache = { at: Date.now(), keys: data.keys || [] };
  }
  const jwk = jwksCache.keys.find(k => k.kid === header.kid);
  if (!jwk) return null;
  const key = await crypto.subtle.importKey('jwk', jwk,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key,
    b64urlToBytes(parts[2]), new TextEncoder().encode(parts[0] + '.' + parts[1]));
  return ok ? payload : null;
}

// ---- Audience matching: same rules as the bell in app.js ----
// 'admin'           -> admin devices only (system items, device approval)
// notice audience   -> parent / teacher+manager / student by course
function subscriptionMatchesAudience(sub, audience) {
  const role = String((sub && sub.role) || '');
  if (!role || sub.enabled === false) return false;
  if (audience === 'admin') return role === 'admin';
  if (audience === 'manager') return role === 'manager';
  if (audience === 'parent' || audience === 'student' || audience === 'teacher') return role === audience;
  if (String(audience).indexOf('person:') === 0) {
    // Both hats (group 5, 34): a push addressed to the teacher id
    // reaches the device registered under the manager id.
    const wanted = String(audience).slice(7);
    const ids = [String(sub.identity || '')].concat(
      Array.isArray(sub.identities) ? sub.identities.map(String) : []);
    return ids.includes(wanted);
  }
  const aud = String(audience || 'All Students & Parents');
  if (role === 'parent') return /parents/i.test(aud);
  if (role === 'teacher' || role === 'manager') return /teachers|faculty/i.test(aud);
  if (role === 'student') {
    if (/all students/i.test(aud)) return true;
    const course = String(sub.course || '');
    if (/qiraat/i.test(aud)) return /qiraat|tajweed|tilawat/i.test(course);
    if (/hifz/i.test(aud)) return /hifz/i.test(course);
    return false;
  }
  return false;
}

// ---- VAPID signing (ES256 JWT) ----
async function vapidAuthorization(env, endpoint) {
  const origin = new URL(endpoint).origin;
  const header = bytesToB64url(new TextEncoder().encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const claims = bytesToB64url(new TextEncoder().encode(JSON.stringify({
    aud: origin,
    exp: Math.floor(Date.now() / 1000) + 12 * 3600,
    sub: env.VAPID_SUBJECT || 'mailto:admin@quranicskills.com'
  })));
  const unsigned = header + '.' + claims;
  const pub = b64urlToBytes(env.VAPID_PUBLIC_KEY);
  const key = await crypto.subtle.importKey('jwk', {
    kty: 'EC', crv: 'P-256',
    x: bytesToB64url(pub.slice(1, 33)),
    y: bytesToB64url(pub.slice(33, 65)),
    d: env.VAPID_PRIVATE_KEY
  }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key,
    new TextEncoder().encode(unsigned));
  return 'vapid t=' + unsigned + '.' + bytesToB64url(new Uint8Array(sig))
    + ', k=' + env.VAPID_PUBLIC_KEY;
}

// ---- Web Push payload encryption (RFC 8291, aes128gcm) ----
async function encryptPayload(subscription, plaintext) {
  const uaPublic = b64urlToBytes(subscription.keys.p256dh);
  const authSecret = b64urlToBytes(subscription.keys.auth);
  const asKeys = await crypto.subtle.generateKey(
    { name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const asPublic = new Uint8Array(await crypto.subtle.exportKey('raw', asKeys.publicKey));
  const uaKey = await crypto.subtle.importKey('raw', uaPublic,
    { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits(
    { name: 'ECDH', public: uaKey }, asKeys.privateKey, 256));
  const salt = crypto.getRandomValues(new Uint8Array(16));

  async function hkdf(saltBytes, ikm, info, length) {
    const key = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
    return new Uint8Array(await crypto.subtle.deriveBits(
      { name: 'HKDF', hash: 'SHA-256', salt: saltBytes, info }, key, length * 8));
  }
  const keyInfo = concatBytes([
    new TextEncoder().encode('WebPush: info\0'), uaPublic, asPublic]);
  const ikm = await hkdf(authSecret, shared, keyInfo, 32);
  const cek = await hkdf(salt, ikm, new TextEncoder().encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, new TextEncoder().encode('Content-Encoding: nonce\0'), 12);
  const aesKey = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  // Single record: plaintext + 0x02 last-record delimiter.
  const record = concatBytes([new TextEncoder().encode(plaintext), new Uint8Array([2])]);
  const cipher = new Uint8Array(await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: nonce }, aesKey, record));
  // aes128gcm header: salt(16) + record size(4) + key id length(1) + key id
  const header = new Uint8Array(21 + asPublic.length);
  header.set(salt, 0);
  new DataView(header.buffer).setUint32(16, 4096);
  header[20] = asPublic.length;
  header.set(asPublic, 21);
  return concatBytes([header, cipher]);
}

// Security group 1: sirf asal Web Push services ko POST hota hai.
// Koi subscription doc mein arbitrary URL daal kar worker se kisi
// aur server par POST nahi karwa sakta (SSRF / hijack band).
const PUSH_ENDPOINT_HOSTS = [
  'fcm.googleapis.com',
  'android.googleapis.com',
  'web.push.apple.com'
];
function isAllowedPushEndpoint(endpoint) {
  let u;
  try { u = new URL(String(endpoint || '')); } catch (e) { return false; }
  if (u.protocol !== 'https:') return false;
  const host = u.hostname.toLowerCase();
  if (PUSH_ENDPOINT_HOSTS.includes(host)) return true;
  if (host === 'push.services.mozilla.com' || host.endsWith('.push.services.mozilla.com')) return true;
  if (host.endsWith('.notify.windows.com')) return true;
  return false;
}

async function sendOnePush(env, sub, payloadText) {
  if (!isAllowedPushEndpoint(sub.endpoint)) {
    throw new Error('push endpoint host not allowed');
  }
  const body = await encryptPayload(sub, payloadText);
  const res = await fetch(sub.endpoint, {
    method: 'POST',
    headers: {
      'TTL': '604800',
      'Urgency': 'high',
      'Content-Encoding': 'aes128gcm',
      'Content-Type': 'application/octet-stream',
      'Authorization': await vapidAuthorization(env, sub.endpoint)
    },
    body
  });
  return res.status;
}

// Firestore REST value -> plain JS (only the shapes we store).
function fsValue(v) {
  if (!v || typeof v !== 'object') return null;
  if ('stringValue' in v) return v.stringValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('mapValue' in v) {
    const out = {};
    const fields = (v.mapValue && v.mapValue.fields) || {};
    Object.keys(fields).forEach(k => { out[k] = fsValue(fields[k]); });
    return out;
  }
  if ('arrayValue' in v) return ((v.arrayValue && v.arrayValue.values) || []).map(fsValue);
  return null;
}

// ---- Firebase service account (security group 1) ----
// OAuth2 JWT-bearer flow: RS256 JWT signed with the service
// account private key, exchanged for a datastore access token.
// Cached in module memory until shortly before expiry.
let serviceTokenCache = { token: '', exp: 0 };
function pemToArrayBuffer(pem) {
  const b64 = String(pem || '')
    .replace(/-----BEGIN [^-]+-----/g, '')
    .replace(/-----END [^-]+-----/g, '')
    .replace(/\s+/g, '');
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out.buffer;
}
async function serviceAccountToken(env) {
  if (!env || !env.FIREBASE_SERVICE_ACCOUNT) return '';
  if (serviceTokenCache.token && Date.now() < serviceTokenCache.exp - 60000) {
    return serviceTokenCache.token;
  }
  let sa;
  try { sa = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT); } catch (e) { return ''; }
  if (!sa.client_email || !sa.private_key) return '';
  const now = Math.floor(Date.now() / 1000);
  const header = bytesToB64url(new TextEncoder().encode(JSON.stringify({ alg: 'RS256', typ: 'JWT' })));
  const claims = bytesToB64url(new TextEncoder().encode(JSON.stringify({
    iss: sa.client_email,
    scope: 'https://www.googleapis.com/auth/datastore',
    aud: 'https://oauth2.googleapis.com/token',
    iat: now, exp: now + 3600
  })));
  const unsigned = header + '.' + claims;
  const key = await crypto.subtle.importKey('pkcs8', pemToArrayBuffer(sa.private_key),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key,
    new TextEncoder().encode(unsigned));
  const assertion = unsigned + '.' + bytesToB64url(new Uint8Array(sig));
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=' + encodeURIComponent('urn:ietf:params:oauth:grant-type:jwt-bearer')
      + '&assertion=' + encodeURIComponent(assertion)
  });
  if (!res.ok) return '';
  const data = await res.json();
  if (!data.access_token) return '';
  serviceTokenCache = {
    token: data.access_token,
    exp: Date.now() + (Number(data.expires_in || 3600) * 1000)
  };
  return serviceTokenCache.token;
}

async function listSubscriptions(idToken) {
  const subs = [];
  let pageToken = '';
  for (let page = 0; page < 10; page++) {
    const url = 'https://firestore.googleapis.com/v1/projects/' + FIREBASE_PROJECT
      + '/databases/(default)/documents/pushSubscriptions?pageSize=300'
      + (pageToken ? '&pageToken=' + encodeURIComponent(pageToken) : '');
    const res = await fetch(url, { headers: { Authorization: 'Bearer ' + idToken } });
    if (!res.ok) break;
    const data = await res.json();
    (data.documents || []).forEach(doc => {
      const out = { _doc: doc.name };
      Object.keys(doc.fields || {}).forEach(k => { out[k] = fsValue(doc.fields[k]); });
      if (out.endpoint && out.keys && out.keys.p256dh && out.keys.auth) subs.push(out);
    });
    pageToken = data.nextPageToken || '';
    if (!pageToken) break;
  }
  return subs;
}

async function deleteSubscription(idToken, docName) {
  try {
    await fetch('https://firestore.googleapis.com/v1/' + docName, {
      method: 'DELETE', headers: { Authorization: 'Bearer ' + idToken }
    });
  } catch (e) {}
}


async function listCollection(idToken, name, maxPages) {
  const items = [];
  let pageToken = '';
  for (let page = 0; page < (maxPages || 4); page++) {
    const url = 'https://firestore.googleapis.com/v1/projects/' + FIREBASE_PROJECT
      + '/databases/(default)/documents/' + name + '?pageSize=300'
      + (pageToken ? '&pageToken=' + encodeURIComponent(pageToken) : '');
    const res = await fetch(url, { headers: { Authorization: 'Bearer ' + idToken } });
    if (!res.ok) break;
    const data = await res.json();
    (data.documents || []).forEach(doc => {
      const out = { _id: String(doc.name || '').split('/').pop() };
      Object.keys(doc.fields || {}).forEach(k => { out[k] = fsValue(doc.fields[k]); });
      if (!out.id) out.id = out._id;
      items.push(out);
    });
    pageToken = data.nextPageToken || '';
    if (!pageToken) break;
  }
  return items;
}
function listSystemNotifications(idToken) {
  return listCollection(idToken, 'system_notifications', 4);
}
// Group 5 (34): the closed-app badge must equal the bell unread
// count. The bell counts, per person: unread system items for BOTH
// hats (manager + teacher ids), unread academy notices for their
// audience (read marks in notice_reads), and for the admin the
// pending/unread device-login items. The old count looked only at
// system items for the subscription's single role/id, so the badge
// and the bell disagreed.
function subIdentities(sub) {
  return Array.from(new Set([String((sub && sub.identity) || '')]
    .concat(Array.isArray(sub && sub.identities) ? sub.identities.map(String) : [])
    .filter(Boolean)));
}
function subRoles(sub) {
  const role = String((sub && sub.role) || '');
  // One person, two hats: a manager subscription also wears teacher.
  if (role === 'manager' || role === 'teacher') return ['teacher', 'manager'];
  return role ? [role] : [];
}
function badgeCountForSubscription(sub, items) {
  const cutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const ids = subIdentities(sub);
  const roles = subRoles(sub);
  return items.filter(n => {
    if (!n || n.unread === false || n.logOnly || n.bellHidden) return false;
    if (!n.keepUntilDecision && Number(n.timestamp || 0) < cutoff) return false;
    const rr = String(n.recipientRole || '');
    if (!rr) return sub.role === 'admin';
    if (!roles.includes(rr)) return false;
    const rid = String(n.recipientId || '');
    return !rid || ids.includes(rid);
  }).length;
}
function noticeVisibleForSub(notice, sub) {
  const audience = String((notice && notice.audience) || 'All Students & Parents');
  const role = String((sub && sub.role) || '');
  if (role === 'parent') return /parents/i.test(audience);
  if (role === 'teacher' || role === 'manager') return /teachers|faculty/i.test(audience);
  if (role === 'student') {
    if (/all students/i.test(audience)) return true;
    const course = String(sub.course || '');
    if (/qiraat/i.test(audience)) return /qiraat|tajweed|tilawat/i.test(course);
    if (/hifz/i.test(audience)) return /hifz/i.test(course);
    return false;
  }
  return false; // admin bell does not count notices
}
function unreadNoticeCountForSubscription(sub, notices, readIds) {
  const cutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const read = new Set((readIds || []).map(String));
  return (notices || []).filter(n => {
    if (!n || !noticeVisibleForSub(n, sub)) return false;
    const ts = Date.parse(n.updatedAt || n.date || '');
    if (!isNaN(ts) && ts < cutoff) return false;
    const version = Number(n.version) || 1;
    if (read.has(String(n.id) + '@v' + version)) return false;
    if (version <= 1 && read.has(String(n.id))) return false;
    return true;
  }).length;
}
function adminLoginBadgeCount(loginEvents, loginDevices) {
  const pendingDevices = new Set((loginDevices || [])
    .filter(d => d && d.status === 'pending').map(d => String(d.id)));
  return (loginEvents || []).filter(e => e && e.adminNotification
    && (!e.adminRead || (e.deviceDocId && pendingDevices.has(String(e.deviceDocId))))).length;
}
// notice_reads doc id the app writes for this subscription's person.
function noticeReadDocIdsForSub(sub) {
  const clean = (v) => String(v).toLowerCase().replace(/[^a-z0-9@._-]+/gi, '_');
  const out = [];
  if (sub.role === 'admin') {
    if (sub.email) out.push(clean('qs-notices-read-admin-' + String(sub.email).toLowerCase()));
    return out;
  }
  subRoles(sub).forEach(role => {
    subIdentities(sub).forEach(id => out.push(clean('qs-notices-read-' + role + '-' + id.toLowerCase())));
  });
  return Array.from(new Set(out));
}

// ---- Caller authorization (security audit 2026-12-31) ----
// A verified Firebase token only proves SOME account signed in; it
// does not prove the caller may notify the academy. The caller's
// role is resolved server-side:
//   admin   — the one verified admin email;
//   teacher / manager — the academyLogins panel doc for the panel ID
//             derived from the hidden internal email, and only when
//             that doc's internalEmail is exactly the caller's;
//   parent  — a student record carries this parentLoginEmail;
//   anyone else (students, unknown accounts) may not send at all.
// Audience rules: broadcast audiences (notice audiences such as
// "All Students & Parents", "Teachers", "parent", "student",
// "teacher") are admin-only, except the manager may also send the
// single-person decision cards. Teachers and parents may only
// notify the admin/manager (leave, advance, device approval, time
// change requests). URLs must stay inside this LMS origin.
const ADMIN_EMAIL = 'majidyzaiii@gmail.com';

async function firestoreGetDoc(idToken, collection, docId) {
  const url = 'https://firestore.googleapis.com/v1/projects/' + FIREBASE_PROJECT
    + '/databases/(default)/documents/' + encodeURIComponent(collection)
    + '/' + encodeURIComponent(docId);
  const res = await fetch(url, { headers: { Authorization: 'Bearer ' + idToken } });
  if (!res.ok) return null;
  const doc = await res.json();
  const out = {};
  Object.keys(doc.fields || {}).forEach(k => { out[k] = fsValue(doc.fields[k]); });
  return out;
}

async function firestoreQueryEquals(idToken, collection, field, value) {
  const url = 'https://firestore.googleapis.com/v1/projects/' + FIREBASE_PROJECT
    + '/databases/(default)/documents:runQuery';
  const res = await fetch(url, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + idToken, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: collection }],
        where: { fieldFilter: { field: { fieldPath: field }, op: 'EQUAL', value: { stringValue: value } } },
        limit: 1
      }
    })
  });
  if (!res.ok) return false;
  const rows = await res.json();
  return Array.isArray(rows) && rows.some(r => r && r.document);
}

async function resolveCallerRole(caller, idToken) {
  const email = String(caller.email || '').trim().toLowerCase();
  if (!email) return null;
  if (email === ADMIN_EMAIL && caller.email_verified === true) return { role: 'admin', email };
  // Security group 1: pehle apna login index (rules sirf apna doc
  // parhne deti hain). Students kabhi academy notifications nahi
  // bhejte. Index na mile to purana academyLogins/parent check
  // fallback hai (admin sync se pehle ke naye accounts ke liye).
  try {
    const idx = await firestoreGetDoc(idToken, 'settings', 'loginIndex_' + email);
    if (idx && idx.active !== false
        && (idx.role === 'teacher' || idx.role === 'manager' || idx.role === 'parent')) {
      return { role: idx.role, email, teacherId: String(idx.teacherId || '') };
    }
    if (idx && idx.role === 'student') return null;
  } catch (e) {}
  const internal = /^(.+)\.qs[a-z0-9]{6,}@quranicskills\.com$/.exec(email);
  if (internal) {
    const panelId = internal[1] + '@quranicskills.com';
    const doc = await firestoreGetDoc(idToken, 'academyLogins', encodeURIComponent(panelId));
    if (doc && String(doc.internalEmail || '').trim().toLowerCase() === email
        && (doc.role === 'teacher' || doc.role === 'manager')) {
      return { role: doc.role, email, teacherId: String(doc.teacherId || '') };
    }
    return null;
  }
  if (email.endsWith('@quranicskills.com')) {
    // Parent family login (direct Firebase account, no panel doc).
    const isParent = await firestoreQueryEquals(idToken, 'students', 'parentLoginEmail', email);
    if (isParent) return { role: 'parent', email };
    return null; // student logins never send academy notifications
  }
  return null;
}

function audienceAllowedForRole(role, audience) {
  const aud = String(audience || '');
  if (role === 'admin') return true;
  if (aud === 'admin' || aud === 'manager') {
    return role === 'teacher' || role === 'manager' || role === 'parent';
  }
  if (aud.indexOf('person:') === 0) {
    // Decision cards to one teacher/parent: manager (and admin) only.
    return role === 'manager';
  }
  return false; // every broadcast audience is admin-only
}

// Only same-origin relative paths may ride a notification card, so a
// card can never send a parent/teacher to an external site.
function safeNotificationUrl(raw, requestUrl) {
  const value = String(raw || './').trim().slice(0, 200);
  try {
    const origin = new URL(requestUrl).origin;
    const u = new URL(value, origin + '/');
    if (u.origin !== origin) return './';
    return '.' + u.pathname + u.search + u.hash;
  } catch (e) { return './'; }
}

async function handlePushSend(request, env) {
  if (!env.VAPID_PRIVATE_KEY || !env.VAPID_PUBLIC_KEY) {
    return Response.json({ ok: false, error: 'push not configured' }, { status: 503 });
  }
  const auth = request.headers.get('Authorization') || '';
  const idToken = auth.replace(/^Bearer\s+/i, '');
  const caller = await verifyFirebaseToken(idToken);
  if (!caller) return Response.json({ ok: false, error: 'unauthorized' }, { status: 401 });
  const sender = await resolveCallerRole(caller, idToken);
  if (!sender) return Response.json({ ok: false, error: 'forbidden' }, { status: 403 });
  let body;
  try { body = await request.json(); } catch (e) { body = {}; }
  const audience = String(body.audience || 'admin');
  if (!audienceAllowedForRole(sender.role, audience)) {
    return Response.json({ ok: false, error: 'audience not allowed for this account' }, { status: 403 });
  }
  const basePayload = {
    title: String(body.title || 'Quranic Skills').slice(0, 120),
    body: String(body.body || '').slice(0, 300),
    tag: String(body.tag || 'qs-notification').slice(0, 80),
    url: safeNotificationUrl(body.url, request.url),
    openTarget: (body.openTarget && typeof body.openTarget === 'object'
      && ['login', 'notice', 'system', 'tab'].includes(String(body.openTarget.kind || '')))
      ? { kind: String(body.openTarget.kind),
          id: String(body.openTarget.id || '').slice(0, 120),
          tab: String(body.openTarget.tab || '').slice(0, 60) }
      : null
  };
  // Security group 1: subscriptions/notifications service account
  // se parhe jate hain (rules mein own-only hain). Service account
  // set na ho to caller token fallback hai — nayi rules publish
  // hone ke baad ye fallback khali list dega, is liye secret pehle
  // set karna publish order ka hissa hai.
  const readToken = (await serviceAccountToken(env).catch(() => '')) || idToken;
  const subs = await listSubscriptions(readToken);
  const targets = subs.filter(s =>
    subscriptionMatchesAudience(s, audience)
    && s.endpoint !== body.excludeEndpoint);
  // Badge inputs (group 5, 34): system items + notices for everyone,
  // device-login items only when an admin device is a target.
  let sysItems = [], notices = [], loginBadge = 0;
  if (body.badgeCount == null && targets.length) {
    sysItems = await listSystemNotifications(readToken);
    notices = await listCollection(readToken, 'notices', 2);
    if (targets.some(t => t.role === 'admin')) {
      const events = await listCollection(readToken, 'loginEvents', 2);
      const devices = await listCollection(readToken, 'loginDevices', 2);
      loginBadge = adminLoginBadgeCount(events, devices);
    }
  }
  let sent = 0, gone = 0, failed = 0;
  await Promise.all(targets.map(async sub => {
    try {
      let badgeCount;
      if (body.badgeCount != null) {
        badgeCount = Number(body.badgeCount) || 0;
      } else {
        let readIds = [];
        for (const docId of noticeReadDocIdsForSub(sub)) {
          const doc = await firestoreGetDoc(readToken, 'notice_reads', docId).catch(() => null);
          if (doc && Array.isArray(doc.ids)) readIds = readIds.concat(doc.ids.map(String));
        }
        badgeCount = Math.max(1,
          badgeCountForSubscription(sub, sysItems)
          + unreadNoticeCountForSubscription(sub, notices, readIds)
          + (sub.role === 'admin' ? loginBadge : 0));
      }
      const status = await sendOnePush(env, sub, JSON.stringify(Object.assign({}, basePayload, { badgeCount })));
      if (status >= 200 && status < 300) sent++;
      else if (status === 404 || status === 410) { gone++; await deleteSubscription(readToken, sub._doc); }
      else failed++;
    } catch (e) { failed++; }
  }));
  return Response.json({ ok: true, targets: targets.length, sent, gone, failed });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/push-send' && request.method === 'POST') {
      return handlePushSend(request, env);
    }
    if (url.pathname === '/api/push-health') {
      return Response.json({ ok: true, configured: !!(env.VAPID_PRIVATE_KEY && env.VAPID_PUBLIC_KEY), serviceAccount: !!env.FIREBASE_SERVICE_ACCOUNT });
    }
    // Everything else is the LMS itself (static files).
    if (env.ASSETS) return env.ASSETS.fetch(request);
    return new Response('Not found', { status: 404 });
  }
};

// Exported for the local harness only; not reachable over HTTP.
export const _test = { encryptPayload, vapidAuthorization, subscriptionMatchesAudience, verifyFirebaseToken, b64urlToBytes, bytesToB64url, audienceAllowedForRole, safeNotificationUrl, resolveCallerRole, isAllowedPushEndpoint, badgeCountForSubscription, unreadNoticeCountForSubscription, adminLoginBadgeCount, noticeReadDocIdsForSub };
