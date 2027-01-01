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
    // Both hats: a push addressed to the teacher id reaches the
    // device registered under the manager id. Fourth audit group 5:
    // only staff subscriptions may match on their extra identities.
    // A student subscription also carried the family tag, so every
    // parent-addressed push (person:<familyTag>) landed on the
    // student's device too.
    const wanted = String(audience).slice(7);
    const ids = (role === 'teacher' || role === 'manager')
      ? [String(sub.identity || '')].concat(
          Array.isArray(sub.identities) ? sub.identities.map(String) : [])
      : [String(sub.identity || '')];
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

async function sendOnePush(env, sub, payloadText, ttlSeconds) {
  if (!isAllowedPushEndpoint(sub.endpoint)) {
    throw new Error('push endpoint host not allowed');
  }
  const body = await encryptPayload(sub, payloadText);
  // Fourth audit group 5: TTL was 7 days, so a stale card (class
  // moved, device approval) could buzz a phone days later. Default
  // 24h, caller may ask less/more within 1h..48h.
  const ttl = Math.min(172800, Math.max(3600,
    Math.floor(Number(ttlSeconds) || 86400)));
  const res = await fetch(sub.endpoint, {
    method: 'POST',
    headers: {
      'TTL': String(ttl),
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
const serviceTokenCache = {}; // scope -> { token, exp }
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
async function serviceAccountToken(env, scope) {
  if (!env || !env.FIREBASE_SERVICE_ACCOUNT) return '';
  const wantScope = scope || 'https://www.googleapis.com/auth/datastore';
  const cached = serviceTokenCache[wantScope];
  if (cached && cached.token && Date.now() < cached.exp - 60000) {
    return cached.token;
  }
  let sa;
  try { sa = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT); } catch (e) { return ''; }
  if (!sa.client_email || !sa.private_key) return '';
  const now = Math.floor(Date.now() / 1000);
  const header = bytesToB64url(new TextEncoder().encode(JSON.stringify({ alg: 'RS256', typ: 'JWT' })));
  const claims = bytesToB64url(new TextEncoder().encode(JSON.stringify({
    iss: sa.client_email,
    scope: wantScope,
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
  serviceTokenCache[wantScope] = {
    token: data.access_token,
    exp: Date.now() + (Number(data.expires_in || 3600) * 1000)
  };
  return serviceTokenCache[wantScope].token;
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
// Structured query (fourth audit group 5): badge inputs are queried
// by the fields that count, never by listing the first N docs of a
// collection. The old list read 4 pages x 300 = 1200 system
// notifications in document-id order; attendance log entries alone
// (~150/day, logOnly) filled that window in about a week, so the
// closed-app badge undercounted everyone older than the window.
async function queryCollection(idToken, name, filters, limit) {
  const url = 'https://firestore.googleapis.com/v1/projects/' + FIREBASE_PROJECT
    + '/databases/(default)/documents:runQuery';
  const where = (filters || []).map(f => ({
    fieldFilter: {
      field: { fieldPath: f.field },
      op: f.op || 'EQUAL',
      value: Array.isArray(f.value)
        ? { arrayValue: { values: f.value.map(v => ({ stringValue: String(v) })) } }
        : typeof f.value === 'boolean' ? { booleanValue: f.value }
        : typeof f.value === 'number' ? { integerValue: String(Math.floor(f.value)) }
        : { stringValue: String(f.value) }
    }
  }));
  const structuredQuery = { from: [{ collectionId: name }], limit: limit || 2000 };
  if (where.length === 1) structuredQuery.where = where[0];
  else if (where.length > 1) {
    structuredQuery.where = { compositeFilter: { op: 'AND', filters: where } };
  }
  const res = await fetch(url, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + idToken, 'Content-Type': 'application/json' },
    body: JSON.stringify({ structuredQuery })
  });
  if (!res.ok) return [];
  const rows = await res.json();
  const items = [];
  (Array.isArray(rows) ? rows : []).forEach(row => {
    if (!row || !row.document) return;
    const out = { _id: String(row.document.name || '').split('/').pop() };
    Object.keys(row.document.fields || {}).forEach(k => {
      out[k] = fsValue(row.document.fields[k]);
    });
    if (!out.id) out.id = out._id;
    items.push(out);
  });
  return items;
}
// Final group 5 (badge reads): the badge query used to read EVERY
// unread card in the academy (limit 2000) on every push, then
// filter per subscription on the worker. It now reads only the
// target persons' own unread cards, by recipientKey — reads scale
// with the recipients' badges, not the whole academy's.
function recipientKeysForSub(sub) {
  const role = String((sub && sub.role) || '');
  const ids = subIdentities(sub);
  const keys = [];
  const add = (r, id) => { const k = r + ':' + (id || '*'); if (!keys.includes(k)) keys.push(k); };
  if (role === 'admin') { add('admin', ''); add('admin', 'admin'); }
  else if (role === 'manager') {
    add('manager', '');
    ids.forEach(id => { add('manager', id); add('teacher', id); });
  } else if (role === 'teacher') ids.forEach(id => add('teacher', id));
  else if (role === 'parent') ids.forEach(id => add('parent', id));
  else if (role === 'student') ids.forEach(id => add('student', id));
  return keys;
}
async function listSystemNotifications(idToken, subs) {
  const keys = Array.from(new Set((subs || [])
    .flatMap(sub => recipientKeysForSub(sub))));
  if (!keys.length) return [];
  const chunks = [];
  for (let i = 0; i < keys.length; i += 30) chunks.push(keys.slice(i, i + 30));
  const pages = await Promise.all(chunks.map(chunk =>
    queryCollection(idToken, 'system_notifications', [
      { field: 'recipientKey', op: 'IN', value: chunk },
      { field: 'unread', value: true }
    ], 2000)));
  const byId = {};
  pages.flat().forEach(n => { byId[String(n.id)] = n; });
  return Object.values(byId);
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
    // Group 4 (29): empty recipient on a many-person role counts for
    // nobody; only single-person admin/manager cards are whole-role.
    if (!rid) return rr === 'admin' || rr === 'manager';
    return ids.includes(rid);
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

async function resolveCallerRole(caller, idToken, env) {
  const email = String(caller.email || '').trim().toLowerCase();
  if (!email) return null;
  if (email === ADMIN_EMAIL && caller.email_verified === true) return { role: 'admin', email };
  // Security group 1: pehle apna login index (rules sirf apna doc
  // parhne deti hain). Students kabhi academy notifications nahi
  // bhejte. Index na mile to purana academyLogins/parent check
  // fallback hai (admin sync se pehle ke naye accounts ke liye).
  try {
    const idx = await firestoreGetDoc(idToken, 'settings', 'loginIndex_' + email);
    if (idx && idx.active === false) return null; // inactive/revoked: no push, no fallback
    if (idx && idx.active !== false
        && (idx.role === 'teacher' || idx.role === 'manager' || idx.role === 'parent')) {
      return { role: idx.role, email, teacherId: String(idx.teacherId || ''), managerId: String(idx.managerId || '') };
    }
    if (idx && idx.role === 'student') return null;
  } catch (e) {}
  const internal = /^(.+)\.qs[a-z0-9]{6,}@quranicskills\.com$/.exec(email);
  if (internal) {
    const panelId = internal[1] + '@quranicskills.com';
    // Scoped copy first (settings/panelLogin_<id>, service account
    // only); the public academyLogins doc is the legacy fallback and
    // no longer carries role/teacherId on new writes.
    const saToken = env ? await serviceAccountToken(env).catch(() => '') : '';
    let doc = saToken
      ? await firestoreGetDoc(saToken, 'settings', 'panelLogin_' + encodeURIComponent(panelId)).catch(() => null)
      : null;
    if (!doc) doc = await firestoreGetDoc(idToken, 'academyLogins', encodeURIComponent(panelId));
    if (doc && String(doc.internalEmail || '').trim().toLowerCase() === email
        && (doc.role === 'teacher' || doc.role === 'manager')) {
      // An Inactive (or deleted) teacher/manager cannot send push
      // even if their index entry has not been refreshed yet.
      if (saToken && doc.teacherId) {
        const rec = await firestoreGetDoc(saToken,
          doc.managerId ? 'managers' : 'teachers',
          String(doc.managerId || doc.teacherId)).catch(() => null);
        if (!rec || rec.inactive === true || /^inactive$/i.test(String(rec.status || ''))) return null;
      }
      return { role: doc.role, email, teacherId: String(doc.teacherId || ''), managerId: String(doc.managerId || '') };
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

const loginIndexCache = new Map(); // email -> { at, idx }
async function loginIndexForEmail(saToken, email) {
  const clean = String(email || '').trim().toLowerCase();
  if (!clean) return null;
  const hit = loginIndexCache.get(clean);
  if (hit && Date.now() - hit.at < 60000) return hit.idx;
  const idx = await firestoreGetDoc(saToken, 'settings', 'loginIndex_' + clean).catch(() => null);
  loginIndexCache.set(clean, { at: Date.now(), idx });
  return idx;
}
async function bindSubscriptionsToLoginIndex(saToken, subs) {
  const out = [];
  await Promise.all((subs || []).map(async sub => {
    const email = String(sub.email || '').trim().toLowerCase();
    if (email === ADMIN_EMAIL) {
      out.push(Object.assign({}, sub, { role: 'admin', identity: 'admin', identities: ['admin'] }));
      return;
    }
    const idx = await loginIndexForEmail(saToken, email);
    if (!idx || idx.active === false || !idx.role) return; // stale/spoofed: drop
    const identity = idx.role === 'manager' ? String(idx.managerId || '')
      : idx.role === 'teacher' ? String(idx.teacherId || '')
      : idx.role === 'student' ? String(idx.studentId || '')
      : idx.role === 'parent' ? String(idx.familyTag || '') : '';
    if (!identity) return;
    // Fourth audit group 5: identities are role-scoped. Staff carry
    // both hats; a student carries ONLY their student id (never the
    // family tag, or parent pushes land on the student), a parent
    // only the family tag. Course comes from the login index / the
    // student record, never from the client-written subscription
    // (a student could self-write course:'Hifz' to receive Hifz
    // course notices).
    const ids = (idx.role === 'teacher' || idx.role === 'manager')
      ? [idx.teacherId, idx.managerId].map(v => String(v || '')).filter(Boolean)
      : idx.role === 'parent'
        ? (Array.isArray(idx.familyTags) && idx.familyTags.length
            ? idx.familyTags.map(String) : [identity])
        : [identity];
    let course = '';
    if (idx.role === 'student') {
      course = String(idx.course || '');
      if (!course && idx.studentId) {
        const rec = await firestoreGetDoc(saToken, 'students', String(idx.studentId)).catch(() => null);
        course = String((rec && rec.course) || '');
      }
    }
    out.push(Object.assign({}, sub, {
      role: String(idx.role), identity,
      identities: Array.from(new Set(ids.concat([identity]))),
      course
    }));
  }));
  return out;
}

function audienceAllowedForRole(role, audience) {
  const aud = String(audience || '');
  if (role === 'admin') return true;
  if (aud === 'admin' || aud === 'manager') {
    return role === 'teacher' || role === 'manager' || role === 'parent';
  }
  if (aud.indexOf('person:') === 0) {
    // Decision cards to one teacher/parent: manager; a teacher may
    // only send the Class moved card for their own class (the title
    // check below pins that down).
    return role === 'manager' || role === 'teacher';
  }
  // The one broadcast a manager may send: his own Teachers notice.
  // handlePushSend verifies the notice doc itself before sending.
  if (role === 'manager' && aud === 'Teachers & Faculty Only') return true;
  return false; // every other broadcast audience is admin-only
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

// Third audit group 1: push spam guard. In-memory only (no KV): a
// per-sender minute bucket plus a short dedupe window on
// sender+audience+tag. A fresh isolate starts empty, so this is a
// speed bump against a runaway/forged sender, not a hard quota.
const pushRateBuckets = new Map();
const pushDedupeSeen = new Map();
function pushRateAllowed(senderEmail, audience, tag, senderRole) {
  const now = Date.now();
  if (pushRateBuckets.size > 500) {
    for (const [k, v] of pushRateBuckets) if (now - v.start > 120000) pushRateBuckets.delete(k);
  }
  if (pushDedupeSeen.size > 2000) {
    for (const [k, v] of pushDedupeSeen) if (now - v > 60000) pushDedupeSeen.delete(k);
  }
  const dedupeKey = senderEmail + '|' + audience + '|' + tag;
  if (tag && pushDedupeSeen.has(dedupeKey) && now - pushDedupeSeen.get(dedupeKey) < 60000) {
    return { ok: false, deduped: true };
  }
  let bucket = pushRateBuckets.get(senderEmail);
  if (!bucket || now - bucket.start >= 60000) {
    bucket = { start: now, count: 0 };
    pushRateBuckets.set(senderEmail, bucket);
  }
  bucket.count++;
  const limit = senderRole === 'admin' ? 30 : senderRole === 'manager' ? 12 : 8;
  if (bucket.count > limit) return { ok: false, deduped: false };
  if (tag) pushDedupeSeen.set(dedupeKey, now);
  return { ok: true, deduped: false };
}
// A teacher/parent may notify the admin/manager only for the real
// request flows; a fabricated "Fee received" / "Leave approved" card
// to the admin is refused here even though the audience is allowed.
function pushTitleAllowed(senderRole, audience, title) {
  const t = String(title || '');
  if (senderRole === 'admin') return true;
  if (audience === 'admin' || audience === 'manager') {
    if (senderRole === 'parent') return /^Time change requested$/.test(t);
    if (senderRole === 'teacher') {
      return /^(Leave request|Advance \/ Loan request|Device approval needed|Class moved)$/.test(t);
    }
    if (senderRole === 'manager') {
      return /^(Leave request|Advance \/ Loan request|Device approval needed|Class moved|Time change requested)$/.test(t);
    }
    return false;
  }
  if (String(audience).indexOf('person:') === 0) {
    if (senderRole === 'teacher') return t === 'Class moved';
    // Manager decision cards only.
    if (senderRole !== 'manager') return false;
    return /^(Leave approved|Leave declined|Substitute cover assigned|Substitute assigned.*|Time change approved|Time change declined|Class moved|Class move cancelled|Trial assigned)$/.test(t);
  }
  if (senderRole === 'manager' && audience === 'Teachers & Faculty Only') {
    // The manager's own notice: title/body are verified against the
    // stored notice doc in handlePushSend, never taken on trust.
    return t.length > 0 && t.length <= 160;
  }
  return false;
}

async function handlePushSend(request, env) {
  if (!env.VAPID_PRIVATE_KEY || !env.VAPID_PUBLIC_KEY) {
    return Response.json({ ok: false, error: 'push not configured' }, { status: 503 });
  }
  const auth = request.headers.get('Authorization') || '';
  const idToken = auth.replace(/^Bearer\s+/i, '');
  const caller = await verifyFirebaseToken(idToken);
  if (!caller) return Response.json({ ok: false, error: 'unauthorized' }, { status: 401 });
  const sender = await resolveCallerRole(caller, idToken, env);
  if (!sender) return Response.json({ ok: false, error: 'forbidden' }, { status: 403 });
  let body;
  try { body = await request.json(); } catch (e) { body = {}; }
  const audience = String(body.audience || 'admin');
  if (!audienceAllowedForRole(sender.role, audience)) {
    return Response.json({ ok: false, error: 'audience not allowed for this account' }, { status: 403 });
  }
  if (!pushTitleAllowed(sender.role, audience, body.title)) {
    return Response.json({ ok: false, error: 'notification type not allowed for this account' }, { status: 403 });
  }
  // Phishing guard (audit group 1): a non-admin card may not carry a
  // link or a phone number in its title/body. Real LMS cards never
  // do; a fabricated "fee" or "approval" card steering a parent to
  // an outside number/site is refused here and in the bell rules.
  if (sender.role !== 'admin') {
    const cardText = String(body.title || '') + ' ' + String(body.body || '');
    if (/https?:\/\/|www\.|wa\.me|t\.me|bit\.ly/i.test(cardText)
        || /(?:\+?\d[\s-]?){10,}\d/.test(cardText)) {
      return Response.json({ ok: false, error: 'notification content not allowed' }, { status: 403 });
    }
  }
  // Manager notice broadcast: the push must match a real stored
  // Teachers notice authored by this manager (title + body), so the
  // broadcast channel cannot be used for an invented announcement.
  if (sender.role === 'manager' && audience === 'Teachers & Faculty Only') {
    const saNotice = await serviceAccountToken(env).catch(() => '');
    let genuine = false;
    if (saNotice && sender.managerId) {
      const notices = await listCollection(saNotice, 'notices', 2).catch(() => []);
      genuine = notices.some(n => n
        && n.audience === 'Teachers & Faculty Only'
        && n.authorRole === 'manager'
        && String(n.authorId || '') === String(sender.managerId)
        && String(n.title || '') === String(body.title || '')
        && String(n.content || '') === String(body.body || ''));
    }
    if (!genuine) {
      return Response.json({ ok: false, error: 'notice not found for this account' }, { status: 403 });
    }
  }
  // A device-approval card is system-generated: it is only sent
  // when this sender really has a pending/rejected device row
  // waiting. A teacher cannot fabricate the alert (or spam it)
  // without an actual blocked sign-in behind it.
  if (String(body.title || '') === 'Device approval needed' && sender.role !== 'admin') {
    const saCheck = await serviceAccountToken(env).catch(() => '');
    let genuine = false;
    if (saCheck && sender.teacherId) {
      const devices = await listCollection(saCheck, 'loginDevices', 2).catch(() => []);
      genuine = devices.some(d => d
        && String(d.accountKey || d.teacherId || '') === String(sender.teacherId)
        && (d.status === 'pending' || d.status === 'rejected'));
    }
    if (!genuine) {
      return Response.json({ ok: false, error: 'no pending device for this account' }, { status: 403 });
    }
  }
  const rate = pushRateAllowed(sender.email, audience, String(body.tag || ''), sender.role);
  if (!rate.ok) {
    return Response.json({ ok: true, targets: 0, sent: 0, gone: 0, failed: 0,
      deduped: !!rate.deduped, rateLimited: !rate.deduped }, { status: 200 });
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
  const saToken = await serviceAccountToken(env).catch(() => '');
  const readToken = saToken || idToken;
  let subs = await listSubscriptions(readToken);
  // Third audit group 1: a subscription doc is client-written, so its
  // role/identity/identities are never trusted as stored. With the
  // service account the worker re-derives them from the login index
  // for the subscription's email; a doc claiming manager/admin for a
  // teacher/parent/student account is corrected or dropped. Without
  // a service account this check cannot run (legacy fallback).
  if (saToken) subs = await bindSubscriptionsToLoginIndex(saToken, subs);
  const targets = subs.filter(s =>
    subscriptionMatchesAudience(s, audience)
    && s.endpoint !== body.excludeEndpoint);
  // Badge inputs (group 5, 34): system items + notices for everyone,
  // device-login items only when an admin device is a target.
  let sysItems = [], notices = [], loginBadge = 0;
  // The badge count is always computed here from the real bell
  // data. A client-supplied badgeCount (e.g. 9999) is ignored.
  if (targets.length) {
    sysItems = await listSystemNotifications(readToken, targets);
    // Notices never badge the admin; skip the read on admin-only pushes.
    if (targets.some(t => t.role !== 'admin')) {
      notices = await queryCollection(readToken, 'notices',
        [{ field: 'date', op: 'GREATER_THAN_OR_EQUAL',
           value: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0] }],
        500);
    }
    if (targets.some(t => t.role === 'admin')) {
      // Pinned queries, not first-N lists: a pending approval older
      // than the list window still badges (fourth audit group 5).
      const devices = await queryCollection(readToken, 'loginDevices',
        [{ field: 'status', value: 'pending' }], 500);
      let events = await queryCollection(readToken, 'loginEvents',
        [{ field: 'adminNotification', value: true },
         { field: 'adminRead', value: false }], 500);
      const seen = new Set(events.map(e => String(e.id)));
      for (const d of devices.slice(0, 20)) {
        const extra = await queryCollection(readToken, 'loginEvents',
          [{ field: 'deviceDocId', value: String(d.id) }], 20);
        extra.forEach(e => { if (!seen.has(String(e.id))) { seen.add(String(e.id)); events.push(e); } });
      }
      loginBadge = adminLoginBadgeCount(events, devices);
    }
  }
  let sent = 0, gone = 0, failed = 0;
  // One read-marks fetch per person, not per device (final group 5).
  const readIdsCache = new Map();
  const readIdsFor = (sub) => {
    if (sub.role === 'admin') return Promise.resolve([]);
    const docIds = noticeReadDocIdsForSub(sub);
    const cacheKey = docIds.join('|');
    if (!readIdsCache.has(cacheKey)) {
      readIdsCache.set(cacheKey, (async () => {
        let ids = [];
        for (const docId of docIds) {
          const doc = await firestoreGetDoc(readToken, 'notice_reads', docId).catch(() => null);
          if (doc && Array.isArray(doc.ids)) ids = ids.concat(doc.ids.map(String));
        }
        return ids;
      })());
    }
    return readIdsCache.get(cacheKey);
  };
  await Promise.all(targets.map(async sub => {
    try {
      const readIds = await readIdsFor(sub);
      // No minimum of 1: an empty bell means badge 0 (the app now
      // persists the card before pushing, so the count is real).
      const badgeCount = Math.min(9999, Math.max(0,
        badgeCountForSubscription(sub, sysItems)
        + unreadNoticeCountForSubscription(sub, notices, readIds)
        + (sub.role === 'admin' ? loginBadge : 0)));
      const status = await sendOnePush(env, sub,
        JSON.stringify(Object.assign({}, basePayload, { badgeCount })),
        body.ttlSeconds);
      if (status >= 200 && status < 300) sent++;
      else if (status === 404 || status === 410) { gone++; await deleteSubscription(readToken, sub._doc); }
      else failed++;
    } catch (e) { failed++; }
  }));
  return Response.json({ ok: true, targets: targets.length, sent, gone, failed });
}

// ---- Admin login creation (third audit group 1, item 10) ----
// Public sign-up is disabled in Firebase Auth, which also blocks the
// old secondary-app createUserWithEmailAndPassword route. The admin
// instead calls this endpoint with their own ID token; the worker
// verifies it is the one verified admin email, then creates (or, only
// on an explicit mode:'setPassword', updates) the Auth account with
// the service account via the Identity Toolkit admin REST API.
// mode 'create' never overwrites an existing account's password.
const panelVerifyBuckets = new Map();
function panelVerifyRateAllowed(key) {
  const now = Date.now();
  if (panelVerifyBuckets.size > 1000) {
    for (const [k, v] of panelVerifyBuckets) if (now - v.start > 300000) panelVerifyBuckets.delete(k);
  }
  let bucket = panelVerifyBuckets.get(key);
  if (!bucket || now - bucket.start >= 60000) {
    bucket = { start: now, count: 0 };
    panelVerifyBuckets.set(key, bucket);
  }
  bucket.count++;
  return bucket.count <= 10;
}
async function identityToolkitAdmin(env, path, body) {
  const token = await serviceAccountToken(env,
    'https://www.googleapis.com/auth/identitytoolkit');
  if (!token) return { ok: false, status: 503, error: 'service account not configured' };
  const res = await fetch('https://identitytoolkit.googleapis.com/v1/projects/'
    + FIREBASE_PROJECT + '/accounts' + path, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify(body || {})
  });
  let data = {};
  try { data = await res.json(); } catch (e) {}
  return { ok: res.ok, status: res.status, data,
    error: (data && data.error && data.error.message) || '' };
}
async function handleAdminCreateLogin(request, env) {
  const auth = request.headers.get('Authorization') || '';
  const caller = await verifyFirebaseToken(auth.replace(/^Bearer\s+/i, ''));
  if (!caller || String(caller.email || '').trim().toLowerCase() !== ADMIN_EMAIL
      || caller.email_verified !== true) {
    return Response.json({ ok: false, error: 'admin only' }, { status: 403 });
  }
  let body;
  try { body = await request.json(); } catch (e) { body = {}; }
  const email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || '');
  const mode = body.mode === 'setPassword' ? 'setPassword' : 'create';
  if (!/^[^@\s]+@quranicskills\.com$/.test(email)) {
    return Response.json({ ok: false, error: 'academy login email required' }, { status: 400 });
  }
  if (password.length < 8) {
    return Response.json({ ok: false, error: 'password must be at least 8 characters' }, { status: 400 });
  }
  if (mode === 'create') {
    const created = await identityToolkitAdmin(env, '', {
      email, password, emailVerified: false, disabled: false
    });
    if (created.ok) return Response.json({ ok: true, status: 'created' });
    if (/EMAIL_EXISTS/.test(created.error)) {
      return Response.json({ ok: true, status: 'exists' });
    }
    return Response.json({ ok: false, status: 'failed',
      error: created.error || ('identity toolkit ' + created.status) },
      { status: created.status === 503 ? 503 : 502 });
  }
  // setPassword: look the account up, then set the new password.
  const lookup = await identityToolkitAdmin(env, ':lookup', { email: [email] });
  const users = (lookup.data && lookup.data.users) || [];
  if (!lookup.ok || !users.length || !users[0].localId) {
    return Response.json({ ok: false, status: 'failed',
      error: lookup.error || 'account not found' },
      { status: lookup.status === 503 ? 503 : 404 });
  }
  const updated = await identityToolkitAdmin(env, ':update', {
    localId: users[0].localId, password, emailVerified: false, disabled: false
  });
  if (updated.ok) return Response.json({ ok: true, status: 'updated' });
  return Response.json({ ok: false, status: 'failed',
    error: updated.error || ('identity toolkit ' + updated.status) },
    { status: updated.status === 503 ? 503 : 502 });
}

// ---- Panel login verify (third audit group 1, item 11) ----
// The sign-in screen used to fetch the academyLogins doc itself
// (public single-doc get: hash + internalEmail for anyone who knows
// a login ID). This endpoint does the same PBKDF2 check server-side
// with the service account and returns the hidden internal
// credentials only when the panel password is correct. The client
// falls back to the public doc while this rolls out; once a teacher
// sign-in through here is confirmed, the public doc fields can be
// removed (see migratePanelLoginsToWorker in app.js).
function b64ToBytes(b64) {
  const bin = atob(String(b64 || ''));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
async function handlePanelLoginVerify(request, env) {
  let body;
  try { body = await request.json(); } catch (e) { body = {}; }
  const loginId = String(body.loginId || '').trim().toLowerCase();
  const password = String(body.password || '');
  if (!/^[a-z0-9][a-z0-9._-]*@quranicskills\.com$/.test(loginId) || !password) {
    return Response.json({ ok: false, found: false }, { status: 400 });
  }
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  if (!panelVerifyRateAllowed(ip + '|' + loginId)
      || !panelVerifyRateAllowed(ip)) {
    return Response.json({ ok: false, found: true, rateLimited: true }, { status: 429 });
  }
  const saToken = await serviceAccountToken(env).catch(() => '');
  if (!saToken) {
    return Response.json({ ok: false, error: 'service account not configured' }, { status: 503 });
  }
  // Scoped doc first, public doc as legacy fallback. The doc id
  // itself contains %40, hence the double encoding in the URL.
  let doc = await firestoreGetDoc(saToken, 'settings',
    'panelLogin_' + encodeURIComponent(loginId)).catch(() => null);
  if (!doc || !doc.passwordHash) {
    doc = await firestoreGetDoc(saToken, 'academyLogins',
      encodeURIComponent(loginId)).catch(() => null);
  }
  if (!doc || !doc.passwordHash || !doc.salt || !doc.internalEmail) {
    return Response.json({ ok: true, found: false });
  }
  // A deleted or Inactive teacher/manager never authenticates,
  // even if an orphaned scoped doc has not been pruned yet.
  if (doc.teacherId || doc.managerId) {
    const rec = await firestoreGetDoc(saToken,
      doc.managerId ? 'managers' : 'teachers',
      String(doc.managerId || doc.teacherId)).catch(() => null);
    if (!rec || rec.inactive === true || /^inactive$/i.test(String(rec.status || ''))) {
      return Response.json({ ok: true, found: false });
    }
    const recLogin = String(rec.academyLoginEmail || '').trim().toLowerCase();
    if (recLogin && recLogin !== loginId) {
      return Response.json({ ok: true, found: false });
    }
  }
  try {
    const material = await crypto.subtle.importKey('raw',
      new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({
      name: 'PBKDF2', hash: 'SHA-256',
      salt: b64ToBytes(doc.salt),
      iterations: Number(doc.iterations) || 310000
    }, material, 512);
    const all = new Uint8Array(bits);
    const expected = b64ToBytes(doc.passwordHash);
    let diff = all.length >= 32 && expected.length === 32 ? 0 : 1;
    for (let i = 0; i < 32 && i < expected.length; i++) diff |= all[i] ^ expected[i];
    if (diff !== 0) return Response.json({ ok: true, found: true, correct: false });
    const key = await crypto.subtle.importKey('raw', all.slice(32, 64),
      'AES-GCM', false, ['decrypt']);
    const plain = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: b64ToBytes(doc.internalIv) },
      key, b64ToBytes(doc.internalCipher));
    return Response.json({ ok: true, found: true, correct: true,
      internalEmail: String(doc.internalEmail),
      internalPassword: new TextDecoder().decode(plain) });
  } catch (e) {
    return Response.json({ ok: false, found: true, error: 'verify failed' }, { status: 500 });
  }
}

// Session recheck: is the caller's hidden account still the one
// stored for this panel login? Used after a password reset to end
// the old session. Authenticated; answers only about the caller.
async function handlePanelLoginStatus(request, env) {
  const auth = request.headers.get('Authorization') || '';
  const caller = await verifyFirebaseToken(auth.replace(/^Bearer\s+/i, ''));
  if (!caller || !caller.email) {
    return Response.json({ ok: false, error: 'unauthorized' }, { status: 401 });
  }
  let body;
  try { body = await request.json(); } catch (e) { body = {}; }
  const loginId = String(body.loginId || '').trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9._-]*@quranicskills\.com$/.test(loginId)) {
    return Response.json({ ok: false, found: false }, { status: 400 });
  }
  const saToken = await serviceAccountToken(env).catch(() => '');
  if (!saToken) return Response.json({ ok: false, error: 'service account not configured' }, { status: 503 });
  const doc = await firestoreGetDoc(saToken, 'settings',
    'panelLogin_' + encodeURIComponent(loginId)).catch(() => null);
  if (!doc || !doc.internalEmail) return Response.json({ ok: true, found: false });
  return Response.json({ ok: true, found: true,
    current: String(doc.internalEmail).trim().toLowerCase()
      === String(caller.email).trim().toLowerCase() });
}


// ---- Manager-triggered syncs (audit group 1, item 6) ----
// Login-index and substitute-access writes are admin-only in the
// rules, so a manager's assignment/substitute change used to leave
// both stale until the admin next opened the LMS. These endpoints
// let an approved-device manager (or the admin) ask the worker to
// recompute them server-side from the real records with the service
// account. The manager never writes the index/access fields
// directly, so he cannot grant himself or anyone else scope.
function toFsValue(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') {
    return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  }
  if (Array.isArray(v)) return { arrayValue: { values: v.map(toFsValue) } };
  if (typeof v === 'object') {
    const fields = {};
    Object.keys(v).forEach(k => { if (v[k] !== undefined) fields[k] = toFsValue(v[k]); });
    return { mapValue: { fields } };
  }
  return { stringValue: String(v) };
}
async function firestorePatchDoc(idToken, collection, docId, data, maskKeys) {
  const fields = {};
  Object.keys(data).forEach(k => { if (data[k] !== undefined) fields[k] = toFsValue(data[k]); });
  let url = 'https://firestore.googleapis.com/v1/projects/' + FIREBASE_PROJECT
    + '/databases/(default)/documents/' + encodeURIComponent(collection)
    + '/' + encodeURIComponent(docId);
  if (maskKeys && maskKeys.length) {
    url += '?' + maskKeys.map(k => 'updateMask.fieldPaths=' + encodeURIComponent(k)).join('&');
  }
  const res = await fetch(url, {
    method: 'PATCH',
    headers: { Authorization: 'Bearer ' + idToken, 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields })
  });
  return res.ok;
}
const syncRateBuckets = new Map();
function syncRateAllowed(key) {
  const now = Date.now();
  if (syncRateBuckets.size > 500) {
    for (const [k, v] of syncRateBuckets) if (now - v.start > 120000) syncRateBuckets.delete(k);
  }
  let bucket = syncRateBuckets.get(key);
  if (!bucket || now - bucket.start >= 60000) {
    bucket = { start: now, count: 0 };
    syncRateBuckets.set(key, bucket);
  }
  bucket.count++;
  return bucket.count <= 12;
}
async function authorizeSyncCaller(request, env, allowTeacher) {
  const auth = request.headers.get('Authorization') || '';
  const idToken = auth.replace(/^Bearer\s+/i, '');
  const caller = await verifyFirebaseToken(idToken);
  if (!caller) return null;
  const sender = await resolveCallerRole(caller, idToken, env);
  // Final group 3: a teacher may trigger ONLY the substitute-access
  // recompute (allowTeacher), so a cover window opens/closes on
  // time without waiting for admin/manager. The worker recomputes
  // from the real records, so the caller grants themselves nothing.
  if (!sender || (sender.role !== 'manager' && sender.role !== 'admin'
      && !(allowTeacher && sender.role === 'teacher'))) return null;
  let body = {};
  try { body = await request.json(); } catch (e) {}
  if (sender.role === 'admin') return { sender, caller, body };
  // Manager: the calling device must be an approved device for his
  // teacher record, bound to this auth account — the same proof the
  // rules demand on staff writes.
  const saToken = await serviceAccountToken(env).catch(() => '');
  if (!saToken || !sender.teacherId || !body.deviceHash) return null;
  const dev = await firestoreGetDoc(saToken, 'loginDevices',
    String(sender.teacherId) + '__' + String(body.deviceHash)).catch(() => null);
  if (!dev || dev.status !== 'approved') return null;
  if (dev.authUid && String(dev.authUid) !== String(caller.sub)) return null;
  return { sender, caller, body };
}
function indexNotificationKeys(entry) {
  const keys = [];
  const add = (role, id) => {
    const k = role + ':' + (String(id || '').trim() || '*');
    if (!keys.includes(k)) keys.push(k);
  };
  const addOwn = (role, id) => { if (String(id || '').trim()) add(role, id); };
  if (entry.role === 'teacher') addOwn('teacher', entry.teacherId);
  else if (entry.role === 'manager') {
    addOwn('manager', entry.managerId); add('manager', '');
    addOwn('teacher', entry.teacherId); addOwn('teacher', entry.managerId);
  } else if (entry.role === 'parent') {
    (entry.familyTags && entry.familyTags.length ? entry.familyTags : [entry.familyTag])
      .forEach(tag => addOwn('parent', tag));
  } else if (entry.role === 'student') addOwn('student', entry.studentId);
  return keys;
}
function studentTeacherIdsWorker(student, managerTeacherById) {
  const ids = [];
  const add = (v) => {
    let t = String(v || '').trim();
    if (t && managerTeacherById[t]) t = managerTeacherById[t];
    if (t && !ids.includes(t)) ids.push(t);
  };
  add(student.teacherId);
  (Array.isArray(student.teacherIds) ? student.teacherIds : []).forEach(add);
  const sched = student.weeklySchedule || {};
  Object.keys(sched).forEach(day => {
    const d = sched[day] || {};
    add(d.teacherId);
    (Array.isArray(d.extraSlots) ? d.extraSlots : []).forEach(x => add(x && x.teacherId));
  });
  return ids;
}
function buildLoginIndexEntries(students, teachers, managers, loginDevices) {
  const managerByTeacher = {};
  const managerTeacherById = {};
  (managers || []).forEach(m => {
    if (m.teacherRecordId) {
      managerByTeacher[String(m.teacherRecordId)] = m;
      managerTeacherById[String(m.id)] = String(m.teacherRecordId);
    }
  });
  const studentsByTeacher = {};
  (students || []).forEach(st => {
    studentTeacherIdsWorker(st, managerTeacherById).forEach(tid => {
      (studentsByTeacher[tid] = studentsByTeacher[tid] || []).push(String(st.id));
    });
  });
  const approvedDevicesByTeacher = {};
  (loginDevices || []).forEach(d => {
    if (!d || d.status !== 'approved' || !d.deviceHash) return;
    const key = String(d.accountKey || d.teacherId || '');
    if (key) (approvedDevicesByTeacher[key] = approvedDevicesByTeacher[key] || [])
      .push(String(d.deviceHash));
  });
  const inactive = (r) => r.inactive === true || /^inactive$/i.test(String(r.status || ''));
  const entries = [];
  (managers || []).forEach(m => {
    const email = String(m.academyInternalEmail || m.academyLoginEmail || m.email || '').trim().toLowerCase();
    if (!email) return;
    const tid = String(m.teacherRecordId || m.id || '');
    entries.push({ email, role: 'manager', managerId: String(m.id || ''), teacherId: tid,
      studentId: '', familyTag: '', familyTags: [], familyTagsLower: [],
      loginId: String(m.academyLoginEmail || m.email || ''), active: !inactive(m),
      studentIds: studentsByTeacher[tid] || [], teacherIds: [tid].filter(Boolean),
      approvedDeviceHashes: approvedDevicesByTeacher[tid] || [] });
  });
  (teachers || []).forEach(t => {
    if (managerByTeacher[String(t.id)]) return;
    const email = String(t.academyInternalEmail || t.academyLoginEmail || t.email || '').trim().toLowerCase();
    if (!email || !email.endsWith('@quranicskills.com')) return;
    entries.push({ email, role: 'teacher', teacherId: String(t.id || ''), managerId: '',
      studentId: '', familyTag: '', familyTags: [], familyTagsLower: [],
      loginId: String(t.academyLoginEmail || t.email || ''), active: !inactive(t),
      studentIds: studentsByTeacher[String(t.id || '')] || [],
      teacherIds: [String(t.id || '')].filter(Boolean),
      approvedDeviceHashes: approvedDevicesByTeacher[String(t.id || '')] || [] });
  });
  const parentMap = {};
  (students || []).forEach(st => {
    const isInactiveStudent = String(st.academicStatus || '') === 'Inactive';
    const login = String(st.loginEmail || '').trim().toLowerCase();
    if (login) entries.push({ email: login, role: 'student', studentId: String(st.id || ''),
      teacherId: '', managerId: '', familyTag: String(st.familyTag || st.familyId || ''),
      familyTags: [String(st.familyTag || st.familyId || '')].filter(Boolean),
      familyTagsLower: [String(st.familyTag || st.familyId || '').toLowerCase()].filter(Boolean),
      loginId: login, active: !isInactiveStudent, studentIds: [String(st.id || '')],
      teacherIds: studentTeacherIdsWorker(st, managerTeacherById),
      course: String(st.course || '') });
    const parent = String(st.parentLoginEmail || '').trim().toLowerCase();
    if (parent) {
      const rec = parentMap[parent] || (parentMap[parent] = {
        familyTags: [], studentIds: [], teacherIds: [], anyActive: false });
      // One parent email on two families: BOTH family tags ride the
      // entry, so neither family's scope is silently dropped or
      // merged into the other (audit group 1).
      const tag = String(st.familyTag || st.familyId || '');
      if (tag && !rec.familyTags.includes(tag)) rec.familyTags.push(tag);
      if (!rec.studentIds.includes(String(st.id || ''))) rec.studentIds.push(String(st.id || ''));
      studentTeacherIdsWorker(st, managerTeacherById).forEach(tid => {
        if (!rec.teacherIds.includes(tid)) rec.teacherIds.push(tid);
      });
      if (!isInactiveStudent) rec.anyActive = true;
    }
  });
  Object.keys(parentMap).forEach(parent => {
    const rec = parentMap[parent];
    entries.push({ email: parent, role: 'parent', studentId: '', teacherId: '', managerId: '',
      familyTag: rec.familyTags[0] || '', familyTags: rec.familyTags,
      familyTagsLower: rec.familyTags.map(t => t.toLowerCase()),
      loginId: parent, active: rec.anyActive, studentIds: rec.studentIds,
      teacherIds: rec.teacherIds });
  });
  // One email can appear twice (e.g. a student login that is also
  // the parent login): keep only the LAST entry (parent, pushed
  // after student) so parallel writes can never race two roles
  // onto the same loginIndex doc (audit group 1).
  const byEmail = new Map();
  entries.forEach(e => byEmail.set(e.email, e));
  const deduped = Array.from(byEmail.values());
  deduped.forEach(e => { e.notificationKeys = indexNotificationKeys(e); });
  return deduped;
}
async function handleLoginIndexSync(request, env) {
  const authz = await authorizeSyncCaller(request, env);
  if (!authz) return Response.json({ ok: false, error: 'forbidden' }, { status: 403 });
  if (!syncRateAllowed('index|' + authz.sender.email)) {
    return Response.json({ ok: true, rateLimited: true });
  }
  const saToken = await serviceAccountToken(env).catch(() => '');
  if (!saToken) return Response.json({ ok: false, error: 'service account not configured' }, { status: 503 });
  const [students, teachers, managers, devices] = await Promise.all([
    listCollection(saToken, 'students', 4),
    listCollection(saToken, 'teachers', 2),
    listCollection(saToken, 'managers', 2),
    listCollection(saToken, 'loginDevices', 4)
  ]);
  if (!students.length || !teachers.length) {
    return Response.json({ ok: false, error: 'records not loaded' }, { status: 502 });
  }
  const entries = buildLoginIndexEntries(students, teachers, managers, devices);
  let written = 0;
  for (let i = 0; i < entries.length; i += 20) {
    const results = await Promise.all(entries.slice(i, i + 20).map(e =>
      firestorePatchDoc(saToken, 'settings', 'loginIndex_' + e.email,
        Object.assign({}, e, { updatedAt: new Date().toISOString() }))));
    written += results.filter(Boolean).length;
  }
  // Prune stale entries too (deleted record / renamed login): the
  // manager-triggered sync must not leave a removed account's
  // rules access alive until the admin next opens the LMS (audit
  // group 1). Safety floor: never prune against a partial load.
  let pruned = 0;
  if (entries.length >= 5 && written >= entries.length) {
    const live = new Set(entries.map(e => 'loginIndex_' + e.email));
    const settings = await listCollection(saToken, 'settings', 4).catch(() => []);
    const stale = settings.map(d => String(d._id || ''))
      .filter(id => id.indexOf('loginIndex_') === 0 && !live.has(id));
    for (let i = 0; i < stale.length; i += 20) {
      const results = await Promise.all(stale.slice(i, i + 20).map(async id => {
        try {
          const res = await fetch('https://firestore.googleapis.com/v1/projects/'
            + FIREBASE_PROJECT + '/databases/(default)/documents/settings/'
            + encodeURIComponent(id),
            { method: 'DELETE', headers: { Authorization: 'Bearer ' + saToken } });
          return res.ok;
        } catch (e) { return false; }
      }));
      pruned += results.filter(Boolean).length;
    }
  }
  return Response.json({ ok: true, entries: entries.length, written, pruned });
}
function pktTodayIso() {
  return new Date(Date.now() + 5 * 3600000).toISOString().slice(0, 10);
}
function subEffectiveDate(sub, overrides) {
  // A cover follows its class when the class moves (final group 3:
  // the worker used to miss the moved-forward override, so access
  // was pruned before the moved class ever happened), and returns
  // with the class when the move is cancelled.
  const moved = (overrides || []).find(ov => ov && ov.status === 'active'
    && String(ov.studentId) === String(sub.studentId)
    && String(ov.originalDate) === String(sub.date)
    && Number(ov.originalPktStart) === Number(sub.originalPktStart));
  if (moved) return String(moved.newDate || '');
  const returned = (overrides || []).find(ov => ov && ov.status === 'cancelled'
    && String(ov.studentId) === String(sub.studentId)
    && String(ov.newDate) === String(sub.date)
    && Number(ov.newPktStart) === Number(sub.originalPktStart));
  return returned ? String(returned.originalDate || '') : String(sub.date || '');
}
function subAccessWindowMs(effectiveDate) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(effectiveDate || ''))) return null;
  const dayMs = Date.parse(effectiveDate + 'T00:00:00Z') - 5 * 3600000;
  return { from: dayMs - 86400000, until: dayMs + 2 * 86400000 };
}
function isoAddDays(iso, days) {
  const d = new Date(Date.parse(String(iso) + 'T12:00:00Z') + days * 86400000);
  return d.toISOString().slice(0, 10);
}
// Wanted substitute access per student for one PKT today: only
// covers inside their window (day before .. day after the class).
function wantedSubstituteAccess(substitutions, overrides, managerTeacherById, today) {
  const wantedByStudent = {};
  (substitutions || []).forEach(sub => {
    if (!sub || sub.status !== 'active' || !sub.studentId) return;
    const eff = subEffectiveDate(sub, overrides);
    const win = subAccessWindowMs(eff);
    if (!win) return;
    if (today < isoAddDays(eff, -1) || today > isoAddDays(eff, 1)) return;
    let tid = String(sub.substituteTeacherId || '').trim();
    if (managerTeacherById && managerTeacherById[tid]) tid = managerTeacherById[tid];
    if (!tid) return;
    const entry = wantedByStudent[String(sub.studentId)]
      || (wantedByStudent[String(sub.studentId)] = {});
    const cur = entry[tid] || { from: Infinity, until: 0 };
    cur.from = Math.min(cur.from, win.from);
    cur.until = Math.max(cur.until, win.until);
    entry[tid] = cur;
  });
  return wantedByStudent;
}
async function handleSubstituteAccessSync(request, env) {
  const authz = await authorizeSyncCaller(request, env, true);
  if (!authz) return Response.json({ ok: false, error: 'forbidden' }, { status: 403 });
  if (!syncRateAllowed('sub|' + authz.sender.email)) {
    return Response.json({ ok: true, rateLimited: true });
  }
  const saToken = await serviceAccountToken(env).catch(() => '');
  if (!saToken) return Response.json({ ok: false, error: 'service account not configured' }, { status: 503 });
  const [students, managers, substitutions, overrides] = await Promise.all([
    listCollection(saToken, 'students', 4),
    listCollection(saToken, 'managers', 2),
    listCollection(saToken, 'substitutions', 4),
    listCollection(saToken, 'schedule_overrides', 4)
  ]);
  const managerTeacherById = {};
  (managers || []).forEach(m => {
    if (m.teacherRecordId) managerTeacherById[String(m.id)] = String(m.teacherRecordId);
  });
  const today = pktTodayIso();
  const wantedByStudent = wantedSubstituteAccess(
    substitutions, overrides, managerTeacherById, today);
  let written = 0;
  const jobs = [];
  (students || []).forEach(st => {
    const wantedMap = wantedByStudent[String(st.id)] || {};
    const wanted = Object.keys(wantedMap).sort();
    const accessFrom = {};
    const accessUntil = {};
    wanted.forEach(tid => {
      accessFrom[tid] = wantedMap[tid].from;
      accessUntil[tid] = wantedMap[tid].until;
    });
    const have = (Array.isArray(st.substituteTeacherIds)
      ? st.substituteTeacherIds.map(String) : []).slice().sort();
    if (JSON.stringify(wanted) === JSON.stringify(have)
        && JSON.stringify(st.substituteAccessUntil || {}) === JSON.stringify(accessUntil)
        && JSON.stringify(st.substituteAccessFrom || {}) === JSON.stringify(accessFrom)) return;
    jobs.push(firestorePatchDoc(saToken, 'students', String(st.id),
      { substituteTeacherIds: wanted,
        substituteAccessFrom: accessFrom,
        substituteAccessUntil: accessUntil },
      ['substituteTeacherIds', 'substituteAccessFrom', 'substituteAccessUntil'])
      .then(ok => { if (ok) written++; }));
  });
  // Stamp moved-class overrides for their substitute, so the cover
  // class reaches the substitute's scoped queries (final group 3).
  (overrides || []).forEach(ov => {
    if (!ov || !ov.id || !ov.studentId) return;
    const subs = (substitutions || []).filter(sub => sub && sub.status === 'active'
      && String(sub.studentId) === String(ov.studentId)
      && ((String(ov.originalDate) === String(sub.date)
            && Number(ov.originalPktStart) === Number(sub.originalPktStart))
          || (String(ov.newDate) === String(sub.date)
            && Number(ov.newPktStart) === Number(sub.originalPktStart))));
    const want = [...new Set(subs.map(sub => {
      let tid = String(sub.substituteTeacherId || '').trim();
      if (managerTeacherById[tid]) tid = managerTeacherById[tid];
      return tid;
    }).filter(Boolean))].sort();
    const have = (Array.isArray(ov.substituteTeacherIds)
      ? ov.substituteTeacherIds.map(String) : []).slice().sort();
    if (JSON.stringify(want) === JSON.stringify(have)) return;
    jobs.push(firestorePatchDoc(saToken, 'schedule_overrides', String(ov.id),
      { substituteTeacherIds: want }, ['substituteTeacherIds'])
      .then(ok => { if (ok) written++; }));
  });
  await Promise.all(jobs);
  return Response.json({ ok: true, written });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/push-send' && request.method === 'POST') {
      return handlePushSend(request, env);
    }
    if (url.pathname === '/api/admin-create-login' && request.method === 'POST') {
      return handleAdminCreateLogin(request, env);
    }
    if (url.pathname === '/api/panel-login-verify' && request.method === 'POST') {
      return handlePanelLoginVerify(request, env);
    }
    if (url.pathname === '/api/panel-login-status' && request.method === 'POST') {
      return handlePanelLoginStatus(request, env);
    }
    if (url.pathname === '/api/login-index-sync' && request.method === 'POST') {
      return handleLoginIndexSync(request, env);
    }
    if (url.pathname === '/api/substitute-access-sync' && request.method === 'POST') {
      return handleSubstituteAccessSync(request, env);
    }
    if (url.pathname === '/api/push-health') {
      return Response.json({ ok: true, configured: !!(env.VAPID_PRIVATE_KEY && env.VAPID_PUBLIC_KEY), serviceAccount: !!env.FIREBASE_SERVICE_ACCOUNT, adminCreateLogin: !!env.FIREBASE_SERVICE_ACCOUNT, panelLoginVerify: !!env.FIREBASE_SERVICE_ACCOUNT });
    }
    // Source/config files are never served (audit group 1): the
    // unminified sources, Firestore rules/indexes, this worker's
    // own code, wrangler config, setup notes and the unused Mushaf
    // base64 parts all sit in the assets directory, so without this
    // guard anyone could download them. .assetsignore keeps them
    // out of the upload; this guard holds even if an old asset
    // copy is still deployed.
    let assetPath = url.pathname.replace(/\\/g, '/');
    for (let i = 0; i < 3; i++) {
      try { const d = decodeURIComponent(assetPath); if (d === assetPath) break; assetPath = d; }
      catch (e) { break; }
    }
    assetPath = assetPath.toLowerCase().replace(/\/+$/, '');
    if (assetPath.endsWith('.src.js') || assetPath.endsWith('.md')
        || assetPath.endsWith('.rules') || assetPath.includes('.b64.part')
        || ['/firestore.indexes.json', '/push-worker.js', '/wrangler.jsonc',
            '/wrangler.toml', '/.assetsignore', '/firebase.json', '/.firebaserc']
           .includes(assetPath)
        || assetPath.startsWith('/.git/')) {
      return new Response('Not found', { status: 404 });
    }
    // Everything else is the LMS itself (static files).
    if (env.ASSETS) return env.ASSETS.fetch(request);
    return new Response('Not found', { status: 404 });
  }
};

// Exported for the local harness only; not reachable over HTTP.
export const _test = { encryptPayload, vapidAuthorization, subscriptionMatchesAudience, verifyFirebaseToken, b64urlToBytes, bytesToB64url, audienceAllowedForRole, safeNotificationUrl, resolveCallerRole, isAllowedPushEndpoint, badgeCountForSubscription, unreadNoticeCountForSubscription, recipientKeysForSub, listSystemNotifications, adminLoginBadgeCount, noticeReadDocIdsForSub, pushTitleAllowed, pushRateAllowed, panelVerifyRateAllowed, bindSubscriptionsToLoginIndex, buildLoginIndexEntries, indexNotificationKeys, subEffectiveDate, subAccessWindowMs, wantedSubstituteAccess };
