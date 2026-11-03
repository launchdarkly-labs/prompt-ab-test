import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { init } from '@launchdarkly/node-server-sdk';

function redact(err) {
  const message = err instanceof Error ? err.message : String(err ?? 'Something went wrong');
  const key = process.env.LAUNCHDARKLY_SDK_KEY;
  return key ? message.replaceAll(key, '[sdk key hidden]') : message;
}

// A key already set in the shell would hide .env. The file wins.
function applyEnvFile() {
  try {
    const text = readFileSync(new URL('./.env', import.meta.url), 'utf8');
    for (const line of text.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq === -1) continue;
      process.env[trimmed.slice(0, eq).trim()] = trimmed.slice(eq + 1).trim();
    }
  } catch {
    // Missing .env is reported when the SDK key is read.
  }
}

applyEnvFile();

const PORT = 3000;
const FLAG_KEY = 'cta-button-text';
const EVENT_KEY = 'cta-clicked';
const FALLBACK = 'Start free trial';
const COOKIE = 'ld-context-key';
const PLACEHOLDER = 'your-sdk-key-here';

const sdkKey = process.env.LAUNCHDARKLY_SDK_KEY;
const client =
  sdkKey && sdkKey !== PLACEHOLDER ? init(sdkKey) : null;

if (client) {
  try {
    await client.waitForInitialization({ timeout: 10 });
    console.log('LaunchDarkly SDK ready');
  } catch (err) {
    console.error('LaunchDarkly SDK did not initialize:', redact(err));
  }
} else {
  console.log('Set LAUNCHDARKLY_SDK_KEY in .env. Serving the fallback label.');
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function contextFor(req, res) {
  const header = req.headers.cookie ?? '';
  const existing = header
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${COOKIE}=`));
  const key = existing
    ? decodeURIComponent(existing.slice(COOKIE.length + 1))
    : randomUUID();

  if (!existing) {
    res.setHeader(
      'Set-Cookie',
      `${COOKIE}=${encodeURIComponent(key)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=1209600`,
    );
  }

  return { kind: 'user', key, anonymous: true };
}

async function buttonLabel(context) {
  if (!client?.initialized()) return FALLBACK;
  return client.stringVariation(FLAG_KEY, context, FALLBACK);
}

function html(title, body) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>${escapeHtml(title)}</title>
  <style>
    .demo { border: 1px solid #ccc; padding: 0.75rem 1rem; margin-top: 2rem; max-width: 24rem; }
    .demo p { margin: 0.4rem 0; }
    .demo form { margin: 0.4rem 0; }
  </style>
</head>
<body>
  <h1>${escapeHtml(title)}</h1>
  ${body}
</body>
</html>`;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => resolve(Buffer.concat(chunks).toString()));
    req.on('error', reject);
  });
}

function isDemoUser(key) {
  const match = /^demo-user-(\d+)$/.exec(key);
  if (!match) return false;
  const number = Number(match[1]);
  return number >= 1 && number <= 20;
}

function userCookie(key) {
  return `${COOKIE}=${encodeURIComponent(key)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=1209600`;
}

async function contrastingDemoUsers() {
  const chosen = new Map();
  for (let number = 1; number <= 20 && chosen.size < 2; number += 1) {
    const key = `demo-user-${number}`;
    const label = await buttonLabel({ kind: 'user', key, anonymous: true });
    if (!chosen.has(label)) chosen.set(label, key);
  }
  return [...chosen.entries()].map(([label, key]) => ({ key, label }));
}

function demoBox(currentKey, users) {
  const buttons = users
    .map((user) => {
      const current = user.key === currentKey ? ' (current)' : '';
      return `<form method="post" action="/demo-user">
      <input type="hidden" name="user" value="${escapeHtml(user.key)}">
      <button type="submit">${escapeHtml(user.key)}${current}: ${escapeHtml(user.label)}</button>
    </form>`;
    })
    .join('');
  return `<aside class="demo">
    <strong>Demo only</strong>
    ${buttons}
  </aside>`;
}

const server = createServer(async (req, res) => {
  try {
    const path = new URL(req.url, 'http://localhost').pathname;

    if (req.method === 'GET' && path === '/') {
      const context = contextFor(req, res);
      const label = await buttonLabel(context);
      const users = await contrastingDemoUsers();
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(
        html(
          'Sign up',
          `<form method="post" action="/signup"><button type="submit">${escapeHtml(label)}</button></form>
          ${demoBox(context.key, users)}`,
        ),
      );
      return;
    }

    if (req.method === 'POST' && path === '/demo-user') {
      const params = new URLSearchParams(await readBody(req));
      const key = params.get('user') ?? '';
      if (!isDemoUser(key)) {
        res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Unknown test user');
        return;
      }
      res.writeHead(303, { Location: '/', 'Set-Cookie': userCookie(key) });
      res.end();
      return;
    }

    if (req.method === 'POST' && path === '/signup') {
      const context = contextFor(req, res);
      if (client?.initialized()) {
        client.track(EVENT_KEY, context);
        await client.flush();
        console.log(`Sent ${EVENT_KEY} for ${context.key}`);
      }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(html('Thanks', '<p>You are signed up.</p><p><a href="/">Back</a></p>'));
      return;
    }

    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
  } catch (err) {
    console.error(redact(err));
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Something went wrong');
  }
});

server.listen(PORT, () => {
  console.log(`Signup page at http://localhost:${PORT}`);
});

async function shutdown() {
  server.close();
  if (client) {
    await client.flush();
    client.close();
  }
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
