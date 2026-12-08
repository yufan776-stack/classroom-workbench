# OMR 服务契约 v1

> 适用范围：班级工作台 ↔ 本地 OMR 服务。
> 设计目标：无状态、可替换、失败可解释；服务不保存图片和成绩。

---

## 1. 通用约定

- 协议：HTTP/1.1，JSON；图片用 `data:image/jpeg;base64,` 或 `data:image/png;base64,`。
- 只监听 `127.0.0.1`（或校内局域网，由工作台代理），不直接暴露公网。
- 所有响应带 `requestId`，便于日志关联。
- 超时：工作台侧 15 秒；服务内部单图 10 秒。
- 服务不落盘图片；临时文件处理完立即删除。
- 引擎版本通过 `/v1/health` 暴露；升级不改变 `/v1` 契约。

---

## 2. 健康检查

`GET /v1/health`

```json
{
  "ok": true,
  "requestId": "r-...",
  "engine": "omrchecker",
  "engineVersion": "commit-abc1234",
  "serviceVersion": "1.0.0",
  "workers": 4,
  "queue": 0,
  "uptimeSec": 3600
}
```

异常时：

```json
{ "ok": false, "error": "engine_not_ready", "message": "OpenCV 未初始化" }
```

---

## 3. 单页识别

`POST /v1/read`

### 请求

```json
{
  "requestId": "r-20261201-0001",
  "templateId": "2026-physics-u14-v1",
  "templateHash": "sha256:...",
  "image": "data:image/jpeg;base64,...",
  "page": 1,
  "options": {
    "returnDebug": false,
    "cropSubjective": true,
    "maxImageBytes": 8000000
  }
}
```

字段说明：

| 字段 | 必填 | 说明 |
|---|---|---|
| templateId | 是 | 模板 ID |
| templateHash | 是 | 工作台侧计算的模板 hash；服务校验，不一致返回 `template_mismatch` |
| image | 是 | 单页图片；建议长边 1600–2400px |
| page | 是 | 页码，从 1 开始 |
| options.returnDebug | 否 | 返回角点/叠加图，调试用 |
| options.cropSubjective | 否 | 返回主观题裁图；默认 true |
| options.maxImageBytes | 否 | 服务侧大小上限；默认 8MB |

### 成功响应

```json
{
  "ok": true,
  "requestId": "r-20261201-0001",
  "engine": "omrchecker@commit-abc1234",
  "templateId": "2026-physics-u14-v1",
  "templateHash": "sha256:...",
  "page": 1,
  "studentCode": "S0721",
  "corners": [[58,42],[1186,68],[1152,1702],[36,1684]],
  "answers": {
    "1": ["B"],
    "2": ["C"],
    "12": ["A", "B"]
  },
  "bubbles": [
    { "no": 1, "opt": "A", "fill": 0.03, "state": "empty" },
    { "no": 1, "opt": "B", "fill": 0.81, "state": "filled" },
    { "no": 12, "opt": "A", "fill": 0.79, "state": "filled" },
    { "no": 12, "opt": "B", "fill": 0.72, "state": "filled" }
  ],
  "flags": [
    { "no": 12, "type": "multiple", "options": ["A", "B"] },
    { "no": 27, "type": "blank" }
  ],
  "subjective": [
    {
      "no": 33,
      "type": "experiment",
      "score": 8,
      "image": "data:image/jpeg;base64,...",
      "width": 900,
      "height": 320
    }
  ],
  "warnings": []
}
```

`flags.type` 取值：

- `multiple`：多涂
- `blank`：空白
- `light`：浅涂（填充率在灰区）
- `out_of_range`：涂点越界/被裁切
- `identity_unreadable`：编码条无法识别
- `page_mismatch`：页码与请求不一致

### 失败响应

HTTP 4xx/5xx + JSON：

```json
{
  "ok": false,
  "requestId": "r-...",
  "error": "corners_not_found",
  "message": "四角定位块缺失或被裁切",
  "hint": "请保持四角完整、避免强反光"
}
```

错误码表：

| error | HTTP | 含义 | 工作台动作 |
|---|---|---|---|
| `bad_request` | 400 | 参数缺失/格式错误 | 不重试 |
| `image_too_large` | 413 | 图片过大 | 压缩后重试一次 |
| `template_mismatch` | 409 | 模板 hash 不一致 | 提示重打/换模板，不重试 |
| `corners_not_found` | 422 | 找不到四角 | 进手动校正队列 |
| `identity_unreadable` | 422 | 编码条读不出 | 进人工选学生 |
| `page_mismatch` | 422 | 页码不符 | 进复核 |
| `timeout` | 504 | 处理超时 | 重试一次，仍失败进人工 |
| `engine_error` | 500 | 引擎异常 | 重试一次，仍失败回退 AI 整卷 |

---

## 4. 批量识别（可选，v1.1）

`POST /v1/read-batch`

```json
{
  "templateId": "...",
  "templateHash": "sha256:...",
  "pages": [
    { "page": 1, "image": "data:..." },
    { "page": 1, "image": "data:..." }
  ]
}
```

响应：

```json
{
  "ok": true,
  "results": [ { "ok": true, ... }, { "ok": false, "error": "..." } ]
}
```

批量只做“循环调用”，服务内部仍逐页处理；并发由工作台队列控制。

---

## 5. 内部模板格式 v1

工作台生成、随考试冻结；服务负责转换为 OMRChecker 的 `template.json`。

```json
{
  "schemaVersion": 1,
  "templateId": "2026-physics-u14-v1",
  "exam": {
    "name": "第十四章 单元测试",
    "subject": "物理",
    "fullScore": 86
  },
  "page": {
    "size": "A4",
    "width": 1654,
    "height": 2339,
    "dpi": 200
  },
  "markers": {
    "type": "square",
    "size": 79,
    "centers": [[118,118],[1535,118],[118,2220],[1535,2220]]
  },
  "identity": {
    "type": "binary_strip",
    "x": 331,
    "y": 261,
    "cellWidth": 31,
    "cellHeight": 41,
    "bits": 16,
    "checksum": "crc4",
    "codeMap": [
      { "code": "S0721", "sid": "s_xxx" }
    ]
  },
  "objective": {
    "columns": 4,
    "rows": 8,
    "bubbleDiameter": 36,
    "bubbleGap": 66,
    "origin": [110, 417],
    "questions": [
      { "no": 1, "options": ["A","B","C","D"], "score": 2 }
    ]
  },
  "subjective": [
    { "no": 31, "type": "fill", "score": 4, "rect": [110, 1259, 693, 157] },
    { "no": 33, "type": "experiment", "score": 8, "rect": [110, 1448, 1433, 315] }
  ],
  "hash": "sha256:..."
}
```

说明：

- 坐标统一用 200dpi 像素；打印时按 mm 换算。
- `identity.codeMap` 是打印时名册快照，不随之后调座/加人变化。
- `hash` 覆盖除 `hash` 外的全部字段；工作台和 OMR 服务各自计算并比对。
- 主观题 `rect` 是模板坐标；服务用角点单应变换裁图。
- 未来扩展：多选题、6 选项、双面、多页，只加字段，不改 `/v1`。

---

## 6. 工作台侧队列规则

- 同一考试、同一学生、同一页只允许一个在途任务。
- 并发：2–4（由设置页可调）；429/超时指数退避。
- 失败分级：
  - 可重试：`timeout`、`engine_error`、`image_too_large`（压缩后）
  - 不可重试：`template_mismatch`、`bad_request`
  - 需人工：`corners_not_found`、`identity_unreadable`、`page_mismatch`
- 所有结果带 `requestId` 写入日志；不写学生姓名。
- 识别结果先进入 `review` 状态，老师确认后才写 `e.scores`。

---

## 7. 版本与兼容

- 契约版本：`/v1`；破坏性改动升 `/v2`。
- 模板 `schemaVersion` 独立演进；服务必须支持当前和前一个大版本。
- 引擎升级：先在金标准集上回归，准确率不低于上一版才允许发布。
- 日志保留 30 天；不记录图片内容。

---

*文档版本：v0.1 · 2026-12-01*
