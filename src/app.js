'use strict';

/* =========================================================
   工具
   ========================================================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const pad2 = (n) => String(n).padStart(2, '0');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const uid = (p = 'id') => p + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < String(str).length; i++) { h ^= String(str).charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function seeded(seed) {
  let s = seed >>> 0;
  return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
}
function dstr(d = new Date()) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
function parseDate(s) { if (!s) return null; const p = String(s).split('-').map(Number); if (p.length < 3 || isNaN(p[0])) return null; return new Date(p[0], p[1] - 1, p[2]); }
function startOfDay(d = new Date()) { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; }
function dayDiff(a, b) { return Math.round((startOfDay(a) - startOfDay(b)) / 86400000); }
function daysToBirthday(bd) {
  const b = parseDate(bd); if (!b) return null;
  const t = startOfDay();
  let d = new Date(t.getFullYear(), b.getMonth(), b.getDate());
  if (d < t) d = new Date(t.getFullYear() + 1, b.getMonth(), b.getDate());
  return Math.round((d - t) / 86400000);
}
function ageOf(bd) {
  const b = parseDate(bd); if (!b) return null;
  const t = new Date(); let a = t.getFullYear() - b.getFullYear();
  if (t.getMonth() < b.getMonth() || (t.getMonth() === b.getMonth() && t.getDate() < b.getDate())) a--;
  return a;
}
function weekNo() {
  const st = parseDate(S.settings.termStart); if (!st) return 1;
  return Math.max(1, Math.floor(dayDiff(new Date(), st) / 7) + 1);
}
function weekdayCN(d = new Date()) { return '星期' + '日一二三四五六'[d.getDay()]; }
function downloadFile(name, content, type) {
  const blob = new Blob([content], { type: type || 'text/plain;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}
function toCSV(rows) {
  const cell = (v) => { const s = String(v == null ? '' : v); return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  return '﻿' + rows.map((r) => r.map(cell).join(',')).join('\r\n');
}

/* =========================================================
   图标
   ========================================================= */
const I = {
  logo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="9" r="4.2"/><path d="M4.5 21c.8-4.2 3.7-6.4 7.5-6.4s6.7 2.2 7.5 6.4" stroke-linecap="round"/></svg>',
  room: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="4" width="18" height="6" rx="1.5"/><path d="M5 14h4M15 14h4M5 18h4M15 18h4" stroke-linecap="round"/></svg>',
  users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c.6-3 2.8-4.6 5.5-4.6s4.9 1.6 5.5 4.6" stroke-linecap="round"/><path d="M15.5 5.2a3 3 0 0 1 0 5.6M17 14.6c2 .5 3.2 2 3.6 4.4" stroke-linecap="round"/></svg>',
  calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4" stroke-linecap="round"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"/></svg>',
  search: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4-4" stroke-linecap="round"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14" stroke-linecap="round"/></svg>',
  x: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M6 6l12 12M18 6L6 18" stroke-linecap="round"/></svg>',
  zin: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M12 6v12M6 12h12" stroke-linecap="round"/></svg>',
  zout: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M6 12h12" stroke-linecap="round"/></svg>',
  fit: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
  full: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"/></svg>',
  down: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M12 4v11M7 10l5 5 5-5M5 20h14" stroke-linecap="round"/></svg>',
  up: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M12 20V9M7 14l5-5 5 5M5 4h14" stroke-linecap="round"/></svg>',
  trash: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13"/></svg>',
  edit: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3z"/><path d="M13.5 6.5l3 3"/></svg>',
  spark: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/></svg>',
  eye: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3.2"/></svg>',
  trophy: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5v1.5A3.5 3.5 0 0 0 8.5 11M16 6h3v1.5a3.5 3.5 0 0 1-3.5 3.5" stroke-linecap="round"/><path d="M12 13v4M9 20h6" stroke-linecap="round"/></svg>',
  check: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12.5l4.5 4.5L19 7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  book: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 5.5v16M8 7h8M8 11h6" stroke-linecap="round"/></svg>',
  clipboard: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2.8h6V4M8.5 10h7M8.5 14h7M8.5 18h4" stroke-linecap="round"/></svg>'
};

/* =========================================================
   常量与默认状态
   ========================================================= */
const LS_KEY = 'banji-workbench-v1';
/* 教室视角是每台设备自己的偏好：办公电脑看学生视角，白板可以单独切老师视角，互不影响 */
const VIEW_KEY = 'banji-workbench-view';
let teacherView = false;
try { teacherView = localStorage.getItem(VIEW_KEY) === 'teacher'; } catch (e) { }
function isTeacherView() { return teacherView; }
function setTeacherView(on) {
  teacherView = !!on;
  try { localStorage.setItem(VIEW_KEY, teacherView ? 'teacher' : 'student'); } catch (e) { }
  V.init = false;
  render();
}
const INK = '#171717';
const HAIR_F = '#2e2521';   // 女生头发用深棕，和男生的纯黑拉开一点层次
const GROUPS = [
  { name: '第一组', color: '#e5483b' }, // 红
  { name: '第二组', color: '#2f7ff0' }, // 蓝
  { name: '第三组', color: '#1d9a57' }, // 绿
  { name: '第四组', color: '#e89a0c' }, // 橙
  { name: '第五组', color: '#7c5cd6' }, // 紫
  { name: '第六组', color: '#0ea5a4' }, // 青
  { name: '第七组', color: '#e0558c' }, // 粉
  { name: '第八组', color: '#8b6a3f' }, // 棕
  { name: '第九组', color: '#37479e' }  // 藏蓝
];
const REASONS = [
  { t: '小表扬', d: 0.5 }, { t: '积极发言', d: 1 }, { t: '帮助同学', d: 1 }, { t: '作业优秀', d: 1 },
  { t: '值日认真', d: 1 }, { t: '进步明显', d: 2 },
  { t: '小提醒', d: -0.5 }, { t: '违纪', d: -1 }, { t: '作业未交', d: -1 }, { t: '迟到', d: -1 }
];
function allReasons() {
  const custom = S && S.settings && Array.isArray(S.settings.customReasons) ? S.settings.customReasons : [];
  return REASONS.concat(custom);
}
/* 班级公示栏（黑板）的四个栏目 */
const BOARD_CATS = [
  { key: 'morning', label: '早读优秀', short: '早读', tone: 'amber', chalk: '#f0c75e', ph: '如：徐诗涵、郑沐靖 朗读响亮' },
  { key: 'good', label: '好人好事', short: '好事', tone: 'green', chalk: '#8fd3a3', ph: '如：曾煜城 帮同学捡起文具' },
  { key: 'late', label: '迟到', short: '迟到', tone: 'blue', chalk: '#8ec5f0', ph: '如：韩泽宇（可用下方一键导入）' },
  { key: 'rule', label: '违规提醒', short: '违规', tone: 'red', chalk: '#f0958b', ph: '如：郑俊熙 课间在走廊追逐' }
];
function boardCat(k) { return BOARD_CATS.find((c) => c.key === k) || BOARD_CATS[0]; }
function boardToday(cat) { return (S.board || []).filter((e) => e.date === dstr() && (!cat || e.cat === cat)); }
const ATT_LABEL = { present: '出勤', leave: '请假', absent: '缺勤', late: '迟到' };
const ATT_TONE = { present: 'green', leave: 'amber', absent: 'red', late: 'blue' };

/* ---------- 作业登记 ----------
   每份作业一张记录表：records[sid] = { st, ts }。
   st 为 done / excellent / revise / missing，没登记就是缺省。
   点学生依次循环：已交 → 优秀 → 需订正 → 未交 → 清空。 */
const HW_STATES = [
  { st: 'done', label: '已交', full: '已交', tone: 'green' },
  { st: 'excellent', label: '优秀', full: '优秀', tone: 'blue' },
  { st: 'revise', label: '订正', full: '需订正', tone: 'amber' },
  { st: 'missing', label: '未交', full: '未交', tone: 'red' }
];
const HW_TYPES = ['书面作业', '练习册', '试卷', '背诵', '预习', '订正', '实践'];
function hwStateDef(st) { return HW_STATES.find((x) => x.st === st) || null; }

/* ---------- 成长记录 ---------- */
const GROWTH_KINDS = [
  { k: 'praise', label: '表扬', tone: 'green' },
  { k: 'talk', label: '谈话', tone: 'blue' },
  { k: 'visit', label: '家访', tone: 'amber' },
  { k: 'award', label: '获奖', tone: 'pink' },
  { k: 'other', label: '其他', tone: 'gray' }
];
function growthKindDef(k) { return GROWTH_KINDS.find((x) => x.k === k) || GROWTH_KINDS[4]; }

/* ---------- 考试题型（成绩 / AI 改卷共用） ---------- */
const Q_TYPES = [
  { k: 'choice', label: '选择题', tone: 'blue', objective: true, short: '选择' },
  { k: 'fill', label: '填空题', tone: 'green', objective: true, short: '填空' },
  { k: 'experiment', label: '实验题', tone: 'amber', objective: false, short: '实验' },
  { k: 'calc', label: '计算题', tone: 'red', objective: false, short: '计算' }
];
function qTypeDef(k) { return Q_TYPES.find((x) => x.k === k) || Q_TYPES[0]; }

/* ---------- v0.12 API 直连：服务商预设与运行状态 ----------
   Key 只存在办公电脑 server.js 的 data/ai-config.json，
   客户端只拿 status，不拿 Key。 */
const AI_PRESETS = [
  { k: 'qwen', label: '通义千问（DashScope 兼容）', base: 'https://dashscope.aliyuncs.com/compatible-mode/v1', model: 'qwen-vl-plus' },
  { k: 'zhipu', label: '智谱 GLM', base: 'https://open.bigmodel.cn/api/paas/v4', model: 'glm-4v-flash' },
  { k: 'moonshot', label: 'Kimi（Moonshot）', base: 'https://api.moonshot.cn/v1', model: 'moonshot-v1-8k-vision-preview' },
  { k: 'ark', label: '豆包（火山方舟）', base: 'https://ark.cn-beijing.volces.com/api/v3', model: 'ep-你的推理接入点ID' },
  { k: 'deepseek', label: 'DeepSeek', base: 'https://api.deepseek.com/v1', model: 'deepseek-chat' },
  { k: 'siliconflow', label: '硅基流动', base: 'https://api.siliconflow.cn/v1', model: 'Qwen/Qwen2.5-VL-72B-Instruct' },
  { k: 'custom', label: '自定义（OpenAI 兼容）', base: '', model: '' }
];
let AI_CFG = { checked: false, loading: false, available: false, configured: false, editable: false, baseUrl: '', model: '', keyMasked: '', timeout: 90, error: '' };

/* ---------- 宠物养成 ----------
   每个学生一只宠物；用「可用积分」投喂，1 分 = 1 点成长。
   积分榜按累计表现排名，投喂不会扣掉榜上的分数。
   等级门槛：Lv.1–10；Lv.4 / Lv.7 / Lv.10 进化。 */
const PET_LEVELS = [0, 10, 25, 45, 70, 100, 140, 190, 250, 320];
const PET_STAGE_AT = [1, 4, 7, 10];
const PET_INK = '#3d352f';
const PET_SPECIES = [
  // —— 最初的 10 种（手绘形象）——
  { id: 'cat', name: '小猫', type: 'animal', stages: ['奶猫', '花猫', '灵猫', '九尾猫'] },
  { id: 'dog', name: '小狗', type: 'animal', stages: ['奶狗', '小狗', '忠犬', '天犬'] },
  { id: 'rabbit', name: '小兔', type: 'animal', stages: ['兔团', '垂耳兔', '月光兔', '玉兔'] },
  { id: 'fox', name: '小狐', type: 'animal', stages: ['狐崽', '小狐', '灵狐', '九尾狐'] },
  { id: 'dragon', name: '幼龙', type: 'animal', stages: ['龙崽', '幼龙', '飞龙', '天龙'] },
  { id: 'owl', name: '猫头鹰', type: 'animal', stages: ['雏鸮', '小猫头鹰', '夜鸮', '智慧鸮'] },
  { id: 'penguin', name: '企鹅', type: 'animal', stages: ['小企鹅', '企鹅', '冰企鹅', '极光企鹅'] },
  { id: 'sunflower', name: '向日葵', type: 'plant', stages: ['种子', '嫩芽', '向日葵', '太阳花王'] },
  { id: 'cactus', name: '仙人掌', type: 'plant', stages: ['小刺球', '仙人掌', '开花仙人掌', '沙漠之王'] },
  { id: 'succulent', name: '多肉', type: 'plant', stages: ['叶插', '小多肉', '莲座多肉', '玉莲'] },
  // —— v0.5 新增 40 种原创形象（参数化绘制）——
  { id: 'panda', name: '熊猫', type: 'animal', gen: true, arch: 'beast', ears: 'round', tail: 'short', extra: 'mask', c1: '#f4f2ee', c2: '#ffffff', c3: '#2b2a28', stages: ['团子熊猫', '熊猫', '竹影熊猫', '竹林守护者'] },
  { id: 'tiger', name: '小虎', type: 'animal', gen: true, arch: 'beast', ears: 'round', tail: 'thin', extra: 'stripes', c1: '#f2a33c', c2: '#fff1d6', c3: '#4a3524', stages: ['虎崽', '小虎', '猛虎', '山君'] },
  { id: 'lion', name: '小狮', type: 'animal', gen: true, arch: 'beast', ears: 'round', tail: 'thin', extra: 'mane', c1: '#e8b04a', c2: '#ffedc7', c3: '#b06a24', stages: ['狮崽', '小狮', '雄狮', '草原之王'] },
  { id: 'bear', name: '小熊', type: 'animal', gen: true, arch: 'beast', ears: 'round', tail: 'short', c1: '#b98a5c', c2: '#f3dfc4', c3: '#7c5534', stages: ['熊崽', '小熊', '大熊', '森林巨熊'] },
  { id: 'deer', name: '小鹿', type: 'animal', gen: true, arch: 'beast', ears: 'long', tail: 'short', extra: 'antler', c1: '#c98d5a', c2: '#f7e5cf', c3: '#8a5a2b', stages: ['鹿崽', '小鹿', '灵鹿', '森之守护'] },
  { id: 'sheep', name: '小羊', type: 'animal', gen: true, arch: 'beast', ears: 'floppy', extra: 'fluff', c1: '#f2efe8', c2: '#ffffff', c3: '#d7c9b4', stages: ['羊毛团', '小羊', '云羊', '云海牧者'] },
  { id: 'monkey', name: '小猴', type: 'animal', gen: true, arch: 'beast', ears: 'round', tail: 'curly', c1: '#a9713f', c2: '#f0d6b8', c3: '#7a4b26', stages: ['猴崽', '小猴', '灵猴', '花果山小圣'] },
  { id: 'pig', name: '小猪', type: 'animal', gen: true, arch: 'beast', ears: 'pointy', tail: 'curly', extra: 'snout', c1: '#f2a7b3', c2: '#ffd8df', c3: '#d9738a', stages: ['猪崽', '小猪', '圆滚猪', '福气猪'] },
  { id: 'frog', name: '小蛙', type: 'animal', gen: true, arch: 'beast', ears: 'none', extra: 'frogEyes', c1: '#7ac36a', c2: '#e6f5c8', c3: '#4c8a3f', stages: ['蝌蚪', '小蛙', '跳蛙', '荷叶王'] },
  { id: 'turtle', name: '小龟', type: 'animal', gen: true, arch: 'beast', ears: 'none', extra: 'shell', c1: '#7fbf8a', c2: '#e7f0c8', c3: '#4f7d52', stages: ['龟蛋', '小龟', '坚甲龟', '玄武'] },
  { id: 'whale', name: '小鲸', type: 'animal', gen: true, arch: 'fish', extra: 'spout', c1: '#5aa9d6', c2: '#d8eef8', c3: '#2f6f99', stages: ['水泡', '小鲸', '歌鲸', '深海巨鲸'] },
  { id: 'dolphin', name: '海豚', type: 'animal', gen: true, arch: 'fish', extra: 'fin', c1: '#7fb6d9', c2: '#dff0f8', c3: '#3f6f92', stages: ['小豚', '海豚', '跃豚', '浪花使者'] },
  { id: 'seal', name: '海豹', type: 'animal', gen: true, arch: 'fish', extra: 'flipper', c1: '#b7c9d6', c2: '#f3f7fa', c3: '#6f8494', stages: ['海豹团', '小海豹', '冰海豹', '极地守望'] },
  { id: 'otter', name: '水獭', type: 'animal', gen: true, arch: 'fish', extra: 'whisker', c1: '#b98a63', c2: '#f0dcc4', c3: '#7a5638', stages: ['獭崽', '小水獭', '河獭', '溪流猎手'] },
  { id: 'squirrel', name: '松鼠', type: 'animal', gen: true, arch: 'beast', ears: 'pointy', tail: 'bushy', c1: '#d99a54', c2: '#ffe7c6', c3: '#9a5f2a', stages: ['松鼠崽', '小松鼠', '大尾松鼠', '橡果收藏家'] },
  { id: 'hedgehog', name: '刺猬', type: 'animal', gen: true, arch: 'beast', ears: 'round', extra: 'spikes', c1: '#b98a5c', c2: '#f3dfc4', c3: '#6f4a2c', stages: ['刺球', '小刺猬', '尖刺猬', '林间小刺球'] },
  { id: 'bat', name: '小蝠', type: 'animal', gen: true, arch: 'beast', ears: 'pointy', tail: 'short', extra: 'wings', c1: '#8a7fb5', c2: '#e6e0f7', c3: '#5b5286', stages: ['蝠崽', '小蝠', '夜蝠', '暮色飞影'] },
  { id: 'bee', name: '蜜蜂', type: 'animal', gen: true, arch: 'bug', extra: 'wings', c1: '#f2c94c', c2: '#fff3c4', c3: '#3b3324', stages: ['蜂卵', '小蜜蜂', '花间蜂', '蜜糖使者'] },
  { id: 'butterfly', name: '蝴蝶', type: 'animal', gen: true, arch: 'bug', extra: 'bigWings', c1: '#c78be0', c2: '#f3e2fb', c3: '#8a4fa8', stages: ['毛毛虫', '小蝶', '花蝶', '星辉蝶'] },
  { id: 'snail', name: '蜗牛', type: 'animal', gen: true, arch: 'bug', extra: 'shell', c1: '#a8c98a', c2: '#eef5d9', c3: '#c98a5c', stages: ['蜗牛卵', '小蜗牛', '慢蜗牛', '壳中旅人'] },
  { id: 'hamster', name: '仓鼠', type: 'animal', gen: true, arch: 'beast', ears: 'round', tail: 'short', c1: '#e8b98a', c2: '#fff0dc', c3: '#b07a4a', stages: ['仓鼠团', '小仓鼠', '圆脸仓鼠', '颊袋收藏家'] },
  { id: 'elephant', name: '小象', type: 'animal', gen: true, arch: 'beast', ears: 'bigRound', tail: 'thin', extra: 'trunk', c1: '#9fb6cf', c2: '#e8f0f8', c3: '#637b95', stages: ['象宝宝', '小象', '长鼻象', '巨象'] },
  { id: 'chick', name: '小鸡', type: 'animal', gen: true, arch: 'bird', extra: 'crest', c1: '#f6d55c', c2: '#fff4c2', c3: '#e89a0c', stages: ['蛋壳鸡', '小鸡', '小黄鸡', '晨鸣使者'] },
  { id: 'duck', name: '小鸭', type: 'animal', gen: true, arch: 'bird', extra: 'bill', c1: '#f2e6c8', c2: '#fff9e8', c3: '#e89a0c', stages: ['鸭蛋', '小鸭', '水鸭', '湖畔鸭'] },
  { id: 'peacock', name: '孔雀', type: 'animal', gen: true, arch: 'bird', extra: 'plume', c1: '#4f9ec9', c2: '#dff0f8', c3: '#2f6f99', stages: ['孔雀崽', '小孔雀', '开屏孔雀', '羽之王者'] },
  { id: 'unicorn', name: '独角兽', type: 'fantasy', gen: true, arch: 'beast', ears: 'pointy', tail: 'bushy', extra: 'horn', c1: '#f2e9fb', c2: '#ffffff', c3: '#c78be0', stages: ['独角兽崽', '小独角兽', '星光独角兽', '虹光天马'] },
  { id: 'pegasus', name: '天马', type: 'fantasy', gen: true, arch: 'beast', ears: 'pointy', tail: 'bushy', extra: 'wings', c1: '#dce8f8', c2: '#ffffff', c3: '#8a9ff0', stages: ['天马崽', '小天马', '云翼天马', '苍穹飞马'] },
  { id: 'phoenix', name: '小凤凰', type: 'fantasy', gen: true, arch: 'bird', extra: 'flame', c1: '#ef8f4b', c2: '#ffe3b0', c3: '#e5483b', stages: ['火羽', '小凤凰', '烈焰凤凰', '不死鸟'] },
  { id: 'golem', name: '石灵', type: 'fantasy', gen: true, arch: 'blob', extra: 'rock', c1: '#9a9a8f', c2: '#d8d8cf', c3: '#5f6b5a', stages: ['小石粒', '石灵', '岩甲石灵', '山岳之灵'] },
  { id: 'ghost', name: '小幽灵', type: 'fantasy', gen: true, arch: 'blob', extra: 'ghost', c1: '#cdd6ee', c2: '#f4f6ff', c3: '#8a9bd6', stages: ['小雾团', '小幽灵', '夜游幽灵', '月下幽影'] },
  { id: 'slime', name: '史莱姆', type: 'fantasy', gen: true, arch: 'blob', extra: 'slime', c1: '#8fd6a0', c2: '#e3f7e7', c3: '#4f9b6a', stages: ['黏液团', '小史莱姆', '碧波史莱姆', '软糖之王'] },
  { id: 'sprite', name: '小精灵', type: 'fantasy', gen: true, arch: 'blob', extra: 'sprite', c1: '#f2d38b', c2: '#fff6dd', c3: '#e89a0c', stages: ['光点', '小精灵', '星尘精灵', '许愿精灵'] },
  { id: 'mushroom', name: '小蘑菇', type: 'plant', gen: true, arch: 'plant', extra: 'cap', c1: '#ef8f8f', c2: '#fff0e8', c3: '#ffffff', stages: ['孢子', '小蘑菇', '花帽蘑菇', '林间菇王'] },
  { id: 'lotus', name: '小莲', type: 'plant', gen: true, arch: 'plant', extra: 'petals', c1: '#f2a6c0', c2: '#ffe3ee', c3: '#e8c445', stages: ['莲子', '小莲', '莲华', '净水莲王'] },
  { id: 'bamboo', name: '小竹', type: 'plant', gen: true, arch: 'plant', extra: 'stalks', c1: '#7fbf7f', c2: '#dff0d0', c3: '#4f8a55', stages: ['竹笋', '小竹', '翠竹', '竹海守望'] },
  { id: 'sakura', name: '小樱', type: 'plant', gen: true, arch: 'plant', extra: 'blossom', c1: '#f4b8c8', c2: '#ffeaf0', c3: '#d97a9a', stages: ['花苞', '小樱', '樱华', '千年樱'] },
  { id: 'rose', name: '玫瑰', type: 'plant', gen: true, arch: 'plant', extra: 'rose', c1: '#e56a7a', c2: '#ffd9df', c3: '#4f8a55', stages: ['花种', '小玫瑰', '盛放玫瑰', '荆棘玫瑰王'] },
  { id: 'clover', name: '四叶草', type: 'plant', gen: true, arch: 'plant', extra: 'clover', c1: '#7fc47f', c2: '#e6f5d8', c3: '#4f8a55', stages: ['小芽', '三叶草', '四叶草', '幸运草王'] },
  { id: 'acorn', name: '橡果', type: 'plant', gen: true, arch: 'plant', extra: 'acorn', c1: '#c98a5c', c2: '#f3dfc4', c3: '#7a4b26', stages: ['橡子', '小橡果', '橡果精灵', '橡树之心'] },
  { id: 'strawberry', name: '草莓', type: 'plant', gen: true, arch: 'plant', extra: 'berry', c1: '#ef6f6f', c2: '#ffd4d4', c3: '#4f8a55', stages: ['花芽', '小草莓', '蜜草莓', '草莓甜心'] }
];
function petDef(kind) { return PET_SPECIES.find((p) => p.id === kind) || PET_SPECIES[0]; }

const SCHEDULE_SLOTS = [
  ['08:00', '08:40'], ['08:50', '09:30'], ['10:00', '10:40'], ['10:50', '11:30'],
  ['14:00', '14:40'], ['14:50', '15:30'], ['15:40', '16:20'], ['16:30', '17:10'],
  ['19:00', '19:40'], ['19:50', '20:30']
];
function defaultSchedule() {
  const names = ['语文', '数学', '英语', '物理', '体育', '历史'];
  return names.map((name, i) => ({ start: SCHEDULE_SLOTS[i][0], end: SCHEDULE_SLOTS[i][1], name }));
}
/* ---------- 周课程表 ----------
   我的课表（mine）和班级课表（klass）共用一套节次时间。
   cells 的键是「星期-节次」，星期 0 = 周一，节次 0 = 第 1 节。 */
const TT_DAYS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
function defaultTimetable() {
  return {
    days: 5,
    periods: SCHEDULE_SLOTS.slice(0, 8).map(([start, end]) => ({ start, end })),
    mine: { cells: {} },
    klass: { cells: {} }
  };
}
function ttCellFromText(text) {
  const s = String(text || '').trim();
  if (!s) return null;
  const parts = s.split(/\s+/).filter(Boolean);
  if (!parts.length) return null;
  return { subject: parts[0].slice(0, 16), detail: parts.slice(1).join(' ').slice(0, 30) };
}
function demoTimetable() {
  const tt = defaultTimetable();
  const mine = [
    ['物理 初二（3）班', '', '物理 初二（5）班', '', '物理 初二（2）班'],
    ['', '物理 初二（3）班', '', '物理 初二（3）班', ''],
    ['物理 初二（5）班', '', '物理 初二（3）班 · 实验室', '', '物理 初二（3）班'],
    ['', '物理 初二（5）班', '', '物理 初二（5）班', ''],
    ['物理 初二（3）班', '', '物理 初二（2）班', '', ''],
    ['', '物理 初二（2）班', '', '教研 物理组', '物理 初二（5）班'],
    ['教研 物理组', '', '', '', '班会 初二（3）班'],
    ['', '社团 科技社', '', '', '']
  ];
  const klass = [
    ['语文 王老师', '数学 陈老师', '英语 李老师', '物理 李老师', '化学 张老师'],
    ['数学 陈老师', '英语 李老师', '语文 王老师', '数学 陈老师', '物理 李老师'],
    ['英语 李老师', '语文 王老师', '数学 陈老师', '英语 李老师', '语文 王老师'],
    ['物理 李老师', '化学 张老师', '物理 李老师', '语文 王老师', '数学 陈老师'],
    ['化学 张老师', '物理 李老师', '体育 赵老师', '化学 张老师', '英语 李老师'],
    ['体育 赵老师', '体育 赵老师', '历史 周老师', '体育 赵老师', '历史 周老师'],
    ['自习', '历史 周老师', '自习', '自习', '班会 李老师'],
    ['', '', '', '', '']
  ];
  mine.forEach((row, p) => row.forEach((text, d) => { const c = ttCellFromText(text); if (c) tt.mine.cells[`${d}-${p}`] = c; }));
  klass.forEach((row, p) => row.forEach((text, d) => { const c = ttCellFromText(text); if (c) tt.klass.cells[`${d}-${p}`] = c; }));
  return tt;
}
function defaultSettings() {
  const schedule = defaultSchedule();
  return {
    className: '初二（3）班', school: '星海实验中学',
    rows: 6, pairs: 4, termStart: '2026-08-31',
    teacherName: '李老师', teacherGender: 'F', subject: '物理',
    schedule,
    courses: schedule.map((x) => x.name),   // 兼容旧版数据与备份
    timetable: defaultTimetable(),           // 周课程表：我的 / 班级
    customReasons: [],                      // 老师自己添加的点评理由
    examName: '期中考试', examDate: '2026-11-18'
  };
}
function defaultState() {
  return {
    v: 1, settings: defaultSettings(), students: [], seats: {}, attendance: {},
    points: [], pointsDeleted: [], notes: [], notesDeleted: [],
    homeworks: [], homeworksDeleted: [], exams: [], examsDeleted: [], examClasses: [],
    todos: [], picks: [], pets: {}, board: []
  };
}

/* 示例班级：46 人，虚构姓名与信息 */
const DEMO_NAMES = [
  ['徐诗涵', 'F'], ['郑俊熙', 'M'], ['韩泽宇', 'M'], ['郑沐靖', 'F'], ['刘欣妍', 'F'], ['徐若曦', 'F'], ['曾煜城', 'M'], ['朱思琪', 'F'],
  ['郭嘉豪', 'M'], ['袁语嫣', 'F'], ['蒋诗涵', 'F'], ['贾雨萱', 'F'], ['董睿泽', 'M'], ['胡沐晴', 'F'], ['丁思琪', 'F'], ['彭雨萱', 'F'],
  ['郑可欣', 'F'], ['谢雨桐', 'F'], ['萧嘉豪', 'M'], ['萧煜城', 'M'], ['卢一帆', 'M'], ['李嘉豪', 'M'], ['韩雨彤', 'F'], ['郑思成', 'M'],
  ['魏宇轩', 'M'], ['萧铭轩', 'M'], ['丁佳怡', 'F'], ['赵俊熙', 'M'], ['林思琪', 'F'], ['周子轩', 'M'], ['蒋嘉豪', 'M'], ['罗煜城', 'M'],
  ['马煜城', 'M'], ['萧雨彤', 'F'], ['卢明远', 'M'], ['傅佳怡', 'F'], ['陈俊熙', 'M'], ['贾俊杰', 'M'], ['张煜城', 'M'], ['高明远', 'M'],
  ['高子涵', 'F'], ['于静怡', 'F'], ['董铭轩', 'M'], ['陈雅琪', 'F'], ['卢欣怡', 'F'], ['沈炜轩', 'M']
];

function demoState() {
  const S0 = defaultState();
  S0.settings.timetable = demoTimetable();
  const r = seeded(20261031);
  const today = new Date();
  const students = DEMO_NAMES.map(([name, gender], i) => {
    let birthday;
    if (i < 5) {
      const d = new Date(today); d.setDate(d.getDate() + [1, 2, 3, 5, 6][i]);
      birthday = '2012-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
    } else {
      birthday = '2012-' + pad2(1 + Math.floor(r() * 12)) + '-' + pad2(1 + Math.floor(r() * 28));
    }
    return {
      id: 's' + (i + 1), name, gender, no: pad2(i + 1), group: i % GROUPS.length,
      role: i === 3 ? '班长' : i === 8 ? '学习委员' : i === 17 ? '体育委员' : '',
      tags: i % 9 === 0 ? ['班干部'] : (i % 13 === 0 ? ['重点关注'] : []),
      birthday, phone: '138****' + pad2(10 + (i % 80)), note: '',
      // 示例档案：家长、住宿、家庭与健康情况
      parentName: name.slice(0, 1) + (gender === 'F' ? '女士' : '先生'),
      parentRel: gender === 'F' ? '母亲' : '父亲',
      parent2Name: '', parent2Rel: '', parent2Phone: '',
      dorm: i % 4 === 0 ? '住宿' : '走读',
      family: i % 7 === 0 ? '三代同住，家长工作较忙' : '',
      health: i % 10 === 0 ? '近视，需定期复查' : '',
      study: i % 8 === 0 ? '理科基础较好，英语需加强' : '',
      traits: i % 6 === 0 ? '喜欢书法和篮球' : ''
    };
  });
  students.forEach((st, i) => {
    if (i % 3 === 0) { S0.points.push({ id: uid('p'), sid: st.id, delta: 1, reason: '积极发言', date: dstr() }); }
    if (i % 5 === 0) { S0.points.push({ id: uid('p'), sid: st.id, delta: 1, reason: '作业优秀', date: dstr() }); }
    if (i % 11 === 0) { S0.points.push({ id: uid('p'), sid: st.id, delta: -1, reason: '作业未交', date: dstr() }); }
  });
  students.forEach((st, i) => {
    const rr = Math.floor(i / (S0.settings.pairs * 2));
    const cc = i % (S0.settings.pairs * 2);
    S0.seats[rr + '-' + cc] = st.id;
  });
  const t = dstr();
  S0.attendance[t] = {};
  if (students[0]) S0.attendance[t][students[0].id] = 'leave';
  if (students[1]) S0.attendance[t][students[1].id] = 'absent';
  if (students[2]) S0.attendance[t][students[2].id] = 'late';
  S0.students = students;
  // 今天的班级公示栏示例
  S0.board = [
    { id: uid('b'), cat: 'morning', text: '徐诗涵、郑沐靖 朗读声音响亮', date: t, ts: Date.now() - 5000 },
    { id: uid('b'), cat: 'good', text: '曾煜城 主动帮同学捡起文具', date: t, ts: Date.now() - 4000 },
    { id: uid('b'), cat: 'late', text: '韩泽宇', sid: students[2] && students[2].id, date: t, ts: Date.now() - 3000 },
    { id: uid('b'), cat: 'rule', text: '郑俊熙 课间在走廊追逐', date: t, ts: Date.now() - 2000 }
  ];
  // 示例班级：约一半同学已经领养，成长值分布在不同阶段，方便直接看到宠物园效果
  const petExp = [320, 10, 25, 45, 70, 100, 140, 190];
  students.forEach((st, i) => {
    if (i % 2) return;
    const def = PET_SPECIES[(i / 2) % PET_SPECIES.length];
    const exp = petExp[Math.floor(i / 2) % petExp.length];
    const pet = { id: uid('pet'), kind: def.id, name: def.name, exp, adoptedAt: Date.now() - i * 3600e3, lastFed: i % 6 === 0 ? t : '' };
    S0.pets[st.id] = { active: 0, list: [pet] };
    if (exp) S0.points.push({ id: uid('p'), sid: st.id, delta: exp + 2, reason: '宠物成长基金', date: t, ts: Date.now() });
    // 已经养到完全体的同学，示例里再送一只新伙伴，展示“多只宠物”收藏
    if (exp >= 320) {
      const def2 = PET_SPECIES[(i / 2 + 13) % PET_SPECIES.length];
      const pet2 = { id: uid('pet'), kind: def2.id, name: def2.name, exp: 10, adoptedAt: Date.now() - i * 1800e3, lastFed: '' };
      S0.pets[st.id].list.push(pet2);
      S0.points.push({ id: uid('p'), sid: st.id, delta: 14, reason: '新伙伴见面礼', date: t, ts: Date.now() });
    }
  });
  // 示例作业登记：已交 / 优秀 / 需订正 / 未交 各有分布
  const hwStates = ['done', 'done', 'excellent', 'revise', 'missing', ''];
  const demoHw = {
    id: uid('h'), title: '第十四章 单元小测订正', type: '订正', due: t,
    note: '错题本订正后交组长检查', createdAt: Date.now() - 3600e3, records: {}
  };
  students.forEach((st, i) => {
    const s = hwStates[i % hwStates.length];
    if (s) demoHw.records[st.id] = { st: s, ts: Date.now() - 1800e3 + i };
  });
  S0.homeworks = [demoHw];
  // 示例成长记录
  S0.notes = [
    { id: uid('n'), sid: students[0].id, kind: 'praise', text: '早读领读声音响亮，带动了全组。', date: t, ts: Date.now() - 7200e3 },
    { id: uid('n'), sid: students[3].id, kind: 'talk', text: '课间谈话：最近订正比较慢，约定每天放学前交。', date: t, ts: Date.now() - 5400e3 }
  ];
  S0.todos = [
    { id: uid('t'), text: '周五前收齐秋游安全回执', done: false },
    { id: uid('t'), text: '准备周一班会课：期中考试总结', done: false },
    { id: uid('t'), text: '联系 3 位成绩下滑学生的家长', done: false }
  ];
  return S0;
}

/* =========================================================
   存储 + 教室同步
   ========================================================= */
const KEY_KEY = 'banji-workbench-key';
const RO = /[?&](view|readonly)=1\b/.test(location.search);
let syncKey = '';
let PENDING_SCAN = '';
try {
  const params = new URLSearchParams(location.search);
  syncKey = params.get('k') || localStorage.getItem(KEY_KEY) || '';
  PENDING_SCAN = params.get('scan') || '';
} catch (e) { }
const SYNC = { on: false, status: '', rev: 0, pushing: false, dirty: false, es: null, poll: null, skipRev: 0, pending: null, starting: false, seeded: false };
// 离线修改标记：手机在没连上电脑时改的数据，重连后要先合并再推送，不能被服务器整份覆盖
const DIRTY_KEY = 'banji-workbench-dirty';
let localDirty = false;
try { localDirty = localStorage.getItem(DIRTY_KEY) === '1'; } catch (e) { }
function markDirty() {
  if (RO || !/^https?:$/.test(location.protocol)) return;
  localDirty = true;
  try { localStorage.setItem(DIRTY_KEY, '1'); } catch (e) { }
}
function clearDirty() {
  localDirty = false;
  try { localStorage.removeItem(DIRTY_KEY); } catch (e) { }
}
function hasLocalChanges() { return localDirty; }

let S = null;
let saveTimer = null;
function save(now) {
  if (!S) return;
  clearTimeout(saveTimer);
  const run = () => {
    try { localStorage.setItem(LS_KEY, JSON.stringify(S)); }
    catch (e) { toast('存储空间不足，请到设置里导出备份'); }
    markDirty();
    syncPush();
  };
  if (now) run(); else saveTimer = setTimeout(run, 200);
}
function cacheLocal() {
  // 把服务器/合并后的状态写回本机，断网重开时用的就是最新数据（不标记待同步）
  if (!S) return;
  try { localStorage.setItem(LS_KEY, JSON.stringify(S)); } catch (e) { }
}
function apiURL(p) {
  if (!syncKey) return p;
  return p + (p.indexOf('?') >= 0 ? '&' : '?') + 'k=' + encodeURIComponent(syncKey);
}
function syncStatusText() {
  if (SYNC.status === 'on') return '已连接 · 手机和电脑的修改会实时显示在白板上';
  if (SYNC.status === 'offline') return '离线模式 · 修改保存在本机，连上电脑后自动同步';
  if (SYNC.status === 'off') return '连接中断 · 正在自动重连，数据暂存本机';
  if (SYNC.status === 'locked') return '需要访问码 · 请使用带 k= 的希沃白板地址';
  return '本机模式 · 当前页面不是通过 server.js 打开的';
}
function setSyncStatus(kind) {
  const changed = SYNC.status !== kind;
  SYNC.status = kind;
  const el = $('#syncSign');
  if (el) {
    const map = {
      local: ['本地模式 · 数据只在这台电脑', ''],
      on: ['教室同步 · 已连接', 'on'],
      offline: ['离线模式 · 修改先存本机', 'off'],
      off: ['教室同步 · 重连中…', 'off'],
      locked: ['教室同步 · 需要访问码', 'locked']
    };
    const item = map[kind] || map.local;
    el.className = 'sign ' + item[1];
    el.innerHTML = '<i class="dot"></i>' + item[0];
  }
  const pill = $('.q-sync');
  if (pill) {
    const p = { on: ['已同步', 'on'], offline: ['离线', 'off'], off: ['重连中', 'off'], locked: ['需访问码', 'locked'] }[kind] || ['仅本机', ''];
    pill.className = 'q-sync ' + p[1];
    pill.innerHTML = '<i></i>' + p[0];
  }
  if (changed) {
    if (UI.page === 'class') renderRail();
    const box = $('.sync-box');
    if (box) {
      box.className = 'sync-box ' + kind;
      const grow = box.querySelector('.grow');
      if (grow) grow.textContent = syncStatusText();
      const btn = box.querySelector('[data-act]');
      if (btn) {
        if (kind === 'on') { btn.dataset.act = 'copy-view-url'; btn.textContent = '复制希沃白板地址'; }
        else { btn.dataset.act = 'sync-retry'; btn.textContent = '重新连接'; }
      }
    }
  }
}
function openKeyModal() {
  if ($('#syncKeyInput')) return;
  modal(`<div class="modal-head"><h2>需要访问码</h2><button class="x" data-close>${I.x}</button></div>
    <div class="modal-body"><p class="muted" style="margin:0 0 14px;line-height:1.7">访问码在办公电脑的启动窗口里，也包含在“希沃白板地址”的 <code>?k=</code> 后面。</p>
    <div class="field"><label>访问码</label><input class="inp" id="syncKeyInput" inputmode="numeric" maxlength="12" placeholder="6 位数字"></div></div>
    <div class="modal-foot"><button class="btn btn-light" data-close>取消</button><button class="btn btn-dark" data-act="sync-key">连接</button></div>`);
  setTimeout(() => { const el = $('#syncKeyInput'); if (el) { el.value = syncKey || ''; el.focus(); } }, 60);
}
async function syncInit() {
  if (!/^https?:$/.test(location.protocol) || SYNC.starting) return;
  SYNC.starting = true;
  try {
    const r = await fetch(apiURL('api/state'), { cache: 'no-store' });
    if (r.status === 401) { setSyncStatus('locked'); openKeyModal(); return; }
    if (!r.ok) {
      const err = new Error(r.status === 404 ? 'not-sync-server' : 'sync-unavailable');
      err.status = r.status;
      throw err;
    }
    const d = await r.json();
    const was = SYNC.on;
    const hadLocal = hasLocalChanges() && S && Array.isArray(S.students);
    SYNC.on = true;
    SYNC.rev = Number(d.rev) || 0;
    if (d.state && Array.isArray(d.state.students)) {
      SYNC.seeded = true;
      // 手机离线时改过数据：先和服务器合并，再把合并结果推回去
      S = migrate(hadLocal ? mergeStates(S, d.state) : d.state);
      cacheLocal();
      V.init = false;
      render();
      tryOpenPendingScan();
    } else if (!RO) {
      await syncPush();
    }
    connectEvents();
    setSyncStatus('on');
    if (hadLocal && !RO) await syncPush();
    if (!was) toast(hadLocal ? '已连上电脑，正在合并离线修改' : '已连接教室数据 · 实时同步');
  } catch (e) {
    SYNC.on = false;
    if (e && e.message === 'not-sync-server') setSyncStatus('local');
    else setSyncStatus(navigator.onLine === false ? 'offline' : 'off');
  } finally {
    SYNC.starting = false;
  }
}
/* 两台设备同时修改时，合并“只会新增”的记录（积分、公示、备忘），
   避免手机刚加的分被另一台设备的整份保存覆盖掉。 */
function unionById(a, b) {
  const map = new Map();
  (a || []).forEach((x) => { if (x && x.id) map.set(x.id, x); });
  (b || []).forEach((x) => { if (x && x.id && !map.has(x.id)) map.set(x.id, x); });
  return Array.from(map.values()).sort((x, y) => (+x.ts || 0) - (+y.ts || 0));
}
function mergeStates(local, remote) {
  if (!local || !local.students) return remote;
  if (!remote || !remote.students) return local;
  const out = JSON.parse(JSON.stringify(remote));
  // 删除积分时留一条墓碑 id；合并时先过滤墓碑，避免另一台设备把删掉的加分带回来
  const deletedPoints = new Set();
  [remote.pointsDeleted, local.pointsDeleted].forEach((list) => {
    (Array.isArray(list) ? list : []).forEach((id) => { if (typeof id === 'string') deletedPoints.add(id); });
  });
  out.points = unionById(local.points, remote.points).filter((p) => p && !deletedPoints.has(p.id));
  out.pointsDeleted = Array.from(deletedPoints).slice(-500);
  out.board = unionById(local.board, remote.board);
  // 成长记录：并集合并，删除用墓碑挡住，避免另一台设备把删掉的记录带回来
  const deletedNotes = new Set();
  [remote.notesDeleted, local.notesDeleted].forEach((list) => {
    (Array.isArray(list) ? list : []).forEach((id) => { if (typeof id === 'string') deletedNotes.add(id); });
  });
  out.notes = unionById(local.notes, remote.notes).filter((n) => n && !deletedNotes.has(n.id));
  out.notesDeleted = Array.from(deletedNotes).slice(-500);
  // 作业：按 id 合并；每条记录按学生取较新的 ts
  const deletedHw = new Set();
  [remote.homeworksDeleted, local.homeworksDeleted].forEach((list) => {
    (Array.isArray(list) ? list : []).forEach((id) => { if (typeof id === 'string') deletedHw.add(id); });
  });
  const hwMap = new Map();
  const mergeHwRecords = (target, src) => {
    const recs = src && src.records && typeof src.records === 'object' ? src.records : {};
    Object.keys(recs).forEach((sid) => {
      const rec = recs[sid];
      if (!rec || !rec.st) return;
      const old = target.records[sid];
      if (!old || (+rec.ts || 0) >= (+old.ts || 0)) target.records[sid] = rec;
    });
  };
  [remote.homeworks, local.homeworks].forEach((list) => {
    (Array.isArray(list) ? list : []).forEach((hw) => {
      if (!hw || !hw.id || deletedHw.has(hw.id)) return;
      let target = hwMap.get(hw.id);
      if (!target) { target = Object.assign({}, hw, { records: {} }); hwMap.set(hw.id, target); }
      mergeHwRecords(target, hw);
    });
  });
  out.homeworks = Array.from(hwMap.values()).sort((a, b) => (+b.createdAt || 0) - (+a.createdAt || 0));
  out.homeworksDeleted = Array.from(deletedHw).slice(-500);
  // 成绩：考试按 id 合并，元信息和答案卡取 updatedAt 较新的一份，学生成绩逐人取较新
  const deletedExams = new Set();
  [remote.examsDeleted, local.examsDeleted].forEach((list) => {
    (Array.isArray(list) ? list : []).forEach((id) => { if (typeof id === 'string') deletedExams.add(id); });
  });
  const examMap = new Map();
  const allExams = [].concat(Array.isArray(remote.exams) ? remote.exams : [], Array.isArray(local.exams) ? local.exams : []);
  allExams.forEach((e) => {
    if (!e || !e.id || deletedExams.has(e.id)) return;
    const cur = examMap.get(e.id);
    if (!cur || (+e.updatedAt || 0) > (+cur.updatedAt || 0)) examMap.set(e.id, Object.assign({}, e, { scores: {} }));
  });
  allExams.forEach((e) => {
    if (!e || !e.id || deletedExams.has(e.id)) return;
    const t = examMap.get(e.id);
    if (!t) return;
    Object.keys(e.scores || {}).forEach((sid) => {
      const a = t.scores[sid], b = e.scores[sid];
      if (!b) return;
      if (!a || (+b.updatedAt || 0) >= (+a.updatedAt || 0)) t.scores[sid] = b;
    });
  });
  out.exams = Array.from(examMap.values()).sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || (+b.createdAt || 0) - (+a.createdAt || 0));
  out.examsDeleted = Array.from(deletedExams).slice(-500);
  // 成绩班级：按班级 id 合并，名单里的学生逐人取较新的一份
  const classMap = new Map();
  [remote.examClasses, local.examClasses].forEach((list) => {
    (Array.isArray(list) ? list : []).forEach((c) => {
      if (!c || !c.id) return;
      let t = classMap.get(c.id);
      if (!t) { t = { id: c.id, name: String(c.name || ''), updatedAt: 0, stu: new Map() }; classMap.set(c.id, t); }
      const at = +c.updatedAt || 0;
      if (at >= (+t.updatedAt || 0)) { t.name = String(c.name || t.name); t.updatedAt = at; }
      (Array.isArray(c.students) ? c.students : []).forEach((st) => {
        if (!st || !st.id) return;
        const old = t.stu.get(st.id);
        if (!old || (+st.updatedAt || 0) >= (+old.updatedAt || 0)) t.stu.set(st.id, st);
      });
    });
  });
  out.examClasses = Array.from(classMap.values()).map((t) => ({
    id: t.id, name: t.name, updatedAt: t.updatedAt, students: Array.from(t.stu.values())
  }));
  out.picks = Array.from(new Set([...(remote.picks || []), ...(local.picks || [])])).slice(-12);
  // 考勤按天合并，逐人取并集（本地优先）
  out.attendance = Object.assign({}, remote.attendance || {});
  Object.keys(local.attendance || {}).forEach((d) => {
    out.attendance[d] = Object.assign({}, out.attendance[d] || {}, local.attendance[d] || {});
  });
  // 常用理由按文字去重
  const reasons = [];
  const seen = new Set();
  [].concat(remote.settings && remote.settings.customReasons || [], local.settings && local.settings.customReasons || []).forEach((r) => {
    if (r && r.t && !seen.has(r.t)) { seen.add(r.t); reasons.push(r); }
  });
  if (out.settings) out.settings.customReasons = reasons.slice(0, 12);
  // 学生：资料按 updatedAt 取较新的一份，再补上本地独有的
  const localStudents = new Map();
  (local.students || []).forEach((s) => { if (s && s.id) localStudents.set(s.id, s); });
  out.students = (out.students || []).map((r) => {
    const l = localStudents.get(r.id);
    return l && (+l.updatedAt || 0) > (+r.updatedAt || 0) ? l : r;
  });
  const ids = new Set(out.students.map((s) => s.id));
  localStudents.forEach((s, id) => { if (!ids.has(id)) out.students.push(s); });
  // 宠物：同一个学生合并宠物列表
  if (local.pets) {
    out.pets = out.pets || {};
    Object.keys(local.pets).forEach((sid) => {
      const a = out.pets[sid], b = local.pets[sid];
      if (!b) return;
      if (!a || !Array.isArray(a.list)) { out.pets[sid] = b; return; }
      const map = new Map();
      a.list.forEach((p) => { if (p && p.id) map.set(p.id, p); });
      b.list.forEach((p) => { if (p && p.id && !map.has(p.id)) map.set(p.id, p); });
      out.pets[sid] = { active: a.active || 0, list: Array.from(map.values()) };
    });
  }
  return out;
}

async function syncPush() {
  if (!SYNC.on) return;
  if (RO && !SYNC.seeded) return;
  if (SYNC.pushing) { SYNC.dirty = true; return; }
  SYNC.pushing = true;
  try {
    const r = await fetch(apiURL('api/state'), {
      method: 'POST', cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rev: SYNC.rev, state: S })
    });
    if (r.status === 401) { SYNC.on = false; setSyncStatus('locked'); openKeyModal(); return; }
    if (r.status === 409) {
      const d = await r.json();
      S = migrate(mergeStates(S, d.state));
      SYNC.rev = Number(d.rev) || SYNC.rev;
      V.init = false;
      render();
      toast('已合并另一台设备的最新记录');
      SYNC.dirty = true;
      return;
    }
    if (!r.ok) throw new Error('push-failed');
    const d = await r.json();
    SYNC.rev = d.rev;
    SYNC.skipRev = d.rev;
    if (!SYNC.dirty) clearDirty();
    setSyncStatus('on');
  } catch (e) {
    setSyncStatus(navigator.onLine === false ? 'offline' : 'off');
  } finally {
    SYNC.pushing = false;
    const p = SYNC.pending;
    SYNC.pending = null;
    if (p && p.rev > SYNC.rev) applyRemote(p);
    if (SYNC.dirty) { SYNC.dirty = false; syncPush(); }
  }
}
function applyRemote(d, msg) {
  if (!d || !d.state || !Array.isArray(d.state.students)) return;
  SYNC.seeded = true;
  const hadLocal = hasLocalChanges() && S && Array.isArray(S.students);
  const localDeleted = S && Array.isArray(S.pointsDeleted) ? S.pointsDeleted.slice() : [];
  const localNotesDeleted = S && Array.isArray(S.notesDeleted) ? S.notesDeleted.slice() : [];
  const localHwDeleted = S && Array.isArray(S.homeworksDeleted) ? S.homeworksDeleted.slice() : [];
  const localExamDeleted = S && Array.isArray(S.examsDeleted) ? S.examsDeleted.slice() : [];
  S = migrate(hadLocal ? mergeStates(S, d.state) : d.state);
  cacheLocal();
  // 本地刚删、还没推送到服务器的记录，收到远端整份数据时也要保留墓碑
  if (localDeleted.length) {
    const mergedDeleted = new Set([...(S.pointsDeleted || []), ...localDeleted]);
    S.points = S.points.filter((p) => !mergedDeleted.has(p.id));
    S.pointsDeleted = Array.from(mergedDeleted).slice(-500);
  }
  if (localNotesDeleted.length) {
    const mergedDeleted = new Set([...(S.notesDeleted || []), ...localNotesDeleted]);
    S.notes = S.notes.filter((n) => !mergedDeleted.has(n.id));
    S.notesDeleted = Array.from(mergedDeleted).slice(-500);
  }
  if (localHwDeleted.length) {
    const mergedDeleted = new Set([...(S.homeworksDeleted || []), ...localHwDeleted]);
    S.homeworks = S.homeworks.filter((h) => !mergedDeleted.has(h.id));
    S.homeworksDeleted = Array.from(mergedDeleted).slice(-500);
  }
  if (localExamDeleted.length) {
    const mergedDeleted = new Set([...(S.examsDeleted || []), ...localExamDeleted]);
    S.exams = S.exams.filter((e) => !mergedDeleted.has(e.id));
    S.examsDeleted = Array.from(mergedDeleted).slice(-500);
  }
  SYNC.rev = Number(d.rev) || SYNC.rev;
  V.init = false;
  const keep = drawerSid;
  closePop();
  render();
  if (keep) { if (studentById(keep)) openProfile(keep); else drawerSid = null; }
  if (msg) toast(msg);
  if (hadLocal && !RO) setTimeout(() => syncPush(), 0);
}
function onRemote(d) {
  if (!d || typeof d.rev !== 'number') return;
  if (SYNC.skipRev && d.rev === SYNC.skipRev) { SYNC.skipRev = 0; return; }
  if (d.rev <= SYNC.rev) return;
  if (SYNC.pushing) { SYNC.pending = d; return; }
  SYNC.rev = d.rev;
  applyRemote(d);
}
async function syncCatchUp() {
  try {
    const r = await fetch(apiURL('api/state'), { cache: 'no-store' });
    if (r.status === 401) { setSyncStatus('locked'); return; }
    if (!r.ok) { setSyncStatus(navigator.onLine === false ? 'offline' : 'off'); return; }
    const d = await r.json();
    if (d.rev > SYNC.rev) onRemote(d);
  } catch (e) {
    setSyncStatus(navigator.onLine === false ? 'offline' : 'off');
  }
}
function connectEvents() {
  if (!window.EventSource) { startPolling(); return; }
  if (SYNC.es) { try { SYNC.es.close(); } catch (e) { } }
  const es = new EventSource(apiURL('api/events'));
  SYNC.es = es;
  es.addEventListener('state', (ev) => { try { onRemote(JSON.parse(ev.data)); } catch (e) { } });
  es.addEventListener('hello', (ev) => {
    try { const h = JSON.parse(ev.data); if ((h.rev || 0) > SYNC.rev) syncCatchUp(); } catch (e) { }
  });
  es.onopen = () => { setSyncStatus('on'); syncCatchUp(); };
  es.onerror = () => setSyncStatus('off');
}
function startPolling() {
  if (SYNC.poll) return;
  SYNC.poll = setInterval(async () => {
    if (!SYNC.on || SYNC.pushing) return;
    try {
      const r = await fetch(apiURL('api/state'), { cache: 'no-store' });
      if (!r.ok) return;
      const d = await r.json();
      if (d.rev > SYNC.rev) onRemote(d);
    } catch (e) { setSyncStatus('off'); }
  }, 3000);
}
function nudgeSync() {
  if (!/^https?:$/.test(location.protocol)) return;
  if (navigator.onLine === false) { setSyncStatus('offline'); return; }
  if (!SYNC.on) syncInit();
  else if (hasLocalChanges()) syncPush();
  else syncCatchUp();
}
window.addEventListener('online', () => { setSyncStatus('off'); nudgeSync(); });
window.addEventListener('offline', () => setSyncStatus('offline'));
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') nudgeSync(); });
window.addEventListener('focus', nudgeSync);
window.addEventListener('pageshow', nudgeSync);
setInterval(() => {
  if (!SYNC.on && (SYNC.status === 'off' || SYNC.status === 'offline')) syncInit();
  else if (SYNC.on && (SYNC.status === 'off' || SYNC.status === 'offline')) syncPush();
}, 10000);
function load() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    return migrate(data);
  } catch (e) { return null; }
}
function normTime(v, fallback) {
  const m = /^(\d{1,2}):(\d{2})/.exec(String(v || '').trim());
  if (!m) return fallback;
  return pad2(clamp(+m[1], 0, 23)) + ':' + pad2(clamp(+m[2], 0, 59));
}
function addMinutes(hhmm, n) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm || '').trim());
  const t = m ? (+m[1] * 60 + +m[2] + n) : (8 * 60 + n);
  const v = ((t % 1440) + 1440) % 1440;
  return pad2(Math.floor(v / 60)) + ':' + pad2(v % 60);
}
function normalizeSchedule(list, legacyNames) {
  const fallback = (i) => SCHEDULE_SLOTS[i] || ['08:00', '08:40'];
  const src = Array.isArray(list)
    ? list.filter((x) => x && typeof x === 'object')
    : null;
  if (src) {
    return src.slice(0, 10).map((x, i) => ({
      start: normTime(x.start, fallback(i)[0]),
      end: normTime(x.end, fallback(i)[1]),
      name: String(x.name == null ? '' : x.name).trim().slice(0, 12)
    }));
  }
  // 旧数据只有 courses（科目数组），按默认作息补上时间段
  const names = Array.isArray(legacyNames) && legacyNames.length
    ? legacyNames.map((x) => String(x).trim()).filter(Boolean)
    : defaultSchedule().map((x) => x.name);
  return names.slice(0, 10).map((name, i) => ({
    start: fallback(i)[0], end: fallback(i)[1], name: name.slice(0, 12)
  }));
}
function normalizeTimetable(raw, legacyPeriods) {
  const base = defaultTimetable();
  const src = raw && typeof raw === 'object' ? raw : {};
  const days = clamp(Math.floor(+src.days || 5), 5, 7);
  // 旧数据没有 timetable 时，沿用「今日课程表」的节次时间，避免两处时间对不上
  const periodSrc = Array.isArray(src.periods) ? src.periods
    : (Array.isArray(legacyPeriods) && legacyPeriods.length ? legacyPeriods : base.periods);
  const periods = periodSrc.slice(0, 10).map((p, i) => {
    const fallback = SCHEDULE_SLOTS[i] || ['08:00', '08:40'];
    return {
      start: normTime(p && p.start, fallback[0]),
      end: normTime(p && p.end, fallback[1])
    };
  });
  const normCells = (srcCells) => {
    const out = {};
    if (!srcCells || typeof srcCells !== 'object') return out;
    Object.keys(srcCells).forEach((k) => {
      const m = /^(\d+)-(\d+)$/.exec(k);
      if (!m) return;
      const d = +m[1], p = +m[2];
      if (d < 0 || d >= days || p < 0 || p >= periods.length) return;
      const c = srcCells[k];
      if (!c || typeof c !== 'object') return;
      const subject = String(c.subject == null ? '' : c.subject).trim().slice(0, 16);
      const detail = String(c.detail == null ? '' : c.detail).trim().slice(0, 30);
      if (subject || detail) out[k] = { subject, detail };
    });
    return out;
  };
  return {
    days,
    periods,
    mine: { cells: normCells(src.mine && src.mine.cells) },
    klass: { cells: normCells(src.klass && src.klass.cells) }
  };
}
function migrate(s) {
  const d = defaultState();
  const raw = s.settings && typeof s.settings === 'object' ? s.settings : {};
  s.settings = Object.assign({}, d.settings, raw);
  // 旧版只有课程名称（courses）；新版有带时间段的 schedule。schedule 优先。
  s.settings.schedule = normalizeSchedule(Array.isArray(raw.schedule) ? raw.schedule : null, raw.courses);
  s.settings.courses = s.settings.schedule.map((x) => x.name).filter(Boolean);
  s.settings.timetable = normalizeTimetable(raw.timetable, raw.schedule);
  s.settings.customReasons = (Array.isArray(raw.customReasons) ? raw.customReasons : [])
    .map((x) => ({ t: String((x && x.t) || '').trim().slice(0, 12), d: clamp(roundHalf(+(x && x.d) || 0), -99, 99) }))
    .filter((x) => x.t && x.d)
    .slice(0, 12);
  ['students', 'points', 'notes', 'todos', 'picks', 'homeworks'].forEach((k) => { if (!Array.isArray(s[k])) s[k] = []; });
  // 积分记录补齐 id（删除、同步合并都需要），再过滤掉已删除的墓碑记录
  s.points = s.points.map((p) => {
    if (!p || typeof p !== 'object') return null;
    if (!p.id) p.id = uid('p');
    return p;
  }).filter(Boolean);
  s.pointsDeleted = (Array.isArray(s.pointsDeleted) ? s.pointsDeleted : [])
    .filter((x) => typeof x === 'string').slice(-500);
  const deadPoints = new Set(s.pointsDeleted);
  s.points = s.points.filter((p) => !deadPoints.has(p.id));
  // 班级公示栏（v0.6）
  s.board = (Array.isArray(s.board) ? s.board : []).map((x) => {
    const e = x && typeof x === 'object' ? x : {};
    return {
      id: String(e.id || '').trim() || uid('b'),
      cat: BOARD_CATS.some((c) => c.key === e.cat) ? e.cat : 'good',
      text: String(e.text || '').trim().slice(0, 30),
      sid: typeof e.sid === 'string' ? e.sid : '',
      date: /^\d{4}-\d{2}-\d{2}$/.test(String(e.date || '')) ? e.date : '',
      ts: +e.ts || Date.now()
    };
  }).filter((e) => e.text && e.date);
  if (s.board.length > 300) s.board = s.board.slice(-300);
  if (!s.seats || typeof s.seats !== 'object') s.seats = {};
  if (!s.attendance || typeof s.attendance !== 'object') s.attendance = {};
  if (!s.pets || typeof s.pets !== 'object' || Array.isArray(s.pets)) s.pets = {};
  const kinds = new Set(PET_SPECIES.map((p) => p.id));
  const normPet = (p) => {
    if (!p || typeof p !== 'object') return null;
    const kind = kinds.has(p.kind) ? p.kind : 'cat';
    return {
      id: String(p.id || '').trim() || uid('pet'),
      kind,
      name: String(p.name || '').trim().slice(0, 8) || petDef(kind).name,
      exp: Math.max(0, Math.floor(+p.exp || 0)),
      adoptedAt: +p.adoptedAt || Date.now(),
      lastFed: /^\d{4}-\d{2}-\d{2}$/.test(p.lastFed || '') ? p.lastFed : ''
    };
  };
  Object.keys(s.pets).forEach((sid) => {
    const e = s.pets[sid];
    if (!e || typeof e !== 'object') { delete s.pets[sid]; return; }
    // 兼容 v0.4 的单只宠物结构：{ kind, name, exp, ... }
    let list, active = 0;
    if (Array.isArray(e)) list = e;
    else if (Array.isArray(e.list)) { list = e.list; active = +e.active || 0; }
    else if (e.kind) list = [e];
    else { delete s.pets[sid]; return; }
    list = list.map(normPet).filter(Boolean);
    if (!list.length) { delete s.pets[sid]; return; }
    s.pets[sid] = { active: clamp(Math.floor(active), 0, list.length - 1), list };
  });
  s.students = s.students.filter((x) => x && x.id && x.name).map((x) => Object.assign({
    id: x.id, name: x.name, gender: x.gender === 'F' ? 'F' : 'M', no: x.no || '', group: +x.group || 0,
    rollNo: +x.rollNo || 0,
    role: x.role || '', tags: Array.isArray(x.tags) ? x.tags : [], birthday: x.birthday || '',
    phone: String(x.phone || '').trim(), note: String(x.note || '').trim(),
    // v0.10 档案扩展：家长联系人、住宿、家庭与健康情况
    parentName: String(x.parentName || '').trim(), parentRel: String(x.parentRel || '').trim(),
    parent2Name: String(x.parent2Name || '').trim(), parent2Rel: String(x.parent2Rel || '').trim(),
    parent2Phone: String(x.parent2Phone || '').trim(),
    dorm: String(x.dorm || '').trim(), family: String(x.family || '').trim(),
    health: String(x.health || '').trim(), study: String(x.study || '').trim(), traits: String(x.traits || '').trim(),
    updatedAt: +x.updatedAt || 0
  }));
  const ids = new Set(s.students.map((x) => x.id));
  // 成长记录（旧版 notes）：补齐 id / 类型 / 日期，过滤已删除的墓碑
  s.notesDeleted = (Array.isArray(s.notesDeleted) ? s.notesDeleted : []).filter((x) => typeof x === 'string').slice(-500);
  const deadNotes = new Set(s.notesDeleted);
  s.notes = s.notes.map((n) => {
    if (!n || typeof n !== 'object') return null;
    const text = String(n.text || '').trim().slice(0, 500);
    if (!text || !ids.has(n.sid)) return null;
    const id = String(n.id || '').trim() || uid('n');
    if (deadNotes.has(id)) return null;
    const ts = +n.ts || Date.now();
    const date = /^\d{4}-\d{2}-\d{2}$/.test(String(n.date || '')) ? n.date : dstr(new Date(ts));
    return { id, sid: n.sid, kind: GROWTH_KINDS.some((k) => k.k === n.kind) ? n.kind : 'other', text, date, ts };
  }).filter(Boolean);
  if (s.notes.length > 1000) s.notes = s.notes.slice(-1000);
  // 作业：补齐 id / 类型 / 日期，records 只保留本班学生，按学生取 ts
  s.homeworksDeleted = (Array.isArray(s.homeworksDeleted) ? s.homeworksDeleted : []).filter((x) => typeof x === 'string').slice(-500);
  const deadHw = new Set(s.homeworksDeleted);
  s.homeworks = s.homeworks.map((hw) => {
    if (!hw || typeof hw !== 'object') return null;
    const title = String(hw.title || '').trim().slice(0, 40);
    if (!title) return null;
    const id = String(hw.id || '').trim() || uid('h');
    if (deadHw.has(id)) return null;
    const records = {};
    const rawRecs = hw.records && typeof hw.records === 'object' ? hw.records : {};
    Object.keys(rawRecs).forEach((sid) => {
      if (!ids.has(sid)) return;
      const r = rawRecs[sid];
      const st = typeof r === 'string' ? r : (r && r.st);
      if (!hwStateDef(st)) return;
      records[sid] = { st, ts: +(r && r.ts) || 0 };
    });
    return {
      id, title,
      type: HW_TYPES.includes(hw.type) ? hw.type : HW_TYPES[0],
      due: /^\d{4}-\d{2}-\d{2}$/.test(String(hw.due || '')) ? hw.due : '',
      note: String(hw.note || '').trim().slice(0, 200),
      createdAt: +hw.createdAt || Date.now(),
      records
    };
  }).filter(Boolean).sort((a, b) => b.createdAt - a.createdAt);
  // 成绩班级：只保存“其他班”的名单，用于成绩、扫描和 AI 阅卷
  s.examClasses = (Array.isArray(s.examClasses) ? s.examClasses : []).map(normalizeExamClass).filter(Boolean).slice(0, 20);
  const rosterIds = new Map(s.examClasses.map((c) => [c.id, new Set(c.students.map((x) => x.id))]));
  // 成绩：考试 / 答案卡 / 逐题得分
  s.examsDeleted = (Array.isArray(s.examsDeleted) ? s.examsDeleted : []).filter((x) => typeof x === 'string').slice(-500);
  const deadExams = new Set(s.examsDeleted);
  s.exams = (Array.isArray(s.exams) ? s.exams : []).map((e) => {
    const cid = String((e && e.classId) || '');
    const examIds = cid && rosterIds.has(cid) ? rosterIds.get(cid) : ids;
    const out = normalizeExam(e, examIds, s.settings.subject);
    if (out && cid && !rosterIds.has(cid)) out.classId = '';
    return out;
  })
    .filter((e) => e && !deadExams.has(e.id))
    .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || (+b.createdAt || 0) - (+a.createdAt || 0));
  return s;
}

/* =========================================================
   查询
   ========================================================= */
const UI = {
  page: 'class', search: '', petFilter: 'all',
  // 手机快评页：搜索词、小组筛选、当前选中的理由、上一笔可撤销的记录
  q: '', qGroup: 'all', qPreset: null, lastPoint: null, pinchEndAt: 0,
  // 作业登记：当前选中的作业；成长记录：当前类型和日期
  hwCurrent: null, noteKind: 'praise', noteDate: '',
  examId: null, examPaste: '', examFilter: 'all',
  // AI 批改：复制提示词 / API 直连
  aiExamId: '', aiSid: '', aiReply: '', aiParsed: null, aiError: '', aiBack: 'exams',
  aiMode: 'api', aiImages: [], aiRunning: false,
  keyScanMode: 'api', keyScanImages: [], keyScanReply: '', keyScanParsed: null, keyScanError: '', keyScanRunning: false,
  // 答题卡扫描阅卷
  scanExamId: '', scanImages: [], scanResults: [], scanRetake: [], scanRunning: false,
  scanError: '', scanProgress: '', scanStatus: null, scanSubjective: {},
  // 加分明细：当前筛选、确认删除的记录、最近一次删除（用于撤销）
  plogFilter: 'all', plogConfirm: null, deletedPoint: null,
  // 课程表：我的 / 班级、手机选中的星期、周次偏移、手机日 / 周视图
  ttView: 'mine', ttDay: null, ttWeekOffset: 0, ttMobileMode: 'day', ttScrollToToday: false,
  // 导入课程表：当前标签、步骤、解析结果、导入目标、是否保留已有格子
  ttImportTab: 'paste', ttImportStep: 'input', ttImportText: '',
  ttImport: null, ttImportTarget: 'mine', ttImportMerge: false,
  // 小组周榜：周次偏移（0 = 本周）、排序依据（up = 本周加分 / net = 净积分）
  groupWeekOffset: 0, groupSort: 'up'
};
const Cls = { mode: 'daily', sel: null, hand: null, pick: null, undo: null };
let V = { x: 0, y: 0, s: 1, init: false, W: 0, H: 0, sw: 0, sh: 0 };
let drawerSid = null;

function studentById(id) { return S.students.find((s) => s.id === id) || null; }
function seatOf(id) { for (const k in S.seats) if (S.seats[k] === id) return k; return null; }
function studentAt(key) { return studentById(S.seats[key]); }
function seatedStudents() { return S.students.filter((s) => seatOf(s.id)); }
function roundHalf(n) { return Math.round((+n || 0) * 2) / 2; }
function fmtPts(n) { const v = Math.round((+n || 0) * 10) / 10; return (v > 0 ? '+' : '') + v; }
function pointsOf(id) {
  const v = S.points.filter((p) => p.sid === id).reduce((a, b) => a + (+b.delta || 0), 0);
  return Math.round(v * 10) / 10;
}
function pointStats(id) {
  let up = 0, down = 0, count = 0;
  S.points.forEach((p) => {
    if (p.sid !== id) return;
    const d = +p.delta || 0;
    if (d > 0) up += d; else down += d;
    count++;
  });
  return { up: Math.round(up * 10) / 10, down: Math.round(down * 10) / 10, total: pointsOf(id), count };
}
function pointLogOf(id) {
  return S.points.filter((p) => p.sid === id).sort((a, b) => (b.ts || 0) - (a.ts || 0) || String(b.date || '').localeCompare(String(a.date || '')));
}
/* 今日加分汇总（手机快评页顶部） */
function todayPointStats() {
  const today = dstr();
  let sum = 0, up = 0, down = 0, count = 0;
  S.points.forEach((p) => {
    if (p.date !== today) return;
    const d = +p.delta || 0;
    sum += d; if (d > 0) up += d; else down += d; count++;
  });
  return { sum: Math.round(sum * 10) / 10, up: Math.round(up * 10) / 10, down: Math.round(down * 10) / 10, count };
}
/* ---------- 小组周榜 ----------
   按自然周（周一到周日）汇总每个小组的加分、扣分和净积分。
   排名默认按「本周加分」；也可以切到「净积分」。
   同分并列，供小组长按名次选座位时参考。 */
function r1(n) { return Math.round((+n || 0) * 10) / 10; }
function groupWeekStart(off) { return addDays(mondayOf(new Date()), (Math.floor(+off) || 0) * 7); }
function groupWeekBounds() {
  const cur = mondayOf(new Date());
  let min = cur;
  (S.points || []).forEach((p) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(p && p.date))) return;
    const d = parseDate(p.date);
    if (d && d < min) min = mondayOf(d);
  });
  return { minOff: Math.min(0, Math.floor(dayDiff(min, cur) / 7)), maxOff: 0 };
}
function groupWeekStats(off) {
  const start = groupWeekStart(off);
  const end = addDays(start, 6);
  const startStr = dstr(start), endStr = dstr(end);
  const rows = GROUPS.map((g, i) => ({ i, name: g.name, color: g.color, students: 0, up: 0, down: 0, net: 0, count: 0, days: new Set() }));
  S.students.forEach((st) => { rows[groupIdx(st.group)].students++; });
  S.points.forEach((p) => {
    if (!p || !p.date || p.date < startStr || p.date > endStr) return;
    const st = studentById(p.sid);
    if (!st) return;
    const row = rows[groupIdx(st.group)];
    const d = +p.delta || 0;
    row.net += d; row.count++;
    row.days.add(p.date);
    if (d > 0) row.up += d; else row.down += d;
  });
  rows.forEach((r) => {
    r.up = r1(r.up); r.down = r1(r.down); r.net = r1(r.net);
    r.avg = r.students ? r1(r.net / r.students) : 0;
    r.avgUp = r.students ? r1(r.up / r.students) : 0;
    r.activeDays = r.days.size;
    delete r.days;
  });
  return { rows, start, end, startStr, endStr };
}
function groupWeekRanked(off, sortKey) {
  const data = groupWeekStats(off);
  const key = sortKey === 'net' ? 'net' : 'up';
  const rows = data.rows.slice().sort((a, b) => b[key] - a[key] || b.net - a.net || b.up - a.up || a.i - b.i);
  let rank = 0, prev = null;
  rows.forEach((r, i) => {
    const v = r[key];
    if (prev === null || v !== prev) { rank = i + 1; prev = v; }
    r.rank = rank;
  });
  return Object.assign(data, { rows, key });
}
function groupWeekLabel(off, start) {
  if (off === 0) return '本周';
  if (off === -1) return '上周';
  return `${fmtMD(start)} 那周`;
}
/* 快评页的筛选结果：姓名 / 学号 + 小组 */
function quickFiltered() {
  const q = String(UI.q || '').trim();
  const g = UI.qGroup;
  return S.students.filter((s) => {
    if (g !== 'all' && groupIdx(s.group) !== +g) return false;
    if (!q) return true;
    return s.name.includes(q) || (s.no != null && String(s.no).includes(q));
  });
}
function currentPreset() {
  if (!UI.qPreset) UI.qPreset = { t: '积极发言', d: 1 };
  return UI.qPreset;
}
function timeOf(ts) {
  if (!ts) return '';
  const d = new Date(+ts);
  return pad2(d.getHours()) + ':' + pad2(d.getMinutes());
}
function petEntry(id) { const e = S.pets && S.pets[id]; return e && Array.isArray(e.list) ? e : null; }
function petList(id) { const e = petEntry(id); return e ? e.list : []; }
function petOf(id) { const e = petEntry(id); return e && e.list[e.active] ? e.list[e.active] : null; }
function petCount(id) { return petList(id).length; }
function ensurePetEntry(id) { let e = petEntry(id); if (!e) { e = { active: 0, list: [] }; S.pets[id] = e; } return e; }
function petSetActive(id, idx) { const e = petEntry(id); if (!e) return; e.active = clamp(Math.floor(+idx || 0), 0, e.list.length - 1); }
function petLv(exp) {
  let lv = 1;
  for (let i = 1; i < PET_LEVELS.length; i++) if ((+exp || 0) >= PET_LEVELS[i]) lv = i + 1;
  return lv;
}
function petStage(exp) {
  const lv = petLv(exp);
  return lv >= 10 ? 3 : lv >= 7 ? 2 : lv >= 4 ? 1 : 0;
}
function petBar(exp) {
  const lv = petLv(exp);
  if (lv >= 10) return { lv, pct: 100, prev: PET_LEVELS[9], next: 0, need: 0 };
  const prev = PET_LEVELS[lv - 1], next = PET_LEVELS[lv];
  return { lv, prev, next, need: next - Math.max(0, +exp || 0), pct: Math.max(0, Math.min(100, ((Math.max(0, +exp || 0) - prev) / (next - prev)) * 100)) };
}
function petSpent(id) { return petList(id).reduce((a, p) => a + Math.max(0, +p.exp || 0), 0); }
function petDone(p) { return !!p && petLv(p.exp) >= 10; }
function petCanAdopt(id) { const list = petList(id); return !list.length || list.some(petDone); }
function petWallet(id) { return Math.max(0, pointsOf(id) - petSpent(id)); }
function attToday() { return S.attendance[dstr()] || {}; }
function attOf(id) { return attToday()[id] || 'present'; }
function groupIdx(i) { const n = Math.floor(+i); return isFinite(n) ? ((n % GROUPS.length) + GROUPS.length) % GROUPS.length : 0; }
function groupColor(i) { return GROUPS[groupIdx(i)].color; }
function groupName(i) { return GROUPS[groupIdx(i)].name; }
function groupNum(i) { return groupIdx(i) + 1; }
function groupTag(i) {
  const c = groupColor(i);
  return `<span class="tag group-tag" style="color:${c}"><i style="background:${c}"></i>${groupName(i)}</span>`;
}
/* 支持「第一组 / 一组 / 1组 / 1 / 第1组」等写法 */
function parseGroup(text, fallback) {
  const t = String(text == null ? '' : text).trim();
  if (!t) return fallback;
  const bare = t.replace(/^第/, '').replace(/组$/, '').replace(/\s/g, '');
  if (/^\d+$/.test(bare)) return (Math.max(1, parseInt(bare, 10)) - 1) % GROUPS.length;
  const cn = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
  if (cn[bare]) return cn[bare] - 1;
  const gi = GROUPS.findIndex((g) => g.name === t || g.name.replace('第', '').replace('组', '') === bare);
  return gi >= 0 ? gi : fallback;
}
/* 小组号坎肩：大色块 + 白色组号，远看也能认出小组 */
function groupBib(st, front) {
  const i = groupIdx(st.group), c = groupColor(i), n = groupNum(i), k = i % 3;
  const d = front
    ? 'M-17 19.5 C-8 17.5 8 17.5 17 19.5 L18 45.5 C9 48.5 -9 48.5 -18 45.5 Z'
    : 'M-16 13.5 C-8 11.5 8 11.5 16 13.5 L17 35.5 C9 38 -9 38 -17 35.5 Z';
  let deco = '';
  if (k === 1) {
    deco = front
      ? '<path d="M-10 21 L-10 46 M10 21 L10 46" stroke="#fff" stroke-width="2" opacity=".35"/>'
      : '<path d="M-9 15 L-9 36.5 M9 15 L9 36.5" stroke="#fff" stroke-width="2" opacity=".35"/>';
  } else if (k === 2) {
    deco = front
      ? '<path d="M-17 22 L16 44" stroke="#fff" stroke-width="4" opacity=".28"/>'
      : '<path d="M-16 15 L16 34" stroke="#fff" stroke-width="3.5" opacity=".28"/>';
  }
  const tx = front ? 'y="40.5"' : 'y="30.5"';
  return `<g class="g-bib"><path d="${d}" fill="${c}"/>${deco}` +
    `<text x="0" ${tx} text-anchor="middle" font-size="${front ? 12 : 11}" font-weight="800" fill="#fff" opacity=".95">${n}</text></g>`;
}
function statusTag(st) {
  const a = attOf(st.id);
  return `<span class="tag ${ATT_TONE[a]}">${ATT_LABEL[a]}</span>`;
}
function birthdaySoon(days = 7) {
  return S.students.map((s) => ({ s, d: daysToBirthday(s.birthday) }))
    .filter((x) => x.d !== null && x.d <= days).sort((a, b) => a.d - b.d);
}

/* ---------- 作业查询 ---------- */
function hwSorted() {
  return (S.homeworks || []).slice().sort((a, b) => (+b.createdAt || 0) - (+a.createdAt || 0));
}
function hwById(id) { return (S.homeworks || []).find((h) => h.id === id) || null; }
function currentHomework() {
  let hw = UI.hwCurrent ? hwById(UI.hwCurrent) : null;
  if (!hw) {
    hw = hwSorted()[0] || null;
    UI.hwCurrent = hw ? hw.id : null;
  }
  return hw;
}
function hwRecOf(hw, sid) {
  const rec = hw && hw.records ? hw.records[sid] : null;
  return rec && hwStateDef(rec.st) ? rec : null;
}
function hwStats(hw) {
  const out = { done: 0, excellent: 0, revise: 0, missing: 0, none: 0, total: S.students.length };
  S.students.forEach((s) => {
    const rec = hwRecOf(hw, s.id);
    if (rec) out[rec.st]++; else out.none++;
  });
  out.submitted = out.done + out.excellent + out.revise;
  out.rate = out.total ? Math.round((out.submitted / out.total) * 100) : 0;
  return out;
}
function hwStudentSummary(sid) {
  let done = 0, missing = 0;
  (S.homeworks || []).forEach((hw) => {
    const rec = hwRecOf(hw, sid);
    if (!rec) return;
    if (rec.st === 'done' || rec.st === 'excellent') done++;
    if (rec.st === 'missing') missing++;
  });
  return { done, missing };
}
/* ---------- 成长记录 ---------- */
function growthOf(sid) {
  return (S.notes || []).filter((n) => n.sid === sid)
    .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || (+b.ts || 0) - (+a.ts || 0));
}
function deleteGrowthNote(id, sid) {
  const n = (S.notes || []).find((x) => x.id === id && x.sid === sid);
  if (!n) return;
  if (!confirm('删除这条成长记录？')) return;
  S.notes = S.notes.filter((x) => x.id !== id);
  if (!Array.isArray(S.notesDeleted)) S.notesDeleted = [];
  if (!S.notesDeleted.includes(id)) S.notesDeleted.push(id);
  if (S.notesDeleted.length > 500) S.notesDeleted = S.notesDeleted.slice(-500);
  save();
  openProfile(sid);
  toast('已删除成长记录');
}

/* =========================================================
   布局 / 角色
   ========================================================= */
function layout() {
  const rows = clamp(+S.settings.rows || 6, 3, 10);
  const pairs = clamp(+S.settings.pairs || 4, 2, 7);
  const L = { rows, pairs, DW: 92, DD: 44, PAIR: 184, AISLE: 58, SIDE: 96, FRONT: 214, PLAT: 92, ROW: 112, BACK: 96, WT: 16 };
  L.tv = isTeacherView();
  L.gridW = pairs * L.PAIR + (pairs - 1) * L.AISLE;
  L.W = L.gridW + L.SIDE * 2 + L.WT * 2;
  L.gx0 = L.WT + L.SIDE;
  if (L.tv) {
    // 老师视角：讲台在下方，学生面朝老师；第一排贴着讲台上方
    L.row0 = L.FRONT + 24;
    L.podiumY = L.row0 + rows * L.ROW + 24;
    L.H = L.podiumY + L.PLAT + L.BACK + L.WT;
  } else {
    L.row0 = L.FRONT + L.PLAT + 36;
    L.H = L.row0 + rows * L.ROW + L.BACK + L.WT;
  }
  const cols = pairs * 2;
  // 老师视角是从教室前方回看，左右也要镜像：c=0 在老师眼里是最右边
  L.seatX = (c) => {
    const cc = L.tv ? cols - 1 - c : c;
    return L.gx0 + Math.floor(cc / 2) * (L.PAIR + L.AISLE) + (cc % 2) * L.DW;
  };
  // 老师视角把排数倒过来：第 0 排（第一排）离讲台最近，画在下方
  L.seatY = (r) => L.tv ? L.row0 + (rows - 1 - r) * L.ROW : L.row0 + r * L.ROW;
  L.headX = (c) => L.seatX(c) + L.DW / 2;
  L.headY = (r) => L.seatY(r) + (L.tv ? 12 : L.DD + 2);
  return L;
}

function bow(x, y, color, s = 1) {
  return `<g transform="translate(${x},${y}) scale(${s})">` +
    `<path d="M0 0 C-7 -6 -10 4 0 2.6 C10 4 7 -6 0 0 Z" fill="${color}"/>` +
    `<circle r="1.9" fill="#fff" opacity=".8"/></g>`;
}
function hair(st) {
  const g = st.gender === 'F';
  const v = hash(st.id || st.name) % 3;
  const color = groupColor(st.group);
  if (!g) {
    return `<circle cx="-16.5" cy="2" r="4.4" fill="${INK}"/><circle cx="16.5" cy="2" r="4.4" fill="${INK}"/>`;
  }
  const hc = HAIR_F;
  // 女生先包一圈头发轮廓：头顶更蓬、两颊和耳侧都有头发
  let h = `<ellipse cx="0" cy="0" rx="20" ry="19" fill="${hc}"/>`;
  if (v === 0) {
    // 双马尾：发束从头顶两侧翘出，用彩色发圈扎住
    h += `<path d="M-14 -10 C-24 -8 -26 2 -22 12" fill="none" stroke="${hc}" stroke-width="7" stroke-linecap="round"/>`;
    h += `<path d="M14 -10 C24 -8 26 2 22 12" fill="none" stroke="${hc}" stroke-width="7" stroke-linecap="round"/>`;
    h += bow(-21, 7, color, .8) + bow(21, 7, color, .8);
  } else if (v === 1) {
    // 高马尾：从右上方甩到肩后，发圈很明显
    h += `<path d="M15 -11 C29 -2 32 16 27 32" fill="none" stroke="${hc}" stroke-width="8.5" stroke-linecap="round"/>`;
    h += `<ellipse cx="15" cy="-11" rx="4.4" ry="3.4" fill="${color}" transform="rotate(-28 15 -11)"/>`;
    h += `<path d="M-15 -8 C-22 2 -21 12 -17 20" fill="none" stroke="${hc}" stroke-width="6" stroke-linecap="round"/>`;
  } else {
    // 低发髻：两侧留长发，发髻上系蝴蝶结
    h += `<path d="M-18 -4 C-24 6 -23 18 -18 28" fill="none" stroke="${hc}" stroke-width="6.5" stroke-linecap="round"/>`;
    h += `<path d="M18 -4 C24 6 23 18 18 28" fill="none" stroke="${hc}" stroke-width="6.5" stroke-linecap="round"/>`;
    h += `<circle cx="0" cy="-17" r="8" fill="${hc}"/>`;
    h += bow(0, -20, color, .85);
  }
  return h;
}
function hairTop(st) {
  const g = st.gender === 'F';
  const v = hash(st.id || st.name) % 3;
  if (g) {
    if (v === 1) return `<path d="M-16 -6 C-14 -19 14 -19 16 -6 C8 -13 -8 -13 -16 -6 Z" fill="${HAIR_F}"/>`;
    if (v === 2) return `<path d="M-11 -12 C-7 -18 7 -18 11 -12 C4 -15 -4 -15 -11 -12 Z" fill="${HAIR_F}"/>`;
    return '';
  }
  if (v === 0) return `<path d="M-7 -14 L-5 -23 L-1 -16 L3 -25 L5 -15 L10 -21 L9 -12 Z" fill="${INK}"/>`;
  if (v === 1) return `<path d="M-12 -12 C-10 -24 6 -27 14 -18 C 8 -19 2 -18 -2 -14 Z" fill="${INK}"/>`;
  return `<path d="M-3 -16 C-2 -24 5 -26 8 -22 C 4 -21 2 -19 2 -15 Z" fill="${INK}"/>`;
}
function face(open, female) {
  let f = `<g class="face"${open ? '' : ' style="opacity:0"'}>` +
    `<ellipse cx="-6.6" cy="-.5" rx="4.3" ry="5.1" fill="#fff"/><ellipse cx="6.6" cy="-.5" rx="4.3" ry="5.1" fill="#fff"/>` +
    `<circle cx="-5.6" cy=".4" r="2.3" fill="${INK}"/><circle cx="7.6" cy=".4" r="2.3" fill="${INK}"/>` +
    `<ellipse cx="-11" cy="7" rx="3" ry="1.7" fill="#ff8f86" opacity=".55"/><ellipse cx="11" cy="7" rx="3" ry="1.7" fill="#ff8f86" opacity=".55"/>`;
  if (female) {
    f += `<path d="M-10.8 -3.6 L-12.6 -6.4" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"/>` +
      `<path d="M10.8 -3.6 L12.6 -6.4" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"/>`;
  }
  return f + `</g>`;
}
function figure(st) {
  const color = groupColor(st.group);
  const g = st.gender === 'F';
  const backHair = g
    ? `<path d="M-19 -16 C-27 -4 -27 20 -23 40 L23 40 C27 20 27 -4 19 -16 Z" fill="${HAIR_F}"/>`
    : '';
  const body = g
    ? `<path d="M-19 44 C-20 24 -12 12 0 12 C12 12 20 24 19 44 Z" fill="${INK}"/>`
    : `<path d="M-22 44 C-23 24 -14 12 0 12 C14 12 23 24 22 44 Z" fill="${INK}"/>`;
  const scarf = g
    ? `<g class="scarf"><path d="M-12 10.5 Q0 17 12 10.5 L13 16.5 Q0 23.5 -13 16.5 Z" fill="${color}"/>` +
      `<path d="M-2 15 C-10 8 -15 18 -4 19 Z" fill="${color}"/><path d="M2 15 C10 8 15 18 4 19 Z" fill="${color}"/>` +
      `<circle cx="0" cy="16" r="2.2" fill="#fff" opacity=".8"/></g>`
    : `<g class="scarf"><path d="M-13 10.5 Q0 17 13 10.5 L14 16.5 Q0 23.5 -14 16.5 Z" fill="${color}"/><path d="M7 18 L13 30 L7.5 31.5 L4 19.5 Z" fill="${color}"/></g>`;
  return backHair +
    `<g class="arm"><path d="M14 16 C 20 4 23 -10 22 -30" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round"/><circle cx="22" cy="-33" r="5.6" fill="${INK}"/></g>` +
    body + groupBib(st, false) + scarf +
    `<g class="head">${hair(st)}<circle cx="0" cy="0" r="17" fill="${INK}"/>${hairTop(st)}${face(false, g)}</g>` +
    `<g class="zz"><text x="16" y="-18" font-size="11" font-weight="700" fill="#9a9a9a">z</text><text x="24" y="-28" font-size="8" font-weight="700" fill="#b5b5b5">z</text></g>`;
}
function frontFigure(st) {
  const color = groupColor(st.group);
  const g = st.gender === 'F';
  const body = g
    ? `<path d="M-23 58 C-24 32 -14 18 0 18 C14 18 24 32 23 58 Z" fill="${INK}"/>`
    : `<path d="M-26 58 C-27 32 -16 18 0 18 C16 18 27 32 26 58 Z" fill="${INK}"/>`;
  const scarf = g
    ? `<path d="M-14 16 Q0 24 14 16 L15 23 Q0 31 -15 23 Z" fill="${color}"/>` +
      `<path d="M-2 27 C-10 21 -15 31 -4 31 Z" fill="${color}"/><path d="M2 27 C10 21 15 31 4 31 Z" fill="${color}"/>` +
      `<circle cx="0" cy="28" r="2.2" fill="#fff" opacity=".8"/>`
    : `<path d="M-14 16 Q0 24 14 16 L15 23 Q0 31 -15 23 Z" fill="${color}"/><path d="M-5 25 L-10 39 L-3 40 L1 27 Z" fill="${color}"/>`;
  return body + groupBib(st, true) + scarf +
    `<g>${hair(st)}<circle cx="0" cy="0" r="17" fill="${INK}"/>${hairTop(st)}${face(true, g)}</g>`;
}
function avatar(st, size, bg) {
  return `<svg class="ava" viewBox="-46 -38 92 92" width="${size}" height="${size}" aria-hidden="true">` +
    (bg === false ? '' : `<circle cx="0" cy="8" r="46" fill="${bg || '#f3f3f2'}"/>`) +
    `<g transform="translate(0,6)">${frontFigure(st)}</g></svg>`;
}
function teacherFigure() {
  const female = S.settings.teacherGender === 'F';
  let head = '';
  if (female) {
    head += `<circle cx="3" cy="-29" r="12" fill="${INK}"/>`;
    head += `<path d="M-4 -33 C 0 -40 10 -38 11 -30" fill="none" stroke="#3b3b3a" stroke-width="1.6" stroke-linecap="round"/>`;
  } else {
    head += `<circle cx="-22.5" cy="3" r="5.5" fill="${INK}"/><circle cx="22.5" cy="3" r="5.5" fill="${INK}"/>`;
  }
  head += `<circle cx="0" cy="0" r="23" fill="${INK}"/>`;
  if (female) {
    head += `<path d="M-20 -10 C-14 -22 6 -26 18 -14" fill="none" stroke="#3b3b3a" stroke-width="1.4" stroke-linecap="round"/>`;
    head += `<rect x="-5" y="-24.5" width="16" height="4.4" rx="2.2" fill="#ef5b4c" transform="rotate(-5 3 -22)"/>`;
  } else {
    head += `<path d="M-18 -12 C-16 -30 12 -36 24 -16 C 22 -22 12 -22 6 -20 C 2 -27 -10 -24 -18 -12 Z" fill="${INK}"/>`;
  }
  head += `<ellipse cx="-8.5" cy="1" rx="4.6" ry="5.4" fill="#fff"/><ellipse cx="8.5" cy="1" rx="4.6" ry="5.4" fill="#fff"/>`;
  head += `<circle cx="-8" cy="2.4" r="2.5" fill="${INK}"/><circle cx="9" cy="2.4" r="2.5" fill="${INK}"/>`;
  if (female) {
    head += `<path d="M-13 -4.5 L-15.5 -7" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/><path d="M13 -4.5 L15.5 -7" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>`;
    head += `<ellipse cx="-14" cy="10" rx="3.4" ry="2" fill="#ff8f86" opacity=".5"/><ellipse cx="14" cy="10" rx="3.4" ry="2" fill="#ff8f86" opacity=".5"/>`;
  } else {
    head += `<rect x="-16" y="-6" width="15" height="13" rx="4" fill="none" stroke="#fff" stroke-width="1.7"/><rect x="1" y="-6" width="15" height="13" rx="4" fill="none" stroke="#fff" stroke-width="1.7"/><path d="M-1 -1 L1 -1" stroke="#fff" stroke-width="1.7"/>`;
  }
  return `<g class="t-arm"><path d="M30 44 C 44 30 52 14 58 -4" fill="none" stroke="${INK}" stroke-width="11" stroke-linecap="round"/><circle cx="59" cy="-7" r="6.5" fill="${INK}"/><path d="M60 -8 L 92 -56" stroke="#c9a46c" stroke-width="3" stroke-linecap="round"/></g>` +
    `<path d="M-44 92 C-46 52 -30 26 0 26 C30 26 46 52 44 92 Z" fill="${INK}"/>` +
    (female
      ? `<path d="M-14 24 Q0 33 14 24 L16 32 Q0 42 -16 32 Z" fill="#ef5b4c"/><path d="M5 33 L13 50 L5 52 L1 35 Z" fill="#ef5b4c"/>`
      : `<path d="M-10 26 L0 42 L10 26 Z" fill="#fff"/><path d="M-3.6 33 L3.6 33 L5.4 62 L0 69 L-5.4 62 Z" fill="#2f7ff0"/>`) +
    `<rect x="${female ? -26 : -28}" y="58" width="13" height="17" rx="2" fill="#fff"/><rect x="${female ? -26 : -28}" y="58" width="13" height="4" rx="2" fill="#2f7ff0"/>` +
    `<g class="t-head">${head}</g>`;
}

/* ---------- 宠物形象 ----------
   全部用手写 SVG，按 stage（0–3）换形态：
   幼年 → 成长 → 进化 → 究极。围巾和花盆色带用小组颜色。 */
function petEyes(y = 44, dx = 8.5, r = 3) {
  return `<circle cx="${50 - dx}" cy="${y}" r="${r}" fill="#2b2623"/>` +
    `<circle cx="${50 + dx}" cy="${y}" r="${r}" fill="#2b2623"/>` +
    `<circle cx="${50 - dx + 1}" cy="${y - 1.1}" r="${(r * 0.34).toFixed(1)}" fill="#fff"/>` +
    `<circle cx="${50 + dx + 1}" cy="${y - 1.1}" r="${(r * 0.34).toFixed(1)}" fill="#fff"/>`;
}
function petCheeks(y = 51, dx = 13) {
  return `<ellipse cx="${50 - dx}" cy="${y}" rx="3.6" ry="2.1" fill="#ff8f86" opacity=".5"/>` +
    `<ellipse cx="${50 + dx}" cy="${y}" rx="3.6" ry="2.1" fill="#ff8f86" opacity=".5"/>`;
}
function petSmile(y = 52) {
  return `<path d="M47 ${y} Q50 ${y + 3} 53 ${y}" fill="none" stroke="${PET_INK}" stroke-width="1.5" stroke-linecap="round"/>`;
}
function petFeet(fill) {
  return `<ellipse cx="41" cy="87" rx="7" ry="4" fill="${fill}" stroke="${PET_INK}" stroke-width="2"/>` +
    `<ellipse cx="59" cy="87" rx="7" ry="4" fill="${fill}" stroke="${PET_INK}" stroke-width="2"/>`;
}
function petBodyShape(fill, belly) {
  return petFeet(fill) +
    `<ellipse cx="50" cy="71" rx="21" ry="17" fill="${fill}" stroke="${PET_INK}" stroke-width="2.2"/>` +
    `<ellipse cx="50" cy="76" rx="11.5" ry="10" fill="${belly}"/>`;
}
function petHead(fill) { return `<circle cx="50" cy="44" r="19" fill="${fill}" stroke="${PET_INK}" stroke-width="2.2"/>`; }
function petScarf(stage, color) {
  return `<path d="M35 59 Q50 66 65 59 L65 65 Q50 72 35 65 Z" fill="${color}" stroke="${PET_INK}" stroke-width="1.5" stroke-linejoin="round"/>` +
    (stage >= 3 ? `<path d="M56 68 L61 79 L54 80 L52 69 Z" fill="${color}" stroke="${PET_INK}" stroke-width="1.3" stroke-linejoin="round"/>` : '');
}
function petCrown() {
  return `<path d="M40 21 L44 30 L50 22 L56 30 L60 21 L60 34 L40 34 Z" fill="#f6c445" stroke="#d9a72e" stroke-width="1.6" stroke-linejoin="round"/>` +
    `<circle cx="50" cy="34" r="2.2" fill="#e5483b"/>`;
}
function petStar(x, y, s) {
  return `<path d="M${x} ${y - 4 * s} L${x + 1.2 * s} ${y - 1.2 * s} L${x + 4 * s} ${y} L${x + 1.2 * s} ${y + 1.2 * s} L${x} ${y + 4 * s} L${x - 1.2 * s} ${y + 1.2 * s} L${x - 4 * s} ${y} L${x - 1.2 * s} ${y - 1.2 * s} Z" fill="#f6c445" stroke="#d9a72e" stroke-width=".8"/>`;
}
function petSparkles() { return petStar(76, 26, 1) + petStar(24, 36, .8) + petStar(70, 52, .6); }
function petPot(band) {
  return `<path d="M34 95 L36 78 L64 78 L66 95 Z" fill="#d9855a" stroke="#b96a44" stroke-width="2" stroke-linejoin="round"/>` +
    `<rect x="32" y="74" width="36" height="7" rx="2.5" fill="#e0976d" stroke="#b96a44" stroke-width="2"/>` +
    `<rect x="38" y="83" width="24" height="5" rx="2.5" fill="${band}" opacity=".9"/>`;
}

function artCat() {
  let s = `<path d="M69 78 C84 77 87 62 79 55" fill="none" stroke="#d98a3f" stroke-width="6" stroke-linecap="round"/>`;
  s += petBodyShape('#f2b26a', '#ffe3bd');
  s += petHead('#f2b26a');
  s += `<path d="M34 33 L31 14 L46 26 Z" fill="#f2b26a" stroke="${PET_INK}" stroke-width="2" stroke-linejoin="round"/>` +
    `<path d="M66 33 L69 14 L54 26 Z" fill="#f2b26a" stroke="${PET_INK}" stroke-width="2" stroke-linejoin="round"/>` +
    `<path d="M36 29 L34 19 L43 26 Z" fill="#f6a1a1"/><path d="M64 29 L66 19 L57 26 Z" fill="#f6a1a1"/>`;
  s += `<path d="M45 27 L47 33 M50 26 L50 33 M55 27 L53 33" stroke="#d98a3f" stroke-width="2" stroke-linecap="round"/>`;
  s += petEyes(45) + petCheeks(52);
  s += `<path d="M47.6 50.5 L52.4 50.5 L50 53 Z" fill="#d97a72"/>` + petSmile(53);
  s += `<path d="M40 49 L29 46 M40 52 L29 53 M60 49 L71 46 M60 52 L71 53" stroke="${PET_INK}" stroke-width="1.2" stroke-linecap="round" opacity=".5"/>`;
  return s;
}
function artDog(stage) {
  let s = `<path d="M70 74 C82 70 84 60 80 54" fill="none" stroke="#a97a4d" stroke-width="6" stroke-linecap="round"/>`;
  s += petBodyShape('#c99562', '#f6e3cc');
  s += `<ellipse cx="31" cy="43" rx="7.5" ry="12.5" fill="#a97a4d" stroke="${PET_INK}" stroke-width="2" transform="rotate(16 31 43)"/>` +
    `<ellipse cx="69" cy="43" rx="7.5" ry="12.5" fill="#a97a4d" stroke="${PET_INK}" stroke-width="2" transform="rotate(-16 69 43)"/>`;
  s += petHead('#c99562') + `<ellipse cx="50" cy="53" rx="10.5" ry="7.5" fill="#f6e3cc"/>`;
  s += petEyes(43) + `<circle cx="50" cy="49.5" r="3.4" fill="#3a2f28"/>` + petSmile(54);
  if (stage >= 1) s += `<path d="M50 57 q0 5 2.5 6 q2.5 1 3-3" fill="#ef7f8f" stroke="#d66b7c" stroke-width="1.2"/>`;
  s += petCheeks(52, 14);
  return s;
}
function artRabbit() {
  let s = `<circle cx="71" cy="79" r="6.5" fill="#f7f5f0" stroke="${PET_INK}" stroke-width="2"/>`;
  s += petBodyShape('#f6f3ec', '#fff');
  s += `<ellipse cx="41" cy="24" rx="6" ry="15" fill="#f6f3ec" stroke="${PET_INK}" stroke-width="2" transform="rotate(-7 41 24)"/>` +
    `<ellipse cx="59" cy="24" rx="6" ry="15" fill="#f6f3ec" stroke="${PET_INK}" stroke-width="2" transform="rotate(7 59 24)"/>` +
    `<ellipse cx="41" cy="24" rx="2.6" ry="10" fill="#f4b8c4" transform="rotate(-7 41 24)"/>` +
    `<ellipse cx="59" cy="24" rx="2.6" ry="10" fill="#f4b8c4" transform="rotate(7 59 24)"/>`;
  s += petHead('#f6f3ec') + petEyes(45) + petCheeks(52);
  s += `<path d="M47.8 51 L52.2 51 L50 53.4 Z" fill="#e78a9b"/>` + petSmile(54);
  s += `<path d="M40 52 L30 50 M40 55 L30 56 M60 52 L70 50 M60 55 L70 56" stroke="${PET_INK}" stroke-width="1.1" opacity=".4" stroke-linecap="round"/>`;
  return s;
}
function artFox() {
  let s = `<path d="M67 77 C87 80 91 60 80 52 C84 63 76 69 66 68 Z" fill="#ef8f4b" stroke="${PET_INK}" stroke-width="2" stroke-linejoin="round"/>` +
    `<path d="M80 52 C84 57 84 62 82 66 C78 60 77 56 80 52 Z" fill="#fff6ea"/>`;
  s += petBodyShape('#ef8f4b', '#fff1df');
  s += `<path d="M32 33 L28 12 L46 25 Z" fill="#ef8f4b" stroke="${PET_INK}" stroke-width="2" stroke-linejoin="round"/>` +
    `<path d="M68 33 L72 12 L54 25 Z" fill="#ef8f4b" stroke="${PET_INK}" stroke-width="2" stroke-linejoin="round"/>` +
    `<path d="M34 28 L32 16 L42 25 Z" fill="#5b4034"/><path d="M66 28 L68 16 L58 25 Z" fill="#5b4034"/>`;
  s += petHead('#ef8f4b');
  s += `<path d="M33 46 Q50 38 67 46 Q63 60 50 61 Q37 60 33 46 Z" fill="#fff6ea"/>`;
  s += petEyes(43) + petCheeks(51, 14);
  s += `<path d="M47.5 50 L52.5 50 L50 52.6 Z" fill="#3a2f28"/>` + petSmile(53);
  return s;
}
function artDragon() {
  let s = `<path d="M31 64 C15 58 12 40 23 34 C22 45 27 54 36 58 Z" fill="#a8dba8" stroke="${PET_INK}" stroke-width="2" stroke-linejoin="round"/>` +
    `<path d="M69 64 C85 58 88 40 77 34 C78 45 73 54 64 58 Z" fill="#a8dba8" stroke="${PET_INK}" stroke-width="2" stroke-linejoin="round"/>`;
  s += `<path d="M69 78 C83 78 87 66 81 60" fill="none" stroke="#5fae6a" stroke-width="6" stroke-linecap="round"/>` +
    `<path d="M81 60 l7 -3 -1 8 Z" fill="#7fc47f" stroke="${PET_INK}" stroke-width="1.5" stroke-linejoin="round"/>`;
  s += petBodyShape('#7fc47f', '#dcf0c8');
  s += `<path d="M40 27 C37 17 40 10 46 7 C44 15 46 21 48 25 Z" fill="#f2d38b" stroke="${PET_INK}" stroke-width="1.8" stroke-linejoin="round"/>` +
    `<path d="M60 27 C63 17 60 10 54 7 C56 15 54 21 52 25 Z" fill="#f2d38b" stroke="${PET_INK}" stroke-width="1.8" stroke-linejoin="round"/>`;
  s += petHead('#7fc47f');
  s += `<path d="M43 25 L46 19 L49 26 M51 26 L54 19 L57 25" fill="#5fae6a" stroke="${PET_INK}" stroke-width="1.4" stroke-linejoin="round"/>`;
  s += petEyes(45);
  s += `<path d="M46 51 Q50 56 54 51" fill="none" stroke="${PET_INK}" stroke-width="1.6" stroke-linecap="round"/>` +
    `<ellipse cx="50" cy="55" rx="4" ry="2.4" fill="#ef8f8f" opacity=".6"/>`;
  return s;
}
function artOwl() {
  let s = `<path d="M34 30 L30 16 L43 24 Z" fill="#a97a52" stroke="${PET_INK}" stroke-width="1.8" stroke-linejoin="round"/>` +
    `<path d="M66 30 L70 16 L57 24 Z" fill="#a97a52" stroke="${PET_INK}" stroke-width="1.8" stroke-linejoin="round"/>`;
  s += `<ellipse cx="50" cy="66" rx="24" ry="23" fill="#b58a63" stroke="${PET_INK}" stroke-width="2.2"/>` +
    `<ellipse cx="50" cy="70" rx="15" ry="16" fill="#f4e3c8"/>` +
    `<ellipse cx="32" cy="66" rx="7" ry="14" fill="#a97a52" stroke="${PET_INK}" stroke-width="1.8"/>` +
    `<ellipse cx="68" cy="66" rx="7" ry="14" fill="#a97a52" stroke="${PET_INK}" stroke-width="1.8"/>`;
  s += `<circle cx="41" cy="50" r="9.5" fill="#f8edda"/><circle cx="59" cy="50" r="9.5" fill="#f8edda"/>` +
    `<circle cx="41" cy="50" r="4.2" fill="#2b2623"/><circle cx="59" cy="50" r="4.2" fill="#2b2623"/>` +
    `<circle cx="42.4" cy="48.6" r="1.4" fill="#fff"/><circle cx="60.4" cy="48.6" r="1.4" fill="#fff"/>`;
  s += `<path d="M47 55 L53 55 L50 60 Z" fill="#f2b23e"/>`;
  s += `<path d="M42 76 q4 4 8 0 q4 4 8 0" fill="none" stroke="#d9bea0" stroke-width="1.4" stroke-linecap="round"/>`;
  s += `<path d="M43 88 l-2 4 M50 88 v5 M57 88 l2 4" stroke="#f2b23e" stroke-width="2.4" stroke-linecap="round"/>`;
  return s;
}
function artPenguin() {
  let s = `<ellipse cx="47" cy="88" rx="6" ry="3.4" fill="#f2b23e"/><ellipse cx="53" cy="88" rx="6" ry="3.4" fill="#f2b23e"/>`;
  s += `<ellipse cx="50" cy="66" rx="22" ry="24" fill="#3f4d57" stroke="${PET_INK}" stroke-width="2.2"/>` +
    `<ellipse cx="50" cy="70" rx="14" ry="17" fill="#fff"/>` +
    `<ellipse cx="29" cy="66" rx="6" ry="13" fill="#33404a" stroke="${PET_INK}" stroke-width="1.6"/>` +
    `<ellipse cx="71" cy="66" rx="6" ry="13" fill="#33404a" stroke="${PET_INK}" stroke-width="1.6"/>`;
  s += `<circle cx="50" cy="43" r="19" fill="#3f4d57" stroke="${PET_INK}" stroke-width="2.2"/>` +
    `<path d="M37 41 Q50 32 63 41 Q61 55 50 57 Q39 55 37 41 Z" fill="#fff"/>`;
  s += `<circle cx="43" cy="44" r="3" fill="#2b2623"/><circle cx="57" cy="44" r="3" fill="#2b2623"/>` +
    `<circle cx="44" cy="43" r="1" fill="#fff"/><circle cx="58" cy="43" r="1" fill="#fff"/>`;
  s += `<path d="M46 49 L54 49 L50 54 Z" fill="#f2b23e" stroke="#d99a22" stroke-width="1"/>` + petCheeks(49, 12);
  return s;
}
/* ---------- v0.5：参数化小精灵 ----------
   用「身体 + 耳朵 + 尾巴 + 特征 + 配色」组合出 40 种原创形象，
   每个形象仍然有 4 个形态，和手绘的 10 种共用 10 级成长线。 */
function genFace(c3, y = 45) {
  return petEyes(y) + `<path d="M47.6 ${y + 5.5} L52.4 ${y + 5.5} L50 ${y + 8} Z" fill="${c3}"/>` +
    petSmile(y + 8) + petCheeks(y + 7, 14);
}
function artGen(def, stage, band) {
  if (def.arch === 'bird') return artGenBird(def, stage);
  if (def.arch === 'fish') return artGenFish(def, stage);
  if (def.arch === 'bug') return artGenBug(def, stage);
  if (def.arch === 'blob') return artGenBlob(def, stage);
  if (def.arch === 'plant') return artGenPlant(def, stage, band);
  return artGenBeast(def, stage);
}
function artGenBeast(def, stage) {
  const c1 = def.c1, c2 = def.c2, c3 = def.c3;
  const ears = def.ears || 'round', tail = def.tail || 'short', ex = def.extra || '';
  let s = '';
  // 尾巴（画在身体后面）
  if (tail === 'bushy') s += `<path d="M68 78 C87 82 92 63 83 53 C85 66 77 71 66 68 Z" fill="${c1}" stroke="${PET_INK}" stroke-width="2" stroke-linejoin="round"/><path d="M83 53 C86 58 86 63 84 67 C80 61 79 57 83 53 Z" fill="${c2}"/>`;
  else if (tail === 'curly') s += `<path d="M68 78 C84 80 88 68 81 63 C75 59 70 65 75 69" fill="none" stroke="${c1}" stroke-width="5.5" stroke-linecap="round"/>`;
  else if (tail === 'thin') s += `<path d="M68 78 C82 76 85 67 89 61" fill="none" stroke="${c1}" stroke-width="3.4" stroke-linecap="round"/>`;
  else if (tail === 'short') s += `<circle cx="70" cy="79" r="5.5" fill="${c1}" stroke="${PET_INK}" stroke-width="2"/>`;
  // 身后的翅膀 / 鬃毛 / 尖刺 / 鹿角 / 绒毛 / 独角
  if (ex === 'wings') s += `<path d="M32 62 C13 54 9 37 20 28 C20 42 26 52 35 57 Z" fill="${c2}" stroke="${PET_INK}" stroke-width="2" stroke-linejoin="round"/><path d="M68 62 C87 54 91 37 80 28 C80 42 74 52 65 57 Z" fill="${c2}" stroke="${PET_INK}" stroke-width="2" stroke-linejoin="round"/>`;
  if (ex === 'mane') {
    for (let i = 0; i < 12; i++) {
      const a = i * 30 * Math.PI / 180;
      s += `<circle cx="${(50 + Math.cos(a) * 23).toFixed(1)}" cy="${(45 + Math.sin(a) * 22).toFixed(1)}" r="7" fill="${c3}" stroke="${PET_INK}" stroke-width="1.4"/>`;
    }
  }
  if (ex === 'spikes') {
    for (let i = 0; i < 11; i++) {
      const a = (i * 33 - 165) * Math.PI / 180;
      const x1 = 50 + Math.cos(a) * 17, y1 = 68 + Math.sin(a) * 17;
      s += `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)} L${(x1 + Math.cos(a) * 10).toFixed(1)} ${(y1 + Math.sin(a) * 10).toFixed(1)}" stroke="${c3}" stroke-width="4.3" stroke-linecap="round"/>`;
    }
  }
  if (ex === 'antler') s += `<path d="M39 31 L34 12 M39 22 L29 17 M61 31 L66 12 M61 22 L71 17" fill="none" stroke="${c3}" stroke-width="3" stroke-linecap="round"/>`;
  if (ex === 'fluff') {
    for (let i = 0; i < 10; i++) {
      const a = i * 36 * Math.PI / 180;
      s += `<circle cx="${(50 + Math.cos(a) * 20).toFixed(1)}" cy="${(68 + Math.sin(a) * 15).toFixed(1)}" r="7" fill="${c1}" stroke="${PET_INK}" stroke-width="1.3"/>`;
    }
  }
  if (ex === 'horn') s += `<path d="M50 27 L43 9 L57 9 Z" fill="${c3}" stroke="${PET_INK}" stroke-width="1.6" stroke-linejoin="round"/><path d="M47 15 L53 12" stroke="#fff" stroke-width="1.2" opacity=".7"/>`;
  // 身体：乌龟用龟壳，其它用通用身体
  if (ex === 'shell') {
    s += petFeet(c1) +
      `<ellipse cx="50" cy="71" rx="23" ry="19" fill="${c3}" stroke="${PET_INK}" stroke-width="2.2"/>` +
      `<ellipse cx="50" cy="71" rx="15" ry="12" fill="${c2}"/>` +
      `<path d="M50 59 L50 83 M38 63 L62 79 M38 79 L62 63" stroke="${c3}" stroke-width="1.6" opacity=".55"/>`;
  } else {
    s += petBodyShape(c1, c2);
  }
  if (ex === 'stripes') s += `<path d="M34 64 q4 9 0 17 M43 62 q3 10 0 19 M57 62 q-3 10 0 19 M66 64 q-4 9 0 17" fill="none" stroke="${c3}" stroke-width="2.6" stroke-linecap="round" opacity=".8"/>`;
  if (ex === 'spots') s += `<circle cx="38" cy="68" r="3.4" fill="${c3}" opacity=".7"/><circle cx="62" cy="72" r="4.2" fill="${c3}" opacity=".55"/><circle cx="50" cy="80" r="2.6" fill="${c3}" opacity=".5"/>`;
  if (ex === 'trunk') s += `<path d="M50 52 C50 61 50 67 44 70 C39 73 41 78 47 77" fill="none" stroke="${c1}" stroke-width="7" stroke-linecap="round"/>`;
  // 耳朵
  if (ears === 'pointy') s += `<path d="M34 33 L31 14 L46 26 Z" fill="${c1}" stroke="${PET_INK}" stroke-width="2" stroke-linejoin="round"/><path d="M66 33 L69 14 L54 26 Z" fill="${c1}" stroke="${PET_INK}" stroke-width="2" stroke-linejoin="round"/><path d="M36 29 L34 19 L43 26 Z" fill="${c2}"/><path d="M64 29 L66 19 L57 26 Z" fill="${c2}"/>`;
  else if (ears === 'round') s += `<circle cx="33" cy="31" r="7.5" fill="${c1}" stroke="${PET_INK}" stroke-width="2"/><circle cx="67" cy="31" r="7.5" fill="${c1}" stroke="${PET_INK}" stroke-width="2"/><circle cx="33" cy="31" r="3.8" fill="${c2}"/><circle cx="67" cy="31" r="3.8" fill="${c2}"/>`;
  else if (ears === 'floppy') s += `<ellipse cx="29" cy="42" rx="7" ry="12" fill="${c1}" stroke="${PET_INK}" stroke-width="2" transform="rotate(18 29 42)"/><ellipse cx="71" cy="42" rx="7" ry="12" fill="${c1}" stroke="${PET_INK}" stroke-width="2" transform="rotate(-18 71 42)"/>`;
  else if (ears === 'long') s += `<ellipse cx="40" cy="24" rx="5.6" ry="14" fill="${c1}" stroke="${PET_INK}" stroke-width="2" transform="rotate(-8 40 24)"/><ellipse cx="60" cy="24" rx="5.6" ry="14" fill="${c1}" stroke="${PET_INK}" stroke-width="2" transform="rotate(8 60 24)"/><ellipse cx="40" cy="24" rx="2.4" ry="9" fill="${c2}" transform="rotate(-8 40 24)"/><ellipse cx="60" cy="24" rx="2.4" ry="9" fill="${c2}" transform="rotate(8 60 24)"/>`;
  else if (ears === 'bigRound') s += `<ellipse cx="26" cy="43" rx="10" ry="13" fill="${c1}" stroke="${PET_INK}" stroke-width="2"/><ellipse cx="74" cy="43" rx="10" ry="13" fill="${c1}" stroke="${PET_INK}" stroke-width="2"/><ellipse cx="26" cy="43" rx="5.5" ry="8" fill="${c2}"/><ellipse cx="74" cy="43" rx="5.5" ry="8" fill="${c2}"/>`;
  s += petHead(c1);
  if (ex === 'mask') s += `<ellipse cx="42" cy="44" rx="6.6" ry="7.8" fill="${c3}" transform="rotate(-18 42 44)"/><ellipse cx="58" cy="44" rx="6.6" ry="7.8" fill="${c3}" transform="rotate(18 58 44)"/>`;
  if (ex === 'frogEyes') {
    s += `<circle cx="39" cy="33" r="7.5" fill="${c2}" stroke="${PET_INK}" stroke-width="1.8"/><circle cx="61" cy="33" r="7.5" fill="${c2}" stroke="${PET_INK}" stroke-width="1.8"/><circle cx="39" cy="34" r="3.4" fill="#2b2623"/><circle cx="61" cy="34" r="3.4" fill="#2b2623"/><circle cx="40" cy="33" r="1.1" fill="#fff"/><circle cx="62" cy="33" r="1.1" fill="#fff"/>` +
      `<path d="M39 53 Q50 62 61 53" fill="none" stroke="${PET_INK}" stroke-width="1.7" stroke-linecap="round"/>` + petCheeks(55, 14);
  } else {
    s += petEyes(45);
    if (ex === 'snout') s += `<ellipse cx="50" cy="55" rx="9.5" ry="6.4" fill="${c2}" stroke="${PET_INK}" stroke-width="1.4"/><ellipse cx="47" cy="55" rx="1.3" ry="1.7" fill="${c3}"/><ellipse cx="53" cy="55" rx="1.3" ry="1.7" fill="${c3}"/>`;
    else s += `<path d="M47.6 50.5 L52.4 50.5 L50 53 Z" fill="${c3}"/>` + petSmile(53);
    s += petCheeks(52, 14);
  }
  if (ex === 'trunk') s += `<path d="M38 55 q5 4 10 0" fill="none" stroke="${PET_INK}" stroke-width="1.2" opacity=".35"/>`;
  if (stage >= 2) s += `<circle cx="50" cy="68" r="2" fill="${c3}" opacity=".55"/>` + `<path d="M45 70 q5 3 10 0" fill="none" stroke="${c3}" stroke-width="1.1" opacity=".45"/>`;
  return s;
}
function artGenBird(def, stage) {
  const c1 = def.c1, c2 = def.c2, c3 = def.c3, ex = def.extra || '';
  let s = '';
  if (ex === 'plume') {
    for (let i = -2; i <= 2; i++) {
      s += `<path d="M50 74 L${50 + i * 13} ${50 + Math.abs(i) * 4} L${50 + i * 15} 84" fill="none" stroke="${i % 2 ? c2 : c3}" stroke-width="4" stroke-linecap="round" opacity=".9"/>`;
    }
  }
  if (ex === 'flame') s += `<path d="M50 76 C38 72 34 58 42 52 C44 60 50 62 50 54 C56 64 62 66 58 76 Z" fill="${c3}" opacity=".85"/>`;
  s += `<ellipse cx="42" cy="88" rx="6" ry="3" fill="${c3}"/><ellipse cx="58" cy="88" rx="6" ry="3" fill="${c3}"/>`;
  s += `<ellipse cx="50" cy="68" rx="21" ry="21" fill="${c1}" stroke="${PET_INK}" stroke-width="2.2"/><ellipse cx="50" cy="72" rx="13" ry="14" fill="${c2}"/>`;
  s += `<ellipse cx="31" cy="68" rx="6.5" ry="12" fill="${c3}" stroke="${PET_INK}" stroke-width="1.4" opacity=".9"/><ellipse cx="69" cy="68" rx="6.5" ry="12" fill="${c3}" stroke="${PET_INK}" stroke-width="1.4" opacity=".9"/>`;
  s += `<circle cx="50" cy="43" r="18" fill="${c1}" stroke="${PET_INK}" stroke-width="2.2"/>`;
  if (ex === 'crest') s += `<path d="M44 28 q-2 -11 3 -15 q1 8 4 11 M50 26 q0 -12 5 -14 q-1 9 1 12" fill="none" stroke="${c3}" stroke-width="3" stroke-linecap="round"/>`;
  if (ex === 'flame') s += `<path d="M40 30 C40 17 47 10 50 5 C50 16 57 18 61 29 C55 26 52 22 50 18 C48 24 45 28 40 30 Z" fill="${c3}" stroke="${PET_INK}" stroke-width="1.4" stroke-linejoin="round"/>`;
  s += petEyes(41);
  s += petCheeks(49, 13);
  if (ex === 'bill') s += `<path d="M40 47 Q50 43 60 47 Q58 55 50 55 Q42 55 40 47 Z" fill="${c3}" stroke="${PET_INK}" stroke-width="1.3"/>`;
  else s += `<path d="M46 47 L54 47 L50 54 Z" fill="${c3}" stroke="${PET_INK}" stroke-width="1.2" stroke-linejoin="round"/>`;
  return s;
}
function artGenFish(def, stage) {
  const c1 = def.c1, c2 = def.c2, c3 = def.c3, ex = def.extra || '';
  let s = '';
  s += `<path d="M70 68 C80 55 88 54 88 68 C88 82 80 81 70 68 Z" fill="${c3}" stroke="${PET_INK}" stroke-width="2" stroke-linejoin="round"/>`;
  s += `<ellipse cx="47" cy="68" rx="25" ry="16" fill="${c1}" stroke="${PET_INK}" stroke-width="2.2"/>`;
  s += `<ellipse cx="47" cy="73" rx="15" ry="8" fill="${c2}"/>`;
  s += `<path d="M40 53 L47 42 L55 53 Z" fill="${c3}" stroke="${PET_INK}" stroke-width="1.6" stroke-linejoin="round"/>`;
  s += `<ellipse cx="40" cy="70" rx="7" ry="4" fill="${c3}" transform="rotate(-28 40 70)" opacity=".9"/>`;
  s += `<circle cx="36" cy="64" r="3.2" fill="#2b2623"/><circle cx="37" cy="63" r="1.1" fill="#fff"/>`;
  s += `<path d="M30 71 q4 3 8 0" fill="none" stroke="${PET_INK}" stroke-width="1.4" stroke-linecap="round"/>`;
  s += petCheeks(70, 14);
  if (ex === 'spout') s += `<path d="M48 53 C48 44 50 38 54 34" fill="none" stroke="${c3}" stroke-width="3" stroke-linecap="round"/><path d="M54 34 C48 34 46 29 50 27 C52 25 56 27 56 31" fill="none" stroke="${c2}" stroke-width="2.2" stroke-linecap="round"/><circle cx="42" cy="38" r="1.8" fill="${c2}" stroke="${c3}" stroke-width="1"/><circle cx="58" cy="40" r="1.5" fill="${c2}" stroke="${c3}" stroke-width="1"/>`;
  if (ex === 'whisker') s += `<path d="M26 66 L14 63 M26 70 L14 71 M58 78 L52 84" stroke="${PET_INK}" stroke-width="1.1" stroke-linecap="round" opacity=".5"/>`;
  if (ex === 'flipper') s += `<ellipse cx="58" cy="78" rx="8" ry="4" fill="${c3}" transform="rotate(25 58 78)" opacity=".85"/>`;
  if (ex === 'fin') s += `<path d="M54 52 q7 -7 10 2 q-5 2 -10 -2 Z" fill="${c3}" stroke="${PET_INK}" stroke-width="1.3"/>`;
  if (stage >= 2) s += `<circle cx="58" cy="62" r="2" fill="#fff" opacity=".55"/><circle cx="64" cy="69" r="1.4" fill="#fff" opacity=".45"/>`;
  return s;
}
function artGenBug(def, stage) {
  const c1 = def.c1, c2 = def.c2, c3 = def.c3, ex = def.extra || '';
  let s = '';
  if (ex === 'shell') {
    s += `<path d="M20 84 C20 74 30 70 42 74 L56 78 C66 80 70 84 66 88 L24 88 C21 88 20 86 20 84 Z" fill="${c1}" stroke="${PET_INK}" stroke-width="2" stroke-linejoin="round"/>`;
    s += `<circle cx="52" cy="64" r="17" fill="${c3}" stroke="${PET_INK}" stroke-width="2.2"/><path d="M52 52 C60 52 64 59 64 64 C64 71 55 75 50 70 C45 66 47 60 52 60 C56 60 58 63 56 66" fill="none" stroke="${c2}" stroke-width="2.4" stroke-linecap="round"/>`;
    s += `<path d="M28 74 L22 62 M36 72 L32 58" stroke="${PET_INK}" stroke-width="2" stroke-linecap="round"/><circle cx="22" cy="61" r="4" fill="${c2}" stroke="${PET_INK}" stroke-width="1.4"/><circle cx="32" cy="57" r="4" fill="${c2}" stroke="${PET_INK}" stroke-width="1.4"/><circle cx="22" cy="61" r="1.6" fill="#2b2623"/><circle cx="32" cy="57" r="1.6" fill="#2b2623"/>`;
    s += `<path d="M30 83 q4 3 8 0" fill="none" stroke="${PET_INK}" stroke-width="1.3" stroke-linecap="round"/>`;
    return s;
  }
  if (ex === 'bigWings') {
    s += `<path d="M42 66 C20 42 10 50 16 68 C20 80 34 80 42 72 Z" fill="${c2}" stroke="${c3}" stroke-width="1.8" opacity=".95"/><path d="M58 66 C80 42 90 50 84 68 C80 80 66 80 58 72 Z" fill="${c2}" stroke="${c3}" stroke-width="1.8" opacity=".95"/><circle cx="26" cy="66" r="4" fill="${c3}" opacity=".55"/><circle cx="74" cy="66" r="4" fill="${c3}" opacity=".55"/>`;
  } else if (ex === 'wings') {
    s += `<ellipse cx="34" cy="58" rx="10" ry="15" fill="#fff" stroke="${c3}" stroke-width="1.4" opacity=".75" transform="rotate(-25 34 58)"/><ellipse cx="66" cy="58" rx="10" ry="15" fill="#fff" stroke="${c3}" stroke-width="1.4" opacity=".75" transform="rotate(25 66 58)"/>`;
  }
  s += `<ellipse cx="50" cy="70" rx="18" ry="16" fill="${c1}" stroke="${PET_INK}" stroke-width="2.2"/>`;
  if (ex === 'wings') s += `<path d="M37 66 q13 -5 26 0 M37 74 q13 -5 26 0" fill="none" stroke="${c3}" stroke-width="3" opacity=".8"/>`;
  s += `<circle cx="50" cy="56" r="14" fill="${c1}" stroke="${PET_INK}" stroke-width="2.2"/>`;
  s += `<path d="M42 45 C38 35 32 32 29 30 M58 45 C62 35 68 32 71 30" fill="none" stroke="${PET_INK}" stroke-width="1.8" stroke-linecap="round"/><circle cx="28" cy="29" r="2.6" fill="${c3}"/><circle cx="72" cy="29" r="2.6" fill="${c3}"/>`;
  s += petEyes(55, 8, 2.8) + petCheeks(62, 12) + petSmile(64);
  if (stage >= 2) s += `<circle cx="50" cy="52" r="2" fill="${c3}" opacity=".5"/>`;
  return s;
}
function artGenBlob(def, stage) {
  const c1 = def.c1, c2 = def.c2, c3 = def.c3, ex = def.extra || '';
  let s = '';
  if (ex === 'ghost') {
    s += `<path d="M28 82 C28 58 34 46 50 46 C66 46 72 58 72 82 L65 76 L58 82 L50 76 L42 82 L35 76 Z" fill="${c1}" stroke="${PET_INK}" stroke-width="2.2" stroke-linejoin="round" opacity=".96"/>`;
    s += petEyes(62, 8, 3.2) + petCheeks(71, 12) + petSmile(72);
    s += `<path d="M30 52 C36 40 44 36 50 36 C58 36 66 42 70 52" fill="none" stroke="${c2}" stroke-width="2" opacity=".7"/>`;
    if (stage >= 2) s += `<circle cx="26" cy="44" r="2" fill="${c3}" opacity=".7"/><circle cx="76" cy="52" r="1.6" fill="${c3}" opacity=".7"/>`;
    return s;
  }
  if (ex === 'slime') {
    s += `<path d="M26 86 C26 62 34 48 50 48 C66 48 74 62 74 86 Z" fill="${c1}" stroke="${PET_INK}" stroke-width="2.2" stroke-linejoin="round"/><ellipse cx="50" cy="85" rx="24" ry="4" fill="${c2}" opacity=".7"/>`;
    s += `<path d="M36 62 q4 -7 10 -8" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>`;
    s += petEyes(68) + petCheeks(77, 14) + petSmile(78);
    if (stage >= 2) s += `<circle cx="34" cy="80" r="2.4" fill="${c3}" opacity=".4"/><circle cx="66" cy="78" r="1.8" fill="${c3}" opacity=".4"/>`;
    return s;
  }
  if (ex === 'rock') {
    s += `<path d="M30 86 L24 62 L34 46 L50 40 L66 46 L76 62 L70 86 Z" fill="${c1}" stroke="${PET_INK}" stroke-width="2.2" stroke-linejoin="round"/>`;
    s += `<path d="M34 60 L44 66 L40 78 M66 58 L58 67 L64 80 M48 44 L52 54" fill="none" stroke="${c3}" stroke-width="1.8" stroke-linecap="round" opacity=".75"/>`;
    s += `<path d="M36 70 L42 68 M58 70 L64 68" stroke="${PET_INK}" stroke-width="2.4" stroke-linecap="round"/><path d="M44 78 q6 4 12 0" fill="none" stroke="${PET_INK}" stroke-width="1.6" stroke-linecap="round"/>`;
    if (stage >= 2) s += `<circle cx="34" cy="52" r="2.6" fill="${c3}" opacity=".6"/><circle cx="68" cy="82" r="2" fill="${c3}" opacity=".6"/>`;
    return s;
  }
  s += `<circle cx="50" cy="67" r="19" fill="${c1}" stroke="${PET_INK}" stroke-width="2.2"/>` +
    `<path d="M50 42 L54 52 L64 54 L56 61 L58 72 L50 66 L42 72 L44 61 L36 54 L46 52 Z" fill="${c2}" opacity=".55"/>`;
  s += `<path d="M31 62 C20 52 16 60 24 68 Z" fill="${c2}" stroke="${c3}" stroke-width="1.2" opacity=".85"/><path d="M69 62 C80 52 84 60 76 68 Z" fill="${c2}" stroke="${c3}" stroke-width="1.2" opacity=".85"/>`;
  s += petEyes(65, 8, 3) + petCheeks(73, 12) + petSmile(74);
  s += petStar(78, 40, .9) + petStar(22, 46, .7);
  return s;
}
function artGenPlant(def, stage, band) {
  const c1 = def.c1, c2 = def.c2, c3 = def.c3, ex = def.extra || '';
  let s = '';
  if (ex === 'cap') {
    s += `<rect x="44" y="56" width="12" height="22" rx="5" fill="${c2}" stroke="${PET_INK}" stroke-width="1.8"/>`;
    s += `<path d="M28 58 Q28 34 50 34 Q72 34 72 58 Z" fill="${c1}" stroke="${PET_INK}" stroke-width="2.2" stroke-linejoin="round"/>`;
    s += `<circle cx="38" cy="47" r="4" fill="${c3}" opacity=".9"/><circle cx="57" cy="43" r="3.2" fill="${c3}" opacity=".9"/><circle cx="64" cy="51" r="2.4" fill="${c3}" opacity=".9"/>`;
    s += petEyes(65, 3.2, 2.2) + petSmile(72);
    if (stage >= 2) s += `<path d="M26 66 Q20 60 24 54 Q30 58 30 64 Z" fill="${c1}" stroke="${PET_INK}" stroke-width="1.3"/><circle cx="25" cy="58" r="1.8" fill="${c3}"/>`;
    s += petPot(band); return s;
  }
  if (ex === 'petals') {
    s += `<path d="M50 78 L50 60" stroke="#4f9b58" stroke-width="3" stroke-linecap="round"/>`;
    s += flower(50, 52, stage >= 3 ? 12 : stage >= 2 ? 9 : 7, stage >= 2 ? 16 : 13, 9, c1, c3);
    s += `<path d="M50 70 C42 68 38 62 41 57 C46 61 49 65 50 70 Z" fill="${c2}" stroke="#4f9b58" stroke-width="1.2"/>`;
    s += petPot(band); return s;
  }
  if (ex === 'stalks') {
    const n = stage >= 3 ? 4 : stage >= 2 ? 3 : stage >= 1 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const x = 42 + i * 5, h = stage >= 2 ? 36 : 28;
      s += `<rect x="${x}" y="${76 - h}" width="5" height="${h}" rx="2.5" fill="${c1}" stroke="${c3}" stroke-width="1.3"/>`;
      s += `<path d="M${x + 5} ${76 - h + 10} q9 -4 11 -10 q-8 0 -11 6 Z" fill="${c2}" stroke="${c3}" stroke-width="1.1"/><path d="M${x} ${76 - h + 18} q-9 -4 -11 -10 q8 0 11 6 Z" fill="${c2}" stroke="${c3}" stroke-width="1.1"/>`;
    }
    s += `<ellipse cx="49" cy="70" rx="9" ry="6" fill="${c2}" opacity=".9"/><circle cx="46" cy="69" r="1.5" fill="#2b2623"/><circle cx="52" cy="69" r="1.5" fill="#2b2623"/><path d="M47 73 q3 2 6 0" fill="none" stroke="#2b2623" stroke-width="1" stroke-linecap="round"/>`;
    s += petPot(band); return s;
  }
  if (ex === 'blossom') {
    s += `<path d="M50 78 C48 66 44 58 38 50 M50 70 C56 64 60 60 64 56" fill="none" stroke="${c3}" stroke-width="2.6" stroke-linecap="round"/>`;
    s += flower(38, 48, 5, 9, 5, c1, c3) + flower(64, 54, 5, 8, 4.5, c1, c3);
    if (stage >= 2) s += flower(50, 38, 5, 9, 5, c1, c3);
    if (stage >= 3) s += flower(30, 62, 5, 7, 4, c1, c3) + flower(70, 68, 5, 7, 4, c1, c3);
    s += `<circle cx="50" cy="66" r="1.6" fill="${c3}"/><circle cx="42" cy="72" r="1.4" fill="${c3}"/>`;
    s += petPot(band); return s;
  }
  if (ex === 'rose') {
    s += `<path d="M50 78 L50 52" stroke="${c3}" stroke-width="3" stroke-linecap="round"/>`;
    s += `<path d="M49 66 C38 66 34 60 36 54 C42 58 46 62 49 66 Z" fill="${c3}" opacity=".9"/><path d="M51 60 C62 60 66 54 64 48 C58 52 54 56 51 60 Z" fill="${c3}" opacity=".9"/>`;
    const rr = stage >= 3 ? 14 : stage >= 2 ? 12 : 10;
    s += `<circle cx="50" cy="46" r="${rr}" fill="${c1}" stroke="${PET_INK}" stroke-width="2"/>`;
    s += `<path d="M50 46 m-6 0 a6 6 0 1 1 9 5 a4 4 0 1 1 -6 -2" fill="none" stroke="${c2}" stroke-width="2.4" stroke-linecap="round"/>`;
    s += `<circle cx="46" cy="44" r="1.2" fill="#2b2623"/><circle cx="54" cy="44" r="1.2" fill="#2b2623"/><path d="M47 49 q3 2 6 0" fill="none" stroke="#2b2623" stroke-width="1" stroke-linecap="round"/>`;
    if (stage >= 2) s += `<circle cx="34" cy="38" r="4" fill="${c1}" stroke="${c3}" stroke-width="1.2"/><circle cx="66" cy="34" r="3.2" fill="${c1}" stroke="${c3}" stroke-width="1.2"/>`;
    s += petPot(band); return s;
  }
  if (ex === 'clover') {
    const n = Math.min(5, 2 + stage);
    s += `<path d="M50 80 L50 62" stroke="${c3}" stroke-width="2.6" stroke-linecap="round"/>`;
    for (let i = 0; i < n; i++) {
      const a = (i * 360 / n - 90) * Math.PI / 180;
      const cx = 50 + Math.cos(a) * 11, cy = 58 + Math.sin(a) * 11;
      s += `<path d="M${cx} ${cy} C${cx - 9} ${cy - 7} ${cx - 10} ${cy + 3} ${cx} ${cy + 2} C${cx + 10} ${cy + 3} ${cx + 9} ${cy - 7} ${cx} ${cy} Z" fill="${c1}" stroke="${c3}" stroke-width="1.3" transform="rotate(${i * 360 / n} ${cx} ${cy})"/>`;
    }
    s += `<circle cx="50" cy="60" r="5.5" fill="${c2}" stroke="${c3}" stroke-width="1.4"/><circle cx="48" cy="59" r="1" fill="#2b2623"/><circle cx="52" cy="59" r="1" fill="#2b2623"/><path d="M48.5 62 q1.5 1.5 3 0" fill="none" stroke="#2b2623" stroke-width=".9" stroke-linecap="round"/>`;
    s += petPot(band); return s;
  }
  if (ex === 'acorn') {
    s += `<ellipse cx="50" cy="68" rx="17" ry="20" fill="${c1}" stroke="${PET_INK}" stroke-width="2.2"/>`;
    s += `<path d="M32 56 Q32 40 50 40 Q68 40 68 56 Q50 62 32 56 Z" fill="${c3}" stroke="${PET_INK}" stroke-width="2" stroke-linejoin="round"/>`;
    s += `<path d="M50 40 L50 30" stroke="${c3}" stroke-width="3" stroke-linecap="round"/>`;
    s += petEyes(68, 7, 2.6) + petCheeks(77, 11) + petSmile(78);
    s += petPot(band); return s;
  }
  // 草莓
  s += `<path d="M50 86 C32 86 26 72 30 58 C34 48 44 44 50 44 C56 44 66 48 70 58 C74 72 68 86 50 86 Z" fill="${c1}" stroke="${PET_INK}" stroke-width="2.2" stroke-linejoin="round"/>`;
  s += `<path d="M50 44 C40 44 34 38 38 32 C44 36 47 38 50 36 C53 38 56 36 62 32 C66 38 60 44 50 44 Z" fill="${c3}" stroke="${PET_INK}" stroke-width="1.6" stroke-linejoin="round"/>`;
  for (let i = 0; i < 6; i++) s += `<circle cx="${38 + (i % 3) * 9}" cy="${58 + Math.floor(i / 3) * 12}" r="1.5" fill="${c2}" stroke="${c3}" stroke-width=".6"/>`;
  s += petEyes(66, 7, 2.6) + petCheeks(75, 11) + petSmile(76);
  s += `<path d="M50 36 L50 28" stroke="${c3}" stroke-width="2.4" stroke-linecap="round"/>`;
  s += petPot(band); return s;
}
function flower(cx, cy, n, pr, cr, petal, center) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const a = (i * 360 / n) * Math.PI / 180;
    const px = (cx + Math.cos(a) * pr).toFixed(1), py = (cy + Math.sin(a) * pr).toFixed(1);
    const rot = (i * 360 / n + 90).toFixed(1);
    s += `<ellipse cx="${px}" cy="${py}" rx="6" ry="9" fill="${petal}" stroke="#d9a72e" stroke-width="1.2" transform="rotate(${rot} ${px} ${py})"/>`;
  }
  s += `<circle cx="${cx}" cy="${cy}" r="${cr}" fill="${center}" stroke="#6b4220" stroke-width="2"/>` +
    `<circle cx="${cx - 3.5}" cy="${cy - 1}" r="1.3" fill="#3a2b1e"/><circle cx="${cx + 3.5}" cy="${cy - 1}" r="1.3" fill="#3a2b1e"/>` +
    `<path d="M${cx - 2.5} ${cy + 4} Q${cx} ${cy + 6} ${cx + 2.5} ${cy + 4}" fill="none" stroke="#3a2b1e" stroke-width="1.1" stroke-linecap="round"/>`;
  return s;
}
function artSunflower(stage, band) {
  let s = '';
  if (stage === 0) {
    s += `<ellipse cx="50" cy="84" rx="10" ry="4" fill="#8a5a2b" opacity=".25"/>` +
      `<path d="M50 86 C50 78 50 72 50 66" stroke="#4f9b58" stroke-width="3" stroke-linecap="round"/>` +
      `<ellipse cx="50" cy="78" rx="4.6" ry="6" fill="#6b4a35" stroke="#4a3224" stroke-width="1.4"/>` +
      `<path d="M50 74 C44 70 42 64 46 62 C50 66 51 70 50 74 Z" fill="#7fcf7f" stroke="#4f9b58" stroke-width="1.2"/>` +
      `<path d="M50 76 C56 72 58 66 54 64 C50 68 49 72 50 76 Z" fill="#7fcf7f" stroke="#4f9b58" stroke-width="1.2"/>`;
  } else {
    const top = stage === 1 ? 56 : 52;
    s += `<path d="M50 86 C50 74 50 64 50 ${top}" stroke="#4f9b58" stroke-width="4" stroke-linecap="round"/>` +
      `<path d="M50 76 C39 74 33 66 37 61 C43 66 47 70 50 76 Z" fill="#7fcf7f" stroke="#4f9b58" stroke-width="1.4"/>` +
      `<path d="M50 72 C61 70 67 62 63 57 C57 62 53 66 50 72 Z" fill="#7fcf7f" stroke="#4f9b58" stroke-width="1.4"/>`;
    if (stage === 1) {
      s += `<circle cx="50" cy="52" r="9" fill="#6fae5f" stroke="#4f8a44" stroke-width="1.6"/>` +
        `<path d="M45 48 q5 4 10 0" stroke="#c9e0a8" stroke-width="1.2" fill="none"/>`;
    } else {
      s += flower(50, 48, stage >= 3 ? 14 : 10, stage >= 3 ? 22 : 18, stage >= 3 ? 12 : 10, '#f6c445', '#8a5a2b');
    }
  }
  s += petPot(band);
  return s;
}
function artCactus(stage, band) {
  let s = '';
  const h = [24, 32, 38, 42][stage], top = 72 - h;
  if (stage === 0) {
    s += `<ellipse cx="50" cy="68" rx="11" ry="10" fill="#5fae72" stroke="#3f8a55" stroke-width="2"/>` +
      `<path d="M44 62 v-4 M50 60 v-5 M56 62 v-4" stroke="#d9f0c9" stroke-width="1.4" stroke-linecap="round"/>`;
  } else {
    s += `<path d="M39 ${top + 16} h-7 a6 6 0 0 0 -6 6 v6" fill="none" stroke="#5fae72" stroke-width="9" stroke-linecap="round"/>` +
      `<path d="M61 ${top + 24} h7 a6 6 0 0 1 6 6 v4" fill="none" stroke="#5fae72" stroke-width="9" stroke-linecap="round"/>`;
    s += `<rect x="42" y="${top}" width="16" height="${h + 4}" rx="8" fill="#5fae72" stroke="#3f8a55" stroke-width="2"/>` +
      `<rect x="47" y="${top + 4}" width="3" height="${h - 4}" rx="1.5" fill="#8fd39b" opacity=".8"/>` +
      `<path d="M40 ${top + 8} l-3 -2 M40 ${top + 16} l-3 2 M60 ${top + 10} l3 -2 M60 ${top + 18} l3 2" stroke="#3f8a55" stroke-width="1.2" stroke-linecap="round"/>`;
    if (stage >= 2) s += `<circle cx="50" cy="${top - 1}" r="5" fill="#f28ba8" stroke="#c95f7d" stroke-width="1.4"/><circle cx="50" cy="${top - 1}" r="1.6" fill="#f9d08a"/>`;
    if (stage >= 3) s += `<circle cx="43" cy="${top + 6}" r="3.6" fill="#f6c445" stroke="#d9a72e" stroke-width="1.2"/><circle cx="58" cy="${top + 12}" r="3.2" fill="#f28ba8" stroke="#c95f7d" stroke-width="1.2"/>`;
  }
  s += petPot(band);
  return s;
}
function artSucculent(stage, band) {
  let s = '';
  const cx = 50, cy = 70;
  const layers = [5, 8, 11, 14][stage];
  const colors = ['#6aa36a', '#8fbf8f', '#a9cfa0', '#c4dfb4'];
  for (let i = 0; i < layers; i++) {
    const a = (i * 360 / layers) * Math.PI / 180;
    const r = i % 2 ? 11 : 14;
    const px = (cx + Math.cos(a) * r).toFixed(1), py = (cy + Math.sin(a) * r * 0.55 - 4).toFixed(1);
    const rot = (i * 360 / layers + 90).toFixed(1);
    s += `<ellipse cx="${px}" cy="${py}" rx="4.8" ry="9.5" fill="${colors[i % colors.length]}" stroke="#4f8a55" stroke-width="1.3" transform="rotate(${rot} ${px} ${py})"/>`;
  }
  s += `<circle cx="50" cy="66" r="4.5" fill="#c4dfb4" stroke="#4f8a55" stroke-width="1.2"/>`;
  if (stage >= 2) {
    s += `<path d="M50 62 C54 50 58 44 62 40" fill="none" stroke="#6aa36a" stroke-width="1.8" stroke-linecap="round"/>` +
      `<circle cx="63" cy="38" r="4" fill="#f2a6b8" stroke="#c95f7d" stroke-width="1.2"/>`;
  }
  if (stage >= 3) s += `<circle cx="44" cy="40" r="3.2" fill="#f6c445" stroke="#d9a72e" stroke-width="1.2"/><circle cx="69" cy="48" r="2.8" fill="#f2a6b8" stroke="#c95f7d" stroke-width="1.2"/>`;
  s += petPot(band);
  return s;
}

function petArt(kind, stage, band = '#e5483b', delay = 0) {
  const def = petDef(kind);
  stage = clamp(+stage || 0, 0, 3);
  const scale = [0.8, 0.9, 1.0, 1.1][stage];
  let inner;
  if (def.gen) inner = artGen(def, stage, band);
  else if (def.type === 'plant') inner = kind === 'sunflower' ? artSunflower(stage, band) : kind === 'cactus' ? artCactus(stage, band) : artSucculent(stage, band);
  else if (kind === 'cat') inner = artCat();
  else if (kind === 'dog') inner = artDog(stage);
  else if (kind === 'rabbit') inner = artRabbit();
  else if (kind === 'fox') inner = artFox();
  else if (kind === 'dragon') inner = artDragon();
  else if (kind === 'owl') inner = artOwl();
  else inner = artPenguin();
  if (def.type === 'animal' && stage >= 2) inner += petScarf(stage, band);
  if (stage >= 3) inner += def.type === 'plant' ? petSparkles() : petCrown();
  return `<g transform="translate(50 62) scale(${scale}) translate(-50 -62)"><g class="pet-body" style="animation-delay:${delay}s">${inner}</g></g>`;
}
function petSVG(kind, stage, size = 84, band = '#e5483b', delay = 0, cls = '') {
  return `<svg class="pet-art ${cls}" viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true">` +
    `<ellipse cx="50" cy="90" rx="23" ry="5" fill="#1c1a18" opacity=".07"/>` +
    petArt(kind, stage, band, delay) + `</svg>`;
}
function petEgg(size = 64) {
  return `<svg class="pet-art" viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true">` +
    `<ellipse cx="50" cy="90" rx="18" ry="4" fill="#1c1a18" opacity=".05"/>` +
    `<path d="M50 22 C34 22 27 44 27 62 C27 78 37 88 50 88 C63 88 73 78 73 62 C73 44 66 22 50 22 Z" fill="#fffdf8" stroke="#d8d3c8" stroke-width="2.2" stroke-dasharray="5 4"/>` +
    `<text x="50" y="66" text-anchor="middle" font-size="22" fill="#cfc8bb">?</text></svg>`;
}

/* ---------- 场景绘制 ---------- */
function defs() {
  return `<defs>
    <filter id="fxShadow" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="6"/></filter>
    <linearGradient id="gFloor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#efefed"/><stop offset="1" stop-color="#f4f4f2"/></linearGradient>
    <linearGradient id="gWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fafaf9"/><stop offset=".8" stop-color="#f2f2f0"/><stop offset="1" stop-color="#eaeae8"/></linearGradient>
    <linearGradient id="gChalk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2d3833"/><stop offset="1" stop-color="#212a26"/></linearGradient>
    <linearGradient id="gScreen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4b9bff"/><stop offset="1" stop-color="#2a6fe0"/></linearGradient>
    <linearGradient id="gPlat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fafaf9"/><stop offset="1" stop-color="#ececea"/></linearGradient>
    <pattern id="pTiles" width="88" height="88" patternUnits="userSpaceOnUse"><path d="M88 0H0V88" fill="none" stroke="#000" stroke-opacity=".035"/></pattern>
  </defs>`;
}
function room(L) {
  let s = `<rect x="0" y="0" width="${L.W}" height="${L.FRONT}" fill="url(#gWall)"/>`;
  s += `<rect x="0" y="${L.FRONT}" width="${L.W}" height="${L.H - L.FRONT}" fill="url(#gFloor)"/>`;
  s += `<rect x="0" y="${L.FRONT}" width="${L.W}" height="${L.H - L.FRONT}" fill="url(#pTiles)"/>`;
  s += `<rect x="0" y="${L.FRONT - 6}" width="${L.W}" height="6" fill="#e3e3e0"/>`;
  const bookCols = ['#e5483b', '#2f7ff0', '#1d9a57', '#e89a0c', '#7c5cd6', '#0ea5a4'];
  const top = L.FRONT;
  // 两侧角落（x0 为 76 宽家具的左边缘），老师视角左右对调
  const bookCorner = (x0) => {
    let g = `<g><rect x="${x0}" y="${top + 58}" width="76" height="12" rx="3" fill="#fff" stroke="#e4e4e1"/>`;
    for (let i = 0; i < 6; i++) g += `<rect x="${x0 + 6 + i * 11}" y="${top + 42 + (i % 3) * 3}" width="8" height="${18 - (i % 3) * 3}" rx="1.5" fill="${bookCols[i]}"/>`;
    g += `<rect x="${x0}" y="${top + 108}" width="76" height="230" rx="6" fill="#fff" stroke="#e4e4e1"/>`;
    for (let sh = 0; sh < 4; sh++) {
      const yy = top + 150 + sh * 54;
      g += `<rect x="${x0 + 4}" y="${yy}" width="68" height="8" rx="2" fill="#f0f0ee"/>`;
      for (let i = 0; i < 6; i++) g += `<rect x="${x0 + 7 + i * 10}" y="${yy - 18 + (i % 4) * 3}" width="7" height="${18 - (i % 4) * 3}" rx="1.5" fill="${bookCols[(i + sh) % 6]}"/>`;
    }
    g += `<text class="zone-lbl" x="${x0 + 38}" y="${top + 362}" text-anchor="middle">图书角</text></g>`;
    g += `<g><circle cx="${x0 + 38}" cy="${top + 412}" r="37" fill="#eef1ec"/><circle cx="${x0 + 38}" cy="${top + 412}" r="23" fill="#fff" stroke="#e6e6e3"/><circle cx="${x0 + 38}" cy="${top + 412}" r="7" fill="#e2e2df"/>` +
      `<circle cx="${x0 + 12}" cy="${top + 440}" r="10" fill="#fafaf8" stroke="#e4e4e1"/><circle cx="${x0 + 64}" cy="${top + 440}" r="10" fill="#fafaf8" stroke="#e4e4e1"/></g>`;
    return g;
  };
  const sideCorner = (x0) => {
    let g = `<g transform="translate(${x0 + 36},${top + 64})"><rect x="-15" y="8" width="30" height="24" rx="4" fill="#fff" stroke="#e3e3e0"/><path d="M0 8 C-4 -6 -19 -8 -19 -19 C-8 -19 -2 -10 0 -2 C2 -13 11 -21 21 -19 C21 -6 6 -5 0 8 Z" fill="#8fbf96"/></g>`;
    g += `<text class="zone-lbl" x="${x0 + 36}" y="${top + 118}" text-anchor="middle">生物角</text>`;
    g += `<g><rect x="${x0}" y="${top + 138}" width="76" height="148" rx="6" fill="#fff" stroke="#e3e3e0"/>`;
    const stickies = [['#fde9a9', 8, 10], ['#dcebfd', 42, 16], ['#e2f4e8', 12, 62], ['#fbdce6', 44, 70], ['#efe6fd', 10, 108]];
    stickies.forEach(([c, ox, oy]) => { g += `<rect x="${x0 + ox}" y="${top + 138 + oy}" width="26" height="22" rx="2" fill="${c}"/>`; });
    g += `<text class="zone-lbl" x="${x0 + 38}" y="${top + 302}" text-anchor="middle">公告栏</text></g>`;
    g += `<g><rect x="${x0}" y="${top + 320}" width="76" height="10" rx="3" fill="#fff" stroke="#e3e3e0"/>`;
    for (let i = 0; i < 4; i++) g += `<rect x="${x0 + 8 + i * 16}" y="${top + 306 + (i % 2) * 3}" width="10" height="${14 - (i % 2) * 3}" rx="2" fill="${bookCols[(i + 1) % 6]}"/>`;
    g += `<text class="zone-lbl" x="${x0 + 38}" y="${top + 358}" text-anchor="middle">卫生角</text></g>`;
    g += `<g transform="translate(${x0 + 20},${top + 384}) rotate(-8)"><rect x="-2" y="0" width="4" height="64" rx="2" fill="#c9a46c"/><path d="M-9 64 L9 64 L6 80 L-6 80 Z" fill="#b9c7cb"/></g>`;
    g += `<g transform="translate(${x0 + 50},${top + 392})"><rect x="-11" y="0" width="22" height="26" rx="4" fill="#dce7ef" stroke="#c6d6e2"/><path d="M-7 0 C-7 -14 7 -14 7 0" fill="none" stroke="#c6d6e2" stroke-width="2"/></g>`;
    return g;
  };
  const leftX = 14, rightX = L.W - 90;
  // 老师视角是从教室前方回看，左右两侧的角落也对调
  s += L.tv ? sideCorner(leftX) + bookCorner(rightX) : bookCorner(leftX) + sideCorner(rightX);
  // 后排矮柜（老师视角下方要放讲台，不画矮柜）
  if (!L.tv) {
    const cy = L.H - 78;
    s += `<g><rect x="26" y="${cy}" width="${L.W - 52}" height="50" rx="6" fill="#fbfbfa" stroke="#e5e5e2"/>`;
    for (let i = 1; i < 8; i++) { const xx = 26 + (L.W - 52) * i / 8; s += `<line x1="${xx}" y1="${cy + 4}" x2="${xx}" y2="${cy + 46}" stroke="#eeeEeb"/>`; }
    for (let i = 0; i < 8; i++) { const xx = 26 + (L.W - 52) * (i + 0.5) / 8; s += `<rect x="${xx - 6}" y="${cy + 20}" width="12" height="3" rx="1.5" fill="#dcdcd9"/>`; }
    s += `</g>`;
  }
  return s;
}
function frontWall(L) {
  let s = '';
  const bw = Math.min(360, L.W * 0.31);
  // 老师视角左右镜像：黑板和今日事项互换位置
  const bx = L.tv ? L.W - bw - 28 : 28, by = 26, bh = 152;
  // 黑板：班级公示栏（只显示今天的条目，第二天自动换新）
  s += `<g class="board-hit" data-act="board-open"><rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="8" fill="#d9d6cd"/><rect x="${bx + 6}" y="${by + 6}" width="${bw - 12}" height="${bh - 12}" rx="5" fill="url(#gChalk)"/>`;
  s += `<text x="${bx + 20}" y="${by + 28}" font-size="12.5" fill="#a9c6b7" letter-spacing="2">班级公示栏</text>`;
  s += `<text x="${bx + bw - 18}" y="${by + 28}" text-anchor="end" font-size="9.5" fill="#6f8d7d">今日</text>`;
  const boardRows = BOARD_CATS.map((cat) => ({ cat, items: boardToday(cat.key) }));
  if (!boardRows.some((r) => r.items.length)) {
    s += `<text x="${bx + 20}" y="${by + 62}" font-size="11.5" fill="#7f9c8b">今天还没有公示内容${RO ? '' : '，点黑板添加'}</text>`;
  }
  const maxChars = Math.max(10, Math.floor((bw - 94) / 11.5));
  boardRows.forEach(({ cat, items }, i) => {
    const ty = by + 52 + i * 24;
    let text = items.length ? items.map((e) => e.text).join('、') : '—';
    if (text.length > maxChars) text = text.slice(0, maxChars - 1) + '…';
    s += `<text x="${bx + 20}" y="${ty}" font-size="10" fill="${cat.chalk}" letter-spacing=".5">${cat.short}</text>`;
    s += `<text x="${bx + 62}" y="${ty}" font-size="11.5" fill="${items.length ? '#eef3ef' : '#607d6e'}">${esc(text)}</text>`;
  });
  s += `</g>`;
  // 智慧屏
  const sw = 292, sx = L.W / 2 - sw / 2, sy = 30, sh = 132;
  s += `<g><rect x="${sx - 5}" y="${sy - 5}" width="${sw + 10}" height="${sh + 10}" rx="10" fill="#20242b"/>`;
  s += `<rect x="${sx}" y="${sy}" width="${sw}" height="${sh}" rx="7" fill="url(#gScreen)"/>`;
  s += `<text x="${L.W / 2}" y="${sy + 30}" text-anchor="middle" font-size="12" fill="rgba(255,255,255,.78)">${esc(S.settings.className)} · 第 ${weekNo()} 周</text>`;
  s += `<text x="${L.W / 2}" y="${sy + 56}" text-anchor="middle" font-size="13" fill="#fff">${new Date().getMonth() + 1} 月 ${new Date().getDate()} 日 · ${weekdayCN()}</text>`;
  const cd = daysToExam();
  s += `<text x="${L.W / 2}" y="${sy + 94}" text-anchor="middle" font-size="20" font-weight="700" fill="#fff">${cd !== null && cd >= 0 ? '距' + esc(S.settings.examName) + ' ' + cd + ' 天' : '今天也要加油'}</text>`;
  const lesson = lessonNow();
  const lessonText = lesson.now
    ? `正在上：第 ${lesson.now.i + 1} 节 · ${lesson.now.x.name} ${lesson.now.x.start}–${lesson.now.x.end}`
    : lesson.next
      ? `下一节：第 ${lesson.next.i + 1} 节 · ${lesson.next.x.name} ${lesson.next.x.start}`
      : ((S.settings.schedule || []).some((x) => (x.name || '').trim()) ? '今日课程已结束' : S.settings.school);
  s += `<text x="${L.W / 2}" y="${sy + 114}" text-anchor="middle" font-size="10" fill="rgba(255,255,255,.7)">${esc(lessonText)}</text></g>`;
  // 作息/事项板
  const nw = 250, nx = L.tv ? 28 : L.W - nw - 28, ny = 26, nh = 152;
  s += `<g><rect x="${nx}" y="${ny}" width="${nw}" height="${nh}" rx="9" fill="#fff" stroke="#e2e2df"/>`;
  s += `<text x="${nx + 16}" y="${ny + 27}" font-size="13" fill="#8e8e8b" letter-spacing="1.5">今日事项</text>`;
  const todos = S.todos.filter((t) => !t.done).slice(0, 3);
  if (!todos.length) s += `<text x="${nx + 16}" y="${ny + 58}" font-size="13" fill="#b5b5b1">暂时没有待办</text>`;
  todos.forEach((t, i) => {
    s += `<circle cx="${nx + 20}" cy="${ny + 50 + i * 33}" r="3.4" fill="#e89a0c"/>`;
    const text = t.text.length > 15 ? t.text.slice(0, 14) + '…' : t.text;
    s += `<text x="${nx + 33}" y="${ny + 54 + i * 33}" font-size="13.5" fill="#3b3b3a">${esc(text)}</text>`;
  });
  s += `</g>`;
  // 挂钟
  const gapL = L.tv ? nx + nw : sx + sw, gapR = L.tv ? sx : nx;
  const cx = (gapL + gapR) / 2, cy = 86;
  if (cx - gapL > 40 && gapR - cx > 40) {
    s += `<g transform="translate(${cx},${cy})"><circle r="21" fill="#fff" stroke="#e2e2df" stroke-width="2"/><circle r="1.6" fill="#171717"/><line y1="0" y2="-11" stroke="#171717" stroke-width="2.2" stroke-linecap="round"/><line x1="0" y1="0" x2="6" y2="5" stroke="#171717" stroke-width="1.8" stroke-linecap="round"/></g>`;
  }
  return s;
}
function daysToExam() {
  const d = parseDate(S.settings.examDate); if (!d) return null;
  return dayDiff(d, new Date());
}
/* 智慧屏底部：正在上 / 下一节课程 */
function lessonNow() {
  const list = (S.settings.schedule || []).map((x, i) => ({ x, i })).filter((o) => (o.x.name || '').trim());
  const now = new Date();
  const mins = now.getHours() * 60 + now.getMinutes();
  const toMin = (v) => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(v || '')); return m ? +m[1] * 60 + +m[2] : null; };
  for (const o of list) {
    const a = toMin(o.x.start), b = toMin(o.x.end);
    if (a != null && b != null && mins >= a && mins < b) return { now: o, next: null };
  }
  for (const o of list) {
    const a = toMin(o.x.start);
    if (a != null && a > mins) return { now: null, next: o };
  }
  return { now: null, next: null };
}
function podiumBase(L, y0 = L.FRONT) {
  const pw = 440, px = L.W / 2 - pw / 2, py = y0;
  return `<g><rect x="${px}" y="${py}" width="${pw}" height="${L.PLAT}" rx="10" fill="url(#gPlat)" stroke="#e5e5e2"/>` +
    `<rect x="${px + 1}" y="${py + 1}" width="${pw - 2}" height="7" rx="4" fill="#fff" opacity=".75"/>` +
    `<rect x="${px}" y="${py + L.PLAT - 8}" width="${pw}" height="8" fill="#e4e4e1" opacity=".8"/></g>`;
}
function podiumTeacher(L, y0 = L.FRONT) {
  return `<g class="teacher" transform="translate(${L.W / 2},${y0 + 20}) scale(.84)">${teacherFigure()}</g>`;
}
function podiumFront(L, y0 = L.FRONT) {
  const pw = 286, px = L.W / 2 - pw / 2, py = y0 + 56, ph = L.PLAT - 56;
  return `<g><rect x="${px}" y="${py}" width="${pw}" height="${ph}" rx="8" fill="#fff" stroke="#e6e6e3"/>` +
    `<rect x="${px + 1}" y="${py + 1}" width="${pw - 2}" height="3" rx="1.5" fill="#f4f4f2"/>` +
    `<rect x="${px + 12}" y="${py + 10}" width="9" height="9" rx="2" fill="#e9e9e6"/>` +
    `<text x="${L.W / 2 + 6}" y="${py + 20}" text-anchor="middle" font-size="10.5" fill="#7c7c79">${esc(S.settings.teacherName)} · 班主任 · ${esc(S.settings.subject)}</text></g>`;
}
/* 老师视角：老师在讲台上背对学生（面向黑板），学生抬头看老师 */
function teacherBackFigure() {
  const female = S.settings.teacherGender === 'F';
  const body = `<path d="M-44 92 C-46 52 -30 26 0 26 C30 26 46 52 44 92 Z" fill="${INK}"/>`;
  let head = `<circle cx="0" cy="0" r="23" fill="${INK}"/>`;
  if (female) {
    head += `<ellipse cx="0" cy="2" rx="24" ry="21" fill="${HAIR_F}"/>`;
    head += `<circle cx="3" cy="-27" r="10.5" fill="${HAIR_F}"/>`;
    head += `<path d="M-3 -27 Q3.5 -32 10 -27" fill="none" stroke="#ef5b4c" stroke-width="2.6" stroke-linecap="round"/>`;
  } else {
    head += `<circle cx="-22.5" cy="3" r="5.5" fill="${INK}"/><circle cx="22.5" cy="3" r="5.5" fill="${INK}"/>`;
  }
  return body + head;
}
function tvPodium(L) {
  const y0 = L.podiumY;
  const tag = `${S.settings.teacherName} · 班主任`;
  return podiumBase(L, y0) +
    `<g class="teacher" transform="translate(${L.W / 2},${y0 + 12}) scale(.8)">${teacherBackFigure()}</g>` +
    `<g transform="translate(${L.W / 2 - 198},${y0 + 32})"><rect width="132" height="26" rx="8" fill="#fff" stroke="#e6e6e3"/>` +
    `<text x="66" y="17" text-anchor="middle" font-size="10.5" fill="#7c7c79">${esc(tag)}</text></g>`;
}
function desk(x, y, key) {
  const h = hash(key), c1 = ['#efe4d1', '#dbe7f6', '#f2dada', '#dfeee1'][h % 4];
  const c2 = ['#cdb894', '#9fbde3', '#dfa9a9', '#a8cdb0'][(h >> 3) % 4];
  // 桌面留出中间区域放名牌，文具退到两个上角
  return `<g class="desk-g">
    <ellipse cx="${x + 46}" cy="${y + 47}" rx="51" ry="9" fill="#000" opacity=".045"/>
    <rect x="${x}" y="${y}" width="92" height="42" rx="8" fill="#fdfdfc" stroke="#e8e8e5"/>
    <rect x="${x + 1}" y="${y + 3}" width="90" height="9" rx="4" fill="#fff" opacity=".85"/>
    <rect x="${x + 4}" y="${y + 31}" width="84" height="9" rx="4" fill="#f1f1ef"/>
    <g transform="translate(${x + 5},${y + 6}) rotate(-4)">
      <rect width="11" height="9" rx="1.6" fill="${c1}"/><rect y="1.6" width="11" height="2" fill="${c2}"/>
    </g>
    <g transform="translate(${x + 81},${y + 5})">
      <rect width="7" height="8" rx="1.5" fill="#e6e6e3"/><rect x="1.5" y="-2" width="4" height="2" rx="1" fill="#c9c9c6"/>
    </g>
  </g>`;
}
function chair(cx, cy, empty) {
  if (empty) {
    return `<ellipse cx="${cx}" cy="${cy + 25}" rx="22" ry="7" fill="#fbfbfa" stroke="#e4e4e1"/>` +
      `<rect x="${cx - 24}" y="${cy + 7}" width="48" height="26" rx="9" fill="#f6f6f4" stroke="#e3e3e0" stroke-dasharray="4 3"/>`;
  }
  return `<ellipse cx="${cx}" cy="${cy + 25}" rx="22" ry="7" fill="#fbfbfa" stroke="#e4e4e1"/>` +
    `<rect x="${cx - 24}" y="${cy + 5}" width="48" height="30" rx="9" fill="#242424"/>` +
    `<rect x="${cx - 26}" y="${cy + 11}" width="4" height="22" rx="2" fill="#323232"/>` +
    `<rect x="${cx + 22}" y="${cy + 11}" width="4" height="22" rx="2" fill="#323232"/>`;
}
function viewOf(st, key) {
  const a = attOf(st.id);
  let cls = [], chip = null, badge = null;
  if (a === 'leave') { cls.push('ghost'); chip = { t: '请假', tone: 'amber' }; }
  else if (a === 'absent') { cls.push('ghost'); chip = { t: '缺勤', tone: 'red' }; }
  else if (a === 'late') chip = { t: '迟到', tone: 'blue' };
  if (Cls.hand === st.id) cls.push('hand');
  if (hash(st.id + dstr()) % 29 === 0) cls.push('sleep');
  if (Cls.mode === 'seat' && Cls.sel === key) cls.push('picked');
  if (Cls.mode === 'points') {
    const p = pointsOf(st.id);
    badge = { t: fmtPts(p), tone: p >= 0 ? 'green' : 'red' };
  } else if (Cls.mode === 'homework') {
    const hw = currentHomework();
    if (hw) {
      const rec = hwRecOf(hw, st.id);
      const def = rec ? hwStateDef(rec.st) : null;
      badge = def ? { t: def.label, tone: def.tone } : { t: '未登记', tone: 'gray' };
    }
  }
  return { cls: cls.join(' '), chip, badge };
}
function seatSVG(L, key, r, c) {
  const st = studentAt(key);
  const x = L.seatX(c), y = L.seatY(r), cx = L.headX(c);
  // 学生视角：课桌在前、学生背对你；老师视角：学生面朝下，课桌在学生和讲台之间
  const tv = L.tv;
  const cy = L.headY(r);
  const deskY = tv ? y + 62 : y;
  if (!st) {
    return `<g class="seat empty" data-seat="${key}">` +
      `<rect class="hit" x="${x - 4}" y="${y - 10}" width="100" height="${L.ROW + 4}" rx="10"/>` +
      desk(x, deskY, key) + chair(cx, cy, true) +
      `<g class="add" transform="translate(${cx},${tv ? deskY + 18 : y + 18})"><circle r="13" fill="#fff" stroke="#c9c9c7" stroke-width="1.2" stroke-dasharray="3 3"/><path d="M-4.5 0H4.5M0 -4.5V4.5" stroke="#9a9a98" stroke-width="1.6" stroke-linecap="round"/></g>` +
      `</g>`;
  }
  const v = viewOf(st, key);
  let s = `<g class="seat has ${v.cls}" data-seat="${key}" data-sid="${st.id}">`;
  s += `<rect class="hit" x="${x - 4}" y="${y - 10}" width="100" height="${L.ROW + 4}" rx="10"/>`;
  s += desk(x, deskY, key);
  // 名牌直接印在课桌面上，紧贴本排学生的头顶，避免和前一排混淆
  const nameSize = st.name.length > 4 ? 12.5 : st.name.length > 3 ? 15 : 16;
  s += `<text class="lbl" x="${cx}" y="${deskY + 20}" font-size="${nameSize}" text-anchor="middle">${esc(st.name)}</text>`;
  s += chair(cx, cy);
  s += `<g class="stu" transform="translate(${cx},${cy})"><g class="stu-in">${tv ? frontFigure(st) : figure(st)}</g></g>`;
  if (v.chip) {
    // 状态牌放在课桌左下角，紧贴座位，不再飘在两排之间
    s += `<g class="chip ${v.chip.tone}" transform="translate(${x + 2},${deskY + 26})"><rect width="30" height="18" rx="9" class="chip-bg"/><text x="15" y="12.6" text-anchor="middle" class="chip-tx">${v.chip.t}</text></g>`;
  }
  if (v.badge) {
    const bw = Math.max(34, v.badge.t.length * 9.5 + 14);
    s += `<g class="badge ${v.badge.tone}" transform="translate(${x + 92 - bw - 2},${deskY + 19})"><rect width="${bw}" height="22" rx="11" class="badge-bg"/><text x="${bw / 2}" y="15.8" text-anchor="middle" class="badge-tx">${esc(v.badge.t)}</text></g>`;
  }
  return s + `</g>`;
}
function sceneSVG() {
  const L = layout();
  const cls = 'scene-svg' + (L.tv ? ' tv' : '');
  let s = `<svg class="${cls}" viewBox="0 0 ${L.W} ${L.H}" width="${L.W}" height="${L.H}" xmlns="http://www.w3.org/2000/svg">` + defs() + room(L) + frontWall(L);
  if (!L.tv) s += podiumBase(L) + podiumTeacher(L) + podiumFront(L);
  for (let r = 0; r < L.rows; r++) {
    for (let c = 0; c < L.pairs * 2; c++) s += seatSVG(L, r + '-' + c, r, c);
  }
  if (L.tv) s += tvPodium(L);
  s += `<text class="wm" x="${L.W - 18}" y="${L.H - 14}" text-anchor="end">班级工作台 · 数据保存在本机</text>`;
  s += `</svg>`;
  return s;
}

/* =========================================================
   教室页
   ========================================================= */
function renderClass() {
  const L = layout();
  const total = S.students.length;
  const isPets = Cls.mode === 'pets';
  const scrollTop = isPets && $('.pets-page') ? $('.pets-page').scrollTop : 0;
  const title = `${esc(S.settings.className)}<small>${esc(S.settings.school)} · 第 ${weekNo()} 周 · ${esc(S.settings.teacherName)}</small>`;
  let h = `<div class="class-page">`;
  h += `<div class="class-title">${title}</div>`;
  h += `<div class="top-tools">
    ${RO ? '<span class="view-badge">投屏只读</span>' : ''}
    ${isPets ? '' : `<button class="btn btn-dark" data-act="random-pick">${I.spark}<span>随机点名</span></button>`}
    ${isPets ? '' : `<div class="zoom"><button data-act="zoom-out" title="缩小">${I.zout}</button><button class="fit" data-act="zoom-fit" title="适应窗口">${I.fit}<span>适应</span></button><button data-act="zoom-in" title="放大">${I.zin}</button></div>`}
    ${isPets ? '' : `<button class="btn btn-light" data-act="view-toggle" title="切换学生视角 / 老师视角">${I.eye}<span>${teacherView ? '老师视角' : '学生视角'}</span></button>`}
    <button class="btn btn-light" data-act="fullscreen" title="全屏（Esc 退出）">${I.full}</button>
  </div>`;
  if (isPets) h += petsPage();
  else h += `<div class="stage" id="stage"><div class="stage-inner" id="stageInner">${sceneSVG()}</div></div>`;
  if (!total && !isPets) {
    h += `<div class="empty-class"><div><b>教室还是空的</b><span>导入名单，或先载入一个示例班级试试。</span></div><button class="btn btn-dark" data-act="goto-import">导入名单</button><button class="btn btn-light" data-act="demo-load">示例班级</button></div>`;
  }
  if (Cls.pick && !isPets) {
    const st = studentById(Cls.pick);
    if (st) {
      h += `<div class="pick-card">${avatar(st, 48)}<div><div class="nm">${esc(st.name)}</div><div class="sub">${groupName(st.group)} · ${ATT_LABEL[attOf(st.id)]} · ${pointsOf(st.id)} 分</div></div>
      <div class="acts"><button class="btn btn-light btn-sm" data-act="pick-again">再抽一次</button>${RO ? '' : `<button class="btn btn-dark btn-sm" data-act="pick-point" data-sid="${st.id}">回答得好 +1</button>`}<button class="btn btn-ghost btn-sm" data-act="pick-close">${I.x}</button></div></div>`;
    }
  }
  h += `<div class="dock">${dock()}${subbar()}</div></div>`;
  $('#main').innerHTML = h;
  if (isPets) {
    const np = $('.pets-page'); if (np) np.scrollTop = scrollTop;
    return;
  }
  const stage = $('#stage');
  if (stage && (!V.init || V.W !== L.W || V.H !== L.H || V.sw !== stage.clientWidth || V.sh !== stage.clientHeight)) {
    V.W = L.W; V.H = L.H; V.sw = stage.clientWidth; V.sh = stage.clientHeight;
    fitView();
  }
  applyView();
  bindStage();
}
function dock() {
  const modes = [['daily', '日常'], ['attendance', '考勤'], ['points', '点评'], ['homework', '作业'], ['seat', '排座'], ['pets', '宠物']];
  return `<div class="seg">` + modes.map(([id, label]) => `<button class="${Cls.mode === id ? 'on' : ''}" data-act="mode" data-mode="${id}">${label}</button>`).join('') + `</div>`;
}
function petsPage() {
  const adopted = S.students.filter((s) => petCount(s.id));
  const totalPets = S.students.reduce((a, s) => a + petCount(s.id), 0);
  const fedToday = adopted.filter((s) => petList(s.id).some((p) => p.lastFed === dstr())).length;
  const totalExp = S.students.reduce((a, s) => a + petSpent(s.id), 0);
  const f = UI.petFilter || 'all';
  const tabs = [['all', '全部'], ['adopted', '已领养'], ['wait', '待领养'], ['animal', '小宠物'], ['plant', '植物'], ['fantasy', '奇幻']];
  let list = S.students.slice();
  if (f === 'wait') list = list.filter((s) => !petCount(s.id));
  else if (f === 'adopted') list = list.filter((s) => petCount(s.id));
  else if (f === 'animal' || f === 'plant' || f === 'fantasy') {
    list = list.filter((s) => petList(s.id).some((p) => petDef(p.kind).type === f));
  }
  list.sort((a, b) => {
    const pa = petOf(a.id), pb = petOf(b.id);
    if (!pa && pb) return 1;
    if (pa && !pb) return -1;
    if (pa && pb) { const d = (pb.exp || 0) - (pa.exp || 0); if (d) return d; }
    return String(a.name).localeCompare(String(b.name), 'zh');
  });
  let h = `<div class="pets-page"><div class="pets-bar">
    <div class="pets-stat"><span>已领养 <b>${adopted.length}</b> / ${S.students.length} 人</span><span>宠物 <b>${totalPets}</b> 只</span><span>今日投喂 <b>${fedToday}</b> 人</span><span>共成长 <b>${totalExp}</b></span></div>
    <div class="grow"></div>
    <div class="pets-filter">${tabs.map(([id, label]) => `<button class="${f === id ? 'on' : ''}" data-act="pet-filter" data-f="${id}">${label}</button>`).join('')}</div>
    <button class="btn btn-light btn-sm" data-act="pet-rules">玩法</button>
  </div>`;
  if (!S.students.length) h += `<div class="empty-state"><b>还没有学生</b>先导入名单，再来领养宠物。</div>`;
  else if (!list.length) h += `<div class="empty-state"><b>这个分类还是空的</b>换个筛选看看，或者去领养一只。</div>`;
  else h += `<div class="pets-grid">${list.map((s, i) => petCard(s, i)).join('')}</div>`;
  h += `</div>`;
  return h;
}
function petCard(st, i) {
  const p = petOf(st.id);
  const count = petCount(st.id);
  const band = groupColor(st.group);
  if (!p) {
    return `<div class="pet-card adopt" data-act="pet-adopt" data-sid="${st.id}">
      <div class="art">${petEgg(72)}</div>
      <div class="pname">${esc(st.name)}</div>
      <div class="owner">还没有领养宠物</div>
      ${RO ? '<div class="owner">等待领养</div>' : `<button class="btn btn-dark btn-sm" data-act="pet-adopt" data-sid="${st.id}">选择宠物</button>`}
    </div>`;
  }
  const def = petDef(p.kind), lv = petLv(p.exp), stage = petStage(p.exp), pr = petBar(p.exp);
  const wallet = petWallet(st.id);
  const name = p.name || def.name;
  const canAdopt = !RO && petCanAdopt(st.id);
  return `<div class="pet-card" data-act="pet-open" data-sid="${st.id}">
    <div class="lv">Lv.${lv}</div>
    ${count > 1 ? `<div class="pet-count">${count} 只</div>` : ''}
    <div class="art">${petSVG(p.kind, stage, 84, band, (hash(st.id) % 10) / 10)}</div>
    <div class="pname" title="${esc(name)}">${esc(name)}</div>
    <div class="owner">${esc(st.name)} · ${esc(def.stages[stage])}</div>
    <div class="pet-bar"><i style="width:${pr.pct.toFixed(1)}%"></i></div>
    <div class="pet-feed">
      <span class="wallet">可用 ${wallet} 分</span>
      ${RO ? '' : [1, 5, 10].map((n) => `<button data-act="pet-feed" data-sid="${st.id}" data-n="${n}" title="投喂 ${n} 分">+${n}</button>`).join('')}
    </div>
    ${canAdopt ? `<button class="pet-next" data-act="pet-adopt" data-sid="${st.id}">＋ ${count ? '领养新伙伴' : '选择宠物'}</button>` : ''}
  </div>`;
}
function subbar() {
  const att = attToday();
  const leave = Object.values(att).filter((x) => x === 'leave').length;
  const absent = Object.values(att).filter((x) => x === 'absent').length;
  const late = Object.values(att).filter((x) => x === 'late').length;
  if (Cls.mode === 'attendance') {
    return `<div class="subbar"><span class="legend"><span><i style="background:var(--green)"></i>出勤</span><span><i style="background:var(--amber)"></i>请假 ${leave}</span><span><i style="background:var(--red)"></i>缺勤 ${absent}</span><span><i style="background:var(--blue)"></i>迟到 ${late}</span></span>${RO ? '<span class="legend">投屏只读 · 考勤在办公电脑上点</span>' : `<button class="btn btn-light btn-sm" data-act="att-all">全部出勤</button><button class="btn btn-light btn-sm" data-act="att-export">导出考勤</button>`}</div>`;
  }
  if (Cls.mode === 'points') {
    return `<div class="subbar"><button class="btn btn-light btn-sm" data-act="points-board">积分榜</button><button class="btn btn-light btn-sm" data-act="group-board">${I.trophy}小组周榜</button>${RO ? '<span class="legend">投屏只读 · 点评在办公电脑上点</span>' : '<button class="btn btn-dark btn-sm" data-act="points-class">全班 +1</button>'}</div>`;
  }
  if (Cls.mode === 'homework') {
    const hw = currentHomework();
    const list = hwSorted();
    const stats = hw ? hwStats(hw) : null;
    const picker = list.length
      ? `<select class="sel hw-pick" id="hwPick" aria-label="选择要登记的作业">${list.map((h) => `<option value="${h.id}" ${hw && h.id === hw.id ? 'selected' : ''}>${esc(h.title)}</option>`).join('')}</select>`
      : '';
    const summary = stats
      ? `<span class="legend"><span><i style="background:var(--green)"></i>已交 ${stats.submitted}/${stats.total}</span><span><i style="background:var(--red)"></i>未交 ${stats.missing}</span>${stats.none ? `<span><i style="background:#b9b9b5"></i>未登记 ${stats.none}</span>` : ''}</span>`
      : '<span class="legend">还没有作业，点「新建作业」开始登记</span>';
    if (RO) return `<div class="subbar">${picker}${summary}${list.length ? '<button class="btn btn-light btn-sm" data-act="hw-list">全部作业</button>' : ''}</div>`;
    const acts = list.length
      ? `<button class="btn btn-light btn-sm" data-act="hw-all">全部已交</button><button class="btn btn-light btn-sm" data-act="hw-missing">未交名单</button>`
      : '';
    return `<div class="subbar">${picker}${summary}${acts}<button class="btn btn-dark btn-sm" data-act="hw-new">${I.plus}新建作业</button></div>`;
  }
  if (Cls.mode === 'seat') {
    if (RO) return `<div class="subbar"><span class="legend">投屏只读 · 排座在办公电脑上操作</span></div>`;
    const un = unseatedStudents().length;
    return `<div class="subbar"><span class="legend">拖动学生整组换位 · 点两个座位单独互换</span>${un ? `<button class="btn btn-dark btn-sm" data-act="seat-fill">安排未排座 ${un} 人</button>` : ''}<button class="btn btn-light btn-sm" data-act="seat-shuffle">随机打乱</button><button class="btn btn-light btn-sm" data-act="seat-undo" ${Cls.undo ? '' : 'disabled'}>撤销</button><button class="btn btn-light btn-sm" data-act="seat-print">打印座位表</button></div>`;
  }
  if (Cls.mode === 'pets') {
    return `<div class="subbar"><span class="legend">投喂 1 分 = 1 点成长 · Lv.4 / Lv.7 / Lv.10 进化</span><button class="btn btn-light btn-sm" data-act="pet-rules">玩法说明</button>${RO ? '<span class="legend">投屏只读 · 投喂在办公电脑上操作</span>' : ''}</div>`;
  }
  const touch = window.matchMedia && window.matchMedia('(max-width: 600px)').matches;
  return `<div class="subbar"><span class="legend">${RO ? '投屏只读 · 实时同步中' : (touch ? '点学生看档案 · 双指缩放 · 拖动空白处平移' : '点学生看档案 · Ctrl + 滚轮缩放 · 拖动空白处平移')}</span></div>`;
}

/* ---------- 视图缩放 ---------- */
function applyView() {
  const inner = $('#stageInner'); if (!inner) return;
  inner.style.transform = `translate(${Math.round(V.x)}px,${Math.round(V.y)}px) scale(${V.s})`;
}
function fitView() {
  const stage = $('#stage'); if (!stage) return;
  const L = layout();
  const k = Math.max(0.2, Math.min(stage.clientWidth / L.W, (stage.clientHeight - 70) / L.H) * 0.99);
  V.s = k;
  V.sw = stage.clientWidth; V.sh = stage.clientHeight;
  V.x = (stage.clientWidth - L.W * k) / 2;
  V.y = Math.max(0, (stage.clientHeight - 70 - L.H * k) / 2);
  V.init = true;
  applyView();
}
function zoomAt(f, cx, cy) {
  const stage = $('#stage'); if (!stage) return;
  const r = stage.getBoundingClientRect();
  const mx = (cx === undefined ? r.width / 2 : cx - r.left);
  const my = (cy === undefined ? r.height / 2 : cy - r.top);
  V.x = mx - (mx - V.x) * f; V.y = my - (my - V.y) * f;
  V.s = clamp(V.s * f, 0.25, 3);
  applyView();
}
function bindStage() {
  const stage = $('#stage'); if (!stage || stage.dataset.bound) return;
  stage.dataset.bound = '1';
  let drag = null;
  let pinch = null;
  let seatDrag = null;
  const pts = new Map();
  const clearSeatMarks = () => $$('.seat.drag-src, .seat.drop-on').forEach((el) => el.classList.remove('drag-src', 'drop-on'));
  const dropKeyAt = (x, y) => {
    const el = document.elementFromPoint(x, y);
    const seat = el && el.closest ? el.closest('.seat') : null;
    return seat ? seat.dataset.seat : null;
  };
  const showSeatHint = (sid, x, y) => {
    const key = dropKeyAt(x, y);
    if (seatDrag.hintKey === (key || '')) return;
    seatDrag.hintKey = key || '';
    $$('.seat.drop-on').forEach((el) => el.classList.remove('drop-on'));
    const plan = key ? groupDragPlan(sid, key) : null;
    if (!plan || plan.bad) return;
    const targets = new Set(plan.map.values());
    $$('.seat').forEach((el) => { if (targets.has(el.dataset.seat)) el.classList.add('drop-on'); });
  };
  stage.addEventListener('wheel', (e) => {
    if (!(e.ctrlKey || e.metaKey)) return;
    e.preventDefault();
    zoomAt(Math.exp(-e.deltaY * 0.0022), e.clientX, e.clientY);
  }, { passive: false });
  stage.addEventListener('pointerdown', (e) => {
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2) {
      const [a, b] = Array.from(pts.values());
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) };
      drag = null;
      seatDrag = null;
      clearSeatMarks();
      stage.classList.add('panning');
      closePop();
      return;
    }
    const seat = e.target.closest('.seat');
    if (seat) {
      // 排座模式：按住学生可以拖动整个小组
      if (Cls.mode === 'seat' && !RO && seat.dataset.sid) {
        seatDrag = { pid: e.pointerId, x0: e.clientX, y0: e.clientY, sid: seat.dataset.sid, active: false, hintKey: '' };
      }
      return;
    }
    if (e.target.closest('.teacher')) return;
    drag = { x: e.clientX, y: e.clientY, vx: V.x, vy: V.y };
    stage.classList.add('panning');
    closePop();
  });
  stage.addEventListener('pointermove', (e) => {
    if (pts.has(e.pointerId)) pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && pts.size >= 2) {
      const [a, b] = Array.from(pts.values());
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch.d > 0 && d > 0) zoomAt(d / pinch.d, (a.x + b.x) / 2, (a.y + b.y) / 2);
      pinch.d = d;
      UI.pinchEndAt = Date.now() + 350;
      return;
    }
    if (seatDrag && e.pointerId === seatDrag.pid) {
      if (!seatDrag.active) {
        if (Math.hypot(e.clientX - seatDrag.x0, e.clientY - seatDrag.y0) < 7) return;
        seatDrag.active = true;
        Cls.sel = null;
        try { stage.setPointerCapture(e.pointerId); } catch (err) { }
        groupSeatKeys(seatDrag.sid).forEach((k) => {
          const el = $(`.seat[data-seat="${k}"]`);
          if (el) el.classList.add('drag-src');
        });
        stage.classList.add('dragging');
      }
      showSeatHint(seatDrag.sid, e.clientX, e.clientY);
      return;
    }
    if (!drag) return;
    V.x = drag.vx + e.clientX - drag.x; V.y = drag.vy + e.clientY - drag.y;
    applyView();
  });
  const end = (e) => {
    if (e && e.pointerId != null) pts.delete(e.pointerId);
    if (pts.size < 2) pinch = null;
    if (seatDrag && (!e || e.pointerId == null || e.pointerId === seatDrag.pid)) {
      const d = seatDrag;
      seatDrag = null;
      clearSeatMarks();
      stage.classList.remove('dragging');
      if (d.active) {
        // 拖拽结束后浏览器还会补一次 click，别让它误选座位
        UI.seatDragEndAt = Date.now() + 350;
        const key = e && e.clientX != null ? dropKeyAt(e.clientX, e.clientY) : null;
        applyGroupDrag(d.sid, key);
        renderClass();
      }
    }
    drag = null;
    stage.classList.remove('panning');
  };
  stage.addEventListener('pointerup', end);
  stage.addEventListener('pointercancel', end);
}

/* =========================================================
   右侧概况栏
   ========================================================= */
function renderRail() {
  const rail = $('#rail');
  if (UI.page !== 'class') { rail.innerHTML = ''; return; }
  const total = S.students.length;
  const att = attToday();
  const leave = S.students.filter((s) => attOf(s.id) === 'leave').length;
  const absent = S.students.filter((s) => attOf(s.id) === 'absent').length;
  const late = S.students.filter((s) => attOf(s.id) === 'late').length;
  const present = Math.max(0, total - leave - absent);
  const boys = S.students.filter((s) => s.gender === 'M').length;
  const girls = S.students.filter((s) => s.gender === 'F').length;
  const bdays = birthdaySoon(7);
  const top = S.students.map((s) => ({ s, p: pointsOf(s.id) })).sort((a, b) => b.p - a.p).slice(0, 5);
  const todo = S.todos.filter((t) => !t.done);
  let h = '';
  h += `<div class="rail-sec"><div class="rail-k"><span>今天</span><span>${esc(S.settings.school)}</span></div><div class="rail-date">${new Date().getMonth() + 1} 月 ${new Date().getDate()} 日 ${weekdayCN()}</div><div class="muted" style="font-size:11.5px;margin-top:2px">第 ${weekNo()} 周 · ${esc(S.settings.className)}</div>
    <div class="trio"><div><b>${present}</b><span>在勤</span></div><div><b>${boys}</b><span>男生</span></div><div><b>${girls}</b><span>女生</span></div></div>
    <div class="attbar">${total ? `<i style="flex:${present - late};background:var(--green)"></i><i style="flex:${late};background:var(--blue)"></i><i style="flex:${leave};background:var(--amber)"></i><i style="flex:${absent};background:var(--red)"></i>` : ''}</div>
    <div class="att-note">${total ? `请假 ${leave} · 缺勤 ${absent} · 迟到 ${late}` : '还没有学生'}</div></div>`;
  h += `<div class="rail-sec"><div class="rail-k"><span>积分前五</span><button data-act="points-board">积分榜</button></div><div class="mini-list">` +
    (top.length ? top.map(({ s, p }, i) => `<button class="mini-item" data-act="student-view" data-sid="${s.id}">${avatar(s, 28)}<span class="grow">${i + 1}. ${esc(s.name)}</span><span class="pt ${p >= 0 ? 'up' : 'dn'}">${fmtPts(p)}</span></button>`).join('') : '<div class="att-note">暂无积分记录</div>') +
    `</div></div>`;
  const gw = groupWeekRanked(0, 'up');
  h += `<div class="rail-sec"><div class="rail-k"><span>本周小组加分</span><button data-act="group-board">周榜</button></div><div class="mini-list gw-mini-list">` +
    gw.rows.map((r) => `<button class="mini-item gw-mini" data-act="group-board" title="本周加分 ${fmtPts(r.up)} · 净积分 ${fmtPts(r.net)}">` +
      `<span class="gw-rank">${r.rank}</span><i class="gw-dot" style="background:${r.color}"></i><span class="grow">${esc(r.name)}</span><span class="pt up">${fmtPts(r.up)}</span></button>`).join('') +
    `</div></div>`;
  const hwRail = hwSorted().slice(0, 2).map((hw) => {
    const s = hwStats(hw);
    return `<button class="mini-item" data-act="hw-list" title="${esc(hw.title)} · 已交 ${s.submitted}/${s.total}">
      <span class="hw-rail-ic">${I.check}</span><span class="grow">${esc(hw.title)}</span>
      <span class="pt ${s.missing ? 'dn' : 'up'}">${s.missing ? '未交 ' + s.missing : s.rate + '%'}</span></button>`;
  }).join('');
  h += `<div class="rail-sec"><div class="rail-k"><span>作业</span><button data-act="hw-list">全部</button></div>` +
    ((S.homeworks || []).length ? `<div class="mini-list">${hwRail}</div>` : '<div class="att-note">还没有登记作业</div>') + `</div>`;
  h += `<div class="rail-sec"><div class="rail-k"><span>近 7 天生日</span><span>${bdays.length} 人</span></div>` +
    (bdays.length ? bdays.map(({ s, d }) => `<div class="bday-row">${avatar(s, 26)}<span class="nm">${esc(s.name)}</span><span class="d">${d === 0 ? '今天' : d + ' 天后'} · ${ageOf(s.birthday)} 岁</span>${RO ? '' : `<button class="btn btn-light btn-sm" data-act="birthday-wish" data-sid="${s.id}">祝福</button>`}</div>`).join('') : '<div class="att-note">近期没有同学生日</div>') +
    `</div>`;
  h += `<div class="rail-sec"><div class="rail-k"><span>待办</span><span>${todo.length} 件</span></div>` +
    S.todos.map((t) => RO
      ? `<div class="todo ${t.done ? 'done' : ''}"><input type="checkbox" disabled ${t.done ? 'checked' : ''}><span>${esc(t.text)}</span></div>`
      : `<div class="todo ${t.done ? 'done' : ''}"><input type="checkbox" data-act="todo-toggle" data-id="${t.id}" ${t.done ? 'checked' : ''}><span>${esc(t.text)}</span><button class="x" data-act="todo-del" data-id="${t.id}" title="删除">×</button></div>`).join('') +
    (RO ? '' : `<div class="todo-add"><input class="inp" id="todoNew" placeholder="添加一件要做的事" maxlength="60"><button class="btn btn-light btn-sm" data-act="todo-add">添加</button></div>`) + `</div>`;
  const note = SYNC.status === 'on'
    ? (RO ? '投屏只读 · 正在实时同步。<br>编辑请在办公电脑上进行。' : '正在实时同步到教室大屏。<br>数据保存在办公电脑上。')
    : SYNC.status === 'off' ? '同步连接中断，正在自动重连。<br>修改会先暂存在本机。'
      : SYNC.status === 'locked' ? '需要访问码才能显示教室数据。<br>请使用办公电脑上显示的完整地址。'
        : '数据只保存在这台电脑的浏览器里。<br>换电脑前请到设置里导出备份。';
  h += `<div class="rail-sec"><div class="att-note" style="line-height:1.7">${note}</div></div>`;
  rail.innerHTML = h;
}

/* =========================================================
   手机快评页：搜索姓名 → 点一下加分
   ========================================================= */
function renderQuick() {
  const page = $('.quick-page');
  const scrollTop = page ? page.scrollTop : 0;
  const ae = document.activeElement;
  const keepFocus = ae && ae.id === 'qSearch';
  const caret = keepFocus ? ae.selectionStart : null;
  const preset = currentPreset();
  const stats = todayPointStats();
  const list = quickFiltered();
  const total = S.students.length;
  const tone = { on: ['已同步', 'on'], off: ['重连中', 'off'], locked: ['需访问码', 'locked'], local: ['仅本机', ''] }[SYNC.status] || ['仅本机', ''];
  const chips = allReasons();
  const chipHtml = chips.map((x) => {
    const on = x.t === preset.t && +x.d === +preset.d;
    return `<button class="q-chip ${x.d > 0 ? 'plus' : 'minus'} ${on ? 'on' : ''}" data-act="q-preset" data-t="${esc(x.t)}" data-d="${x.d}">${esc(x.t)} <b>${fmtPts(x.d)}</b></button>`;
  }).join('');
  const groupHtml = `<button class="${UI.qGroup === 'all' ? 'on' : ''}" data-act="q-group" data-g="all">全部</button>` +
    GROUPS.map((g, i) => `<button class="${String(UI.qGroup) === String(i) ? 'on' : ''}" data-act="q-group" data-g="${i}"><i style="background:${g.color}"></i>${i + 1}组</button>`).join('');

  let h = `<div class="quick-page"><div class="q-inner">`;
  h += `<div class="q-head">
    <div><h1>快评</h1><div class="q-class">${esc(S.settings.className)} · ${esc(S.settings.teacherName)}</div></div>
    <div class="grow"></div>
    <span class="q-sync ${tone[1]}"><i></i>${tone[0]}</span>
    <button class="q-undo" id="qUndo" data-act="q-undo" ${UI.lastPoint ? '' : 'disabled'}>↩ 撤销</button>
  </div>`;
  h += `<div class="q-top">
    <div class="q-search"><span class="ic">${I.search}</span>
      <input id="qSearch" value="${esc(UI.q)}" placeholder="搜姓名 / 学号，选中理由直接加分" autocomplete="off" enterkeyhint="done" autocapitalize="off" spellcheck="false">
      <button class="q-clear" id="qClear" data-act="q-clear" aria-label="清空搜索" ${UI.q ? '' : 'hidden'}>${I.x}</button>
    </div>
    <div class="q-presets">${chipHtml}<button class="q-chip add" data-act="q-preset-new">＋ 自定义</button></div>
  </div>`;
  h += `<div class="q-meta">
    <span>今日 <b id="qToday">${fmtPts(stats.sum)}</b> 分</span><span class="sep">·</span>
    <span><b id="qTodayCount">${stats.count}</b> 人次</span><span class="sep">·</span>
    <span><b id="qCount">${list.length}</b> / ${total} 人</span>
    <span class="q-board-wrap"><button class="q-board-btn" data-act="group-board">${I.trophy}小组榜</button><button class="q-board-btn" data-act="points-board">积分榜</button><button class="q-board-btn" data-act="ai-open" data-back="quick">AI 批改</button></span>
  </div>`;
  h += `<div class="q-groups">${groupHtml}</div>`;
  if (!total) {
    h += `<div class="q-empty"><b>还没有学生</b>先导入名单，才能用手机加分。</div>`;
  } else {
    h += `<div class="q-grid" id="qGrid" ${list.length ? '' : 'hidden'}>` + list.map((s) => {
      const p = pointsOf(s.id);
      return `<div class="q-card" data-sid="${s.id}">
        <div class="q-who" data-act="q-profile" data-sid="${s.id}">
          ${avatar(s, 34, '#f2f2f0')}
          <div class="grow"><div class="q-name">${esc(s.name)}</div>
          <div class="q-sub"><i style="background:${groupColor(s.group)}"></i>${groupName(s.group)}${s.no ? ' · ' + esc(s.no) : ''}</div></div>
        </div>
        <div class="q-score ${p > 0 ? 'up' : p < 0 ? 'dn' : ''}">${fmtPts(p)}</div>
        <div class="q-acts">
          <button class="q-minus" data-act="q-score" data-sid="${s.id}" data-d="-1" data-r="需要改进" aria-label="给 ${esc(s.name)} 扣 1 分">−1</button>
          <button class="q-main ${preset.d < 0 ? 'neg' : ''}" data-act="q-score" data-sid="${s.id}" aria-label="给 ${esc(s.name)} ${esc(preset.t)} ${fmtPts(preset.d)}">${fmtPts(preset.d)}</button>
          <button class="q-more" data-act="q-more" data-sid="${s.id}" aria-label="自定义加减分">···</button>
        </div>
      </div>`;
    }).join('') + `</div>`;
    h += `<div class="q-empty" id="qEmpty" ${list.length ? 'hidden' : ''}><b>${UI.q ? '没有找到「' + esc(UI.q) + '」' : '这个小组还没有学生'}</b>${UI.q ? '换个名字或学号试试。' : ''}</div>`;
    h += `<div class="q-hint">选中上方的理由，点学生卡片上的分数就能记录 · 左边 −1 是快速提醒 · 点名字看档案</div>`;
  }
  h += `</div></div>`;
  $('#main').innerHTML = h;
  const np = $('.quick-page'); if (np) np.scrollTop = scrollTop;
  bindQuickSearch();
  if (keepFocus) {
    const el = $('#qSearch');
    if (el) { el.focus(); if (caret != null) el.setSelectionRange(caret, caret); }
  }
}

function bindQuickSearch() {
  const inp = $('#qSearch');
  if (!inp) return;
  inp.addEventListener('input', () => { UI.q = inp.value; syncQuickFilter(); });
  inp.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { inp.blur(); return; }
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const list = quickFiltered();
    if (list.length === 1) {
      inp.blur();
      quickScore(list[0].id, currentPreset().d, currentPreset().t, $(`.q-card[data-sid="${list[0].id}"] .q-main`));
    } else if (list.length > 1) {
      toast(`匹配到 ${list.length} 人，点卡片上的按钮加分`);
    } else {
      toast('没有找到这个学生');
    }
  });
}

function syncQuickFilter() {
  const list = quickFiltered();
  const ids = new Set(list.map((s) => s.id));
  $$('.q-card').forEach((c) => { c.hidden = !ids.has(c.dataset.sid); });
  const n = $('#qCount'); if (n) n.textContent = list.length;
  const grid = $('#qGrid'); if (grid) grid.hidden = list.length === 0;
  const empty = $('#qEmpty');
  if (empty) {
    empty.hidden = list.length > 0;
    empty.innerHTML = `<b>${UI.q ? '没有找到「' + esc(UI.q) + '」' : '这个小组还没有学生'}</b>${UI.q ? '换个名字或学号试试。' : ''}`;
  }
  const clr = $('#qClear'); if (clr) clr.hidden = !UI.q;
}

function updateQuickMeta() {
  const s = todayPointStats();
  const a = $('#qToday'); if (a) a.textContent = fmtPts(s.sum);
  const b = $('#qTodayCount'); if (b) b.textContent = s.count;
  const u = $('#qUndo'); if (u) u.disabled = !UI.lastPoint;
  const c = $('#qCount'); if (c) c.textContent = quickFiltered().length;
}

/* 在快评页加分：就地更新卡片，不整页重绘，避免手机端闪烁 */
function quickScore(sid, delta, reason, btn) {
  if (RO) { toast('投屏只读模式：编辑请在手机或办公电脑上操作'); return null; }
  const rec = addPoint(sid, delta, reason, true);
  const card = btn ? btn.closest('.q-card') : $(`.q-card[data-sid="${sid}"]`);
  const p = pointsOf(sid);
  if (card) {
    card.classList.remove('hit', 'neg');
    void card.offsetWidth;
    card.classList.add('hit');
    if (delta < 0) card.classList.add('neg');
    const sc = card.querySelector('.q-score');
    if (sc) { sc.textContent = fmtPts(p); sc.className = 'q-score ' + (p > 0 ? 'up' : p < 0 ? 'dn' : ''); }
    const r = (btn || card).getBoundingClientRect();
    floatAt(r, fmtPts(delta), delta > 0 ? 'var(--green)' : 'var(--red)');
  }
  updateQuickMeta();
  if (navigator.vibrate) { try { navigator.vibrate(10); } catch (e) { } }
  return rec;
}

/* =========================================================
   学生名单页
   ========================================================= */
function assignRollNos(silent) {
  const coll = new Intl.Collator('zh-Hans-CN-u-co-pinyin');
  const sorted = S.students.slice().sort((a, b) => coll.compare(String(a.name || ''), String(b.name || '')));
  sorted.forEach((s, i) => { s.rollNo = i + 1; });
  save();
  if (!silent) toast('已按姓名首字母编号');
}
/* 成绩班级的编号：只给还没有编号的学生按姓名拼音补号，已有编号保持不变 */
function assignRosterRollNos(cls, silent) {
  if (!cls) return;
  const coll = new Intl.Collator('zh-Hans-CN-u-co-pinyin');
  const used = new Set(cls.students.map((s) => +s.rollNo).filter((n) => n > 0));
  const todo = cls.students.filter((s) => !(+s.rollNo > 0))
    .sort((a, b) => coll.compare(String(a.name || ''), String(b.name || '')));
  let next = 1;
  todo.forEach((s) => {
    while (used.has(next)) next++;
    s.rollNo = next; used.add(next); s.updatedAt = Date.now();
  });
  cls.updatedAt = Date.now();
  if (!silent && todo.length) toast('已按姓名首字母补全编号');
}
function rollNoOf(s) {
  return s && s.rollNo ? String(s.rollNo).padStart(2, '0') : '';
}
function printRollSheet() {
  const list = S.students.slice().sort((a, b) => (+a.rollNo || 999) - (+b.rollNo || 999));
  const rows = list.map((s) => `<tr><td>${esc(rollNoOf(s) || '—')}</td><td>${esc(s.name)}</td><td>${esc(s.no || '')}</td><td>${esc(s.group || '')}</td></tr>`).join('');
  const w = window.open('', '_blank');
  if (!w) { toast('浏览器拦截了打印窗口'); return; }
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>班级编号表</title><style>
    body{font-family:"PingFang SC","Microsoft YaHei",sans-serif;padding:24px;color:#171717}
    h1{font-size:20px;text-align:center;margin:0 0 4px}p{text-align:center;color:#777;margin:0 0 16px;font-size:12px}
    table{width:100%;border-collapse:collapse;font-size:13px}th,td{padding:6px 8px;border-bottom:1px solid #ddd;text-align:left}
    @media print{body{padding:0}}</style></head><body>
    <h1>${esc(S.settings.className)} · 学生编号表</h1><p>按姓名首字母排序 · 答题卡上涂两位编号</p>
    <table><thead><tr><th>编号</th><th>姓名</th><th>学号</th><th>小组</th></tr></thead><tbody>${rows}</tbody></table></body></html>`);
  w.document.close();
  setTimeout(() => { try { w.print(); } catch (e) { } }, 300);
}
function renderStudents() {
  const q = UI.search.trim();
  const list = S.students.filter((s) => !q || s.name.includes(q) || (s.no && String(s.no).includes(q)) || (rollNoOf(s) && rollNoOf(s).includes(q)));
  let h = `<div class="main-scroll"><div class="page-head"><div><h1>学生名单</h1><div class="sub">共 ${S.students.length} 人 · ${seatedStudents().length} 人已排座</div></div><div class="grow"></div>
    <button class="btn btn-light" data-act="student-rollno">按姓名编号</button>
    <button class="btn btn-light" data-act="student-roll-print">打印编号表</button>
    <button class="btn btn-light" data-act="student-export">${I.down}导出名单</button>
    <button class="btn btn-light" data-act="goto-import">${I.up}导入</button>
    <button class="btn btn-dark" data-act="student-add">${I.plus}添加学生</button></div>`;
  h += `<div class="toolbar"><div class="search-inline">${I.search}<input id="stuSearch" placeholder="搜索姓名 / 编号 / 学号" value="${esc(q)}"></div><div class="grow"></div><span class="muted" style="font-size:12px">${list.length} 条结果</span></div>`;
  h += `<div class="table-wrap">`;
  if (!list.length) {
    h += `<div class="empty-state"><b>没有找到学生</b>${q ? '换个关键词试试，或者' : ''}<button class="btn btn-light btn-sm" data-act="student-add">添加学生</button></div>`;
  } else {
    h += `<table class="tbl"><thead><tr><th style="width:32%">学生</th><th>编号</th><th>性别</th><th>学号</th><th>小组</th><th>今日</th><th>积分</th><th style="text-align:right">操作</th></tr></thead><tbody>`;
    list.forEach((s) => {
      const seat = seatOf(s.id);
      h += `<tr><td><div class="who" data-act="student-view" data-sid="${s.id}" title="查看档案">${avatar(s, 30)}<div><b>${esc(s.name)}</b>${s.role ? `<div class="muted" style="font-size:11px">${esc(s.role)}</div>` : ''}</div></div></td>
        <td class="num">${esc(rollNoOf(s) || '—')}</td><td>${s.gender === 'F' ? '女' : '男'}</td><td class="num">${esc(s.no || '—')}</td><td>${groupTag(s.group)}</td><td>${statusTag(s)}${seat ? '' : ' <span class="tag amber">未排座</span>'}</td><td class="num">${pointsOf(s.id)}</td>
        <td><div class="act"><button data-act="student-view" data-sid="${s.id}" title="查看档案">档案</button><button data-act="plog-open" data-sid="${s.id}" title="加分明细">明细</button><button data-act="student-edit" data-sid="${s.id}" title="编辑">编辑</button><button data-act="student-del" data-sid="${s.id}" title="删除">${I.trash}</button></div></td></tr>`;
    });
    h += `</tbody></table>`;
  }
  h += `</div></div>`;
  $('#main').innerHTML = h;
  const inp = $('#stuSearch');
  if (inp) {
    let composing = false;
    let timer = null;
    const commit = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        UI.search = inp.value;
        renderStudents();
        const el = $('#stuSearch');
        if (el) {
          el.focus();
          try { el.setSelectionRange(el.value.length, el.value.length); } catch (e) { }
        }
      }, 90);
    };
    inp.addEventListener('compositionstart', () => { composing = true; clearTimeout(timer); });
    inp.addEventListener('compositionend', () => { composing = false; commit(); });
    inp.addEventListener('input', () => { if (!composing) commit(); });
  }
}

/* =========================================================
   设置页
   ========================================================= */
function renderSettings() {
  const st = S.settings;
  let h = `<div class="main-scroll"><div class="page-head"><div><h1>设置</h1><div class="sub">修改后会自动保存到本机</div></div></div><div class="settings">`;
  h += `<div class="panel"><div class="panel-title">班级信息</div><div class="panel-sub">显示在教室黑板、智慧屏和投屏标题上</div>
    <div class="form-grid">
      <div class="field"><label>班级名称</label><input class="inp" data-chg="className" value="${esc(st.className)}"></div>
      <div class="field"><label>学校</label><input class="inp" data-chg="school" value="${esc(st.school)}"></div>
      <div class="field"><label>班主任称呼</label><input class="inp" data-chg="teacherName" value="${esc(st.teacherName)}"></div>
      <div class="field"><label>任教学科</label><input class="inp" data-chg="subject" value="${esc(st.subject)}"></div>
      <div class="field"><label>老师形象</label><select class="sel" data-chg="teacherGender"><option value="F" ${st.teacherGender === 'F' ? 'selected' : ''}>女老师</option><option value="M" ${st.teacherGender === 'M' ? 'selected' : ''}>男老师</option></select></div>
      <div class="field"><label>开学日期（第几周）</label><input class="inp" type="date" data-chg="termStart" value="${esc(st.termStart)}"></div>
      <div class="field"><label>考试名称</label><input class="inp" data-chg="examName" value="${esc(st.examName)}"></div>
      <div class="field"><label>考试日期（智慧屏倒计时）</label><input class="inp" type="date" data-chg="examDate" value="${esc(st.examDate)}"></div>
    </div></div>`;
  h += `<div class="panel"><div class="panel-title">教室视角</div><div class="panel-sub">学生视角：讲台在上方，像坐在教室后排看讲台；老师视角：讲台在下方，学生面朝你，左右也会镜像。只影响这台设备，手机和白板可以各用各的。</div>
    <div class="seg"><button class="${!teacherView ? 'on' : ''}" data-act="view-set" data-v="student">${I.eye}学生视角</button><button class="${teacherView ? 'on' : ''}" data-act="view-set" data-v="teacher">${I.eye}老师视角</button></div></div>`;
  h += `<div class="panel"><div class="panel-row" style="align-items:flex-start">
    <div class="grow"><div class="panel-title">班级公示栏（黑板）</div><div class="panel-sub">每天在黑板上公示早读优秀、好人好事、迟到和违规提醒；只显示当天的内容，第二天自动换新</div></div>
    <button class="btn btn-dark" data-act="board-open">编辑公示内容</button>
  </div>
    <div class="board-preview">${BOARD_CATS.map((cat) => `<span class="board-preview-item"><span class="tag ${cat.tone}">${cat.label}</span><b>${boardToday(cat.key).length}</b> 条</span>`).join('')}</div></div>`;
  const hwList = hwSorted();
  const hwCur = hwList[0];
  const hwS = hwCur ? hwStats(hwCur) : null;
  h += `<div class="panel"><div class="panel-row" style="align-items:flex-start">
    <div class="grow"><div class="panel-title">作业登记</div><div class="panel-sub">每份作业一张登记表：教室里点学生切换「已交 → 优秀 → 需订正 → 未交」，自动统计未交名单和完成率</div></div>
    <button class="btn btn-light" data-act="hw-list">全部作业</button>
    ${RO ? '' : '<button class="btn btn-dark" data-act="hw-new">新建作业</button>'}
  </div>
    <div class="board-preview"><span class="board-preview-item">共 <b>${hwList.length}</b> 份</span>${hwS ? `<span class="board-preview-item">最近：<b>${esc(hwCur.title)}</b></span><span class="board-preview-item">已交 <b>${hwS.submitted}/${hwS.total}</b></span><span class="board-preview-item">未交 <b>${hwS.missing}</b></span>` : '<span class="board-preview-item">还没有作业</span>'}</div></div>`;
  const tt = st.timetable || defaultTimetable();
  const ttMine = Object.keys((tt.mine && tt.mine.cells) || {}).length;
  const ttKlass = Object.keys((tt.klass && tt.klass.cells) || {}).length;
  h += `<div class="panel"><div class="panel-row" style="align-items:flex-start">
    <div class="grow"><div class="panel-title">课程表（我的 / 班级）</div><div class="panel-sub">周课表，手机底部「课表」随时查看；支持从 Excel 粘贴、CSV 导入，也可以逐格填写</div></div>
    <button class="btn btn-light" data-act="tt-import">${I.up}导入课表</button>
    <button class="btn btn-dark" data-act="nav" data-page="timetable">打开课表</button>
  </div>
    <div class="board-preview"><span class="board-preview-item"><span class="tag blue">我的课表</span><b>${ttMine}</b> 格</span><span class="board-preview-item"><span class="tag pink">班级课表</span><b>${ttKlass}</b> 格</span><span class="board-preview-item">共 <b>${(tt.periods || []).length}</b> 节 · ${tt.days || 5} 天</span></div></div>`;
  const schedule = st.schedule || [];
  h += `<div class="panel"><div class="panel-row" style="align-items:flex-start">
    <div class="grow"><div class="panel-title">今日课程表（智慧屏）</div><div class="panel-sub">智慧屏会显示「正在上 / 下一节」；可以增删节次，修改时间和科目（最多 10 节）</div></div>
    <button class="btn btn-light" data-act="sched-add">${I.plus}添加一节</button>
  </div>
    <div class="sched">
      <div class="sched-head"><span>节次</span><span>时间段</span><span>科目</span><span></span></div>
      ${schedule.map((x, i) => `<div class="sched-row">
        <span class="sched-no">${i + 1}</span>
        <div class="sched-time">
          <input class="inp" type="time" data-sch="${i}" data-field="start" value="${esc(x.start)}" aria-label="第 ${i + 1} 节开始时间">
          <span class="sched-dash">—</span>
          <input class="inp" type="time" data-sch="${i}" data-field="end" value="${esc(x.end)}" aria-label="第 ${i + 1} 节结束时间">
        </div>
        <input class="inp" data-sch="${i}" data-field="name" value="${esc(x.name)}" maxlength="12" placeholder="科目名称" aria-label="第 ${i + 1} 节科目">
        <button class="sched-x" data-act="sched-del" data-i="${i}" title="删除第 ${i + 1} 节">${I.x}</button>
      </div>`).join('') || `<div class="sched-empty">还没有课程，点下面「添加一节」开始排课。</div>`}
    </div>
    <div class="panel-row" style="margin-top:12px">
      <span class="muted" style="font-size:12px">共 ${schedule.length} 节 · 智慧屏显示正在上 / 下一节</span>
    </div></div>`;
  h += `<div class="panel"><div class="panel-title">教室布局</div><div class="panel-sub">改完后按原来的顺序重新排座，多出来的同学会回到待排座状态</div>
    <div class="form-grid">
      <div class="field"><label>排数（前后）</label><select class="sel" data-chg="rows">${[3, 4, 5, 6, 7, 8, 9, 10].map((n) => `<option value="${n}" ${+st.rows === n ? 'selected' : ''}>${n} 排</option>`).join('')}</select></div>
      <div class="field"><label>每组人数（左右）</label><select class="sel" data-chg="pairs">${[2, 3, 4, 5, 6, 7].map((n) => `<option value="${n}" ${+st.pairs === n ? 'selected' : ''}>${n} 对同桌 · 每排 ${n * 2} 人</option>`).join('')}</select></div>
    </div></div>`;
  h += `<div class="panel"><div class="panel-row" style="align-items:flex-start">
    <div class="grow"><div class="panel-title">成绩与 AI 改卷</div><div class="panel-sub">先有标准答案（手录或从参考答案创建），再扫描/拍照学生答题卡交给 AI 批改；分数进入学生个人成绩档案</div></div>
    <button class="btn btn-dark" data-act="nav" data-page="exams">成绩 / AI 改卷</button>
  </div></div>`;
  h += `<div id="aiSettingsPanel">${aiSettingsPanelHtml()}</div>`;
  h += `<div class="panel"><div class="panel-title">数据与备份</div><div class="panel-sub">数据保存在办公电脑（未开同步时保存在当前浏览器）。换电脑、清理浏览器数据前请先导出备份</div>
    <div class="panel-row"><button class="btn btn-light" data-act="data-export">${I.down}导出备份（JSON）</button><button class="btn btn-light" data-act="data-import">${I.up}从备份恢复</button><div class="grow"></div><button class="btn btn-light" data-act="demo-load">载入示例班级</button><button class="btn btn-red" data-act="data-clear">清空全部数据</button></div></div>`;
  h += `<div class="panel"><div class="panel-title">教室同步（电脑 / 手机 ↔ 希沃白板）</div><div class="panel-sub">电脑上双击「启动班级工作台.bat」；手机连同一个 Wi-Fi，用 Safari 打开手机地址后「添加到主屏幕」，就能像 App 一样搜索学生加分</div>
    <div class="sync-box ${SYNC.status}"><i class="dot"></i><span class="grow">${syncStatusText()}</span>${SYNC.on ? `<button class="btn btn-light btn-sm" data-act="copy-view-url">复制希沃白板地址</button>` : `<button class="btn btn-light btn-sm" data-act="sync-retry">重新连接</button>`}</div>
    ${SYNC.on ? `<div class="panel-row" style="margin-top:10px;flex-wrap:wrap"><button class="btn btn-light btn-sm" data-act="copy-phone-url">复制手机加分地址</button><span class="muted" style="font-size:11.5px">手机与电脑须在同一 Wi-Fi；首次会弹 Windows 防火墙，请勾选“专用网络”</span></div>` : ''}
    <div class="hint" style="margin-top:10px;line-height:1.7">办公电脑编辑地址：<b>http://localhost:8787</b> · 手机用启动窗口里显示的「手机加分」地址 · 希沃白板用带 <code>?view=1</code> 的只读地址。<br>默认只开放在局域网内，并带访问码；数据文件在项目的 <code>data/</code> 目录，每天自动备份。</div></div>`;
  h += `<div class="panel"><div class="panel-title">使用提示</div><div class="about-list">
    <b>手机</b>：手机和电脑连同一个 Wi-Fi，用 Safari 打开「手机加分」地址，再「分享 → 添加到主屏幕」；快评页搜姓名，选中理由后点学生卡片上的 +1 就能加分，可随时撤销。<br>
    <b>日常</b>：点学生看档案，悬停会回头；空格点一下可以添加学生。<br>
    <b>考勤</b>：点学生依次切换 出勤 → 请假 → 缺勤 → 迟到。<br>
    <b>作业</b>：底栏「作业」新建一份，点学生依次切换 已交 → 优秀 → 需订正 → 未交；底栏可看未交名单、全部已交、导出 CSV。<br>
    <b>档案</b>：点学生打开档案，可以记录两位家长联系人、住宿、家庭情况、健康和学习情况；「编辑资料」里补充。<br>
    <b>成长记录</b>：档案抽屉下面选类型（表扬 / 谈话 / 家访 / 获奖 / 其他），写一条记录并标日期；可以逐条删除。<br>
    <b>点评</b>：点学生选加分/扣分理由（支持 0.5 分），分数会飘出来。<br>
    <b>小组周榜</b>：点评模式底部点「小组周榜」，按自然周统计每个小组的加分、扣分和净积分；右侧栏也会显示本周小组排名，可以按名次让小组长选位置。<br>
    <b>视角</b>：右上角「学生视角 / 老师视角」随时切换；老师视角讲台在下方、学生面朝你，左右也会镜像。白板和电脑可以各用各的。<br>
    <b>排座</b>：按住学生拖动可整组换位，点两个座位可单独互换；每次拖动都能「撤销」。<br>
    <b>明细</b>：学生档案、积分榜或名单里点「明细」，可以看每个学生的完整加分和扣分记录，并能导出 CSV；每条记录右侧可删除，删除后 6 秒内可撤销。<br>
    <b>课表</b>：桌面左侧 / 手机底部进入「课表」，切换我的课表和班级课表；支持从 Excel 粘贴、CSV 导入或逐格填写，当前节次和下一节会自动高亮。<br>
    <b>公示栏</b>：点教室黑板（或到设置里）编辑今天的早读优秀、好人好事、迟到和违规提醒。<br>
    <b>排座</b>：点两个座位互换；也可以随机打乱、撤销、打印座位表。<br>
    <b>宠物</b>：在「宠物」里领养小动物或植物，用可用积分投喂，Lv.4 / Lv.7 / Lv.10 自动进化。<br>
    <b>课程</b>：今日课程表可以增删节次、改时间和科目，智慧屏会显示正在上 / 下一节。<br>
    <b>投屏</b>：右上角全屏；Ctrl + 滚轮缩放；拖动空白处平移。<br>
    <b>备份</b>：建议每周导出一次 JSON 备份。</div></div>`;
  h += `<div class="panel"><div class="panel-title">关于</div><div class="about-list">班级工作台 v0.21.0 · 单文件本地应用，不联网也能用。<br>手机加分和课表支持“添加到主屏幕”，像 App 一样打开；学生信息、作业、成绩、考勤、积分、宠物、课表全部只存在你这台电脑上，手机与电脑之间也只在校内局域网传输。当前主线是成绩、答题卡和 AI 改卷：成绩页支持多个成绩班，其他班的名单只用于阅卷和导出，不会进入教室、小组或积分；考试页可以打印通用答题卡，学生每页涂两位学号；扫描阅卷支持手机扫码直连，扫完在手机写入成绩；OMR 服务会自动启动；AI 批改支持“复制提示词”和“API 直连”；API Key 只保存在办公电脑的 <code>data/ai-config.json</code>，不会同步给手机和白板。题库/组卷已移除；手机默认进入教室页，避免误触快评加分。</div></div>`;
  h += `</div></div>`;
  $('#main').innerHTML = h;
  bindAISettingsPanel();
  if (!AI_CFG.checked && !AI_CFG.loading) refreshAIStatus();
}

/* =========================================================
   周课程表：我的课表 / 班级课表
   ========================================================= */
function addDays(date, n) { const d = new Date(date); d.setDate(d.getDate() + n); return d; }
function mondayOf(date) { const d = startOfDay(date); return addDays(d, -((d.getDay() + 6) % 7)); }
function fmtMD(date) { return (date.getMonth() + 1) + '/' + pad2(date.getDate()); }
function minsOf(hhmm) { const m = /^(\d{1,2}):(\d{2})/.exec(String(hhmm || '')); return m ? (+m[1]) * 60 + (+m[2]) : 0; }
function ttDayIndex(date) { return (date.getDay() + 6) % 7; }
function weekNoAt(date) {
  const st = parseDate(S.settings.termStart); if (!st) return 1;
  return Math.max(1, Math.floor(dayDiff(date, st) / 7) + 1);
}
function ttViewName(view) { return view === 'klass' ? '班级课表' : '我的课表'; }
function ttTone(subject) { return 'tone-' + (hash(subject || '') % 6); }
function ttNowInfo(tt) {
  const now = new Date();
  const day = ttDayIndex(now);
  const mins = now.getHours() * 60 + now.getMinutes();
  let cur = -1, next = -1;
  (tt.periods || []).forEach((p, i) => {
    const s = minsOf(p.start), e = minsOf(p.end);
    if (mins >= s && mins < e) cur = i;
    if (next < 0 && mins < s) next = i;
  });
  return { day, cur, next, mins };
}
function ttWeekStart() { return addDays(mondayOf(new Date()), (UI.ttWeekOffset || 0) * 7); }
function ttTodayCol(tt) {
  const i = ttDayIndex(new Date());
  return (UI.ttWeekOffset || 0) === 0 && i < (tt.days || 5) ? i : -1;
}
function ttCell(tt, view, day, p) {
  const cells = tt[view] && tt[view].cells ? tt[view].cells : {};
  return cells[day + '-' + p] || null;
}
function ttLessonCount(tt, view, day) {
  let n = 0;
  (tt.periods || []).forEach((p, i) => { if (ttCell(tt, view, day, i)) n++; });
  return n;
}
function ttWeekCount(tt, view) {
  let n = 0;
  for (let d = 0; d < (tt.days || 5); d++) n += ttLessonCount(tt, view, d);
  return n;
}
function ttNextLesson(tt, view, day, afterMins) {
  for (let i = 0; i < (tt.periods || []).length; i++) {
    if (minsOf(tt.periods[i].start) > afterMins && ttCell(tt, view, day, i)) return i;
  }
  return -1;
}
function ttTableHtml(tt, view, opts) {
  const cells = tt[view] && tt[view].cells ? tt[view].cells : {};
  const periods = tt.periods || [];
  const days = tt.days || 5;
  const now = ttNowInfo(tt);
  const todayCol = ttTodayCol(tt);
  const start = ttWeekStart();
  const dates = Array.from({ length: days }, (_, i) => addDays(start, i));
  const compact = !!(opts && opts.compact);
  const head = `<tr><th class="tt-time-col"></th>${dates.map((d, i) => `<th class="${i === todayCol ? 'today' : ''}"><span>${TT_DAYS[i]}</span><em>${fmtMD(d)}${i === todayCol ? ' · 今天' : ''}</em></th>`).join('')}</tr>`;
  const body = periods.map((p, pi) => {
    const isNowRow = pi === now.cur && todayCol >= 0;
    return `<tr><td class="tt-time ${isNowRow ? 'now' : ''}"><b>第${pi + 1}节</b><span>${esc(p.start)}</span></td>` +
      dates.map((d, di) => {
        const c = cells[di + '-' + pi];
        const isNow = di === todayCol && pi === now.cur;
        const cls = c ? 'has ' + ttTone(c.subject) : 'empty';
        return `<td><button class="tt-cell ${cls}${isNow ? ' now' : ''}" data-act="tt-cell" data-day="${di}" data-p="${pi}" ${RO ? 'disabled' : ''} title="${esc(c ? (c.subject || '') + (c.detail ? ' · ' + c.detail : '') : '点此填写')}">` +
          (c ? `<b>${esc(c.subject || '课程')}</b><span>${esc(c.detail || '')}</span>` : '<b class="tt-none">—</b>') + '</button></td>';
      }).join('') + '</tr>';
  }).join('');
  return `<div class="tt-table-wrap${compact ? ' compact' : ''}"><table class="tt-table"><thead>${head}</thead><tbody>${body}</tbody></table></div>`;
}
function ttDayViewHtml(tt, view, selectedDay) {
  const periods = tt.periods || [];
  const todayIdx = ttDayIndex(new Date());
  const isToday = (UI.ttWeekOffset || 0) === 0 && selectedDay === todayIdx;
  const now = ttNowInfo(tt);
  const start = ttWeekStart();
  const date = addDays(start, selectedDay);
  const nowCell = isToday && now.cur >= 0 ? ttCell(tt, view, selectedDay, now.cur) : null;
  const nextIdx = isToday ? ttNextLesson(tt, view, selectedDay, now.mins) : -1;
  const nextCell = nextIdx >= 0 ? ttCell(tt, view, selectedDay, nextIdx) : null;
  const count = ttLessonCount(tt, view, selectedDay);
  const listHtml = periods.map((p, i) => {
    const c = ttCell(tt, view, selectedDay, i);
    const isNow = isToday && count > 0 && i === now.cur;
    const tone = c ? ttTone(c.subject) : '';
    return `<button class="tt-prow ${c ? 'has ' + tone : 'empty'}${isNow ? ' now' : ''}" data-act="tt-cell" data-day="${selectedDay}" data-p="${i}" ${RO ? 'disabled' : ''}>
      <span class="t"><b>第${i + 1}节</b>${esc(p.start)}</span>
      <span class="bar"></span>
      <span class="main"><b>${c ? esc(c.subject || '课程') : '空课'}</b><small>${c ? esc(c.detail || '') : '可备课 / 批改作业'}</small></span>
      ${isNow ? '<span class="tag">现在</span>' : ''}
    </button>`;
  }).join('');
  if (!count) {
    if (ttWeekCount(tt, view) === 0) {
      return `<div class="tt-m-sec"><b>点任意节次开始填写</b><span>0 节</span></div><div class="tt-m-list">${listHtml}</div>`;
    }
    return `<div class="tt-now-card empty"><span class="badge">${isToday ? '今天' : TT_DAYS[selectedDay]}</span><div class="k">${isToday ? '今天还没有课' : fmtMD(date)}</div><h4>${isToday ? '还没有课程' : '这一天没有课'}</h4><p>点任意节次手动填写，或点右上「导入」。</p></div>
      <div class="tt-m-sec"><b>点任意节次开始填写</b><span>0 节</span></div>
      <div class="tt-m-list">${listHtml}</div>`;
  }
  let h = '';
  if (isToday) {
    if (now.cur >= 0) {
      const p = periods[now.cur];
      const pct = clamp(((now.mins - minsOf(p.start)) / Math.max(1, minsOf(p.end) - minsOf(p.start))) * 100, 0, 100);
      h += `<div class="tt-now-card ${nowCell ? '' : 'empty'}">
        <span class="badge">现在</span>
        <div class="k"><b>第${now.cur + 1}节</b>${esc(p.start)} – ${esc(p.end)}</div>
        <h4>${nowCell ? esc(nowCell.subject || '课程') : '这节课没课'}</h4>
        <p>${nowCell ? esc(nowCell.detail || '') : '可以备课、批改作业，或提前去下一节教室'}</p>
        ${nowCell ? `<div class="bar"><i style="width:${pct.toFixed(1)}%"></i></div>` : ''}
      </div>`;
    } else {
      h += `<div class="tt-now-card empty"><span class="badge">现在</span><div class="k">${now.next >= 0 ? '课间休息' : '今天课程已结束'}</div><h4>${now.next >= 0 ? '准备下一节' : '辛苦了'}</h4><p>${now.next >= 0 ? '下一节 ' + esc(periods[now.next].start) + ' 开始' : '今天的课表已经走完'}</p></div>`;
    }
    if (nextIdx >= 0 && nextCell) {
      h += `<div class="tt-next-card"><div class="t">第${nextIdx + 1}节<span>${esc(periods[nextIdx].start)}</span></div><div class="what"><b>${esc(nextCell.subject || '课程')}</b><small>${esc(nextCell.detail || '')}</small></div><span class="tag">下一节</span></div>`;
    }
  } else {
    h += `<div class="tt-day-sum"><span>${TT_DAYS[selectedDay]} · ${fmtMD(date)}</span><b>${count} 节课</b></div>`;
  }
  h += `<div class="tt-m-sec"><b>${isToday ? '今天的课' : TT_DAYS[selectedDay] + '的课'}</b><span>${count} 节</span></div>`;
  h += `<div class="tt-m-list">${listHtml}</div>`;
  return h;
}
function renderTimetable() {
  const tt = S.settings.timetable || defaultTimetable();
  const view = UI.ttView === 'klass' ? 'klass' : 'mine';
  const days = tt.days || 5;
  const periods = tt.periods || [];
  const todayIdx = ttDayIndex(new Date());
  const selectedDay = clamp(UI.ttDay == null ? (todayIdx < days ? todayIdx : 0) : +UI.ttDay, 0, days - 1);
  const start = ttWeekStart();
  const todayCol = ttTodayCol(tt);
  const realToday = todayIdx < days ? todayIdx : -1;
  const now = ttNowInfo(tt);
  const nowCell = realToday >= 0 && now.cur >= 0 ? ttCell(tt, view, realToday, now.cur) : null;
  const nextIdx = realToday >= 0 ? ttNextLesson(tt, view, realToday, now.mins) : -1;
  const nextCell = nextIdx >= 0 ? ttCell(tt, view, realToday, nextIdx) : null;
  const todayCount = realToday >= 0 ? ttLessonCount(tt, view, realToday) : 0;
  const weekCount = ttWeekCount(tt, view);
  const totalCells = Object.keys((tt[view] && tt[view].cells) || {}).length;
  const nowLabel = nowCell ? `${nowCell.subject || '课程'}${nowCell.detail ? ' · ' + nowCell.detail : ''}` : (realToday < 0 ? '今天休息' : now.cur >= 0 ? '这节课没课' : '现在没课');
  const nextLabel = nextCell ? `${periods[nextIdx].start} ${nextCell.subject || '课程'}${nextCell.detail ? ' · ' + nextCell.detail : ''}` : (realToday < 0 ? '今天休息' : '今天没有课了');
  const dates = Array.from({ length: days }, (_, i) => addDays(start, i));
  const seg = `<div class="seg">${[['mine', '我的课表'], ['klass', '班级课表']].map(([k, l]) => `<button class="${view === k ? 'on' : ''}" data-act="tt-view" data-view="${k}">${l}</button>`).join('')}</div>`;
  const guide = totalCells ? '' : `<div class="tt-guide"><div><b>还没有课程表</b><span>可以从 Excel 粘贴导入，也可以点任意格子手动填写。</span></div><div class="panel-row">${RO ? '' : `<button class="btn btn-dark btn-sm" data-act="tt-import">${I.up}导入课表</button><button class="btn btn-light btn-sm" data-act="tt-settings">编辑节次</button>`}</div></div>`;
  const syncTone = { on: ['已同步', 'on'], off: ['重连中', 'off'], locked: ['需访问码', 'locked'], local: ['仅本机', ''] }[SYNC.status] || ['仅本机', ''];
  const mobileGuide = totalCells ? '' : `<div class="tt-m-guide"><b>还没有课程表</b><span>点右上「导入」从 Excel 粘贴，或点任意节次手动填写。</span></div>`;
  const desktop = `<div class="tt-desk">
    <div class="page-head"><div><h1>课程表</h1><div class="sub">第 ${weekNoAt(start)} 周 · ${fmtMD(start)} – ${fmtMD(addDays(start, days - 1))}</div></div><div class="grow"></div>
      ${RO ? '' : `<button class="btn btn-light" data-act="tt-import">${I.up}导入课表</button><button class="btn btn-light" data-act="tt-settings">${I.edit}编辑节次</button>`}
    </div>
    <div class="tt-seg-row">${seg}<span class="muted">两套课表共用同一套作息时间；切换只换内容</span></div>
    <div class="tt-summary">
      <div class="tt-sum-card"><span>今天</span><b>${realToday >= 0 ? todayCount + ' 节' : '休息'}</b></div>
      <div class="tt-sum-card hot"><span>现在${now.cur >= 0 ? ' · 第 ' + (now.cur + 1) + ' 节' : ''}</span><b>${esc(nowLabel)}</b></div>
      <div class="tt-sum-card next"><span>下一节</span><b>${esc(nextLabel)}</b></div>
      <div class="tt-sum-card"><span>本周</span><b>${weekCount} 节</b></div>
    </div>
    <div class="tt-weekbar"><button class="nav" data-act="tt-week" data-d="-1" aria-label="上一周">‹</button><span class="wk">第 ${weekNoAt(start)} 周 <span>${fmtMD(start)} – ${fmtMD(addDays(start, days - 1))}</span></span><button class="nav" data-act="tt-week" data-d="1" aria-label="下一周">›</button><button class="today" data-act="tt-today">回到今天</button></div>
    ${guide}
    ${ttTableHtml(tt, view)}
    <div class="tt-hint"><span>点任意格子修改</span><span>科目 / 班级 / 老师都会保存在本机</span><span>手机打开底部「课表」随时查看</span></div>
  </div>`;
  const mobile = `<div class="tt-mobile">
    <div class="tt-m-head"><div><h1>课程表</h1><div class="sub">第 ${weekNoAt(start)} 周 · ${esc(S.settings.className)}</div></div><div class="grow"></div>
      <span class="q-sync ${syncTone[1]}"><i></i>${syncTone[0]}</span>
      ${RO ? '' : `<button class="btn btn-light" data-act="tt-import">${I.up}导入</button>`}
    </div>
    <div class="tt-m-seg">${[['mine', '我的课表'], ['klass', '班级课表']].map(([k, l]) => `<button class="${view === k ? 'on' : ''}" data-act="tt-view" data-view="${k}">${l}</button>`).join('')}</div>
    <div class="tt-days" style="grid-template-columns:repeat(${days},1fr)">${dates.map((d, i) => `<button class="tt-day ${i === selectedDay ? 'on' : ''} ${i === todayCol ? 'today' : ''}" data-act="tt-day" data-d="${i}"><span>${TT_DAYS[i]}</span><b>${d.getDate()}</b></button>`).join('')}</div>
    <div class="tt-m-modes"><button class="${UI.ttMobileMode === 'day' ? 'on' : ''}" data-act="tt-mmode" data-mode="day">单日</button><button class="${UI.ttMobileMode === 'week' ? 'on' : ''}" data-act="tt-mmode" data-mode="week">整周</button><button class="tt-m-today" data-act="tt-today">回到今天</button></div>
    ${mobileGuide}
    ${UI.ttMobileMode === 'week' ? `<div class="tt-m-week">${ttTableHtml(tt, view, { compact: true })}</div>` : ttDayViewHtml(tt, view, selectedDay)}
  </div>`;
  $('#main').innerHTML = `<div class="tt-page">${desktop}${mobile}</div>`;
  if (UI.ttMobileMode === 'week' && UI.ttScrollToToday) {
    UI.ttScrollToToday = false;
    setTimeout(() => {
      const wrap = document.querySelector('.tt-m-week');
      const th = wrap ? wrap.querySelector('th.today') : null;
      if (wrap && th) {
        const wr = wrap.getBoundingClientRect(), tr = th.getBoundingClientRect();
        const target = wrap.scrollLeft + (tr.left - wr.left) - (wrap.clientWidth - tr.width) / 2;
        wrap.scrollLeft = clamp(target, 0, wrap.scrollWidth - wrap.clientWidth);
      }
    }, 40);
  }
  closePop();
}

/* ---------- 导入课程表 ---------- */
function splitTableLine(line, delim) {
  const out = [];
  let cur = '', quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"') {
        if (line[i + 1] === '"') { cur += '"'; i++; }
        else quoted = false;
      } else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === delim) { out.push(cur); cur = ''; }
    else cur += ch;
  }
  out.push(cur);
  return out;
}
function parseTimetableCell(text) {
  const s = String(text == null ? '' : text).replace(/\r/g, '').trim();
  if (!s || /^[-—–]+$/.test(s) || /^(空课|无|休息|午休|午睡)$/.test(s)) return null;
  const parts = s.split(/\n+/).map((x) => x.trim()).filter(Boolean);
  let subject = parts[0] || '';
  let detail = parts.slice(1).join(' · ');
  const m = /^(\S+)\s+(.+)$/.exec(subject);
  if (m) {
    subject = m[1];
    detail = [m[2], detail].filter(Boolean).join(' · ');
  }
  subject = subject.slice(0, 16);
  detail = detail.slice(0, 30);
  if (!subject && !detail) return null;
  return { subject, detail };
}
function parseTimetableText(text) {
  const raw = String(text || '').replace(/^﻿/, '').replace(/\r\n?/g, '\n').trim();
  if (!raw) return { error: '先把课程表粘贴进来' };
  const lines = raw.split('\n').filter((line) => line.trim() !== '');
  if (!lines.length) return { error: '没有读到内容' };
  const sample = lines.slice(0, 8).join('\n');
  const delim = sample.includes('\t') ? '\t' : (sample.includes(';') && !sample.includes(',') ? ';' : ',');
  const rows = lines.map((line) => splitTableLine(line, delim));
  const dayMap = { '一': 0, '二': 1, '三': 2, '四': 3, '五': 4, '六': 5, '日': 6, '天': 6 };
  const dayIndex = (cell) => {
    const s = String(cell == null ? '' : cell).trim();
    const m = /^(?:星期|周|礼拜)?\s*([一二三四五六日天])(?:\s|\(|（|$)/.exec(s);
    return m ? dayMap[m[1]] : -1;
  };
  let headerRow = -1;
  let dayCols = [];
  for (let r = 0; r < Math.min(rows.length, 10); r++) {
    const found = rows[r].map((cell, c) => ({ day: dayIndex(cell), c })).filter((o) => o.day >= 0);
    if (found.length >= 2) { headerRow = r; dayCols = found; break; }
  }
  if (headerRow < 0) return { error: '没有找到“星期一 / 周二”这样的表头，请把包含星期的那一行也复制进来' };
  const uniq = [];
  const seen = new Set();
  dayCols.sort((a, b) => a.day - b.day).forEach((o) => {
    if (seen.has(o.day)) return;
    seen.add(o.day);
    uniq.push(o);
  });
  const days = uniq.length;
  const firstDayCol = uniq[0].c;
  const periods = [];
  const cells = {};
  let pIndex = 0;
  for (let r = headerRow + 1; r < rows.length; r++) {
    const row = rows[r];
    if (!row.some((c) => String(c == null ? '' : c).trim())) continue;
    if (row.filter((c) => dayIndex(c) >= 0).length >= 2) continue; // 重复表头
    const first = firstDayCol > 0 ? row.slice(0, firstDayCol).join(' ') : '';
    if (dayIndex(first) >= 0) continue;
    if (periods.length >= 10) break;
    let start = '', end = '';
    const tm = first.match(/(\d{1,2}:\d{2})\s*[-–—~至到]\s*(\d{1,2}:\d{2})/);
    if (tm) { start = normTime(tm[1], ''); end = normTime(tm[2], ''); }
    if (!start) {
      const slot = SCHEDULE_SLOTS[pIndex] || ['08:00', '08:40'];
      start = slot[0]; end = slot[1];
    }
    const p = periods.length;
    periods.push({ start, end });
    uniq.forEach((o, di) => {
      const c = parseTimetableCell(row[o.c]);
      if (c) cells[di + '-' + p] = c;
    });
    pIndex++;
  }
  if (!periods.length) return { error: '没有读到节次，请检查表格里是否有课程行' };
  if (!Object.keys(cells).length) return { error: '没有读到课程内容，请检查单元格是否为空' };
  return { days, periods, cells, count: Object.keys(cells).length };
}
function ttImportPreviewHtml(p) {
  return `<div class="tt-im-preview"><table>
    <thead><tr><th>节次</th>${TT_DAYS.slice(0, p.days).map((d) => `<th>${d}</th>`).join('')}</tr></thead>
    <tbody>${p.periods.map((x, i) => `<tr><td>${i + 1}<br><span>${esc(x.start)}</span></td>${Array.from({ length: p.days }, (_, d) => {
      const c = p.cells[d + '-' + i];
      return `<td>${c ? `<b>${esc(c.subject || '课程')}</b>${c.detail ? `<span>${esc(c.detail)}</span>` : ''}` : '—'}</td>`;
    }).join('')}</tr>`).join('')}</tbody>
  </table></div>`;
}
function saveTimetableImportText() {
  const ta = $('#ttImportText');
  if (ta) UI.ttImportText = ta.value;
}
function openTimetableImport(tab) {
  if (RO) { toast('投屏只读模式：导入请在办公电脑上操作'); return; }
  if (tab) UI.ttImportTab = tab;
  const target = UI.ttImportTarget === 'klass' ? 'klass' : 'mine';
  const step = UI.ttImportStep === 'preview' && UI.ttImport ? 'preview' : 'input';
  const tabs = [['paste', '粘贴表格'], ['csv', '上传 CSV'], ['manual', '手动填写']];
  let body = '';
  if (step === 'preview') {
    const p = UI.ttImport;
    body = `<div class="tt-im-summary">已识别 <b>${p.days}</b> 天 · <b>${p.periods.length}</b> 节 · <b>${p.count}</b> 个课程</div>
      ${ttImportPreviewHtml(p)}
      <div class="tt-im-target">导入到 <div class="seg">${[['mine', '我的课表'], ['klass', '班级课表']].map(([k, l]) => `<button class="${target === k ? 'on' : ''}" data-act="tt-import-target" data-target="${k}">${l}</button>`).join('')}</div></div>
      <label class="tt-im-merge"><input type="checkbox" id="ttImportMerge" ${UI.ttImportMerge ? 'checked' : ''}> 保留目标课表里已有的格子（不覆盖）</label>`;
  } else if (UI.ttImportTab === 'manual') {
    body = `<div class="tt-im-manual"><b>手动填写</b><p>关闭这个窗口后，点课表里的任意格子填写科目、班级或老师。节次时间可以在「编辑节次」里调整。</p><button class="btn btn-dark" data-act="tt-manual">开始逐格填写</button></div>`;
  } else {
    body = `<div class="tt-im-target">导入到 <div class="seg">${[['mine', '我的课表'], ['klass', '班级课表']].map(([k, l]) => `<button class="${target === k ? 'on' : ''}" data-act="tt-import-target" data-target="${k}">${l}</button>`).join('')}</div></div>
      <div class="field"><label>${UI.ttImportTab === 'csv' ? '选择 CSV 文件，或直接粘贴内容' : '从 Excel / WPS 复制，直接粘贴到下框'}</label>
      <textarea class="ta tt-im-text" id="ttImportText" placeholder="节次\t星期一\t星期二\t星期三\t星期四\t星期五\n1\t语文 王老师\t数学 陈老师\t英语 李老师\t物理 李老师\t化学 张老师\n2\t数学 陈老师\t英语 李老师\t语文 王老师\t数学 陈老师\t物理 李老师">${esc(UI.ttImportText)}</textarea>
      <div class="hint">第一行要有星期一～星期五；第一列可以是节次或时间段。支持 Tab、逗号和分号分隔。</div></div>
      ${UI.ttImportTab === 'csv' ? `<input type="file" id="ttImportFile" accept=".csv,.txt,text/csv" hidden><button class="btn btn-light btn-sm" data-act="tt-import-file">选择 CSV 文件</button>` : ''}`;
  }
  const foot = step === 'preview'
    ? `<button class="btn btn-light" data-act="tt-import-back">返回修改</button><span class="grow"></span><button class="btn btn-dark" data-act="tt-import-apply">确认导入</button>`
    : `<span class="hint">导入会替换当前${ttViewName(target)}的内容；共用节次只扩充不缩短，导入后仍可逐格修改。</span><span class="grow"></span><button class="btn btn-light" data-close>取消</button><button class="btn btn-dark" data-act="tt-import-preview">预览</button>`;
  modal(`<div class="modal-head"><h2>导入课程表</h2><button class="x" data-close>${I.x}</button></div>
    <div class="modal-body"><div class="tt-im-tabs">${tabs.map(([k, l]) => `<button class="${UI.ttImportTab === k ? 'on' : ''}" data-act="tt-import-tab" data-tab="${k}">${l}</button>`).join('')}</div>${body}</div>
    <div class="modal-foot tt-im-foot">${foot}</div>`, 'tt-import-modal');
}
function previewTimetableImport() {
  saveTimetableImportText();
  const p = parseTimetableText(UI.ttImportText);
  if (p.error) { toast(p.error); return; }
  UI.ttImport = p;
  UI.ttImportStep = 'preview';
  openTimetableImport();
}
function applyTimetableImport() {
  const p = UI.ttImport;
  if (!p) { toast('先预览一下课程表'); return; }
  const target = UI.ttImportTarget === 'klass' ? 'klass' : 'mine';
  const merge = $('#ttImportMerge') ? $('#ttImportMerge').checked : false;
  const tt = normalizeTimetable(S.settings.timetable || defaultTimetable());
  // 两套课表共用节次时间：只扩充，不缩短，避免导入一张表把另一套课表的格子挤掉
  tt.days = Math.max(tt.days || 5, p.days);
  const len = Math.min(10, Math.max((tt.periods || []).length, p.periods.length));
  const nextPeriods = [];
  for (let i = 0; i < len; i++) {
    if (i < p.periods.length) nextPeriods.push({ start: p.periods[i].start, end: p.periods[i].end });
    else nextPeriods.push({ start: tt.periods[i].start, end: tt.periods[i].end });
  }
  tt.periods = nextPeriods;
  const old = (tt[target] && tt[target].cells) || {};
  tt[target] = { cells: merge ? Object.assign({}, p.cells, old) : Object.assign({}, p.cells) };
  S.settings.timetable = normalizeTimetable(tt);
  UI.ttView = target;
  UI.ttDay = null;
  UI.ttWeekOffset = 0;
  UI.ttImportStep = 'input';
  UI.ttImport = null;
  UI.ttImportText = '';
  UI.ttImportMerge = false;
  UI.page = 'timetable';
  save(); closeModal(); render();
  toast(`已导入 ${p.days} 天 · ${p.periods.length} 节到${ttViewName(target)}`);
}

/* ---------- 编辑节次 / 单个格子 ---------- */
function readTimetablePeriodInputs(tt) {
  if (!tt || !Array.isArray(tt.periods)) return;
  tt.periods = tt.periods.map((p, i) => {
    const s = $('#ttSchStart' + i), e = $('#ttSchEnd' + i);
    return {
      start: s ? normTime(s.value, p.start) : p.start,
      end: e ? normTime(e.value, p.end) : p.end
    };
  });
}
function openTimetableSettings() {
  if (RO) { toast('投屏只读模式：编辑请在办公电脑上操作'); return; }
  const tt = S.settings.timetable || defaultTimetable();
  modal(`<div class="modal-head"><h2>课程表设置</h2><button class="x" data-close>${I.x}</button></div>
    <div class="modal-body">
      <div class="field" style="max-width:240px"><label>一周显示</label><select class="sel" id="ttDays">${[5, 6, 7].map((n) => `<option value="${n}" ${(tt.days || 5) === n ? 'selected' : ''}>${n} 天（周一至${TT_DAYS[n - 1]}）</option>`).join('')}</select></div>
      <div class="tt-sch-title">节次时间 <span>两套课表共用</span></div>
      <div class="tt-sch-list">${(tt.periods || []).map((p, i) => `<div class="tt-sch-row"><span class="tt-sch-no">第${i + 1}节</span><input class="inp" id="ttSchStart${i}" type="time" data-tt-sch="${i}" data-field="start" value="${esc(p.start)}"><input class="inp" id="ttSchEnd${i}" type="time" data-tt-sch="${i}" data-field="end" value="${esc(p.end)}"><button class="tt-sch-del" data-act="tt-sch-del" data-i="${i}" title="删除第${i + 1}节">${I.x}</button></div>`).join('')}</div>
      <div class="panel-row" style="margin-top:10px"><button class="btn btn-light btn-sm" data-act="tt-sch-add">${I.plus}添加一节</button><span class="muted" style="font-size:11px">最多 10 节；删除中间节次时后面的课会自动上移</span></div>
      <div class="tt-clear-row"><button class="btn btn-light btn-sm" data-act="tt-clear" data-view="mine">清空我的课表</button><button class="btn btn-light btn-sm" data-act="tt-clear" data-view="klass">清空班级课表</button></div>
    </div>
    <div class="modal-foot"><button class="btn btn-light" data-close>取消</button><button class="btn btn-dark" data-act="tt-settings-save">保存</button></div>`);
}
function addTimetablePeriod() {
  const tt = S.settings.timetable || defaultTimetable();
  readTimetablePeriodInputs(tt);
  if ((tt.periods || []).length >= 10) { toast('最多 10 节'); return; }
  const last = tt.periods[tt.periods.length - 1];
  const slot = SCHEDULE_SLOTS[tt.periods.length];
  const start = last ? addMinutes(last.end, 10) : (slot ? slot[0] : '08:00');
  const end = last ? addMinutes(start, 40) : (slot ? slot[1] : '08:40');
  tt.periods.push({ start, end });
  save(); openTimetableSettings(); toast('已添加一节');
}
function removeTimetablePeriod(i) {
  const tt = S.settings.timetable || defaultTimetable();
  readTimetablePeriodInputs(tt);
  if ((tt.periods || []).length <= 1) { toast('至少保留一节'); return; }
  if (i < 0 || i >= tt.periods.length) return;
  tt.periods.splice(i, 1);
  ['mine', 'klass'].forEach((view) => {
    const cells = tt[view] && tt[view].cells ? tt[view].cells : {};
    const next = {};
    Object.keys(cells).forEach((k) => {
      const m = /^(\d+)-(\d+)$/.exec(k);
      if (!m) return;
      const d = +m[1], p = +m[2];
      if (p === i) return;
      next[d + '-' + (p > i ? p - 1 : p)] = cells[k];
    });
    tt[view].cells = next;
  });
  save(); openTimetableSettings(); toast('已删除这一节');
}
function saveTimetableSettings() {
  const tt = S.settings.timetable || defaultTimetable();
  const sel = $('#ttDays');
  if (sel) tt.days = clamp(Math.floor(+sel.value || 5), 5, 7);
  readTimetablePeriodInputs(tt);
  S.settings.timetable = normalizeTimetable(tt);
  save(); closeModal(); renderTimetable(); toast('课程表设置已保存');
}
function clearTimetable(view) {
  const name = ttViewName(view);
  if (!confirm('清空' + name + '的全部课程？此操作不可撤销。')) return;
  const tt = S.settings.timetable || defaultTimetable();
  tt[view] = { cells: {} };
  save(); closeModal(); renderTimetable(); toast(name + '已清空');
}
function openTimetableCell(day, p) {
  if (RO) { toast('投屏只读模式：编辑请在办公电脑上操作'); return; }
  const tt = S.settings.timetable || defaultTimetable();
  const view = UI.ttView === 'klass' ? 'klass' : 'mine';
  if (day < 0 || day >= (tt.days || 5) || p < 0 || p >= (tt.periods || []).length) return;
  const c = ttCell(tt, view, day, p) || {};
  const isMine = view === 'mine';
  modal(`<div class="modal-head"><h2>${ttViewName(view)} · ${TT_DAYS[day]} 第${p + 1}节</h2><button class="x" data-close>${I.x}</button></div>
    <div class="modal-body">
      <div class="field"><label>科目</label><input class="inp" id="ttCellSubject" maxlength="16" value="${esc(c.subject || '')}" placeholder="如 物理"></div>
      <div class="field"><label>${isMine ? '班级 / 地点' : '任课老师 / 地点'}</label><input class="inp" id="ttCellDetail" maxlength="30" value="${esc(c.detail || '')}" placeholder="${isMine ? '如 初二（3）班 · 实验室' : '如 王老师 · 录播室'}"></div>
      <div class="hint">留空点「保存」会清除这一格。</div>
    </div>
    <div class="modal-foot"><button class="btn btn-light" data-act="tt-cell-clear" data-day="${day}" data-p="${p}">清空</button><span class="grow"></span><button class="btn btn-light" data-close>取消</button><button class="btn btn-dark" data-act="tt-cell-save" data-day="${day}" data-p="${p}">保存</button></div>`);
  setTimeout(() => { const el = $('#ttCellSubject'); if (el) el.focus(); }, 50);
}
function saveTimetableCell(day, p) {
  const tt = S.settings.timetable || defaultTimetable();
  const view = UI.ttView === 'klass' ? 'klass' : 'mine';
  const subjectEl = $('#ttCellSubject'), detailEl = $('#ttCellDetail');
  const subject = subjectEl ? subjectEl.value.trim().slice(0, 16) : '';
  const detail = detailEl ? detailEl.value.trim().slice(0, 30) : '';
  if (!tt[view].cells) tt[view].cells = {};
  const key = day + '-' + p;
  if (!subject && !detail) delete tt[view].cells[key];
  else tt[view].cells[key] = { subject, detail };
  save(); closeModal(); renderTimetable();
  toast(subject || detail ? '这一格已保存' : '这一格已清空');
}
function clearTimetableCell(day, p) {
  const tt = S.settings.timetable || defaultTimetable();
  const view = UI.ttView === 'klass' ? 'klass' : 'mine';
  if (tt[view].cells) delete tt[view].cells[day + '-' + p];
  save(); closeModal(); renderTimetable(); toast('这一格已清空');
}

/* =========================================================
   v0.11 成绩录入 / 客观题自动判分
   ========================================================= */
function normalizeExamClass(c) {
  if (!c || typeof c !== 'object') return null;
  const name = String(c.name || '').trim().slice(0, 20);
  if (!name) return null;
  const seen = new Set();
  const students = (Array.isArray(c.students) ? c.students : []).map((x) => {
    if (!x || typeof x !== 'object') return null;
    const nm = String(x.name || '').trim().slice(0, 20);
    if (!nm) return null;
    let id = String(x.id || '').trim() || uid('xs');
    if (seen.has(id)) id = uid('xs');
    seen.add(id);
    return {
      id, name: nm, no: String(x.no || '').trim().slice(0, 10),
      gender: x.gender === 'F' ? 'F' : 'M',
      rollNo: clamp(Math.floor(+x.rollNo || 0), 0, 255),
      updatedAt: +x.updatedAt || 0
    };
  }).filter(Boolean).slice(0, 200);
  return { id: String(c.id || '').trim() || uid('xc'), name, students, updatedAt: +c.updatedAt || 0 };
}
function normalizeExam(e, ids, defaultSubject) {
  if (!e || typeof e !== 'object') return null;
  const name = String(e.name || '').trim().slice(0, 40);
  if (!name) return null;
  const key = (Array.isArray(e.key) ? e.key : []).map((k, i) => {
    const type = qTypeDef(k && k.type).k;
    const score = clamp(roundHalf(+((k && k.score)) || (type === 'choice' || type === 'fill' ? 2 : 6)), 0.5, 100);
    const out = {
      no: i + 1, type, score,
      answer: String((k && k.answer) || '').trim().slice(0, 500),
      kp: String((k && k.kp) || '').trim().slice(0, 40)
    };
    if (type === 'fill') {
      let parts = null;
      if (Array.isArray(k.parts) && k.parts.length) {
        let left = 15;
        parts = [];
        k.parts.forEach((p) => {
          if (left <= 0) return;
          const n = Math.min(left, clamp(Math.round(+((p && p.blanks)) || 1), 1, 15));
          parts.push({ blanks: n });
          left -= n;
        });
        if (!parts.length) parts = null;
      }
      const blanks = parts
        ? parts.reduce((a, p) => a + p.blanks, 0)
        : clamp(Math.round(+((k && k.blanks)) || (Array.isArray(k.blankAnswers) ? k.blankAnswers.length : 1)), 1, 15);
      out.blanks = blanks;
      if (parts) out.parts = parts;
      out.blankAnswers = Array.isArray(k.blankAnswers)
        ? flattenFillAnswers(k.blankAnswers, blanks).map((x) => String(x == null ? '' : x).trim())
        : [out.answer];
      while (out.blankAnswers.length < blanks) out.blankAnswers.push('');
      out.blankScores = Array.isArray(k.blankScores) && k.blankScores.length
        ? k.blankScores.slice(0, blanks).map((x) => r1(+x || 0))
        : splitScore(score, blanks);
      if (out.blankScores.length < blanks) while (out.blankScores.length < blanks) out.blankScores.push(0);
    }
    return out;
  });
  const firstChoice = key.find((k) => k.type === 'choice');
  const choiceScore = clamp(roundHalf(+e.choiceScore || (firstChoice && firstChoice.score) || 2), 0.5, 100);
  const scores = {};
  Object.keys(e.scores || {}).forEach((sid) => {
    if (ids && !ids.has(sid)) return;
    const r = e.scores[sid] || {};
    const items = {}, answers = {};
    key.forEach((k) => {
      const v = r.items ? r.items[k.no] : undefined;
      if (v !== undefined && v !== null && v !== '') items[k.no] = clamp(roundHalf(+v || 0), 0, +k.score);
      const a = r.answers ? r.answers[k.no] : undefined;
      if (a !== undefined && a !== null) answers[k.no] = String(a).slice(0, 200);
    });
    key.forEach((k) => {
      if (isAnswerType(k) && answers[k.no] && items[k.no] === undefined) {
        items[k.no] = autoScoreOf(k, answers[k.no]);
      }
    });
    const total = key.reduce((a, k) => a + (items[k.no] || 0), 0);
    scores[sid] = { items, answers, total: r1(total), updatedAt: +r.updatedAt || 0 };
  });
  const out = {
    id: String(e.id || '').trim() || uid('ex'), name,
    date: /^\d{4}-\d{2}-\d{2}$/.test(String(e.date || '')) ? e.date : dstr(),
    subject: String(e.subject || defaultSubject || '物理').slice(0, 10),
    classId: String(e.classId || ''),
    groupId: String(e.groupId || ''),
    choiceScore, key, scores, createdAt: +e.createdAt || Date.now(), updatedAt: +e.updatedAt || Date.now()
  };
  if (e.card && e.card.template) out.card = e.card;
  return out;
}
function examById(id) { return (S.exams || []).find((e) => e.id === id) || null; }
/* ---------- 成绩班级（只用于成绩，不进入教室 / 小组 / 积分） ---------- */
function examClassList() { return Array.isArray(S.examClasses) ? S.examClasses : []; }
function examClassById(id) { return examClassList().find((c) => c.id === id) || null; }
function examClassOf(e) { return e && e.classId ? examClassById(e.classId) : null; }
function examRoster(e) { const c = examClassOf(e); return c ? c.students : S.students; }
function examClassName(e) { const c = examClassOf(e); return c ? c.name : (S.settings.className || '本班'); }
function examStudent(e, sid) { return examRoster(e).find((s) => s.id === sid) || null; }
function currentExam() {
  const e = UI.examId ? examById(UI.examId) : null;
  if (!e) UI.examId = null;
  return e;
}
function examFullScore(e) { return r1(((e && e.key) || []).reduce((a, k) => a + (+k.score || 0), 0)); }
function examRecord(e, sid) { return e && e.scores ? e.scores[sid] : null; }
function examEnteredCount(e) {
  return examRoster(e).filter((s) => {
    const r = examRecord(e, s.id);
    if (!r) return false;
    return Object.keys(r.answers || {}).some((k) => String(r.answers[k] || '').trim()) ||
      Object.keys(r.items || {}).length > 0;
  }).length;
}
function examAverage(e) {
  const vals = examRoster(e).map((s) => examRecord(e, s.id)).filter((r) => r && (Object.keys(r.answers || {}).some((k) => String(r.answers[k] || '').trim()) || Object.keys(r.items || {}).length > 0));
  if (!vals.length) return 0;
  return r1(vals.reduce((a, r) => a + (+r.total || 0), 0) / vals.length);
}
function studentHasExam(e, sid) {
  const r = examRecord(e, sid);
  return !!(r && (Object.keys(r.answers || {}).some((k) => String(r.answers[k] || '').trim()) || Object.keys(r.items || {}).length > 0));
}
function examRank(e, sid) {
  const rows = examRoster(e).map((s) => ({ sid: s.id, r: examRecord(e, s.id) }))
    .filter((x) => x.r && (Object.keys(x.r.answers || {}).some((k) => String(x.r.answers[k] || '').trim()) || Object.keys(x.r.items || {}).length > 0))
    .sort((a, b) => (+b.r.total || 0) - (+a.r.total || 0));
  let rank = 0, prev = null;
  rows.forEach((x, i) => {
    const v = +x.r.total || 0;
    if (prev === null || v !== prev) { rank = i + 1; prev = v; }
    x.rank = rank;
  });
  const hit = rows.find((x) => x.sid === sid);
  return hit ? hit.rank : null;
}
function scoreHistoryOf(sid) {
  return (S.exams || []).filter((e) => studentHasExam(e, sid))
    .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')) || (+a.createdAt || 0) - (+b.createdAt || 0));
}
function openStudentScores(sid) {
  const st = studentById(sid); if (!st) return;
  const list = scoreHistoryOf(sid).slice().reverse();
  const best = list.reduce((a, e) => {
    const r = examRank(e, sid);
    return r && (!a || r < a.rank) ? { rank: r, e } : a;
  }, null);
  const latest = list[0] || null;
  const rows = list.map((e) => {
    const r = examRecord(e, sid) || {};
    const full = examFullScore(e);
    const avg = examAverage(e);
    const rank = examRank(e, sid);
    const diff = r1((+r.total || 0) - avg);
    return `<tr>
      <td>${esc(e.date || '')}</td>
      <td class="nm">${esc(e.name)}</td>
      <td><b>${fmtPts(r.total || 0).replace('+', '')}</b>/${full}</td>
      <td>${rank ? '第 ' + rank + ' 名' : '—'}</td>
      <td>${avg || '—'}</td>
      <td class="${diff >= 0 ? 'up' : 'dn'}">${diff >= 0 ? '+' : ''}${diff}</td>
      <td><button class="btn btn-light btn-sm" data-act="score-del" data-sid="${sid}" data-exam="${e.id}">删除</button></td>
    </tr>`;
  }).join('');
  modal(`<div class="modal-head"><h2>${esc(st.name)} · 成绩档案</h2><button class="x" data-close>${I.x}</button></div>
    <div class="modal-body">
      ${list.length ? `<div class="ai-sum">参加 <b>${list.length}</b> 次考试${latest ? ` · 最近 <b>${fmtPts(examRecord(latest, sid).total).replace('+', '')}</b>/${examFullScore(latest)}` : ''}${best ? ` · 最好班级第 <b>${best.rank}</b> 名` : ''}</div>
        <div class="ai-table-wrap"><table class="ai-table score-table"><thead><tr><th>日期</th><th>考试</th><th>得分</th><th>班级排名</th><th>班级平均</th><th>与平均</th><th>操作</th></tr></thead><tbody>${rows}</tbody></table></div>
        <div class="hw-hint">排名只统计已经录了成绩的同学；分数来自 AI 批改或手工录入。</div>`
        : '<div class="empty-state"><b>还没有成绩记录</b>到「成绩」建考试、导入或 AI 批改后，这里会自动出现。</div>'}
    </div>
    <div class="modal-foot"><button class="btn btn-dark" data-close>关闭</button></div>`, 'score-modal');
}
function normAnswer(v) {
  return String(v == null ? '' : v).trim().toUpperCase()
    .replace(/\s+/g, '').replace(/[，、；]/g, ',').replace(/。$/, '');
}
function answerMatches(key, ans) {
  const a = normAnswer(ans);
  if (!a) return false;
  const choices = String(key || '').split(/[|｜;；]/).map(normAnswer).filter(Boolean);
  if (choices.includes(a)) return true;
  if (/^[A-D]+$/.test(a)) {
    const sa = Array.from(a).sort().join('');
    return choices.some((c) => /^[A-D]+$/.test(c) && Array.from(c).sort().join('') === sa);
  }
  if (/^-?\d+(\.\d+)?$/.test(a)) {
    const na = +a;
    return choices.some((c) => /^-?\d+(\.\d+)?$/.test(c) && +c === na);
  }
  return false;
}
/* ---------- 填空题多空 ---------- */
function splitFillAnswer(v) {
  return String(v == null ? '' : v).split(/[|｜]/).map((x) => x.trim());
}
function fillParts(k) {
  if (!Array.isArray(k.parts) || !k.parts.length) return null;
  return k.parts.map((p, i) => ({ label: i + 1, blanks: Math.max(1, Math.min(15, Math.round(+((p && p.blanks)) || 1))) })).slice(0, 15);
}
function fillBlankCount(k) {
  const parts = fillParts(k);
  if (parts) return Math.max(1, Math.min(15, parts.reduce((a, p) => a + p.blanks, 0)));
  const fromArr = Array.isArray(k.blankAnswers) ? k.blankAnswers.length : 0;
  return Math.max(1, Math.min(15, +k.blanks || fromArr || 1));
}
function flattenFillAnswers(arr, n) {
  if (!Array.isArray(arr)) return null;
  let out = arr.slice();
  const nonEmpty = out.filter((x) => String(x == null ? '' : x).trim()).length;
  if (n > 1 && nonEmpty === 1 && /[|｜]/.test(String(out[0] || ''))) {
    out = String(out[0]).split(/[|｜]/).map((x) => x.trim());
  }
  if (out.length === 1 && n > 1 && /[|｜]/.test(String(out[0] || ''))) {
    out = String(out[0]).split(/[|｜]/).map((x) => x.trim());
  }
  return out;
}
function fillBlankAnswers(k) {
  const n = fillBlankCount(k);
  let arr = Array.isArray(k.blankAnswers) ? flattenFillAnswers(k.blankAnswers, n) : null;
  // 兼容旧数据：单空题的 k.answer 里 | 表示“可接受答案”，不是多空
  if (!arr) arr = n === 1 ? [k.answer || ''] : String(k.answer || '').split(/[|｜]/).map((x) => x.trim());
  while (arr.length < n) arr.push('');
  return arr.slice(0, n);
}
function splitScore(total, n) {
  const tenths = Math.max(0, Math.round((+total || 0) * 10));
  const base = Math.floor(tenths / n);
  let rest = tenths - base * n;
  const arr = [];
  for (let i = 0; i < n; i++) {
    const v = base + (rest > 0 ? 1 : 0);
    if (rest > 0) rest--;
    arr.push(v / 10);
  }
  return arr;
}
function fillBlankScores(k) {
  const n = fillBlankCount(k);
  const total = +k.score || 0;
  if (Array.isArray(k.blankScores) && k.blankScores.length) {
    const arr = k.blankScores.map((x) => r1(+x || 0));
    while (arr.length < n) arr.push(0);
    return arr.slice(0, n);
  }
  return splitScore(total, n);
}
function fillScoreOf(k, ans) {
  let keys = fillBlankAnswers(k);
  let scores = fillBlankScores(k);
  let got = splitFillAnswer(ans);
  // 兼容旧答案卡：没设“空数”时，如果标准答案和学生答案的 | 段数一致，
  // 就按多空处理（如 10.0|投影仪|65|缩小）。单空题的可接受答案仍走 answerMatches。
  const explicitBlanks = (+k.blanks > 1) || (Array.isArray(k.blankAnswers) && k.blankAnswers.length > 1);
  if (!explicitBlanks && keys.length === 1 && got.length > 1) {
    const raw = String(keys[0] || '').split(/[|｜]/).map((x) => x.trim());
    if (raw.length === got.length) {
      keys = raw;
      const clone = Object.assign({}, k, { blanks: got.length, blankAnswers: undefined, blankScores: [] });
      scores = fillBlankScores(clone);
    } else {
      // 段数对不上，说明不是多空题：按整段答案判，避免学生只写第一空也得分
      got = [String(ans == null ? '' : ans)];
    }
  }
  let total = 0;
  for (let i = 0; i < keys.length; i++) {
    if (keys[i] && got[i] && answerMatches(keys[i], got[i])) total += scores[i] || 0;
  }
  return r1(clamp(total, 0, +k.score || 0));
}
function isAnswerType(k) { return !!k && (k.type === 'choice' || k.type === 'fill'); }
function autoScoreOf(k, ans) {
  if (!k) return 0;
  if (k.type === 'fill') return fillScoreOf(k, ans);
  return ans ? (answerMatches(k.answer, ans) ? +k.score : 0) : 0;
}
function recalcExamStudent(e, sid) {
  if (!e) return null;
  let r = e.scores[sid];
  if (!r) r = e.scores[sid] = { items: {}, answers: {}, total: 0, updatedAt: 0 };
  let total = 0;
  e.key.forEach((k) => {
    if (isAnswerType(k)) {
      r.items[k.no] = autoScoreOf(k, r.answers[k.no]);
    } else {
      const v = r.items[k.no];
      r.items[k.no] = v === undefined || v === '' ? 0 : clamp(roundHalf(+v || 0), 0, +k.score);
    }
    total += +r.items[k.no] || 0;
  });
  r.total = r1(total);
  r.updatedAt = Date.now();
  return r;
}
function recalcExam(e) {
  if (!e) return;
  Object.keys(e.scores || {}).forEach((sid) => recalcExamStudent(e, sid));
  e.updatedAt = Date.now();
}
function examSetCell(e, sid, no, value) {
  const k = (e.key || []).find((x) => +x.no === +no);
  if (!k) return null;
  let r = e.scores[sid];
  if (!r) r = e.scores[sid] = { items: {}, answers: {}, total: 0, updatedAt: 0 };
  if (isAnswerType(k)) {
    r.answers[no] = String(value == null ? '' : value).trim();
    r.items[no] = autoScoreOf(k, r.answers[no]);
    r.total = r1((e.key || []).reduce((a, x) => a + (+r.items[x.no] || 0), 0));
    r.updatedAt = Date.now();
  } else {
    if (value === '' || value == null) delete r.items[no];
    else r.items[no] = clamp(roundHalf(+value || 0), 0, +k.score);
    r.total = r1((e.key || []).reduce((a, x) => a + (+r.items[x.no] || 0), 0));
    r.updatedAt = Date.now();
  }
  e.updatedAt = Date.now();
  save();
  return r;
}
function printExamCards(e) {
  if (!e) return;
  if (!e.key || !e.key.length) {
    toast('答案卡还是空的，先填一题再打印');
    openExamKey();
    return;
  }
  const roster = examRoster(e);
  const cls = examClassOf(e);
  if (!roster.length) { toast(cls ? '这个班还没有导入名单' : '先导入学生名单'); return; }
  if (!window.ExamCard) { toast('答题卡模块没有加载'); return; }
  if (roster.some((s) => !s.rollNo)) {
    if (cls) assignRosterRollNos(cls, true); else assignRollNos(true);
    save();
    toast('已按姓名首字母分配两位编号，可打印编号表查看');
  }
  const className = examClassName(e);
  const card = ExamCard.build(e, roster, className);
  e.card = card;
  save();
  const ok = ExamCard.print(e, roster, className);
  if (!ok) toast('浏览器拦截了打印窗口');
  else toast('正在生成通用答题卡：学生每页涂自己的两位编号');
}

/* ---------- 答题卡扫描阅卷 ---------- */
function scanExam() {
  return examById(UI.scanExamId) || currentExam();
}
function openScan(id) {
  const e = examById(id);
  if (!e) return;
  if (!e.card || !e.card.template) { toast('先打印答题卡，生成模板后再扫描'); return; }
  UI.scanExamId = e.id;
  (UI.scanImages || []).forEach((x) => { try { URL.revokeObjectURL(x.url); } catch (err) { } });
  UI.scanImages = [];
  UI.scanResults = [];
  UI.scanRetake = [];
  UI.scanRunning = false;
  UI.scanError = '';
  UI.scanProgress = '';
  UI.scanStatus = null;
  UI.scanSubjective = {};
  UI.page = 'scan';
  render();
  refreshScanStatus();
}
async function refreshScanStatus() {
  if (!serverAPI()) { UI.scanStatus = { available: false, error: '请用 server.js 启动工作台' }; if (UI.page === 'scan') renderScan(); return; }
  try {
    const r = await fetch(apiURL('/api/omr/status'), { cache: 'no-store' });
    UI.scanStatus = await r.json();
  } catch (e) {
    UI.scanStatus = { available: false, error: e.message || '连不上 OMR 服务' };
  }
  if (UI.page === 'scan') renderScan();
}
async function scanUrlFor(examId) {
  let base = '';
  const host = location.hostname;
  if (/^https?:$/.test(location.protocol) && host && !/^(localhost|127\.0\.0\.1)$/.test(host)) {
    base = location.origin + '/';
  } else if (serverAPI()) {
    try {
      const r = await fetch(apiURL('/api/info'), { cache: 'no-store' });
      const d = await r.json();
      const u = (d.phoneUrls && d.phoneUrls[0]) || (d.viewerUrls && d.viewerUrls[0]);
      if (u && u.url) {
        const url = new URL(u.url);
        url.searchParams.delete('view');
        base = url.toString();
      }
    } catch (e) { }
  }
  if (!base) return '';
  const url = new URL(base);
  url.searchParams.set('scan', examId);
  if (syncKey && !url.searchParams.get('k')) url.searchParams.set('k', syncKey);
  return url.toString();
}
async function openScanQR(e) {
  if (!e) return;
  const url = await scanUrlFor(e.id);
  modal(`<div class="modal-head"><h2>手机扫描</h2><button class="x" data-close>${I.x}</button></div>
    <div class="modal-body" style="text-align:center">
      ${url ? `<div id="scanQrBox" style="display:inline-block;padding:10px;background:#fff;border-radius:12px"></div>
        <div class="hint" style="margin-top:10px;word-break:break-all">${esc(url)}</div>` : `<div class="ai-error">没有可用的局域网地址。请用 server.js 正常启动（不要加 --localhost），并确认手机和电脑在同一个 Wi-Fi。</div>`}
      <div class="hw-hint" style="margin-top:12px;text-align:left">手机扫码后：选照片/拍照 → 识别 → 点「写入成绩」。识别结果会实时同步到这台电脑。</div>
    </div>
    <div class="modal-foot"><button class="btn btn-dark" data-close>关闭</button></div>`, 'scan-qr-modal');
  if (url && typeof qrcode === 'function') {
    try {
      const qr = qrcode(0, 'M');
      qr.addData(url);
      qr.make();
      const box = $('#scanQrBox');
      if (box) {
        box.innerHTML = qr.createSvgTag({ cellSize: 5, margin: 2, scalable: true });
        const svg = box.querySelector('svg');
        if (svg) { svg.style.width = '230px'; svg.style.height = '230px'; }
      }
    } catch (err) { }
  }
}
async function addScanPhotos(files) {
  const room = 55 - UI.scanImages.length;
  if (room <= 0) { toast('一次最多 55 张，分批识别即可'); return; }
  const list = Array.from(files || []).slice(0, room);
  for (const f of list) {
    try { UI.scanImages.push({ file: f, url: URL.createObjectURL(f) }); }
    catch (e) { toast('有一张图片读取失败'); }
  }
  if ((files || []).length > room) toast('超过 55 张，已取前 ' + room + ' 张');
  renderScan();
}
function scanScore(e, answers) {
  let score = 0, correct = 0, total = 0;
  (e.key || []).forEach((k) => {
    if (k.type !== 'choice') return;
    total++;
    const a = answers && answers[k.no] != null ? String(answers[k.no]) : '';
    if (a && answerMatches(k.answer, a)) { score += +k.score || 0; correct++; }
  });
  return { score: r1(score), correct, total };
}
function renderScan() {
  const e = scanExam();
  if (!e) { UI.page = 'exams'; render(); return; }
  const st = UI.scanStatus;
  const statusTag = !st ? '<span class="tag">检查 OMR 服务…</span>'
    : st.available ? '<span class="tag green">OMR 服务已连接</span>'
      : '<span class="tag amber">OMR 服务未连接</span>';
  const photos = UI.scanImages.map((item, i) => `<div class="ai-photo"><img src="${item.url}" alt="答卷 ${i + 1}"><button data-act="scan-photo-rm" data-i="${i}" title="移除">${I.x}</button></div>`).join('');
  const results = UI.scanResults || [];
  const byStudent = {};
  results.forEach((r) => { if (r.sid) (byStudent[r.sid] = byStudent[r.sid] || []).push(r); });
  const rows = Object.keys(byStudent).map((sid) => {
    const s = examStudent(e, sid); if (!s) return '';
    const list = byStudent[sid];
    const answers = {};
    list.forEach((r) => Object.keys(r.answers || {}).forEach((no) => { answers[no] = r.answers[no]; }));
    const sc = scanScore(e, answers);
    const hasObj = Object.keys(answers).length > 0;
    const flags = list.reduce((a, r) => a + ((r.flags || []).length), 0);
    const pages = list.map((r) => r.page).join(' / ');
    const fullObj = (e.key || []).filter((k) => k.type === 'choice').reduce((a, k) => a + (+k.score || 0), 0);
    return `<tr><td class="nm">${esc(s.name)}</td><td>${esc(s.no || '—')}</td><td>${pages}</td>
      <td class="mono">${hasObj ? sc.score + ' / ' + fullObj : '—'}</td>
      <td>${hasObj ? sc.correct + ' / ' + sc.total : '主观页'}</td><td>${flags ? `<span class="tag amber">${flags} 项</span>` : '<span class="tag green">通过</span>'}</td></tr>`;
  }).join('');
  const subjByStudent = {};
  results.forEach((r) => {
    if (r.sid && (r.subjective || []).length) {
      (subjByStudent[r.sid] = subjByStudent[r.sid] || []).push(...r.subjective);
    }
  });
  const subjCards = Object.keys(subjByStudent).map((sid) => {
    const s = examStudent(e, sid); if (!s) return '';
    const map = {};
    subjByStudent[sid].forEach((x) => { if (x && x.no != null) map[x.no] = x; });
    const list = Object.values(map).sort((a, b) => (+a.no) - (+b.no));
    const sug = UI.scanSubjective[sid] || {};
    const byNo = {};
    (sug.items || []).forEach((x) => { byNo[x.no] = x; });
    const imgs = list.map((x) => `<div style="flex:none;width:180px"><img src="${x.image}" alt="第${x.no}题" style="width:180px;border:1px solid var(--line);border-radius:8px"><div class="hint">${x.no}. ${qTypeDef(x.type).label} · ${x.score}分${byNo[x.no] ? ' · AI ' + byNo[x.no].score + '分' : ''}</div></div>`).join('');
    return `<div style="border-top:1px solid var(--line);padding-top:12px;margin-top:12px">
      <div class="panel-row"><b>${esc(s.name)}</b><span class="muted" style="font-size:11.5px">主观题 ${list.length} 张</span><span class="grow"></span>
      <button class="btn btn-light btn-sm" data-act="scan-ai" data-sid="${sid}" ${AI_CFG.configured && !sug.running ? '' : 'disabled'}>${sug.running ? 'AI 评分中…' : 'AI 评分'}</button></div>
      <div style="display:flex;gap:10px;overflow:auto;padding:6px 0 2px">${imgs}</div>
      ${sug.error ? `<div class="ai-error">${esc(sug.error)}</div>` : ''}
    </div>`;
  }).join('');
  const retakes = (UI.scanRetake || []).map((r) => `<div class="flag red"><b>第 ${r.i + 1} 张</b><span>${esc(r.reason || '识别失败')}，请重拍这张。</span></div>`).join('');
  let h = `<div class="main-scroll"><div class="page-head"><div><button class="btn btn-light btn-sm" data-act="scan-back">‹ 返回</button><h1 style="margin-top:10px">扫描阅卷</h1><div class="sub">${esc(e.name)} · ${e.card ? e.card.pages + ' 页模板' : '还没有模板'} · 选择题自动判分；主观题裁图后可 AI 评分，确认后一起写入</div></div><div class="grow"></div><button class="btn btn-light btn-sm" data-act="scan-qr">手机扫描</button>${statusTag}</div>`;
  if (!e.card || !e.card.template) {
    h += `<div class="empty-state"><b>还没有答题卡模板</b>先到考试页点「打印答题卡」，再回来扫描。</div></div>`;
    $('#main').innerHTML = h; return;
  }
  h += `<div class="panel"><div class="panel-title">1. 选择照片</div>
    <div class="panel-sub">学生填好的答题卡拍照/上传；每张一页，自动读学号编号和页号。最多 55 张一批。</div>
    <input type="file" id="scanPhotoFile" accept="image/*" multiple hidden>
    <input type="file" id="scanCameraFile" accept="image/*" capture="environment" hidden>
    <div class="panel-row" style="flex-wrap:wrap"><button class="btn btn-light btn-sm" data-act="scan-camera">${I.up}拍照</button><button class="btn btn-light btn-sm" data-act="scan-photo-pick">${I.up}相册多选</button><span class="muted" style="font-size:12px">已选 ${UI.scanImages.length} / 55 张</span><span class="grow"></span><button class="btn btn-dark btn-sm" data-act="scan-run" ${UI.scanImages.length && !UI.scanRunning ? '' : 'disabled'}>${UI.scanRunning ? '识别中…' : '开始识别'}</button></div>
    ${photos ? `<div class="ai-photos">${photos}</div>` : ''}
    ${UI.scanProgress ? `<div class="ai-running"><i></i>${esc(UI.scanProgress)}</div>` : ''}
    ${UI.scanError ? `<div class="ai-error">${esc(UI.scanError)}</div>` : ''}
  </div>`;
  if (results.length || (UI.scanRetake || []).length) {
    h += `<div class="panel"><div class="panel-title">2. 识别结果</div>
      <div class="panel-sub">选择题自动判分；主观题裁图后可让 AI 评分，确认后一起写入。</div>
      ${retakes}
      ${rows ? `<div class="ai-table-wrap"><table class="ai-table"><thead><tr><th>学生</th><th>学号</th><th>页</th><th>客观分</th><th>正确</th><th>状态</th></tr></thead><tbody>${rows}</tbody></table></div>` : '<div class="hint">还没有匹配到学生的结果。</div>'}
      ${subjCards ? `<div class="panel-title" style="font-size:12px;margin-top:16px">主观题</div>${subjCards}` : ''}
      <div class="panel-row" style="margin-top:12px;justify-content:flex-end"><button class="btn btn-dark" data-act="scan-apply" ${rows || subjCards ? '' : 'disabled'}>写入成绩</button></div>
    </div>`;
  }
  h += `</div>`;
  $('#main').innerHTML = h;
  const file = $('#scanPhotoFile');
  if (file) file.addEventListener('change', async () => {
    const files = Array.from(file.files || []);
    file.value = '';
    await addScanPhotos(files);
  });
  const cam = $('#scanCameraFile');
  if (cam) cam.addEventListener('change', async () => {
    const files = Array.from(cam.files || []);
    cam.value = '';
    await addScanPhotos(files);
  });
}
async function callOMR(image, page, template) {
  const r = await fetch(apiURL('/api/omr/read'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ image, page, template })
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) {
    const err = new Error(d.message || d.error || '识别失败');
    err.code = d.error;
    err.data = d;
    throw err;
  }
  return d;
}
async function startScan() {
  const e = scanExam();
  if (!e || !e.card || !e.card.template) { toast('先打印答题卡'); return; }
  if (UI.scanRunning) return;
  if (!UI.scanImages.length) { toast('先选照片'); return; }
  UI.scanRunning = true;
  UI.scanResults = [];
  UI.scanRetake = [];
  UI.scanError = '';
  UI.scanSubjective = {};
  renderScan();
  const pages = ((e.card.template.pages || []).map((p, i) => i + 1));
  if (!pages.length) {
    UI.scanRunning = false;
    UI.scanError = '答题卡模板没有页数据，请重新打印答题卡。';
    renderScan();
    return;
  }
  for (let i = 0; i < UI.scanImages.length; i++) {
    UI.scanProgress = '正在识别第 ' + (i + 1) + ' / ' + UI.scanImages.length + ' 张…';
    renderScan();
    const item = UI.scanImages[i];
    try {
      const image = await compressImage(item.file, 2200);
      let d = null;
      let firstErr = null;
      for (const page of pages) {
        try { d = await callOMR(image, page, e.card.template); break; }
        catch (err) {
          if (err.code === 'page_mismatch' && err.data && err.data.decodedPage) {
            try { d = await callOMR(image, +err.data.decodedPage, e.card.template); break; }
            catch (e2) { firstErr = e2; break; }
          }
          if (err.code === 'low_quality' || err.code === 'corners_not_found' || err.code === 'identity_unreadable') {
            firstErr = err; break;
          }
          firstErr = err;
        }
      }
      if (!d) throw firstErr || new Error('识别失败');
      const no = d.studentNo != null ? String(d.studentNo).padStart(2, '0') : '';
      const hits = no ? examRoster(e).filter((s) => rollNoOf(s) === no) : [];
      if (!no || hits.length !== 1) {
        const why = !no ? '学号没涂或读不出' : (hits.length ? '编号 ' + no + ' 有重复' : '编号 ' + no + ' 不在名单里');
        UI.scanRetake.push({ i, reason: why + '，请核对学号或重拍' });
        continue;
      }
      UI.scanResults.push({
        sid: hits[0].id, code: no, page: d.page,
        answers: d.answers || {}, flags: d.flags || [], quality: d.quality || {},
        subjective: d.subjective || []
      });
    } catch (err) {
      UI.scanRetake.push({ i, reason: err.message || '识别失败' });
    }
  }
  UI.scanRunning = false;
  UI.scanProgress = '';
  renderScan();
  toast(UI.scanResults.length ? '识别完成：' + UI.scanResults.length + ' 张可用' : '没有识别出可用答卷，请检查照片');
}
function parseSubjectiveReply(text, keys) {
  let s = String(text || '').trim().replace(/```(?:json)?/gi, '').replace(/```/g, '').trim();
  const a = s.indexOf('{'), b = s.lastIndexOf('}');
  if (a < 0 || b <= a) throw new Error('AI 没有返回 JSON');
  const data = JSON.parse(s.slice(a, b + 1));
  const items = Array.isArray(data.items) ? data.items : [];
  return keys.map((k) => {
    const it = items.find((x) => +x.no === +k.no);
    const note = it && it.note ? String(it.note).slice(0, 160) : '';
    if (k.type === 'fill') {
      let blanks = it && it.blanks;
      if (!Array.isArray(blanks)) blanks = it && it.answer != null ? String(it.answer).split(/[|｜]/) : [];
      blanks = blanks.map((x) => String(x == null ? '' : x).trim());
      const need = fillBlankCount(k);
      if (blanks.length !== need) {
        const flat = blanks.reduce((a, x) => a.concat(String(x).split(/\s+|[|｜]/).map((y) => y.trim()).filter(Boolean)), []);
        if (flat.length === need) blanks = flat;
      }
      const ans = blanks.join('|');
      return { no: k.no, score: fillScoreOf(k, ans), note, blanks };
    }
    const score = clamp(roundHalf(it && it.score != null ? +it.score : 0), 0, +k.score || 0);
    return { no: k.no, score, note };
  });
}
async function gradeScanSubjective(sid) {
  const e = scanExam();
  const s = examStudent(e, sid);
  if (!e || !s) return;
  if (!AI_CFG.configured) { toast('先在设置里配置 AI 接口'); return; }
  const seen = {};
  UI.scanResults.filter((r) => r.sid === sid).forEach((r) => {
    (r.subjective || []).forEach((x) => { if (x && x.no != null) seen[x.no] = x; });
  });
  const crops = Object.values(seen).sort((a, b) => (+a.no) - (+b.no));
  if (!crops.length) { toast('这位同学没有主观题裁图'); return; }
  const keys = crops.map((c) => (e.key || []).find((k) => +k.no === +c.no)).filter(Boolean);
  UI.scanSubjective[sid] = { running: true, items: [], error: '' };
  renderScan();
  try {
    const imgs = await Promise.all(crops.map((c) => new Promise((resolve, reject) => {
      const im = new Image();
      im.onload = () => resolve(im);
      im.onerror = () => reject(new Error('主观题裁图读取失败'));
      im.src = c.image;
    })));
    const W = 1100, pad = 16, labelH = 40;
    const scaled = imgs.map((im) => ({ im, h: Math.round(im.height * W / im.width) }));
    const H = pad + 36 + scaled.reduce((a, x) => a + labelH + x.h + 8, 0) + pad;
    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#171717'; ctx.textBaseline = 'middle';
    ctx.font = '600 26px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.fillText(e.name + ' · ' + s.name + ' · 主观题', pad, pad + 16);
    let y = pad + 36;
    crops.forEach((c, i) => {
      const x = scaled[i];
      ctx.font = '600 22px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillText(c.no + '. ' + qTypeDef(c.type).label + '（满分 ' + c.score + ' 分）', pad, y + 20);
      y += labelH;
      ctx.drawImage(x.im, pad, y, W - pad * 2, x.h);
      y += x.h + 8;
    });
    const composite = canvas.toDataURL('image/jpeg', 0.9);
    const keyText = keys.map((k) => {
      const std = k.type === 'fill'
        ? fillBlankAnswers(k).map((a, i) => `空${i + 1}：${a || '未填写'}`).join('；')
        : (k.answer || '未填写');
      const extra = k.type === 'fill' ? `；本题共 ${fillBlankCount(k)} 个空` : '';
      return `${k.no}. 【${qTypeDef(k.type).label}】满分 ${k.score} 分${extra}；标准答案/评分要点：${std}${k.kp ? '；知识点：' + k.kp : ''}`;
    }).join('\n');
    const prompt = `你是一位初中物理老师，正在批改一名学生答题卡上的主观题。只批改下面这几道题，不要改选择题。
考试：${e.name}
学生：${s.name}${s.no ? '（学号 ' + s.no + '）' : ''}

题目与评分标准：
${keyText}

只返回一个 JSON 对象，不要解释、不要 Markdown：
{"items":[{"no":31,"blanks":["空1文字","空2文字"]},{"no":34,"score":6,"note":"一句话评语"}]}
要求：
- 填空题只返回 "blanks" 数组，按空顺序填学生写的文字，由系统按标准答案判分；不要给 score。
- blanks 数组的元素个数必须正好等于题目里写的“本题共 N 个空”；一个元素只放一个空，不要把同一小题的多个空合并成一个字符串。
- 实验题/计算题按评分要点返回 "score"（0 到满分）和一句 "note"。
- 所有题号都要出现；看不清的填空对应位置填空字符串，其他题 score 填 0，并在 note 里说明。`;
    const r = await fetch(apiURL('/api/ai/grade'), {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, images: [composite] })
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.message || 'AI 评分失败');
    const items = parseSubjectiveReply(d.text, keys);
    UI.scanSubjective[sid] = { items, raw: d.text, error: '', running: false };
  } catch (err) {
    UI.scanSubjective[sid] = { items: [], error: err.message || 'AI 评分失败', running: false };
  }
  renderScan();
}

function applyScanResults() {
  const e = scanExam();
  if (!e) return;
  const byStudent = {};
  UI.scanResults.forEach((r) => { if (r.sid) (byStudent[r.sid] = byStudent[r.sid] || []).push(r); });
  const sids = Object.keys(byStudent).filter((sid) => {
    const hasChoice = byStudent[sid].some((r) => Object.keys(r.answers || {}).length > 0);
    const sug = UI.scanSubjective[sid];
    return hasChoice || (sug && (sug.items || []).length);
  });
  if (!sids.length) { toast('没有可写入的成绩：先识别选择题或先 AI 评分主观题'); return; }
  if (typeof confirm === 'function' && !confirm('写入 ' + sids.length + ' 名学生的成绩？')) return;
  const before = {};
  sids.forEach((sid) => {
    const rec = e.scores[sid] || (e.scores[sid] = { items: {}, answers: {}, total: 0, updatedAt: 0 });
    before[sid] = JSON.parse(JSON.stringify(rec));
    byStudent[sid].forEach((r) => {
      Object.keys(r.answers || {}).forEach((no) => {
        const k = (e.key || []).find((x) => +x.no === +no);
        if (!k || k.type !== 'choice') return;
        rec.answers[no] = r.answers[no];
      });
    });
    const sug = UI.scanSubjective[sid];
    if (sug && (sug.items || []).length) {
      sug.items.forEach((it) => {
        const k = (e.key || []).find((x) => +x.no === +it.no);
        if (!k || k.type === 'choice') return;
        rec.items[k.no] = clamp(roundHalf(it.score), 0, +k.score || 0);
      });
    }
    recalcExamStudent(e, sid);
  });
  e.updatedAt = Date.now();
  save();
  const mobile = /[?&]scan=/.test(location.search);
  if (mobile) {
    UI.page = 'scan';
    UI.examId = e.id;
    renderScan();
  } else {
    UI.page = 'exams';
    UI.examId = e.id;
    render();
  }
  toastAction('已写入 ' + sids.length + ' 名学生的选择题成绩', '撤销', () => {
    sids.forEach((sid) => { if (before[sid]) e.scores[sid] = before[sid]; else delete e.scores[sid]; });
    recalcExam(e); e.updatedAt = Date.now(); save();
    if (UI.page === 'exams') renderExams();
    else if (UI.page === 'scan') renderScan();
    toast('已撤销这次导入');
  }, 6000);
}

function renderExams() {
  const e = currentExam();
  if (!e) { UI.examId = null; renderExamList(); return; }
  const total = examFullScore(e);
  const entered = examEnteredCount(e);
  const avg = examAverage(e);
  const roster = examRoster(e);
  const className = examClassName(e);
  let h = `<div class="main-scroll"><div class="page-head"><div><button class="btn btn-light btn-sm" data-act="exam-back">‹ 返回</button><h1 style="margin-top:10px">${esc(e.name)}</h1><div class="sub">${esc(className)} · ${esc(e.date)} · ${esc(e.subject)} · 满分 ${total} 分 · 已录 <b id="examEntered">${entered}</b>/${roster.length} 人 · 平均 <b id="examAvg">${avg}</b> 分</div></div><div class="grow"></div>
    <button class="btn btn-light" data-act="exam-cards">打印答题卡</button>
    <button class="btn btn-light" data-act="scan-open" data-id="${e.id}">扫描阅卷</button>
    <button class="btn btn-light" data-act="ai-open" data-id="${e.id}">AI 批改</button>
    <button class="btn btn-light" data-act="exam-clone">同步到其他班</button>
    <button class="btn btn-light" data-act="exam-key">编辑答案卡</button>
    <button class="btn btn-light" data-act="exam-paste">从 Excel 粘贴成绩</button>
    <button class="btn btn-light" data-act="exam-export">${I.down}导出成绩</button>
    <button class="btn btn-light" data-act="exam-del" data-id="${e.id}">删除考试</button></div>`;
  if (!e.key.length) {
    h += `<div class="empty-state"><b>答案卡还是空的</b>点「编辑答案卡」加题号、题型、分值和标准答案，客观题才能自动判分。</div>`;
  } else {
    h += `<div class="exam-grid-wrap"><table class="exam-grid" id="examGrid"><thead><tr><th class="sticky-col">学生</th>${e.key.map((k) => `<th><b>${k.no}</b><span>${qTypeDef(k.type).short} · ${k.score}分</span></th>`).join('')}<th class="total-col">总分</th></tr></thead><tbody>`;
    roster.forEach((s) => {
      const r = examRecord(e, s.id);
      h += `<tr><td class="sticky-col"><div class="who">${avatar(s, 24)}<div><b>${esc(s.name)}</b><div class="muted" style="font-size:10.5px">${esc(s.no || '—')}</div></div></div></td>`;
      e.key.forEach((k) => {
        if (isAnswerType(k)) {
          h += `<td><input class="exam-cell ans" data-exam-no="${k.no}" data-sid="${s.id}" value="${esc(r && r.answers ? (r.answers[k.no] || '') : '')}" maxlength="200" placeholder="${k.type === 'fill' ? '空1|空2' : ''}" aria-label="${esc(s.name)} 第${k.no}题答案"></td>`;
        } else {
          h += `<td><input class="exam-cell score" type="number" inputmode="decimal" min="0" max="${k.score}" step="0.5" data-exam-no="${k.no}" data-sid="${s.id}" value="${r && r.items && r.items[k.no] !== undefined ? r.items[k.no] : ''}" aria-label="${esc(s.name)} 第${k.no}题得分"></td>`;
        }
      });
      h += `<td class="total-col" id="tot-${s.id}">${r ? r.total : '—'}</td></tr>`;
    });
    h += `</tbody></table></div>
      <div class="hw-hint" style="padding:0 2px 30px">选择题 / 填空题输入学生答案后自动判分；实验题和计算题直接填得分。填完点「导出成绩」交给年级组。</div>`;
  }
  h += `</div>`;
  $('#main').innerHTML = h;
  bindExamGrid();
}
function renderExamList() {
  const classes = examClassList();
  let filter = UI.examFilter == null ? 'all' : UI.examFilter;
  if (filter !== 'all' && filter !== '' && !examClassById(filter)) filter = 'all';
  UI.examFilter = filter;
  const all = (S.exams || []).slice().sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || (+b.createdAt || 0) - (+a.createdAt || 0));
  const list = all.filter((e) => filter === 'all' || String(e.classId || '') === filter);
  const filterOpts = [{ k: 'all', label: '全部' }, { k: '', label: '本班' }]
    .concat(classes.map((c) => ({ k: c.id, label: c.name })));
  const filterLabel = filter === 'all' ? '全部班级' : (filter === '' ? '本班' : (examClassById(filter)?.name || ''));
  let h = `<div class="main-scroll"><div class="page-head"><div><h1>成绩</h1><div class="sub">录入考试、答案卡和逐题得分；选择题 / 填空题自动判分</div></div><div class="grow"></div>
    <button class="btn btn-light" data-act="exam-classes">班级名单</button>
    <button class="btn btn-dark" data-act="exam-new">${I.plus}新建考试</button></div>`;
  h += `<div class="exam-filter"><div class="seg">${filterOpts.map((c) => `<button class="${filter === c.k ? 'on' : ''}" data-act="exam-filter" data-key="${esc(c.k)}">${esc(c.label)}</button>`).join('')}</div>
    <span class="muted" style="font-size:12px">${list.length} 场考试 · ${filterLabel}</span></div>`;
  if (!list.length) {
    h += `<div class="empty-state"><b>${filter === 'all' ? '还没有考试' : '这个班还没有考试'}</b>${filter === 'all' ? '新建考试后填答案卡，或扫描带标准答案的答题卡生成。' : '切到「全部」或新建一场属于这个班的考试。'}<div style="margin-top:12px"><button class="btn btn-dark btn-sm" data-act="exam-new">新建考试</button></div></div>`;
  } else {
    h += `<div class="exam-cards">` + list.map((e) => {
      const entered = examEnteredCount(e);
      return `<div class="exam-card">
        <div class="exam-card-main" data-act="exam-open" data-id="${e.id}">
          <div class="exam-name">${esc(e.name)}${e.classId ? `<span class="exam-class-tag">${esc(examClassName(e))}</span>` : ''}</div>
          <div class="exam-meta">${esc(e.date)} · ${esc(e.subject)} · 满分 ${examFullScore(e)} 分</div>
          <div class="exam-meta">已录 ${entered}/${examRoster(e).length} 人 · 平均 ${examAverage(e)} 分</div>
        </div>
        <div class="exam-card-acts"><button class="btn btn-light btn-sm" data-act="exam-open" data-id="${e.id}">打开</button><button class="btn btn-light btn-sm" data-act="exam-del" data-id="${e.id}">删除</button></div>
      </div>`;
    }).join('') + `</div>`;
  }
  h += `</div>`;
  $('#main').innerHTML = h;
}
/* ---------- 成绩班级管理（v0.20） ---------- */
function openExamClasses() {
  const classes = examClassList();
  const rows = classes.map((c) => {
    const n = (S.exams || []).filter((e) => e.classId === c.id).length;
    return `<div class="class-row">
      <div class="class-row-main"><b>${esc(c.name)}</b><span>${c.students.length} 人 · ${n} 场考试</span></div>
      <div class="class-row-acts">
        <button class="btn btn-light btn-sm" data-act="class-import" data-id="${c.id}">名单 / 导入</button>
        <button class="btn btn-light btn-sm" data-act="class-rollsheet" data-id="${c.id}">编号表</button>
        <button class="btn btn-light btn-sm" data-act="class-rename" data-id="${c.id}">改名</button>
        <button class="btn btn-light btn-sm" data-act="class-del" data-id="${c.id}">删除</button>
      </div>
    </div>`;
  }).join('');
  modal(`<div class="modal-head"><h2>成绩班级</h2><button class="x" data-close>${I.x}</button></div>
    <div class="modal-body">
      <div class="hw-hint">本班（${esc(S.settings.className || '')}）的学生在「学生名单」里管理，这里只放其他班。成绩班的学生只用于成绩、答题卡、扫描和 AI 批改，不会出现在教室、小组、积分或宠物里。</div>
      ${rows || '<div class="empty-state" style="padding:22px 0"><b>还没有其他班</b>在下面输入班级名称，新建后再导入名单。</div>'}
      <div class="class-new-row"><input class="inp" id="classNewName" placeholder="班级名称，如 初三（2）班" maxlength="20"><button class="btn btn-dark btn-sm" data-act="class-new">新建班级</button></div>
    </div>
    <div class="modal-foot"><button class="btn btn-light" data-close>关闭</button></div>`, 'exam-modal');
}
function createExamClass() {
  const el = $('#classNewName');
  const name = el ? el.value.trim().slice(0, 20) : '';
  if (!name) { toast('请填写班级名称'); return; }
  if (examClassList().some((c) => c.name === name)) { toast('已经有同名班级'); return; }
  if (!Array.isArray(S.examClasses)) S.examClasses = [];
  S.examClasses.push({ id: uid('xc'), name, students: [], updatedAt: Date.now() });
  save(); openExamClasses();
  toast('班级已创建，点「名单 / 导入」添加学生');
}
function parseRosterRows(text) {
  const rows = parseTable(text);
  if (!rows.length) return [];
  const head = rows[0].map((x) => String(x).replace(/\s/g, ''));
  const idx = (names) => head.findIndex((h) => names.includes(h));
  let iName = idx(['姓名', '学生姓名', '学生', '名字', 'name']);
  const iNo = idx(['学号', '编号', 'no']);
  const iSex = idx(['性别', 'sex', 'gender']);
  let data = rows;
  if (iName >= 0) data = rows.slice(1);
  else iName = 0;
  return data.map((r) => ({
    name: String(r[iName] || '').trim().slice(0, 20),
    no: iNo >= 0 ? String(r[iNo] || '').trim().slice(0, 10) : '',
    gender: iSex >= 0 ? (/女|F|female/i.test(String(r[iSex] || '')) ? 'F' : 'M') : ''
  })).filter((x) => x.name);
}
function openClassRoster(id) {
  const c = examClassById(id); if (!c) return;
  const list = c.students.slice().sort((a, b) => (+a.rollNo || 999) - (+b.rollNo || 999));
  const rows = list.map((s) => `<tr><td>${esc(rollNoOf(s) || '—')}</td><td>${esc(s.name)}</td><td>${esc(s.no || '')}</td>
    <td><button class="btn btn-light btn-sm" data-act="class-stu-del" data-id="${c.id}" data-sid="${s.id}">删除</button></td></tr>`).join('');
  modal(`<div class="modal-head"><h2>${esc(c.name)} · 名单</h2><button class="x" data-close>${I.x}</button></div>
    <div class="modal-body">
      <div class="field"><label>粘贴名单（会合并到现有名单）</label>
        <textarea class="ta" id="rosterText" style="height:110px" placeholder="每行一个姓名；也可以从 Excel 连表头粘贴：姓名  学号  性别"></textarea>
        <div class="hint">已有学生保留原编号；新学生按姓名拼音自动补两位编号。答题卡上涂的就是第一列的编号。</div></div>
      <div class="panel-row" style="margin-top:8px"><button class="btn btn-dark btn-sm" data-act="class-roster-import" data-id="${c.id}">导入 / 合并</button>
        <button class="btn btn-light btn-sm" data-act="class-rollsheet" data-id="${c.id}">打印编号表</button><span class="grow"></span><span class="muted" style="font-size:12px">共 ${list.length} 人</span></div>
      <div class="ai-table-wrap" style="margin-top:12px"><table class="ai-table"><thead><tr><th>编号</th><th>姓名</th><th>学号</th><th></th></tr></thead>
        <tbody>${rows || '<tr><td colspan="4" class="muted">还没有学生，先在上面的框里粘贴名单。</td></tr>'}</tbody></table></div>
    </div>
    <div class="modal-foot"><button class="btn btn-light" data-act="exam-classes">‹ 返回班级</button><button class="btn btn-dark" data-close>完成</button></div>`, 'exam-modal');
}
function importClassRoster(id) {
  const c = examClassById(id); if (!c) return;
  const text = $('#rosterText') ? $('#rosterText').value : '';
  const rows = parseRosterRows(text);
  if (!rows.length) { toast('没有识别到学生姓名'); return; }
  let added = 0, updated = 0;
  rows.forEach((r) => {
    let st = c.students.find((x) => x.name === r.name);
    if (!st) {
      st = { id: uid('xs'), name: r.name, no: '', gender: r.gender || 'M', rollNo: 0, updatedAt: Date.now() };
      c.students.push(st); added++;
    } else updated++;
    if (r.no) st.no = r.no;
    if (r.gender) st.gender = r.gender;
    st.updatedAt = Date.now();
  });
  assignRosterRollNos(c, true);
  c.updatedAt = Date.now();
  save(); openClassRoster(id);
  toast(`已导入：新增 ${added} 人${updated ? '，更新 ' + updated + ' 人' : ''}`);
}
function removeClassStudent(id, sid) {
  const c = examClassById(id); if (!c) return;
  const st = c.students.find((x) => x.id === sid); if (!st) return;
  if (!confirm(`从 ${c.name} 删除 ${st.name}？他在这个班考试里的成绩也会一起删除。`)) return;
  c.students = c.students.filter((x) => x.id !== sid);
  c.updatedAt = Date.now();
  (S.exams || []).forEach((e) => { if (e.classId === id && e.scores) delete e.scores[sid]; });
  save(); openClassRoster(id); toast('已删除');
}
function renameExamClass(id) {
  const c = examClassById(id); if (!c) return;
  const name = (prompt('班级名称', c.name) || '').trim().slice(0, 20);
  if (!name || name === c.name) return;
  c.name = name; c.updatedAt = Date.now();
  save(); openExamClasses(); toast('已改名');
}
function deleteExamClass(id) {
  const c = examClassById(id); if (!c) return;
  const n = (S.exams || []).filter((e) => e.classId === id).length;
  if (n) { toast(`这个班还有 ${n} 场考试，先删除考试再删班级`); return; }
  if (!confirm(`删除成绩班「${c.name}」？名单会一起删除。`)) return;
  S.examClasses = examClassList().filter((x) => x.id !== id);
  save(); openExamClasses(); toast('已删除');
}
function printClassRollSheet(id) {
  const c = examClassById(id); if (!c) return;
  const list = c.students.slice().sort((a, b) => (+a.rollNo || 999) - (+b.rollNo || 999));
  if (!list.length) { toast('这个班还没有学生'); return; }
  const rows = list.map((s) => `<tr><td>${esc(rollNoOf(s) || '—')}</td><td>${esc(s.name)}</td><td>${esc(s.no || '')}</td></tr>`).join('');
  const w = window.open('', '_blank');
  if (!w) { toast('浏览器拦截了打印窗口'); return; }
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>班级编号表</title><style>
    body{font-family:"PingFang SC","Microsoft YaHei",sans-serif;padding:24px;color:#171717}
    h1{font-size:20px;text-align:center;margin:0 0 4px}p{text-align:center;color:#777;margin:0 0 16px;font-size:12px}
    table{width:100%;border-collapse:collapse;font-size:13px}th,td{padding:6px 8px;border-bottom:1px solid #ddd;text-align:left}
    @media print{body{padding:0}}</style></head><body>
    <h1>${esc(c.name)} · 学生编号表</h1><p>按编号排序 · 答题卡上涂两位编号</p>
    <table><thead><tr><th>编号</th><th>姓名</th><th>学号</th></tr></thead><tbody>${rows}</tbody></table></body></html>`);
  w.document.close();
  setTimeout(() => { try { w.print(); } catch (e) { } }, 300);
}
function bindExamGrid() {
  const grid = $('#examGrid'); if (!grid) return;
  const syncStats = () => {
    const e = currentExam(); if (!e) return;
    const en = $('#examEntered'), av = $('#examAvg');
    if (en) en.textContent = examEnteredCount(e);
    if (av) av.textContent = examAverage(e);
  };
  grid.addEventListener('input', (ev) => {
    const el = ev.target.closest('[data-exam-no]');
    if (!el) return;
    const e = currentExam(); if (!e) return;
    const sid = el.dataset.sid, no = +el.dataset.examNo;
    const r = examSetCell(e, sid, no, el.value);
    const tot = $('#tot-' + sid);
    if (tot) tot.textContent = r ? r.total : '—';
    syncStats();
  });
  grid.addEventListener('change', (ev) => {
    const el = ev.target.closest('.exam-cell.score');
    if (!el) return;
    const e = currentExam(); if (!e) return;
    const k = e.key.find((x) => +x.no === +el.dataset.examNo);
    if (!k) return;
    if (el.value !== '' && (+el.value > +k.score || +el.value < 0)) {
      el.value = clamp(roundHalf(+el.value || 0), 0, +k.score);
      examSetCell(e, el.dataset.sid, +el.dataset.examNo, el.value);
      const r = e.scores[el.dataset.sid];
      const tot = $('#tot-' + el.dataset.sid);
      if (tot) tot.textContent = r ? r.total : '—';
      syncStats();
    }
  });
}
function openExamNew() {
  const classes = examClassList();
  const def = UI.examFilter && examClassById(UI.examFilter) ? [UI.examFilter] : [''];
  const opts = [{ id: '', label: `本班 · ${S.settings.className || ''}` }]
    .concat(classes.map((c) => ({ id: c.id, label: `${c.name}（${c.students.length} 人）` })));
  const checks = opts.map((c) => `<label><input type="checkbox" class="ex-class" value="${c.id}" ${def.includes(c.id) ? 'checked' : ''}> ${esc(c.label)}</label>`).join('');
  modal(`<div class="modal-head"><h2>新建考试</h2><button class="x" data-close>${I.x}</button></div>
    <div class="modal-body"><div class="form-grid">
      <div class="field full"><label>考试名称 <span style="color:var(--red)">*</span></label><input class="inp" id="exName" maxlength="40" placeholder="如：期中考试 / 第十四章单元测"></div>
      <div class="field"><label>日期</label><input class="inp" id="exDate" type="date" value="${dstr()}"></div>
      <div class="field full"><label>成绩班级（可以多选）</label>
        <div class="class-checks" id="exClassChecks">${checks}</div>
        <div class="panel-row" style="margin-top:8px"><button class="btn btn-light btn-sm" data-act="ex-class-all" data-target="exClassChecks">全选</button><button class="btn btn-light btn-sm" data-act="ex-class-none" data-target="exClassChecks">清空</button></div>
      </div>
    </div>
    <div class="hw-hint">勾选几个班，就会在每个班各建一份这场考试；答案卡是共用的，保存一次会同步到同组所有班级。其他班的名单在「班级名单」里导入，只用于成绩，不进教室。</div></div>
    <div class="modal-foot"><button class="btn btn-light" data-close>取消</button><button class="btn btn-dark" data-act="exam-create">创建考试</button></div>`, 'exam-modal');
  setTimeout(() => { const el = $('#exName'); if (el) el.focus(); }, 50);
}
function createExam() {
  const name = $('#exName').value.trim().slice(0, 40);
  if (!name) { toast('请填写考试名称'); return; }
  const picks = $$('#exClassChecks .ex-class:checked').map((el) => el.value);
  if (!picks.length) { toast('至少勾选一个班级'); return; }
  const date = $('#exDate').value || dstr();
  const groupId = uid('eg');
  const created = picks.map((classId) => ({
    id: uid('ex'), name, date, subject: S.settings.subject || '物理', classId, groupId,
    key: [], choiceScore: 2, scores: {}, createdAt: Date.now(), updatedAt: Date.now()
  }));
  S.exams.push(...created);
  UI.examId = created[0].id;
  UI.page = 'exams';
  save(); closeModal(); render();
  setTimeout(() => openExamKey(), 120);
  toast(created.length > 1 ? `已为 ${created.length} 个班创建考试，答案卡保存后会同步` : '考试已创建，请填写答案卡');
}
function examGroupUsedClassIds(e) {
  const used = new Set();
  (S.exams || []).forEach((x) => {
    if (!x) return;
    if (x.id === e.id || (e.groupId && x.groupId === e.groupId)) used.add(String(x.classId || ''));
  });
  if (!e.groupId) used.add(String(e.classId || ''));
  return used;
}
function openExamClone() {
  const e = currentExam(); if (!e) return;
  const used = examGroupUsedClassIds(e);
  const opts = [{ id: '', label: `本班 · ${S.settings.className || ''}` }]
    .concat(examClassList().map((c) => ({ id: c.id, label: `${c.name}（${c.students.length} 人）` })))
    .filter((c) => !used.has(c.id));
  if (!opts.length) { toast('所有班级都已有这场考试'); return; }
  const checks = opts.map((c) => `<label><input type="checkbox" class="ex-class" value="${c.id}"> ${esc(c.label)}</label>`).join('');
  modal(`<div class="modal-head"><h2>同步到其他班</h2><button class="x" data-close>${I.x}</button></div>
    <div class="modal-body">
      <div class="hw-hint">把「${esc(e.name)}」复制到勾选的班级。答案卡和分值会一起复制，成绩从空白开始；以后改答案卡会同步到同组所有班级。</div>
      <div class="field full"><label>选择班级（可多选）</label>
        <div class="class-checks" id="exCloneChecks">${checks}</div>
        <div class="panel-row" style="margin-top:8px"><button class="btn btn-light btn-sm" data-act="ex-class-all" data-target="exCloneChecks">全选</button><button class="btn btn-light btn-sm" data-act="ex-class-none" data-target="exCloneChecks">清空</button></div>
      </div>
    </div>
    <div class="modal-foot"><button class="btn btn-light" data-close>取消</button><button class="btn btn-dark" data-act="exam-clone-do">同步</button></div>`, 'exam-modal');
}
function cloneExamToClasses() {
  const e = currentExam(); if (!e) return;
  const picks = $$('#exCloneChecks .ex-class:checked').map((el) => el.value);
  if (!picks.length) { toast('至少勾选一个班级'); return; }
  if (!e.groupId) { e.groupId = uid('eg'); e.updatedAt = Date.now(); }
  const cardBase = e.card ? JSON.parse(JSON.stringify(e.card)) : null;
  const created = picks.map((classId) => {
    const c = classId ? examClassById(classId) : null;
    const roster = c ? c.students : S.students;
    const out = {
      id: uid('ex'), name: e.name, date: e.date, subject: e.subject, classId, groupId: e.groupId,
      key: JSON.parse(JSON.stringify(e.key || [])), choiceScore: e.choiceScore || 2,
      scores: {}, createdAt: Date.now(), updatedAt: Date.now()
    };
    if (cardBase) {
      out.card = Object.assign({}, cardBase, { studentCount: roster.length, className: c ? c.name : (S.settings.className || '') });
    }
    return out;
  });
  S.exams.push(...created);
  save(); closeModal(); renderExams();
  toast(`已同步到 ${created.length} 个班，答案卡共用`);
}
function keyScanPrompt() {
  return `这是一张教师版、印有标准答案的答题卡（或参考答案），不是学生作答卡。请识别每道题的题号、题型、满分和标准答案。
只返回一个 JSON 对象，不要解释、不要加 Markdown 代码块：
{"items":[{"no":1,"type":"choice","score":2,"answer":"A"}]}

要求：
- type 只能是 choice（选择）、fill（填空）、experiment（实验）、calc（计算）。
- 选择题 answer 填 A/B/C/D；填空题 answer 按空用 | 分隔（如 10.0|投影仪|65）；同一空有多个可接受答案时用；隔开（如 能；成像稳定），不要把不同空的答案用；连接；实验题和计算题 answer 填参考答案或评分要点。
- 如果卡上印了每题分值，score 填该分值；没有就按 选择/填空 2 分、实验/计算 6 分。
- 所有题号都要出现；看不清的 answer 留空，并在 note 里说明。`;
}
function keyScanType(type, answer) {
  const s = String(type || '').trim();
  const t = s.toLowerCase();
  if (t === 'choice' || t === 'single_choice' || /选择|单选/.test(s)) return 'choice';
  if (t === 'fill' || t === 'fill_blank' || /填空/.test(s)) return 'fill';
  if (t === 'experiment' || /实验|探究/.test(s)) return 'experiment';
  if (t === 'calc' || t === 'calculation' || /计算/.test(s)) return 'calc';
  if (/^[A-D]$/i.test(String(answer || '').trim())) return 'choice';
  return 'fill';
}
function parseKeyCardText(text) {
  let s = String(text || '').trim();
  if (!s) throw new Error('还没有粘贴 AI 回复');
  s = s.replace(/```(?:json)?/gi, '').replace(/```/g, '').trim();
  const a = s.indexOf('{'), b = s.lastIndexOf('}');
  if (a < 0 || b <= a) throw new Error('没有找到 JSON，请把 AI 返回的整个 JSON 粘进来');
  let data;
  try { data = JSON.parse(s.slice(a, b + 1)); }
  catch (err) { throw new Error('JSON 格式不对：' + (err.message || '解析失败')); }
  const raw = Array.isArray(data.items) ? data.items : (Array.isArray(data.questions) ? data.questions : []);
  if (!raw.length) throw new Error('JSON 里没有 items / questions 题目列表');
  const items = raw.map((it, i) => {
    if (!it || typeof it !== 'object') return null;
    const no = Math.max(1, Math.floor(+it.no || i + 1));
    const answer = String(it.answer == null ? '' : it.answer).trim().slice(0, 500);
    const type = keyScanType(it.type, answer);
    let score = parseFloat(it.score);
    if (!isFinite(score) || score <= 0) score = type === 'choice' || type === 'fill' ? 2 : 6;
    score = clamp(roundHalf(score), 0.5, 100);
    const out = { no, type, score, answer, note: String(it.note || '').trim().slice(0, 200) };
    if (type === 'fill') {
      const pieces = answer.split(/[|｜]/).map((x) => x.trim());
      if (pieces.length > 1) { out.blanks = pieces.length; out.blankAnswers = pieces; }
    }
    return out;
  }).filter(Boolean).sort((x, y) => x.no - y.no);
  if (!items.length) throw new Error('没有识别到有效的题目');
  return { items };
}
function openKeyScan() {
  const e = currentExam(); if (!e) return;
  UI.keyScanMode = 'api';
  UI.keyScanImages = [];
  UI.keyScanReply = '';
  UI.keyScanParsed = null;
  UI.keyScanError = '';
  UI.keyScanRunning = false;
  renderKeyScan();
}
function renderKeyScan() {
  const e = currentExam(); if (!e) return;
  const photos = UI.keyScanImages.map((src, i) => `<div class="ai-photo"><img src="${src}" alt="答案卡 ${i + 1}"><button data-act="ks-photo-rm" data-i="${i}" title="移除">${I.x}</button></div>`).join('');
  let html = `<div class="modal-head"><h2>扫描答案卡 · ${esc(e.name)}</h2><button class="x" data-close>${I.x}</button></div>
    <div class="modal-body">
      <div class="seg ai-mode-tabs"><button class="${UI.keyScanMode === 'api' ? 'on' : ''}" data-act="ks-mode" data-mode="api">API 直连</button><button class="${UI.keyScanMode === 'copy' ? 'on' : ''}" data-act="ks-mode" data-mode="copy">复制提示词</button></div>`;
  if (UI.keyScanMode === 'api') {
    html += aiPageStatusHtml() + `<div class="panel">
      <div class="panel-title">1. 拍带标准答案的答题卡</div>
      <div class="panel-sub">请上传教师版/带标准答案的答题卡，不要传学生作答卡；1–3 张，要能看清题号、分值和标准答案。照片不保存。</div>
      <input type="file" id="ksPhotoFile" accept="image/*" multiple hidden>
      <div class="panel-row" style="flex-wrap:wrap"><button class="btn btn-light btn-sm" data-act="ks-photo-pick">${I.up}拍照 / 选择图片</button><span class="muted" style="font-size:12px">已选 ${UI.keyScanImages.length} / 3 张</span><span class="grow"></span><button class="btn btn-dark btn-sm" data-act="ks-run" ${UI.keyScanImages.length && !UI.keyScanRunning ? '' : 'disabled'}>${UI.keyScanRunning ? '识别中…' : '开始识别答案卡'}</button></div>
      ${photos ? `<div class="ai-photos">${photos}</div>` : ''}
      ${UI.keyScanRunning ? '<div class="ai-running"><i></i>正在请求 AI 识别题号、分值和答案…</div>' : ''}
    </div>`;
  } else {
    html += `<div class="panel"><div class="panel-title">1. 复制提示词</div><div class="panel-sub">把提示词和带标准答案的答题卡照片一起发给豆包、Kimi、DeepSeek 等。</div>
      <textarea class="ta ai-prompt" id="ksPrompt" readonly>${esc(keyScanPrompt())}</textarea>
      <div class="panel-row" style="justify-content:flex-end;margin-top:8px"><button class="btn btn-dark" data-act="ks-copy">复制提示词</button></div></div>
      <div class="panel"><div class="panel-title">2. 粘贴 AI 回复</div>
      <textarea class="ta ai-reply" id="ksReply" placeholder='把 AI 返回的 JSON 粘到这里'>${esc(UI.keyScanReply)}</textarea>
      <div class="panel-row" style="justify-content:flex-end;margin-top:8px"><button class="btn btn-dark" data-act="ks-parse">解析答案卡</button></div></div>`;
  }
  if (UI.keyScanError) html += `<div class="panel ai-error"><b>没有解析成功</b><br>${esc(UI.keyScanError)}</div>`;
  if (UI.keyScanParsed) {
    const rows = UI.keyScanParsed.items.map((it) => `<tr><td>${it.no}</td><td>${qTypeDef(it.type).label}</td><td>${it.score}</td><td class="ans">${esc(it.answer || '—')}</td><td>${esc(it.note || '')}</td></tr>`).join('');
    html += `<div class="panel"><div class="panel-title">核对答案卡</div>
      <div class="ai-table-wrap"><table class="ai-table"><thead><tr><th>题号</th><th>题型</th><th>满分</th><th>标准答案 / 评分要点</th><th>备注</th></tr></thead><tbody>${rows}</tbody></table></div>
      <div class="hw-hint">导入后会覆盖当前答案卡；导入后仍可以在答案卡里逐题改。</div>
      <div class="panel-row" style="justify-content:flex-end;margin-top:12px"><button class="btn btn-dark" data-act="ks-apply">导入答案卡</button></div></div>`;
  }
  html += `</div><div class="modal-foot"><button class="btn btn-light" data-close>取消</button></div>`;
  modal(html, 'exam-key-modal');
  const file = $('#ksPhotoFile');
  if (file) file.addEventListener('change', async () => {
    const files = Array.from(file.files || []);
    file.value = '';
    await addKeyScanPhotos(files);
  });
}
async function addKeyScanPhotos(files) {
  const room = 3 - UI.keyScanImages.length;
  if (room <= 0) { toast('最多 3 张'); return; }
  const list = Array.from(files || []).slice(0, room);
  if (!list.length) return;
  toast('正在压缩图片…');
  for (const f of list) {
    try { UI.keyScanImages.push(await compressImage(f, 1600)); } catch (e) { }
  }
  renderKeyScan();
}
function parseKeyScanReply() {
  const el = $('#ksReply'); if (el) UI.keyScanReply = el.value;
  try { UI.keyScanParsed = parseKeyCardText(UI.keyScanReply); UI.keyScanError = ''; }
  catch (e) { UI.keyScanParsed = null; UI.keyScanError = e.message || '解析失败'; }
  renderKeyScan();
}
function startKeyScan() {
  const e = currentExam(); if (!e) return;
  if (!AI_CFG.configured) { toast('先在办公电脑的「设置 → AI 接口」配置'); return; }
  if (!UI.keyScanImages.length) { toast('先拍照或选择答案卡'); return; }
  if (UI.keyScanRunning) return;
  UI.keyScanRunning = true; UI.keyScanError = ''; UI.keyScanParsed = null;
  renderKeyScan();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ((AI_CFG.timeout || 90) + 15) * 1000);
  fetch(apiURL('/api/ai/grade'), {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt: keyScanPrompt(), images: UI.keyScanImages }),
    signal: controller.signal
  }).then(async (r) => {
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.message || (d.error === 'busy' ? '上一份还在处理，请稍等' : '请求失败'));
    UI.keyScanReply = String(d.text || '');
    UI.keyScanParsed = parseKeyCardText(UI.keyScanReply);
    UI.keyScanError = '';
  }).catch((err) => {
    UI.keyScanParsed = null;
    UI.keyScanError = err && err.name === 'AbortError' ? '识别超时，请重试或换一张更清楚的照片' : (err.message || '请求失败');
  }).finally(() => {
    clearTimeout(timer); UI.keyScanRunning = false; renderKeyScan();
  });
}
function applyKeyScan() {
  const e = currentExam(); if (!e || !UI.keyScanParsed) return;
  e.key = UI.keyScanParsed.items.map((it, i) => {
    const out = { no: i + 1, type: it.type, score: it.score, answer: it.answer, kp: '' };
    if (it.type === 'fill') {
      if (it.blanks) out.blanks = it.blanks;
      if (Array.isArray(it.blankAnswers)) out.blankAnswers = it.blankAnswers;
    }
    return out;
  });
  recalcExam(e); save(); closeModal(); openExamKey();
  toast('答案卡已生成，请核对后保存');
}

function openExamKey() {
  const e = currentExam(); if (!e) return;
  const firstChoice = (e.key || []).find((k) => k.type === 'choice');
  if (!e.choiceScore) e.choiceScore = (firstChoice && +firstChoice.score) || 2;
  const rows = (e.key.length ? e.key : [{ no: 1, type: 'choice', score: e.choiceScore, answer: '' }]).map((k) => keyRowHtml(k)).join('');
  modal(`<div class="modal-head"><h2>${esc(e.name)} · 答案卡</h2><button class="x" data-close>${I.x}</button></div>
    <div class="modal-body">
      <div class="field" style="max-width:240px"><label>选择题统一分值</label><input class="inp" id="keyChoiceScore" type="number" min="0.5" max="100" step="0.5" value="${e.choiceScore || 2}"></div>
      <div class="key-head"><span>题号</span><span>题型</span><span>满分</span><span>标准答案 / 评分要点</span><span></span></div>
      <div id="keyRows">${rows}</div>
      <div class="panel-row" style="margin-top:10px"><button class="btn btn-dark btn-sm" data-act="exam-key-scan">扫描答案卡生成</button><button class="btn btn-light btn-sm" data-act="key-add">${I.plus}添加一题</button><span class="grow"></span><span class="muted" style="font-size:11.5px">修改后保存，客观题会按学生已录答案重新判分</span></div>
      <div class="hw-hint">选择题分值统一用上面的设置。填空题：空数填 1 表示整题 1 个空；要分小题就填 1,2,1（第 1 小题 1 空、第 2 小题 2 空、第 3 小题 1 空）。答案按空用 | 分隔，如 10.0|投影仪|65。同一空有多个可接受答案，用；隔开，如 不能|能；成像稳定|清洁无污染（学生写其中任意一个都算对）。实验题和计算题这里写评分要点，学生得分在成绩表里直接填。</div>
    </div>
    <div class="modal-foot"><button class="btn btn-light" data-close>取消</button><button class="btn btn-dark" data-act="exam-key-save">保存答案卡</button></div>`, 'exam-key-modal');
  renumberKeyRows();
  bindKeyTypeEvents();
}
function bindKeyTypeEvents() {
  const wrap = $('#keyRows');
  if (!wrap || wrap.dataset.keyTypeBound) return;
  wrap.dataset.keyTypeBound = '1';
  wrap.addEventListener('change', (ev) => {
    const sel = ev.target && ev.target.closest ? ev.target.closest('[data-key-type]') : null;
    if (!sel) return;
    const row = sel.closest('.key-row');
    if (!row) return;
    const type = qTypeDef(sel.value).k;
    const scoreEl = row.querySelector('[data-key-score]');
    const answerEl = row.querySelector('[data-key-answer]');
    const blanksEl = row.querySelector('[data-key-blanks]');
    const scoresEl = row.querySelector('[data-key-blank-scores]');
    const k = {
      type,
      score: type === 'choice' ? (currentExam()?.choiceScore || 2) : (+scoreEl?.value || 2),
      answer: answerEl ? answerEl.value : ''
    };
    if (type === 'fill') {
      const raw = String(blanksEl ? blanksEl.value : '1').trim();
      if (raw.includes(',')) {
        const parts = raw.split(',').map((x) => ({ blanks: clamp(Math.round(+x || 1), 1, 15) }));
        k.parts = parts;
        k.blanks = parts.reduce((a, p) => a + p.blanks, 0);
      } else {
        k.blanks = clamp(Math.round(+raw || 1), 1, 15);
      }
      const sc = String(scoresEl ? scoresEl.value : '').split(/[|｜]/).map((x) => r1(+x || 0)).filter((x) => x > 0);
      if (sc.length) k.blankScores = sc;
    }
    row.outerHTML = keyRowHtml(k);
    renumberKeyRows();
  });
  if (!wrap.dataset.keyFillBound) {
    wrap.dataset.keyFillBound = '1';
    wrap.addEventListener('input', (ev) => {
      const t = ev.target;
      if (!t || !t.matches || !t.matches('[data-key-answer],[data-key-blanks]')) return;
      const row = t.closest('.key-row');
      const prev = row && row.querySelector('[data-key-preview]');
      if (!prev) return;
      const answerEl = row.querySelector('[data-key-answer]');
      const blanksEl = row.querySelector('[data-key-blanks]');
      prev.innerHTML = fillPreviewHtml(answerEl ? answerEl.value : '', blanksEl ? blanksEl.value : '1');
    });
  }
}
function fillBlanksFromText(raw) {
  const s = String(raw == null ? '' : raw).trim();
  if (!s) return 1;
  if (s.includes(',')) return clamp(s.split(',').reduce((a, x) => a + Math.max(1, Math.round(+x || 1)), 0), 1, 15);
  return clamp(Math.round(+s || 1), 1, 15);
}
function fillAltList(seg) {
  return String(seg == null ? '' : seg).split(/[；;]/).map((x) => x.trim()).filter(Boolean);
}
function fillPreviewHtml(answer, blanksRaw) {
  const text = String(answer == null ? '' : answer).trim();
  const segs = text ? text.split(/[|｜]/).map((x) => x.trim()) : [];
  const blanks = fillBlanksFromText(blanksRaw);
  if (!segs.length) return `共 ${blanks} 空，还没有填答案`;
  if (blanks === 1) {
    const alts = segs.length > 1 ? segs : fillAltList(segs[0]);
    const shown = alts.map((x) => `<span class="alt">${esc(x)}</span>`).join(' / ') || '—';
    const multiHint = segs.length > 1
      ? ` <span class="tip">· 如果是 ${segs.length} 个空，请把空数改成 ${segs.length}；同一空的多个答案用；隔开</span>`
      : '';
    return `1 空 · 可接受答案：${shown}${multiHint}`;
  }
  if (segs.length !== blanks) {
    return `<span class="warn">答案有 ${segs.length} 段，但空数是 ${blanks}。同一空的多个答案请用；隔开，如 能；成像稳定</span>`;
  }
  return segs.map((seg, i) => {
    const alts = fillAltList(seg);
    const val = alts.length ? alts.map((x) => `<span class="alt">${esc(x)}</span>`).join(' 或 ') : '<span class="warn">空</span>';
    return `空${i + 1}：${val}`;
  }).join(' · ');
}
function keyRowHtml(k) {
  const isFill = k.type === 'fill';
  const parts = fillParts(k);
  const blanksText = parts ? parts.map((p) => p.blanks).join(',') : String(fillBlankCount(k));
  const answers = isFill ? fillBlankAnswers(k).join('|') : (k.answer || '');
  const blankScores = isFill && Array.isArray(k.blankScores) ? k.blankScores.join('|') : '';
  return `<div class="key-row">
    <span class="key-no">1</span>
    <select class="sel" data-key-type>${Q_TYPES.map((t) => `<option value="${t.k}" ${k.type === t.k ? 'selected' : ''}>${t.label}</option>`).join('')}</select>
    <input class="inp" type="number" min="0.5" max="100" step="0.5" data-key-score value="${k.type === 'choice' ? (currentExam()?.choiceScore || 2) : (k.score || 2)}">
    <div class="key-answer-cell">
      <input class="inp" data-key-answer value="${esc(answers)}" placeholder="${isFill ? '按空用 | 分隔，如 10.0|投影仪|65；同一空多个答案用；隔开' : '如 B / 3 / 评分要点'}" maxlength="500">
      <div class="key-fill-extra${isFill ? '' : ' hide'}">
        <input class="inp" data-key-blanks value="${esc(blanksText)}" placeholder="1 或 1,2,1" title="空数或各小题空数">
        <input class="inp" data-key-blank-scores value="${esc(blankScores)}" placeholder="每空分值 2|2（留空=平均）">
      </div>
      ${isFill ? `<div class="key-fill-preview" data-key-preview>${fillPreviewHtml(answers, blanksText)}</div>` : ''}
    </div>
    <button class="key-x" data-act="key-del" title="删除这一题">${I.x}</button>
  </div>`;
}
function renumberKeyRows() { $$('#keyRows .key-row').forEach((row, i) => { const n = row.querySelector('.key-no'); if (n) n.textContent = i + 1; }); }
function saveExamKey() {
  const e = currentExam(); if (!e) return;
  const choiceScore = clamp(roundHalf(+($('#keyChoiceScore') ? $('#keyChoiceScore').value : e.choiceScore) || 2), 0.5, 100);
  let keyError = '';
  const rows = $$('#keyRows .key-row').map((row, i) => {
    const type = qTypeDef(row.querySelector('[data-key-type]').value).k;
    const rawScore = clamp(roundHalf(+row.querySelector('[data-key-score]').value || choiceScore), 0.5, 100);
    let answer = String(row.querySelector('[data-key-answer]').value || '').trim().slice(0, 500);
    const kp = e.key[i] ? e.key[i].kp : '';
    if (type === 'choice') {
      return { no: i + 1, type, score: choiceScore, answer, kp };
    }
    if (type === 'fill') {
      const blanksEl = row.querySelector('[data-key-blanks]');
      const scoresEl = row.querySelector('[data-key-blank-scores]');
      const rawBlanks = String(blanksEl ? blanksEl.value : '').trim();
      let parts = null;
      let blanks = 1;
      if (rawBlanks.includes(',')) {
        let left = 15;
        parts = [];
        rawBlanks.split(',').forEach((x) => {
          if (left <= 0) return;
          const n = Math.min(left, clamp(Math.round(+x || 1), 1, 15));
          parts.push({ blanks: n });
          left -= n;
        });
        if (!parts.length) parts = [{ blanks: 1 }];
        blanks = parts.reduce((a, p) => a + p.blanks, 0);
      } else {
        blanks = clamp(Math.round(+rawBlanks || 1), 1, 15);
      }
      if (answer && blanks > 1) {
        const segs = answer.split(/[|｜]/).map((x) => x.trim());
        if (segs.length !== blanks) {
          keyError = `第 ${i + 1} 题：答案有 ${segs.length} 段，但空数是 ${blanks}。同一空的多个答案请用；隔开，如 能；成像稳定`;
          return null;
        }
      }
      let answers = blanks > 1 ? answer.split(/[|｜]/).map((x) => x.trim()) : [answer];
      while (answers.length < blanks) answers.push('');
      answers = answers.slice(0, blanks);
      let scores = String(scoresEl ? scoresEl.value : '').split('|').map((x) => r1(+x || 0)).filter((x) => x > 0);
      if (scores.length !== blanks) scores = splitScore(rawScore, blanks);
      const total = r1(scores.reduce((a, x) => a + x, 0));
      const out = { no: i + 1, type, score: total, answer: answers.join('|'), blanks, blankAnswers: answers, blankScores: scores, kp };
      if (parts) out.parts = parts;
      return out;
    }
    return { no: i + 1, type, score: rawScore, answer, kp };
  });
  if (keyError) { toast(keyError); return; }
  if (!rows.length) { toast('答案卡至少保留一道题'); return; }
  e.choiceScore = choiceScore;
  e.key = rows;
  recalcExam(e);
  let synced = 0;
  if (e.groupId) {
    (S.exams || []).forEach((x) => {
      if (!x || x.id === e.id || x.groupId !== e.groupId) return;
      x.choiceScore = choiceScore;
      x.key = JSON.parse(JSON.stringify(rows));
      recalcExam(x);
      synced++;
    });
  }
  save(); closeModal(); renderExams();
  toast(synced ? `答案卡已保存，已同步到同组 ${synced} 个班` : '答案卡已保存，客观题已重新判分');
}
function openExamPaste() {
  const e = currentExam(); if (!e) return;
  if (!e.key.length) { toast('先编辑答案卡'); return; }
  const cols = e.key.map((k) => `第${k.no}题`).join('\t');
  modal(`<div class="modal-head"><h2>从 Excel 粘贴成绩</h2><button class="x" data-close>${I.x}</button></div>
    <div class="modal-body">
      <div class="field"><label>连表头一起复制；第一列学号或姓名，后面按题号顺序</label>
        <textarea class="ta" id="exPasteText" style="height:180px" placeholder="学号\t姓名\t${cols}\n01\t张三\tB\t2\t6"></textarea>
        <div class="hint">客观题填学生答案（如 B、3.5），实验题和计算题填得分。表头顺序不限，只要能找到「学号 / 姓名」和题号列。</div>
      </div>
    </div>
    <div class="modal-foot"><button class="btn btn-light" data-close>取消</button><button class="btn btn-dark" data-act="exam-paste-do">导入</button></div>`, 'exam-modal');
}
function doExamPaste() {
  const e = currentExam(); if (!e) return;
  const rows = parseTable($('#exPasteText') ? $('#exPasteText').value : '');
  if (rows.length < 2) { toast('没有识别到成绩'); return; }
  const head = rows[0].map((x) => x.replace(/\s/g, ''));
  const iNo = head.findIndex((h) => ['学号', '编号', 'no'].includes(h));
  const iName = head.findIndex((h) => ['姓名', '学生姓名', 'name'].includes(h));
  const hasHead = iNo >= 0 || iName >= 0 || head.some((h) => /^第?\d+题?$/.test(h));
  let dataRows = rows.slice(1);
  if (!hasHead) dataRows = rows;
  const hNo = hasHead ? iNo : 0;
  const hName = hasHead ? iName : 1;
  // 题号列：优先按表头里的数字，否则按答案卡顺序
  let colFor = e.key.map(() => -1);
  if (hasHead) {
    e.key.forEach((k, i) => {
      const j = head.findIndex((h) => h === String(k.no) || h === `第${k.no}题` || h === `第${k.no}题答案` || h === `第${k.no}题得分`);
      if (j >= 0) colFor[i] = j;
    });
  }
  if (colFor.every((j) => j < 0)) {
    const start = Math.max(hNo, hName) + 1;
    colFor = e.key.map((k, i) => start + i);
  }
  let matched = 0, filled = 0, missed = [];
  dataRows.forEach((r) => {
    const no = hNo >= 0 ? String(r[hNo] || '').trim() : '';
    const nm = hName >= 0 ? String(r[hName] || '').trim() : '';
    let st = null;
    const roster = examRoster(e);
    if (no) st = roster.find((s) => String(s.no || '') === no);
    if (!st && nm) st = roster.find((s) => s.name === nm);
    if (!st) { if (nm || no) missed.push(nm || no); return; }
    matched++;
    const rec = e.scores[st.id] || (e.scores[st.id] = { items: {}, answers: {}, total: 0, updatedAt: 0 });
    e.key.forEach((k, i) => {
      const j = colFor[i];
      if (j < 0) return;
      const v = String(r[j] == null ? '' : r[j]).trim();
      if (!v) return;
      if (isAnswerType(k)) rec.answers[k.no] = v;
      else rec.items[k.no] = clamp(roundHalf(+v || 0), 0, +k.score);
      filled++;
    });
    recalcExamStudent(e, st.id);
  });
  e.updatedAt = Date.now();
  save(); closeModal(); renderExams();
  toast(`已导入 ${matched} 人、${filled} 个成绩${missed.length ? '；未对上：' + missed.slice(0, 5).join('、') : ''}`);
}
function exportExam() {
  const e = currentExam(); if (!e) return;
  const rows = [['学号', '姓名'].concat(e.key.map((k) => `第${k.no}题`), ['总分'])];
  examRoster(e).forEach((s) => {
    const r = examRecord(e, s.id) || {};
    rows.push([s.no, s.name].concat(e.key.map((k) => (r.items && r.items[k.no] !== undefined ? r.items[k.no] : '')), [r.total === undefined ? '' : r.total]));
  });
  downloadFile(`${examClassName(e)}-${e.name}-成绩.csv`, toCSV(rows), 'text/csv;charset=utf-8');
  toast('成绩已导出');
}
function deleteExam(id) {
  const e = examById(id); if (!e) return;
  if (!confirm(`删除考试「${e.name}」？答案卡和已录成绩会一起删除。`)) return;
  S.exams = S.exams.filter((x) => x.id !== id);
  if (!Array.isArray(S.examsDeleted)) S.examsDeleted = [];
  if (!S.examsDeleted.includes(id)) S.examsDeleted.push(id);
  if (S.examsDeleted.length > 500) S.examsDeleted = S.examsDeleted.slice(-500);
  if (UI.examId === id) UI.examId = null;
  save(); render(); toast('考试已删除');
}

function compressImage(file, max) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const scale = Math.min(1, (max || 1000) / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); ctx.drawImage(img, 0, 0, w, h);
        resolve(c.toDataURL('image/jpeg', 0.75));
      } finally { URL.revokeObjectURL(url); }
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('image')); };
    img.src = url;
  });
}

/* =========================================================
   v0.12 AI 批改（复制提示词）
   不直接调用 API：工作台生成提示词，老师把提示词和答卷照片
   发给豆包 / Kimi / DeepSeek 等能看图的 AI，再把 JSON 粘回来。
   ========================================================= */
function aiExam() {
  const list = (S.exams || []).slice().sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  return list.find((e) => e.id === UI.aiExamId) || list[0] || null;
}
function studentGraded(e, sid) {
  const r = examRecord(e, sid);
  if (!r) return false;
  return Object.keys(r.answers || {}).some((k) => String(r.answers[k] || '').trim()) || Object.keys(r.items || {}).length > 0;
}
function nextUngraded(e, afterSid) {
  const roster = examRoster(e);
  const i = roster.findIndex((s) => s.id === afterSid);
  for (let n = 1; n <= roster.length; n++) {
    const st = roster[(i + n + roster.length) % roster.length];
    if (st && !studentGraded(e, st.id)) return st;
  }
  return null;
}
function aiPromptFor(e, st) {
  const key = (e.key || []).map((k) => {
    const std = k.type === 'fill'
      ? fillBlankAnswers(k).map((a, i) => `空${i + 1}：${fillAltList(a).join(' 或 ') || '未填写'}`).join('；')
      : (k.answer || '未填写');
    return `${k.no}. 【${qTypeDef(k.type).label}】满分 ${k.score} 分；标准答案/评分要点：${std}`;
  }).join('\n');
  return `你是一位初中物理老师，正在批改一份学生答卷。请只批改下面这一位学生，不要批改照片里的其他同学。

考试：${e.name}
学生：${st.name}${st.no ? `（学号 ${st.no}）` : ''}
满分：${examFullScore(e)} 分

题目与评分标准：
${key}

我会随后发送这名学生的答卷照片（可能 1-2 张）。请按题号逐题批改，并只返回一个 JSON 对象，不要加解释、不要加 Markdown 代码块：
{"student":"${st.no || st.name}","items":[{"no":1,"answer":"学生写的内容","score":3,"max":3,"confidence":0.95,"note":""}]}

要求：
- 所有题号都要出现；没有作答的题 score 填 0。
- 选择题：请逐题放大核对涂黑位置，answer 只填实际涂黑的字母（如 B）；不确定时 confidence 低于 0.6，不要猜。
- 填空题：answer 按空用 | 分隔（如 220|串联）；标准答案里同一空用；分隔的多个写法都算对（如 能；成像稳定），学生写出其中任意一个就给该空的分；允许 220 和 220.0 这类等价写法。
- 实验题、计算题：answer 填学生关键步骤摘要，score 按评分要点给步骤分，不要超过满分。
- confidence 填 0 到 1；看不清的题 score 填 0，并在 note 里说明原因。`;
}
function parseAIGrade(text, e) {
  let s = String(text || '').trim();
  if (!s) throw new Error('还没有粘贴 AI 回复');
  s = s.replace(/```(?:json)?/gi, '').replace(/```/g, '').trim();
  const a = s.indexOf('{'), b = s.lastIndexOf('}');
  if (a < 0 || b <= a) throw new Error('没有找到 JSON，请把 AI 返回的整个 JSON 粘进来');
  let data;
  try { data = JSON.parse(s.slice(a, b + 1)); }
  catch (err) { throw new Error('JSON 格式不对：' + (err.message || '解析失败')); }
  const items = Array.isArray(data.items) ? data.items : (Array.isArray(data.questions) ? data.questions : []);
  if (!items.length) throw new Error('JSON 里没有 items 题目列表');
  let missing = 0;
  const parsed = e.key.map((k) => {
    const it = items.find((x) => +x.no === +k.no) || items[k.no - 1] || null;
    if (!it) missing++;
    const answer = it && it.answer != null ? String(it.answer).trim().slice(0, 200) : '';
    let aiScore = it && it.score != null ? parseFloat(it.score) : 0;
    if (!isFinite(aiScore)) aiScore = 0;
    aiScore = clamp(roundHalf(aiScore), 0, +k.score);
    const confNum = it && it.confidence != null ? parseFloat(it.confidence) : NaN;
    const confidence = isFinite(confNum) ? clamp(confNum, 0, 1) : null;
    const finalScore = isAnswerType(k) ? autoScoreOf(k, answer) : aiScore;
    return {
      no: k.no, type: k.type, max: k.score, answer, aiScore, score: finalScore,
      confidence, note: it && it.note ? String(it.note).trim().slice(0, 200) : '',
      missing: !it
    };
  });
  return { items: parsed, total: r1(parsed.reduce((a2, x) => a2 + (+x.score || 0), 0)), missing };
}
function openAIGrade(examId, back) {
  const list = (S.exams || []).slice().sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  if (!list.length) { toast('先在「成绩」里新建一场考试，或从组好的试卷生成答案卡'); return; }
  UI.aiExamId = examId || UI.aiExamId || list[0].id;
  if (!examById(UI.aiExamId)) UI.aiExamId = list[0].id;
  UI.aiBack = back || 'exams';
  UI.aiSid = '';
  UI.aiReply = '';
  UI.aiParsed = null;
  UI.aiError = '';
  UI.aiImages = [];
  UI.aiRunning = false;
  UI.page = 'ai';
  render();
}
function serverAPI() {
  return location.protocol === 'http:' || location.protocol === 'https:' || !!AI_CFG.available;
}
function aiSettingsPanelHtml() {
  const tag = AI_CFG.configured ? '<span class="tag green">已配置</span>' : '<span class="tag amber">未配置</span>';
  const panel = (inner) => `<div class="panel"><div class="panel-row" style="align-items:flex-start"><div class="grow"><div class="panel-title">AI 接口（API 直连）</div><div class="panel-sub">选择题 / 填空题自动判分；实验题、计算题可让 AI 给步骤分。Key 只保存在办公电脑，不进班级数据。</div></div>${tag}</div>${inner}</div>`;
  if (!serverAPI()) return panel('<div class="hint">当前是单文件模式，不能 API 直连；请用 server.js 启动工作台，或使用 AI 批改里的「复制提示词」。</div>');
  if (AI_CFG.loading) return panel('<div class="hint">正在检查 server.js 的 AI 接口…</div>');
  if (!AI_CFG.available) return panel(`<div class="hint" style="color:var(--red)">没有连上 server.js：${esc(AI_CFG.error || '请用办公电脑启动窗口里的地址打开')}</div>`);
  if (!AI_CFG.editable) return panel(`<div class="hint">${AI_CFG.configured ? '办公电脑已配置：' + esc(AI_CFG.model) : '办公电脑还没有配置 AI 接口'}。Key 只在办公电脑上保存，手机和白板不能修改。</div>`);
  const preset = AI_PRESETS.find((p) => p.base && p.base === AI_CFG.baseUrl) || AI_PRESETS[AI_PRESETS.length - 1];
  return panel(`<div class="form-grid ai-cfg-grid">
      <div class="field"><label>服务商</label><select class="sel" id="aiPreset">${AI_PRESETS.map((p) => `<option value="${p.k}" data-base="${esc(p.base)}" data-model="${esc(p.model)}" ${p.k === preset.k ? 'selected' : ''}>${p.label}</option>`).join('')}</select></div>
      <div class="field"><label>接口地址（OpenAI 兼容）</label><input class="inp" id="aiBaseUrl" value="${esc(AI_CFG.baseUrl || '')}" placeholder="https://api.example.com/v1"></div>
      <div class="field"><label>识图模型</label><input class="inp" id="aiModel" value="${esc(AI_CFG.model || '')}" placeholder="如 qwen-vl-plus / glm-4v-flash"></div>
      <div class="field"><label>API Key</label><input class="inp" id="aiKey" type="password" placeholder="${AI_CFG.keyMasked ? '已保存 ' + esc(AI_CFG.keyMasked) + '，留空不修改' : '粘贴 API Key'}"></div>
      <div class="field"><label>超时（秒）</label><input class="inp" id="aiTimeout" type="number" min="10" max="180" value="${AI_CFG.timeout || 90}"></div>
    </div>
    <div class="panel-row" style="margin-top:12px;flex-wrap:wrap"><button class="btn btn-dark btn-sm" data-act="ai-cfg-save">保存并测试</button><button class="btn btn-light btn-sm" data-act="ai-cfg-test">测试连接</button><button class="btn btn-light btn-sm" data-act="ai-cfg-clear">清除 Key</button><button class="btn btn-light btn-sm" data-act="ai-guide">怎么申请 Key</button><span id="aiCfgMsg" class="hint"></span></div>
    <div class="hint" style="margin-top:10px;line-height:1.7">接口需兼容 OpenAI <code>chat/completions</code>，并选择支持图片的模型；豆包方舟填模型 ID 或推理接入点 ID 都可以。Key 只写入办公电脑的 <code>data/ai-config.json</code>，不会同步给手机和白板。</div>`);
}
function bindAISettingsPanel() {
  const preset = $('#aiPreset');
  if (preset) preset.addEventListener('change', () => {
    const p = AI_PRESETS.find((x) => x.k === preset.value) || AI_PRESETS[AI_PRESETS.length - 1];
    const base = $('#aiBaseUrl'), model = $('#aiModel');
    if (base) base.value = p.base || '';
    if (model) model.value = p.model || '';
  });
}
async function refreshAIStatus() {
  if (!serverAPI()) {
    AI_CFG = Object.assign({}, AI_CFG, { checked: true, loading: false, available: false, error: '当前是单文件模式' });
    syncAIPanels();
    return;
  }
  AI_CFG = Object.assign({}, AI_CFG, { loading: true });
  syncAIPanels();
  try {
    const r = await fetch(apiURL('/api/ai/status'), { cache: 'no-store' });
    if (!r.ok) throw new Error(r.status === 401 ? '需要访问码' : 'HTTP ' + r.status);
    const d = await r.json();
    AI_CFG = Object.assign({}, AI_CFG, d, { checked: true, loading: false, available: true, error: '' });
  } catch (e) {
    AI_CFG = Object.assign({}, AI_CFG, { checked: true, loading: false, available: false, error: e.message || '没有连上 server.js' });
  }
  syncAIPanels();
}
function syncAIPanels() {
  const p = $('#aiSettingsPanel');
  if (p) { p.innerHTML = aiSettingsPanelHtml(); bindAISettingsPanel(); }
  if (UI.page === 'ai' && !UI.aiRunning) renderAIGrade();
}
async function testAIConnection() {
  const msg = $('#aiCfgMsg'); if (msg) msg.textContent = '测试中…';
  try {
    const r = await fetch(apiURL('/api/ai/test'), { method: 'POST' });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.message || d.error || '连接失败');
    const m = $('#aiCfgMsg'); if (m) m.textContent = '连接正常：' + (d.text || 'OK');
    toast('AI 连接正常');
  } catch (e) {
    const m = $('#aiCfgMsg'); if (m) m.textContent = '连接失败：' + e.message;
    toast('AI 连接失败：' + e.message);
  }
}
function openAIGuide() {
  modal(`<div class="modal-head"><h2>怎么申请 AI Key</h2><button class="x" data-close>${I.x}</button></div>
    <div class="modal-body">
      <div class="hw-hint">推荐顺序：先试 <b>智谱 GLM-4V-Flash</b> 或 <b>硅基流动</b>，注册和建 Key 更简单；一定要用豆包再走火山方舟。三家都只支持“自己的账号自己的 Key”，不要共用密码。</div>

      <div class="panel"><div class="panel-title">方案一：智谱 GLM-4V-Flash（步骤最少）</div>
        <ol class="guide-list">
          <li>打开 <a href="https://open.bigmodel.cn" target="_blank" rel="noreferrer">open.bigmodel.cn</a>，手机号注册并登录。</li>
          <li>进入「API Keys」→ 创建 API Key → 复制保存（只显示一次）。</li>
          <li>回到工作台：服务商选「智谱 GLM」；接口地址 <code>https://open.bigmodel.cn/api/paas/v4</code>；模型 <code>glm-4v-flash</code>；粘贴 Key。</li>
          <li>点「保存并测试」，看到“连接正常”即可。</li>
        </ol>
        <div class="hint">glm-4v-flash 是视觉模型，能读答题卡照片；如果控制台提示需要实名认证，按提示完成即可。</div>
      </div>

      <div class="panel"><div class="panel-title">方案二：硅基流动 SiliconFlow</div>
        <ol class="guide-list">
          <li>打开 <a href="https://cloud.siliconflow.cn" target="_blank" rel="noreferrer">cloud.siliconflow.cn</a>，注册并登录。</li>
          <li>左侧「API 密钥」→ 新建密钥 → 复制。</li>
          <li>回到工作台：服务商选「硅基流动」；接口地址 <code>https://api.siliconflow.cn/v1</code>；模型 <code>Qwen/Qwen2.5-VL-72B-Instruct</code>；粘贴 Key。</li>
          <li>点「保存并测试」。如果该模型需要余额，先按控制台提示充值或换一个免费的视觉模型。</li>
        </ol>
      </div>

      <div class="panel"><div class="panel-title">方案三：火山方舟（豆包）</div>
        <ol class="guide-list">
          <li>打开 <a href="https://console.volcengine.com/ark" target="_blank" rel="noreferrer">console.volcengine.com/ark</a>，用手机号注册/登录，按提示完成实名认证。</li>
          <li>首次进入点「开通服务」，同意协议。</li>
          <li>左侧「开通管理」→ 切到「视觉模型」→ 找到豆包视觉理解模型 →「开通服务」→ 打开计费开关并确认。</li>
          <li>左侧「API Key 管理」→「创建 API Key」→ 复制（只显示一次，格式像 xxxxxxxx-xxxx-...）。</li>
          <li>回到工作台：服务商选「豆包（火山方舟）」；接口地址 <code>https://ark.cn-beijing.volces.com/api/v3</code>；模型填模型 ID（如 <code>doubao-seed-2-0-mini-260428</code>）或推理接入点 ID（<code>ep-...</code>）；粘贴 Key。</li>
          <li>点「保存并测试」。余额不足要去「费用中心」充值；新账号可能有免费额度，以控制台为准。</li>
        </ol>
        <div class="hint">最常见失败：只建了 Key 没开通视觉模型（404）、Key 复制不完整（401）、模型名写成了别的模型（404）、余额为 0（403/429）。</div>
      </div>

      <div class="panel"><div class="panel-title">报错对照</div>
        <div class="guide-err"><b>401 / 403</b>：Key 不对、复制不完整，或 Key 没有该模型的权限。</div>
        <div class="guide-err"><b>404</b>：模型 ID 写错，或该模型还没在控制台开通。</div>
        <div class="guide-err"><b>429</b>：免费额度用完、余额不足或请求太频繁。</div>
        <div class="guide-err"><b>超时 / 连不上</b>：学校网络拦截了 AI 域名，换手机热点试一次；能通就找网管放行。</div>
        <div class="guide-err"><b>提示模型不支持图片</b>：换视觉模型（带 VL / vision / 4v 字样），不要用纯文本模型。</div>
      </div>

      <div class="hint">Key 只在办公电脑的「设置 → AI 接口」里填写；填一次即可，手机和白板不用填，也不会看到 Key。</div>
    </div>
    <div class="modal-foot"><button class="btn btn-dark" data-close>知道了</button></div>`, 'exam-modal');
}
async function saveAISettings() {
  const msg = $('#aiCfgMsg');
  const body = {
    baseUrl: $('#aiBaseUrl') ? $('#aiBaseUrl').value.trim() : '',
    model: $('#aiModel') ? $('#aiModel').value.trim() : '',
    apiKey: $('#aiKey') ? $('#aiKey').value.trim() : '',
    timeout: $('#aiTimeout') ? +$('#aiTimeout').value : 90
  };
  if (!body.baseUrl || !body.model) { toast('接口地址和模型不能为空'); return; }
  if (msg) msg.textContent = '保存中…';
  try {
    const r = await fetch(apiURL('/api/ai/config'), {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.message || d.error || '保存失败');
    AI_CFG = Object.assign({}, AI_CFG, d, { checked: true, available: true, loading: false, error: '' });
    toast('AI 接口已保存');
    syncAIPanels();
    testAIConnection();
  } catch (e) {
    if (msg) msg.textContent = '保存失败：' + e.message;
    toast('AI 接口保存失败：' + e.message);
  }
}
async function clearAIKey() {
  if (!confirm('清除办公电脑上保存的 API Key？')) return;
  try {
    const r = await fetch(apiURL('/api/ai/config'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ clearKey: true }) });
    if (!r.ok) throw new Error('清除失败');
    toast('API Key 已清除');
    await refreshAIStatus();
  } catch (e) { toast('清除失败：' + e.message); }
}
function aiPageStatusHtml() {
  if (!serverAPI()) return `<div class="panel ai-error">当前是单文件模式，不能 API 直连。请用 <code>server.js</code> 启动工作台，或切到「复制提示词」。</div>`;
  if (AI_CFG.loading || !AI_CFG.checked) return `<div class="panel"><div class="panel-sub">正在检查 AI 接口…</div></div>`;
  if (!AI_CFG.available) return `<div class="panel ai-error">没有连上 server.js：${esc(AI_CFG.error || '')}<br>请确认办公电脑的启动窗口开着，手机用带访问码的地址打开。</div>`;
  if (!AI_CFG.configured) return `<div class="panel ai-error">办公电脑还没配置 AI 接口。${AI_CFG.editable ? '<div class="panel-row" style="margin-top:10px"><button class="btn btn-dark btn-sm" data-act="nav" data-page="settings">去设置</button><button class="btn btn-light btn-sm" data-act="ai-mode" data-mode="copy">改用复制提示词</button></div>' : '<br>请到办公电脑上配置，或切到「复制提示词」。'}</div>`;
  return `<div class="panel ai-status"><span class="tag green">已配置</span> ${esc(AI_CFG.model)} · 超时 ${AI_CFG.timeout || 90} 秒 <span class="muted" style="font-size:11.5px">· 照片只在本次批改时经过办公电脑</span></div>`;
}
function aiPhotoPanelHtml(st) {
  const photos = UI.aiImages.map((src, i) => `<div class="ai-photo"><img src="${src}" alt="答卷 ${i + 1}"><button data-act="ai-photo-rm" data-i="${i}" title="移除这张">${I.x}</button></div>`).join('');
  return `<div class="panel">
    <div class="panel-title">1. 拍答卷</div>
    <div class="panel-sub">手机拍照或从相册选 1–3 张；自动压缩到最长边 2200px，只用于本次批改，不保存。选择题多时建议用「扫描阅卷」，本地 OMR 比 AI 整页识别更准。</div>
    <input type="file" id="aiPhotoFile" accept="image/*" multiple hidden>
    <div class="panel-row" style="flex-wrap:wrap"><button class="btn btn-light btn-sm" data-act="ai-photo-pick">${I.up}拍照 / 选择图片</button><span class="muted" style="font-size:12px">已选 ${UI.aiImages.length} / 3 张</span><span class="grow"></span><button class="btn btn-dark btn-sm" data-act="ai-run" ${UI.aiImages.length && !UI.aiRunning ? '' : 'disabled'}>${UI.aiRunning ? 'AI 批改中…' : '开始 AI 批改'}</button></div>
    ${photos ? `<div class="ai-photos">${photos}</div>` : ''}
    ${UI.aiRunning ? '<div class="ai-running"><i></i>正在上传并请求 AI，通常 10–40 秒，请不要关页面…</div>' : ''}
    <details class="ai-prompt-details" style="margin-top:10px"><summary>查看发送给 AI 的提示词</summary><textarea class="ta ai-prompt" readonly>${esc(aiPromptFor(aiExam(), st))}</textarea></details>
  </div>`;
}
async function addAIPhotos(files) {
  const room = 3 - UI.aiImages.length;
  if (room <= 0) { toast('最多 3 张答卷图片'); return; }
  const list = Array.from(files || []).slice(0, room);
  if (!list.length) return;
  toast('正在压缩图片…');
  for (const f of list) {
    try { UI.aiImages.push(await compressImage(f, 2200)); } catch (e) { toast('有一张图片读取失败'); }
  }
  if ((files || []).length > room) toast('最多 3 张，已取前 ' + room + ' 张');
  renderAIGrade();
}
function startAIGrade() {
  const e = aiExam(); const st = examStudent(e, UI.aiSid);
  if (!e || !st) { toast('先选择考试和学生'); return; }
  if (UI.aiRunning) return;
  if (!AI_CFG.configured) { toast('先在办公电脑的「设置 → AI 接口」配置'); return; }
  if (!UI.aiImages.length) { toast('先拍照或选择答卷图片'); return; }
  UI.aiRunning = true; UI.aiError = ''; UI.aiParsed = null;
  renderAIGrade();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ((AI_CFG.timeout || 90) + 15) * 1000);
  fetch(apiURL('/api/ai/grade'), {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt: aiPromptFor(e, st), images: UI.aiImages }),
    signal: controller.signal
  }).then(async (r) => {
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.message || (d.error === 'busy' ? '上一份还在批改，请稍等' : '请求失败'));
    UI.aiReply = String(d.text || '');
    UI.aiParsed = parseAIGrade(UI.aiReply, e);
    UI.aiError = '';
  }).catch((err) => {
    UI.aiParsed = null;
    UI.aiError = err && err.name === 'AbortError' ? 'AI 批改超时，请重试或换一张更清楚的照片' : (err.message || '请求失败');
  }).finally(() => {
    clearTimeout(timer);
    UI.aiRunning = false;
    renderAIGrade();
    const sc = $('.main-scroll'), pv = $('.ai-preview') || $('.ai-error');
    if (sc && pv) sc.scrollTop = Math.max(0, pv.offsetTop - 16);
  });
}
function renderAIGrade() {
  const exams = (S.exams || []).slice().sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  if (!exams.length) {
    $('#main').innerHTML = `<div class="main-scroll"><div class="page-head"><div><h1>AI 批改</h1><div class="sub">还没有考试</div></div></div><div class="empty-state"><b>先生成答案卡</b>到「成绩」新建考试，或从组好的试卷生成，再用 AI 批改。<div style="margin-top:12px"><button class="btn btn-dark btn-sm" data-act="ai-back">返回</button></div></div></div>`;
    return;
  }
  const e = exams.find((x) => x.id === UI.aiExamId) || exams[0];
  UI.aiExamId = e.id;
  const roster = examRoster(e);
  if (!roster.length) {
    $('#main').innerHTML = `<div class="main-scroll"><div class="page-head"><div><button class="btn btn-light btn-sm" data-act="ai-back">‹ 返回</button><h1 style="margin-top:10px">AI 批改</h1></div></div><div class="empty-state"><b>这个班还没有学生名单</b>先到成绩页的「班级名单」导入，再来批改。</div></div>`;
    return;
  }
  if (!e.key.length) {
    $('#main').innerHTML = `<div class="main-scroll"><div class="page-head"><div><button class="btn btn-light btn-sm" data-act="ai-back">‹ 返回</button><h1 style="margin-top:10px">AI 批改</h1><div class="sub">${esc(e.name)}</div></div></div><div class="empty-state"><b>答案卡还是空的</b>先到成绩页编辑答案卡，填好题号、题型、分值和标准答案，再来生成提示词。<div style="margin-top:12px"><button class="btn btn-dark btn-sm" data-act="exam-open" data-id="${e.id}">去成绩页编辑答案卡</button></div></div></div>`;
    return;
  }
  let st = UI.aiSid ? examStudent(e, UI.aiSid) : null;
  if (!st) st = roster.find((s) => !studentGraded(e, s.id)) || roster[0] || null;
  UI.aiSid = st ? st.id : '';
  const graded = st ? studentGraded(e, st.id) : false;
  const prompt = st ? aiPromptFor(e, st) : '';
  const keyChips = (e.key || []).map((k) => `<span>${k.no} · ${qTypeDef(k.type).short} · ${k.score}分</span>`).join('');
  let html = `<div class="main-scroll"><div class="page-head"><div><button class="btn btn-light btn-sm" data-act="ai-back">‹ 返回</button><h1 style="margin-top:10px">AI 批改</h1><div class="sub">${UI.aiMode === 'api' ? '拍照上传，办公电脑调用 AI 批改，结果回到成绩表；照片不保存' : '复制提示词 + 把答卷照片发给 AI + 粘回 JSON；工作台不调用 API'}</div></div><div class="grow"></div>${st ? `<span class="tag ${graded ? 'green' : 'amber'}">${graded ? '这位同学已录成绩' : '这位同学未录成绩'}</span>` : ''}</div>`;
  html += `<div class="ai-page">
    <div class="panel ai-pick">
      <div class="panel-row ai-pick-row">
        <label>考试</label><select class="sel" id="aiExam">${exams.map((x) => `<option value="${x.id}" ${x.id === e.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>
        <label>学生</label><select class="sel" id="aiStudent">${roster.map((s) => `<option value="${s.id}" ${st && s.id === st.id ? 'selected' : ''}>${esc(s.name)}${s.no ? ' · ' + esc(s.no) : ''} · ${studentGraded(e, s.id) ? '已批' : '未批'}</option>`).join('')}</select>
        <button class="btn btn-light btn-sm" data-act="ai-prev">‹ 上一位</button>
        <button class="btn btn-light btn-sm" data-act="ai-next">下一位 ›</button>
      </div>
      <div class="ai-key">${keyChips || '<span>答案卡还是空的，先去「成绩」编辑答案卡。</span>'}</div>
    </div>
    <div class="seg ai-mode-tabs"><button class="${UI.aiMode === 'api' ? 'on' : ''}" data-act="ai-mode" data-mode="api">API 直连</button><button class="${UI.aiMode === 'copy' ? 'on' : ''}" data-act="ai-mode" data-mode="copy">复制提示词</button></div>`;
  if (UI.aiMode === 'api') {
    html += aiPageStatusHtml() + aiPhotoPanelHtml(st);
  } else {
    html += `<div class="panel">
      <div class="panel-title">1. 复制提示词</div>
      <div class="panel-sub">把提示词和这名学生的答卷照片一起发给豆包、Kimi、DeepSeek 等能看图的 AI；手机可以直接在 AI App 里粘贴。</div>
      <textarea class="ta ai-prompt" id="aiPrompt" readonly>${esc(prompt)}</textarea>
      <div class="panel-row" style="justify-content:flex-end;margin-top:8px"><button class="btn btn-dark" data-act="ai-copy">复制提示词</button></div>
    </div>
    <div class="panel">
      <div class="panel-title">2. 粘贴 AI 回复</div>
      <div class="panel-sub">AI 只返回一个 JSON 对象；整段粘进来即可，带不带 Markdown 代码块都能识别。</div>
      <textarea class="ta ai-reply" id="aiReply" placeholder='把 AI 返回的 JSON 粘到这里，例如 {"student":"07","items":[...]}'>${esc(UI.aiReply)}</textarea>
      <div class="panel-row" style="justify-content:flex-end;margin-top:8px"><button class="btn btn-dark" data-act="ai-parse">解析并预览</button></div>
    </div>`;
  }
  if (UI.aiError) {
    html += `<div class="panel ai-error"><b>没有解析成功</b><br>${esc(UI.aiError)}</div>`;
    if (UI.aiReply) html += `<details class="panel ai-raw"><summary>查看 AI 原始回复</summary><textarea class="ta ai-reply" readonly>${esc(UI.aiReply)}</textarea></details>`;
  }
  if (UI.aiParsed) {
    const p = UI.aiParsed;
    const rows = p.items.map((it) => {
      const low = it.confidence !== null && it.confidence < 0.7;
      return `<tr class="${it.missing ? 'missing' : ''} ${low ? 'low' : ''}">
        <td>${it.no}</td><td>${qTypeDef(it.type).short}</td>
        <td class="ans">${esc(it.answer || '—')}</td>
        <td>${fmtPts(it.aiScore).replace('+', '')}</td>
        <td><b>${fmtPts(it.score).replace('+', '')}</b>/${it.max}</td>
        <td>${it.confidence === null ? '—' : Math.round(it.confidence * 100) + '%'}</td>
      </tr>`;
    }).join('');
    const notes = p.items.filter((x) => x.note).map((x) => `<div class="ai-note">第 ${x.no} 题：${esc(x.note)}</div>`).join('');
    html += `<div class="panel ai-preview">
      <div class="panel-title">${UI.aiMode === 'api' ? '2' : '3'}. 核对并导入</div>
      <div class="ai-sum">AI 建议总分 <b>${fmtPts(p.total).replace('+', '')}</b> / ${examFullScore(e)} 分${p.missing ? ` · <span class="tag amber">${p.missing} 题没返回</span>` : ''}</div>
      <div class="ai-table-wrap"><table class="ai-table"><thead><tr><th>题</th><th>题型</th><th>学生答案</th><th>AI 分</th><th>最终分</th><th>置信度</th></tr></thead><tbody>${rows}</tbody></table></div>
      ${notes ? `<div class="ai-notes">${notes}</div>` : ''}
      <div class="hw-hint">选择题 / 填空题的最终分按标准答案重新计算，不直接采用 AI 分数；实验题和计算题采用 AI 给的步骤分，导入后仍可在成绩表里改。</div>
      <div class="panel-row" style="justify-content:flex-end;margin-top:12px"><button class="btn btn-dark" data-act="ai-apply">导入这位同学的成绩</button></div>
    </div>`;
  }
  html += `</div></div>`;
  $('#main').innerHTML = html;
  bindAIGrade();
  if (UI.aiMode === 'api' && serverAPI() && !AI_CFG.checked && !AI_CFG.loading) setTimeout(refreshAIStatus, 0);
}
function bindAIGrade() {
  const exam = $('#aiExam');
  if (exam) exam.addEventListener('change', () => {
    UI.aiExamId = exam.value; UI.aiSid = ''; UI.aiReply = ''; UI.aiParsed = null; UI.aiError = '';
    UI.aiImages = [];
    renderAIGrade();
  });
  const stu = $('#aiStudent');
  if (stu) stu.addEventListener('change', () => {
    UI.aiSid = stu.value; UI.aiReply = ''; UI.aiParsed = null; UI.aiError = '';
    UI.aiImages = [];
    renderAIGrade();
  });
  const reply = $('#aiReply');
  if (reply) reply.addEventListener('input', () => { UI.aiReply = reply.value; });
  const file = $('#aiPhotoFile');
  if (file) file.addEventListener('change', async () => {
    const files = Array.from(file.files || []);
    file.value = '';
    await addAIPhotos(files);
  });
}
async function copyAIPrompt() {
  const el = $('#aiPrompt'); if (!el) return;
  const text = el.value;
  let ok = false;
  try { await navigator.clipboard.writeText(text); ok = true; } catch (e) { }
  if (!ok) {
    el.focus(); el.select();
    try { ok = document.execCommand('copy'); } catch (e) { }
  }
  toast(ok ? '提示词已复制，去 AI App 里粘贴' : '请长按提示词手动复制');
}
function applyAIGrade() {
  const e = aiExam(); if (!e) return;
  const st = examStudent(e, UI.aiSid); if (!st) { toast('先选择学生'); return; }
  if (!UI.aiParsed) { toast('先解析 AI 回复'); return; }
  const before = e.scores[st.id] ? JSON.parse(JSON.stringify(e.scores[st.id])) : null;
  const rec = e.scores[st.id] || (e.scores[st.id] = { items: {}, answers: {}, total: 0, updatedAt: 0 });
  UI.aiParsed.items.forEach((p) => {
    if (p.missing) return;
    const k = (e.key || []).find((x) => +x.no === +p.no);
    if (!k) return;
    if (isAnswerType(k)) {
      rec.answers[k.no] = p.answer;
      rec.items[k.no] = p.score;
    } else {
      rec.items[k.no] = clamp(roundHalf(p.aiScore), 0, +k.score);
    }
  });
  recalcExamStudent(e, st.id);
  e.updatedAt = Date.now();
  save();
  const total = rec.total;
  UI.aiParsed = null; UI.aiReply = ''; UI.aiImages = [];
  const next = nextUngraded(e, st.id);
  if (next) UI.aiSid = next.id;
  renderAIGrade();
  toastAction(`${st.name} 已导入 ${total} 分${next ? '，下一位：' + next.name : '，全班都批完了'}`, '撤销', () => {
    if (before) e.scores[st.id] = before; else delete e.scores[st.id];
    e.updatedAt = Date.now();
    save();
    if (UI.page === 'ai') renderAIGrade();
    toast('已撤销这次导入');
  }, 6000);
}
function aiStep(dir) {
  const e = aiExam(); if (!e) return;
  const roster = examRoster(e);
  if (!roster.length) return;
  const i = roster.findIndex((s) => s.id === UI.aiSid);
  const next = roster[(i + dir + roster.length) % roster.length];
  if (next) UI.aiSid = next.id;
  UI.aiReply = ''; UI.aiParsed = null; UI.aiError = '';
  renderAIGrade();
}

/* =========================================================
   页面渲染入口
   ========================================================= */
function render() {
  const app = $('#app');
  app.classList.toggle('with-rail', UI.page === 'class');
  renderSide();
  renderTabs();
  if (UI.page === 'class') { renderClass(); renderRail(); }
  else if (UI.page === 'quick') { renderQuick(); }
  else if (UI.page === 'timetable') { renderTimetable(); }
  else if (UI.page === 'students') { renderStudents(); }
  else if (UI.page === 'exams') { renderExams(); }
  else if (UI.page === 'scan') { renderScan(); }
  else if (UI.page === 'ai') { renderAIGrade(); }
  else { renderSettings(); }
  closePop();
}
const NAV_PAGES = [
  ['class', '教室', I.room], ['quick', '快评', I.spark], ['timetable', '课表', I.calendar],
  ['students', '学生名单', I.users],
  ['exams', '成绩', I.clipboard], ['settings', '设置', I.gear]
];
function renderSide() {
  const nav = $('#nav');
  if (!nav) return;
  nav.innerHTML = NAV_PAGES.map(([id, label, icon]) => `<button class="${UI.page === id ? 'on' : ''}" data-act="nav" data-page="${id}">${icon}<span class="lbl">${label}</span>${id === 'students' ? `<span class="cnt">${S.students.length}</span>` : ''}</button>`).join('');
  const t = { name: S.settings.teacherName, gender: S.settings.teacherGender, id: 'teacher' };
  $('#me').innerHTML = avatar(t, 30, '#e9e9e6') + `<div class="me-text"><div class="me-name">${esc(S.settings.teacherName)}</div><div class="me-sub">班主任 · ${esc(S.settings.subject)}</div></div><button class="gear" data-act="nav" data-page="settings" title="设置">${I.gear}</button>`;
}
/* 手机底部标签栏：快评 / 课表 / 教室 / 学生 / 设置 */
function renderTabs() {
  const tabs = $('#mtabs');
  if (!tabs) return;
  const items = [['quick', '快评', I.spark], ['timetable', '课表', I.calendar], ['class', '教室', I.room], ['students', '学生', I.users], ['settings', '设置', I.gear]];
  tabs.innerHTML = items.map(([id, label, icon]) => `<button class="${UI.page === id ? 'on' : ''}" data-act="nav" data-page="${id}">${icon}<span>${label}</span></button>`).join('');
}

/* =========================================================
   交互
   ========================================================= */
function onSeatClick(seat) {
  if (RO) { toast('投屏只读模式：编辑请在办公电脑上操作'); return; }
  const key = seat.dataset.seat, sid = seat.dataset.sid;
  closePop();
  if (!sid) {
    if (Cls.mode === 'seat' && Cls.sel) { pickSeat(key, ''); return; }
    if (Cls.mode === 'daily' || Cls.mode === 'seat') openAdd(key);
    return;
  }
  const st = studentById(sid); if (!st) return;
  if (Cls.mode === 'daily') openProfile(sid);
  else if (Cls.mode === 'attendance') cycleAttendance(sid);
  else if (Cls.mode === 'points') openPoints(seat, sid);
  else if (Cls.mode === 'homework') cycleHomework(sid);
  else if (Cls.mode === 'seat') pickSeat(key, sid);
}
function cycleAttendance(sid) {
  const order = ['present', 'leave', 'absent', 'late'];
  const cur = attOf(sid);
  const next = order[(order.indexOf(cur) + 1) % order.length];
  if (!S.attendance[dstr()]) S.attendance[dstr()] = {};
  if (next === 'present') delete S.attendance[dstr()][sid];
  else S.attendance[dstr()][sid] = next;
  save();
  renderClass(); renderRail();
  toast(stName(sid) + '：' + ATT_LABEL[next]);
}
function stName(sid) { const s = studentById(sid); return s ? s.name : ''; }

/* ---------- 作业登记 ---------- */
function cycleHomework(sid) {
  const hw = currentHomework();
  if (!hw) { toast('先在底栏新建一份作业'); return; }
  if (!hw.records) hw.records = {};
  const cur = hwRecOf(hw, sid);
  const idx = cur ? HW_STATES.findIndex((x) => x.st === cur.st) : -1;
  const next = idx < 0 ? HW_STATES[0] : (HW_STATES[idx + 1] || null);
  if (next) hw.records[sid] = { st: next.st, ts: Date.now() };
  else delete hw.records[sid];
  save();
  renderClass(); renderRail();
  toast(stName(sid) + '：' + (next ? next.full : '未登记'));
}
function markAllHomework() {
  const hw = currentHomework();
  if (!hw) { toast('还没有作业，先新建一份'); return; }
  if (!confirm(`把「${hw.title}」今天到校的同学都标为已交？请假、缺勤的同学会跳过。`)) return;
  if (!hw.records) hw.records = {};
  let n = 0;
  S.students.forEach((s) => {
    const a = attOf(s.id);
    if (a === 'leave' || a === 'absent') return;
    hw.records[s.id] = { st: 'done', ts: Date.now() };
    n++;
  });
  save(); renderClass(); renderRail();
  toast(`已把 ${n} 位同学标为已交`);
}
function openHomeworkCreate() {
  const due = dstr();
  modal(`<div class="modal-head"><h2>新建作业</h2><button class="x" data-close>${I.x}</button></div>
    <div class="modal-body">
      <div class="form-grid">
        <div class="field full"><label>作业名称 <span style="color:var(--red)">*</span></label><input class="inp" id="hwTitle" maxlength="40" placeholder="如：第十四章 课后练习"></div>
        <div class="field"><label>类型</label><select class="sel" id="hwType">${HW_TYPES.map((t) => `<option>${t}</option>`).join('')}</select></div>
        <div class="field"><label>截止日期</label><input class="inp" id="hwDue" type="date" value="${due}"></div>
        <div class="field full"><label>备注（选填）</label><textarea class="ta" id="hwNote" maxlength="200" placeholder="如：交到组长处，放学前完成"></textarea></div>
      </div>
      <div class="hw-hint">建好后，在作业模式里点学生即可登记：已交 → 优秀 → 需订正 → 未交 → 清空。</div>
    </div>
    <div class="modal-foot"><button class="btn btn-light" data-close>取消</button><button class="btn btn-dark" data-act="hw-save">创建并开始登记</button></div>`);
  setTimeout(() => { const el = $('#hwTitle'); if (el) el.focus(); }, 60);
}
function saveHomework() {
  const title = $('#hwTitle') ? $('#hwTitle').value.trim().slice(0, 40) : '';
  if (!title) { toast('请填写作业名称'); return; }
  const hw = {
    id: uid('h'), title, type: $('#hwType').value, due: $('#hwDue').value || '',
    note: $('#hwNote') ? $('#hwNote').value.trim().slice(0, 200) : '',
    createdAt: Date.now(), records: {}
  };
  S.homeworks.push(hw);
  UI.hwCurrent = hw.id;
  Cls.mode = 'homework';
  UI.page = 'class';
  save(); closeModal(); V.init = false; render();
  toast('已创建「' + title + '」，点学生开始登记');
}
function openHomeworkList() {
  const prevBody = $('.modal-body');
  const scrollTop = prevBody ? prevBody.scrollTop : 0;
  const list = hwSorted();
  const cur = currentHomework();
  const rows = list.map((hw) => {
    const s = hwStats(hw);
    const due = hw.due ? ` · 截止 ${esc(hw.due)}` : '';
    return `<div class="hw-row ${cur && cur.id === hw.id ? 'on' : ''}">
      <div class="hw-row-main">
        <div class="hw-title"><b>${esc(hw.title)}</b><span class="tag gray">${esc(hw.type)}</span>${due ? `<span class="hw-due">${due}</span>` : ''}</div>
        <div class="hw-sub">已交 ${s.submitted}/${s.total} · 未交 ${s.missing} · 未登记 ${s.none}${hw.note ? ' · ' + esc(hw.note) : ''}</div>
        <div class="hw-track"><i style="width:${s.rate}%"></i></div>
      </div>
      <div class="hw-acts">
        <button class="btn btn-dark btn-sm" data-act="hw-select" data-id="${hw.id}">登记</button>
        <button class="btn btn-light btn-sm" data-act="hw-missing" data-id="${hw.id}">未交名单</button>
        <button class="btn btn-light btn-sm" data-act="hw-export" data-id="${hw.id}">导出</button>
        <button class="btn btn-red btn-sm" data-act="hw-del" data-id="${hw.id}">删除</button>
      </div>
    </div>`;
  }).join('');
  modal(`<div class="modal-head"><h2>全部作业</h2><button class="x" data-close>${I.x}</button></div>
    <div class="modal-body">
      ${list.length ? `<div class="hw-list">${rows}</div>` : `<div class="empty-state"><b>还没有作业</b>新建一份，然后在教室里点学生登记。</div>`}
      <div class="hw-hint">每份作业都会同步到办公电脑、手机和白板；白板只读，不会误改。</div>
    </div>
    <div class="modal-foot"><button class="btn btn-light" data-close>关闭</button>${RO ? '' : `<button class="btn btn-dark" data-act="hw-new">${I.plus}新建作业</button>`}</div>`, 'hw-modal');
  const nb = $('.modal-body');
  if (nb) nb.scrollTop = scrollTop;
}
function selectHomework(id) {
  if (!hwById(id)) return;
  UI.hwCurrent = id;
  Cls.mode = 'homework';
  UI.page = 'class';
  closeModal(); V.init = false; render();
  toast(RO ? '正在查看：' + hwById(id).title : '正在登记：' + hwById(id).title);
}
function openHomeworkMissing(hid) {
  const hw = hid ? hwById(hid) : currentHomework();
  if (!hw) { toast('还没有作业'); return; }
  const prevBody = $('.modal-body');
  const scrollTop = prevBody ? prevBody.scrollTop : 0;
  const groups = [
    { st: 'missing', label: '未交', tone: 'red' },
    { st: 'revise', label: '需订正', tone: 'amber' },
    { st: null, label: '未登记', tone: 'gray' }
  ].map((g) => ({
    ...g,
    list: S.students.filter((s) => {
      const rec = hwRecOf(hw, s.id);
      return g.st ? (rec && rec.st === g.st) : !rec;
    })
  }));
  const total = groups.reduce((a, g) => a + g.list.length, 0);
  const body = groups.map((g) => `<div class="hw-group">
      <div class="hw-group-head"><span class="tag ${g.tone}">${g.label}</span><b>${g.list.length}</b> 人</div>
      ${g.list.length ? `<div class="hw-people">${g.list.map((s) => `<div class="hw-person">
        ${avatar(s, 26)}<span class="grow">${esc(s.name)}<em>${groupName(s.group)}</em></span>
        ${g.st === 'missing' && !RO ? `<button class="btn btn-light btn-sm" data-act="hw-mark" data-id="${hw.id}" data-sid="${s.id}">标为已交</button>` : ''}
      </div>`).join('')}</div>` : '<div class="att-note">没有</div>'}
    </div>`).join('');
  modal(`<div class="modal-head"><h2>${esc(hw.title)} · 未交名单</h2><button class="x" data-close>${I.x}</button></div>
    <div class="modal-body">
      ${total ? body : '<div class="empty-state"><b>全班都交齐了</b>没有未交或需订正的同学。</div>'}
      <div class="hw-hint">点「标为已交」会直接记成已交；其他状态可以回教室点学生继续改。</div>
    </div>
    <div class="modal-foot"><button class="btn btn-light" data-act="hw-export" data-id="${hw.id}">${I.down}导出 CSV</button><button class="btn btn-dark" data-close>完成</button></div>`, 'hw-modal');
  const nb = $('.modal-body');
  if (nb) nb.scrollTop = scrollTop;
}
function exportHomework(hid) {
  const hw = hid ? hwById(hid) : currentHomework();
  if (!hw) { toast('没有可导出的作业'); return; }
  const rows = [['姓名', '学号', '小组', '作业', '状态', '日期']];
  S.students.forEach((s) => {
    const rec = hwRecOf(hw, s.id);
    rows.push([s.name, s.no, groupName(s.group), hw.title, rec ? hwStateDef(rec.st).full : '未登记', hw.due || dstr()]);
  });
  const safeTitle = String(hw.title).replace(/[\\/:*?"<>|]/g, '-');
  downloadFile(`${S.settings.className}-${safeTitle}-作业.csv`, toCSV(rows), 'text/csv;charset=utf-8');
  toast('作业登记已导出');
}
function deleteHomework(id) {
  const hw = hwById(id);
  if (!hw) return;
  if (!confirm(`删除作业「${hw.title}」？登记记录会一起删除。`)) return;
  S.homeworks = S.homeworks.filter((x) => x.id !== id);
  if (!Array.isArray(S.homeworksDeleted)) S.homeworksDeleted = [];
  if (!S.homeworksDeleted.includes(id)) S.homeworksDeleted.push(id);
  if (S.homeworksDeleted.length > 500) S.homeworksDeleted = S.homeworksDeleted.slice(-500);
  if (UI.hwCurrent === id) UI.hwCurrent = null;
  save();
  refreshPointsBehind();
  openHomeworkList();
  toast('已删除这份作业');
}
function markHomeworkDone(hid, sid) {
  const hw = hwById(hid);
  if (!hw) return;
  if (!hw.records) hw.records = {};
  hw.records[sid] = { st: 'done', ts: Date.now() };
  save();
  refreshPointsBehind();
  openHomeworkMissing(hid);
  toast(stName(sid) + '：已交');
}

function pickSeat(key, sid) {
  if (!Cls.sel) { Cls.sel = key; renderClass(); toast('已选中 ' + stName(sid) + '，再点一个座位互换'); return; }
  if (Cls.sel === key) { Cls.sel = null; renderClass(); return; }
  const a = Cls.sel, b = key;
  const tmp = S.seats[a];
  if (S.seats[b]) S.seats[a] = S.seats[b]; else delete S.seats[a];
  if (tmp) S.seats[b] = tmp; else delete S.seats[b];
  Cls.sel = null; save(); renderClass();
  toast('座位已互换');
}
/* ---------- 整组拖动换位 ---------- */
function seatPos(key) { const p = String(key || '').split('-'); return { r: +p[0], c: +p[1] }; }
function groupSeatKeys(sid) {
  const st = studentById(sid); if (!st) return [];
  const g = groupIdx(st.group);
  return S.students.filter((x) => groupIdx(x.group) === g).map((x) => seatOf(x.id)).filter(Boolean);
}
/* 把 sid 所在小组整体平移：拖到哪，sid 就落在哪，组内相对位置不变 */
function groupDragPlan(sid, destKey) {
  const from = seatOf(sid);
  if (!from || !destKey || from === destKey) return null;
  const a = seatPos(from), b = seatPos(destKey);
  const dr = b.r - a.r, dc = b.c - a.c;
  const L = layout(), cols = L.pairs * 2;
  const keys = groupSeatKeys(sid);
  const map = new Map();
  let bad = false;
  keys.forEach((k) => {
    const p = seatPos(k), nr = p.r + dr, nc = p.c + dc;
    if (!(nr >= 0 && nr < L.rows && nc >= 0 && nc < cols)) bad = true;
    map.set(k, nr + '-' + nc);
  });
  return { bad, keys, map, dr, dc, from, dest: destKey };
}
function applyGroupDrag(sid, destKey) {
  const st = studentById(sid); if (!st) return false;
  const plan = groupDragPlan(sid, destKey);
  if (!plan) return false;
  if (plan.bad) { toast('小组放不下，换个位置试试'); return false; }
  const G = new Set(plan.keys), D = new Set(plan.map.values());
  if (plan.keys.every((k) => plan.map.get(k) === k)) return false;
  const before = JSON.parse(JSON.stringify(S.seats));
  // 目标位置上原有的同学（不属于本组）先记下来，换到本组腾出来的空位
  const displaced = [];
  D.forEach((d) => { if (!G.has(d) && before[d]) displaced.push(before[d]); });
  const free = plan.keys.filter((k) => !D.has(k));
  plan.keys.forEach((k) => { delete S.seats[k]; });
  plan.keys.forEach((k) => {
    const d = plan.map.get(k);
    if (before[k]) S.seats[d] = before[k]; else delete S.seats[d];
  });
  displaced.forEach((id, i) => { if (free[i]) S.seats[free[i]] = id; });
  Cls.undo = before;
  save();
  toast(plan.keys.length > 1 ? `第 ${groupNum(st.group)} 组 ${plan.keys.length} 人已整体换位` : `${st.name} 已换到新座位`);
  return true;
}
function shuffleSeats() {
  const keys = Object.keys(S.seats);
  const vals = keys.map((k) => S.seats[k]);
  Cls.undo = JSON.parse(JSON.stringify(S.seats));
  for (let i = vals.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [vals[i], vals[j]] = [vals[j], vals[i]]; }
  keys.forEach((k, i) => { S.seats[k] = vals[i]; });
  save(); renderClass(); toast('座位已重新安排');
}
function undoSeats() {
  if (!Cls.undo) return;
  S.seats = Cls.undo; Cls.undo = null; save(); renderClass(); toast('已撤销上一次排座');
}
function unseatedStudents() { return S.students.filter((s) => !seatOf(s.id)); }
function fillUnseated() {
  const pool = unseatedStudents();
  if (!pool.length) { toast('所有同学都有座位'); return; }
  const L = layout();
  let n = 0;
  for (let r = 0; r < L.rows && pool.length; r++) {
    for (let c = 0; c < L.pairs * 2 && pool.length; c++) {
      const k = r + '-' + c;
      if (!S.seats[k]) { S.seats[k] = pool.shift().id; n++; }
    }
  }
  save(); renderClass();
  toast(n ? '已安排 ' + n + ' 位同学' : '座位已满，请先在设置里增加座位');
}
function printSeats() {
  const L = layout();
  let rows = '';
  for (let r = 0; r < L.rows; r++) {
    rows += '<tr>';
    for (let c = 0; c < L.pairs * 2; c++) {
      const st = studentAt(r + '-' + c);
      rows += `<td>${st ? esc(st.name) : ''}</td>`;
      if (c < L.pairs * 2 - 1 && c % 2 === 1) rows += '<td class="gap"></td>';
    }
    rows += '</tr>';
  }
  const w = window.open('', '_blank');
  if (!w) { toast('浏览器拦截了打印窗口'); return; }
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(S.settings.className)} 座位表</title><style>
    body{font-family:"PingFang SC","Microsoft YaHei",sans-serif;padding:28px;color:#171717}
    h1{font-size:20px;text-align:center;margin:0 0 4px}p{text-align:center;color:#777;margin:0 0 18px;font-size:12px}
    .pod{width:40%;margin:0 auto 18px;text-align:center;border:1.5px solid #171717;border-radius:8px;padding:8px;font-weight:600}
    table{border-collapse:separate;border-spacing:6px;margin:0 auto}td{width:84px;height:46px;border:1px solid #cfcfcc;border-radius:6px;text-align:center;font-size:14px}
    td.gap{border:0;width:18px}@media print{body{padding:0}}</style></head><body>
    <h1>${esc(S.settings.className)} 座位表</h1><p>${esc(S.settings.school)} · ${esc(S.settings.teacherName)} · ${dstr()}</p>
    <div class="pod">讲台</div><table>${rows}</table></body></html>`);
  w.document.close();
  setTimeout(() => { try { w.print(); } catch (e) { } }, 300);
}

/* =========================================================
   随机点名
   ========================================================= */
let pickTimer = null;
function stopPick() {
  if (pickTimer) { clearInterval(pickTimer); pickTimer = null; }
  $$('.seat.spot').forEach((el) => el.classList.remove('spot'));
}
function randomPick() {
  const pool = seatedStudents().filter((s) => attOf(s.id) !== 'leave' && attOf(s.id) !== 'absent');
  if (!pool.length) { toast(S.students.length ? '请先在排座模式安排座位' : '还没有学生'); return; }
  if (pickTimer) clearInterval(pickTimer);
  const recent = S.picks.slice(-3);
  let candidates = pool.filter((s) => !recent.includes(s.id));
  if (!candidates.length) candidates = pool;
  const target = candidates[Math.floor(Math.random() * candidates.length)];
  const seats = $$('.seat.has');
  let n = 0;
  pickTimer = setInterval(() => {
    seats.forEach((el) => el.classList.remove('spot'));
    const el = seats[Math.floor(Math.random() * seats.length)];
    if (el) el.classList.add('spot');
    n++;
    if (n > 16) {
      clearInterval(pickTimer); pickTimer = null;
      seats.forEach((el) => el.classList.remove('spot'));
      if (UI.page !== 'class') return;
      Cls.hand = target.id; Cls.pick = target.id;
      S.picks.push(target.id); if (S.picks.length > 12) S.picks = S.picks.slice(-12);
      save(); renderClass();
    }
  }, 75);
}

/* =========================================================
   点评 / 积分
   ========================================================= */
function addPoint(sid, delta, reason, quiet) {
  const rec = { id: uid('p'), sid, delta: +delta, reason: reason || '手动调整', date: dstr(), ts: Date.now() };
  S.points.push(rec);
  UI.lastPoint = rec;
  save();
  if (quiet) return rec;
  closePop();
  if (UI.page === 'class') {
    const seat = $(`.seat[data-sid="${sid}"]`);
    if (seat) floatPoint(seat, delta);
    renderClass(); renderRail();
  } else if (UI.page === 'quick') {
    const card = $(`.q-card[data-sid="${sid}"]`);
    if (card) {
      const p = pointsOf(sid), sc = card.querySelector('.q-score');
      if (sc) { sc.textContent = fmtPts(p); sc.className = 'q-score ' + (p > 0 ? 'up' : p < 0 ? 'dn' : ''); }
    }
    updateQuickMeta();
  } else { renderStudents(); }
  if (drawerSid === sid) openProfile(sid);
  return rec;
}
function floatPoint(seat, delta) {
  floatAt(seat.getBoundingClientRect(), fmtPts(delta), +delta > 0 ? 'var(--green)' : 'var(--red)');
}
function openPoints(seatEl, sid) {
  closePop();
  const r = seatEl.getBoundingClientRect();
  const st = studentById(sid);
  const pop = document.createElement('div');
  pop.className = 'pop'; pop.id = 'pointPop';
  const reasons = allReasons();
  pop.innerHTML = `<div class="pop-title">${esc(st.name)} · 当前 <b class="pop-pts">${pointsOf(sid)}</b> 分</div><div class="chips">` +
    reasons.map((x, i) => `<button class="${x.d > 0 ? 'plus' : 'minus'} ${i >= REASONS.length ? 'custom' : ''}" data-act="point-add" data-sid="${sid}" data-delta="${x.d}" data-reason="${esc(x.t)}">${esc(x.t)} ${fmtPts(x.d)}</button>`).join('') +
    `</div>
    <div class="pop-custom">
      <input class="inp" id="ptReason" maxlength="12" placeholder="自定义理由，可不填">
      <div class="pt-delta"><button data-act="pt-step" data-d="-0.5" title="减 0.5 分">−</button><input class="inp" id="ptDelta" type="number" value="1" step="0.5" min="-99" max="99"><button data-act="pt-step" data-d="0.5" title="加 0.5 分">＋</button></div>
      <button class="btn btn-dark btn-sm" data-act="point-custom" data-sid="${sid}">记录</button>
    </div>
    <div class="pop-hint">分数可以填正数或负数，支持 0.5 分（例如 0.5 / -1.5）；带自定义理由的记录会自动存为常用理由。</div>`;
  document.body.appendChild(pop);
  const pw = pop.offsetWidth, ph = pop.offsetHeight;
  pop.style.left = clamp(r.left + r.width / 2 - pw / 2, 10, innerWidth - pw - 10) + 'px';
  pop.style.top = clamp(r.top - ph - 10 > 10 ? r.top - ph - 10 : r.bottom + 10, 10, innerHeight - ph - 10) + 'px';
  setTimeout(function () { const el = $('#ptReason'); if (el) el.focus(); }, 60);
}
function closePop() { const p = $('#pointPop'); if (p) p.remove(); }
function openPointsBoard(scope) {
  const today = dstr();
  const f = scope === 'today' ? 'today' : 'all';
  const stats = todayPointStats();
  const valOf = (sid) => f === 'today'
    ? Math.round(S.points.filter((p) => p.sid === sid && p.date === today).reduce((a, b) => a + (+b.delta || 0), 0) * 10) / 10
    : pointsOf(sid);
  const list = S.students.map((s) => ({ s, p: valOf(s.id) })).sort((a, b) => b.p - a.p);
  modal(`<div class="modal-head"><h2>积分榜</h2><button class="x" data-close>${I.x}</button></div>
    <div class="modal-body" style="padding-bottom:16px">
    <div class="seg" style="margin:0 0 12px"><button class="${f === 'today' ? 'on' : ''}" data-act="points-board-scope" data-scope="today">今日</button><button class="${f === 'all' ? 'on' : ''}" data-act="points-board-scope" data-scope="all">累计</button></div>
    <div class="att-note" style="margin:-4px 2px 8px">${f === 'today' ? `今天共 ${stats.count} 人次，合计 <b>${fmtPts(stats.sum)}</b> 分` : `累计记录 ${S.points.length} 条`}</div>
    <div class="mini-list">` +
    list.map(({ s, p }, i) => `<button class="mini-item" data-act="plog-open" data-sid="${s.id}">${avatar(s, 30)}<span class="grow">${i + 1}. ${esc(s.name)}<span class="muted" style="font-size:11px"> · ${groupName(s.group)}</span></span><span class="pt ${p >= 0 ? 'up' : 'dn'}">${fmtPts(p)}</span><span class="r">明细</span></button>`).join('') +
    `</div><div class="att-note" style="margin-top:10px;text-align:center">点任意同学查看完整加分明细</div></div>`);
}
/* 小组周榜：按自然周汇总每个小组的加分，供小组长选位置 */
function openGroupBoard(off, sortKey) {
  const b = groupWeekBounds();
  if (off !== undefined && off !== null) UI.groupWeekOffset = clamp(Math.floor(+off) || 0, b.minOff, b.maxOff);
  if (sortKey === 'net' || sortKey === 'up') UI.groupSort = sortKey;
  UI.groupWeekOffset = clamp(UI.groupWeekOffset || 0, b.minOff, b.maxOff);
  const o = UI.groupWeekOffset;
  const data = groupWeekRanked(o, UI.groupSort);
  const key = data.key;
  const totalUp = r1(data.rows.reduce((a, r) => a + r.up, 0));
  const totalDown = r1(data.rows.reduce((a, r) => a + r.down, 0));
  const totalCount = data.rows.reduce((a, r) => a + r.count, 0);
  const totalNet = r1(totalUp + totalDown);
  const label = groupWeekLabel(o, data.start);
  const maxVal = Math.max(1, ...data.rows.map((r) => Math.abs(r[key])));
  const rowsHtml = data.rows.map((r) => {
    const val = r[key];
    const pct = clamp(Math.abs(val) / maxVal * 100, 0, 100);
    const sub = key === 'up'
      ? `净 ${fmtPts(r.net)} · 扣 ${fmtPts(r.down)}`
      : `加分 ${fmtPts(r.up)} · 扣分 ${fmtPts(r.down)}`;
    return `<div class="gw-row ${r.rank <= 3 ? 'medal-' + r.rank : ''}">
      <span class="gw-rank">${r.rank}</span>
      <span class="gw-dot" style="background:${r.color}"></span>
      <div class="gw-main"><div class="gw-name">${esc(r.name)}<span>${r.students} 人 · ${r.count} 人次</span></div><div class="gw-sub">${sub}</div><div class="gw-track"><i style="width:${pct.toFixed(1)}%;background:${r.color}"></i></div></div>
      <div class="gw-val"><b class="${val > 0 ? 'up' : val < 0 ? 'dn' : ''}">${fmtPts(val)}</b><span>${key === 'up' ? '本周加分' : '净积分'}</span></div>
    </div>`;
  }).join('');
  const body = `
    <div class="gw-nav">
      <button class="btn btn-light btn-sm" data-act="group-week" data-off="${o - 1}" ${o <= b.minOff ? 'disabled' : ''}>‹ 上一周</button>
      <div class="gw-when"><b>${label}</b><span>${fmtMD(data.start)} – ${fmtMD(data.end)}</span></div>
      <button class="btn btn-light btn-sm" data-act="group-week" data-off="${o + 1}" ${o >= b.maxOff ? 'disabled' : ''}>下一周 ›</button>
    </div>
    <div class="gw-sum">共 <b>${totalCount}</b> 人次 · 加分 <b class="up">+${totalUp}</b> · 扣分 <b class="dn">${totalDown}</b> · 净 <b>${fmtPts(totalNet)}</b></div>
    <div class="seg gw-sort"><button class="${key === 'up' ? 'on' : ''}" data-act="group-sort" data-sort="up">按本周加分</button><button class="${key === 'net' ? 'on' : ''}" data-act="group-sort" data-sort="net">按净积分</button></div>
    <div class="gw-list">${rowsHtml}</div>
    <div class="gw-hint">从高到低排列，同分并列。可以按名次让小组长依次选班级位置；点上方周次可以回看前几周。</div>`;
  modal(`<div class="modal-head"><h2>小组周榜</h2><button class="x" data-close>${I.x}</button></div>
    <div class="modal-body">${body}</div>
    <div class="modal-foot"><button class="btn btn-light" data-act="group-export">${I.down}导出 CSV</button><button class="btn btn-light" data-act="group-print">打印</button><button class="btn btn-dark" data-close>关闭</button></div>`, 'gw-modal');
}
function exportGroupWeek() {
  const data = groupWeekRanked(UI.groupWeekOffset, UI.groupSort);
  const rows = [['排名', '小组', '人数', '本周加分', '本周扣分', '净积分', '人均净分', '人次', '统计区间']];
  data.rows.forEach((r) => rows.push([r.rank, r.name, r.students, r.up, r.down, r.net, r.avg, r.count, `${data.startStr} ~ ${data.endStr}`]));
  downloadFile(`${S.settings.className}-小组周榜-${data.startStr}.csv`, toCSV(rows), 'text/csv;charset=utf-8');
  toast('小组周榜已导出');
}
function printGroupWeek() {
  const data = groupWeekRanked(UI.groupWeekOffset, UI.groupSort);
  const key = data.key;
  const label = groupWeekLabel(UI.groupWeekOffset, data.start);
  const trs = data.rows.map((r) => `<tr class="${r.rank <= 3 ? 'top' : ''}"><td>${r.rank}</td><td class="nm"><i style="background:${r.color}"></i>${esc(r.name)}</td><td>${r.students}</td><td>+${r.up}</td><td>${r.down}</td><td><b>${fmtPts(r.net)}</b></td><td>${fmtPts(r.avg)}</td></tr>`).join('');
  const w = window.open('', '_blank');
  if (!w) { toast('浏览器拦截了打印窗口'); return; }
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(S.settings.className)} 小组周榜</title><style>
    body{font-family:"PingFang SC","Microsoft YaHei",sans-serif;padding:28px;color:#171717}
    h1{font-size:20px;text-align:center;margin:0 0 4px}p{text-align:center;color:#777;margin:0 0 18px;font-size:12px}
    table{border-collapse:collapse;margin:0 auto;min-width:520px}th,td{padding:8px 12px;border-bottom:1px solid #e6e6e3;text-align:center;font-size:13px}
    th{color:#777;font-weight:500}td.nm{text-align:left;font-weight:600}td.nm i{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:6px}
    tr.top td{background:#faf7ee}@media print{body{padding:0}}</style></head><body>
    <h1>${esc(S.settings.className)} 小组周榜</h1>
    <p>${esc(label)} · ${data.startStr} ~ ${data.endStr} · 按${key === 'up' ? '本周加分' : '净积分'}排序</p>
    <table><thead><tr><th>排名</th><th>小组</th><th>人数</th><th>加分</th><th>扣分</th><th>净积分</th><th>人均</th></tr></thead><tbody>${trs}</tbody></table></body></html>`);
  w.document.close();
  setTimeout(() => { try { w.print(); } catch (e) { } }, 300);
}
/* 每个学生的完整加分明细 */
function openPointLog(sid, filter, confirmId) {
  const st = studentById(sid); if (!st) return;
  const f = filter === 'up' || filter === 'down' ? filter : 'all';
  const prevBody = $('.modal-body');
  const scrollTop = prevBody ? prevBody.scrollTop : 0;
  UI.plogFilter = f;
  UI.plogConfirm = confirmId || null;
  const all = pointLogOf(sid);
  const list = f === 'up' ? all.filter((p) => (+p.delta || 0) > 0)
    : f === 'down' ? all.filter((p) => (+p.delta || 0) < 0)
      : all;
  const pst = pointStats(sid);
  const groups = [];
  list.forEach((p) => {
    const d = p.date || '未记录日期';
    let g = groups[groups.length - 1];
    if (!g || g.date !== d) { g = { date: d, items: [] }; groups.push(g); }
    g.items.push(p);
  });
  const row = (p) => {
    if (UI.plogConfirm === p.id) {
      return `<div class="log-item confirm">
        <span class="t">删除这条记录？<b>${esc(p.reason)} ${fmtPts(p.delta)} · ${timeOf(p.ts) || '—'}</b></span>
        <button class="btn btn-light btn-sm" data-act="plog-del-cancel" data-sid="${sid}" data-f="${f}">取消</button>
        <button class="btn btn-red btn-sm" data-act="plog-del" data-sid="${sid}" data-id="${p.id}" data-f="${f}">删除</button>
      </div>`;
    }
    return `<div class="log-item">
      <span class="d">${timeOf(p.ts) || '—'}</span>
      <span class="t">${esc(p.reason)}</span>
      <span class="p ${(+p.delta || 0) > 0 ? 'up' : 'dn'}">${fmtPts(p.delta)}</span>
      <button class="log-del" data-act="plog-del-ask" data-sid="${sid}" data-id="${p.id}" data-f="${f}" title="删除这条记录" aria-label="删除这条记录">${I.trash}</button>
    </div>`;
  };
  const body = `
    <div class="plog-stats">
      <div><b class="up">+${pst.up}</b><span>累计加分</span></div>
      <div><b class="dn">${pst.down}</b><span>累计扣分</span></div>
      <div><b>${fmtPts(pst.total).replace('+', '')}</b><span>当前积分</span></div>
      <div><b>${pst.count}</b><span>记录条数</span></div>
    </div>
    <div class="panel-row" style="margin:12px 0 8px">
      ${[['all', '全部'], ['up', '只看加分'], ['down', '只看扣分']].map(([k, l]) => `<button class="btn btn-sm ${f === k ? 'btn-dark' : 'btn-light'}" data-act="plog-filter" data-sid="${sid}" data-f="${k}">${l}</button>`).join('')}
      <span class="grow"></span>
      <button class="btn btn-light btn-sm" data-act="plog-export" data-sid="${sid}">${I.down}导出明细</button>
    </div>
    <div class="plog-hint">点右侧垃圾桶可以删除误触的记录；删除后 6 秒内可在底部撤销。</div>
    <div class="plog-list">${groups.length ? groups.map((g) => `<div class="plog-day">
      <div class="plog-date">${esc(g.date)}${g.date === dstr() ? ' · 今天' : ''}<span>${g.items.length} 条</span></div>
      ${g.items.map(row).join('')}
    </div>`).join('') : '<div class="att-note">没有符合条件的记录</div>'}</div>`;
  modal(`<div class="modal-head"><h2>${esc(st.name)} · 加分明细</h2><button class="x" data-close>${I.x}</button></div>
    <div class="modal-body">${body}</div>
    <div class="modal-foot"><button class="btn btn-dark" data-close>完成</button></div>`);
  const nb = $('.modal-body');
  if (nb) nb.scrollTop = scrollTop;
}
/* 删除积分后刷新背后的页面；不碰 modalRoot，保证明细弹窗还能重新打开 */
function refreshPointsBehind() {
  if (UI.page === 'class') { renderClass(); renderRail(); }
  else if (UI.page === 'quick') renderQuick();
  else if (UI.page === 'students') renderStudents();
  else if (UI.page === 'settings') renderSettings();
  else if (UI.page === 'timetable') renderTimetable();
}
function deletePointRecord(sid, id, filter) {
  const idx = S.points.findIndex((p) => p.id === id && p.sid === sid);
  if (idx < 0) { toast('没有找到这条记录'); return; }
  const rec = S.points[idx];
  const st = studentById(sid);
  const f = filter === 'up' || filter === 'down' ? filter : (UI.plogFilter || 'all');
  const scrollTop = $('.modal-body') ? $('.modal-body').scrollTop : 0;
  S.points.splice(idx, 1);
  if (!Array.isArray(S.pointsDeleted)) S.pointsDeleted = [];
  if (!S.pointsDeleted.includes(id)) S.pointsDeleted.push(id);
  if (S.pointsDeleted.length > 500) S.pointsDeleted = S.pointsDeleted.slice(-500);
  if (UI.lastPoint && UI.lastPoint.id === id) UI.lastPoint = null;
  UI.deletedPoint = { rec: Object.assign({}, rec), sid, index: idx };
  save();
  refreshPointsBehind();
  openPointLog(sid, f);
  const nb = $('.modal-body');
  if (nb) nb.scrollTop = scrollTop;
  toastAction(`已删除 ${st ? st.name + ' ' : ''}${fmtPts(rec.delta)} · ${rec.reason}`, '撤销', undoDeletePoint, 6000);
}
function undoDeletePoint() {
  const d = UI.deletedPoint;
  if (!d) { toast('没有可撤销的删除'); return; }
  const rec = d.rec;
  const sid = d.sid;
  const st = studentById(sid);
  const scrollTop = $('.modal-body') ? $('.modal-body').scrollTop : 0;
  if (S.points.some((p) => p.id === rec.id)) { UI.deletedPoint = null; toast('这条记录已经恢复了'); return; }
  S.points.splice(clamp(d.index, 0, S.points.length), 0, rec);
  S.pointsDeleted = (S.pointsDeleted || []).filter((id) => id !== rec.id);
  UI.deletedPoint = null;
  save();
  refreshPointsBehind();
  if ($('.plog-stats')) openPointLog(sid, UI.plogFilter || 'all');
  const nb = $('.modal-body');
  if (nb) nb.scrollTop = scrollTop;
  toast(`已恢复 ${st ? st.name + ' ' : ''}${fmtPts(rec.delta)} · ${rec.reason}`);
}
function exportPointLog(sid) {
  const st = studentById(sid); if (!st) return;
  const rows = [['日期', '时间', '事由', '分值']];
  pointLogOf(sid).forEach((p) => rows.push([p.date || '', timeOf(p.ts), p.reason, (+p.delta || 0)]));
  downloadFile(S.settings.className + '-' + st.name + '-加分明细.csv', toCSV(rows), 'text/csv;charset=utf-8');
  toast('加分明细已导出');
}

/* =========================================================
   班级公示栏（黑板）
   ========================================================= */
function openBoard() {
  const lateList = S.students.filter((s) => attOf(s.id) === 'late');
  const latePending = lateList.filter((s) => !(S.board || []).some((e) => e.date === dstr() && e.cat === 'late' && e.sid === s.id)).length;
  const lateLabel = latePending ? `导入今日迟到（${latePending}）` : lateList.length ? '迟到已全部导入' : '导入今日迟到';
  const secs = BOARD_CATS.map((cat) => {
    const items = boardToday(cat.key);
    return `<div class="board-sec">
      <div class="board-sec-head"><span class="tag ${cat.tone}">${cat.label}</span><span class="muted">${items.length ? items.length + ' 条' : '今天还没有'}</span></div>
      <div class="board-chips">${items.map((e) => `<span class="board-chip">${esc(e.text)}<button data-act="board-del" data-id="${e.id}" title="删除">×</button></span>`).join('') || '<span class="board-empty">暂无</span>'}</div>
      <div class="board-add"><input class="inp" id="boardIn-${cat.key}" maxlength="30" list="boardNames" placeholder="${cat.ph}"><button class="btn btn-light btn-sm" data-act="board-add" data-cat="${cat.key}">添加</button></div>
    </div>`;
  }).join('');
  modal(`<div class="modal-head"><h2>班级公示栏</h2><button class="x" data-close>${I.x}</button></div>
    <div class="modal-body">
      <div class="board-tip">内容显示在教室黑板上，只显示<b>今天</b>的条目，第二天自动换新；投屏白板上只读。</div>
      ${secs}
      <datalist id="boardNames">${S.students.map((s) => `<option value="${esc(s.name)}"></option>`).join('')}</datalist>
    </div>
    <div class="modal-foot">
      <button class="btn btn-light" data-act="board-import-late">${lateLabel}</button>
      <button class="btn btn-light" data-act="board-clear">清空今天</button>
      <span class="grow"></span>
      <button class="btn btn-dark" data-close>完成</button>
    </div>`);
}
function boardReopen(cat) {
  const sc = $('.modal-body') ? $('.modal-body').scrollTop : 0;
  openBoard();
  const nb = $('.modal-body'); if (nb) nb.scrollTop = sc;
  const inp = cat ? $('#boardIn-' + cat) : null;
  if (inp) inp.focus();
}
/* 编辑公示后刷新背后的页面（教室 / 设置 / 名单） */
function refreshBoardBehind() {
  if (UI.page === 'class') { renderClass(); renderRail(); }
  else if (UI.page === 'students') { renderStudents(); }
  else {
    const sc = $('.main-scroll') ? $('.main-scroll').scrollTop : 0;
    renderSettings();
    const ns = $('.main-scroll'); if (ns) ns.scrollTop = sc;
  }
}
function addBoardEntry(cat) {
  const inp = $('#boardIn-' + cat);
  const text = inp ? inp.value.trim().slice(0, 30) : '';
  if (!text) { toast('先写点公示内容'); if (inp) inp.focus(); return; }
  if (!Array.isArray(S.board)) S.board = [];
  S.board.push({ id: uid('b'), cat: boardCat(cat).key, text, date: dstr(), ts: Date.now() });
  save(); boardReopen(cat); refreshBoardBehind();
  toast('已添加公示');
}

/* =========================================================
   宠物园
   ========================================================= */
function floatAt(rect, text, color) {
  const el = document.createElement('div');
  el.className = 'float-pt';
  el.textContent = text;
  el.style.color = color || 'var(--green)';
  el.style.left = (rect.left + rect.width / 2) + 'px';
  el.style.top = (rect.top + 10) + 'px';
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1150);
}
function feedPet(sid, n, el) {
  const p = petOf(sid); if (!p) return;
  n = clamp(Math.floor(+n || 1), 1, 50);
  const wallet = petWallet(sid);
  if (n > wallet) { toast(`可用积分只有 ${wallet} 分，先去点评加分`); return; }
  const beforeLv = petLv(p.exp), beforeStage = petStage(p.exp);
  const card = el && el.closest ? el.closest('.pet-card') : null;
  const rect = card ? card.getBoundingClientRect() : null;
  p.exp += n;
  p.lastFed = dstr();
  save();
  const detailOpen = !!$('.pet-detail');
  const scroll = $('.pets-page') ? $('.pets-page').scrollTop : 0;
  const afterLv = petLv(p.exp), afterStage = petStage(p.exp);
  renderClass();
  const np = $('.pets-page'); if (np) np.scrollTop = scroll;
  if (detailOpen) openPet(sid);
  if (rect) floatAt(rect, '+' + n, 'var(--green)');
  if (afterStage > beforeStage) {
    toast(`进化！${petDef(p.kind).stages[afterStage]} · Lv.${afterLv}` + (afterStage === 3 ? ' · 可以领养新伙伴了' : ''));
  } else if (afterLv > beforeLv) {
    toast(`${p.name || petDef(p.kind).name} 升到 Lv.${afterLv}`);
  } else {
    toast(`投喂成功，成长 +${n}`);
  }
}
function openPet(sid) {
  const st = studentById(sid); if (!st) return;
  const p = petOf(sid);
  if (!p) { openPetPicker(sid, 'adopt'); return; }
  const list = petList(sid), entry = petEntry(sid);
  const def = petDef(p.kind), lv = petLv(p.exp), stage = petStage(p.exp), pr = petBar(p.exp);
  const wallet = petWallet(sid);
  const band = groupColor(st.group);
  const canAdopt = !RO && petCanAdopt(sid);
  const nextEvo = [4, 7, 10].find((x) => x > lv);
  const evo = [0, 1, 2, 3].map((s) =>
    `<div class="evo-item ${stage === s ? 'on' : ''}"><div class="eart">${petSVG(p.kind, s, 56, band)}</div><div class="en">${esc(def.stages[s])}</div><div class="el">Lv.${PET_STAGE_AT[s]}</div></div>` +
    (s < 3 ? `<span class="evo-arrow">›</span>` : '')
  ).join('');
  let nextText;
  if (lv >= 10) nextText = '已经满级 · 最终形态' + (canAdopt ? ' · 可以领养新伙伴了' : '');
  else {
    nextText = '距离 Lv.' + (lv + 1) + ' 还需 ' + (PET_LEVELS[lv] - p.exp) + ' 分';
    nextText += nextEvo ? ' · 下次进化在 Lv.' + nextEvo : ' · 再升级就是最终形态';
  }
  const feedBtns = [1, 5, 10].map(function (n) {
    return '<button class="btn btn-sm btn-dark" data-act="pet-feed" data-sid="' + sid + '" data-n="' + n + '"' + ((n > wallet || lv >= 10) ? ' disabled' : '') + '>投喂 ' + n + ' 分</button>';
  }).join('');
  const actions = RO ? '' : '<div class="pd-actions">' + feedBtns +
    (canAdopt && list.length ? '<button class="btn btn-sm btn-dark" data-act="pet-adopt" data-sid="' + sid + '">＋ 领养新伙伴</button>' : '') + '</div>';
  const roster = list.length > 1 ?
    '<div class="pd-roster-wrap"><div class="sec-title">我的宠物 · ' + list.length + ' 只 <span class="muted" style="font-weight:400;font-size:11.5px">点一下切换出战</span></div>' +
    '<div class="pet-roster">' + list.map((q, i) => {
      const qd = petDef(q.kind), qlv = petLv(q.exp);
      return '<button class="roster-item ' + (i === entry.active ? 'on' : '') + '" data-act="pet-switch" data-sid="' + sid + '" data-idx="' + i + '">' +
        '<div class="rimg">' + petSVG(q.kind, petStage(q.exp), 42, band) + '</div>' +
        '<div class="rname">' + esc(q.name || qd.name) + '</div>' +
        '<div class="rlv">Lv.' + qlv + (petDone(q) ? ' · 完全体' : '') + '</div></button>';
    }).join('') + '</div></div>' : '';
  const manage = RO ? '' :
    '<div class="pd-manage"><div class="pd-lbl">当前出战的宠物名字</div>' +
    '<div class="panel-row"><input class="inp" id="petName" maxlength="8" value="' + esc(p.name || def.name) + '">' +
    '<button class="btn btn-light" data-act="pet-rename" data-sid="' + sid + '">改名</button>' +
    '<button class="btn btn-light" data-act="pet-change" data-sid="' + sid + '">更换形象</button></div>' +
    '<div class="hint" style="margin-top:6px">更换形象会保留当前宠物已投入的成长值，名字会恢复成新宠物的默认名。</div></div>';
  modal(`<div class="modal-head"><h2>${esc(st.name)} 的宠物${list.length > 1 ? '（' + list.length + ' 只）' : ''}</h2><button class="x" data-close>${I.x}</button></div>
    <div class="modal-body pet-detail">
      <div class="pd-top">
        <div class="pd-art">${petSVG(p.kind, stage, 132, band)}</div>
        <div class="grow">
          <div class="pd-name">${esc(p.name || def.name)} <span class="tag pink">Lv.${lv} · ${esc(def.stages[stage])}</span></div>
          <div class="pd-meta">主人：${esc(st.name)} · 这只累计投入 <b class="num">${p.exp}</b> 分 · 可用 <b class="num">${wallet}</b> 分</div>
          <div class="pet-bar pd-bar"><i style="width:${pr.pct.toFixed(1)}%"></i></div>
          <div class="pd-next">${nextText}</div>
          ${actions}
        </div>
      </div>
      ${roster}
      <div class="pd-evo"><div class="sec-title">进化路线 <span class="muted" style="font-weight:400;font-size:11.5px">积分投入越多，形态越强</span></div><div class="evo-row">${evo}</div></div>
      ${manage}
    </div>
    <div class="modal-foot"><button class="btn btn-light" data-close>关闭</button></div>`);
}
function openPetPicker(sid, mode) {
  const st = studentById(sid); if (!st) return;
  const list = petList(sid);
  const cur = petOf(sid);
  const isChange = mode === 'change' && !!cur;
  if (!isChange && list.length && !petCanAdopt(sid)) {
    toast('当前宠物进化到完全体后，才能领养新伙伴');
    return;
  }
  const owned = new Set(list.map((p) => p.kind));
  const band = groupColor(st.group);
  const section = (type, label) => `<div class="pick-type">${label}</div><div class="species-grid">` +
    PET_SPECIES.filter((p) => p.type === type).map((p) => {
      const dis = !isChange && owned.has(p.id);
      return `<button class="species-card ${isChange && cur.kind === p.id ? 'on' : ''} ${dis ? 'owned' : ''}" data-act="pet-pick" data-sid="${sid}" data-kind="${p.id}" data-mode="${isChange ? 'change' : 'adopt'}" ${dis ? 'disabled' : ''}>
        <div class="sart">${petSVG(p.id, 0, 58, band)}</div>
        <div class="snm">${p.name}</div>
        <div class="stg">${dis ? '已拥有' : p.stages.join(' → ')}</div>
      </button>`;
    }).join('') + `</div>`;
  const title = isChange ? '更换宠物形象' : (list.length ? '领养新伙伴' : '选择你的宠物');
  const hint = isChange ? '成长值会保留，名字将恢复为新宠物的默认名。'
    : (list.length ? '领养免费；已经养成的宠物会留在收藏里，新伙伴从 Lv.1 开始。' : '领养免费；之后用课堂积分投喂它长大、进化。');
  modal(`<div class="modal-head"><h2>${title}</h2><button class="x" data-close>${I.x}</button></div>
    <div class="modal-body">
      <div class="hint" style="margin-bottom:4px">${hint}</div>
      ${section('animal', '小宠物')}${section('fantasy', '奇幻伙伴')}${section('plant', '植物')}
    </div>
    <div class="modal-foot"><button class="btn btn-light" data-close>取消</button></div>`);
}
function choosePet(sid, kind, mode) {
  const st = studentById(sid); if (!st) return;
  const def = petDef(kind);
  const cur = petOf(sid), list = petList(sid);
  let msg;
  if (mode === 'change' && cur) {
    cur.kind = kind;
    cur.name = def.name;
    msg = '已更换形象，成长值保留';
  } else {
    if (list.length && !petCanAdopt(sid)) { toast('当前宠物进化到完全体后，才能领养新伙伴'); return; }
    if (list.some((p) => p.kind === kind)) { toast('这只宠物已经在收藏里了，换一只吧'); return; }
    const entry = ensurePetEntry(sid);
    entry.list.push({ id: uid('pet'), kind, name: def.name, exp: 0, adoptedAt: Date.now(), lastFed: '' });
    entry.active = entry.list.length - 1;
    msg = `领养成功：${def.name}`;
  }
  save(); closeModal();
  const scroll = $('.pets-page') ? $('.pets-page').scrollTop : 0;
  render();
  const np = $('.pets-page'); if (np) np.scrollTop = scroll;
  if (studentById(sid)) openPet(sid);
  toast(msg);
}
function switchPet(sid, idx) {
  petSetActive(sid, idx);
  save();
  const scroll = $('.pets-page') ? $('.pets-page').scrollTop : 0;
  render();
  const np = $('.pets-page'); if (np) np.scrollTop = scroll;
  openPet(sid);
}
function renamePet(sid) {
  const p = petOf(sid); if (!p) return;
  const inp = $('#petName'); if (!inp) return;
  const v = String(inp.value || '').trim().slice(0, 8);
  p.name = v || petDef(p.kind).name;
  save(); openPet(sid); toast('名字已保存');
}
function openPetRules() {
  modal(`<div class="modal-head"><h2>宠物园玩法</h2><button class="x" data-close>${I.x}</button></div>
    <div class="modal-body about-list" style="line-height:1.9;padding-bottom:14px">
      <b>1. 领养</b>：点「待领养」里的同学，从 50 种小宠物、奇幻伙伴和植物里选一只，免费领养。<br>
      <b>2. 投喂</b>：在点评里加的分数会变成「可用积分」，1 分 = 1 点成长。<br>
      <b>3. 升级</b>：成长值累积到 Lv.4、Lv.7、Lv.10 时自动进化，每种宠物有 4 个形态。<br>
      <b>4. 养第二只</b>：一只宠物练到 Lv.10 完全体后，就可以领养新伙伴。已经养成的宠物会留在收藏里，可以在详情里随时切换出战。<br>
      <b>5. 排名不受影响</b>：投喂只消耗可用积分，积分榜仍按大家累计表现排名，不会因为养宠物掉名次。<br>
      <b>6. 换形象</b>：宠物详情里可以改名、换形象，当前宠物已投入的成长值会保留。<br>
      <span class="muted">小提示：可用积分 = 累计积分 − 所有宠物已投入的成长值，最低为 0；已经长出来的形态不会退化。</span>
    </div>
    <div class="modal-foot"><button class="btn btn-dark" data-close>知道了</button></div>`);
}

/* =========================================================
   档案抽屉
   ========================================================= */
function petDrawer(st) {
  const p = petOf(st.id), list = petList(st.id);
  if (!p) {
    return `<div class="sec-title">宠物 <span class="grow"></span></div>
      <div class="drawer-pet empty"><div class="grow"><b>还没有领养宠物</b><div class="att-note">课堂积分可以变成宠物的成长值</div></div>${RO ? '' : `<button class="btn btn-dark btn-sm" data-act="pet-adopt" data-sid="${st.id}">去领养</button>`}</div>`;
  }
  const def = petDef(p.kind), lv = petLv(p.exp), stage = petStage(p.exp);
  return `<div class="sec-title">宠物 <span class="grow"></span>${list.length > 1 ? `<span class="tag gray">${list.length} 只</span>` : ''}<span class="tag pink">Lv.${lv} · ${esc(def.stages[stage])}</span></div>
    <div class="drawer-pet">${petSVG(p.kind, stage, 52, groupColor(st.group))}<div class="grow"><b>${esc(p.name || def.name)}</b><div class="att-note">可用 ${petWallet(st.id)} 分 · 共投入 ${petSpent(st.id)} 分</div><div class="pet-bar"><i style="width:${petBar(p.exp).pct.toFixed(1)}%"></i></div></div><button class="btn btn-light btn-sm" data-act="pet-open" data-sid="${st.id}">查看</button></div>`;
}
function openProfile(sid) {
  const st = studentById(sid); if (!st) return;
  drawerSid = sid;
  closePop();
  const seat = seatOf(sid);
  const pts = pointLogOf(sid).slice(0, 8);
  const pst = pointStats(sid);
  const notes = growthOf(sid);
  const bd = daysToBirthday(st.birthday);
  const total = pointsOf(sid);
  const hwSum = hwStudentSummary(sid);
  const hwList = hwSorted().filter((h) => hwRecOf(h, sid)).slice(0, 6);
  const scoreAll = scoreHistoryOf(sid);
  const scoreList = scoreAll.slice(-4).reverse();
  const noteDate = /^\d{4}-\d{2}-\d{2}$/.test(String(UI.noteDate || '')) ? UI.noteDate : dstr();
  const extraRows = [
    ['家庭情况', st.family], ['健康情况', st.health], ['学习情况', st.study],
    ['性格特长', st.traits], ['备注', st.note]
  ].filter(([, v]) => v);
  let contactRows = '';
  if (st.parentName || st.parentRel || st.phone) {
    contactRows += `<dt>家长</dt><dd>${esc(st.parentName || '—')}${st.parentRel ? `（${esc(st.parentRel)}）` : ''}${st.phone ? ` · ${esc(st.phone)}` : ''}</dd>`;
  }
  if (st.parent2Name || st.parent2Rel || st.parent2Phone) {
    contactRows += `<dt>备用联系人</dt><dd>${esc(st.parent2Name || '—')}${st.parent2Rel ? `（${esc(st.parent2Rel)}）` : ''}${st.parent2Phone ? ` · ${esc(st.parent2Phone)}` : ''}</dd>`;
  }
  const body = `
    <div class="sec-title">基本信息</div>
    <dl class="kv">
      <dt>性别</dt><dd>${st.gender === 'F' ? '女' : '男'}${bd !== null ? ` · ${ageOf(st.birthday)} 岁` : ''}</dd>
      <dt>学号</dt><dd>${esc(st.no || '—')}</dd>
      <dt>小组</dt><dd>${groupTag(st.group)}${st.role ? ` <span class="tag blue">${esc(st.role)}</span>` : ''}</dd>
      <dt>座位</dt><dd>${seat ? `第 ${+seat.split('-')[0] + 1} 排 · 第 ${+seat.split('-')[1] + 1} 座` : '未排座'}</dd>
      <dt>生日</dt><dd>${esc(st.birthday || '—')}${bd !== null ? ` · ${bd === 0 ? '今天' : bd + ' 天后'}` : ''}</dd>
      ${st.dorm ? `<dt>住宿</dt><dd>${esc(st.dorm)}</dd>` : ''}
      ${contactRows}
      ${st.tags.length ? `<dt>标签</dt><dd>${st.tags.map((t) => `<span class="tag">${esc(t)}</span>`).join(' ')}</dd>` : ''}
    </dl>
    ${extraRows.length ? `<div class="sec-title">档案</div><dl class="kv">${extraRows.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : ''}
    <div class="sec-title">今日考勤 <span class="grow"></span><span class="tag ${ATT_TONE[attOf(sid)]}">${ATT_LABEL[attOf(sid)]}</span></div>
    <div class="panel-row">${['present', 'leave', 'absent', 'late'].map((k) => `<button class="btn btn-sm ${attOf(sid) === k ? 'btn-dark' : 'btn-light'}" data-act="att-set" data-sid="${sid}" data-status="${k}">${ATT_LABEL[k]}</button>`).join('')}</div>
    <div class="sec-title">作业 <span class="grow"></span><span class="muted">未交 ${hwSum.missing} 次</span></div>
    ${hwList.length ? `<div class="hw-mini-list">${hwList.map((h) => {
      const def = hwStateDef(hwRecOf(h, sid).st);
      return `<div class="hw-mini"><span class="tag ${def.tone}">${def.full}</span><span class="grow">${esc(h.title)}</span><span class="hw-date">${esc(h.due || '')}</span></div>`;
    }).join('')}</div>` : '<div class="att-note">还没有作业记录</div>'}
    <div class="sec-title">成绩 <span class="grow"></span><span class="muted">${scoreAll.length} 次</span></div>
    ${scoreList.length ? `<div class="hw-mini-list">${scoreList.map((e) => {
      const r = examRecord(e, sid) || {};
      const rank = examRank(e, sid);
      return `<div class="hw-mini"><span class="tag blue">${esc(e.date || '')}</span><span class="grow">${esc(e.name)}</span><b>${fmtPts(r.total || 0).replace('+', '')}/${examFullScore(e)}</b>${rank ? `<span class="hw-date">第 ${rank} 名</span>` : ''}</div>`;
    }).join('')}</div>` : '<div class="att-note">还没有成绩记录</div>'}
    <div class="panel-row" style="justify-content:flex-end;margin-top:6px"><button class="btn btn-light btn-sm" data-act="student-scores" data-sid="${sid}">查看成绩档案</button></div>
    <div class="sec-title">加分明细 <span class="grow"></span><b class="num">${fmtPts(total).replace('+', '')}</b> 分</div>
    <div class="point-sum"><span class="up">累计加分 +${pst.up}</span><span class="dn">累计扣分 ${pst.down}</span><span>共 ${pst.count} 条</span></div>
    <div class="panel-row" style="flex-wrap:wrap;gap:6px">${REASONS.slice(0, 4).map((x) => `<button class="btn btn-sm btn-light" data-act="point-add" data-sid="${sid}" data-delta="${x.d}" data-reason="${esc(x.t)}">${esc(x.t)} ${fmtPts(x.d)}</button>`).join('')}</div>
    <div class="log" style="margin-top:10px">${pts.length ? pts.map((p) => `<div class="log-item"><span class="d">${esc(p.date || '')}${timeOf(p.ts) ? ' ' + timeOf(p.ts) : ''}</span><span class="t">${esc(p.reason)}</span><span class="p ${(+p.delta || 0) > 0 ? 'up' : 'dn'}">${fmtPts(p.delta)}</span></div>`).join('') : '<div class="att-note">还没有积分记录</div>'}</div>
    <div class="panel-row" style="justify-content:flex-end;margin-top:8px"><button class="btn btn-light btn-sm" data-act="plog-open" data-sid="${sid}">查看全部明细${pst.count > pts.length ? `（${pst.count} 条）` : ''}</button></div>
    ${petDrawer(st)}
    <div class="sec-title">成长记录 <span class="grow"></span><span class="muted">${notes.length} 条</span></div>
    <div class="note-kinds">${GROWTH_KINDS.map((k) => `<button class="note-kind ${UI.noteKind === k.k ? 'on' : ''}" data-act="note-kind" data-k="${k.k}">${k.label}</button>`).join('')}</div>
    <textarea class="ta" id="noteText" placeholder="记录一次表扬、谈话、家访或获奖…"></textarea>
    <div class="note-form-foot"><input class="inp note-date" id="noteDate" type="date" value="${esc(noteDate)}"><button class="btn btn-sm btn-dark" data-act="note-add" data-sid="${sid}">保存记录</button></div>
    <div class="note-list" style="margin-top:10px">${notes.length ? notes.map((n) => {
      const k = growthKindDef(n.kind);
      return `<div class="note-item"><div class="nd"><span class="tag ${k.tone}">${k.label}</span><span class="nd-date">${esc(n.date)}${n.date === dstr() ? ' · 今天' : ''}</span><span class="grow"></span>${RO ? '' : `<button class="note-del" data-act="note-del" data-id="${n.id}" data-sid="${sid}" title="删除这条记录" aria-label="删除这条记录">${I.trash}</button>`}</div><div>${esc(n.text)}</div></div>`;
    }).join('') : '<div class="att-note">还没有成长记录，从上面选一个类型开始记。</div>'}</div>`;
  drawer(`
    <div class="drawer-head">${avatar(st, 54)}<div><div class="drawer-title">${esc(st.name)}</div><div class="drawer-sub">${groupName(st.group)}${st.role ? ' · ' + esc(st.role) : ''} · ${pointsOf(sid)} 分</div></div><button class="drawer-close" data-close>${I.x}</button></div>
    <div class="drawer-body">${body}</div>
    <div class="drawer-foot"><button class="btn btn-light" data-act="student-edit" data-sid="${sid}">编辑资料</button><button class="btn btn-light" data-act="student-del" data-sid="${sid}">删除</button><button class="btn btn-dark" data-act="close-drawer">完成</button></div>`);
}

/* =========================================================
   弹窗 / 抽屉
   ========================================================= */
function modal(html, cls) {
  $('#modalRoot').innerHTML = `<div class="mask" data-close></div><div class="modal ${cls || ''}">${html}</div>`;
}
function drawer(html) {
  $('#modalRoot').innerHTML = `<div class="mask" data-close></div><div class="drawer">${html}</div>`;
}
function closeModal() { $('#modalRoot').innerHTML = ''; drawerSid = null; }

function profileFields(st) {
  const v = (k) => esc(st && st[k] ? st[k] : '');
  return `
    <div class="sec-title" style="margin-top:2px">家长与联系人</div>
    <div class="form-grid">
      <div class="field"><label>家长姓名</label><input class="inp" id="f-parentName" value="${v('parentName')}" placeholder="选填" maxlength="20"></div>
      <div class="field"><label>关系</label><input class="inp" id="f-parentRel" value="${v('parentRel')}" placeholder="父亲 / 母亲 / 祖父母" maxlength="10"></div>
      <div class="field"><label>家长电话</label><input class="inp" id="f-phone" value="${v('phone')}" placeholder="选填" maxlength="30"></div>
      <div class="field"><label>第二联系人</label><input class="inp" id="f-parent2Name" value="${v('parent2Name')}" placeholder="选填" maxlength="20"></div>
      <div class="field"><label>第二关系</label><input class="inp" id="f-parent2Rel" value="${v('parent2Rel')}" placeholder="选填" maxlength="10"></div>
      <div class="field"><label>第二电话</label><input class="inp" id="f-parent2Phone" value="${v('parent2Phone')}" placeholder="选填" maxlength="30"></div>
    </div>
    <div class="sec-title">家庭与健康</div>
    <div class="form-grid">
      <div class="field"><label>住宿</label><input class="inp" id="f-dorm" value="${v('dorm')}" placeholder="走读 / 住宿" maxlength="10"></div>
      <div class="field"><label>健康情况</label><input class="inp" id="f-health" value="${v('health')}" placeholder="过敏、近视、需注意的情况" maxlength="60"></div>
      <div class="field"><label>学习情况</label><input class="inp" id="f-study" value="${v('study')}" placeholder="各科强弱、学习习惯" maxlength="60"></div>
      <div class="field"><label>性格特长</label><input class="inp" id="f-traits" value="${v('traits')}" placeholder="性格、兴趣、特长" maxlength="60"></div>
      <div class="field full"><label>家庭情况</label><textarea class="ta" id="f-family" style="height:72px">${v('family')}</textarea></div>
      <div class="field full"><label>备注</label><textarea class="ta" id="f-note" style="height:72px">${v('note')}</textarea></div>
    </div>`;
}
function readProfileFields() {
  const val = (id) => { const el = $('#' + id); return el ? String(el.value || '').trim() : ''; };
  return {
    parentName: val('f-parentName'), parentRel: val('f-parentRel'), phone: val('f-phone'),
    parent2Name: val('f-parent2Name'), parent2Rel: val('f-parent2Rel'), parent2Phone: val('f-parent2Phone'),
    dorm: val('f-dorm'), family: val('f-family'), health: val('f-health'),
    study: val('f-study'), traits: val('f-traits'), note: val('f-note')
  };
}
function openAdd(seatKey) {
  const groupOpts = GROUPS.map((g, i) => `<option value="${i}">${g.name}</option>`).join('');
  modal(`<div class="modal-head"><h2>添加学生</h2><button class="x" data-close>${I.x}</button></div>
    <div class="modal-body"><div class="form-grid">
      <div class="field"><label>姓名 <span style="color:var(--red)">*</span></label><input class="inp" id="f-name" placeholder="学生姓名" maxlength="20"></div>
      <div class="field"><label>性别</label><select class="sel" id="f-gender"><option value="M">男</option><option value="F">女</option></select></div>
      <div class="field"><label>学号</label><input class="inp" id="f-no" placeholder="如 01" maxlength="10"></div>
      <div class="field"><label>小组</label><select class="sel" id="f-group">${groupOpts}</select></div>
      <div class="field"><label>职务</label><input class="inp" id="f-role" placeholder="班长 / 学习委员…" maxlength="20"></div>
      <div class="field"><label>生日</label><input class="inp" id="f-birthday" type="date"></div>
    </div>${profileFields(null)}</div>
    <div class="modal-foot"><button class="btn btn-light" data-close>取消</button><button class="btn btn-dark" data-act="student-save" data-seat="${seatKey || ''}">保存</button></div>`);
  setTimeout(() => { const el = $('#f-name'); if (el) el.focus(); }, 50);
}
function openEdit(sid) {
  const st = studentById(sid); if (!st) return;
  const groupOpts = GROUPS.map((g, i) => `<option value="${i}" ${st.group === i ? 'selected' : ''}>${g.name}</option>`).join('');
  modal(`<div class="modal-head"><h2>编辑学生</h2><button class="x" data-close>${I.x}</button></div>
    <div class="modal-body"><div class="form-grid">
      <div class="field"><label>姓名 <span style="color:var(--red)">*</span></label><input class="inp" id="f-name" value="${esc(st.name)}" maxlength="20"></div>
      <div class="field"><label>性别</label><select class="sel" id="f-gender"><option value="M" ${st.gender === 'M' ? 'selected' : ''}>男</option><option value="F" ${st.gender === 'F' ? 'selected' : ''}>女</option></select></div>
      <div class="field"><label>学号</label><input class="inp" id="f-no" value="${esc(st.no)}" maxlength="10"></div>
      <div class="field"><label>小组</label><select class="sel" id="f-group">${groupOpts}</select></div>
      <div class="field"><label>职务</label><input class="inp" id="f-role" value="${esc(st.role)}" maxlength="20"></div>
      <div class="field"><label>生日</label><input class="inp" id="f-birthday" type="date" value="${esc(st.birthday)}"></div>
    </div>${profileFields(st)}</div>
    <div class="modal-foot"><button class="btn btn-light" data-close>取消</button><button class="btn btn-dark" data-act="student-update" data-sid="${sid}">保存</button></div>`);
}
function saveStudent(seatKey) {
  const name = $('#f-name').value.trim();
  if (!name) { toast('请填写姓名'); return; }
  const st = Object.assign({
    id: uid('s'), name, gender: $('#f-gender').value, no: $('#f-no').value.trim(),
    group: +$('#f-group').value, role: $('#f-role').value.trim(), tags: [],
    birthday: $('#f-birthday').value, updatedAt: Date.now()
  }, readProfileFields());
  S.students.push(st);
  let key = seatKey;
  if (!key || (key && S.seats[key])) key = firstEmptySeat();
  if (key) S.seats[key] = st.id;
  save(); closeModal(); render();
  toast(name + (key ? ' 已加入' : ' 已加入，暂未排座'));
}
function updateStudent(sid) {
  const st = studentById(sid); if (!st) return;
  const name = $('#f-name').value.trim();
  if (!name) { toast('请填写姓名'); return; }
  st.name = name; st.gender = $('#f-gender').value; st.no = $('#f-no').value.trim();
  st.group = +$('#f-group').value; st.role = $('#f-role').value.trim();
  st.birthday = $('#f-birthday').value;
  Object.assign(st, readProfileFields());
  st.updatedAt = Date.now();
  save(); closeModal(); render(); toast('已保存');
}
function removeStudent(sid) {
  const st = studentById(sid); if (!st) return;
  if (!confirm(`确定删除 ${st.name} 吗？相关的积分和成长记录也会一起删除。`)) return;
  S.students = S.students.filter((s) => s.id !== sid);
  for (const k in S.seats) if (S.seats[k] === sid) delete S.seats[k];
  S.points = S.points.filter((p) => p.sid !== sid);
  S.notes = S.notes.filter((n) => n.sid !== sid);
  (S.homeworks || []).forEach((h) => { if (h.records) delete h.records[sid]; });
  if (S.pets) delete S.pets[sid];
  Object.keys(S.attendance).forEach((d) => { if (S.attendance[d]) delete S.attendance[d][sid]; });
  save(); closeModal(); render(); toast('已删除');
}
function firstEmptySeat() {
  const L = layout();
  for (let r = 0; r < L.rows; r++) for (let c = 0; c < L.pairs * 2; c++) {
    const k = r + '-' + c;
    if (!S.seats[k]) return k;
  }
  return null;
}

/* ---------- 导入 ---------- */
function openImport() {
  modal(`<div class="modal-head"><h2>导入学生名单</h2><button class="x" data-close>${I.x}</button></div>
    <div class="modal-body">
      <div class="field"><label>从 Excel 复制，直接粘贴到下框</label><textarea class="ta" id="impText" style="height:170px" placeholder="姓名\t性别\t学号\t生日\t小组\t职务\n张三\t男\t01\t2012-05-06\t第一组\t\"></textarea><div class="hint">第一行是表头。支持姓名、性别、学号、生日、小组、职务、家长姓名、关系、家长电话、第二联系人、住宿、家庭情况、健康情况、学习情况、性格特长、备注。只有姓名必填。</div></div>
      <div class="panel-row" style="margin-top:10px"><input type="file" id="impFile" accept=".csv,.txt" style="display:none"><button class="btn btn-light btn-sm" data-act="imp-file">选择 CSV 文件</button><span class="muted" style="font-size:12px">或直接粘贴</span></div>
    </div>
    <div class="modal-foot"><button class="btn btn-light" data-close>取消</button><button class="btn btn-dark" data-act="imp-do">导入</button></div>`);
}
function parseTable(text) {
  const raw = String(text || '').replace(/\r/g, '').trim();
  if (!raw) return [];
  const delim = raw.includes('\t') ? '\t' : ',';
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (q) {
      if (ch === '"' && raw[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') q = false;
      else cur += ch;
    } else if (ch === '"') q = true;
    else if (ch === delim) { row.push(cur.trim()); cur = ''; }
    else if (ch === '\n') { row.push(cur.trim()); rows.push(row); row = []; cur = ''; }
    else cur += ch;
  }
  row.push(cur.trim()); rows.push(row);
  return rows.filter((r) => r.some((x) => x !== ''));
}
function doImport() {
  const text = $('#impText') ? $('#impText').value : '';
  const rows = parseTable(text);
  if (rows.length < 2) { toast('没有识别到学生数据'); return; }
  const head = rows[0].map((x) => x.replace(/\s/g, ''));
  const idx = (names) => head.findIndex((h) => names.includes(h));
  let iName = idx(['姓名', '学生姓名', '学生', '名字', 'name']), iSex = idx(['性别', 'sex', 'gender']), iNo = idx(['学号', '编号', 'no']), iBd = idx(['生日', '出生日期', 'birthday']), iGroup = idx(['小组', '组别', 'group']), iRole = idx(['职务', '职位', 'role']), iPhone = idx(['电话', '家长电话', '手机', 'phone']), iNote = idx(['备注', 'note']);
  let iParentName = idx(['家长姓名', '联系人', '家长', '父亲', '母亲']), iParentRel = idx(['关系', '家长关系', '称谓']);
  let iParent2Name = idx(['第二联系人', '备用联系人', '联系人2', '家长2']), iParent2Rel = idx(['第二关系', '关系2']), iParent2Phone = idx(['第二电话', '备用电话', '家长2电话']);
  let iDorm = idx(['住宿', '是否住宿', '住校']), iFamily = idx(['家庭情况', '家庭结构', '家庭']), iHealth = idx(['健康情况', '健康', '身体状况']), iStudy = idx(['学习情况', '学习']), iTraits = idx(['性格特长', '性格', '特长']);
  let dataRows = rows.slice(1);
  if (iName < 0) { iName = 0; dataRows = rows; }
  let added = 0;
  dataRows.forEach((r, i) => {
    const name = (r[iName] || '').trim();
    if (!name) return;
    const group = iGroup >= 0 && r[iGroup] ? parseGroup(r[iGroup], i % GROUPS.length) : i % GROUPS.length;
    let birthday = iBd >= 0 ? (r[iBd] || '').trim().replace(/[\/.]/g, '-') : '';
    const m = birthday.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (m) birthday = m[1] + '-' + pad2(m[2]) + '-' + pad2(m[3]);
    const sexRaw = iSex >= 0 ? (r[iSex] || '').trim() : '';
    const gender = /女|F|female/i.test(sexRaw) ? 'F' : 'M';
    const cell = (i) => (i >= 0 ? String(r[i] || '').trim() : '');
    const st = {
      id: uid('s'), name, gender, no: cell(iNo), group, role: cell(iRole), tags: [], birthday,
      phone: cell(iPhone), note: cell(iNote),
      parentName: cell(iParentName), parentRel: cell(iParentRel),
      parent2Name: cell(iParent2Name), parent2Rel: cell(iParent2Rel), parent2Phone: cell(iParent2Phone),
      dorm: cell(iDorm), family: cell(iFamily), health: cell(iHealth), study: cell(iStudy), traits: cell(iTraits),
      updatedAt: Date.now()
    };
    S.students.push(st);
    const key = firstEmptySeat(); if (key) S.seats[key] = st.id;
    added++;
  });
  save(); closeModal(); render(); toast(`已导入 ${added} 名学生`);
}

/* =========================================================
   事件
   ========================================================= */

/* =========================================================
   事件
   ========================================================= */
const RO_BLOCK = new Set([
  'nav', 'goto-import', 'goto-import-2', 'imp-do', 'imp-file',
  'att-all', 'att-set', 'points-class', 'point-add', 'pt-step', 'point-custom',
  'q-score', 'q-undo', 'q-preset-save',
  'seat-shuffle', 'seat-fill', 'seat-undo',
  'student-add', 'student-edit', 'student-del', 'student-save', 'student-update', 'student-view', 'score-del',
  'student-rollno', 'student-roll-print',
  'todo-toggle', 'todo-del', 'todo-add', 'birthday-wish', 'note-add', 'note-del',
  'sched-add', 'sched-del', 'board-open', 'board-add', 'board-del', 'board-import-late', 'board-clear',
  'plog-del-ask', 'plog-del',
  'hw-new', 'hw-save', 'hw-all', 'hw-del', 'hw-mark',
  'exam-new', 'exam-create', 'exam-del', 'exam-clone', 'exam-clone-do', 'exam-key', 'exam-cards', 'scan-open', 'scan-back', 'scan-photo-pick', 'scan-camera', 'scan-photo-rm', 'scan-run', 'scan-ai', 'scan-apply', 'scan-qr', 'exam-key-scan', 'exam-key-save', 'key-add', 'key-del', 'exam-paste-do', 'ai-apply', 'ai-run', 'ai-cfg-save', 'ai-cfg-clear',
  'class-new', 'class-roster-import', 'class-stu-del', 'class-rename', 'class-del',
  'tt-import', 'tt-settings', 'tt-cell', 'tt-cell-save', 'tt-cell-clear',
  'tt-import-target', 'tt-import-tab', 'tt-import-preview', 'tt-import-back', 'tt-import-apply',
  'tt-import-file', 'tt-manual', 'tt-sch-add', 'tt-sch-del', 'tt-settings-save', 'tt-clear',
  'pet-adopt', 'pet-pick', 'pet-feed', 'pet-rename', 'pet-change', 'pet-switch',
  'data-import', 'demo-load', 'data-clear', 'pick-point'
]);

const ACTIONS = {
  nav: (el) => { stopPick(); UI.page = el.dataset.page; Cls.pick = null; Cls.sel = null; Cls.hand = null; render(); },
  'view-toggle': () => setTeacherView(!teacherView),
  'view-set': (el) => setTeacherView(el.dataset.v === 'teacher'),
  'group-board': () => openGroupBoard(0),
  'group-week': (el) => openGroupBoard(+el.dataset.off),
  'group-sort': (el) => openGroupBoard(UI.groupWeekOffset, el.dataset.sort),
  'group-export': () => exportGroupWeek(),
  'group-print': () => printGroupWeek(),
  'hw-new': () => openHomeworkCreate(),
  'hw-save': () => saveHomework(),
  'hw-list': () => openHomeworkList(),
  'hw-select': (el) => selectHomework(el.dataset.id),
  'hw-missing': (el) => openHomeworkMissing(el.dataset.id),
  'hw-all': () => markAllHomework(),
  'hw-mark': (el) => markHomeworkDone(el.dataset.id, el.dataset.sid),
  'hw-export': (el) => exportHomework(el.dataset.id),
  'hw-del': (el) => deleteHomework(el.dataset.id),
  'exam-new': () => openExamNew(),
  'exam-create': () => createExam(),
  'exam-clone': () => openExamClone(),
  'exam-clone-do': () => cloneExamToClasses(),
  'ex-class-all': (el) => { const box = $('#' + el.dataset.target); if (box) box.querySelectorAll('input').forEach((x) => { x.checked = true; }); },
  'ex-class-none': (el) => { const box = $('#' + el.dataset.target); if (box) box.querySelectorAll('input').forEach((x) => { x.checked = false; }); },
  'exam-open': (el) => { UI.examId = el.dataset.id; UI.page = 'exams'; render(); },
  'exam-back': () => { UI.examId = null; renderExams(); },
  'exam-del': (el) => deleteExam(el.dataset.id),
  'exam-filter': (el) => { UI.examFilter = el.dataset.key == null ? 'all' : el.dataset.key; UI.examId = null; renderExamList(); },
  'exam-classes': () => openExamClasses(),
  'class-new': () => createExamClass(),
  'class-import': (el) => openClassRoster(el.dataset.id),
  'class-roster-import': (el) => importClassRoster(el.dataset.id),
  'class-stu-del': (el) => removeClassStudent(el.dataset.id, el.dataset.sid),
  'class-rename': (el) => renameExamClass(el.dataset.id),
  'class-del': (el) => deleteExamClass(el.dataset.id),
  'class-rollsheet': (el) => printClassRollSheet(el.dataset.id),
  'exam-key': () => openExamKey(),
  'exam-cards': () => printExamCards(currentExam()),
  'scan-open': (el) => openScan(el.dataset.id),
  'scan-back': () => { UI.page = 'exams'; UI.examId = UI.scanExamId || UI.examId; render(); },
  'scan-photo-pick': () => { const f = $('#scanPhotoFile'); if (f) f.click(); },
  'scan-camera': () => { const f = $('#scanCameraFile'); if (f) f.click(); },
  'scan-qr': () => openScanQR(scanExam()),
  'scan-photo-rm': (el) => { const i = +el.dataset.i; if (i >= 0) { const it = UI.scanImages[i]; if (it && it.url) { try { URL.revokeObjectURL(it.url); } catch (e) { } } UI.scanImages.splice(i, 1); } renderScan(); },
  'scan-run': () => startScan(),
  'scan-ai': (el) => gradeScanSubjective(el.dataset.sid),
  'scan-apply': () => applyScanResults(),
  'exam-key-scan': () => openKeyScan(),
  'ks-mode': (el) => { UI.keyScanMode = el.dataset.mode === 'copy' ? 'copy' : 'api'; UI.keyScanParsed = null; UI.keyScanError = ''; renderKeyScan(); },
  'ks-photo-pick': () => { const f = $('#ksPhotoFile'); if (f) f.click(); },
  'ks-photo-rm': (el) => { const i = +el.dataset.i; if (i >= 0 && i < UI.keyScanImages.length) UI.keyScanImages.splice(i, 1); UI.keyScanParsed = null; UI.keyScanError = ''; renderKeyScan(); },
  'ks-run': () => startKeyScan(),
  'ks-copy': async () => {
    const el = $('#ksPrompt'); if (!el) return;
    let ok = false;
    try { await navigator.clipboard.writeText(el.value); ok = true; } catch (e) { }
    if (!ok) { el.focus(); el.select(); try { ok = document.execCommand('copy'); } catch (e) { } }
    toast(ok ? '提示词已复制' : '请长按提示词手动复制');
  },
  'ks-parse': () => parseKeyScanReply(),
  'ks-apply': () => applyKeyScan(),
  'exam-key-save': () => saveExamKey(),
  'key-add': () => {
    const wrap = $('#keyRows'); if (!wrap) return;
    wrap.insertAdjacentHTML('beforeend', keyRowHtml({ type: 'fill', score: 2, answer: '', blanks: 1, blankAnswers: [''], blankScores: [2] }));
    renumberKeyRows();
  },
  'key-del': (el) => { const row = el.closest('.key-row'); if (row) { row.remove(); renumberKeyRows(); } },
  'exam-paste': () => openExamPaste(),
  'exam-paste-do': () => doExamPaste(),
  'exam-export': () => exportExam(),
  'ai-open': (el) => openAIGrade(el.dataset.id || '', el.dataset.back || (UI.page === 'quick' ? 'quick' : 'exams')),
  'ai-back': () => { UI.page = UI.aiBack === 'quick' ? 'quick' : 'exams'; render(); },
  'ai-copy': () => copyAIPrompt(),
  'ai-parse': () => {
    const el = $('#aiReply'); if (el) UI.aiReply = el.value;
    const e = aiExam(); const st = examStudent(e, UI.aiSid);
    if (!e || !st) { toast('先选择考试和学生'); return; }
    try { UI.aiParsed = parseAIGrade(UI.aiReply, e); UI.aiError = ''; }
    catch (err) { UI.aiParsed = null; UI.aiError = err.message || '解析失败'; }
    renderAIGrade();
    if (UI.aiParsed) {
      const sc = $('.main-scroll'), pv = $('.ai-preview');
      if (sc && pv) sc.scrollTop = Math.max(0, pv.offsetTop - 16);
    }
  },
  'ai-apply': () => applyAIGrade(),
  'ai-prev': () => aiStep(-1),
  'ai-next': () => aiStep(1),
  'ai-mode': (el) => {
    UI.aiMode = el.dataset.mode === 'copy' ? 'copy' : 'api';
    UI.aiReply = ''; UI.aiParsed = null; UI.aiError = '';
    renderAIGrade();
  },
  'ai-photo-pick': () => { const f = $('#aiPhotoFile'); if (f) f.click(); },
  'ai-photo-rm': (el) => {
    const i = +el.dataset.i;
    if (i >= 0 && i < UI.aiImages.length) UI.aiImages.splice(i, 1);
    UI.aiParsed = null; UI.aiError = '';
    renderAIGrade();
  },
  'ai-run': () => startAIGrade(),
  'ai-cfg-save': () => saveAISettings(),
  'ai-cfg-test': () => testAIConnection(),
  'ai-guide': () => openAIGuide(),
  'ai-cfg-clear': () => clearAIKey(),
  'sync-key': () => {
    const el = $('#syncKeyInput');
    const v = el ? el.value.trim() : '';
    if (!v) { toast('请输入访问码'); return; }
    syncKey = v;
    try { localStorage.setItem(KEY_KEY, syncKey); } catch (e) { }
    closeModal();
    toast('正在连接教室数据…');
    syncInit();
  },
  'sync-retry': () => { toast('正在重新连接…'); syncInit(); },
  'copy-view-url': async () => {
    try {
      const r = await fetch(apiURL('api/info'), { cache: 'no-store' });
      if (!r.ok) throw new Error('no-info');
      const d = await r.json();
      const url = d.viewerUrls && d.viewerUrls[0] && d.viewerUrls[0].url;
      if (!url) { toast('没有检测到局域网地址'); return; }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
        toast('已复制希沃白板地址');
      } else {
        prompt('复制这个地址，在希沃白板浏览器里打开：', url);
      }
    } catch (e) { toast('复制失败，请查看办公电脑的启动窗口'); }
  },
  'copy-phone-url': async () => {
    try {
      const r = await fetch(apiURL('api/info'), { cache: 'no-store' });
      if (!r.ok) throw new Error('no-info');
      const d = await r.json();
      const url = d.phoneUrls && d.phoneUrls[0] && d.phoneUrls[0].url;
      if (!url) { toast('没有检测到局域网地址'); return; }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
        toast('已复制手机加分地址');
      } else {
        prompt('在手机 Safari 里打开这个地址：', url);
      }
    } catch (e) { toast('复制失败，请查看办公电脑的启动窗口'); }
  },
  'goto-import': () => openImport(),
  mode: (el) => { stopPick(); Cls.mode = el.dataset.mode; Cls.sel = null; Cls.pick = null; Cls.hand = null; render(); },
  'random-pick': () => randomPick(),
  'pick-again': () => randomPick(),
  'pick-close': () => { Cls.pick = null; Cls.hand = null; renderClass(); },
  'pick-point': (el) => { addPoint(el.dataset.sid, 1, '回答问题'); Cls.pick = null; Cls.hand = null; renderClass(); toast('已加 1 分'); },
  'zoom-in': () => zoomAt(1.2),
  'zoom-out': () => zoomAt(1 / 1.2),
  'zoom-fit': () => fitView(),
  fullscreen: () => {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen && document.documentElement.requestFullscreen();
    else document.exitFullscreen && document.exitFullscreen();
  },
  'att-all': () => {
    if (!confirm('把今天所有学生都标记为出勤？')) return;
    S.attendance[dstr()] = {}; save(); renderClass(); renderRail(); toast('已全部标记为出勤');
  },
  'att-set': (el) => {
    const sid = el.dataset.sid, st = el.dataset.status;
    if (!S.attendance[dstr()]) S.attendance[dstr()] = {};
    if (st === 'present') delete S.attendance[dstr()][sid]; else S.attendance[dstr()][sid] = st;
    save(); closeModal(); render(); toast(ATT_LABEL[st]);
  },
  'att-export': () => {
    const rows = [['姓名', '学号', '小组', '今日考勤', '日期']];
    S.students.forEach((s) => rows.push([s.name, s.no, groupName(s.group), ATT_LABEL[attOf(s.id)], dstr()]));
    downloadFile(S.settings.className + '-考勤-' + dstr() + '.csv', toCSV(rows), 'text/csv;charset=utf-8');
    toast('考勤表已导出');
  },
  'points-class': () => {
    if (!confirm('给全班每位同学 +1 分？')) return;
    S.students.forEach((s) => S.points.push({ id: uid('p'), sid: s.id, delta: 1, reason: '全班表扬', date: dstr(), ts: Date.now() }));
    save(); renderClass(); renderRail(); toast('全班 +1');
  },
  'points-board': () => openPointsBoard(UI.page === 'quick' ? 'today' : 'all'),
  'points-board-scope': (el) => openPointsBoard(el.dataset.scope),
  'q-preset': (el) => { UI.qPreset = { t: el.dataset.t, d: +el.dataset.d }; renderQuick(); },
  'q-preset-new': () => {
    modal(`<div class="modal-head"><h2>自定义理由</h2><button class="x" data-close>${I.x}</button></div>
      <div class="modal-body">
        <div class="field"><label>理由（最多 12 个字）</label><input class="inp" id="qNewReason" maxlength="12" placeholder="例如：小组合作"></div>
        <div class="field" style="margin-top:12px"><label>分数（支持 0.5，负数表示扣分）</label><input class="inp" id="qNewDelta" type="number" inputmode="decimal" step="0.5" min="-99" max="99" value="1"></div>
      </div>
      <div class="modal-foot"><button class="btn btn-light" data-close>取消</button><button class="btn btn-dark" data-act="q-preset-save">使用这个理由</button></div>`);
    setTimeout(() => { const el = $('#qNewReason'); if (el) el.focus(); }, 60);
  },
  'q-preset-save': () => {
    const re = $('#qNewReason'), de = $('#qNewDelta');
    const reason = re ? String(re.value || '').trim().slice(0, 12) : '';
    const delta = de ? clamp(roundHalf(+de.value || 0), -99, 99) : 1;
    if (!delta) { toast('分数不能是 0'); if (de) de.focus(); return; }
    const text = reason || (delta > 0 ? '课堂表现' : '需要改进');
    if (reason) {
      const list = S.settings.customReasons || (S.settings.customReasons = []);
      const hit = list.find((x) => x.t === reason);
      if (hit) hit.d = delta;
      else list.unshift({ t: reason, d: delta });
      if (list.length > 12) list.length = 12;
    }
    UI.qPreset = { t: text, d: delta };
    save(); closeModal(); renderQuick(); toast(`已选中「${text} ${fmtPts(delta)}」`);
  },
  'q-group': (el) => { UI.qGroup = el.dataset.g; renderQuick(); },
  'q-clear': () => { UI.q = ''; renderQuick(); const el = $('#qSearch'); if (el) el.focus(); },
  'q-score': (el) => {
    const sid = el.dataset.sid;
    const useFixed = el.dataset.d !== undefined && el.dataset.d !== '';
    const d = useFixed ? +el.dataset.d : currentPreset().d;
    const reason = el.dataset.r || (useFixed ? '需要改进' : currentPreset().t);
    quickScore(sid, d, reason, el);
  },
  'q-more': (el) => openPoints(el.closest('.q-card'), el.dataset.sid),
  'q-profile': (el) => openProfile(el.dataset.sid),
  'q-undo': () => {
    const p = UI.lastPoint;
    if (!p) { toast('没有可撤销的记录'); return; }
    const i = S.points.findIndex((x) => x.id === p.id);
    if (i < 0) { UI.lastPoint = null; renderQuick(); toast('这条记录已经撤销过了'); return; }
    S.points.splice(i, 1);
    UI.lastPoint = null;
    save();
    if (UI.page === 'quick') renderQuick(); else render();
    toast(`已撤销 ${stName(p.sid)} ${fmtPts(p.delta)} · ${p.reason}`);
  },
  'plog-open': (el) => openPointLog(el.dataset.sid),
  'plog-filter': (el) => openPointLog(el.dataset.sid, el.dataset.f),
  'plog-export': (el) => exportPointLog(el.dataset.sid),
  'plog-del-ask': (el) => openPointLog(el.dataset.sid, el.dataset.f, el.dataset.id),
  'plog-del-cancel': (el) => openPointLog(el.dataset.sid, el.dataset.f),
  'plog-del': (el) => deletePointRecord(el.dataset.sid, el.dataset.id, el.dataset.f),
  'board-open': () => openBoard(),
  'board-add': (el) => addBoardEntry(el.dataset.cat),
  'board-del': (el) => {
    S.board = (S.board || []).filter((x) => x.id !== el.dataset.id);
    save(); boardReopen(); refreshBoardBehind();
  },
  'board-import-late': () => {
    const late = S.students.filter((s) => attOf(s.id) === 'late');
    if (!late.length) { toast('今天还没有标记迟到的同学'); return; }
    let added = 0;
    late.forEach((s) => {
      if ((S.board || []).some((e) => e.date === dstr() && e.cat === 'late' && e.sid === s.id)) return;
      S.board.push({ id: uid('b'), cat: 'late', text: s.name, sid: s.id, date: dstr(), ts: Date.now() });
      added++;
    });
    save(); boardReopen('late'); refreshBoardBehind();
    toast(added ? `已导入 ${added} 位迟到同学` : '迟到同学都已在公示栏里');
  },
  'board-clear': () => {
    const n = boardToday().length;
    if (!n) { toast('今天还没有公示内容'); return; }
    if (!confirm('清空今天的全部公示内容？')) return;
    S.board = (S.board || []).filter((e) => e.date !== dstr());
    save(); boardReopen(); refreshBoardBehind();
    toast('已清空今天的公示');
  },
  'point-add': (el) => {
    addPoint(el.dataset.sid, el.dataset.delta || 1, el.dataset.reason || '课堂表现');
    closePop();
    toast('已记录');
  },
  'pt-step': (el) => {
    const inp = $('#ptDelta'); if (!inp) return;
    inp.value = clamp(roundHalf((+inp.value || 0) + (+el.dataset.d || 0)), -99, 99);
  },
  'point-custom': (el) => {
    const sid = el.dataset.sid;
    const reasonEl = $('#ptReason'), deltaEl = $('#ptDelta');
    const reason = reasonEl ? String(reasonEl.value || '').trim().slice(0, 12) : '';
    const delta = deltaEl ? clamp(roundHalf(+deltaEl.value || 0), -99, 99) : 1;
    if (!delta) { toast('分数不能是 0，填个正数或负数'); if (deltaEl) deltaEl.focus(); return; }
    const text = reason || (delta > 0 ? '课堂表现' : '需要改进');
    if (reason) {
      const list = S.settings.customReasons;
      const hit = list.find((x) => x.t === reason);
      if (hit) hit.d = delta;
      else list.unshift({ t: reason, d: delta });
      if (list.length > 12) list.length = 12;
    }
    addPoint(sid, delta, text);
    closePop();
    toast(`已记录 ${text} ${fmtPts(delta)}`);
  },
  'seat-shuffle': () => shuffleSeats(),
  'seat-fill': () => fillUnseated(),
  'seat-undo': () => undoSeats(),
  'seat-print': () => printSeats(),
  'student-add': () => openAdd(),
  'student-edit': (el) => openEdit(el.dataset.sid),
  'student-view': (el) => openProfile(el.dataset.sid),
  'student-scores': (el) => openStudentScores(el.dataset.sid),
  'score-del': (el) => {
    const sid = el.dataset.sid, examId = el.dataset.exam;
    const e = examById(examId);
    if (!e || !e.scores || !e.scores[sid]) { toast('这条成绩已经不在了'); return; }
    if (!confirm('删除这位学生这场考试的成绩？')) return;
    const before = e.scores[sid];
    delete e.scores[sid];
    e.updatedAt = Date.now();
    save();
    openStudentScores(sid);
    toastAction('已删除这场成绩', '撤销', () => {
      e.scores[sid] = before; e.updatedAt = Date.now(); save();
      openStudentScores(sid);
    }, 6000);
  },
  'student-del': (el) => removeStudent(el.dataset.sid),
  'student-save': (el) => saveStudent(el.dataset.seat),
  'student-update': (el) => updateStudent(el.dataset.sid),
  'student-rollno': () => { assignRollNos(); renderStudents(); },
  'student-roll-print': () => printRollSheet(),
  'student-export': () => {
    const rows = [['编号', '姓名', '性别', '学号', '小组', '职务', '生日', '家长姓名', '关系', '家长电话', '第二联系人', '第二关系', '第二电话', '住宿', '家庭情况', '健康情况', '学习情况', '性格特长', '备注']];
    S.students.forEach((s) => rows.push([
      rollNoOf(s), s.name, s.gender === 'F' ? '女' : '男', s.no, groupName(s.group), s.role, s.birthday,
      s.parentName, s.parentRel, s.phone, s.parent2Name, s.parent2Rel, s.parent2Phone,
      s.dorm, s.family, s.health, s.study, s.traits, s.note
    ]));
    downloadFile(S.settings.className + '-学生名单.csv', toCSV(rows), 'text/csv;charset=utf-8');
    toast('名单已导出');
  },
  'goto-import-2': () => openImport(),
  'imp-file': () => { const f = $('#impFile'); if (f) f.click(); },
  'imp-do': () => doImport(),
  'todo-toggle': (el) => { const t = S.todos.find((x) => x.id === el.dataset.id); if (t) { t.done = el.checked; save(); renderRail(); } },
  'todo-del': (el) => { S.todos = S.todos.filter((x) => x.id !== el.dataset.id); save(); renderRail(); },
  'todo-add': () => {
    const inp = $('#todoNew'); if (!inp) return;
    const v = inp.value.trim(); if (!v) return;
    S.todos.push({ id: uid('t'), text: v, done: false }); save(); renderRail();
  },
  'sched-add': () => {
    if (!Array.isArray(S.settings.schedule)) S.settings.schedule = [];
    if (S.settings.schedule.length >= 10) { toast('最多 10 节，已经排满了'); return; }
    const last = S.settings.schedule[S.settings.schedule.length - 1];
    let start, end;
    if (last && last.end) {
      start = addMinutes(last.end, 10);
      end = addMinutes(start, 40);
    } else {
      const slot = SCHEDULE_SLOTS[S.settings.schedule.length] || SCHEDULE_SLOTS[0];
      start = slot[0]; end = slot[1];
    }
    S.settings.schedule.push({ start, end, name: '' });
    S.settings.courses = S.settings.schedule.map((x) => x.name).filter(Boolean);
    save();
    const sc = $('.main-scroll'); const top = sc ? sc.scrollTop : 0;
    renderSettings();
    const ns = $('.main-scroll'); if (ns) ns.scrollTop = top;
    const rows = $$('.sched-row'); const row = rows[rows.length - 1];
    if (row) { const el = row.querySelector('[data-field="name"]'); if (el) el.focus(); }
    toast('已添加第 ' + S.settings.schedule.length + ' 节');
  },
  'sched-del': (el) => {
    const i = +el.dataset.i;
    if (!S.settings.schedule || !S.settings.schedule[i]) return;
    S.settings.schedule.splice(i, 1);
    S.settings.courses = S.settings.schedule.map((x) => x.name).filter(Boolean);
    save();
    const sc = $('.main-scroll'); const top = sc ? sc.scrollTop : 0;
    renderSettings();
    const ns = $('.main-scroll'); if (ns) ns.scrollTop = top;
    toast('已删除这一节');
  },
  'tt-view': (el) => { UI.ttView = el.dataset.view === 'klass' ? 'klass' : 'mine'; renderTimetable(); },
  'tt-week': (el) => { UI.ttWeekOffset = clamp((UI.ttWeekOffset || 0) + (+el.dataset.d || 0), -8, 8); renderTimetable(); },
  'tt-today': () => { UI.ttWeekOffset = 0; UI.ttDay = null; if (UI.ttMobileMode === 'week') UI.ttScrollToToday = true; renderTimetable(); },
  'tt-day': (el) => { UI.ttDay = +el.dataset.d; renderTimetable(); },
  'tt-mmode': (el) => { const m = el.dataset.mode === 'week' ? 'week' : 'day'; if (m === 'week' && UI.ttMobileMode !== 'week') UI.ttScrollToToday = true; UI.ttMobileMode = m; renderTimetable(); },
  'tt-import': () => { UI.ttImportStep = 'input'; UI.ttImport = null; openTimetableImport('paste'); },
  'tt-settings': () => openTimetableSettings(),
  'tt-cell': (el) => openTimetableCell(+el.dataset.day, +el.dataset.p),
  'tt-cell-save': (el) => saveTimetableCell(+el.dataset.day, +el.dataset.p),
  'tt-cell-clear': (el) => clearTimetableCell(+el.dataset.day, +el.dataset.p),
  'tt-import-target': (el) => { saveTimetableImportText(); UI.ttImportTarget = el.dataset.target === 'klass' ? 'klass' : 'mine'; openTimetableImport(); },
  'tt-import-tab': (el) => { saveTimetableImportText(); UI.ttImportTab = el.dataset.tab; UI.ttImportStep = 'input'; UI.ttImport = null; openTimetableImport(); },
  'tt-import-preview': () => previewTimetableImport(),
  'tt-import-back': () => { saveTimetableImportText(); UI.ttImportStep = 'input'; openTimetableImport(); },
  'tt-import-apply': () => applyTimetableImport(),
  'tt-import-file': () => { const f = $('#ttImportFile'); if (f) f.click(); },
  'tt-manual': () => { UI.ttView = UI.ttImportTarget === 'klass' ? 'klass' : 'mine'; UI.ttDay = null; UI.page = 'timetable'; closeModal(); render(); toast('点任意格子开始填写'); },
  'tt-sch-add': () => addTimetablePeriod(),
  'tt-sch-del': (el) => removeTimetablePeriod(+el.dataset.i),
  'tt-settings-save': () => saveTimetableSettings(),
  'tt-clear': (el) => clearTimetable(el.dataset.view === 'klass' ? 'klass' : 'mine'),
  'birthday-wish': (el) => { addPoint(el.dataset.sid, 1, '生日祝福'); toast('已送上祝福 +1'); },
  'pet-open': (el) => openPet(el.dataset.sid),
  'pet-adopt': (el) => openPetPicker(el.dataset.sid, 'adopt'),
  'pet-pick': (el) => choosePet(el.dataset.sid, el.dataset.kind, el.dataset.mode),
  'pet-feed': (el) => feedPet(el.dataset.sid, el.dataset.n, el),
  'pet-rename': (el) => renamePet(el.dataset.sid),
  'pet-change': (el) => openPetPicker(el.dataset.sid, 'change'),
  'pet-switch': (el) => switchPet(el.dataset.sid, el.dataset.idx),
  'pet-rules': () => openPetRules(),
  'pet-filter': (el) => { UI.petFilter = el.dataset.f; renderClass(); },
  'note-kind': (el) => {
    UI.noteKind = GROWTH_KINDS.some((k) => k.k === el.dataset.k) ? el.dataset.k : 'other';
    $$('.note-kind').forEach((b) => b.classList.toggle('on', b.dataset.k === UI.noteKind));
  },
  'note-add': (el) => {
    const ta = $('#noteText'); if (!ta) return;
    const text = ta.value.trim().slice(0, 500); if (!text) { toast('先写点什么'); return; }
    const dateEl = $('#noteDate');
    const date = dateEl && /^\d{4}-\d{2}-\d{2}$/.test(dateEl.value) ? dateEl.value : dstr();
    S.notes.push({ id: uid('n'), sid: el.dataset.sid, kind: UI.noteKind || 'other', text, date, ts: Date.now() });
    save(); openProfile(el.dataset.sid); toast('成长记录已保存');
  },
  'note-del': (el) => deleteGrowthNote(el.dataset.id, el.dataset.sid),
  'data-export': () => { downloadFile(S.settings.className + '-备份-' + dstr() + '.json', JSON.stringify(S, null, 2), 'application/json'); toast('备份已导出'); },
  'data-import': () => {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
    inp.onchange = () => {
      const f = inp.files[0]; if (!f) return;
      const rd = new FileReader();
      rd.onload = () => {
        try {
          const data = JSON.parse(rd.result);
          if (!data || !Array.isArray(data.students)) throw new Error('bad');
          if (!confirm('用备份覆盖当前数据？当前数据会丢失。')) return;
          S = migrate(data); save(true); V.init = false; render(); toast('备份已恢复');
        } catch (e) { toast('文件格式不对'); }
      };
      rd.readAsText(f);
    };
    inp.click();
  },
  'demo-load': () => {
    if (S.students.length && !confirm('载入示例班级会覆盖当前数据，继续？')) return;
    S = demoState(); save(true); V.init = false; UI.page = 'class'; render(); toast('已载入示例班级');
  },
  'data-clear': () => {
    if (!confirm('清空班级数据？此操作不可撤销，建议先导出备份。')) return;
    if (!confirm('再确认一次：真的清空所有学生、考勤、积分、作业和成绩？')) return;
    S = defaultState(); save(true); V.init = false; render(); toast('已清空班级数据');
  },
  'close-drawer': () => closeModal()
};

function bindGlobalEvents() {
  document.addEventListener('click', (e) => {
    // 双指缩放 / 拖动整组结束后会补发一次 click，别让它误触座位
    if (Date.now() < (UI.pinchEndAt || 0) || Date.now() < (UI.seatDragEndAt || 0)) return;
    const closeEl = e.target.closest('[data-close]');
    if (closeEl) { closeModal(); return; }
    const actEl = e.target.closest('[data-act]');
    if (actEl) {
      if (RO && RO_BLOCK.has(actEl.dataset.act)) {
        toast('投屏只读模式：编辑请在办公电脑上操作');
        return;
      }
      const fn = ACTIONS[actEl.dataset.act];
      if (fn) { fn(actEl, e); return; }
    }
    const seat = e.target.closest('.seat');
    if (seat && UI.page === 'class') { onSeatClick(seat); return; }
    const teacher = e.target.closest('.teacher');
    if (teacher) { toast(S.settings.teacherName + ' · 班主任 · ' + S.settings.subject); return; }
    if (e.target.closest('.pop')) return;
    closePop();
  });

  document.addEventListener('change', (e) => {
    if (e.target.id === 'ttImportFile') {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      const rd = new FileReader();
      rd.onload = () => {
        UI.ttImportText = String(rd.result || '');
        const p = parseTimetableText(UI.ttImportText);
        if (p.error) { toast(p.error); openTimetableImport('csv'); return; }
        UI.ttImport = p;
        UI.ttImportStep = 'preview';
        openTimetableImport();
      };
      rd.readAsText(f, 'utf-8');
      return;
    }
    if (e.target.id === 'ttImportMerge') { UI.ttImportMerge = e.target.checked; return; }
    if (e.target.id === 'hwPick') {
      if (RO) { toast('投屏只读模式：编辑请在办公电脑上操作'); renderClass(); return; }
      UI.hwCurrent = e.target.value;
      renderClass(); renderRail();
      return;
    }
    const schEl = e.target.closest('[data-sch]');
    if (schEl) {
      const i = +schEl.dataset.sch, field = schEl.dataset.field;
      const row = S.settings.schedule && S.settings.schedule[i];
      if (!row || !['start', 'end', 'name'].includes(field)) return;
      row[field] = field === 'name' ? String(schEl.value || '').trim().slice(0, 12) : schEl.value;
      S.settings.courses = S.settings.schedule.map((x) => x.name).filter(Boolean);
      save();
      return;
    }
    const el = e.target.closest('[data-chg]');
    if (el) {
      const key = el.dataset.chg;
      let val = el.type === 'checkbox' ? el.checked : el.value;
      if (key === 'rows' || key === 'pairs') {
        S.settings[key] = +val;
        reflowSeats();
        save(); V.init = false; render(); toast('教室布局已更新');
        return;
      }
      S.settings[key] = val;
      save();
      if (UI.page === 'settings') renderSide();
      return;
    }
    if (e.target.id === 'impFile') {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      const rd = new FileReader();
      rd.onload = () => { const ta = $('#impText'); if (ta) ta.value = rd.result; };
      rd.readAsText(f, 'utf-8');
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target && e.target.id === 'syncKeyInput') { e.preventDefault(); ACTIONS['sync-key'](); return; }
    if (e.key === 'Enter' && e.target && (e.target.id === 'ptReason' || e.target.id === 'ptDelta')) {
      e.preventDefault();
      const btn = $('#pointPop [data-act="point-custom"]');
      if (btn) ACTIONS['point-custom'](btn);
      return;
    }
    if (e.key === 'Enter' && e.target && e.target.id === 'todoNew') {
      e.preventDefault();
      if (RO) { toast('投屏只读模式：编辑请在办公电脑上操作'); return; }
      ACTIONS['todo-add']();
      return;
    }
    if (e.key === 'Enter' && e.target && (e.target.id === 'qNewReason' || e.target.id === 'qNewDelta')) {
      e.preventDefault();
      ACTIONS['q-preset-save']();
      return;
    }
    if (e.key === 'Enter' && e.target && /^boardIn-/.test(e.target.id)) {
      e.preventDefault();
      if (RO) { toast('投屏只读模式：编辑请在办公电脑上操作'); return; }
      addBoardEntry(e.target.id.replace('boardIn-', ''));
      return;
    }
    if (e.key === 'Escape') { stopPick(); closeModal(); closePop(); Cls.pick = null; if (UI.page === 'class') renderClass(); }
  });
  const ss = $('#sideSearch');
  if (ss) {
    ss.addEventListener('input', () => {
      UI.search = ss.value;
      if (UI.page !== 'students') { UI.page = 'students'; render(); }
      else renderStudents();
    });
  }
  window.addEventListener('resize', () => { if (UI.page === 'class') applyView(); });
}

function reflowSeats() {
  const L = layout();
  const old = Object.entries(S.seats).sort((a, b) => {
    const [ar, ac] = a[0].split('-').map(Number), [br, bc] = b[0].split('-').map(Number);
    return ar - br || ac - bc;
  }).map((x) => x[1]);
  S.seats = {};
  let i = 0;
  for (let r = 0; r < L.rows && i < old.length; r++) {
    for (let c = 0; c < L.pairs * 2 && i < old.length; c++) {
      S.seats[r + '-' + c] = old[i++];
    }
  }
}

/* =========================================================
   提示
   ========================================================= */
function toast(msg) {
  const root = $('#toast');
  const el = document.createElement('div');
  el.className = 'toast'; el.textContent = msg;
  root.appendChild(el);
  setTimeout(() => { el.style.transition = 'opacity .25s'; el.style.opacity = '0'; setTimeout(() => el.remove(), 260); }, 1900);
}
/* 带按钮的提示：用于“删除后可撤销” */
function toastAction(msg, label, fn, ms) {
  const root = $('#toast');
  $$('.toast.action').forEach((el) => el.remove());
  const el = document.createElement('div');
  el.className = 'toast action';
  el.innerHTML = `<span>${esc(msg)}</span><button class="toast-act" type="button">${esc(label)}</button>`;
  root.appendChild(el);
  let timer = setTimeout(close, ms || 6000);
  function close() {
    clearTimeout(timer);
    el.style.transition = 'opacity .2s';
    el.style.opacity = '0';
    setTimeout(() => el.remove(), 220);
  }
  el.querySelector('.toast-act').addEventListener('click', () => { close(); fn(); });
}

/* =========================================================
   启动
   ========================================================= */
function tryOpenPendingScan() {
  if (!PENDING_SCAN) return false;
  const e = examById(PENDING_SCAN);
  if (!e || !e.card || !e.card.template) return false;
  const id = PENDING_SCAN;
  PENDING_SCAN = '';
  openScan(id);
  return true;
}

function boot() {
  // v0.16：题库/组卷已移除，清掉旧版本残留的题库缓存
  try { localStorage.removeItem('banji-qbank-v1'); } catch (e) { }
  const loaded = load();
  S = loaded || demoState();
  if (!loaded) { save(true); clearDirty(); }
  // 手机竖屏也默认进入教室页，避免一打开就在快评页误触加减分；快评仍在底部标签
  UI.page = 'class';
  if (RO) {
    document.body.classList.add('ro');
    $('#app').classList.add('view-only');
    document.title = '班级工作台 · 教室投屏';
  }
  const logo = $('#brandLogo'); if (logo) logo.innerHTML = I.logo;
  bindGlobalEvents();
  render();
  setSyncStatus('local');
  syncInit();
  if (PENDING_SCAN) {
    let tries = 0;
    const timer = setInterval(() => {
      if (tryOpenPendingScan() || ++tries > 20) clearInterval(timer);
    }, 500);
    setTimeout(() => { if (PENDING_SCAN) tryOpenPendingScan(); }, 300);
  }
  if (serverAPI()) refreshAIStatus();
  window.addEventListener('resize', () => { if (UI.page === 'class') { fitView(); } });
}

boot();
