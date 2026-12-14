// Reader credentials are opaque, revocable, and scoped to comments. Waline's
// password/JWT machinery remains separate for the moderation dashboard.
const utf8 = new TextEncoder();
const now = () => Math.floor(Date.now() / 1000);
const encode = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes)))
  .replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
const random = () => encode(crypto.getRandomValues(new Uint8Array(32)));
const hash = async value => encode(await crypto.subtle.digest('SHA-256', utf8.encode(value)));
async function mac(env, text) {
  const key = await crypto.subtle.importKey('raw', utf8.encode(env.JWT_TOKEN),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return encode(await crypto.subtle.sign('HMAC', key, utf8.encode('re1nl-reader:' + text)));
}

export const readerToken = token => /^rl_[\w-]{43}$/.test(token ?? '');
const bearer = request => request.headers.get('Authorization')?.replace(/^Bearer /, '');

async function lookup(db, token) {
  if (!readerToken(token)) return null;
  return db.prepare(`SELECT u.id, u.display_name AS name, u.avatar, u.url
    FROM rl_sessions s JOIN wl_Users u ON s.user_id = u.id
    WHERE s.digest = ? AND s.expires > ? AND u.type = 'guest'`)
    .bind(await hash(token), now()).first();
}

export function readerServices({ bindings, request }) {
  const token = bearer(request);
  if (!readerToken(token)) return {};
  return { token: {
    async verify(input) {
      if (input !== token || !/^\/(?:api\/)?comment(?:\/|$)/.test(new URL(request.url).pathname)) return '';
      const user = await lookup(bindings.DB, token);
      return user ? String(user.id) : '';
    },
  } };
}

async function session(env, identity, name, avatar = '', url = '') {
  // Never match a pre-existing password/admin account using a reader's email.
  const db = env.DB;
  const account = await db.prepare(`INSERT INTO wl_Users (email, display_name, type, avatar, url, oidc)
    VALUES (?, ?, 'guest', ?, ?, ?)
    ON CONFLICT(email) DO UPDATE SET display_name=excluded.display_name, avatar=excluded.avatar,
      url=excluded.url, updatedAt=CURRENT_TIMESTAMP
    WHERE wl_Users.type='guest' AND wl_Users.oidc=excluded.oidc RETURNING id`)
    .bind(identity + '@readers.invalid', name, avatar, url, identity).first();
  if (!account) throw new Error('Unavailable account');
  const token = 'rl_' + random();
  const expires = now() + 86400;
  await db.batch([
    db.prepare('DELETE FROM rl_sessions WHERE expires <= ?').bind(now()),
    db.prepare('INSERT INTO rl_sessions (digest, user_id, expires) VALUES (?, ?, ?)')
      .bind(await hash(token), account.id, expires),
  ]);
  return { token, id: account.id, name, avatar, url };
}

async function allowed(db, id, max) {
  const row = await db.prepare(`INSERT INTO rl_limits (id, until, hits) VALUES (?, ?, 1)
    ON CONFLICT(id) DO UPDATE SET hits=hits+1 WHERE hits < ? RETURNING hits`)
    .bind(id, now() + 3600, max).first();
  return Boolean(row);
}

async function mail(request, env, body, verify, reply) {
  if (!env.COMMENT_MAIL_KEY || !env.COMMENT_FROM) return reply('unavailable', 503);
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (email.length > 254 || !/^[^\s<>,;@]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email)) return reply('email', 400);
  const db = env.DB;
  const address = await mac(env, 'address:' + email);
  const digest = code => mac(env, 'code:' + address + ':' + code);
  if (verify) {
    const name = typeof body.name === 'string' ? body.name.normalize('NFKC').trim() : '';
    if (!/^[\p{L}\p{N} ._-]{1,32}$/u.test(name)) return reply('name', 400);
    if (!/^[0-9]{6}$/.test(body.code)) return reply('code', 400);
    // One atomic update counts failures and invalidates a success before issuing a session.
    const proof = await digest(body.code);
    const row = await db.prepare(`UPDATE rl_codes SET attempts=CASE WHEN proof=? THEN 5 ELSE attempts+1 END
      WHERE address=? AND sent>? AND attempts<5 RETURNING proof`)
      .bind(proof, address, now() - 600).first();
    if (row?.proof !== proof) return reply('code', 400);
    return reply(await session(env, 'mail-' + address, name));
  }
  const ip = await mac(env, 'ip:' + (request.headers.get('CF-Connecting-IP') || 'local'));
  await db.batch([
    db.prepare('DELETE FROM rl_limits WHERE until<=?').bind(now()),
    db.prepare('DELETE FROM rl_codes WHERE sent<=?').bind(now() - 600),
  ]);
  if (!await allowed(db, ip, 12) || !await allowed(db, address, 5)) return reply('slow', 429);
  const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, '0');
  const proof = await digest(code);
  const saved = await db.prepare(`INSERT INTO rl_codes (address, proof, sent) VALUES (?, ?, ?)
    ON CONFLICT(address) DO UPDATE SET proof=excluded.proof, sent=excluded.sent, attempts=0
    WHERE rl_codes.sent<=? RETURNING sent`).bind(address, proof, now(), now() - 60).first();
  if (!saved) return reply('slow', 429);
  const sent = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + env.COMMENT_MAIL_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: env.COMMENT_FROM, to: [email], subject: 'Re1nL · Sign-in code',
      text: 'Your Re1nL sign-in code is ' + code + '. It expires in 10 minutes. Do not share this code.\n\n登录验证码为 ' + code + '，10 分钟内有效，请勿转发。如非本人操作，请忽略。' }),
  });
  if (!sent.ok) {
    await db.prepare('DELETE FROM rl_codes WHERE address=? AND proof=?').bind(address, proof).run();
    return reply('unavailable', 502);
  }
  return reply({ sent: true });
}

async function github(request, env, url) {
  const secure = url.protocol === 'https:';
  const cookie = secure ? '__Host-rlgithub' : 'rlgithub';
  const attrs = '; Path=/; HttpOnly; SameSite=Lax' + (secure ? '; Secure' : '');
  const headers = new Headers({ 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' });
  function finish(data) {
    const nonce = random();
    headers.set('Set-Cookie', cookie + '=; Max-Age=0' + attrs);
    headers.set('Content-Type', 'text/html; charset=UTF-8');
    headers.set('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'; script-src 'nonce-" + nonce + "'");
    const message = JSON.stringify({ type: 're1nl-github', data }).replaceAll('<', '\\u003c');
    return new Response(`<!doctype html><title>Re1nL</title><p>Return to Re1nL to continue.</p>
      <script nonce="${nonce}">window.opener?.postMessage(${message},${JSON.stringify(env.COMMENT_ORIGIN)});window.close()</script>`, { headers });
  }
  if (!env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET || new URL(env.SERVER_URL).origin !== url.origin) return finish(null);
  const redirect_uri = url.origin + '/auth/github/callback';
  const client_id = env.GITHUB_CLIENT_ID;
  if (url.pathname === '/auth/github') {
    const verifier = random();
    const state = await mac(env, 'github:' + verifier);
    headers.set('Set-Cookie', cookie + '=' + verifier + '; Max-Age=600' + attrs);
    headers.set('Location', 'https://github.com/login/oauth/authorize?' + new URLSearchParams({
      client_id, redirect_uri, scope: '', state,
      code_challenge: await hash(verifier), code_challenge_method: 'S256',
    }));
    return new Response(null, { status: 302, headers });
  }
  const code_verifier = request.headers.get('Cookie')?.split(/;\s*/).find(s => s.startsWith(cookie + '='))?.slice(cookie.length + 1);
  const code = url.searchParams.get('code');
  if (!code || !code_verifier || url.searchParams.get('state') !== await mac(env, 'github:' + code_verifier)) return finish(null);
  try {
    const exchange = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST', headers: { Accept: 'application/json' },
      body: new URLSearchParams({ client_id, client_secret: env.GITHUB_CLIENT_SECRET, code, redirect_uri, code_verifier }),
    });
    const access = exchange.ok && (await exchange.json()).access_token;
    if (!access) return finish(null);
    const profile = await fetch('https://api.github.com/user', {
      headers: { Authorization: 'Bearer ' + access, 'User-Agent': 'Re1nL-Comments', Accept: 'application/vnd.github+json' },
    });
    if (!profile.ok) return finish(null);
    const { id, login } = await profile.json();
    if (!Number.isSafeInteger(id) || !/^[\w-]{1,50}$/.test(login)) return finish(null);
    return finish(await session(env, 'github-' + id, login, 'https://avatars.githubusercontent.com/u/' + id + '?s=80', 'https://github.com/' + login));
  } catch {
    return finish(null);
  }
}

export async function auth(request, env) {
  const url = new URL(request.url);
  if (request.method === 'GET' && ['/auth/github', '/auth/github/callback'].includes(url.pathname)) return github(request, env, url);
  if (!env.COMMENT_ORIGIN || request.headers.get('Origin') !== env.COMMENT_ORIGIN) return new Response(null, { status: 403 });
  const headers = {
    'Cache-Control': 'no-store', Vary: 'Origin',
    'Access-Control-Allow-Origin': env.COMMENT_ORIGIN,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };
  const reply = (value, status = 200) => Response.json(status === 200 ? value : { error: value }, { headers, status });
  if (request.method === 'OPTIONS') return new Response(null, { headers, status: 204 });
  if (request.method !== 'POST' || !request.headers.get('Content-Type')?.startsWith('application/json')) return reply('invalid', 400);
  const token = bearer(request);
  try {
    if (url.pathname === '/auth/session') {
      const user = await lookup(env.DB, token);
      return user ? reply(user) : reply('expired', 401);
    }
    if (url.pathname === '/auth/logout') {
      if (readerToken(token)) await env.DB.prepare('DELETE FROM rl_sessions WHERE digest=?').bind(await hash(token)).run();
      return reply({ signedOut: true });
    }
    if (url.pathname === '/auth/email' || url.pathname === '/auth/verify') {
      if (Number(request.headers.get('Content-Length')) > 2048) return reply('invalid', 400);
      const data = await request.json().catch(() => null);
      if (!data) return reply('invalid', 400);
      return await mail(request, env, data, url.pathname === '/auth/verify', reply);
    }
    return reply('invalid', 404);
  } catch {
    return reply('unavailable', 503);
  }
}
