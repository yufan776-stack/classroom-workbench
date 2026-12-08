#!/usr/bin/env node
'use strict';
/* =========================================================
   班级工作台 · 教室同步服务器
   ---------------------------------------------------------
   在办公电脑上运行本文件，办公电脑负责编辑，希沃白板用同一个
   局域网地址打开只读投屏页。数据只保存在这台电脑上。
   零第三方依赖，Node.js 18+。
   ========================================================= */
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const zlib = require('zlib');
const { exec, spawn } = require('child_process');

const ROOT = __dirname;
const DATA_DIR = process.env.WB_DATA || path.join(ROOT, 'data');
const STATE_FILE = path.join(DATA_DIR, 'state.json');
const PREV_FILE = path.join(DATA_DIR, 'state.prev.json');
const BACKUP_DIR = path.join(DATA_DIR, 'backups');
const KEY_FILE = path.join(DATA_DIR, 'access-key.txt');
const AI_FILE = path.join(DATA_DIR, 'ai-config.json');
const INDEX_FILE = path.join(ROOT, 'index.html');
const PUBLIC_DIR = path.join(ROOT, 'public');
const MAX_BODY = 8 * 1024 * 1024;

const argv = process.argv.slice(2);
const hasFlag = (f) => argv.includes(f);
const argValue = (f) => { const i = argv.indexOf(f); return i >= 0 ? argv[i + 1] : ''; };
const PORT = Number(argValue('--port') || process.env.PORT || 8787);
const OMR_URL = (argValue('--omr-url') || process.env.OMR_URL || 'http://127.0.0.1:8799').replace(/\/+$/, '');
const OMR_SERVICE = path.join(ROOT, 'tools', 'omr-service', 'server.py');
const OMR_CHECKER_DIR = process.env.OMR_CHECKER_DIR || path.join(ROOT, 'tools', 'omr-bench', 'vendor', 'OMRChecker');
const OMR_TEMPLATE = path.join(ROOT, 'tools', 'omr-bench', 'template.json');
const OMR_MARKER = path.join(ROOT, 'tools', 'omr-bench', 'omr_marker.jpg');
const OMR_PYTHON = process.env.OMR_PYTHON || (process.platform === 'win32'
  ? path.join(OMR_CHECKER_DIR, '.venv', 'Scripts', 'python.exe')
  : path.join(OMR_CHECKER_DIR, '.venv', 'bin', 'python'));
let omrChild = null;
let omrStarting = false;
const HOST = hasFlag('--localhost') ? '127.0.0.1' : '0.0.0.0';
const NO_KEY = hasFlag('--no-key');

let state = null;
let rev = 0;
let updatedAt = '';
let accessKey = '';
let aiConfig = { baseUrl: '', model: '', apiKey: '', timeout: 90 };
let aiBusy = false;
const clients = new Set();

/* ---------- 数据读写 ---------- */
function ensureDir(dir) {
  try { fs.mkdirSync(dir, { recursive: true }); } catch (e) { }
}
function loadState() {
  try {
    const raw = fs.readFileSync(STATE_FILE, 'utf8');
    const data = JSON.parse(raw);
    if (data && data.state && Array.isArray(data.state.students)) {
      state = data.state; rev = Number(data.rev) || 1; updatedAt = data.updatedAt || '';
    } else if (data && Array.isArray(data.students)) {
      // 允许直接放入导出的备份 JSON
      state = data; rev = 1; updatedAt = '';
    }
    if (state) console.log('已载入数据：' + state.students.length + ' 名学生 · 版本 ' + rev);
  } catch (e) {
    if (e.code !== 'ENOENT') console.log('⚠ 读取 state.json 失败，将从空白数据开始：' + e.message);
  }
}
function writeJSON(file, obj) {
  ensureDir(path.dirname(file));
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(obj));
  fs.renameSync(tmp, file);
}
function saveState() {
  ensureDir(DATA_DIR);
  if (state) {
    try { fs.copyFileSync(STATE_FILE, PREV_FILE); } catch (e) { }
  }
  writeJSON(STATE_FILE, { rev, updatedAt, state });
  dailyBackup();
}
function dailyBackup() {
  const d = new Date();
  const day = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const file = path.join(BACKUP_DIR, 'state-' + day + '.json');
  if (fs.existsSync(file)) return;
  ensureDir(BACKUP_DIR);
  if (state) fs.writeFileSync(file, JSON.stringify(state, null, 2));
  try {
    const olds = fs.readdirSync(BACKUP_DIR).filter((x) => /^state-\d{4}-\d{2}-\d{2}\.json$/.test(x)).sort();
    while (olds.length > 30) fs.unlinkSync(path.join(BACKUP_DIR, olds.shift()));
  } catch (e) { }
}

/* ---------- 访问码 ---------- */
function loadKey() {
  if (NO_KEY) return '';
  try {
    const k = fs.readFileSync(KEY_FILE, 'utf8').trim();
    if (k) return k;
  } catch (e) { }
  const k = String(crypto.randomInt(100000, 1000000));
  ensureDir(DATA_DIR);
  fs.writeFileSync(KEY_FILE, k + '\n', 'utf8');
  return k;
}
function isLoopback(req) {
  const ip = (req.socket.remoteAddress || '').replace('::ffff:', '');
  return ip === '127.0.0.1' || ip === '::1' || ip === '';
}
function authorized(req, u) {
  if (!accessKey) return true;
  if (isLoopback(req)) return true;
  return u.searchParams.get('k') === accessKey || req.headers['x-workbench-key'] === accessKey;
}

/* ---------- AI 接口配置（只存办公电脑，不返回 Key） ---------- */
function normalizeAIConfig(d) {
  const src = d && typeof d === 'object' ? d : {};
  const timeout = Math.min(180, Math.max(10, Number(src.timeout) || 90));
  return {
    baseUrl: String(src.baseUrl || '').trim(),
    model: String(src.model || '').trim(),
    apiKey: String(src.apiKey || '').trim(),
    timeout
  };
}
function loadAIConfig() {
  try {
    aiConfig = normalizeAIConfig(JSON.parse(fs.readFileSync(AI_FILE, 'utf8')));
  } catch (e) { }
}
function saveAIConfig() {
  ensureDir(DATA_DIR);
  writeJSON(AI_FILE, aiConfig);
  try { fs.chmodSync(AI_FILE, 0o600); } catch (e) { }
}
function maskKey(k) {
  if (!k) return '';
  if (k.length <= 8) return '••••' + k.slice(-2);
  return k.slice(0, 3) + '••••' + k.slice(-4);
}
function redactKey(msg) {
  const s = String(msg || '');
  return aiConfig.apiKey ? s.split(aiConfig.apiKey).join('***') : s;
}
function aiStatus(req) {
  const editable = isLoopback(req);
  return {
    ok: true,
    available: true,
    configured: !!(aiConfig.baseUrl && aiConfig.model && aiConfig.apiKey),
    editable,
    baseUrl: editable ? aiConfig.baseUrl : '',
    model: aiConfig.model,
    keyMasked: editable ? maskKey(aiConfig.apiKey) : (aiConfig.apiKey ? '已保存' : ''),
    timeout: aiConfig.timeout
  };
}
async function callAI(prompt, images, maxTokens) {
  if (!aiConfig.baseUrl || !aiConfig.model || !aiConfig.apiKey) {
    throw new Error('AI 接口还没有配置完整（接口地址 / 模型 / API Key）');
  }
  let endpoint = aiConfig.baseUrl.replace(/\/+$/, '');
  if (!/\/chat\/completions$/.test(endpoint)) endpoint += '/chat/completions';
  const content = images && images.length
    ? [{ type: 'text', text: prompt }].concat(images.map((url) => ({ type: 'image_url', image_url: { url } })))
    : prompt;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), (aiConfig.timeout || 90) * 1000);
  let res, raw;
  try {
    res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + aiConfig.apiKey
      },
      body: JSON.stringify({
        model: aiConfig.model,
        messages: [{ role: 'user', content }],
        temperature: 0.1,
        max_tokens: maxTokens || 4096
      }),
      signal: controller.signal
    });
    raw = await res.text();
  } catch (e) {
    clearTimeout(timer);
    if (e && e.name === 'AbortError') throw new Error('AI 请求超时（' + (aiConfig.timeout || 90) + ' 秒），请稍后重试');
    throw new Error(redactKey('连不上 AI 服务：' + (e.message || '网络错误')));
  }
  clearTimeout(timer);
  let data;
  try { data = JSON.parse(raw); }
  catch (e) { throw new Error('AI 服务返回的不是 JSON（HTTP ' + res.status + '）'); }
  if (!res.ok) {
    const msg = (data && data.error && (data.error.message || data.error.code)) || (data && data.message) || '';
    const hints = {
      400: '请求被拒绝：常见原因是模型不支持图片、模型名不对或参数错误',
      401: 'API Key 无效或复制不完整',
      403: '没有权限：可能没开通该模型，或 Key 绑定了别的项目',
      404: '模型不存在或还没开通：检查模型 ID / 推理接入点 ID',
      429: '额度不足、余额为 0 或请求太频繁'
    };
    const hint = hints[res.status] ? hints[res.status] + '。' : '';
    throw new Error(redactKey(('HTTP ' + res.status + ' · ' + hint + (msg || 'AI 服务报错')).slice(0, 320)));
  }
  let text = data && data.choices && data.choices[0] && data.choices[0].message ? data.choices[0].message.content : '';
  if (Array.isArray(text)) text = text.map((x) => (typeof x === 'string' ? x : (x && x.text) || '')).join('');
  if (!text) throw new Error('AI 没有返回内容（可能是模型不支持图片，或额度不足）');
  return { text: String(text), model: (data && data.model) || aiConfig.model, usage: (data && data.usage) || null };
}

/* ---------- 响应 ---------- */
function json(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': Buffer.byteLength(body)
  });
  res.end(body);
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > MAX_BODY) { reject(new Error('too large')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}
function validState(s) {
  return !!s && typeof s === 'object' && Array.isArray(s.students) && s.students.length <= 500;
}

/* ---------- SSE 实时推送 ---------- */
function broadcast() {
  if (!clients.size) return;
  const payload = 'event: state\ndata: ' +
    JSON.stringify({ rev, updatedAt, state }) + '\n\n';
  for (const res of Array.from(clients)) {
    try { res.write(payload); } catch (e) { clients.delete(res); }
  }
}
setInterval(() => {
  for (const res of Array.from(clients)) {
    try { res.write(': ping\n\n'); } catch (e) { clients.delete(res); }
  }
}, 20000).unref();

/* ---------- 地址 ---------- */
function lanIPs() {
  const all = [];
  const nets = os.networkInterfaces();
  Object.keys(nets).forEach((name) => {
    (nets[name] || []).forEach((n) => {
      if (n.family !== 'IPv4' && n.family !== 4) return;
      if (n.internal) return;
      if (/^169\.254\./.test(n.address)) return;
      all.push({ name, address: n.address });
    });
  });
  // 优先真实网卡，排除常见的虚拟网卡（仍保留作为兜底）
  const virtual = /^(vEthernet|VMware|VirtualBox|Loopback|Tailscale|ZeroTier|UTUN|utun|bridge|docker|Hyper-V)/i;
  const real = all.filter((x) => !virtual.test(x.name));
  const list = real.length ? real : all;
  const rank = (ip) => ip.startsWith('192.168.') ? 0 : ip.startsWith('10.') ? 1 : /^172\.(1[6-9]|2\d|3[01])\./.test(ip) ? 2 : 3;
  return list.sort((a, b) => rank(a.address) - rank(b.address));
}
function viewerUrls() {
  if (HOST === '127.0.0.1') return [];
  const keyQ = accessKey ? '&k=' + encodeURIComponent(accessKey) : '';
  return lanIPs().map((x) => ({
    name: x.name,
    ip: x.address,
    url: 'http://' + x.address + ':' + PORT + '/?view=1' + keyQ
  }));
}
/* 手机编辑地址：不带 view=1，打开后可以直接加分 */
function phoneUrls() {
  if (HOST === '127.0.0.1') return [];
  const keyQ = accessKey ? '?k=' + encodeURIComponent(accessKey) : '';
  return lanIPs().map((x) => ({
    name: x.name,
    ip: x.address,
    url: 'http://' + x.address + ':' + PORT + '/' + keyQ
  }));
}

/* ---------- 请求处理 ---------- */
const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://localhost');
  const pathname = decodeURIComponent(u.pathname);

  // 页面始终可打开（不含数据），真正的学生数据走鉴权 API
  if (req.method === 'GET' && (pathname === '/' || pathname === '/index.html')) {
    try {
      const html = fs.readFileSync(INDEX_FILE);
      const accept = String(req.headers['accept-encoding'] || '');
      if (/\bgzip\b/i.test(accept)) {
        const buf = zlib.gzipSync(html);
        res.writeHead(200, {
          'Content-Type': 'text/html; charset=utf-8',
          'Content-Encoding': 'gzip',
          'Vary': 'Accept-Encoding',
          'Cache-Control': 'no-store',
          'Content-Length': buf.length
        });
        res.end(buf);
      } else {
        res.writeHead(200, {
          'Content-Type': 'text/html; charset=utf-8',
          'Vary': 'Accept-Encoding',
          'Cache-Control': 'no-store',
          'Content-Length': html.length
        });
        res.end(html);
      }
    } catch (e) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('找不到 index.html，请先在项目目录运行 node build.js');
    }
    return;
  }
  if (req.method === 'GET' && pathname === '/view') {
    const q = accessKey ? (u.searchParams.get('k') ? '?view=1&k=' + encodeURIComponent(u.searchParams.get('k')) : '?view=1') : '?view=1';
    res.writeHead(302, { Location: '/' + q });
    res.end();
    return;
  }
  if (pathname === '/favicon.ico') { res.writeHead(204); res.end(); return; }

  // Service Worker：必须允许从站点根目录注册，并且不能被缓存
  if (req.method === 'GET' && pathname === '/sw.js') {
    try {
      const buf = fs.readFileSync(path.join(PUBLIC_DIR, 'sw.js'));
      res.writeHead(200, {
        'Content-Type': 'application/javascript; charset=utf-8',
        'Cache-Control': 'no-store',
        'Service-Worker-Allowed': '/',
        'Content-Length': buf.length
      });
      res.end(buf);
    } catch (e) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
    }
    return;
  }

  // PWA 外壳：手机“添加到主屏幕”需要的 manifest 和图标
  if (req.method === 'GET' && (pathname === '/manifest.webmanifest' || /^\/icons\/[A-Za-z0-9._-]+\.(png|svg)$/.test(pathname))) {
    const rel = pathname === '/manifest.webmanifest' ? 'manifest.webmanifest' : pathname.slice(1);
    const file = path.join(PUBLIC_DIR, rel);
    try {
      if (!file.startsWith(PUBLIC_DIR + path.sep)) throw new Error('bad-path');
      const buf = fs.readFileSync(file);
      const isPng = /\.png$/.test(file);
      res.writeHead(200, {
        'Content-Type': isPng ? 'image/png' : (pathname === '/manifest.webmanifest' ? 'application/manifest+json; charset=utf-8' : 'image/svg+xml; charset=utf-8'),
        'Cache-Control': 'public, max-age=86400',
        'Content-Length': buf.length
      });
      res.end(buf);
    } catch (e) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
    }
    return;
  }

  if (!pathname.startsWith('/api/')) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }

  if (!authorized(req, u)) {
    json(res, 401, { error: 'locked', message: '需要访问码。请使用办公电脑启动窗口里显示的希沃白板地址。' });
    return;
  }

  if (pathname === '/api/ping' && req.method === 'GET') {
    json(res, 200, { ok: true, rev, updatedAt, hasState: !!state });
    return;
  }

  if (pathname === '/api/info' && req.method === 'GET') {
    json(res, 200, {
      ok: true,
      port: PORT,
      localUrl: 'http://localhost:' + PORT + '/',
      viewerUrls: viewerUrls(),
      phoneUrls: phoneUrls(),
      keyProtected: !!accessKey
    });
    return;
  }

  if (pathname === '/api/ai/status' && req.method === 'GET') {
    json(res, 200, aiStatus(req));
    return;
  }

  if (pathname === '/api/ai/config' && req.method === 'POST') {
    if (!isLoopback(req)) {
      json(res, 403, { error: 'loopback-only', message: 'AI 接口只能在办公电脑（localhost）上配置' });
      return;
    }
    let body;
    try { body = JSON.parse(await readBody(req)); }
    catch (e) { json(res, 400, { error: 'bad-json', message: '请求格式不对' }); return; }
    const baseUrl = String(body.baseUrl == null ? aiConfig.baseUrl : body.baseUrl).trim();
    if (baseUrl) {
      try {
        const u = new URL(baseUrl);
        if (!/^https?:$/.test(u.protocol)) throw new Error('bad-protocol');
      } catch (e) {
        json(res, 400, { error: 'bad-url', message: '接口地址要以 http:// 或 https:// 开头' });
        return;
      }
    }
    aiConfig.baseUrl = baseUrl;
    aiConfig.model = String(body.model == null ? aiConfig.model : body.model).trim();
    if (body.clearKey) aiConfig.apiKey = '';
    else if (typeof body.apiKey === 'string' && body.apiKey.trim()) aiConfig.apiKey = body.apiKey.trim();
    if (body.timeout != null) aiConfig.timeout = Math.min(180, Math.max(10, Number(body.timeout) || 90));
    saveAIConfig();
    console.log('AI 接口配置已更新 · ' + (aiConfig.model || '未填模型') + ' · ' + (aiConfig.apiKey ? '已保存 Key' : '未填 Key'));
    json(res, 200, aiStatus(req));
    return;
  }

  if (pathname === '/api/ai/test' && req.method === 'POST') {
    if (!isLoopback(req)) {
      json(res, 403, { error: 'loopback-only', message: 'AI 连接测试只能在办公电脑上进行' });
      return;
    }
    if (!aiConfig.baseUrl || !aiConfig.model || !aiConfig.apiKey) {
      json(res, 400, { error: 'not-configured', message: '先填接口地址、模型和 API Key' });
      return;
    }
    try {
      const r = await callAI('请只回复两个字：正常', [], 20);
      json(res, 200, { ok: true, text: r.text, model: r.model });
    } catch (e) {
      json(res, 502, { error: 'ai-failed', message: redactKey(e.message) });
    }
    return;
  }

  if (pathname === '/api/ai/grade' && req.method === 'POST') {
    if (!aiConfig.baseUrl || !aiConfig.model || !aiConfig.apiKey) {
      json(res, 400, { error: 'not-configured', message: 'AI 接口还没有配置；请在办公电脑的「设置 → AI 接口」里填写' });
      return;
    }
    if (aiBusy) {
      json(res, 429, { error: 'busy', message: '上一份答卷还在批改，请稍等' });
      return;
    }
    let body;
    try { body = JSON.parse(await readBody(req)); }
    catch (e) { json(res, 400, { error: 'bad-json', message: '请求太大或格式不对' }); return; }
    const prompt = String(body.prompt || '');
    const images = Array.isArray(body.images) ? body.images : [];
    if (!prompt || prompt.length > 20000) {
      json(res, 400, { error: 'bad-prompt', message: '提示词为空或太长' });
      return;
    }
    if (!images.length || images.length > 3) {
      json(res, 400, { error: 'bad-images', message: '请上传 1–3 张答卷图片' });
      return;
    }
    let total = 0;
    for (const img of images) {
      if (typeof img !== 'string' || !/^data:image\/(png|jpe?g|webp);base64,/i.test(img)) {
        json(res, 400, { error: 'bad-image', message: '图片格式不支持，请用 JPG / PNG' });
        return;
      }
      total += img.length;
    }
    if (total > 7 * 1024 * 1024) {
      json(res, 400, { error: 'too-large', message: '图片太大，请少传一张或降低清晰度' });
      return;
    }
    aiBusy = true;
    try {
      const r = await callAI(prompt, images);
      json(res, 200, { ok: true, text: r.text, model: r.model, usage: r.usage });
    } catch (e) {
      json(res, 502, { error: 'ai-failed', message: redactKey(e.message) });
    } finally {
      aiBusy = false;
    }
    return;
  }

  /* ---------- OMR 服务代理（答题卡识别） ---------- */
  if (pathname === '/api/omr/status' && req.method === 'GET') {
    try {
      const ctl = new AbortController();
      const t = setTimeout(() => ctl.abort(), 2500);
      const r = await fetch(OMR_URL + '/v1/health', { signal: ctl.signal });
      clearTimeout(t);
      const text = await r.text();
      let data = {};
      try { data = JSON.parse(text); } catch (e) { }
      json(res, 200, { available: r.ok && data.ok !== false, url: OMR_URL, health: data });
    } catch (e) {
      json(res, 200, { available: false, url: OMR_URL, error: e.message || 'unreachable' });
    }
    return;
  }

  if (pathname === '/api/omr/read' && req.method === 'POST') {
    let raw;
    try { raw = await readBody(req); }
    catch (e) { json(res, 413, { ok: false, error: 'too_large', message: '图片太大，请压缩后重试' }); return; }
    let body;
    try { body = JSON.parse(raw); }
    catch (e) { json(res, 400, { ok: false, error: 'bad_json' }); return; }
    if (!body || !body.image || !body.template) {
      json(res, 400, { ok: false, error: 'bad_request', message: '缺少 image 或 template' });
      return;
    }
    try {
      const ctl = new AbortController();
      const t = setTimeout(() => ctl.abort(), 60000);
      const r = await fetch(OMR_URL + '/v1/read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: ctl.signal
      });
      clearTimeout(t);
      const text = await r.text();
      res.writeHead(r.status, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        'Content-Length': Buffer.byteLength(text)
      });
      res.end(text);
    } catch (e) {
      const timedOut = e && e.name === 'AbortError';
      json(res, timedOut ? 504 : 502, {
        ok: false,
        error: timedOut ? 'timeout' : 'omr_unavailable',
        message: timedOut ? 'OMR 服务超时' : '没有连上 OMR 服务；请确认 Python 服务已启动',
        url: OMR_URL
      });
    }
    return;
  }

  if (pathname === '/api/state' && req.method === 'GET') {
    json(res, 200, { rev, updatedAt, state });
    return;
  }

  if (pathname === '/api/state' && req.method === 'POST') {
    let body;
    try { body = JSON.parse(await readBody(req)); }
    catch (e) { json(res, 400, { error: 'bad-json' }); return; }
    if (!validState(body.state)) { json(res, 400, { error: 'bad-state' }); return; }
    const baseRev = Number(body.rev) || 0;
    if (baseRev !== rev) {
      json(res, 409, { error: 'conflict', rev, updatedAt, state });
      return;
    }
    state = body.state;
    rev++;
    updatedAt = new Date().toISOString();
    try { saveState(); } catch (e) {
      console.log('⚠ 写入失败：' + e.message);
      json(res, 500, { error: 'write-failed' });
      return;
    }
    broadcast();
    console.log('已保存 · 版本 ' + rev + ' · ' + (state.students ? state.students.length : 0) + ' 名学生 · ' + new Date().toLocaleTimeString());
    json(res, 200, { ok: true, rev, updatedAt });
    return;
  }

  if (pathname === '/api/events' && req.method === 'GET') {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no'
    });
    res.write('retry: 3000\n\n');
    res.write('event: hello\ndata: ' + JSON.stringify({ rev, updatedAt }) + '\n\n');
    clients.add(res);
    req.on('close', () => clients.delete(res));
    return;
  }

  json(res, 404, { error: 'not-found' });
});

/* ---------- 启动 ---------- */
function openBrowser(url) {
  const cmd = process.platform === 'win32' ? 'start "" "' + url + '"'
    : process.platform === 'darwin' ? 'open "' + url + '"'
      : 'xdg-open "' + url + '"';
  exec(cmd, { shell: true }, () => { });
}

/* ---------- OMR 服务自动启动（可选） ---------- */
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function omrPing(timeout = 1200) {
  try {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), timeout);
    const r = await fetch(OMR_URL + '/v1/health', { signal: ctl.signal });
    clearTimeout(t);
    if (!r.ok) return false;
    const d = await r.json().catch(() => ({}));
    return d.ok !== false;
  } catch (e) {
    return false;
  }
}

function stopOMRService() {
  if (omrChild) {
    try { omrChild.kill(); } catch (e) { }
    omrChild = null;
  }
}

async function ensureOMRService() {
  if (process.env.OMR_AUTOSTART === '0') return;
  let host = '';
  try { host = new URL(OMR_URL).hostname; } catch (e) { }
  if (host && host !== '127.0.0.1' && host !== 'localhost') return;
  if (await omrPing()) return;
  if (omrStarting || omrChild) return;

  if (!fs.existsSync(OMR_SERVICE) || !fs.existsSync(path.join(OMR_CHECKER_DIR, 'main.py')) || !fs.existsSync(OMR_PYTHON)) {
    console.log('\n提示：OMR 服务还没安装，扫描阅卷暂时不可用。');
    console.log('第一次使用请按 tools/omr-service/README.md 安装 OMRChecker。\n');
    return;
  }

  omrStarting = true;
  let port = '8799';
  try { port = new URL(OMR_URL).port || '8799'; } catch (e) { }
  console.log('正在启动 OMR 服务…');
  omrChild = spawn(OMR_PYTHON, [
    OMR_SERVICE,
    '--omrchecker', OMR_CHECKER_DIR,
    '--template', OMR_TEMPLATE,
    '--marker', OMR_MARKER,
    '--port', port
  ], { cwd: ROOT, stdio: 'inherit', env: Object.assign({}, process.env, { MPLBACKEND: 'Agg', PYTHONUTF8: '1', PYTHONIOENCODING: 'utf-8', VIRTUAL_ENV: path.join(OMR_CHECKER_DIR, '.venv') }) });
  omrChild.on('error', (e) => {
    console.log('OMR 服务启动失败：' + e.message);
    omrChild = null;
  });
  omrChild.on('exit', (code) => {
    if (code !== 0 && code !== null) console.log('OMR 服务退出：' + code);
    omrChild = null;
  });

  for (let i = 0; i < 24; i++) {
    await sleep(500);
    if (await omrPing(800)) {
      console.log('OMR 服务已就绪：' + OMR_URL);
      omrStarting = false;
      return;
    }
  }
  omrStarting = false;
  console.log('OMR 服务启动超时，请查看上面的日志。');
}

process.on('exit', stopOMRService);

function start() {
  ensureDir(DATA_DIR);
  accessKey = loadKey();
  loadAIConfig();
  loadState();
  server.on('error', (e) => {
    if (e.code === 'EADDRINUSE') {
      console.log('\n端口 ' + PORT + ' 已被占用。可以换一个端口启动：');
      console.log('  set PORT=8788 && node server.js --open      （Windows）');
      console.log('  PORT=8788 node server.js --open             （Mac / Linux）');
    } else {
      console.log('启动失败：' + e.message);
    }
    process.exitCode = 1;
  });
  server.listen(PORT, HOST, () => {
    const urls = viewerUrls();
    const line = '─'.repeat(58);
    console.log('\n' + line);
    console.log('  班级工作台 · 教室同步已启动');
    console.log(line);
    console.log('  办公电脑（编辑）: http://localhost:' + PORT + '/');
    if (urls.length) {
      console.log('  希沃白板（只读）:');
      urls.forEach((x) => console.log('    ' + x.url + '   [' + x.name + ']'));
      const phones = phoneUrls();
      if (phones.length) {
        console.log('  手机加分（可编辑）:');
        phones.forEach((x) => console.log('    ' + x.url + '   [' + x.name + ']'));
        console.log('    ↑ 手机连同一个 Wi-Fi，用 Safari 打开后“分享 → 添加到主屏幕”');
      }
    } else if (HOST === '127.0.0.1') {
      console.log('  仅本机模式（--localhost）：手机和白板无法连接；去掉 --localhost 才会监听局域网。');
    } else {
      console.log('  希沃白板（只读）: 没有检测到局域网地址，请检查网络连接');
      console.log('  手机加分（可编辑）: 没有检测到局域网地址，请检查网络连接');
    }
    if (accessKey) console.log('  访问码: ' + accessKey + '（已包含在白板地址里，不要发给学生）');
    console.log('  数据文件: ' + STATE_FILE);
    console.log('  AI 批改: ' + (aiConfig.baseUrl && aiConfig.model && aiConfig.apiKey
      ? '已配置 · ' + aiConfig.model + '（Key 只保存在本机 data/ai-config.json）'
      : '未配置 · 打开办公电脑「设置 → AI 接口」填写接口地址、模型和 Key'));
    console.log(line);
    console.log('  保持这个窗口打开；关闭窗口 = 停止同步（数据仍在本机）。');
    console.log('');
    if (hasFlag('--open')) openBrowser('http://localhost:' + PORT + '/');
    setTimeout(ensureOMRService, 400);
  });
  const stop = () => {
    console.log('\n正在停止教室同步…');
    stopOMRService();
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 800);
  };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
}

start();
