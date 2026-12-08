#!/usr/bin/env node
'use strict';
/* 用本地 mock 的 OpenAI 兼容服务验证 server.js 的 AI 直连代理：
   配置保存、连接测试、图片批改、错误处理。不会调用真实 AI，也不花钱。 */
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');

const ROOT = path.join(__dirname, '..');
const PORT = 18991;
const BASE = 'http://127.0.0.1:' + PORT;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const TINY = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}
function assert(ok, name, extra) {
  if (ok) { pass++; console.log('  ✓ ' + name); }
  else { fail++; console.log('  ✗ ' + name + (extra ? ' → ' + extra : '')); }
}
let pass = 0, fail = 0;

async function main() {
  let sawAuth = '';
  let sawImages = 0;
  const mock = http.createServer(async (req, res) => {
    const body = await readBody(req);
    let data = {};
    try { data = JSON.parse(body); } catch (e) { }
    sawAuth = req.headers.authorization || '';
    const content = data.messages && data.messages[0] ? data.messages[0].content : '';
    sawImages = Array.isArray(content) ? content.filter((x) => x.type === 'image_url').length : 0;
    const isTest = typeof content === 'string';
    const reply = isTest
      ? '正常'
      : JSON.stringify({
        student: '07',
        items: [
          { no: 1, answer: 'B', score: 3, max: 3, confidence: 0.99 },
          { no: 2, answer: '220', score: 2, max: 2, confidence: 0.95 },
          { no: 3, answer: '开关断开，电压表并联', score: 6, max: 8, confidence: 0.7, note: '步骤不完整' }
        ]
      });
    const out = JSON.stringify({
      id: 'mock', model: data.model || 'mock-vl',
      choices: [{ message: { role: 'assistant', content: reply } }],
      usage: { prompt_tokens: 10, completion_tokens: 20, total_tokens: 30 }
    });
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(out);
  });
  await new Promise((r) => mock.listen(0, '127.0.0.1', r));
  const mockPort = mock.address().port;

  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'wb-ai-'));
  const child = spawn(process.execPath, [path.join(ROOT, 'server.js'), '--port', String(PORT), '--no-key'], {
    cwd: ROOT, env: Object.assign({}, process.env, { WB_DATA: dataDir }), stdio: ['ignore', 'pipe', 'pipe']
  });
  let logs = '';
  child.stdout.on('data', (d) => { logs += d; });
  child.stderr.on('data', (d) => { logs += d; });

  try {
    let up = false;
    for (let i = 0; i < 40; i++) {
      try {
        const r = await fetch(BASE + '/api/ping');
        if (r.ok) { up = true; break; }
      } catch (e) { }
      await sleep(150);
    }
    if (!up) throw new Error('server.js 没有启动：\n' + logs);

    const post = async (p, body) => {
      const r = await fetch(BASE + p, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body)
      });
      let d = {};
      try { d = await r.json(); } catch (e) { }
      return { status: r.status, d };
    };

    let r = await fetch(BASE + '/api/ai/status');
    let d = await r.json();
    assert(r.ok && d.configured === false && d.editable === true, '初始状态未配置、本机可编辑');

    r = await post('/api/ai/grade', { prompt: '批改', images: [TINY] });
    assert(r.status === 400 && r.d.error === 'not-configured', '未配置时拒绝批改');

    r = await post('/api/ai/config', {
      baseUrl: 'http://127.0.0.1:' + mockPort + '/v1',
      model: 'mock-vl', apiKey: 'test-key', timeout: 30
    });
    d = r.d;
    assert(r.status === 200 && d.configured === true && d.keyMasked && !JSON.stringify(d).includes('test-key'), '保存配置但不回传 Key');

    r = await post('/api/ai/test');
    assert(r.status === 200 && r.d.ok && r.d.text === '正常', '连接测试通过');
    assert(sawAuth === 'Bearer test-key', '服务器使用保存的 Key 调用 AI');

    r = await post('/api/ai/grade', { prompt: '请批改 07 号答卷', images: [TINY] });
    assert(r.status === 200 && r.d.ok && r.d.text.includes('"items"'), '图片批改代理返回模型原文', JSON.stringify(r.d));
    assert(sawImages === 1, '图片以 image_url 形式传给模型', 'sawImages=' + sawImages);

    r = await post('/api/ai/grade', { prompt: '请批改', images: [] });
    assert(r.status === 400 && r.d.error === 'bad-images', '拒绝没有图片的批改');
    r = await post('/api/ai/grade', { prompt: '请批改', images: ['not-an-image'] });
    assert(r.status === 400 && r.d.error === 'bad-image', '拒绝非法图片格式');

    const cfgFile = path.join(dataDir, 'ai-config.json');
    assert(fs.existsSync(cfgFile), 'Key 写入 data/ai-config.json');
    const mode = fs.statSync(cfgFile).mode & 0o777;
    assert((mode & 0o077) === 0, '配置文件权限仅本用户可读（0600）', mode.toString(8));

    r = await post('/api/ai/config', { clearKey: true });
    assert(r.status === 200 && r.d.configured === false, '可以清除 Key');
  } finally {
    child.kill('SIGTERM');
    await sleep(300);
    try { mock.close(); } catch (e) { }
    try { fs.rmSync(dataDir, { recursive: true, force: true }); } catch (e) { }
  }

  console.log('\n结果：' + pass + ' 通过，' + fail + ' 失败');
  if (fail) process.exitCode = 1;
}

main().catch((e) => { console.error(e); process.exit(1); });
