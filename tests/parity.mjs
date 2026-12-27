// Sends the same requests to the original Nara and to the example application, and prints where the answers differ.
// Usage: node tests/parity.mjs <original-url> <blood-url>
import { deflateSync, crc32 } from 'node:zlib';

const [original, blood] = process.argv.slice(2);
if (!original || !blood) throw new Error('Usage: node tests/parity.mjs <original-url> <blood-url>');

class Browser {
  constructor(base) { this.base = base; this.jar = new Map(); }
  async send(method, path, { body, form, raw, csrf = true, headers = {} } = {}) {
    const h = { ...headers };
    if (this.jar.size) h.cookie = [...this.jar].map(([k, v]) => `${k}=${v}`).join('; ');
    if (csrf && this.jar.has('csrf_token')) h['x-csrf-token'] = this.jar.get('csrf_token');
    if (body !== undefined) h['content-type'] = 'application/json';
    const res = await fetch(this.base + path, { method, headers: h, body: form ?? raw ?? (body === undefined ? undefined : JSON.stringify(body)), redirect: 'manual' });
    for (const line of res.headers.getSetCookie()) {
      const [pair, ...attributes] = line.split(';');
      const at = pair.indexOf('=');
      const name = pair.slice(0, at);
      if (attributes.some((a) => a.trim().toLowerCase() === 'max-age=0') || pair.length === at + 1) this.jar.delete(name);
      else this.jar.set(name, pair.slice(at + 1));
    }
    const text = await res.text();
    let data = text;
    try { data = JSON.parse(text); } catch {}
    return { status: res.status, headers: res.headers, data };
  }
}

function plain(value) {
  // Events of the same millisecond come in any order.
  if (Array.isArray(value)) return value[0]?.occurredAt ? value.map(plain).sort((x, y) => JSON.stringify(x).localeCompare(JSON.stringify(y))) : value.map(plain);
  if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map((k) => [k, plain(value[k])]));
  if (typeof value === 'number' && value > 1.5e12) return '<time>';
  if (typeof value !== 'string') return value;
  return value
    .replaceAll('nara', 'venra').replaceAll('Nara', 'Venra') // the two go by different names
    .replace('::ffff:127.0.0.1', '127.0.0.1') // Node listens on IPv6 as well
    .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, '<uuid>')
    .replace(/^[0-9a-f]{32,64}$/, '<hex>')
    .replace(/^[A-Z2-7]{32}$/, '<secret>')
    .replace(/secret=[A-Z2-7]+/, 'secret=<secret>')
    .replace(/^[a-z0-9]{4,5}(-[a-z0-9]{4,5})+$/i, '<code>');
}

/** Where two values part, as `path: original -> blood` lines. */
function gapsIn(x, y, path = '') {
  if (JSON.stringify(x) === JSON.stringify(y)) return [];
  if (x && y && typeof x === 'object' && typeof y === 'object') return [...new Set([...Object.keys(x), ...Object.keys(y)])].flatMap((k) => gapsIn(x[k], y[k], `${path}.${k}`));
  return [`${path || 'value'}: ${JSON.stringify(x)?.slice(0, 200)} -> ${JSON.stringify(y)?.slice(0, 200)}`];
}

const HEADERS = ['content-security-policy', 'x-frame-options', 'x-content-type-options', 'referrer-policy', 'permissions-policy',
  'x-xss-protection', 'cache-control', 'x-ratelimit-limit', 'x-ratelimit-remaining', 'retry-after', 'strict-transport-security'];

// Nara keeps everyone signed in for 60 days; how long Venra does is tested in remember_tests.blood.
function cookieShape(res) {
  return res.headers.getSetCookie().map((line) => (/max-age=0/i.test(line) ? `${line.split('=')[0]}=removed` : line)).map((line) => line.split('; ').map((part, i) => (i === 0 ? part.split('=')[0] : part)).filter((p) => !p.startsWith('Expires') && !(line.startsWith('auth_id=') && p.startsWith('Max-Age'))).sort().join('; ')).sort();
}

const a = new Map(); // named browsers of the original
const b = new Map();
const pick = (map, base, name) => map.get(name) ?? map.set(name, new Browser(base)).get(name);
let checked = 0;
let different = 0;

/** `make` builds the request options from what that side answered before, so ids can differ. */
async function step(label, who, method, path, make = () => ({}), ignore = []) {
  const run = async (map, base, memory) => {
    const options = make(memory) ?? {};
    const target = typeof path === 'function' ? path(memory) : path;
    return pick(map, base, who).send(method, target, options);
  };
  const [left, right] = await Promise.all([run(a, original, memoryA), run(b, blood, memoryB)]);
  const shape = (r) => ({
    status: r.status,
    body: plain(r.data),
    type: (r.headers.get('content-type') ?? '').split(';')[0].toLowerCase(),
    cookies: cookieShape(r),
    ...Object.fromEntries(HEADERS.map((h) => [h, r.headers.get(h)])),
  });
  const x = shape(left);
  const y = shape(right);
  // Nara has no links for forgotten passwords, so its activity log does not know this action.
  const actions = y.body?.data?.actions;
  if (Array.isArray(actions)) y.body.data.actions = actions.filter(({ action }) => action !== 'auth.password-reset');
  checked += 1;
  const gaps = Object.keys(x).filter((k) => !ignore.includes(k) && JSON.stringify(x[k]) !== JSON.stringify(y[k]));
  if (gaps.length) {
    different += 1;
    console.log(`DIFFERENT  ${label}`);
    for (const k of gaps) for (const line of gapsIn(x[k], y[k], k).slice(0, 8)) console.log(`   ${line}`);
  }
  return [left, right];
}
const memoryA = { adminRole: 'nara-role-admin' };
const memoryB = { adminRole: 'venra-role-admin' };
const keep = (pair, name, read) => { memoryA[name] = read(pair[0].data); memoryB[name] = read(pair[1].data); };

function png(w, h, alpha) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) raw.set([x % 256, y % 256, 120, alpha ? 128 : 255], y * (w * 4 + 1) + 1 + x * 4);
  const chunk = (type, data) => {
    const out = Buffer.alloc(12 + data.length);
    out.writeUInt32BE(data.length, 0); out.write(type, 4, 'latin1'); data.copy(out, 8);
    out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
    return out;
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head.set([8, 6, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
const picture = (bytes, type = 'image/png', field = 'file') => () => {
  const form = new FormData();
  form.set(field, new Blob([bytes], { type }), 'me.png');
  return { form };
};
const send_guess = (i) => () => (i ? { body: { email: 'guess@venra.local', password: `guess${i}` } } : {});
const send = (body) => () => ({ body });

// Public surface. Pages differ by design, so only the API is compared.
for (const path of ['/health', '/ready', '/api/nope']) await step(`GET ${path}`, 'visitor', 'GET', path, undefined, ['body']);
// The server under Venra turns these away itself, with 400 instead of 404.
for (const path of ['/..%2fetc/passwd', '/%zz']) {
  const status = (await fetch(blood + path)).status;
  if (status !== 400) { different += 1; console.log(`DIFFERENT  GET ${path} answered ${status}`); }
}
await step('POST /health', 'visitor', 'POST', '/health');
await step('csrf', 'visitor', 'GET', '/api/auth/csrf');
await step('me without session', 'visitor', 'GET', '/api/auth/me');
await step('login without csrf', 'visitor', 'POST', '/api/auth/login', () => ({ body: {}, csrf: false }));
for (const [name, body] of [['empty', {}], ['nulls', { email: null, password: null }], ['numbers', { email: 1, password: 2 }], ['bad email', { email: 'x', password: 'y' }], ['list', []], ['text', 'x'], ['unknown', { email: 'nobody@venra.local', password: 'whatever1' }], ['wrong', { email: 'admin@venra.local', password: 'wrong' }]]) await step(`login ${name}`, 'visitor', 'POST', '/api/auth/login', send(body));
await step('login broken json', 'visitor', 'POST', '/api/auth/login', () => ({ raw: '{oops', headers: { 'content-type': 'application/json' } }));
await step('body too large', 'visitor', 'POST', '/api/auth/login', () => ({ raw: 'x'.repeat(1_100_000), headers: { 'content-type': 'application/json' } }));
for (const [m, p] of [['GET', '/api/users'], ['GET', '/api/roles'], ['GET', '/api/activity'], ['GET', '/api/events'], ['POST', '/api/users'], ['DELETE', '/api/users'], ['PUT', '/api/users/x'], ['POST', '/api/assets/avatar'], ['GET', '/api/assets/avatar/x.png'], ['GET', '/api/assets/avatar/abc.webp'], ['POST', '/api/nope'], ['GET', '/api/auth/sessions'], ['PATCH', '/api/auth/me']]) await step(`${m} ${p} signed out`, 'visitor', m, p);

// Registration
await step('register', 'newcomer', 'GET', '/api/auth/csrf');
for (const body of [{}, { name: 'A', email: 'a', password: 'a' }, { name: 'Cici', email: 'admin@venra.local', password: 'passcici123' }, { name: 'Cici', email: 'Cici@venra.local', password: 'passcici123' }]) await step(`register ${JSON.stringify(body)}`, 'newcomer', 'POST', '/api/auth/register', send(body));
await step('registered me', 'newcomer', 'GET', '/api/auth/me');
await step('registered users', 'newcomer', 'GET', '/api/users');

// First sign-in and the forced password change
await step('admin login', 'admin', 'GET', '/api/auth/csrf');
await step('admin login', 'admin', 'POST', '/api/auth/login', send({ email: ' Admin@Venra.local ', password: 'admin12345' }));
await step('me before change', 'admin', 'GET', '/api/auth/me');
await step('gated', 'admin', 'GET', '/api/users');
for (const body of [{}, { current_password: 'x', new_password: 'short' }, { current_password: 'wrong', new_password: 'longenough1' }, { current_password: 'admin12345', new_password: 'rahasia123' }]) await step(`change password ${JSON.stringify(body)}`, 'admin', 'POST', '/api/auth/change-password', send(body));
keep(await step('me', 'admin', 'GET', '/api/auth/me'), 'admin', (d) => d.data.user.id);
await step('sessions', 'admin', 'GET', '/api/auth/sessions');

// Roles
await step('roles', 'admin', 'GET', '/api/roles');
await step('permissions', 'admin', 'GET', '/api/roles/permissions');
for (const body of [{}, { name: 'x', slug: 'Bad Slug', permissions: ['', 1] }, { name: 'Editor', slug: 'editor', permissions: ['nope.view'] }, { name: 'Clash', slug: 'admin', permissions: [] }]) await step(`create role ${JSON.stringify(body)}`, 'admin', 'POST', '/api/roles', send(body));
keep(await step('create role', 'admin', 'POST', '/api/roles', send({ name: 'Editor', slug: 'editor', description: 'Edits', permissions: ['users.view', 'users.edit', 'users.reset-password'] })), 'role', (d) => d.data.role.id);
await step('update role', 'admin', 'PUT', (m) => `/api/roles/${m.role}`, send({ name: 'Editors', slug: 'editor', description: null, revision: 1 }));
await step('stale role', 'admin', 'PUT', (m) => `/api/roles/${m.role}`, send({ name: 'Old', slug: 'editor', revision: 1 }));
await step('role without fields', 'admin', 'PUT', (m) => `/api/roles/${m.role}`, send({ revision: 2 }));
await step('missing role', 'admin', 'PUT', '/api/roles/nope', send({ name: 'Old name', slug: 'editor', revision: 1 }));
await step('edit role', 'admin', 'PUT', (m) => `/api/roles/${m.role}/editing`);
await step('editing roles', 'admin', 'GET', '/api/roles/editing', undefined, ['body']);
await step('stop edit role', 'admin', 'DELETE', (m) => `/api/roles/${m.role}/editing`);

// Users
for (const body of [{}, { name: 'x', email: 'bad', password: 'short', roles: 'no' }, { name: 'Ayu\u0007', email: 'ayu@venra.local', password: 'p'.repeat(101), roles: ['', 3] }, { name: 'Ayu', email: 'ayu@venra.local', password: 'passayu123', roles: ['nope'] }, { name: 'Dupe', email: 'ADMIN@venra.local', password: 'passayu123' }]) await step(`create user ${JSON.stringify(body).slice(0, 90)}`, 'admin', 'POST', '/api/users', send(body));
keep(await step('create user', 'admin', 'POST', '/api/users', send({ name: ' Ayu Lestari ', email: 'Ayu@Venra.local', password: 'passayu123', roles: ['editor', 'editor'] })), 'ayu', (d) => d.data.user.id);
keep(await step('create user without role', 'admin', 'POST', '/api/users', send({ name: 'Budi 100%', email: 'budi@venra.local', password: 'passbudi123' })), 'budi', (d) => d.data.user.id);
for (const q of ['', '?page=0&limit=1000', '?page=abc&limit=2x', '?page=-3', '?limit=1&page=2', '?search=AYU', '?search=100%25', '?search=_', '?search=', '?page=99999999999']) await step(`users ${q}`, 'admin', 'GET', `/api/users${q}`);
for (const body of [{}, { revision: 0 }, { revision: 1.5, name: 'Ab' }, { revision: '1', name: 'Ab' }, { revision: 1 }, { revision: 1.5 }, { revision: '1' }, { revision: 0, name: 'x' }, { revision: 1, password: 5 }, { password: 5 }, { revision: 1, password: 'short' }, { revision: 1, password: 'longenough1' }, { revision: 1, password: '' }, { revision: 1, name: 'Stale' }, { revision: 2, roles: ['nope'] }, { revision: 2, email: 'admin@venra.local' }, { revision: 2, name: 'Ayu L', roles: ['editor'] }]) await step(`update user ${JSON.stringify(body)}`, 'admin', 'PUT', (m) => `/api/users/${m.ayu}`, send(body));
await step('demote self', 'admin', 'PUT', (m) => `/api/users/${m.admin}`, send({ revision: 1, roles: ['editor'] }));
await step('missing user', 'admin', 'PUT', '/api/users/nope', send({ revision: 1, name: 'Nobody' }));
await step('edit user', 'admin', 'PUT', (m) => `/api/users/${m.ayu}/editing`);
await step('edit missing user', 'admin', 'PUT', '/api/users/nope/editing');
await step('stop edit user', 'admin', 'DELETE', (m) => `/api/users/${m.ayu}/editing`);
await step('editing users', 'admin', 'GET', '/api/users/editing');
await step('reset own password', 'admin', 'POST', (m) => `/api/users/${m.admin}/reset-password`, send({ password: 'longenough1' }));
await step('reset short', 'admin', 'POST', (m) => `/api/users/${m.ayu}/reset-password`, send({ password: 'x' }));

// Someone with a limited role
await step('ayu', 'ayu', 'GET', '/api/auth/csrf');
await step('ayu login', 'ayu', 'POST', '/api/auth/login', send({ email: 'ayu@venra.local', password: 'passayu123' }));
await step('ayu me', 'ayu', 'GET', '/api/auth/me');
await step('ayu users', 'ayu', 'GET', '/api/users');
await step('ayu roles', 'ayu', 'GET', '/api/roles');
await step('ayu creates', 'ayu', 'POST', '/api/users', send({}));
await step('ayu edits admin', 'ayu', 'PUT', (m) => `/api/users/${m.admin}`, send({ revision: 1, name: 'Hacked' }));
await step('ayu resets admin', 'ayu', 'POST', (m) => `/api/users/${m.admin}/reset-password`, send({ password: 'longenough1' }));
await step('ayu changes budi email', 'ayu', 'PUT', (m) => `/api/users/${m.budi}`, send({ revision: 1, email: 'x@venra.local' }));
await step('ayu renames budi', 'ayu', 'PUT', (m) => `/api/users/${m.budi}`, send({ revision: 1, name: 'Budi Dua' }));
await step('ayu gives herself admin', 'ayu', 'PUT', (m) => `/api/users/${m.ayu}`, send({ revision: 9, roles: ['admin'] }));
await step('ayu profile', 'ayu', 'GET', '/api/users/me');
await step('ayu profile stale', 'ayu', 'PATCH', '/api/users/me', send({ revision: 1, name: 'Ayu', email: 'ayu@venra.local' }));
await step('ayu profile saved', 'ayu', 'PATCH', '/api/users/me', send({ revision: 3, name: 'Ayu', email: 'ayu@venra.local' }));
await step('ayu profile duplicate', 'ayu', 'PATCH', '/api/users/me', send({ revision: 4, name: 'Ayu', email: 'admin@venra.local' }));

// Avatars
await step('avatar without file', 'ayu', 'POST', '/api/assets/avatar', send({}));
await step('avatar wrong field', 'ayu', 'POST', '/api/assets/avatar', picture(png(8, 8), 'image/png', 'photo'));
await step('avatar wrong type', 'ayu', 'POST', '/api/assets/avatar', picture(Buffer.from('hello'), 'text/plain'));
await step('avatar fake png', 'ayu', 'POST', '/api/assets/avatar', picture(Buffer.from('hello'), 'image/png'));
await step('avatar broken png', 'ayu', 'POST', '/api/assets/avatar', picture(png(64, 64).subarray(0, 60), 'image/png'));
await step('avatar too large', 'ayu', 'POST', '/api/assets/avatar', picture(Buffer.alloc(5_300_000, 1), 'image/png'));
await step('avatar way too large', 'ayu', 'POST', '/api/assets/avatar', picture(Buffer.alloc(6_000_000, 1), 'image/png'));
const seePictures = ['body'];
keep(await step('avatar', 'ayu', 'POST', '/api/assets/avatar', picture(png(1600, 900, true)), seePictures), 'photo', (d) => d.data.url);
// The original drops its rate limit headers on this one response.
await step('avatar served', 'visitor', 'GET', (m) => m.photo, undefined, [...seePictures, 'x-ratelimit-limit', 'x-ratelimit-remaining']);
await step('avatar replaced', 'ayu', 'POST', '/api/assets/avatar', picture(png(200, 200, true)), seePictures);
await step('old avatar gone', 'visitor', 'GET', (m) => m.photo);

// Activity
await step('activity signed in without right', 'ayu', 'GET', '/api/activity');
for (const q of ['', '?limit=3&page=2', '?limit=0', '?limit=101', '?limit=x', '?page=1.5', '?page=', '?page=0', '?action=users.updated', '?action=nope', `?action=${'x'.repeat(121)}`, '?from=-1', '?to=1', '?from=1&to=9999999999999', '?limit=2e1', '?limit=%2010%20']) await step(`activity ${q.slice(0, 40)}`, 'admin', 'GET', `/api/activity${q}`);

// Two-factor
await step('two-factor status', 'ayu', 'GET', '/api/auth/two-factor');
await step('two-factor setup wrong', 'ayu', 'POST', '/api/auth/two-factor/setup', send({ password: 'wrong' }));
await step('two-factor setup', 'ayu', 'POST', '/api/auth/two-factor/setup', send({ password: 'passayu123' }), ['body']);
await step('two-factor enable wrong', 'ayu', 'POST', '/api/auth/two-factor/enable', send({ code: '000000' }));
await step('two-factor enable bad', 'ayu', 'POST', '/api/auth/two-factor/enable', send({ code: 'abc' }));
await step('challenge without login', 'visitor', 'POST', '/api/auth/two-factor/challenge', send({ code: '000000' }));
await step('disable when off', 'ayu', 'POST', '/api/auth/two-factor/disable', send({ password: 'passayu123' }));

// Sessions
await step('revoke unknown', 'ayu', 'DELETE', '/api/auth/sessions/nope');
await step('revoke others', 'ayu', 'POST', '/api/auth/sessions/revoke-others');
await step('reset password', 'admin', 'POST', (m) => `/api/users/${m.ayu}/reset-password`, send({ password: 'baru12345' }));
await step('ayu is out', 'ayu', 'GET', '/api/auth/me');
await step('ayu back', 'ayu', 'POST', '/api/auth/login', send({ email: 'ayu@venra.local', password: 'baru12345' }));
await step('ayu must change', 'ayu', 'GET', '/api/users/me');

// Deleting
for (const make of [() => ({}), () => ({ ids: [] }), () => ({ ids: ['x', 5] }), (m) => ({ ids: [m.admin] }), (m) => ({ ids: [m.ayu, m.budi] })]) await step(`delete users ${make({ admin: '<admin>', ayu: '<ayu>', budi: '<budi>' }).ids}`, 'admin', 'DELETE', '/api/users', (m) => ({ body: make(m) }));
await step('delete admin role', 'admin', 'DELETE', '/api/roles', (m) => ({ body: { ids: [m.adminRole] } }));
await step('delete role', 'admin', 'DELETE', '/api/roles', (m) => ({ body: { ids: [m.role] } }));
await step('deleted account', 'ayu', 'GET', '/api/auth/me');
await step('activity at the end', 'admin', 'GET', '/api/activity?limit=100');
await step('logout', 'admin', 'POST', '/api/auth/logout');
await step('me after logout', 'admin', 'GET', '/api/auth/me');

// Guessing passwords and flooding, with whatever limits the servers were started with
if (process.env.LIMITS) {
  for (let i = 0; i < 14; i++) await step(`guess ${i}`, 'guesser', i ? 'POST' : 'GET', i ? '/api/auth/login' : '/api/auth/csrf', send_guess(i), ['retry-after']);
}

console.log(`${checked} requests compared, ${different} different`);
process.exitCode = different ? 1 : 0;
