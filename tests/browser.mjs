// Drives headless Chrome through the example application. Usage: node browser.mjs <address> <folder for Chrome's profile>
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { delimiter, join } from 'node:path';
import assert from 'node:assert/strict';

const [base, profile] = process.argv.slice(2);
const names = [process.env.CHROME, 'google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser'].filter(Boolean);
const program = names.flatMap((name) => (name.includes('/') ? [name] : process.env.PATH.split(delimiter).map((folder) => join(folder, name)))).find(existsSync);
if (!program) throw new Error('Chrome was not found. Install it or name it in CHROME.');
const chrome = spawn(program, ['--headless=new', '--remote-debugging-port=0', '--no-first-run', '--no-sandbox', `--user-data-dir=${profile}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
process.on('exit', () => chrome.kill());
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const address = await new Promise((found, failed) => {
  let said = '';
  chrome.stderr.on('data', (piece) => {
    said += piece;
    const at = said.match(/ws:\/\/\S+/);
    if (at) found(at[0]);
  });
  chrome.on('exit', () => failed(new Error(`Chrome ended: ${said}`)));
});

/** What went wrong in a page without anyone asking. */
const faults = [];
async function connect(url) {
  const socket = new WebSocket(url);
  await new Promise((done) => { socket.onopen = done; });
  const waiting = new Map();
  let last = 0;
  const call = (method, params = {}) => new Promise((done, failed) => {
    waiting.set(++last, ({ result, error }) => (error ? failed(new Error(`${method}: ${error.message}`)) : done(result)));
    socket.send(JSON.stringify({ id: last, method, params }));
  });
  socket.onmessage = ({ data }) => {
    const { id, method, params, ...rest } = JSON.parse(data);
    if (id) waiting.get(id)(rest);
    else if (method === 'Page.javascriptDialogOpening') call('Page.handleJavaScriptDialog', { accept: true });
    else if (method === 'Runtime.exceptionThrown') faults.push(params.exceptionDetails.exception?.description ?? params.exceptionDetails.text);
  };
  return call;
}

const browser = await connect(address);
/** Someone with a browser of their own. */
async function visitor() {
  const { browserContextId } = await browser('Target.createBrowserContext');
  const { targetId } = await browser('Target.createTarget', { url: 'about:blank', browserContextId, width: 1280, height: 900 });
  const call = await connect(`ws://${new URL(address).host}/devtools/page/${targetId}`);
  await Promise.all([call('Page.enable'), call('Runtime.enable'), call('Emulation.setFocusEmulationEnabled', { enabled: true })]);
  const run = async (code) => {
    const { result, exceptionDetails } = await call('Runtime.evaluate', { expression: code, awaitPromise: true, returnByValue: true });
    if (exceptionDetails) throw new Error(`${code}\n${exceptionDetails.exception?.description}`);
    return result.value;
  };
  const until = async (code) => {
    for (let i = 0; i < 100; i++) {
      // A page on its way out cannot answer.
      if (await run(code).catch(() => false)) return;
      await wait(50);
    }
    throw new assert.AssertionError({ message: `Never came true: ${code}\n${await run('location.href + "\\n" + document.body.innerText')}` });
  };
  const press = async (key, code = key, text = undefined, modifiers = 0) => {
    const windowsVirtualKeyCode = { Enter: 13, Escape: 27, Tab: 9, Backspace: 8 }[key] ?? 0;
    await call('Input.dispatchKeyEvent', { type: 'keyDown', key, code, text, modifiers, windowsVirtualKeyCode });
    await call('Input.dispatchKeyEvent', { type: 'keyUp', key, code, modifiers, windowsVirtualKeyCode });
  };
  return {
    run, until, press,
    async open(path) {
      await run('window.leaving = true');
      await call('Page.navigate', { url: base + path });
      await until('!window.leaving && document.readyState === "complete"');
    },
    async type(selector, text) {
      await run(`(() => { const field = document.querySelector(${JSON.stringify(selector)}); field.focus(); field.select(); })()`);
      if (text) await call('Input.insertText', { text }); else await press('Backspace');
    },
    async click(selector) {
      const at = await run(`(() => { const it = document.querySelector(${JSON.stringify(selector)}); it.scrollIntoView({ block: 'center' }); const { x, y, width, height } = it.getBoundingClientRect(); return { x: x + width / 2, y: y + height / 2 }; })()`);
      for (const type of ['mousePressed', 'mouseReleased']) await call('Input.dispatchMouseEvent', { type, ...at, button: 'left', clickCount: 1 });
    },
    back: () => run('history.back()'),
    api: (method, path, body) => run(`fetch(${JSON.stringify(path)}, { method: ${JSON.stringify(method)}, headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': document.cookie.match(/csrf_token=([^;]*)/)?.[1] ?? '' }, body: ${JSON.stringify(JSON.stringify(body))} }).then(async (answer) => ({ status: answer.status, ...await answer.json() }))`),
    async signIn(email, password) {
      await this.open('/sign-in?next=/users');
      await this.type('[name=email]', email);
      await this.type('[name=password]', password);
      await this.press('Enter', 'Enter', '\r');
      await until('location.pathname === "/users"');
    },
  };
}

const tests = [];
const test = (name, body) => tests.push([name, body]);
/** Marks the document and an element, to see later whether they are still the same. */
const mark = (page, selector) => page.run(`window.kept = document.querySelector(${JSON.stringify(selector)})`);
const namesShown = (page) => page.run('[...document.querySelectorAll("#list tbody strong")].map((name) => name.textContent)');

const admin = await visitor();
const other = await visitor();
await admin.signIn('admin@venra.local', 'admin12345');
await other.signIn('admin@venra.local', 'admin12345');
const ids = {};
for (const name of ['Ayu', 'Bima', 'Citra', 'Dewi', 'Eka', 'Fajar']) {
  const { status, data } = await admin.api('POST', '/api/users', { name, email: `${name.toLowerCase()}@venra.local`, password: 'password1', roles: [] });
  assert.equal(status, 201, `${name} was not created`);
  ids[name] = data.user.id;
}
test('a search follows the typing, keeps the field and answers to the back button', async () => {
  await admin.open('/users?limit=5');
  await mark(admin, '#find input');
  await admin.type('#find input', 'cit');
  await admin.until('document.querySelectorAll("#list tbody tr").length === 1');
  assert.deepEqual(await namesShown(admin), ['Citra']);
  assert.ok(await admin.run('kept.isConnected && document.activeElement === kept && kept.value === "cit"'));
  assert.equal(await admin.run('new URLSearchParams(location.search).get("search")'), 'cit');
  await admin.type('#find input', '');
  await admin.until('document.querySelectorAll("#list tbody tr").length === 5');
  await admin.click('#list .pager a');
  await admin.until('document.querySelector("#list .pager").innerText.includes("Page 2")');
  assert.ok(await admin.run('kept.isConnected && !document.querySelector("[aria-busy]")'));
  await admin.back();
  await admin.until('document.querySelector("#list .pager").innerText.includes("Page 1")');
  assert.ok(await admin.run('kept.isConnected'));
});

test('an address reached without a page load opens the same page', async () => {
  await admin.open('/users?limit=5');
  await admin.type('#find input', 'bima');
  await admin.until('document.querySelectorAll("#list tbody tr").length === 1');
  await admin.run('window.leaving = true, location.reload()').catch(() => {});
  await admin.until('!window.leaving && document.readyState === "complete"');
  assert.deepEqual(await namesShown(admin), ['Bima']);
  assert.equal(await admin.run('document.querySelector("#find input").value'), 'bima');
});

test('an update touches only the rows that differ', async () => {
  await admin.open('/users?limit=50');
  await admin.run(`window.rows = Object.fromEntries([...document.querySelectorAll('#list tbody tr')].map((row) => [row.querySelector('strong').textContent, row])); rows.Eka.querySelector('a').focus()`);
  await other.open(`/users/${ids.Dewi}`);
  await other.type('#user [name=name]', 'Dewi Lestari');
  await other.press('Enter', 'Enter', '\r');
  await admin.until('document.querySelector("#list").innerText.includes("Dewi Lestari")');
  assert.equal((await other.api('DELETE', '/api/users', { ids: [ids.Fajar] })).status, 200);
  await admin.until('!document.querySelector("#list").innerText.includes("Fajar")');
  assert.ok(await admin.run(`['Ayu', 'Bima', 'Citra', 'Dewi', 'Eka'].every((name) => rows[name].isConnected) && !rows.Fajar.isConnected`));
  assert.ok(await admin.run(`document.activeElement === rows.Eka.querySelector('a')`));
});

test('two people edit one account', async () => {
  for (const page of [admin, other]) await page.open(`/users/${ids.Ayu}`);
  await mark(other, '#user [name=name]');
  await other.type('#user [name=name]', 'Ayu dari sana');
  await admin.type('#user [name=email]', 'ayu.baru@venra.local');
  await admin.press('Enter', 'Enter', '\r');
  await other.until('document.querySelector("#user [name=email]").value === "ayu.baru@venra.local"');
  assert.ok(await other.run('kept.isConnected && document.activeElement === kept && kept.value === "Ayu dari sana" && !document.querySelector("[data-conflict]")'));
  await admin.open(`/users/${ids.Ayu}`);
  await admin.type('#user [name=name]', 'Ayu dari sini');
  await admin.press('Enter', 'Enter', '\r');
  await other.until('document.querySelector("[data-conflict=name] strong")?.textContent === "Ayu dari sini"');
  await other.press('Enter', 'Enter', '\r');
  await other.until('document.querySelector("#user > [data-error]").textContent !== ""');
  assert.equal(await other.run('location.pathname'), `/users/${ids.Ayu}`);
  await other.click('[data-conflict] button');
  assert.equal(await other.run('kept.value'), 'Ayu dari sini');
  await other.type('#user [name=name]', 'Ayu akhirnya');
  await other.press('Enter', 'Enter', '\r');
  await other.until('location.pathname === "/users"');
  await other.until('document.querySelector("#list").innerText.includes("Ayu akhirnya")');
});

let failed = 0;
for (const [name, body] of tests) {
  try {
    await body();
    assert.deepEqual(faults.splice(0), [], 'The page had errors');
    console.log(`ok: ${name}`);
  } catch (error) {
    failed++;
    console.error(`FAILED: ${name}\n${error.stack}`);
  }
}
chrome.removeAllListeners('exit');
chrome.kill();
await new Promise((done) => chrome.on('exit', done));
process.exit(failed ? 1 : 0);
