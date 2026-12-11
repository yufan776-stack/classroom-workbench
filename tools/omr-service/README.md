# OMR 服务 v0.2

班级工作台「扫描阅卷」用的本地识别服务。只做一件事：图片进，答案/学号/页号出；不存图片、不存成绩。

## 依赖

- Python 3.11+（用 OMRChecker 的虚拟环境）
- OMRChecker：`tools/omr-bench/vendor/OMRChecker`
- Pillow、OpenCV（OMRChecker 环境里已有）
- pypdfium2（整班 PDF 拆页用，可选）：

  ```bash
  uv pip install --python tools/omr-bench/vendor/OMRChecker/.venv/bin/python pypdfium2
  ```

  Windows：

  ```bat
  uv pip install --python tools\omr-bench\vendor\OMRChecker\.venv\Scripts\python.exe pypdfium2
  ```

  PyPI 下载慢时加国内镜像：

  ```bash
  uv pip install --index-url https://pypi.tuna.tsinghua.edu.cn/simple --python <上面的 python 路径> pypdfium2
  ```

  没装也能识别图片，只是「整班 PDF」上传会提示缺少组件。

## 启动

> 正常使用时不用手动启动：安装好 OMRChecker 后，`server.js` 启动时会自动拉起这个服务。
> 下面的命令只用于单独调试。设置 `OMR_AUTOSTART=0` 可以关闭自动启动。

手动启动：

```bash
cd tools/omr-service
../omr-bench/vendor/OMRChecker/.venv/bin/python server.py \
  --omrchecker ../omr-bench/vendor/OMRChecker \
  --template ../omr-bench/template.json \
  --marker ../omr-bench/omr_marker.jpg \
  --port 8799
```

Windows：

```bat
..\omr-bench\vendor\OMRChecker\.venv\Scripts\python.exe server.py ^
  --omrchecker ..\omr-bench\vendor\OMRChecker ^
  --template ..\omr-bench\template.json ^
  --marker ..\omr-bench\omr_marker.jpg ^
  --port 8799
```

工作台的 `server.js` 默认把 `/api/omr/read` 转发到 `http://127.0.0.1:8799`；
如果改了端口，用 `OMR_URL=http://127.0.0.1:8799` 或 `node server.js --omr-url ...`。

## 接口

- `GET /v1/health`
- `POST /v1/pdf` —— 整班 PDF 拆页，不做识别：

  ```json
  { "pdf": "data:application/pdf;base64,..." }
  ```

  返回 `{"ok":true,"pages":[{"page":1,"image":"data:image/jpeg;base64,...","width":1819,"height":2574}],"skipped":[{"page":2,"reason":"blank"}]}`。
  按 220dpi 渲染、最长边 2400px、空白页跳过；单文件最多 150 页、80MB。
  没装 pypdfium2 时返回 `501 pdf_unsupported`。

- `POST /v1/read`

请求：

```json
{
  "image": "data:image/jpeg;base64,...",
  "page": 1,
  "template": { "...": "工作台 e.card.template" }
}
```

服务会：

1. 按 `page` 从模板里取 `P{page}C*` 的 fieldBlocks；
2. 用 OMRChecker 校正、读涂点；
3. 读学生右上角填涂的两位学号（两列 0–9）和页面底部的 8 格页码条；
4. 返回 `studentCode`、`decodedPage`、`answers`、`flags`、`quality`；
   如果本页有主观题，还会返回 `subjective: [{no,type,score,width,height,image}]`（base64 裁图）。

失败：

- 四角靶标匹配度 < 0.55：`422 low_quality`，`retake: true`
- 图片页号和请求页号不一致：`422 page_mismatch`，带 `decodedPage`
- 学号/页码读不出：`200`，`identityOk: false`，`studentNo: null`，工作台会把它放进复核/重拍

## 注意

- 这是本地服务，默认只监听 `127.0.0.1`；工作台通过 `server.js` 代理访问，手机/白板不直连。
- 选择题由 OMR 判分；主观题（填空/实验/计算）由服务按模板裁图返回，工作台再交给 AI 评分或手工。
- 服务不保存图片；每次请求用临时目录，处理完即删。
