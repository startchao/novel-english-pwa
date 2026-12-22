// 英文故事區閱讀紀錄 API（Neon Function）
import crypto from 'node:crypto';

// 用 Neon 的 HTTP 查詢端點，不需要額外套件
const DB = new URL(process.env.DATABASE_URL);
const SQL_URL = 'https://' + DB.hostname + '/sql';
const pool = {
  async query(query, params = []) {
    const res = await fetch(SQL_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Neon-Connection-String': process.env.DATABASE_URL,
        'Neon-Raw-Text-Output': 'true',
        'Neon-Array-Mode': 'true'
      },
      body: JSON.stringify({ query, params: params.map((v) => (v instanceof Date ? v.toISOString() : v)) })
    });
    const j = await res.json();
    if (!res.ok) throw new Error('db ' + res.status + ' ' + (j.message || ''));
    const names = (j.fields || []).map((f) => f.name);
    const rows = (j.rows || []).map((r) => Object.fromEntries(r.map((v, i) => [names[i], v])));
    return { rows, rowCount: j.rowCount ?? rows.length };
  }
};

const ORIGINS = ['https://startchao.github.io', 'http://localhost:8000'];
const DAY_CAP = 300;
const FAIL_CAP = 20;

function cors(req) {
  const o = req.headers.get('origin') || '';
  return {
    'Access-Control-Allow-Origin': ORIGINS.includes(o) ? o : ORIGINS[0],
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type,X-Parent-Code',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin'
  };
}
const sha = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');
function scryptHash(code, salt) {
  salt = salt || crypto.randomBytes(16).toString('hex');
  return salt + ':' + crypto.scryptSync(String(code), salt, 32).toString('hex');
}
function scryptCheck(code, stored) {
  const [salt, h] = String(stored).split(':');
  const a = Buffer.from(crypto.scryptSync(String(code), salt, 32).toString('hex'));
  const b = Buffer.from(h || '');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
function newKidCode() {
  const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let s = '';
  const r = crypto.randomBytes(8);
  for (let i = 0; i < 8; i++) s += A[r[i] % A.length];
  return s;
}
const clip = (s, n) => (s == null ? null : String(s).slice(0, n));
const int = (v) => (Number.isFinite(+v) ? Math.max(-1, Math.min(100000, Math.round(+v))) : null);

async function parentOk(req) {
  const fails = await pool.query("SELECT count(*)::int n FROM auth_fails WHERE at > now() - interval '1 hour'");
  if (+fails.rows[0].n >= FAIL_CAP) return 'locked';
  const code = req.headers.get('x-parent-code') || '';
  const r = await pool.query("SELECT v FROM settings WHERE k='parent_hash'");
  if (!r.rows.length) return 'nosetup';
  if (code && scryptCheck(code, r.rows[0].v)) return 'ok';
  await pool.query('INSERT INTO auth_fails DEFAULT VALUES');
  await pool.query("DELETE FROM auth_fails WHERE at < now() - interval '1 day'");
  return 'bad';
}

async function handle(req) {
  const url = new URL(req.url);
  const p = url.pathname.replace(/\/+$/, '') || '/';
  const body = req.method === 'POST' ? await req.json().catch(() => ({})) : {};

  if (p === '/status' && req.method === 'GET') {
    const r = await pool.query("SELECT 1 FROM settings WHERE k='parent_hash'");
    return [200, { ok: true, setup: r.rows.length > 0 }];
  }

  if (p === '/setup' && req.method === 'POST') {
    const code = String(body.parent || '');
    if (code.length < 6 || code.length > 64) return [400, { error: '家長密語要 6 到 64 個字' }];
    const r = await pool.query("INSERT INTO settings (k, v) VALUES ('parent_hash', $1) ON CONFLICT DO NOTHING RETURNING k", [scryptHash(code)]);
    if (!r.rows.length) return [409, { error: '已經設定過了' }];
    return [200, { ok: true }];
  }

  if (p === '/log' && req.method === 'POST') {
    const d = await pool.query('UPDATE devices SET last_seen = now() WHERE code_hash = $1 RETURNING kid', [sha(String(body.code || '').toUpperCase())]);
    if (!d.rows.length) return [401, { error: '連結代碼不對' }];
    const kid = d.rows[0].kid;
    const c = await pool.query("SELECT count(*)::int n FROM reading_events WHERE kid = $1 AND at > now() - interval '1 day'", [kid]);
    if (+c.rows[0].n >= DAY_CAP) return [429, { error: '今天紀錄太多了' }];
    const evs = (Array.isArray(body.events) ? body.events : []).slice(0, 20);
    let n = 0;
    for (const e of evs) {
      if (!e || (e.kind !== 'read' && e.kind !== 'quiz') || !e.book) continue;
      let at = Date.parse(e.at);
      const now = Date.now();
      if (!Number.isFinite(at) || at > now + 300000 || at < now - 7 * 864e5) at = now;
      await pool.query(
        'INSERT INTO reading_events (kid, kind, book, lesson, title, words, score, total, at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)',
        [kid, e.kind, clip(e.book, 60), int(e.lesson) ?? 0, clip(e.title, 120), int(e.words), int(e.score), int(e.total), new Date(at)]
      );
      n++;
    }
    return [200, { ok: true, kid, saved: n }];
  }

  if (p.startsWith('/parent/')) {
    const a = await parentOk(req);
    if (a === 'locked') return [429, { error: '試錯太多次，請一小時後再試' }];
    if (a === 'nosetup') return [409, { error: '還沒設定家長密語' }];
    if (a !== 'ok') return [401, { error: '家長密語不對' }];

    if (p === '/parent/kids' && req.method === 'GET') {
      const r = await pool.query('SELECT left(code_hash, 10) id, kid, created_at, last_seen FROM devices ORDER BY created_at');
      return [200, { ok: true, devices: r.rows }];
    }
    if (p === '/parent/kids/add' && req.method === 'POST') {
      const kid = String(body.kid || '').trim().slice(0, 12);
      if (!kid) return [400, { error: '請輸入孩子的暱稱' }];
      const n = await pool.query('SELECT count(*)::int n FROM devices');
      if (+n.rows[0].n >= 10) return [400, { error: '最多 10 台裝置' }];
      const code = newKidCode();
      await pool.query('INSERT INTO devices (code_hash, kid) VALUES ($1, $2)', [sha(code), kid]);
      return [200, { ok: true, kid, code }];
    }
    if (p === '/parent/kids/remove' && req.method === 'POST') {
      const id = String(body.id || '');
      if (!/^[0-9a-f]{10}$/.test(id)) return [400, { error: 'bad id' }];
      const r = await pool.query('DELETE FROM devices WHERE left(code_hash, 10) = $1 RETURNING kid', [id]);
      return [200, { ok: true, removed: +r.rowCount }];
    }
    if (p === '/parent/records' && req.method === 'GET') {
      const days = Math.max(1, Math.min(120, parseInt(url.searchParams.get('days') || '30', 10) || 30));
      const r = await pool.query(
        "SELECT kid, kind, book, lesson, title, words, score, total, at FROM reading_events WHERE at > now() - make_interval(days => $1) ORDER BY at DESC LIMIT 3000",
        [days]
      );
      return [200, { ok: true, events: r.rows }];
    }
  }
  if (p === '/selftest' && process.env.SELFTEST === '1') {
    const B = 'https://x';
    const call = async (path, method, body, parent) => {
      const h = { 'Content-Type': 'application/json' };
      if (parent) h['X-Parent-Code'] = parent;
      const [st, d] = await handle(new Request(B + path, { method, headers: h, body: body ? JSON.stringify(body) : undefined }));
      return { path, st, d };
    };
    const out = [];
    out.push(await call('/status', 'GET'));
    out.push(await call('/setup', 'POST', { parent: 'test-parent-123' }));
    out.push(await call('/setup', 'POST', { parent: 'again-456789' }));
    out.push(await call('/parent/kids', 'GET', null, 'wrong-code'));
    const add = await call('/parent/kids/add', 'POST', { kid: '姐姐' }, 'test-parent-123');
    out.push(add);
    const code = add.d.code;
    out.push(await call('/log', 'POST', { code: 'NOPE1234', events: [{ kind: 'read', book: 'x', lesson: 1 }] }));
    out.push(await call('/log', 'POST', { code: code.toLowerCase(), events: [
      { kind: 'read', book: 'grandpa-go', lesson: 2, title: 'The Old Board', words: 180, at: new Date().toISOString() },
      { kind: 'quiz', book: 'grandpa-go', lesson: 2, score: 4, total: 5 },
      { kind: 'bad', book: 'x' } ] }));
    out.push(await call('/parent/records?days=7', 'GET', null, 'test-parent-123'));
    const kids = await call('/parent/kids', 'GET', null, 'test-parent-123');
    out.push(kids);
    out.push(await call('/parent/kids/remove', 'POST', { id: kids.d.devices[0].id }, 'test-parent-123'));
    out.push(await call('/log', 'POST', { code, events: [{ kind: 'read', book: 'x', lesson: 1 }] }));
    return [200, out];
  }
  return [404, { error: 'not found' }];
}

export default {
  async fetch(req) {
    const h = cors(req);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
    try {
      const [status, data] = await handle(req);
      return new Response(JSON.stringify(data), { status, headers: { ...h, 'Content-Type': 'application/json; charset=utf-8' } });
    } catch (e) {
      console.error(e);
      return new Response(JSON.stringify({ error: 'server error' }), { status: 500, headers: { ...h, 'Content-Type': 'application/json' } });
    }
  }
};
