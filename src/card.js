/* =========================================================
   标准答题卡生成器（v0.18）
   通用卡：学生每页涂两位班内编号；不再逐人打印。
   版式：选择题 → 填空题 → 实验/计算，尽量压在一张 A4 单面。
   ========================================================= */
(function () {
  'use strict';

  const W = 1240, H = 1754;
  const PPM = W / 210;
  const TW = 1146, TH = 1659;
  const MARKER_SRC = 'data:image/jpeg;base64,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';

  const CONTENT_TOP = 52, PAGE_BOTTOM = 280;
  // 选择题：3 列、按列向下排，每列最多 14 题；版式对齐常见机读卡
  const CHOICE_COLS = 3, CHOICE_ROWS = 14;
  const CHOICE_X = 14, CHOICE_Y = CONTENT_TOP;
  const CELL_W = 62, ROW_H = 9.6;
  const OPT_FIRST = 13, OPT_GAP = 9.5;          // 第一个选项中心、选项中心间距
  const BUBBLE_W = 5.8, BUBBLE_H = 5.4;         // 选项方框（可涂区域）
  const BUBBLE_R = 2.3;                         // OMR 扫描框半边长（4.6mm）
  const CHOICE_MAX = CHOICE_COLS * CHOICE_ROWS; // 42
  const FILL_X = 14, FILL_W = 88, FILL_GAP = 6;
  const BIG_X = 14, BIG_W = 182;

  // 学号填涂区（两位：十位 / 个位），紧凑间距（12mm），与 OMR 模板自动同步
  const ID_LABEL_X = 156, ID_LABEL_Y = 9.8;
  const ID_X = 166, ID_UNIT_X = 178, ID_Y = 13.8, ID_ROW_GAP = 3.5, ID_R = 1.5;
  const ID_BOX_HALF = 1.6;

  const TYPE_RANK = { choice: 0, fill: 1, experiment: 2, calc: 3 };
  const TYPE_LABEL = { choice: '选择题', fill: '填空题', experiment: '实验题', calc: '计算题' };
  const typeLabel = (k) => TYPE_LABEL[k.type] || '题目';

  const marker = new Image();
  const markerReady = new Promise((resolve) => {
    marker.onload = () => resolve();
    marker.onerror = () => resolve();
    marker.src = MARKER_SRC;
  });

  const mm = (v) => v * PPM;
  const tx = (v) => (v - 8) * PPM;
  const ty = (v) => (v - 8) * PPM;
  const r1 = (v) => Math.round(v * 10) / 10;

  function sortedKey(exam) {
    return ((exam && exam.key) || [])
      .filter((k) => k && k.no != null && +k.no > 0)
      .slice()
      .sort((a, b) => (TYPE_RANK[a.type] || 0) - (TYPE_RANK[b.type] || 0) || (+a.no) - (+b.no));
  }

  function blanksOf(k) {
    const fromArr = Array.isArray(k.blankAnswers) ? k.blankAnswers.length : 0;
    return Math.max(1, Math.min(15, +k.blanks || fromArr || 1));
  }

  function partsOf(k) {
    if (!Array.isArray(k.parts) || !k.parts.length) return null;
    return k.parts.map((p, i) => ({
      label: i + 1,
      blanks: Math.max(1, Math.min(15, Math.round(+((p && p.blanks)) || 1)))
    })).slice(0, 15);
  }
  function fillHeight(k) {
    const parts = partsOf(k);
    const lines = parts ? parts.reduce((a, p) => a + p.blanks, 0) : blanksOf(k);
    return 12 + lines * 10; // 每个空之间 1cm
  }

  const _imgCache = new Map();
  function preloadImages(layout) {
    const srcs = [];
    const seen = new Set();
    const list = (layout && layout.big) ? layout.big : [];
    list.forEach((k) => {
      if (k && typeof k.drawImage === 'string' && k.drawImage.startsWith('data:image/') && !seen.has(k.drawImage)) {
        seen.add(k.drawImage);
        srcs.push(k.drawImage);
      }
    });
    if (!srcs.length) return Promise.resolve(_imgCache);
    return Promise.all(srcs.map((src) => {
      if (_imgCache.has(src)) return Promise.resolve();
      return new Promise((resolve) => {
        if (typeof Image !== 'function') { resolve(); return; }
        const img = new Image();
        img.onload = () => { _imgCache.set(src, img); resolve(); };
        img.onerror = () => resolve();
        img.src = src;
      });
    })).then(() => _imgCache);
  }

  function bigHeight(k) {
    if (k && k.drawImage) return 46;
    if (k.type === 'experiment') return 34;
    return 40;
  }

  function makeLayout(exam) {
    const ks = sortedKey(exam);
    const choice = ks.filter((k) => k.type === 'choice');
    const fill = ks.filter((k) => k.type === 'fill');
    const big = ks.filter((k) => k.type === 'experiment' || k.type === 'calc');
    const pages = [];

    function newPage() {
      const p = { pageNo: pages.length + 1, choice: [], fills: [], bigs: [], y: CONTENT_TOP, labels: {} };
      pages.push(p);
      return p;
    }

    // 选择题：每页最多 42 题；题少时按 3 列均分，每列行数对齐（如 13 题 → 5/5/3）
    for (let i = 0; i < choice.length; i += CHOICE_MAX) {
      const p = newPage();
      p.choice = choice.slice(i, i + CHOICE_MAX);
      p.labels.choice = true;
      p.choiceRows = Math.min(CHOICE_ROWS, Math.ceil(p.choice.length / CHOICE_COLS));
      p.y = CONTENT_TOP + p.choiceRows * ROW_H + 6;
    }

    // 填空题：支持半栏（2列）与通栏（整行加长），紧接选择题
    if (fill.length) {
      let p = pages.length ? pages[pages.length - 1] : newPage();
      if (!p.labels.fill) {
        if (p.y + 12 > PAGE_BOTTOM) { p = newPage(); }
        p.labels.fill = true;
        p.fillLabelY = p.y + 2;
        p.y += 8;
      }
      let idx = 0;
      while (idx < fill.length) {
        const cur = fill[idx];
        if (cur.widthMode === 'full') {
          const rowH = fillHeight(cur);
          if (p.y + rowH > PAGE_BOTTOM) { p = newPage(); p.labels.fill = true; p.y = CONTENT_TOP; }
          p.fills.push({ k: cur, x: FILL_X, y: p.y, w: BIG_W, h: rowH });
          p.y += rowH + 4;
          idx += 1;
          continue;
        }
        const next = idx + 1 < fill.length && fill[idx + 1].widthMode !== 'full' ? fill[idx + 1] : null;
        const pair = next ? [cur, next] : [cur];
        const rowH = Math.max.apply(null, pair.map(fillHeight));
        if (p.y + rowH > PAGE_BOTTOM) { p = newPage(); p.labels.fill = true; p.y = CONTENT_TOP; }
        pair.forEach((k, j) => {
          p.fills.push({ k, x: FILL_X + j * (FILL_W + FILL_GAP), y: p.y, w: FILL_W, h: fillHeight(k) });
        });
        p.y += rowH + 4;
        idx += pair.length;
      }
    }

    // 实验 / 计算：全宽，放不下就新页
    if (big.length) {
      let p = pages.length ? pages[pages.length - 1] : newPage();
      if (!p.labels.bigs) {
        if (p.y + 12 > PAGE_BOTTOM) { p = newPage(); }
        p.labels.bigs = true;
        p.bigLabelY = p.y + 2;
        p.y += 8;
      }
      for (const k of big) {
        const h = bigHeight(k);
        if (p.y + h > PAGE_BOTTOM) { p = newPage(); p.labels.bigs = true; p.y = CONTENT_TOP; }
        p.bigs.push({ k, x: BIG_X, y: p.y, w: BIG_W, h });
        p.y += h + 4;
      }
    }

    if (!pages.length) { const p = newPage(); p.labels = {}; }
    pages.forEach((p, i) => { p.pageNo = i + 1; p.total = pages.length; });
    return { pages, choice, fill, big, exam };
  }

  function text(ctx, s, x, y, o = {}) {
    ctx.save();
    ctx.fillStyle = o.color || '#171717';
    ctx.font = (o.weight || 400) + ' ' + Math.round(mm(o.size || 4)) + 'px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.textAlign = o.align || 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(s == null ? '' : s), mm(x), mm(y));
    ctx.restore();
  }

  function line(ctx, x1, y1, x2, y2, color, width) {
    ctx.save();
    ctx.strokeStyle = color || '#c2bfb8';
    ctx.lineWidth = width || 1;
    ctx.beginPath(); ctx.moveTo(mm(x1), mm(y1)); ctx.lineTo(mm(x2), mm(y2)); ctx.stroke();
    ctx.restore();
  }

  function roundRect(ctx, x, y, w, h, r) {
    const X = mm(x), Y = mm(y), WW = mm(w), HH = mm(h), R = mm(r);
    ctx.beginPath();
    ctx.moveTo(X + R, Y);
    ctx.arcTo(X + WW, Y, X + WW, Y + HH, R);
    ctx.arcTo(X + WW, Y + HH, X, Y + HH, R);
    ctx.arcTo(X, Y + HH, X, Y, R);
    ctx.arcTo(X, Y, X + WW, Y, R);
    ctx.closePath();
  }

  function pageBits(pageNo) {
    const v = (pageNo - 1) & 3;
    const data = [(v >> 1) & 1, v & 1];
    const chk = data[0] ^ data[1];
    return [1, 1, ...data, chk, chk, 1, 1];
  }

  function drawPageCode(ctx, pageNo) {
    const bits = pageBits(pageNo);
    const x0 = 60, y0 = 283.5, cw = 3.2, ch = 4.0;
    bits.forEach((b, i) => {
      const x = x0 + i * cw;
      if (b) { ctx.fillStyle = '#171717'; ctx.fillRect(mm(x), mm(y0), mm(cw), mm(ch)); }
      else { ctx.strokeStyle = '#9f9b91'; ctx.lineWidth = 1; ctx.strokeRect(mm(x), mm(y0), mm(cw), mm(ch)); }
    });
  }

  function drawBox(ctx, cx, cy, halfW, halfH, r) {
    roundRect(ctx, cx - halfW, cy - halfH, halfW * 2, halfH * 2, r || 0.5);
    ctx.fillStyle = '#ffffff'; ctx.fill();
    ctx.lineWidth = 1.2; ctx.strokeStyle = '#6f6b63'; ctx.stroke();
  }

  function drawStudentGrid(ctx) {
    text(ctx, '学号（涂两位）', ID_LABEL_X, ID_LABEL_Y, { size: 2.6, color: '#9a9a97' });
    text(ctx, '十', ID_X, ID_Y - 2.2, { size: 1.9, align: 'center', color: '#9a9a97' });
    text(ctx, '个', ID_UNIT_X, ID_Y - 2.2, { size: 1.9, align: 'center', color: '#9a9a97' });
    [ID_X, ID_UNIT_X].forEach((cx) => {
      for (let d = 0; d < 10; d++) {
        const cy = ID_Y + d * ID_ROW_GAP;
        drawBox(ctx, cx, cy, ID_BOX_HALF, ID_BOX_HALF, 0.35);
        text(ctx, d, cx, cy + 0.05, { size: 1.7, align: 'center', color: '#5c5c5a' });
      }
    });
  }

  function drawHeader(ctx, layout, page, className) {
    const examName = String((layout.exam && layout.exam.name) || '考试');
    const titleSize = examName.length > 16 ? 4.4 : 5.1;
    text(ctx, '班级工作台 · 标准答题卡', 22, 14.5, { size: 2.9, color: '#9a9a97', weight: 500 });
    text(ctx, examName, 22, 23, { size: titleSize, weight: 700 });
    text(ctx, '班级：____________', 14, 30, { size: 3.3 });
    text(ctx, '姓名：____________', 82, 30, { size: 3.3 });
    drawStudentGrid(ctx);
        if (page.pageNo === 1) {
      text(ctx, '每页都要在右上角涂学号；选择题用 2B 铅笔把方框涂满涂黑；主观题在框内作答。', 14, 43.5,
        { size: 2.7, color: '#5c5c5a' });
    } else {
      line(ctx, 14, 43.5, 146, 43.5, '#c2bfb8', 1);
    }
  }

  function drawChoice(ctx, page) {
    const total = page.choice.reduce((a, k) => a + (+k.score || 0), 0);
    text(ctx, '一、选择题（每题 ' + r1((page.choice[0] && page.choice[0].score) || 2) + ' 分，共 ' + r1(total) + ' 分）',
      14, 48.5, { size: 3.4, weight: 700 });
    const rows = page.choiceRows || Math.min(CHOICE_ROWS, Math.ceil(page.choice.length / CHOICE_COLS));
    page.choice.forEach((q, idx) => {
      const col = Math.floor(idx / rows), row = idx % rows;
      if (col >= CHOICE_COLS) return;
      const x0 = CHOICE_X + col * CELL_W, y0 = CHOICE_Y + row * ROW_H;
      text(ctx, q.no + '.', x0 + 8, y0 + 5, { size: 3.0, weight: 600, align: 'right' });
      for (let k = 0; k < 4; k++) {
        const cx = x0 + OPT_FIRST + k * OPT_GAP, cy = y0 + 5;
        drawBox(ctx, cx, cy, BUBBLE_W / 2, BUBBLE_H / 2, 0.7);
        text(ctx, 'ABCD'[k], cx, cy + 0.05, { size: 2.5, align: 'center', color: '#8a8882' });
      }
    });
  }

  function drawFill(ctx, page) {
    text(ctx, '二、填空题', 14, page.fillLabelY || 48.5, { size: 3.4, weight: 700 });
    page.fills.forEach((box) => {
      const k = box.k;
      roundRect(ctx, box.x, box.y, box.w, box.h, 1.5);
      ctx.fillStyle = '#ffffff'; ctx.fill();
      ctx.strokeStyle = '#9f9b91'; ctx.lineWidth = 1.1; ctx.stroke();
      text(ctx, k.no + '. ' + typeLabel(k) + '（' + k.score + ' 分）', box.x + 3, box.y + 4,
        { size: 2.8, weight: 600 });
      const parts = partsOf(k);
      let lineNo = 0;
      const drawLine = (label, indent) => {
        const ly = box.y + 10.5 + lineNo * 10;
        if (ly <= box.y + box.h - 3) {
          if (label) text(ctx, label, box.x + 3, ly, { size: 2.3, color: '#5c5c5a' });
          line(ctx, box.x + 9 + (indent ? 5 : 0), ly + 1.4, box.x + box.w - 4, ly + 1.4, '#bbb7ad', 1.2);
        }
        lineNo++;
      };
      if (parts) {
        parts.forEach((part) => {
          for (let j = 0; j < part.blanks; j++) {
            drawLine(j === 0 ? '(' + part.label + ')' : '', j > 0);
          }
        });
      } else {
        const n = blanksOf(k);
        for (let i = 0; i < n; i++) drawLine('(' + (i + 1) + ')', false);
      }
    });
  }

  function drawBig(ctx, page) {
    text(ctx, '三、作图、实验与计算', 14, page.bigLabelY || 48.5, { size: 3.4, weight: 700 });
    page.bigs.forEach((box) => {
      const k = box.k;
      roundRect(ctx, box.x, box.y, box.w, box.h, 1.5);
      ctx.fillStyle = '#ffffff'; ctx.fill();
      ctx.strokeStyle = '#9f9b91'; ctx.lineWidth = 1.1; ctx.stroke();
      const label = k.drawImage ? '作图题' : typeLabel(k);
      text(ctx, k.no + '. ' + label + '（' + k.score + ' 分）', box.x + 3, box.y + 4.2,
        { size: 2.9, weight: 600 });
      if (k.drawImage) {
        const img = _imgCache.get(k.drawImage);
        if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
          const availW = Math.min(box.w - 20, 112);
          const availH = box.h - 11.5;
          const scale = Math.min(mm(availW) / img.naturalWidth, mm(availH) / img.naturalHeight);
          const dw = img.naturalWidth * scale;
          const dh = img.naturalHeight * scale;
          const dx = mm(box.x + box.w / 2) - dw / 2;
          const dy = mm(box.y + 7.2) + (mm(availH) - dh) / 2;
          ctx.drawImage(img, dx, dy, dw, dh);
        }
        text(ctx, '请在图中规范作图', box.x + box.w - 3, box.y + box.h - 2.6,
          { size: 2.1, color: '#9a9a97', align: 'right' });
      } else {
        for (let y = box.y + 9; y < box.y + box.h - 2.5; y += 5.5) {
          line(ctx, box.x + 3, y, box.x + box.w - 3, y, '#bbb7ad', 1.2);
        }
      }
    });
  }

  function drawFooter(ctx, page) {
    text(ctx, '班级工作台 · 标准答题卡', 14, 291, { size: 2.5, color: '#9a9a97' });
    text(ctx, '第 ' + page.pageNo + ' / ' + page.total + ' 页', 196, 291,
      { size: 2.5, color: '#9a9a97', align: 'right' });
  }

  function renderPage(ctx, layout, page, _student, _code, _total, className) {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
    const ms = mm(10);
    [[8, 8], [202, 8], [8, 289], [202, 289]].forEach(([cx, cy]) => {
      ctx.drawImage(marker, mm(cx) - ms / 2, mm(cy) - ms / 2, ms, ms);
    });
    drawHeader(ctx, layout, page, className);
    if (page.choice.length) drawChoice(ctx, page);
    if (page.fills.length) drawFill(ctx, page);
    if (page.bigs.length) drawBig(ctx, page);
    drawPageCode(ctx, page.pageNo);
    drawFooter(ctx, page);
  }

  function makeTemplate(layout) {
    const pages = layout.pages.map((page) => {
      const t = { pageNo: page.pageNo, objective: [], subjective: [] };
      const rows = page.choiceRows || Math.min(CHOICE_ROWS, Math.ceil(page.choice.length / CHOICE_COLS));
      for (let col = 0; col < CHOICE_COLS; col++) {
        const qs = [];
        for (let row = 0; row < rows; row++) {
          const idx = col * rows + row;
          if (idx < page.choice.length) qs.push(page.choice[idx]);
        }
        if (!qs.length) continue;
        const x0 = CHOICE_X + col * CELL_W;
        t.objective.push({
          col: col + 1,
          origin: [r1(tx(x0 + OPT_FIRST - BUBBLE_R)), r1(ty(CHOICE_Y + 5 - BUBBLE_R))],
          bubblesGap: r1(OPT_GAP * PPM),
          labelsGap: r1(ROW_H * PPM),
          labels: qs.map((q) => 'q' + q.no)
        });
      }
      page.fills.forEach((b) => {
        t.subjective.push({ page: page.pageNo, no: b.k.no, type: b.k.type, score: b.k.score,
          rect: [r1(tx(b.x)), r1(ty(b.y)), r1(b.w * PPM), r1(b.h * PPM)] });
      });
      page.bigs.forEach((b) => {
        t.subjective.push({ page: page.pageNo, no: b.k.no, type: b.k.type, score: b.k.score,
          rect: [r1(tx(b.x)), r1(ty(b.y)), r1(b.w * PPM), r1(b.h * PPM)] });
      });
      return t;
    });

    const fieldBlocks = {
      ID: {
        fieldDetectionType: 'BUBBLES_THRESHOLD',
        bubbleFieldType: 'QTYPE_INT',
        bubbleDimensions: [18, 18],
        origin: [r1(tx(ID_X - ID_R)), r1(ty(ID_Y - ID_R))],
        bubblesGap: r1(ID_ROW_GAP * PPM),
        labelsGap: r1((ID_UNIT_X - ID_X) * PPM),
        fieldLabels: ['id1', 'id2']
      }
    };
    pages.forEach((p) => {
      p.objective.forEach((b) => {
        fieldBlocks['P' + p.pageNo + 'C' + b.col] = {
          fieldDetectionType: 'BUBBLES_THRESHOLD',
          bubbleFieldType: 'QTYPE_MCQ4',
          origin: b.origin, bubblesGap: b.bubblesGap, labelsGap: b.labelsGap,
          fieldLabels: b.labels
        };
      });
    });

    return {
      version: 2,
      templateId: (layout.exam && layout.exam.id) || 'exam',
      templateDimensions: [TW, TH],
      bubbleDimensions: [27, 27],
      preProcessors: [{
        name: 'CropOnMarkers',
        options: {
          processingImageShape: [H, W], type: 'FOUR_MARKERS',
          referenceImage: 'omr_marker.jpg', markerDimensions: [59, 59],
          tuningOptions: { min_matching_threshold: 0.2, marker_rescale_range: [60, 140],
            marker_rescale_steps: 8, apply_erode_subtract: true }
        }
      }],
      fieldBlocks,
      subjective: pages.flatMap((p) => p.subjective),
      pages,
      identity: {
        type: 'number_grid',
        digits: 2,
        studentGrid: {
          tensX: ID_X, unitsX: ID_UNIT_X, y0: ID_Y, rowGap: ID_ROW_GAP, radius: ID_R
        },
        pageCode: { x: 60, y: 283.5, cellWidth: 3.2, cellHeight: 4.0, cells: 8, dataBits: 2 }
      }
    };
  }

  function build(exam, students, className) {
    const layout = makeLayout(exam);
    const template = makeTemplate(layout);
    return {
      version: 2,
      createdAt: Date.now(),
      className: className || '',
      studentCount: students.length,
      template,
      pages: layout.pages.length
    };
  }

  function print(exam, students, className) {
    const count = Math.max(1, Math.min(255, (students || []).length));
    const layout = makeLayout(exam);
    const w = window.open('', '_blank');
    if (!w) return false;
    w.document.write('<!doctype html><html><head><meta charset="utf-8"><title>答题卡</title><style>' +
      'body{margin:0;background:#ececea;font-family:"PingFang SC","Microsoft YaHei",sans-serif}' +
      '.bar{position:sticky;top:0;display:flex;gap:12px;align-items:center;padding:10px 16px;background:#fff;border-bottom:1px solid #ddd;z-index:9}' +
      '.bar b{font-size:14px}.bar span{font-size:12px;color:#888}.bar button{margin-left:auto;height:34px;padding:0 14px;border:0;border-radius:9px;background:#171717;color:#fff;cursor:pointer}' +
      '#pages{padding:16px;text-align:center}#pages img{display:block;width:210mm;height:297mm;margin:0 auto 14px;box-shadow:0 8px 24px rgba(0,0,0,.12)}' +
      '@media print{@page{size:A4;margin:0}body{background:#fff}.bar{display:none}#pages{padding:0;text-align:left}' +
      '#pages img{margin:0;box-shadow:none;page-break-after:always;break-after:page}#pages img:last-child{page-break-after:auto;break-after:auto}}' +
      '</style></head><body><div class="bar"><b>通用答题卡</b><span>' + count + ' 份 · 共 ' +
      (layout.pages.length * count) + ' 页 · 学生每页涂两位学号</span><button onclick="window.print()">打印</button></div>' +
      '<div id="pages">正在生成…</div></body></html>');
    w.document.close();
    Promise.all([markerReady, preloadImages(layout)]).then(() => {
      const host = w.document.getElementById('pages');
      if (!host) return;
      host.innerHTML = '';
      const canvas = document.createElement('canvas');
      canvas.width = W; canvas.height = H;
      const ctx = canvas.getContext('2d');
      for (let i = 0; i < count; i++) {
        layout.pages.forEach((page) => {
          renderPage(ctx, layout, page, null, 0, count, className);
          const img = w.document.createElement('img');
          img.src = canvas.toDataURL('image/jpeg', 0.95);
          host.appendChild(img);
        });
      }
      setTimeout(() => { try { w.focus(); w.print(); } catch (e) { } }, 700);
    });
    return true;
  }

  window.ExamCard = { build, print, layout: makeLayout, template: makeTemplate, renderPage, markerReady, preloadImages };
})();
