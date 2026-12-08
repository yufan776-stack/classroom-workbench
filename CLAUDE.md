# 班级工作台 · 开发须知

给班主任用的**本地单文件**班级工作台（点名 / 考勤 / 点评积分 / 作业 / 座位 / 成绩 + AI 改卷 / 宠物 / 课表）。
前端零依赖、纯浏览器原生 JS；Node 只用于局域网同步和 AI/OMR 代理。

## 最重要的三条规则

1. **只改 `src/`，改完运行 `node build.js` 生成 `index.html`。**
   `index.html`（596KB / 11k 行）是构建产物，手工编辑会在下次构建时被覆盖。
2. **不要读整个 `src/app.js`**（438KB ≈ 12 万 tokens）。先 `grep` 定位函数/文案，再只读相关 100–200 行。
3. **`src/qrcode.js` 是第三方库**（扫码用），不要修改；`data/` 是真实运行数据，不要编辑、不要外传。

## 沟通偏好

- 回复用中文；英文术语（cache、SSE、diff 等）首次出现时附中文翻译。
- 需求一句话说清即可，例如「成绩页加按小组筛选」；不确定时先给方案再动手。

## 省 Token 工作方式（每次更新默认遵守）

- **一次更新 = 一个会话**；做完就结束，不要「接着上次」跨天续用。
- **先 grep，后读**：只读命中的 100–200 行窗口，禁止整读 `app.js` / `styles.css`。
- **用 diff 代替重读**：改完看 `git diff --stat` 和 `git diff`，确认范围即可。
- **命令输出只取摘要**：构建/检查脚本加 `| tail -5`，不把整段日志带进上下文。
- **大范围排查才用子代理**（Explore），主会话只收结论。
- 需求一句话说清「哪个页面 + 改什么 + 期望效果」即可，其余交给定位。

## 文件地图

| 路径 | 作用 |
|---|---|
| `src/index.html` | 62 行骨架：侧栏 / 主区 / 手机标签栏 / 弹窗根节点 |
| `src/styles.css` | 1373 行，全部样式（含手机端、打印样式） |
| `src/app.js` | 7189 行，全部前端逻辑：状态、存储、同步、各页面渲染、AI 改卷、OMR |
| `src/card.js` | 434 行，答题卡绘制 |
| `src/qrcode.js` | 第三方二维码库，勿改 |
| `build.js` | 把上面 4 个文件内联进 `index.html` |
| `server.js` | 750 行 Node 服务器：静态文件、`/api/state` 同步、SSE、AI 代理、OMR 子进程 |
| `public/` | PWA：`manifest.webmanifest`、`sw.js`、图标 |
| `data/` | `state.json` / `state.prev.json` / `ai-config.json` / 备份 —— 运行时数据 |
| `tools/` | 自检脚本与 OMR 服务；`omr-bench/` 是识别基准，体积大 |
| `docs/` `drafts/` | 设计文档与草稿，不是运行代码 |
| `CHANGELOG.md` `README.md` | 更新记录与用户手册，**每次发版都要同步** |

## app.js 分区（按行号定位）

```
3 工具函数        84 常量/默认状态     421 存储 + 教室同步
1046 查询         1318 布局/角色       2238 教室页
2517 右侧概况栏   2572 手机快评页      2710 学生名单页
2800 设置页       2905 周课程表        3380 成绩录入/自动判分
4920 AI 批改      5383 页面渲染入口    5421 交互
5731 随机点名     5765 点评/积分       6012 公示栏
6067 宠物园       6247 档案抽屉        6333 弹窗/抽屉
7119 提示         7147 启动
```

## 数据与同步

- 浏览器主状态存 `localStorage['banji-workbench-v1']`；还有 `banji-workbench-view`（视角）、`banji-workbench-key`（访问码）、`banji-workbench-dirty`（离线待同步标记）。
- 服务器模式：办公电脑 `node server.js` → `data/state.json`；手机/白板通过 SSE（`/api/events`）实时同步。白板只读（`?view=1`）。
- 合并规则：`unionById` + 学生 `updatedAt`；离线修改先标记 dirty，重连时 `mergeStates()` 合并再推送。
- 状态迁移统一走 `migrate()`（app.js ~908），新增字段要在这里补默认值，保持老备份可用。

## 修改流程

1. `grep -n "关键词\|函数名" src/app.js` 定位；只读相关行段。
2. 改 `src/`；若新增 UI 文案，沿用现有中文措辞与 `esc()` 转义、`$ / $$` 查询写法。
3. `node build.js`，确认输出「已生成 index.html」。
4. 验证：
   - 手动：用 Chrome 打开 `index.html` 点相关页面。
   - 自动：先 `chrome --remote-debugging-port=9222 file:///Users/zhangyuwan/classroom-workbench/index.html`，再跑 `node tools/flow-check.js`（数据断言）或 `node tools/ui-check.js`（截图 + JS 异常）。同步相关跑 `node tools/sync-check.js`；AI 代理跑 `node tools/ai-check.js`（本地 mock，不花钱）。
5. 发版：`CHANGELOG.md` 加新版本；`README.md`、「关于」面板里的版本号（app.js ~2898）一并更新。

## 约定

- 不引入前端依赖 / 构建工具；单文件可双击直接打开是第一优先级。
- UI 文案、注释用中文；代码注释解释「为什么」，不复述代码。
- 成绩、外班学生只存在于成绩模块，不得进入教室/小组/积分/作业。
