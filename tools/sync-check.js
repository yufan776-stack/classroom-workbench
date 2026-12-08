#!/usr/bin/env node
'use strict';
/* 验证「办公电脑 ↔ 希沃白板」实时同步：启动临时服务器，开两个页面互相同步 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');

const PORT = 8799;
const DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'cw-sync-'));
const URL = 'http://127.0.0.1:' + PORT;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitPing() {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(URL + '/api/ping');
      if (r.ok) return;
    } catch (e) { }
    await sleep(200);
  }
  throw new Error('同步服务器没有启动');
}

async function newPage(url) {
  const r = await fetch('http://127.0.0.1:9222/json/new?' + encodeURIComponent(url), { method: 'PUT' });
  if (!r.ok) throw new Error('无法新建 Chrome 页面');
  return await r.json();
}

async function connect(target) {
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0;
  const pending = new Map();
  const errors = [];
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); return; }
    if (msg.method === 'Runtime.exceptionThrown') {
      const d = msg.params.exceptionDetails;
      errors.push((d.exception && (d.exception.description || d.exception.value)) || d.text);
    }
  };
  const send = (method, params = {}) => new Promise((res, rej) => {
    const i = ++id;
    pending.set(i, (m) => m.error ? rej(new Error(m.error.message)) : res(m.result));
    ws.send(JSON.stringify({ id: i, method, params }));
  });
  const ev = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception && r.exceptionDetails.exception.description) || r.exceptionDetails.text);
    return r.result.value;
  };
  await send('Runtime.enable');
  await send('Page.enable');
  return { ws, send, ev, errors };
}

async function main() {
  const srv = spawn(process.execPath, [path.join(__dirname, '..', 'server.js'), '--port', String(PORT), '--no-key'], {
    env: Object.assign({}, process.env, { WB_DATA: DATA }),
    stdio: ['ignore', 'pipe', 'pipe']
  });
  let pass = 0, fail = 0;
  const ok = (name, cond) => { if (cond) { pass++; console.log('  ✓ ' + name); } else { fail++; console.log('  ✗ ' + name); } };
  const pages = [];
  try {
    await waitPing();

    // 先开白板：服务器为空时不能凭空建立数据
    const tb = await newPage(URL + '/?view=1');
    pages.push(tb);
    const B = await connect(tb);
    await sleep(1400);
    const empty = await (await fetch(URL + '/api/state')).json();
    ok('白板先打开不会凭空建立数据', empty.state === null && await B.ev('SYNC.status') === 'on');

    const ta = await newPage(URL + '/');
    pages.push(ta);
    const A = await connect(ta);
    await sleep(1600);

    ok('两个页面都连上同步', await A.ev('SYNC.status') === 'on' && await B.ev('SYNC.status') === 'on');
    ok('白板页是只读投屏模式', await B.ev('RO===true && document.body.classList.contains("ro") && document.querySelector("#app").classList.contains("view-only")'));
    ok('办公电脑有 46 名学生', await A.ev('S.students.length') === 46);
    ok('白板也显示 46 名学生', await B.ev('S.students.length') === 46);

    // 办公电脑改名 → 白板实时收到
    await A.ev(`(()=>{S.settings.className='同步测试班'; save(true);})()`);
    await sleep(900);
    ok('办公电脑修改实时推到白板', await B.ev(`S.settings.className==='同步测试班'`));

    // 办公电脑加分 → 白板实时收到
    const sid = await A.ev(`S.students[0].id`);
    const p0 = await B.ev(`pointsOf(${JSON.stringify(sid)})`);
    await A.ev(`addPoint(${JSON.stringify(sid)},1,'同步测试')`);
    await sleep(900);
    ok('点评分数实时同步', await B.ev(`pointsOf(${JSON.stringify(sid)})`) === p0 + 1);

    // 白板只读：点座位不会改考勤
    const bsid = await B.ev(`document.querySelectorAll('.seat.has')[0].dataset.sid`);
    const batt = await B.ev(`attOf(${JSON.stringify(bsid)})`);
    await B.ev(`(()=>{document.querySelector('[data-act="mode"][data-mode="attendance"]').click(); document.querySelectorAll('.seat.has')[0].dispatchEvent(new MouseEvent('click',{bubbles:true}));})()`);
    await sleep(400);
    ok('白板点座位不会修改考勤', await B.ev(`attOf(${JSON.stringify(bsid)})`) === batt);

    // 白板点名 → 办公电脑收到（双向同步）
    await B.send('Page.bringToFront');
    await sleep(250);
    await B.ev(`document.querySelector('[data-act="mode"][data-mode="daily"]').click()`);
    await B.ev(`document.querySelector('[data-act="random-pick"]').click()`);
    let picked = null;
    for (let i = 0; i < 50 && !picked; i++) { picked = await B.ev('Cls.pick'); if (!picked) await sleep(150); }
    let apick = null;
    for (let i = 0; i < 30; i++) {
      apick = await A.ev(`S.picks[S.picks.length-1]`);
      if (picked && apick === picked) break;
      await sleep(150);
    }
    ok('白板随机点名结果同步回办公电脑', !!picked && apick === picked);

    // 办公电脑换布局 → 白板实时更新
    await A.ev(`(()=>{const s=document.querySelector('.nav button[data-page="settings"]'); s&&s.click();})()`);
    await sleep(300);
    await A.ev(`(()=>{const el=document.querySelector('[data-chg="rows"]'); el.value='5'; el.dispatchEvent(new Event('change',{bubbles:true}));})()`);
    await sleep(900);
    ok('教室布局修改实时同步', await B.ev('S.settings.rows') === 5);

    // 服务器持久化 + 版本冲突
    const saved = await (await fetch(URL + '/api/state')).json();
    ok('服务器保存了最新数据', saved.rev >= 3 && saved.state.settings.rows === 5);
    const stale = await fetch(URL + '/api/state', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rev: 0, state: saved.state })
    });
    ok('旧版本写入被拒绝（409）', stale.status === 409);

    const errs = [...A.errors, ...B.errors];
    console.log('JS 异常：' + (errs.length ? '\n - ' + [...new Set(errs)].join('\n - ') : '无'));
    if (errs.length) fail++;
  } catch (e) {
    console.error(e);
    fail++;
  } finally {
    for (const p of pages) { try { await fetch('http://127.0.0.1:9222/json/close/' + p.id); } catch (e) { } }
    srv.kill();
    await sleep(300);
    try { fs.rmSync(DATA, { recursive: true, force: true }); } catch (e) { }
    console.log(`\n结果：${pass} 通过，${fail} 失败`);
    if (fail) process.exitCode = 1;
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
