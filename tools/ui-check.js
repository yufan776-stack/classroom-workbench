#!/usr/bin/env node
'use strict';
/* 用 Chrome DevTools 协议跑一遍主要界面，截图并收集 JS 异常 */
const fs = require('fs');
const path = require('path');

const OUT = '/tmp/cw-ui';
const URL = 'file:///Users/zhangyuwan/classroom-workbench/index.html';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  let targets = null;
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch('http://127.0.0.1:9222/json/list');
      targets = await res.json();
      if (targets.some((t) => t.type === 'page')) break;
    } catch (e) { }
    await sleep(250);
  }
  const page = targets.find((t) => t.type === 'page');
  if (!page) throw new Error('找不到 Chrome 调试页面');

  const ws = new WebSocket(page.webSocketDebuggerUrl);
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
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
      errors.push(msg.params.args.map((a) => a.value || a.description).join(' '));
    }
  };
  const send = (method, params = {}) => new Promise((res, rej) => {
    const i = ++id;
    pending.set(i, (m) => m.error ? rej(new Error(m.error.message)) : res(m.result));
    ws.send(JSON.stringify({ id: i, method, params }));
  });
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: URL });
  await sleep(1400);
  await send('Runtime.evaluate', { expression: `localStorage.removeItem('banji-workbench-v1'); location.reload()` });
  await sleep(1400);

  const run = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) errors.push('EVAL ' + expr.slice(0, 80) + ' -> ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
    return r.result && r.result.value;
  };
  const shot = async (name) => {
    const r = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(OUT, name + '.png'), Buffer.from(r.data, 'base64'));
    console.log('  ✓ ' + name);
  };
  const reload = async () => { await send('Page.reload', { ignoreCache: true }); await sleep(1200); };

  // 准备一场示例考试和成绩，保证成绩页/学生成绩档案截图有内容
  await run(`(()=>{
    const sts = S.students;
    const key = [
      {no:1,type:'choice',score:3,answer:'B',kp:'电功率'},
      {no:2,type:'fill',score:2,answer:'220',kp:'家庭电路'},
      {no:3,type:'experiment',score:8,answer:'连接电路时开关断开；多次测量取平均值',kp:'欧姆定律'},
      {no:4,type:'calc',score:6,answer:'I=U/R=22A',kp:'欧姆定律'}
    ];
    const scores = {};
    if (sts[0]) scores[sts[0].id] = {items:{1:3,2:2,3:6,4:6},answers:{1:'B',2:'220'},total:17,updatedAt:Date.now()};
    if (sts[1]) scores[sts[1].id] = {items:{1:0,2:2,3:4,4:3},answers:{1:'C',2:'220'},total:9,updatedAt:Date.now()};
    if (sts[2]) scores[sts[2].id] = {items:{1:3,2:0,3:5,4:2},answers:{1:'B',2:'110'},total:10,updatedAt:Date.now()};
    S.exams = [{id:'ex1',name:'第十四章 单元测试',date:dstr(),subject:'物理',key,scores,createdAt:Date.now(),updatedAt:Date.now()}];
    save(true);
  })()`);
  await sleep(300);

  const scenarios = [
    ['class', async () => { }],
    ['students', async () => { await run(`document.querySelector('.nav button[data-page="students"]').click()`); await sleep(300); }],
    ['settings', async () => { await run(`document.querySelector('.nav button[data-page="settings"]').click()`); await sleep(300); }],
    ['settings-ai', async () => {
      await run(`(()=>{
        AI_CFG={checked:true,loading:false,available:true,configured:true,editable:true,baseUrl:'https://dashscope.aliyuncs.com/compatible-mode/v1',model:'qwen-vl-plus',keyMasked:'sk-••••1234',timeout:90,error:''};
        UI.page='settings'; render();
        document.querySelector('#aiSettingsPanel').scrollIntoView({block:'center'});
      })()`);
      await sleep(500);
    }],
    ['attendance', async () => { await run(`document.querySelector('[data-act="mode"][data-mode="attendance"]').click()`); await sleep(300); }],
    ['points', async () => { await run(`document.querySelector('[data-act="mode"][data-mode="points"]').click()`); await sleep(300); }],
    ['homework', async () => { await run(`document.querySelector('[data-act="mode"][data-mode="homework"]').click()`); await sleep(450); }],
    ['homework-list', async () => { await run(`openHomeworkList()`); await sleep(450); }],
    ['homework-missing', async () => {
      await run(`document.querySelector('[data-act="mode"][data-mode="homework"]').click()`);
      await sleep(250);
      await run(`openHomeworkMissing()`);
      await sleep(450);
    }],
    ['exam-list', async () => { await run(`UI.page='exams'; UI.examId=null; render()`); await sleep(450); }],
    ['exam-grid', async () => { await run(`UI.examId='ex1'; UI.page='exams'; render()`); await sleep(500); }],
    ['student-scores', async () => { await run(`openProfile(S.students[0].id); openStudentScores(S.students[0].id)`); await sleep(500); }],
    ['exam-key', async () => {
      await run(`UI.examId='ex1'; UI.page='exams'; render()`);
      await sleep(250);
      await run(`openExamKey()`);
      await sleep(450);
    }],
    ['exam-key-scan', async () => {
      await run(`(()=>{AI_CFG={checked:true,loading:false,available:true,configured:true,editable:true,baseUrl:'https://dashscope.aliyuncs.com/compatible-mode/v1',model:'qwen-vl-plus',keyMasked:'sk-••••1234',timeout:90,error:''};UI.examId='ex1';UI.page='exams';render();openKeyScan();})()`);
      await sleep(500);
    }],
    ['ai-grade', async () => {
      await run(`UI.page='ai'; UI.aiMode='copy'; UI.aiExamId='ex1'; UI.aiSid=S.students[3]&&S.students[3].id; UI.aiReply=''; UI.aiParsed=null; UI.aiError=''; render()`);
      await sleep(450);
    }],
    ['ai-preview', async () => {
      await run(`(()=>{
        UI.page='ai'; UI.aiMode='copy'; UI.aiExamId='ex1'; UI.aiSid=S.students[3].id; UI.aiError='';
        UI.aiReply=JSON.stringify({student:'07',items:[
          {no:1,answer:'B',score:3,max:3,confidence:0.98},
          {no:2,answer:'220',score:2,max:2,confidence:0.92},
          {no:3,answer:'连接电路时开关断开，电压表并联',score:6,max:8,confidence:0.65,note:'步骤不完整，扣接线顺序'},
          {no:4,answer:'I=U/R=22A',score:5,max:6,confidence:0.8}
        ]});
        UI.aiParsed=parseAIGrade(UI.aiReply, aiExam());
        render();
        document.querySelector('.main-scroll').scrollTop=9999;
      })()`);
      await sleep(500);
    }],
    ['seat', async () => {
      await run(`document.querySelector('[data-act="mode"][data-mode="seat"]').click()`);
      await sleep(200);
      await run(`document.querySelectorAll('.seat.has')[0].dispatchEvent(new MouseEvent('click',{bubbles:true}))`);
      await sleep(400);
    }],
    ['profile', async () => {
      await run(`document.querySelectorAll('.seat.has')[0].dispatchEvent(new MouseEvent('click',{bubbles:true}))`);
      await sleep(500);
    }],
    ['profile-growth', async () => {
      await run(`openProfile(S.students[0].id)`);
      await sleep(300);
      await run(`document.querySelector('.drawer-body').scrollTop=9999`);
      await sleep(350);
    }],
    ['hover-nocard', async () => {
      await run(`document.querySelectorAll('.seat.has')[3].dispatchEvent(new MouseEvent('mouseover',{bubbles:true}))`);
      await sleep(400);
      await run(`if (document.querySelector('.hcard')) throw new Error('悬浮卡仍然存在')`);
    }],
    ['add', async () => {
      await run(`document.querySelector('.nav button[data-page="students"]').click()`);
      await sleep(200);
      await run(`document.querySelector('[data-act="student-add"]').click()`);
      await sleep(400);
    }],
    ['import', async () => {
      await run(`document.querySelector('.nav button[data-page="students"]').click()`);
      await sleep(200);
      await run(`document.querySelector('[data-act="goto-import"]').click()`);
      await sleep(400);
    }],
    ['pick', async () => {
      await run(`document.querySelector('[data-act="random-pick"]').click()`);
      await sleep(1900);
    }],
    ['point-pop', async () => {
      await run(`document.querySelector('[data-act="mode"][data-mode="points"]').click()`);
      await sleep(200);
      await run(`document.querySelectorAll('.seat.has')[2].dispatchEvent(new MouseEvent('click',{bubbles:true}))`);
      await sleep(400);
    }],
    ['pets', async () => {
      await run(`document.querySelector('[data-act="mode"][data-mode="pets"]').click()`);
      await sleep(500);
    }],
    ['pet-detail', async () => {
      await run(`document.querySelector('[data-act="mode"][data-mode="pets"]').click()`);
      await sleep(300);
      await run(`document.querySelector('.pet-card[data-act="pet-open"]').click()`);
      await sleep(500);
    }],
    ['pet-picker', async () => {
      await run(`document.querySelector('[data-act="mode"][data-mode="pets"]').click()`);
      await sleep(300);
      await run(`document.querySelector('[data-act="pet-adopt"]').click()`);
      await sleep(500);
    }],
    ['plog-delete', async () => {
      await run(`(()=>{const s=S.students.find(x=>S.points.some(p=>p.sid===x.id)); openPointLog(s.id);})()`);
      await sleep(300);
      await run(`document.querySelector('.log-del').dispatchEvent(new MouseEvent('click',{bubbles:true}))`);
      await sleep(300);
    }],
    ['timetable', async () => {
      await run(`document.querySelector('.nav button[data-page="timetable"]').click()`);
      await sleep(400);
    }],
    ['timetable-klass', async () => {
      await run(`document.querySelector('.nav button[data-page="timetable"]').click()`);
      await sleep(250);
      await run(`document.querySelector('[data-act="tt-view"][data-view="klass"]').click()`);
      await sleep(350);
    }],
    ['timetable-cell', async () => {
      await run(`document.querySelector('.nav button[data-page="timetable"]').click()`);
      await sleep(250);
      await run(`document.querySelector('.tt-desk .tt-cell').dispatchEvent(new MouseEvent('click',{bubbles:true}))`);
      await sleep(350);
    }],
    ['timetable-import', async () => {
      await run(`document.querySelector('.nav button[data-page="timetable"]').click()`);
      await sleep(250);
      await run(`document.querySelector('[data-act="tt-import"]').click()`);
      await sleep(350);
    }],
    ['teacher-view', async () => {
      await run(`setTeacherView(true)`);
      await sleep(600);
    }],
    ['group-board', async () => {
      await run(`document.querySelector('[data-act="mode"][data-mode="points"]').click()`);
      await sleep(250);
      await run(`document.querySelector('[data-act="group-board"]').click()`);
      await sleep(450);
    }],
    ['group-board-net', async () => {
      await run(`openGroupBoard(0,'net')`);
      await sleep(400);
    }],
    ['ai-api', async () => {
      await run(`(()=>{
        const gif='data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==';
        AI_CFG={checked:true,loading:false,available:true,configured:true,editable:true,baseUrl:'https://dashscope.aliyuncs.com/compatible-mode/v1',model:'qwen-vl-plus',keyMasked:'sk-••••1234',timeout:90,error:''};
        UI.page='ai'; UI.aiMode='api'; UI.aiExamId='ex1'; UI.aiSid=S.students[3].id; UI.aiImages=[gif]; UI.aiReply=''; UI.aiParsed=null; UI.aiError=''; render();
      })()`);
      await sleep(500);
    }],
    ['ai-mobile', async () => {
      await run(`(()=>{
        const gif='data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==';
        AI_CFG={checked:true,loading:false,available:true,configured:true,editable:false,baseUrl:'',model:'qwen-vl-plus',keyMasked:'sk-••••1234',timeout:90,error:''};
        UI.page='ai'; UI.aiMode='api'; UI.aiExamId='ex1'; UI.aiSid=S.students[3].id; UI.aiImages=[gif]; UI.aiReply=JSON.stringify({student:'04',items:[{no:1,answer:'B',score:3,max:3,confidence:.98},{no:2,answer:'220',score:2,max:2,confidence:.9},{no:3,answer:'开关断开，电压表并联',score:6,max:8,confidence:.66,note:'步骤不完整'},{no:4,answer:'I=U/R=22A',score:5,max:6,confidence:.8}]});
        UI.aiParsed=parseAIGrade(UI.aiReply, aiExam()); UI.aiError=''; render();
      })()`);
      await sleep(350);
      await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
      await sleep(500);
    }]
  ];

  for (const [name, fn] of scenarios) {
    await reload();
    try { await fn(); } catch (e) { errors.push(name + ': ' + e.message); }
    await shot(name);
    await run(`localStorage.removeItem('banji-workbench-view')`);
  }

  console.log('\nJS 异常：' + (errors.length ? '\n - ' + [...new Set(errors)].join('\n - ') : '无'));
  ws.close();
}

main().catch((e) => { console.error(e); process.exit(1); });
