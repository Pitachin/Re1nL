// Local-only runner. This file is never imported by index.js or served by Hugo.
// D1 lives in memory. Provider requests are intercepted, including all mail.
import { randomBytes, createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { Miniflare, Response, convertV4MiniflareOptions } from 'miniflare';

const server = 'http://127.0.0.1:8797';
const blog = 'http://127.0.0.1:1317';
const secret = () => randomBytes(32).toString('base64url');

export async function sandbox() {
  const mail = new Map();
  const grants = new Map();
  const bindings = {
    SITE_URL: blog, COMMENT_ORIGIN: blog, SERVER_URL: server, SECURE_DOMAINS: '127.0.0.1',
    LOGIN: 'force', COMMENT_AUDIT: 'false', DISABLE_REGION: 'true', DISABLE_USERAGENT: 'true',
    MARKDOWN_TEX: 'katex', IPQPS: '0', JWT_TOKEN: secret(), COMMENT_MAIL_KEY: secret(),
    COMMENT_FROM: 'noreply@example.test', GITHUB_CLIENT_ID: 'local', GITHUB_CLIENT_SECRET: secret(),
  };
  const { outputFiles } = await build({
    entryPoints: ['index.js'], bundle: true, write: false, format: 'esm', target: 'es2022',
    conditions: ['workerd', 'worker', 'browser'],
  });
  const mf = new Miniflare(convertV4MiniflareOptions({
    modules: true, script: outputFiles[0].text, compatibilityDate: '2026-09-30',
    host: '127.0.0.1', port: 0, d1Databases: ['DB'], bindings,
    async outboundService(request) {
      if (request.url === 'https://api.resend.com/emails') {
        const { to, text } = await request.json();
        mail.set(to[0], text.match(/\b\d{6}\b/)[0]);
        return Response.json({ id: 'local' });
      }
      if (request.url === 'https://github.com/login/oauth/access_token') {
        const params = new URLSearchParams(await request.text());
        const verifier = params.get('code_verifier');
        const code = params.get('code');
        const proof = createHash('sha256').update(verifier).digest('base64url');
        if (proof === grants.get(code) && params.get('client_secret') === bindings.GITHUB_CLIENT_SECRET) {
          grants.delete(code);
          return Response.json({ access_token: 'local-test' });
        }
      }
      if (request.url === 'https://api.github.com/user' && request.headers.get('authorization') === 'Bearer local-test') {
        return Response.json({ id: 1000000001, login: 'octo-reader' });
      }
      return new Response(null, { status: 403 });
    },
  }));
  const db = await mf.getD1Database('DB');
  const dir = 'node_modules/@waline/worker/migrations/';
  for (const file of [...(await readdir(dir)).sort().map(name => dir + name), 'auth.sql']) {
    const sql = (await readFile(file, 'utf8')).replace(/^--.*$/gm, '');
    for (const query of sql.split(';')) if (query.trim()) await db.prepare(query).run();
  }
  return { mf, db, grants, mail, bindings };
}

async function start() {
  const { mf, db, grants, mail } = await sandbox();
  if (process.env.PREVIEW_COMMENTS) {
    const data = JSON.parse(await readFile(process.env.PREVIEW_COMMENTS, 'utf8'));
    for (const c of data) {
      await db.prepare('INSERT INTO wl_Comment (id, url, comment, nick, "like", insertedAt) VALUES (?, ?, ?, ?, ?, ?)')
        .bind(Number(c.objectId), c.url, c.comment, c.nick, c.like, new Date(c.time).toISOString()).run();
    }
  }
  const popup = new Map();
  createServer(async (req, res) => {
    try {
      if (req.headers.host !== new URL(server).host || (req.headers.origin && ![blog, server].includes(req.headers.origin))) {
        return res.writeHead(403).end();
      }
      const url = new URL(req.url, server);
      if (url.origin !== server) return res.writeHead(400).end();
      const common = { 'cache-control': 'no-store', 'content-type': 'text/html; charset=UTF-8',
        'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; form-action 'self'" };
      if (url.pathname === '/preview/code') {
        if (req.headers.origin !== blog) return res.writeHead(403).end();
        res.setHeader('Access-Control-Allow-Origin', blog);
        const email = new URLSearchParams(await new globalThis.Response(req).text()).get('email');
        return res.writeHead(200, { ...common, 'content-type': 'text/plain' }).end(mail.get(email) ?? '');
      }
      if (url.pathname === '/preview/allow' && req.method === 'POST' && req.headers.origin === server) {
        const key = url.searchParams.get('key');
        const params = popup.get(key);
        if (!params) return res.writeHead(400).end();
        popup.delete(key);
        const code = secret();
        grants.set(code, params.get('code_challenge'));
        const callback = new URL('/auth/github/callback', server);
        callback.search = new URLSearchParams({ state: params.get('state'), code });
        return res.writeHead(303, { location: callback.href }).end();
      }
      const headers = { ...req.headers };
      delete headers.host;
      delete headers['content-length'];
      delete headers['accept-encoding'];
      const body = ['GET', 'HEAD'].includes(req.method) ? undefined : await new globalThis.Response(req).arrayBuffer();
      const response = await mf.dispatchFetch(url.href, { method: req.method, headers, body, redirect: 'manual' });
      const out = Object.fromEntries(response.headers);
      delete out['content-encoding'];
      delete out['content-length'];
      if (out.location?.startsWith('https://github.com/login/oauth/authorize?')) {
        const key = secret();
        popup.set(key, new URL(out.location).searchParams);
        delete out.location;
        return res.writeHead(200, { ...out, ...common, 'referrer-policy': 'same-origin' }).end(`<!doctype html><meta name="viewport" content="width=device-width"><title>Re1nL · Local GitHub preview</title>
          <style>body{font:16px/1.6 system-ui;color:#332933;max-width:340px;margin:12vh auto;padding:24px}small{color:#be2445}button{width:100%;background:#26242a;color:white;padding:13px;border:0;border-radius:10px;font:inherit;cursor:pointer}</style>
          <small>Re1nL · LOCAL PREVIEW</small><h2>Sign in with GitHub</h2><p>本地模拟授权，不连接真实 GitHub 账号。</p>
          <form method="post" action="/preview/allow?key=${key}"><button>Continue as octo-reader</button></form>`);
      }
      res.writeHead(response.status, out).end(Buffer.from(await response.arrayBuffer()));
    } catch (error) {
      console.error(error.message);
      res.writeHead(500).end();
    }
  }).listen(8797, '127.0.0.1', () => console.log('Isolated comment preview ready at ' + server));
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await start();
