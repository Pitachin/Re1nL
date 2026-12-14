import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import bcrypt from 'bcryptjs';
import { sandbox } from './preview.mjs';

test('Waline reader login and moderation against a fresh local D1', async t => {
  const { db, mf, mail, bindings } = await sandbox();
  t.after(() => mf.dispose());
  const path = '/Re1nL/posts/applied-combinatorics/';
  const legacy = 'Published before login was required.';
  const email = 'reader@example.test';
  const password = randomUUID();
  const hash = await bcrypt.hash(password, 5);
  await db.prepare("INSERT INTO wl_Comment (url, comment, nick) VALUES (?, ?, 'Previous reader')").bind(path, legacy).run();
  for (const type of ['administrator', 'guest']) {
    await db.prepare('INSERT INTO wl_Users (display_name,type,email,password) VALUES (?,?,?,?)')
      .bind(type, type, type + '@example.test', hash).run();
  }
  async function api(route, data, token, method = data ? 'POST' : 'GET') {
    const headers = { Origin: bindings.COMMENT_ORIGIN, 'Content-Type': 'application/json' };
    if (token) headers.Authorization = 'Bearer ' + token;
    const res = await mf.dispatchFetch(bindings.SERVER_URL + route, {
      method, headers, body: data && JSON.stringify(data), redirect: 'manual',
    });
    const json = await res.json();
    return { status: res.status, ...json };
  }
  const post = (comment, token, extra = {}) => api('/api/comment', { url: path, comment, ...extra }, token);
  const list = async token => (await api('/api/comment?path=' + encodeURIComponent(path), undefined, token)).data;
  const credentials = async type => (await api('/api/token', { email: type + '@example.test', password })).data.token;
  const owner = await credentials('administrator');
  const legacyReader = await credentials('guest');
  assert.ok(owner && legacyReader);
  await t.test('guest can read old comments but cannot write or impersonate a reader', async () => {
    assert.equal((await list()).count, 1);
    assert.equal((await post('hello')).status, 401);
    assert.equal((await post('reply', undefined, { pid: '1', rid: '1' })).status, 401);
    assert.equal((await post('test', 'rl_' + 'z'.repeat(43))).status, 401);
    assert.equal((await api('/comment', { comment: 'hello', url: path })).status, 401);
    assert.notEqual((await post('test', legacyReader)).errno, 0);
    assert.notEqual((await api('/api/user', { email, password })).status, 200);
    assert.equal((await list()).count, 1);
  });

  let token;
  await t.test('mail delivery, cooldown, invalid code, valid code and replay rejection', async () => {
    assert.equal((await api('/auth/email', { email })).sent, true);
    assert.equal((await api('/auth/email', { email })).status, 429);
    const code = mail.get(email);
    const login = { email, name: 'Kai', code };
    assert.equal((await api('/auth/verify', { ...login, code: code === '999999' ? '000000' : '999999' })).status, 400);
    const result = await api('/auth/verify', login);
    assert.equal(result.status, 200);
    token = result.token;
    assert.equal((await api('/auth/verify', login)).status, 400);
    assert.equal((await api('/auth/session', {}, token)).name, 'Kai');
    assert.equal((await db.prepare('SELECT count(*) n FROM wl_Users WHERE email=?').bind(email).first()).n, 0);
  });
  await t.test('expired and locked codes cannot create sessions', async () => {
    const email = 'attempts@example.test';
    await api('/auth/email', { email });
    const code = mail.get(email);
    for (let i = 0; i < 5; i++) await api('/auth/verify', { email, name: 'X', code: code === '000000' ? '111111' : '000000' });
    assert.equal((await api('/auth/verify', { email, code, name: 'X' })).status, 400);
    await db.prepare('UPDATE rl_codes SET sent=sent-700, attempts=0').run();
    assert.equal((await api('/auth/verify', { email, code, name: 'X' })).status, 400);
  });
  await t.test('replies, verified identity, Markdown and math stay on the original thread', async () => {
    const res = await post('**Proof** $x^2$', token, { pid: '1', rid: '1', nick: 'Fake', link: 'https://example.com', mail: email });
    assert.equal(res.errno, 0, res.errmsg);
    assert.equal(res.data.status, 'approved');
    assert.equal(res.data.nick, 'Kai');
    const thread = await list();
    assert.equal(thread.count, 2);
    const child = thread.data[0].children[0];
    assert.equal(child.nick, 'Kai');
    assert.match(child.comment, /<strong>Proof<\/strong>/);
    assert.match(child.comment, /<math/);
    assert.equal(child.mail, undefined);
    assert.ok(!child.link);
    assert.match(thread.data[0].comment, /Published before/);
    assert.equal((await api('/api/comment/1', { like: true }, token, 'PUT')).data.like, 1);
  });
  await t.test('normal comments pass, abuse stays private, suspicious edits fail, admin approval still works', async () => {
    const normal = (await post('Two sources https://example.org/a https://example.org/b', token)).data;
    assert.equal(normal.status, 'approved');
    const cases = ['你是废物', 'You are an idiot', 'https://a.com https://b.com https://c.com', 'buy backlinks https://example.org'];
    const queued = [];
    for (const comment of cases) {
      const res = await post(comment, token);
      assert.equal(res.data?.status, 'waiting', res.errmsg);
      queued.push(res.data.objectId);
    }
    assert.equal((await list()).count, 3);
    assert.equal((await list(token)).count, 7);
    assert.notEqual((await api('/api/comment/' + normal.objectId, { comment: cases[0] }, token, 'PUT')).errno, 0);
    assert.match((await list()).data[0].comment, /Two sources/);
    assert.equal((await api('/api/comment/' + queued[0], { status: 'approved' }, owner, 'PUT')).errno, 0);
    assert.equal((await list()).count, 4);
  });
  await t.test('logout, expiry and bans block subsequent writes', async () => {
    const login = async email => {
      await api('/auth/email', { email });
      return api('/auth/verify', { email, name: 'Lin', code: mail.get(email) });
    };
    await api('/auth/logout', {}, token);
    assert.equal((await post('after logout', token)).status, 401);
    const expired = await login('expires@example.test');
    await db.prepare('UPDATE rl_sessions SET expires=0').run();
    assert.equal((await post('expired', expired.token)).status, 401);
    const banned = await login('banned@example.test');
    await db.prepare("UPDATE wl_Users SET type='banned' WHERE id=?").bind(banned.id).run();
    assert.equal((await post('banned', banned.token)).status, 401);
  });
  await t.test('wrong OAuth state and wrong origin cannot authenticate', async () => {
    const res = await mf.dispatchFetch(bindings.SERVER_URL + '/auth/github/callback?code=unused&state=wrong');
    assert.match(await res.text(), /"data":null/);
    const bad = await mf.dispatchFetch(bindings.SERVER_URL + '/auth/email', { method: 'POST', headers: { origin: 'https://example.net' } });
    assert.equal(bad.status, 403);
  });
});
