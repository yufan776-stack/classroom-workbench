#!/usr/bin/env node
'use strict';
/* 通过 CDP 走一遍关键操作，断言数据状态 */
const URL = 'file:///Users/zhangyuwan/classroom-workbench/index.html';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  let targets = null;
  for (let i = 0; i < 40; i++) {
    try { targets = await (await fetch('http://127.0.0.1:9222/json/list')).json(); if (targets.some((t) => t.type === 'page')) break; } catch (e) { }
    await sleep(250);
  }
  const page = targets.find((t) => t.type === 'page');
  if (!page) throw new Error('找不到 Chrome 调试页面');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0; const pending = new Map(); const errors = [];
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
  await send('Runtime.enable');
  await send('Page.enable');
  await send('Page.navigate', { url: URL });
  await sleep(1400);
  await send('Runtime.evaluate', { expression: `localStorage.removeItem('banji-workbench-v1'); localStorage.removeItem('banji-qbank-v1')` });
  await send('Page.reload', { ignoreCache: true });
  await sleep(1200);

  const ev = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception && r.exceptionDetails.exception.description) || r.exceptionDetails.text);
    return r.result.value;
  };
  let pass = 0, fail = 0;
  const ok = (name, cond) => { if (cond) { pass++; console.log('  ✓ ' + name); } else { fail++; console.log('  ✗ ' + name); } };
  const click = (sel) => ev(`document.querySelector(${JSON.stringify(sel)}).dispatchEvent(new MouseEvent('click',{bubbles:true}))`);
  const seatClick = (sel, i) => ev(`document.querySelectorAll(${JSON.stringify(sel)})[${i}].dispatchEvent(new MouseEvent('click',{bubbles:true}))`);

  ok('示例班级 46 人', await ev('S.students.length') === 46);
  ok('座位渲染 46 个', await ev(`document.querySelectorAll('.seat.has').length`) === 46);
  ok('示例班级覆盖 9 个小组', await ev(`GROUPS.length===9 && new Set(S.students.map(s=>groupIdx(s.group))).size===9`));
  ok('每位学生都有小组号坎肩', await ev(`document.querySelectorAll('.seat.has .g-bib text').length===46`));
  ok('题库/组卷入口已从主界面分离', await ev(`!document.querySelector('.nav button[data-page="qbank"]')`));

  // 考勤四态循环（第 4 个座位，示例里是出勤）
  await click('[data-act="mode"][data-mode="attendance"]');
  const sid4 = await ev(`document.querySelectorAll('.seat.has')[3].dataset.sid`);
  const cyc = [];
  for (let i = 0; i < 4; i++) {
    await seatClick('.seat.has', 3);
    await sleep(120);
    cyc.push(await ev(`(S.attendance[dstr()]||{})[${JSON.stringify(sid4)}]||'present'`));
  }
  ok('考勤循环 请假→缺勤→迟到→出勤', JSON.stringify(cyc) === JSON.stringify(['leave', 'absent', 'late', 'present']));

  // 点评 +1
  await click('[data-act="mode"][data-mode="points"]');
  const before = await ev(`pointsOf(${JSON.stringify(sid4)})`);
  await seatClick('.seat.has', 3);
  await sleep(150);
  await click('#pointPop [data-act="point-add"][data-delta="1"]');
  await sleep(250);
  const after = await ev(`pointsOf(${JSON.stringify(sid4)})`);
  ok('点评加 1 分', after === before + 1);
  ok('点评浮层已关闭', await ev(`!document.querySelector('#pointPop')`));

  // 自定义理由 + 自定义分数，并自动存为常用理由
  await seatClick('.seat.has', 3); await sleep(180);
  const beforeC = await ev(`pointsOf(${JSON.stringify(sid4)})`);
  await ev(`(()=>{document.querySelector('#ptReason').value='主动整理书架';document.querySelector('#ptDelta').value='3';document.querySelector('[data-act="point-custom"]').click()})()`);
  await sleep(300);
  ok('自定义理由和分数', await ev(`pointsOf(${JSON.stringify(sid4)})===${beforeC + 3} && S.settings.customReasons.some(x=>x.t==='主动整理书架'&&x.d===3)`));
  await seatClick('.seat.has', 3); await sleep(200);
  ok('自定义理由进入常用理由', await ev(`[...document.querySelectorAll('#pointPop .chips button')].some(b=>b.textContent.includes('主动整理书架'))`));
  ok('点评选项含 +0.5 分', await ev(`[...document.querySelectorAll('#pointPop .chips button')].some(b=>b.textContent.includes('+0.5'))`));
  // 0.5 分快捷选项
  const beforeHalf = await ev(`pointsOf(${JSON.stringify(sid4)})`);
  await click('#pointPop [data-act="point-add"][data-delta="0.5"]'); await sleep(250);
  ok('快捷加 0.5 分', await ev(`pointsOf(${JSON.stringify(sid4)})===${beforeHalf + 0.5}`));
  // 自定义小数扣分 -1.5
  await seatClick('.seat.has', 3); await sleep(200);
  const beforeNeg = await ev(`pointsOf(${JSON.stringify(sid4)})`);
  await ev(`(()=>{document.querySelector('#ptReason').value='小额扣分';document.querySelector('#ptDelta').value='-1.5';document.querySelector('[data-act="point-custom"]').click()})()`);
  await sleep(300);
  ok('自定义小数扣分', await ev(`pointsOf(${JSON.stringify(sid4)})===${beforeNeg - 1.5} && S.settings.customReasons.some(x=>x.t==='小额扣分'&&x.d===-1.5)`));
  // 加分明细
  await ev(`openPointLog(${JSON.stringify(sid4)})`); await sleep(250);
  ok('加分明细弹窗打开', await ev(`!!document.querySelector('.plog-stats') && document.querySelectorAll('.plog-day').length>0`));
  const allRows = await ev(`document.querySelectorAll('.plog-list .log-item').length`);
  await click('[data-act="plog-filter"][data-f="up"]'); await sleep(200);
  const upRows = await ev(`document.querySelectorAll('.plog-list .log-item').length`);
  await click('[data-act="plog-filter"][data-f="down"]'); await sleep(200);
  const downRows = await ev(`document.querySelectorAll('.plog-list .log-item').length`);
  ok('明细支持加分 / 扣分筛选', upRows > 0 && downRows > 0 && upRows + downRows === allRows);
  ok('明细显示 -1.5 分记录', await ev(`[...document.querySelectorAll('.plog-list .p')].some(e=>e.textContent==='-1.5')`));
  // 删除 + 撤销
  await ev(`openPointLog(${JSON.stringify(sid4)})`); await sleep(200);
  const delId = await ev(`document.querySelector('.log-del').dataset.id`);
  const delCount = await ev(`S.points.filter(p=>p.sid===${JSON.stringify(sid4)}).length`);
  await click(`.log-del[data-id="${delId}"]`); await sleep(200);
  ok('删除前先确认', await ev(`!!document.querySelector('.log-item.confirm') && !S.pointsDeleted.includes(${JSON.stringify(delId)})`));
  await click(`[data-act="plog-del"][data-id="${delId}"]`); await sleep(300);
  ok('删除一条加分记录', await ev(`!S.points.some(p=>p.id===${JSON.stringify(delId)}) && S.pointsDeleted.includes(${JSON.stringify(delId)})`));
  ok('删除后出现撤销按钮', await ev(`!!document.querySelector('.toast.action .toast-act')`));
  await ev(`document.querySelector('.toast.action .toast-act').click()`); await sleep(300);
  ok('撤销后恢复记录并移除墓碑', await ev(`S.points.some(p=>p.id===${JSON.stringify(delId)}) && !S.pointsDeleted.includes(${JSON.stringify(delId)}) && S.points.filter(p=>p.sid===${JSON.stringify(sid4)}).length===${delCount}`));
  await ev(`closeModal()`);
  ok('鼠标悬停不再弹出悬浮卡', await ev(`(()=>{document.querySelectorAll('.seat.has')[3].dispatchEvent(new MouseEvent('mouseover',{bubbles:true}));return !document.querySelector('.hcard')})()`));

  // 档案抽屉 + 在里面加分后刷新
  await click('[data-act="mode"][data-mode="daily"]');
  await seatClick('.seat.has', 3);
  await sleep(300);
  ok('档案抽屉打开', await ev(`!!document.querySelector('.drawer')`));
  const pBefore = await ev(`pointsOf(${JSON.stringify(sid4)})`);
  await click('.drawer [data-act="point-add"][data-delta="1"]');
  await sleep(250);
  ok('抽屉里加分后仍打开并刷新', await ev(`!!document.querySelector('.drawer') && document.querySelector('.drawer .drawer-sub').textContent.includes(String(pointsOf(${JSON.stringify(sid4)}))) && pointsOf(${JSON.stringify(sid4)}) === ${pBefore + 1}`));
  await ev(`(()=>{const t=document.querySelector('#noteText'); t.value='测试成长记录'; document.querySelector('[data-act="note-add"]').click();})()`);
  await sleep(250);
  ok('成长记录保存', await ev(`S.notes.some(n=>n.sid===${JSON.stringify(sid4)} && n.text==='测试成长记录')`));
  await click('.drawer [data-act="close-drawer"]');

  // ---------- v0.10 作业登记 ----------
  await click('[data-act="mode"][data-mode="homework"]'); await sleep(300);
  ok('作业模式有新建入口', await ev(`!!document.querySelector('[data-act="hw-new"]')`));
  ok('示例班级自带一份作业', await ev(`S.homeworks.length>=1 && !!currentHomework()`));
  const hwN0 = await ev(`S.homeworks.length`);
  await click('[data-act="hw-new"]'); await sleep(250);
  ok('新建作业弹窗打开', await ev(`!!document.querySelector('#hwTitle') && !!document.querySelector('#hwType')`));
  await ev(`(()=>{document.querySelector('#hwTitle').value='测试作业';document.querySelector('#hwType').value='书面作业';document.querySelector('#hwDue').value=dstr();document.querySelector('[data-act="hw-save"]').click()})()`);
  await sleep(400);
  ok('创建作业并进入登记模式', await ev(`S.homeworks.length===${hwN0 + 1} && Cls.mode==='homework' && currentHomework().title==='测试作业'`));
  const hwSid = await ev(`S.students[4].id`);
  const hwCyc = [];
  for (let i = 0; i < 5; i++) {
    await ev(`document.querySelector('.seat[data-sid="${hwSid}"]').dispatchEvent(new MouseEvent('click',{bubbles:true}))`);
    await sleep(140);
    hwCyc.push(await ev(`(()=>{const r=hwRecOf(currentHomework(), ${JSON.stringify(hwSid)});return r?r.st:null})()`));
  }
  ok('点学生循环 已交→优秀→需订正→未交→清空', JSON.stringify(hwCyc) === JSON.stringify(['done', 'excellent', 'revise', 'missing', null]));
  await ev(`document.querySelector('.seat[data-sid="${hwSid}"]').dispatchEvent(new MouseEvent('click',{bubbles:true}))`); await sleep(220);
  ok('座位显示作业状态徽标', await ev(`document.querySelector('.seat[data-sid="${hwSid}"] .badge').textContent.includes('已交')`));
  ok('作业统计已交人数', await ev(`hwStats(currentHomework()).done>=1 && hwStats(currentHomework()).submitted===1`));
  await ev(`window.confirm=()=>true`);
  await click('[data-act="hw-all"]'); await sleep(350);
  ok('全部已交跳过请假缺勤', await ev(`(()=>{const hw=currentHomework(),s=hwStats(hw);const away=S.students.filter(x=>['leave','absent'].includes(attOf(x.id)));return s.submitted===S.students.length-away.length && away.every(x=>!hwRecOf(hw,x.id));})()`));
  const hwHid = await ev(`currentHomework().id`);
  await ev(`(()=>{const hw=hwById(${JSON.stringify(hwHid)});hw.records[${JSON.stringify(hwSid)}]={st:'missing',ts:Date.now()};save();renderClass();renderRail();})()`);
  await click('[data-act="hw-missing"]'); await sleep(300);
  ok('未交名单弹窗打开并列出未交', await ev(`!!document.querySelector('.hw-group') && document.querySelector('.hw-group').textContent.includes('未交') && document.querySelector('.hw-person').textContent.includes(stName(${JSON.stringify(hwSid)}))`));
  await click(`[data-act="hw-mark"][data-sid="${hwSid}"]`); await sleep(300);
  ok('未交名单可一键标为已交', await ev(`hwRecOf(currentHomework(), ${JSON.stringify(hwSid)}).st==='done'`));
  await ev(`closeModal()`);

  // ---------- v0.10 档案扩展 + 成长记录类型 ----------
  await ev(`openEdit(${JSON.stringify(hwSid)})`); await sleep(250);
  await ev(`(()=>{document.querySelector('#f-parentName').value='测试家长';document.querySelector('#f-parentRel').value='母亲';document.querySelector('#f-phone').value='13900000000';document.querySelector('#f-dorm').value='住宿';document.querySelector('#f-family').value='三口之家';document.querySelector('#f-health').value='无';document.querySelector('#f-study').value='数学较好';document.querySelector('#f-traits').value='画画';document.querySelector('[data-act="student-update"]').click()})()`);
  await sleep(350);
  ok('档案扩展字段保存', await ev(`(()=>{const s=studentById(${JSON.stringify(hwSid)});return s.parentName==='测试家长'&&s.parentRel==='母亲'&&s.phone==='13900000000'&&s.dorm==='住宿'&&s.family==='三口之家'&&s.health==='无'&&s.study==='数学较好'&&s.traits==='画画'})()`));
  await ev(`openProfile(${JSON.stringify(hwSid)})`); await sleep(250);
  ok('档案抽屉显示家长和家庭情况', await ev(`(()=>{const t=document.querySelector('.drawer').textContent;return t.includes('测试家长')&&t.includes('三口之家')&&t.includes('住宿')})()`));
  await ev(`document.querySelector('[data-act="note-kind"][data-k="award"]').click()`); await sleep(120);
  ok('成长记录类型可切换', await ev(`UI.noteKind==='award' && document.querySelector('[data-act="note-kind"][data-k="award"]').classList.contains('on')`));
  await ev(`(()=>{document.querySelector('#noteText').value='测试获奖记录';document.querySelector('#noteDate').value='2026-11-01';document.querySelector('[data-act="note-add"]').click()})()`);
  await sleep(320);
  ok('成长记录保存类型和日期', await ev(`S.notes.some(n=>n.sid===${JSON.stringify(hwSid)}&&n.text==='测试获奖记录'&&n.kind==='award'&&n.date==='2026-11-01')`));
  ok('抽屉显示成长记录类型', await ev(`document.querySelector('.drawer').textContent.includes('获奖') && document.querySelector('.drawer').textContent.includes('测试获奖记录')`));
  ok('档案显示作业记录', await ev(`document.querySelector('.drawer').textContent.includes('测试作业') && !!document.querySelector('.drawer .hw-mini')`));
  const gid = await ev(`S.notes.find(n=>n.text==='测试获奖记录').id`);
  await ev(`window.confirm=()=>true`);
  await click(`[data-act="note-del"][data-id="${gid}"]`); await sleep(300);
  ok('删除成长记录并留墓碑', await ev(`!S.notes.some(n=>n.id===${JSON.stringify(gid)}) && S.notesDeleted.includes(${JSON.stringify(gid)})`));
  await ev(`closeModal()`);
  await ev(`deleteHomework(${JSON.stringify(hwHid)})`); await sleep(300);
  ok('删除作业并留墓碑', await ev(`!S.homeworks.some(h=>h.id===${JSON.stringify(hwHid)}) && S.homeworksDeleted.includes(${JSON.stringify(hwHid)})`));
  await ev(`closeModal()`);
  await sleep(150);

  // 随机点名
  await click('[data-act="random-pick"]');
  await sleep(1700);
  ok('随机点名有结果', await ev(`!!document.querySelector('.pick-card')`));
  await click('[data-act="pick-close"]');
  await click('[data-act="random-pick"]'); await sleep(150);
  await click('.nav button[data-page="students"]'); await sleep(1700);
  ok('点名途中切换页面不会覆盖当前页', await ev(`UI.page==='students' && !!document.querySelector('.tbl') && !document.querySelector('.class-page')`));
  await click('.nav button[data-page="class"]'); await sleep(300);

  // 排座：互换
  await click('[data-act="mode"][data-mode="seat"]');
  await sleep(200);
  const k0 = await ev(`document.querySelectorAll('.seat.has')[0].dataset.seat`);
  const k1 = await ev(`document.querySelectorAll('.seat.has')[1].dataset.seat`);
  const s0 = await ev(`S.seats[${JSON.stringify(k0)}]`);
  const s1 = await ev(`S.seats[${JSON.stringify(k1)}]`);
  await seatClick('.seat.has', 0); await sleep(150); await seatClick('.seat.has', 1); await sleep(200);
  ok('两个座位互换', await ev(`S.seats[${JSON.stringify(k0)}]===${JSON.stringify(s1)} && S.seats[${JSON.stringify(k1)}]===${JSON.stringify(s0)}`));

  // 打乱 + 撤销
  const snapshot = await ev('JSON.stringify(S.seats)');
  await click('[data-act="seat-shuffle"]'); await sleep(250);
  ok('随机打乱生效', await ev('JSON.stringify(S.seats)') !== snapshot);
  await click('[data-act="seat-undo"]'); await sleep(250);
  ok('撤销恢复座位', await ev('JSON.stringify(S.seats)') === snapshot);

  // 缩小布局后出现未排座，再一键安排
  await click('.nav button[data-page="settings"]'); await sleep(200);
  await ev(`(()=>{const s=document.querySelector('[data-chg="rows"]'); s.value='5'; s.dispatchEvent(new Event('change',{bubbles:true}));})()`);
  await sleep(300);
  ok('改成 5 排后有 6 人未排座', await ev(`S.settings.rows===5 && S.students.filter(s=>!seatOf(s.id)).length===6`));
  await ev(`(()=>{const s=document.querySelector('[data-sch="0"][data-field="start"]'); s.value='09:00'; s.dispatchEvent(new Event('change',{bubbles:true})); const e=document.querySelector('[data-sch="0"][data-field="end"]'); e.value='09:45'; e.dispatchEvent(new Event('change',{bubbles:true})); const n=document.querySelector('[data-sch="0"][data-field="name"]'); n.value='班会'; n.dispatchEvent(new Event('change',{bubbles:true}));})()`);
  await sleep(200);
  ok('课程时间和科目可修改', await ev(`S.settings.schedule[0].start==='09:00' && S.settings.schedule[0].end==='09:45' && S.settings.schedule[0].name==='班会'`));
  const schN = await ev('S.settings.schedule.length');
  await click('[data-act="sched-add"]'); await sleep(250);
  ok('可以添加一节课程', await ev(`S.settings.schedule.length===${schN + 1}`));
  await click(`[data-act="sched-del"][data-i="${schN}"]`); await sleep(250);
  ok('可以删除一节课程', await ev(`S.settings.schedule.length===${schN}`));
  await ev(`(()=>{const s=document.querySelector('[data-chg="rows"]'); s.value='6'; s.dispatchEvent(new Event('change',{bubbles:true}));})()`);
  await sleep(300);
  await click('.nav button[data-page="class"]'); await sleep(250);
  await click('[data-act="mode"][data-mode="seat"]'); await sleep(200);
  ok('出现“安排未排座”按钮', await ev(`!!document.querySelector('[data-act="seat-fill"]')`));
  await click('[data-act="seat-fill"]'); await sleep(250);
  ok('一键安排后全部有座位', await ev(`S.students.every(s=>seatOf(s.id))`));

  // 选中有人的座位，再点空位 → 移过去
  await click('.nav button[data-page="class"]'); await sleep(250);
  await click('[data-act="mode"][data-mode="seat"]'); await sleep(200);
  const occ = await ev(`document.querySelector('.seat.has').dataset.seat`);
  const occSid = await ev(`S.seats[${JSON.stringify(occ)}]`);
  const empty = await ev(`document.querySelector('.seat.empty').dataset.seat`);
  await ev(`document.querySelector('.seat.has').dispatchEvent(new MouseEvent('click',{bubbles:true}))`); await sleep(150);
  await ev(`document.querySelector('.seat.empty').dispatchEvent(new MouseEvent('click',{bubbles:true}))`); await sleep(250);
  ok('可以把学生移到空座位', await ev(`S.seats[${JSON.stringify(empty)}]===${JSON.stringify(occSid)} && !S.seats[${JSON.stringify(occ)}]`));

  // 排座：整组拖动换位（保持组内相对位置）
  const grpRes = await ev(`(()=>{
    const L = layout();
    const movesOf = (sid) => {
      const a = seatPos(seatOf(sid)), out = [];
      for (let dr=-2; dr<=2; dr++) for (let dc=-2; dc<=2; dc++) {
        if (!dr && !dc) continue;
        const r=a.r+dr, c=a.c+dc;
        if (r<0||r>=L.rows||c<0||c>=L.pairs*2) continue;
        const p = groupDragPlan(sid, r+'-'+c);
        if (p && !p.bad) out.push(r+'-'+c);
      }
      return out;
    };
    const cand = S.students.find(s=>seatOf(s.id) && groupSeatKeys(s.id).length>1 && movesOf(s.id).length);
    if (!cand) return {ok:false,why:'没有能整体移动的小组'};
    const sid = cand.id, dest = movesOf(sid)[0];
    const before = JSON.parse(JSON.stringify(S.seats));
    const src = seatOf(sid), a = seatPos(src);
    const keys = groupSeatKeys(sid).slice();
    const d = seatPos(dest), dr = d.r-a.r, dc = d.c-a.c;
    const applied = applyGroupDrag(sid, dest);
    const same = keys.every(k=>{ const p=seatPos(k); return S.seats[(p.r+dr)+'-'+(p.c+dc)]===before[k]; });
    const vals = Object.values(S.seats);
    const intact = vals.length === Object.values(before).length && new Set(vals).size === vals.length;
    window.__grpBefore = JSON.stringify(before);
    return {ok: !!applied && same && intact && S.seats[dest]===before[src], sid, src, dest, n:keys.length};
  })()`);
  ok('整组拖动：组内相对位置不变', grpRes.ok === true);
  ok('整组拖动后可撤销', await ev(`(()=>{const b=window.__grpBefore;undoSeats();return JSON.stringify(S.seats)===b})()`) === true);

  // 排座：真实指针拖动一次（走 UI 事件）
  const dragUi = await ev(`(()=>{
    const L = layout();
    const movesOf = (sid) => {
      const a = seatPos(seatOf(sid)), out = [];
      for (let dr=-2; dr<=2; dr++) for (let dc=-2; dc<=2; dc++) {
        if (!dr && !dc) continue;
        const r=a.r+dr, c=a.c+dc;
        if (r<0||r>=L.rows||c<0||c>=L.pairs*2) continue;
        const p = groupDragPlan(sid, r+'-'+c);
        if (p && !p.bad) out.push(r+'-'+c);
      }
      return out;
    };
    let sid = null, src = null, dest = null, dstEl = null;
    outer: for (const s of S.students) {
      if (!seatOf(s.id) || groupSeatKeys(s.id).length < 2) continue;
      for (const dk of movesOf(s.id)) {
        const el = document.querySelector('.seat[data-seat="'+dk+'"]');
        if (!el) continue;
        const br = el.getBoundingClientRect();
        const hit = document.elementFromPoint(br.left+br.width/2, br.top+br.height/2);
        const hs = hit && hit.closest('.seat');
        if (hs && hs.dataset.seat === dk) { sid = s.id; src = seatOf(sid); dest = dk; dstEl = el; break outer; }
      }
    }
    if (!dest) return {ok:false,why:'没有可拖到且未被遮挡的目标'};
    const stage = document.querySelector('#stage');
    const sr = document.querySelector('.seat[data-seat="'+src+'"]').getBoundingClientRect();
    const dr2 = dstEl.getBoundingClientRect();
    const ax = sr.left+sr.width/2, ay = sr.top+sr.height/2;
    const bx = dr2.left+dr2.width/2, by = dr2.top+dr2.height/2;
    const opts = (x,y)=>({pointerId:11,pointerType:'mouse',isPrimary:true,bubbles:true,cancelable:true,clientX:x,clientY:y});
    document.querySelector('.seat[data-seat="'+src+'"]').dispatchEvent(new PointerEvent('pointerdown', opts(ax,ay)));
    stage.dispatchEvent(new PointerEvent('pointermove', opts(bx,by)));
    stage.dispatchEvent(new PointerEvent('pointerup', opts(bx,by)));
    return {ok: seatOf(sid)===dest, sid, src, dest, at: seatOf(sid)};
  })()`);
  ok('拖动学生可以整组换到目标位置', dragUi.ok === true);

  // 待办回车添加
  await click('[data-act="mode"][data-mode="daily"]'); await sleep(200);
  const todoN = await ev('S.todos.length');
  await ev(`(()=>{const t=document.querySelector('#todoNew'); t.value='测试待办'; t.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));})()`);
  await sleep(250);
  ok('待办回车添加', await ev('S.todos.length') === todoN + 1);

  // 搜索
  await ev(`(()=>{const s=document.querySelector('#sideSearch'); s.value='徐'; s.dispatchEvent(new Event('input',{bubbles:true}));})()`);
  await sleep(300);
  ok('侧栏搜索跳到名单并过滤', await ev(`UI.page==='students' && document.querySelectorAll('.tbl tbody tr').length>0 && document.querySelectorAll('.tbl tbody tr').length<46`));
  await ev(`(()=>{const s=document.querySelector('#sideSearch'); s.value=''; s.dispatchEvent(new Event('input',{bubbles:true}));})()`);

  // 新增学生
  await ev(`window.confirm=()=>true`);
  await click('[data-act="student-add"]'); await sleep(250);
  await ev(`document.querySelector('#f-name').value='测试同学'; document.querySelector('[data-act="student-save"]').click()`);
  await sleep(300);
  ok('新增学生', await ev(`S.students.some(s=>s.name==='测试同学')`));

  // 调整档案里的小组选项（9 组）
  await click('.nav button[data-page="students"]'); await sleep(250);
  const editSid = await ev(`document.querySelector('[data-act="student-edit"]').dataset.sid`);
  await ev(`document.querySelector('[data-act="student-edit"]').click()`); await sleep(250);
  ok('档案里可选 9 个小组', await ev(`document.querySelectorAll('#f-group option').length===9`));
  await ev(`document.querySelector('#f-group').value='8'; document.querySelector('[data-act="student-update"]').click()`);
  await sleep(300);
  ok('可以改到第九组并保存', await ev(`S.students.find(s=>s.id===${JSON.stringify(editSid)})?.group===8`));

  // 导入（带表头，含小组写法）
  await click('[data-act="goto-import"]'); await sleep(250);
  await ev(`document.querySelector('#impText').value='姓名\\t性别\\t小组\\n导入甲\\t男\\t九组\\n导入乙\\t女\\t第1组'; document.querySelector('[data-act="imp-do"]').click()`);
  await sleep(350);
  ok('导入两名学生', await ev(`S.students.some(s=>s.name==='导入甲') && S.students.some(s=>s.name==='导入乙')`));
  ok('导入识别「九组 / 第1组」', await ev(`S.students.find(s=>s.name==='导入甲').group===8 && S.students.find(s=>s.name==='导入乙').group===0`));

  // 导入（无表头）
  await click('[data-act="goto-import"]'); await sleep(250);
  await ev(`document.querySelector('#impText').value='无表头甲\\t女\\n无表头乙\\t男'; document.querySelector('[data-act="imp-do"]').click()`);
  await sleep(350);
  ok('无表头也能导入', await ev(`S.students.some(s=>s.name==='无表头甲')`));

  // 刷新后仍在
  await send('Page.reload', { ignoreCache: true });
  await sleep(1200);
  ok('刷新后数据仍在', await ev(`S.students.some(s=>s.name==='导入甲') && S.notes.some(n=>n.text==='测试成长记录')`));

  // 宠物园：领养 → 投喂 → 进化 → 改名 → 换形象 → 刷新
  await click('[data-act="mode"][data-mode="pets"]'); await sleep(300);
  ok('宠物园渲染全部学生', await ev(`!!document.querySelector('.pets-page') && document.querySelectorAll('.pet-card[data-sid]').length===S.students.length`));
  const sidPet = await ev(`S.students.find(s=>!petOf(s.id)).id`);
  const petSel = `.pet-card[data-sid="${sidPet}"]`;
  await click(`.pet-card.adopt[data-sid="${sidPet}"]`); await sleep(300);
  ok('打开选择宠物', await ev(`!!document.querySelector('.species-grid')`));
  ok('共 50 种宠物形象且每种 4 个形态', await ev(`PET_SPECIES.length===50 && new Set(PET_SPECIES.map(p=>p.id)).size===50 && PET_SPECIES.every(p=>p.stages.length===4)`));
  ok('选择器列出 50 种', await ev(`document.querySelectorAll('.species-card').length===50`));
  await click('.species-card[data-kind="dragon"]'); await sleep(350);
  ok('领养幼龙', await ev(`(()=>{const p=petOf(${JSON.stringify(sidPet)});return !!p && p.kind==='dragon' && p.exp===0})()`));
  await ev(`addPoint(${JSON.stringify(sidPet)}, 45, '宠物测试')`); await sleep(350);
  const p0 = await ev(`pointsOf(${JSON.stringify(sidPet)})`);
  await click(petSel + ' [data-act="pet-feed"][data-n="5"]'); await sleep(250);
  let ps = await ev(`(()=>{const p=petOf(${JSON.stringify(sidPet)});return {exp:p.exp,wallet:petWallet(${JSON.stringify(sidPet)}),pts:pointsOf(${JSON.stringify(sidPet)})}})()`);
  ok('投喂 5 分成长 +5', ps.exp === 5);
  ok('投喂只扣可用积分，不影响累计积分', ps.wallet === p0 - 5 && ps.pts === p0);
  for (let i = 0; i < 4; i++) { await click(petSel + ' [data-act="pet-feed"][data-n="10"]'); await sleep(220); }
  ps = await ev(`(()=>{const p=petOf(${JSON.stringify(sidPet)});return {exp:p.exp,lv:petLv(p.exp),stage:petStage(p.exp),wallet:petWallet(${JSON.stringify(sidPet)})}})()`);
  ok('连续投喂进化到 Lv.4', ps.exp === 45 && ps.lv === 4 && ps.stage === 1);
  await click(petSel + ' [data-act="pet-feed"][data-n="10"]'); await sleep(250);
  ps = await ev(`(()=>{const p=petOf(${JSON.stringify(sidPet)});return {exp:p.exp,wallet:petWallet(${JSON.stringify(sidPet)})}})()`);
  ok('可用积分不足时不能投喂', ps.exp === 45 && ps.wallet === 0);
  await click(petSel); await sleep(300);
  ok('打开宠物详情', await ev(`!!document.querySelector('.pet-detail')`));
  await ev(`(()=>{document.querySelector('#petName').value='小龙';document.querySelector('[data-act="pet-rename"]').click()})()`);
  await sleep(300);
  ok('宠物改名', await ev(`petOf(${JSON.stringify(sidPet)}).name==='小龙'`));
  await click('[data-act="pet-change"]'); await sleep(300);
  await click('.species-card[data-kind="sunflower"]'); await sleep(350);
  ok('更换形象保留成长值', await ev(`(()=>{const p=petOf(${JSON.stringify(sidPet)});return p.kind==='sunflower' && p.exp===45 && p.name==='向日葵'})()`));
  await send('Page.reload', { ignoreCache: true }); await sleep(1200);
  ok('刷新后宠物数据仍在', await ev(`(()=>{const p=petOf(${JSON.stringify(sidPet)});return !!p && p.kind==='sunflower' && p.exp===45})()`));

  // 完全体 → 领养第二只 → 切换出战 → 多只宠物共用可用积分
  ok('未完全体时不能领养第二只', await ev(`petCanAdopt(${JSON.stringify(sidPet)})===false && petList(${JSON.stringify(sidPet)}).length===1`));
  await ev(`addPoint(${JSON.stringify(sidPet)}, 300, '冲完全体')`); await sleep(350);
  await ev(`for(let i=0;i<6;i++) feedPet(${JSON.stringify(sidPet)}, 50)`); await sleep(500);
  ok('练到 Lv.10 完全体', await ev(`petLv(petOf(${JSON.stringify(sidPet)}).exp)===10 && petStage(petOf(${JSON.stringify(sidPet)}).exp)===3`));
  ok('完全体后解锁第二只', await ev(`petCanAdopt(${JSON.stringify(sidPet)})===true`));
  await ev(`openPet(${JSON.stringify(sidPet)})`); await sleep(350);
  ok('详情里出现领养新伙伴', await ev(`!!document.querySelector('.pet-detail [data-act="pet-adopt"]')`));
  await click('.pet-detail [data-act="pet-adopt"]'); await sleep(350);
  ok('第二只的选择器排除已拥有形象', await ev(`document.querySelectorAll('.species-card').length===50 && document.querySelector('.species-card[data-kind="sunflower"]').disabled && document.querySelectorAll('.species-card:not([disabled])').length===49`));
  await click('.species-card[data-kind="panda"]'); await sleep(400);
  ok('第二只加入收藏并出战', await ev(`(()=>{const l=petList(${JSON.stringify(sidPet)});return l.length===2 && petOf(${JSON.stringify(sidPet)}).kind==='panda' && petOf(${JSON.stringify(sidPet)}).exp===0})()`));
  ok('收藏列表显示 2 只', await ev(`document.querySelectorAll('.pet-roster .roster-item').length===2`));
  await ev(`addPoint(${JSON.stringify(sidPet)}, 20, '新伙伴测试')`); await sleep(350);
  await ev(`openPet(${JSON.stringify(sidPet)})`); await sleep(350);
  await click('.pet-detail [data-act="pet-feed"][data-n="10"]'); await sleep(350);
  ok('投喂第二只时按所有宠物扣除积分', await ev(`(()=>{const l=petList(${JSON.stringify(sidPet)});return l[0].exp===345 && l[1].exp===10 && petWallet(${JSON.stringify(sidPet)})===10})()`));
  await ev(`switchPet(${JSON.stringify(sidPet)}, 0)`); await sleep(350);
  ok('可以切换出战宠物', await ev(`petOf(${JSON.stringify(sidPet)}).kind==='sunflower' && petStage(petOf(${JSON.stringify(sidPet)}).exp)===3`));
  await send('Page.reload', { ignoreCache: true }); await sleep(1200);
  ok('刷新后两只宠物仍在', await ev(`(()=>{const l=petList(${JSON.stringify(sidPet)});return l.length===2 && l[0].kind==='sunflower' && l[1].kind==='panda'})()`));

  // 清空与载入示例
  await click('.nav button[data-page="settings"]'); await sleep(200);
  await ev(`window.confirm=()=>true`);
  await click('[data-act="data-clear"]'); await sleep(300);
  ok('清空全部数据', await ev('S.students.length===0'));
  await click('[data-act="demo-load"]'); await sleep(400);
  ok('重新载入示例班级', await ev('S.students.length===46'));

  // 班级公示栏（黑板）
  ok('黑板显示班级公示栏', await ev(`!!document.querySelector('.board-hit') && document.querySelector('.board-hit').textContent.includes('徐诗涵')`));
  await click('.board-hit'); await sleep(250);
  ok('打开公示栏编辑器', await ev(`!!document.querySelector('#boardIn-morning')`));
  await ev(`(()=>{document.querySelector('#boardIn-morning').value='测试早读之星';document.querySelector('[data-act="board-add"][data-cat="morning"]').click()})()`);
  await sleep(300);
  ok('添加公示条目', await ev(`boardToday('morning').some(e=>e.text==='测试早读之星')`));
  ok('黑板实时显示新公示', await ev(`document.querySelector('.board-hit').textContent.includes('测试早读之星')`));
  const bid = await ev(`boardToday('morning').find(e=>e.text==='测试早读之星').id`);
  await click(`[data-act="board-del"][data-id="${bid}"]`); await sleep(250);
  ok('删除公示条目', await ev(`!boardToday('morning').some(e=>e.text==='测试早读之星')`));
  await ev(`(()=>{const t=dstr();S.attendance[t]=S.attendance[t]||{};S.attendance[t][S.students[0].id]='late';save(true)})()`);
  await click('[data-act="board-import-late"]'); await sleep(300);
  ok('一键导入今日迟到', await ev(`boardToday('late').some(e=>e.sid===S.students[0].id)`));
  await ev(`closeModal()`);
  await send('Page.reload', { ignoreCache: true }); await sleep(1200);
  ok('刷新后公示栏数据仍在', await ev(`boardToday().length>0 && boardToday('late').some(e=>e.text===S.students[0].name)`));

  // 手机快评页：搜索 + 点一下就加分
  await click('.nav button[data-page="quick"]'); await sleep(300);
  ok('快评页渲染全部学生', await ev(`document.querySelectorAll('.q-card').length===46`));
  const qsid = await ev(`S.students[0].id`);
  const qname = await ev(`S.students[0].name`);
  const qbefore = await ev(`pointsOf(${JSON.stringify(qsid)})`);
  await click('[data-act="q-preset"][data-t="作业优秀"]'); await sleep(200);
  ok('选择理由后高亮', await ev(`document.querySelector('[data-act="q-preset"][data-t="作业优秀"]').classList.contains('on')`));
  await click(`.q-card[data-sid="${qsid}"] .q-main`); await sleep(250);
  ok('点一下加 1 分', await ev(`pointsOf(${JSON.stringify(qsid)})===${qbefore + 1}`));
  ok('卡片分数就地更新', await ev(`document.querySelector('.q-card[data-sid="${qsid}"] .q-score').textContent==='${qbefore + 1 > 0 ? '+' : ''}${qbefore + 1}'`));
  ok('记录理由为作业优秀', await ev(`S.points[S.points.length-1].reason==='作业优秀'`));
  ok('撤销按钮可用', await ev(`document.querySelector('#qUndo').disabled===false`));

  // 搜索姓名 → 只剩一人 → 回车加分
  await ev(`(()=>{const i=document.querySelector('#qSearch');i.value=${JSON.stringify(qname)};i.dispatchEvent(new Event('input',{bubbles:true}))})()`); await sleep(200);
  ok('搜索后只剩一名学生', await ev(`document.querySelectorAll('.q-card:not([hidden])').length===1`));
  ok('搜索结果显示人数', await ev(`document.querySelector('#qCount').textContent==='1'`));
  const qbefore2 = await ev(`pointsOf(${JSON.stringify(qsid)})`);
  await ev(`document.querySelector('#qSearch').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}))`); await sleep(250);
  ok('搜索结果只有一个时回车加分', await ev(`pointsOf(${JSON.stringify(qsid)})===${qbefore2 + 1}`));

  // 撤销上一笔
  await click('#qUndo'); await sleep(300);
  ok('撤销上一笔记录', await ev(`pointsOf(${JSON.stringify(qsid)})===${qbefore2}`));
  ok('撤销后按钮变灰', await ev(`document.querySelector('#qUndo').disabled===true`));

  // 快速扣 1 分
  await click('[data-act="q-clear"]'); await sleep(200);
  const qbefore3 = await ev(`pointsOf(${JSON.stringify(qsid)})`);
  await click(`.q-card[data-sid="${qsid}"] .q-minus`); await sleep(250);
  ok('快速扣 1 分', await ev(`pointsOf(${JSON.stringify(qsid)})===${qbefore3 - 1} && S.points[S.points.length-1].reason==='需要改进'`));

  // 小组筛选：只显示同组学生
  const gidx = await ev(`groupIdx(S.students[0].group)`);
  await click(`[data-act="q-group"][data-g="${gidx}"]`); await sleep(250);
  ok('小组筛选只显示本组', await ev(`Array.from(document.querySelectorAll('.q-card:not([hidden])')).every(c=>{const s=studentById(c.dataset.sid);return groupIdx(s.group)===${gidx}})`));

  // 自定义理由
  await click('[data-act="q-preset-new"]'); await sleep(250);
  await ev(`(()=>{document.querySelector('#qNewReason').value='小组合作';document.querySelector('#qNewDelta').value='1.5';document.querySelector('[data-act="q-preset-save"]').click()})()`); await sleep(300);
  ok('自定义理由加入快捷项并选中', await ev(`(()=>{const c=[...document.querySelectorAll('[data-act="q-preset"]')].find(x=>x.dataset.t==='小组合作');return !!c && c.classList.contains('on') && S.settings.customReasons.some(r=>r.t==='小组合作'&&r.d===1.5)})()`));
  const qbefore4 = await ev(`pointsOf(${JSON.stringify(qsid)})`);
  await click(`.q-card[data-sid="${qsid}"] .q-main`); await sleep(250);
  ok('自定义 1.5 分生效', await ev(`pointsOf(${JSON.stringify(qsid)})===${qbefore4 + 1.5}`));

  // 积分榜：今日 / 累计
  await ev(`openPointsBoard('today')`); await sleep(300);
  ok('积分榜显示今日汇总', await ev(`!!document.querySelector('[data-act="points-board-scope"][data-scope="today"]') && document.querySelector('.modal').textContent.includes('人次')`));
  await click('[data-act="points-board-scope"][data-scope="all"]'); await sleep(300);
  ok('积分榜可切到累计', await ev(`document.querySelector('[data-act="points-board-scope"][data-scope="all"]').classList.contains('on') && document.querySelectorAll('.modal .mini-item').length===46`));
  await ev(`closeModal()`);

  // 教师视角：切到讲台在下方、学生面朝老师，不改座位数据
  await click('.nav button[data-page="class"]'); await sleep(300);
  ok('默认是学生视角', await ev(`!document.querySelector('.scene-svg').classList.contains('tv') && !!document.querySelector('.teacher')`));
  ok('学生视角左右不镜像', await ev(`(()=>{const L=layout();const cols=L.pairs*2;return !L.tv && L.seatX(0)<L.seatX(cols-1);})()`));
  const seatsSnapshot = await ev(`JSON.stringify(S.seats)`);
  await click('[data-act="view-toggle"]'); await sleep(400);
  ok('可以切到老师视角', await ev(`document.querySelector('.scene-svg').classList.contains('tv') && localStorage.getItem('banji-workbench-view')==='teacher'`));
  ok('老师视角讲台在下方、学生面朝老师', await ev(`(()=>{const L=layout();const faces=[...document.querySelectorAll('.seat.has .face')];return L.tv && L.podiumY > L.seatY(0) && L.seatY(0) > L.seatY(L.rows-1) && faces.length>0 && faces.every(f=>getComputedStyle(f).opacity==='1');})()`));
  ok('老师视角左右镜像', await ev(`(()=>{const L=layout();const cols=L.pairs*2;return L.tv && L.seatX(0)>L.seatX(cols-1) && L.headX(0)>L.W/2 && L.headX(cols-1)<L.W/2;})()`));
  ok('老师视角两侧角落对调', await ev(`(()=>{const L=layout();const lbl=[...document.querySelectorAll('.zone-lbl')];const book=lbl.find(x=>x.textContent==='图书角');const bio=lbl.find(x=>x.textContent==='生物角');return !!book && !!bio && +book.getAttribute('x')>L.W/2 && +bio.getAttribute('x')<L.W/2;})()`));
  ok('老师视角不改变座位数据', await ev(`JSON.stringify(S.seats)===${JSON.stringify(seatsSnapshot)} && document.querySelectorAll('.seat.has').length===S.students.filter(s=>seatOf(s.id)).length`));
  await click('[data-act="view-toggle"]'); await sleep(350);
  ok('可以切回学生视角', await ev(`!document.querySelector('.scene-svg').classList.contains('tv') && localStorage.getItem('banji-workbench-view')==='student'`));
  await click('.nav button[data-page="settings"]'); await sleep(250);
  ok('设置里可以切换视角', await ev(`document.querySelectorAll('[data-act="view-set"]').length===2`));
  await click('[data-act="view-set"][data-v="teacher"]'); await sleep(300);
  ok('设置切到老师视角', await ev(`localStorage.getItem('banji-workbench-view')==='teacher'`));
  await click('[data-act="view-set"][data-v="student"]'); await sleep(250);

  // 小组周榜：本周 / 上周、按加分 / 净积分、右侧栏
  await click('.nav button[data-page="class"]'); await sleep(250);
  await click('[data-act="mode"][data-mode="points"]'); await sleep(250);
  ok('点评模式有小组周榜入口', await ev(`!!document.querySelector('[data-act="group-board"]')`));
  const gA = await ev(`groupIdx(S.students[0].group)`);
  await ev(`(()=>{const d=new Date();d.setDate(d.getDate()-7);S.points.push({id:'p_lastweek',sid:S.students[0].id,delta:3,reason:'上周测试',date:dstr(d),ts:Date.now()});addPoint(S.students[1].id,2,'本周小组榜测试',true);save(true);})()`);
  await click('[data-act="group-board"]'); await sleep(350);
  ok('小组周榜打开并有 9 个小组', await ev(`!!document.querySelector('.gw-list') && document.querySelectorAll('.gw-row').length===9`));
  ok('小组周榜显示本组本周加分', await ev(`(()=>{const r=groupWeekRanked(0,'up').rows.find(x=>x.i===${gA});const el=[...document.querySelectorAll('.gw-row')].find(e=>e.querySelector('.gw-name').textContent.includes(r.name));return !!el && el.querySelector('.gw-val b').textContent===fmtPts(r.up) && el.querySelector('.gw-val span').textContent==='本周加分';})()`));
  ok('小组周榜按加分从高到低', await ev(`(()=>{const a=[...document.querySelectorAll('.gw-row .gw-val b')].map(e=>parseFloat(e.textContent));return a.every((v,i)=>i===0||a[i-1]>=v);})()`));
  ok('本周不能看下一周', await ev(`document.querySelector('[data-act="group-week"][data-off="1"]').disabled===true`));
  await click('[data-act="group-week"][data-off="-1"]'); await sleep(300);
  ok('可以回看上周', await ev(`document.querySelector('.gw-when b').textContent==='上周'`));
  ok('上周统计只算上周', await ev(`(()=>{const r=groupWeekRanked(-1,'up').rows.find(x=>x.i===${gA});const el=[...document.querySelectorAll('.gw-row')].find(e=>e.querySelector('.gw-name').textContent.includes(r.name));return r.up>=3 && el.querySelector('.gw-val b').textContent===fmtPts(r.up);})()`));
  await click('[data-act="group-sort"][data-sort="net"]'); await sleep(300);
  ok('周榜可切净积分', await ev(`document.querySelector('[data-act="group-sort"][data-sort="net"]').classList.contains('on') && document.querySelector('.gw-val span').textContent==='净积分'`));
  await click('[data-act="group-sort"][data-sort="up"]'); await sleep(250);
  await click('[data-act="group-week"][data-off="0"]'); await sleep(250);
  ok('可以回到本周', await ev(`document.querySelector('.gw-when b').textContent==='本周'`));
  await ev(`closeModal(); render()`); await sleep(350);
  ok('右侧栏显示本周小组排名', await ev(`document.querySelectorAll('.gw-mini-list .gw-mini').length===9`));

  // 课程表：页面 / 切换 / 编辑 / 导入
  await click('.nav button[data-page="timetable"]'); await sleep(350);
  ok('课程表页面打开', await ev(`UI.page==='timetable' && !!document.querySelector('.tt-desk') && !!document.querySelector('.tt-table')`));
  ok('课程表有 8 节 × 5 天格子', await ev(`document.querySelectorAll('.tt-desk .tt-cell').length===40`));
  ok('示例我的课表有课程', await ev(`Object.keys(S.settings.timetable.mine.cells).length>0 && document.querySelectorAll('.tt-desk .tt-cell.has').length>0`));
  await click('[data-act="tt-view"][data-view="klass"]'); await sleep(300);
  ok('可切到班级课表', await ev(`UI.ttView==='klass' && document.querySelectorAll('.tt-desk .tt-cell.has').length>0`));
  ok('两套课表内容不同', await ev(`JSON.stringify(S.settings.timetable.mine.cells)!==JSON.stringify(S.settings.timetable.klass.cells)`));
  await click('[data-act="tt-view"][data-view="mine"]'); await sleep(250);
  await ev(`document.querySelector('.tt-desk .tt-cell').dispatchEvent(new MouseEvent('click',{bubbles:true}))`); await sleep(250);
  ok('点格子打开编辑弹窗', await ev(`!!document.querySelector('#ttCellSubject')`));
  await ev(`document.querySelector('#ttCellSubject').value='测试科目'; document.querySelector('#ttCellDetail').value='测试地点'; document.querySelector('[data-act="tt-cell-save"]').click()`);
  await sleep(300);
  ok('格子可以保存', await ev(`S.settings.timetable.mine.cells['0-0'] && S.settings.timetable.mine.cells['0-0'].subject==='测试科目'`));
  ok('课表解析支持 Excel 粘贴', await ev(`(()=>{const p=parseTimetableText('节次\\t星期一\\t星期二\\t星期三\\t星期四\\t星期五\\n1\\t语文 王老师\\t数学 陈老师\\t英语 李老师\\t物理 李老师\\t化学 张老师\\n2\\t数学 陈老师\\t英语 李老师\\t语文 王老师\\t数学 陈老师\\t物理 李老师');return p.days===5 && p.periods.length===2 && Object.keys(p.cells).length===10;})()`));
  await click('[data-act="tt-import"]'); await sleep(250);
  ok('导入弹窗打开', await ev(`!!document.querySelector('.tt-import-modal') && !!document.querySelector('#ttImportText')`));
  await ev(`document.querySelector('#ttImportText').value='节次\\t星期一\\t星期二\\t星期三\\t星期四\\t星期五\\n1\\t语文 王老师\\t数学 陈老师\\t英语 李老师\\t物理 李老师\\t化学 张老师\\n2\\t数学 陈老师\\t英语 李老师\\t语文 王老师\\t数学 陈老师\\t物理 李老师'; document.querySelector('[data-act="tt-import-preview"]').click()`);
  await sleep(300);
  ok('导入前有预览', await ev(`!!document.querySelector('.tt-im-preview') && document.querySelector('.tt-im-summary').textContent.includes('已识别')`));
  await click('[data-act="tt-import-apply"]'); await sleep(350);
  ok('导入后课表更新', await ev(`S.settings.timetable.periods.length>=2 && Object.keys(S.settings.timetable.mine.cells).length===10 && S.settings.timetable.mine.cells['0-0'].subject==='语文'`));
  await ev(`S.settings.timetable=demoTimetable(); save(); renderTimetable()`);

  // ---------- 成绩 + AI 改卷（不再依赖题库/组卷） ----------
  await click('.nav button[data-page="exams"]'); await sleep(350);
  ok('成绩页打开', await ev(`UI.page==='exams' && !!document.querySelector('[data-act="exam-new"]')`));
  await click('[data-act="exam-new"]'); await sleep(250);
  ok('新建考试不再依赖试卷', await ev(`!document.querySelector('#exSource') && !!document.querySelector('#exName')`));
  await ev(`(()=>{document.querySelector('#exName').value='物理单元测';document.querySelector('[data-act="exam-create"]').click()})()`);
  await sleep(450);
  ok('考试创建并打开答案卡', await ev(`S.exams.length===1 && S.exams[0].key.length===0 && !!document.querySelector('#keyRows')`));
  await ev(`(()=>{
    const set=(row,type,score,ans)=>{ row.querySelector('[data-key-type]').value=type; row.querySelector('[data-key-score]').value=score; row.querySelector('[data-key-answer]').value=ans; };
    document.querySelector('#keyChoiceScore').value=5;
    let rows=[...document.querySelectorAll('#keyRows .key-row')];
    set(rows[0],'choice',5,'B');
    document.querySelector('[data-act="key-add"]').click();
    document.querySelector('[data-act="key-add"]').click();
    document.querySelector('[data-act="key-add"]').click();
    rows=[...document.querySelectorAll('#keyRows .key-row')];
    set(rows[1],'fill',2,'220');
    set(rows[2],'experiment',8,'开关断开；多次测量取平均值');
    set(rows[3],'calc',6,'I=U/R=22A');
    document.querySelector('[data-act="exam-key-save"]').click();
  })()`);
  await sleep(400);
  ok('手工答案卡 4 题、满分 21', await ev(`S.exams[0].key.length===4 && examFullScore(S.exams[0])===21`));
  ok('成绩表格渲染', await ev(`!!document.querySelector('#examGrid') && document.querySelectorAll('#examGrid tbody tr').length===S.students.length`));
  const exS0 = await ev(`S.students[0].id`), exS1 = await ev(`S.students[1].id`), exS2 = await ev(`S.students[2].id`);
  await ev(`(()=>{const s=${JSON.stringify(exS0)};const set=(no,v)=>{const el=document.querySelector('.exam-cell[data-exam-no="'+no+'"][data-sid="'+s+'"]');el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))};set(1,'B');set(2,'220');set(3,'6');set(4,'6')})()`);
  await sleep(350);
  ok('客观题自动判分 + 主观题计分', await ev(`S.exams[0].scores[${JSON.stringify(exS0)}].total===19`));
  await ev(`(()=>{const s=${JSON.stringify(exS1)};const set=(no,v)=>{const el=document.querySelector('.exam-cell[data-exam-no="'+no+'"][data-sid="'+s+'"]');el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))};set(1,'C');set(2,'110');set(3,'4');set(4,'4')})()`);
  await sleep(350);
  ok('答错客观题得 0 分', await ev(`S.exams[0].scores[${JSON.stringify(exS1)}].total===8`));
  await click('[data-act="exam-paste"]'); await sleep(250);
  await ev(`(()=>{const s=S.students[2];const t=['学号','姓名','第1题','第2题','第3题','第4题'].join('\\t');document.querySelector('#exPasteText').value=t+'\\n'+s.no+'\\t'+s.name+'\\tB\\t220\\t5\\t5';document.querySelector('[data-act="exam-paste-do"]').click()})()`);
  await sleep(400);
  ok('从 Excel 粘贴成绩', await ev(`S.exams[0].scores[${JSON.stringify(exS2)}].total===17`));
  await ev(`openProfile(${JSON.stringify(exS0)})`); await sleep(300);
  ok('学生档案显示成绩记录', await ev(`(()=>{const t=document.querySelector('.drawer').textContent;return t.includes('成绩')&&t.includes('物理单元测')})()`));
  await click('[data-act="student-scores"]'); await sleep(300);
  ok('学生成绩档案弹窗', await ev(`!!document.querySelector('.score-modal') && document.querySelectorAll('.score-table tbody tr').length>=1 && document.querySelector('.score-modal').textContent.includes('班级排名')`));
  await ev(`closeModal()`);

  // AI 批改（复制提示词）
  await click('[data-act="ai-open"]'); await sleep(500);
  ok('AI 批改页打开并自动选未批学生', await ev(`UI.page==='ai' && UI.aiSid && !studentGraded(aiExam(), UI.aiSid)`));
  await click('[data-act="ai-mode"][data-mode="copy"]'); await sleep(250);
  ok('提示词包含答案卡和评分要点', await ev(`(()=>{const t=document.querySelector('#aiPrompt').value;return t.includes('题目与评分标准')&&t.includes('标准答案')&&t.includes('220')&&t.includes('confidence')})()`));
  const aiSid = await ev(`UI.aiSid`);
  const aiReply = JSON.stringify({student:'07',items:[
    {no:1,answer:'B',score:5,max:5,confidence:0.98},
    {no:2,answer:'220.0',score:2,max:2,confidence:0.9},
    {no:3,answer:'开关断开，多次测量取平均值',score:6,max:8,confidence:0.6,note:'步骤不完整'},
    {no:4,answer:'I=U/R=22A',score:5,max:6,confidence:0.95}
  ]});
  await ev(`(()=>{const t=document.querySelector('#aiReply');t.value=${JSON.stringify(aiReply)};t.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('[data-act="ai-parse"]').click()})()`);
  await sleep(400);
  ok('解析 AI JSON 并预览', await ev(`!!UI.aiParsed && UI.aiParsed.items.length===4 && UI.aiParsed.total===18 && document.querySelectorAll('.ai-table tbody tr').length===4`));
  ok('低置信度行标黄', await ev(`!!document.querySelector('.ai-table tr.low')`));
  ok('客观题按标准答案重算', await ev(`UI.aiParsed.items[0].score===5 && UI.aiParsed.items[1].score===2`));
  await click('[data-act="ai-apply"]'); await sleep(450);
  ok('导入 AI 成绩并自动选下一位', await ev(`S.exams[0].scores[${JSON.stringify(aiSid)}].total===18 && S.exams[0].scores[${JSON.stringify(aiSid)}].answers[1]==='B' && UI.aiSid!==${JSON.stringify(aiSid)}`));
  ok('AI 导入后可撤销', await ev(`!!document.querySelector('.toast.action .toast-act')`));
  await ev(`document.querySelector('.toast.action .toast-act').click()`); await sleep(350);
  ok('撤销后成绩回滚', await ev(`!S.exams[0].scores[${JSON.stringify(aiSid)}]`));
  await ev(`(()=>{const t=document.querySelector('#aiReply');t.value='不是 JSON';t.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('[data-act="ai-parse"]').click()})()`);
  await sleep(300);
  ok('AI 回复格式错误给出提示', await ev(`!UI.aiParsed && !!UI.aiError && !!document.querySelector('.ai-error')`));
  await click('[data-act="ai-back"]'); await sleep(300);
  ok('AI 批改可以返回成绩页', await ev(`UI.page==='exams' && !!document.querySelector('#examGrid')`));

  // 扫描带标准答案的答题卡 → 生成答案卡
  const keyParsed = await ev(`(()=>{
    const d=parseKeyCardText(JSON.stringify({items:[
      {no:1,type:'choice',score:5,answer:'B'},
      {no:2,type:'fill',score:2,answer:'220'},
      {no:3,type:'experiment',score:8,answer:'开关断开'},
      {no:4,type:'calc',score:6,answer:'I=U/R=22A'}
    ]}));
    return d.items.map(x=>({no:x.no,type:x.type,score:x.score,answer:x.answer}));
  })()`);
  ok('AI 答案卡解析题号/题型/分值/答案', keyParsed.length===4 && keyParsed[2].type==='experiment' && keyParsed[3].answer==='I=U/R=22A');
  ok('扫描答案卡按 | 自动识别填空空数和备选', await ev(`(()=>{const d=parseKeyCardText(JSON.stringify({items:[{no:1,type:'fill',score:2,answer:'10.0|投影仪|65|缩小|不能|能；成像稳定'}]}));const it=d.items[0];return it.blanks===6 && it.blankAnswers.length===6 && it.blankAnswers[5]==='能；成像稳定'})()`));
  await click('[data-act="exam-key"]'); await sleep(250);
  await click('[data-act="exam-key-scan"]'); await sleep(350);
  ok('答案卡扫描入口打开', await ev(`!!document.querySelector('#ksPhotoFile') && document.body.textContent.includes('扫描答案卡')`));
  await ev(`closeModal()`);
  await click('[data-act="exam-key"]'); await sleep(200); await ev(`closeModal()`);

  // AI 直连：模拟 /api/ai/grade 返回
  const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
  await click('[data-act="ai-open"]'); await sleep(500);
  await ev(`(()=>{
    AI_CFG={checked:true,loading:false,available:true,configured:true,editable:true,baseUrl:'https://example.com/v1',model:'mock-vl',keyMasked:'sk-••••1234',timeout:30,error:''};
    UI.aiMode='api'; UI.aiImages=[${JSON.stringify(png)}]; UI.aiParsed=null; UI.aiReply=''; UI.aiError=''; render();
    window.__aiReq=null; window.__oldFetch=window.fetch;
    window.fetch=async (url,opts)=>{ window.__aiReq={url,body:JSON.parse(opts.body)}; return {ok:true,json:async()=>({ok:true,text:JSON.stringify({student:'x',items:[{no:1,answer:'B',score:5,max:5,confidence:.99},{no:2,answer:'220',score:2,max:2,confidence:.98},{no:3,answer:'I=U/R=22A',score:5,max:6,confidence:.8},{no:4,answer:'I=U/R=22A',score:5,max:5,confidence:.95}]})})}; };
    document.querySelector('[data-act="ai-run"]').click();
  })()`);
  await sleep(700);
  ok('API 模式显示已配置和照片', await ev(`!!document.querySelector('.ai-status') && document.querySelector('.ai-status').textContent.includes('已配置') && document.querySelectorAll('.ai-photo').length===1`));
  ok('API 批改请求包含提示词和图片', await ev(`!!window.__aiReq && window.__aiReq.body.images.length===1 && window.__aiReq.body.prompt.includes('标准答案')`));
  ok('API 批改结果进入预览', await ev(`!!UI.aiParsed && UI.aiParsed.items.length===4 && !!document.querySelector('.ai-table')`));
  await ev(`window.fetch=window.__oldFetch; closeModal()`);
  await click('[data-act="ai-back"]'); await sleep(300);
  await ev(`(()=>{UI.keyScanParsed=parseKeyCardText(JSON.stringify({items:[{no:1,type:'choice',score:5,answer:'A'},{no:2,type:'fill',score:2,answer:'220'},{no:3,type:'experiment',score:8,answer:'开关断开'},{no:4,type:'calc',score:6,answer:'I=U/R=22A'}]}));applyKeyScan();})()`);
  await sleep(350);
  ok('扫描答案卡结果可导入答案卡', await ev(`S.exams[0].key.length===4 && S.exams[0].key[0].answer==='A'`));
  await ev(`closeModal()`);
  await ev(`window.confirm=()=>true`);
  await click('[data-act="exam-del"]'); await sleep(350);
  ok('删除考试并留墓碑', await ev(`S.exams.length===0 && S.examsDeleted.length===1`));

  // 手机尺寸：底部标签栏 + 默认快评 + 无横向溢出
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await send('Page.reload', { ignoreCache: true }); await sleep(1300);
  ok('手机默认进入教室页，不再直接进快评', await ev(`UI.page==='class' && !!document.querySelector('.scene-svg')`));
  ok('手机显示底部标签栏', await ev(`getComputedStyle(document.querySelector('#mtabs')).display!=='none' && document.querySelectorAll('#mtabs button').length===5`));
  ok('手机隐藏侧栏', await ev(`getComputedStyle(document.querySelector('.side')).display==='none'`));
  ok('手机无横向溢出', await ev(`document.documentElement.scrollWidth<=window.innerWidth+1`));
  await click('#mtabs [data-page="quick"]'); await sleep(300);
  ok('手机搜索框字号 16px（避免自动放大）', await ev(`getComputedStyle(document.querySelector('#qSearch')).fontSize==='16px'`));
  await click('#mtabs [data-page="class"]'); await sleep(400);
  ok('手机可切到教室页', await ev(`UI.page==='class' && !!document.querySelector('.scene-svg')`));
  ok('手机教室页保留底部标签栏', await ev(`getComputedStyle(document.querySelector('#mtabs')).display!=='none'`));
  ok('手机教室底栏有 6 个模式', await ev(`document.querySelectorAll('.dock .seg button').length===6`));
  await click('[data-act="mode"][data-mode="homework"]'); await sleep(350);
  ok('手机作业模式无横向溢出', await ev(`document.documentElement.scrollWidth<=window.innerWidth+1 && !!document.querySelector('#hwPick')`));
  await click('#mtabs [data-page="timetable"]'); await sleep(350);
  ok('手机可切到课表页', await ev(`UI.page==='timetable' && getComputedStyle(document.querySelector('.tt-mobile')).display!=='none' && getComputedStyle(document.querySelector('.tt-desk')).display==='none'`));
  ok('手机课表显示今天视图', await ev(`!!document.querySelector('.tt-days') && !!document.querySelector('.tt-m-list')`));
  ok('手机课表无横向溢出', await ev(`document.documentElement.scrollWidth<=window.innerWidth+1`));
  ok('手机可切换我的 / 班级课表', await ev(`(()=>{const b=[...document.querySelectorAll('.tt-m-seg button')][1]; b.click(); return UI.ttView==='klass';})()`));
  await click('#mtabs [data-page="class"]'); await sleep(300);
  await send('Emulation.clearDeviceMetricsOverride');

  // 两台设备冲突时的合并：积分、考勤、公示、常用理由都不丢
  ok('冲突合并保留双方记录', await ev(`(()=>{
    const local={students:[{id:'s1',name:'A'}],points:[{id:'p1',sid:'s1',delta:1,ts:1}],board:[{id:'b1',ts:1}],attendance:{'2026-11-25':{s1:'late'}},settings:{customReasons:[{t:'甲',d:1}]}};
    const remote={students:[{id:'s1',name:'A'}],points:[{id:'p2',sid:'s1',delta:2,ts:2}],board:[{id:'b2',ts:2}],attendance:{'2026-11-25':{s2:'absent'}},settings:{customReasons:[{t:'乙',d:2}]}};
    const m=mergeStates(local,remote);
    return m.points.length===2 && m.board.length===2 && m.attendance['2026-11-25'].s1==='late' && m.attendance['2026-11-25'].s2==='absent' && m.settings.customReasons.length===2;
  })()`));
  ok('冲突合并尊重删除墓碑', await ev(`(()=>{
    const local={students:[{id:'s1',name:'A'}],points:[],pointsDeleted:['p1'],settings:{}};
    const remote={students:[{id:'s1',name:'A'}],points:[{id:'p1',sid:'s1',delta:1,ts:1}],pointsDeleted:[],settings:{}};
    const m=mergeStates(local,remote);
    return m.points.length===0 && m.pointsDeleted.includes('p1');
  })()`));

  // 作业 / 成长记录的冲突合并与旧数据迁移
  ok('冲突合并作业记录取较新状态', await ev(`(()=>{
    const local={students:[{id:'s1',name:'A'}],homeworks:[{id:'h1',title:'T',createdAt:1,records:{s1:{st:'done',ts:2}}}],settings:{}};
    const remote={students:[{id:'s1',name:'A'}],homeworks:[{id:'h1',title:'T',createdAt:1,records:{s1:{st:'missing',ts:1}}}],settings:{}};
    const m=mergeStates(local,remote);
    return m.homeworks.length===1 && m.homeworks[0].records.s1.st==='done';
  })()`));
  ok('冲突合并尊重作业 / 成长记录墓碑', await ev(`(()=>{
    const local={students:[{id:'s1',name:'A'}],homeworks:[],homeworksDeleted:['h1'],notes:[],notesDeleted:['n1'],settings:{}};
    const remote={students:[{id:'s1',name:'A'}],homeworks:[{id:'h1',title:'T',records:{},createdAt:1}],notes:[{id:'n1',sid:'s1',text:'x',ts:1}],settings:{}};
    const m=mergeStates(local,remote);
    return m.homeworks.length===0 && m.homeworksDeleted.includes('h1') && m.notes.length===0 && m.notesDeleted.includes('n1');
  })()`));
  ok('冲突合并学生档案取较新', await ev(`(()=>{
    const local={students:[{id:'s1',name:'新名字',parentName:'新家长',updatedAt:2}],settings:{}};
    const remote={students:[{id:'s1',name:'旧名字',parentName:'旧家长',updatedAt:1}],settings:{}};
    const m=mergeStates(local,remote);
    return m.students.length===1 && m.students[0].name==='新名字' && m.students[0].parentName==='新家长';
  })()`));
  ok('旧版成长记录和作业自动迁移', await ev(`(()=>{
    const m=migrate({settings:{},students:[{id:'s1',name:'A'}],notes:[{id:'n1',sid:'s1',text:'旧记录',date:'2026-11-01'}],homeworks:[{id:'h1',title:'旧作业',records:{s1:'done'}}]});
    return m.notes[0].kind==='other' && m.homeworks[0].records.s1.st==='done' && m.homeworks[0].records.s1.ts===0;
  })()`));
  ok('冲突合并考试成绩逐人取较新', await ev(`(()=>{
    const local={students:[{id:'s1',name:'A'}],exams:[{id:'e1',name:'T',updatedAt:2,key:[{type:'choice',score:5,answer:'B'}],scores:{s1:{items:{1:5},answers:{1:'B'},total:5,updatedAt:2}}}],settings:{}};
    const remote={students:[{id:'s1',name:'A'},{id:'s2',name:'B'}],exams:[{id:'e1',name:'T',updatedAt:1,key:[{type:'choice',score:5,answer:'B'}],scores:{s1:{items:{1:0},answers:{1:'C'},total:0,updatedAt:1},s2:{items:{1:5},answers:{1:'B'},total:5,updatedAt:1}}}],settings:{}};
    const m=mergeStates(local,remote);
    return m.exams.length===1 && m.exams[0].scores.s1.total===5 && m.exams[0].scores.s2.total===5;
  })()`));
  ok('冲突合并尊重考试墓碑', await ev(`(()=>{
    const local={students:[],exams:[],examsDeleted:['e1'],settings:{}};
    const remote={students:[],exams:[{id:'e1',name:'T',key:[],scores:{},updatedAt:1}],settings:{}};
    const m=mergeStates(local,remote);
    return m.exams.length===0 && m.examsDeleted.includes('e1');
  })()`));
  ok('旧版考试数据自动迁移', await ev(`(()=>{
    const m=migrate({settings:{},students:[{id:'s1',name:'A'}],exams:[{id:'e1',name:'旧考试',key:[{type:'calc',score:6,answer:'22A'}],scores:{s1:{items:{1:6},total:6}}}]});
    return m.exams.length===1 && m.exams[0].key[0].type==='calc' && m.exams[0].key[0].no===1 && m.exams[0].scores.s1.total===6;
  })()`));
  ok('填空判分：分数不被拆开、支持备选答案', await ev(`answerMatches('1/2','1/2') && answerMatches('220|220V','220V') && answerMatches('220|220V','220') && answerMatches('220','220.0') && !answerMatches('1/2','0.5')`));
  ok('填空同一空多个可接受答案（；分隔）', await ev(`answerMatches('能；成像稳定；清洁无污染','清洁无污染') && answerMatches('能；成像稳定','成像稳定') && !answerMatches('能；成像稳定','不能')`));
  ok('多空题某一空写备选答案也算对', await ev(`(()=>{const k={type:'fill',score:6,blanks:6,blankAnswers:['10.0','投影仪','65','缩小','不能','能；成像稳定'],blankScores:[1,1,1,1,1,1]};return fillScoreOf(k,'10.0|投影仪|65|缩小|不能|清洁无污染')===5 && fillScoreOf(k,'10.0|投影仪|65|缩小|不能|成像稳定')===6 && fillScoreOf(k,'10.0|投影仪|65|缩小|不能|不能')===5})()`));
  ok('2 分 6 空答错一空不再拿满分', await ev(`(()=>{const k={type:'fill',score:2,blanks:6,blankAnswers:['10.0','投影仪','65','缩小','不能','能'],blankScores:[0.4,0.4,0.3,0.3,0.3,0.3]};return fillScoreOf(k,'10.0|投影仪|65|缩小|不能|不能')===1.7 && fillScoreOf(k,'10.0|投影仪|65|缩小|不能|能')===2})()`));

  // 成绩班级：外班只用于考试，不进教室 / 小组 / 积分
  ok('成绩班级：新建班级并导入名单', await ev(`(()=>{
    S.examClasses=[{id:'xc_t',name:'测试二班',updatedAt:Date.now(),students:[]}];
    const c=examClassById('xc_t');
    c.students=[{id:'xs_c1',name:'甲',no:'01',rollNo:1},{id:'xs_c2',name:'乙',no:'02',rollNo:2}];
    S.exams.push(normalizeExam({id:'ex_c',name:'二班测试',date:dstr(),classId:'xc_t',key:[{type:'choice',score:2,answer:'A'}],scores:{xs_c1:{items:{1:2},answers:{1:'A'},total:2,updatedAt:1}},updatedAt:1},new Set(['xs_c1','xs_c2']),'物理'));
    save();
    return examRoster(examById('ex_c')).length===2 && examEnteredCount(examById('ex_c'))===1 && examClassName(examById('ex_c'))==='测试二班';
  })()`));
  ok('成绩班级：外班学生不进入本班名单 / 座位', await ev(`!S.students.some(s=>s.id==='xs_c1') && !Object.values(S.seats).includes('xs_c1')`));
  ok('成绩列表显示班级标签并按班筛选', await ev(`(()=>{UI.page='exams';UI.examId=null;UI.examFilter='xc_t';render();return document.querySelectorAll('.exam-card').length===1 && document.querySelector('.exam-class-tag').textContent.includes('测试二班')})()`));
  ok('AI 批改学生下拉只显示成绩班名单', await ev(`(()=>{openAIGrade('ex_c','exams');const names=[...document.querySelectorAll('#aiStudent option')].map(o=>o.textContent);return names.length===2 && names.join('|').includes('甲') && !names.join('|').includes('徐诗涵')})()`));
  ok('成绩班级刷新迁移后保留名单和成绩', await ev(`(()=>{const m=migrate(JSON.parse(JSON.stringify(S)));const c=m.examClasses.find(x=>x.id==='xc_t');const e=m.exams.find(x=>x.id==='ex_c');return !!c && c.students.length===2 && !!e && e.classId==='xc_t' && e.scores.xs_c1.total===2})()`));

  console.log(`\n结果：${pass} 通过，${fail} 失败`);
  console.log('JS 异常：' + (errors.length ? '\n - ' + [...new Set(errors)].join('\n - ') : '无'));
  await ev(`localStorage.removeItem('banji-workbench-v1'); localStorage.removeItem('banji-qbank-v1'); location.reload()`);
  await sleep(800);
  ws.close();
  if (fail) process.exitCode = 1;
}

main().catch((e) => { console.error(e); process.exit(1); });
