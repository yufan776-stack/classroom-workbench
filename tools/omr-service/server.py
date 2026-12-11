#!/usr/bin/env python3
"""本地 OMR 服务 v1（OMRChecker 包装）。

只做识别：图片进，答案/异常出；不存图片、不存成绩。
运行环境：OMRChecker 的虚拟环境（需要 Pillow / OpenCV）。

  vendor/OMRChecker/.venv/bin/python server.py \
      --omrchecker vendor/OMRChecker \
      --template ../omr-bench/template.json \
      --marker ../omr-bench/omr_marker.jpg \
      --port 8799
"""
from __future__ import annotations

import argparse
import base64
import binascii
import csv
import hashlib
import io
import json
import re
import shutil
import subprocess
import sys
import tempfile
import time
import uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from PIL import Image, ImageOps, ImageStat

try:  # PDF 拆页是可选的：没装也不影响图片识别
    import pypdfium2 as pdfium
except ImportError:
    pdfium = None

try:
    import cv2
    import numpy as np
except ImportError:  # OMRChecker 环境里一定有；没有就只做答题卡读取
    cv2 = None
    np = None


def imread_unicode(path, flags):
    """cv2.imread 在 Windows 中文路径下会返回 None，用 imdecode 兜底。"""
    if cv2 is None:
        return None
    try:
        return cv2.imdecode(np.fromfile(str(path), dtype=np.uint8), flags)
    except Exception:
        return cv2.imread(str(path), flags)

SERVICE_VERSION = "0.3.0"
MAX_BODY = 10 * 1024 * 1024
MAX_PDF_BODY = 80 * 1024 * 1024
PDF_MAX_PAGES = 150
PDF_RENDER_DPI = 220
PDF_MAX_EDGE = 2400
MARKER_ORDER = ["topLeftMarker", "topRightMarker", "bottomRightMarker", "bottomLeftMarker"]
ANSI_RE = re.compile(r"\x1b\[[0-9;]*m")


def parse_marker_scores(text: str) -> dict:
    """从 OMRChecker 日志里取四个靶标的模板匹配分数。"""
    text = ANSI_RE.sub("", text or "")
    scores = {}
    for name in MARKER_ORDER:
        m = re.search(re.escape(name) + r":[\s\S]{0,220}?optimal_match_max=([0-9.]+)", text)
        if m:
            scores[name] = float(m.group(1))
    return scores


class LowQuality(Exception):
    def __init__(self, scores: dict, threshold: float, reason: str):
        super().__init__(reason)
        self.scores = scores
        self.threshold = threshold
        self.reason = reason


class PageMismatch(Exception):
    def __init__(self, code, decoded_page, requested_page):
        super().__init__("page_mismatch")
        self.code = code
        self.decoded_page = decoded_page
        self.requested_page = requested_page


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    h.update(path.read_bytes())
    return "sha256:" + h.hexdigest()


def decode_image(value: str) -> bytes:
    s = str(value or "").strip()
    if s.startswith("data:"):
        if "," not in s:
            raise ValueError("bad_data_url")
        s = s.split(",", 1)[1]
    return base64.b64decode(s, validate=True)


def normalize_image(raw: bytes, dst: Path) -> None:
    im = Image.open(io.BytesIO(raw))
    im = ImageOps.exif_transpose(im).convert("RGB")
    w, h = im.size
    scale = 2600 / max(w, h)
    if scale < 1:
        im = im.resize((round(w * scale), round(h * scale)), Image.LANCZOS)
    im.save(dst, "JPEG", quality=92)


def decode_pdf(value: str) -> bytes:
    s = (value or "").strip()
    if s.startswith("data:"):
        s = s.split(",", 1)[-1]
    return base64.b64decode(s, validate=True)


def is_blank_page(im: Image.Image) -> bool:
    """空白页：接近纯色（手机扫描 PDF 常有整页空白/灰色底）。"""
    stat = ImageStat.Stat(im.convert("L"))
    mean = stat.mean[0] if stat.mean else 0
    std = stat.stddev[0] if stat.stddev else 0
    return mean > 200 and std < 8


def split_pdf(raw: bytes) -> dict:
    """把整班 PDF 拆成逐页 JPEG：每页一题卡，跳过空白页，限制页数和体积。"""
    if pdfium is None:
        raise RuntimeError("pdf_unsupported")
    try:
        doc = pdfium.PdfDocument(raw)
    except Exception:
        raise ValueError("PDF 打不开，请确认文件没有加密或损坏")
    try:
        count = len(doc)
        if count <= 0:
            raise ValueError("PDF 里没有页面")
        if count > PDF_MAX_PAGES:
            raise ValueError(f"PDF 有 {count} 页，超过 {PDF_MAX_PAGES} 页上限，请分批上传")
        scale = PDF_RENDER_DPI / 72.0
        pages = []
        skipped = []
        for idx in range(count):
            page = doc[idx]
            bitmap = page.render(scale=scale)
            im = bitmap.to_pil().convert("RGB")  # convert 会复制，随后可以安全关闭 bitmap
            bitmap.close()
            page.close()
            w, h = im.size
            shrink = PDF_MAX_EDGE / max(w, h)
            if shrink < 1:
                im = im.resize((max(1, round(w * shrink)), max(1, round(h * shrink))), Image.LANCZOS)
            if is_blank_page(im):
                skipped.append({"page": idx + 1, "reason": "blank"})
                continue
            buf = io.BytesIO()
            im.save(buf, "JPEG", quality=88)
            pages.append({
                "page": idx + 1,
                "image": "data:image/jpeg;base64," + base64.b64encode(buf.getvalue()).decode("ascii"),
                "width": im.width,
                "height": im.height,
            })
        return {"ok": True, "pages": pages, "skipped": skipped}
    finally:
        doc.close()


def prepare_omr_template(template: dict, page: int) -> dict:
    """把工作台模板裁成 OMRChecker 能吃的单页模板。"""
    if not isinstance(template, dict):
        raise ValueError("template 必须是 JSON 对象")
    field_blocks = template.get("fieldBlocks") or {}
    prefixed = any(str(k).startswith("P") for k in field_blocks)
    if prefixed:
        prefix = f"P{int(page)}C"
        picked = {k: v for k, v in field_blocks.items()
                  if str(k).startswith(prefix) or str(k) == "ID"}
    else:
        picked = dict(field_blocks)
    has_subjective = any(int(s.get("page", 0)) == int(page) for s in (template.get("subjective") or []))
    if not picked and not has_subjective:
        raise ValueError(f"模板里没有第 {page} 页的 fieldBlocks 或主观题")
    dims = template.get("templateDimensions")
    bubbles = template.get("bubbleDimensions")
    if not dims or not bubbles:
        raise ValueError("模板缺少 templateDimensions / bubbleDimensions")
    return {
        "templateDimensions": dims,
        "bubbleDimensions": bubbles,
        "preProcessors": template.get("preProcessors") or [],
        "fieldBlocks": picked,
        "emptyValue": template.get("emptyValue", ""),
    }


def decode_identity(image_path: Path, identity: dict) -> dict:
    """从校正后的图上读 20 格编码条：2 位保护 + 12 位数据 + 4 位校验 + 2 位保护。"""
    if cv2 is None or not identity or not image_path or not image_path.exists():
        return {"ok": False, "reason": "identity_unavailable"}
    img = imread_unicode(image_path, cv2.IMREAD_GRAYSCALE)
    if img is None:
        return {"ok": False, "reason": "identity_unreadable"}
    h, w = img.shape[:2]
    layout = identity.get("layout") or {}
    x0 = float(layout.get("x", 40))
    y0 = float(layout.get("y", 33.2))
    cw = float(layout.get("cellWidth", 3.2))
    ch = float(layout.get("cellHeight", 5.2))
    cells = int(identity.get("cells", 20))
    bits = []
    for i in range(cells):
        px = x0 + (i + 0.5) * cw
        py = y0 + ch / 2
        xi = int(round((px - 8) / 194 * w))
        yi = int(round((py - 8) / 281 * h))
        roi = img[max(0, yi - 3):yi + 4, max(0, xi - 3):xi + 4]
        bits.append(1 if roi.size and float(roi.mean()) < 128 else 0)
    if len(bits) < 20:
        return {"ok": False, "reason": "identity_unreadable", "bits": bits}
    data = bits[2:14]
    check = sum(data) % 16
    check_val = sum(b << (3 - i) for i, b in enumerate(bits[14:18]))
    value = sum(b << (11 - i) for i, b in enumerate(data))
    page = (value >> 8) + 1
    code = value & 0xFF
    ok = bits[:2] == [1, 1] and bits[-2:] == [1, 1] and check == check_val
    return {
        "ok": ok,
        "code": code,
        "page": page,
        "bits": bits,
        "checksum": check_val,
    }


def decode_page_code(image_path: Path, spec: dict) -> dict:
    """通用卡底部的 8 格页码条：2 保护 + 2 数据 + 2 校验 + 2 保护。"""
    if cv2 is None or not spec or not image_path or not image_path.exists():
        return {"ok": False, "reason": "page_code_unavailable"}
    img = imread_unicode(image_path, cv2.IMREAD_GRAYSCALE)
    if img is None:
        return {"ok": False, "reason": "page_code_unreadable"}
    h, w = img.shape[:2]
    x0 = float(spec.get("x", 60))
    y0 = float(spec.get("y", 283.5))
    cw = float(spec.get("cellWidth", 3.2))
    ch = float(spec.get("cellHeight", 4.0))
    cells = int(spec.get("cells", 8))
    bits = []
    for i in range(cells):
        px = x0 + (i + 0.5) * cw
        py = y0 + ch / 2
        xi = int(round((px - 8) / 194 * w))
        yi = int(round((py - 8) / 281 * h))
        roi = img[max(0, yi - 3):yi + 4, max(0, xi - 3):xi + 4]
        bits.append(1 if roi.size and float(roi.mean()) < 128 else 0)
    if len(bits) < 8:
        return {"ok": False, "reason": "page_code_unreadable", "bits": bits}
    data = bits[2:4]
    chk = bits[4:6]
    ok = bits[:2] == [1, 1] and bits[-2:] == [1, 1] and chk[0] == chk[1] == (data[0] ^ data[1])
    page = (data[0] << 1 | data[1]) + 1
    return {"ok": ok, "page": page, "bits": bits}


def crop_subjective(image_path: Path, template: dict, page: int) -> list:
    """从校正后的整页图里裁出本页主观题作答框。"""
    subs = [s for s in (template.get("subjective") or []) if int(s.get("page", 0)) == int(page)]
    if not subs or cv2 is None or not image_path or not image_path.exists():
        return []
    img = imread_unicode(image_path, cv2.IMREAD_COLOR)
    if img is None:
        return []
    h, w = img.shape[:2]
    dims = template.get("templateDimensions") or [1146, 1659]
    tw, th = float(dims[0]), float(dims[1])
    out = []
    for s in subs:
        rect = s.get("rect") or []
        if len(rect) != 4:
            continue
        x, y, rw, rh = [float(v) for v in rect]
        x0 = max(0, min(w - 1, int(round(x / tw * w))))
        y0 = max(0, min(h - 1, int(round(y / th * h))))
        x1 = max(0, min(w, int(round((x + rw) / tw * w))))
        y1 = max(0, min(h, int(round((y + rh) / th * h))))
        crop = img[y0:y1, x0:x1]
        if crop.size == 0:
            continue
        ok, buf = cv2.imencode(".jpg", crop, [cv2.IMWRITE_JPEG_QUALITY, 85])
        if not ok:
            continue
        out.append({
            "no": s.get("no"),
            "type": s.get("type"),
            "score": s.get("score"),
            "page": page,
            "width": int(crop.shape[1]),
            "height": int(crop.shape[0]),
            "image": "data:image/jpeg;base64," + base64.b64encode(buf.tobytes()).decode("ascii"),
        })
    return out


class Engine:
    def __init__(self, omr_dir: Path, template: Path, marker: Path, min_marker_score: float = 0.55):
        self.omr_dir = omr_dir
        self.template = template
        self.marker = marker
        self.template_hash = sha256_file(template)
        self.template_id = template.stem
        self.template_json = json.loads(template.read_text(encoding="utf-8"))
        self.python = sys.executable
        self.min_marker_score = min_marker_score

    def version(self) -> str:
        try:
            r = subprocess.run(["git", "-C", str(self.omr_dir), "rev-parse", "--short", "HEAD"],
                               capture_output=True, text=True, timeout=5)
            return (r.stdout or "").strip() or "unknown"
        except Exception:
            return "unknown"

    def read(self, raw: bytes, page: int, template_override: dict | None = None) -> dict:
        t0 = time.time()
        template_src = template_override if isinstance(template_override, dict) else self.template_json
        omr_template = prepare_omr_template(template_src, page)
        template_hash = "sha256:" + hashlib.sha256(
            json.dumps(omr_template, sort_keys=True, ensure_ascii=False).encode("utf-8")
        ).hexdigest()
        template_id = template_src.get("templateId") or self.template_id
        identity_spec = template_src.get("identity")

        with tempfile.TemporaryDirectory(prefix="omr-") as td:
            root = Path(td)
            run_dir = root / "run"
            out_dir = root / "out"
            run_dir.mkdir()
            (run_dir / "template.json").write_text(
                json.dumps(omr_template, ensure_ascii=False, indent=2), encoding="utf-8")
            shutil.copy2(self.marker, run_dir / "omr_marker.jpg")
            image_path = run_dir / f"page-{page:02d}.jpg"
            normalize_image(raw, image_path)

            cmd = [self.python, "main.py", "-i", str(run_dir), "-o", str(out_dir)]
            proc = subprocess.run(cmd, cwd=str(self.omr_dir), capture_output=True,
                                  text=True, timeout=60)
            log = (proc.stdout or "") + "\n" + (proc.stderr or "")
            scores = parse_marker_scores(log)
            if proc.returncode != 0:
                low = "marker" in log.lower() or "paper boundary" in log.lower() \
                    or (scores and min(scores.values()) < self.min_marker_score)
                if low:
                    raise LowQuality(scores, self.min_marker_score, "找不到或匹配不上四角靶标")
                msg = log.strip().splitlines()
                tail = " | ".join(msg[-3:]) if msg else "OMRChecker 失败"
                raise RuntimeError(tail[:400])
            if scores and min(scores.values()) < self.min_marker_score:
                raise LowQuality(scores, self.min_marker_score, "四角靶标匹配度过低")

            results = sorted(out_dir.rglob("Results_*.csv"))
            if not results:
                raise RuntimeError("OMRChecker 没有输出 Results CSV")
            with results[0].open(encoding="utf-8-sig", newline="") as f:
                row = next(csv.DictReader(f), None) or {}

            answers = {}
            flags = []
            for key, value in row.items():
                if not re.fullmatch(r"q\d+", key or ""):
                    continue
                no = int(key[1:])
                val = str(value or "").strip().upper()
                answers[str(no)] = val
                if not val:
                    flags.append({"no": no, "type": "blank"})
                elif len(val) > 1 and all(c in "ABCD" for c in val):
                    flags.append({"no": no, "type": "multiple", "options": list(val)})

            warped = next(out_dir.rglob("CheckedOMRs/*.jpg"), None) \
                or next(out_dir.rglob("CheckedOMRs/*.png"), None)
            warnings = []
            student_no = None
            decoded_page = None
            identity_ok = False
            identity_type = (identity_spec or {}).get("type")
            if identity_type == "number_grid":
                id1 = str(row.get("id1", "")).strip()
                id2 = str(row.get("id2", "")).strip()
                if re.fullmatch(r"\d", id1) and re.fullmatch(r"\d", id2):
                    student_no = int(id1) * 10 + int(id2)
                    identity_ok = True
                else:
                    warnings.append("student_number_unreadable")
                pc = decode_page_code(warped, (identity_spec or {}).get("pageCode") or {})
                if pc.get("ok"):
                    decoded_page = pc.get("page")
                else:
                    warnings.append("page_code_unreadable")
                if decoded_page and decoded_page != page:
                    raise PageMismatch(student_no, decoded_page, page)
            elif identity_spec:
                identity = decode_identity(warped, identity_spec)
                if identity.get("ok"):
                    student_no = identity.get("code")
                    decoded_page = identity.get("page")
                    identity_ok = True
                    if decoded_page != page:
                        raise PageMismatch(student_no, decoded_page, page)
                else:
                    warnings.append("identity_unreadable")
            else:
                warnings.append("no_identity")
            subjective = crop_subjective(warped, template_src, page)
            if not scores:
                warnings.append("marker_scores_unavailable")

            return {
                "ok": True,
                "engine": "omrchecker",
                "engineVersion": self.version(),
                "serviceVersion": SERVICE_VERSION,
                "templateId": template_id,
                "templateHash": template_hash,
                "page": page,
                "studentCode": student_no,
                "studentNo": student_no,
                "decodedPage": decoded_page,
                "identityOk": identity_ok,
                "answers": answers,
                "bubbles": [],
                "flags": flags,
                "subjective": subjective,
                "warnings": warnings,
                "quality": {
                    "markerScores": scores,
                    "minMarkerScore": round(min(scores.values()), 3) if scores else None,
                    "threshold": self.min_marker_score,
                },
                "elapsedMs": round((time.time() - t0) * 1000),
            }


class Handler(BaseHTTPRequestHandler):
    engine: Engine = None  # set in main
    server_version = "OMRService/" + SERVICE_VERSION

    def log_message(self, fmt, *args):
        sys.stderr.write("[%s] %s\n" % (time.strftime("%H:%M:%S"), fmt % args))

    def _json(self, code: int, obj: dict):
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET,POST,OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def do_GET(self):
        if self.path.split("?")[0] == "/v1/health":
            e = self.engine
            self._json(200, {
                "ok": True,
                "engine": "omrchecker",
                "engineVersion": e.version(),
                "serviceVersion": SERVICE_VERSION,
                "templateId": e.template_id,
                "templateHash": e.template_hash,
            })
            return
        self._json(404, {"ok": False, "error": "not_found"})

    def do_POST(self):
        path = self.path.split("?")[0]
        if path not in ("/v1/read", "/v1/pdf"):
            self._json(404, {"ok": False, "error": "not_found"})
            return
        rid = "r-" + uuid.uuid4().hex[:12]
        try:
            length = int(self.headers.get("Content-Length") or 0)
            limit = MAX_PDF_BODY if path == "/v1/pdf" else MAX_BODY
            if length <= 0 or length > limit:
                self._json(413, {"ok": False, "requestId": rid, "error": "request_too_large",
                                 "message": f"请求为空或超过 {limit // (1024 * 1024)}MB"})
                return
            body = json.loads(self.rfile.read(length).decode("utf-8"))
            if path == "/v1/pdf":
                result = split_pdf(decode_pdf(body.get("pdf", "")))
                result["requestId"] = rid
                result["serviceVersion"] = SERVICE_VERSION
                self._json(200, result)
                return
            raw = decode_image(body.get("image", ""))
            page = int(body.get("page") or 1)
            template_override = body.get("template")
            result = self.engine.read(raw, page, template_override)
            result["requestId"] = rid
            self._json(200, result)
        except binascii.Error:
            self._json(400, {"ok": False, "requestId": rid, "error": "bad_request",
                             "message": "图片 base64 解码失败"})
        except RuntimeError as e:
            if str(e) == "pdf_unsupported":
                self._json(501, {"ok": False, "requestId": rid, "error": "pdf_unsupported",
                                 "message": "OMR 环境缺少 PDF 解析组件，请运行：uv pip install pypdfium2"})
            else:
                self._json(500, {"ok": False, "requestId": rid, "error": "engine_error",
                                 "message": str(e)[:400]})
        except ValueError as e:
            self._json(400, {"ok": False, "requestId": rid, "error": "bad_request",
                             "message": str(e)[:300]})
        except PageMismatch as e:
            self._json(422, {
                "ok": False, "requestId": rid, "error": "page_mismatch",
                "message": f"这张是第 {e.decoded_page} 页，请按第 {e.decoded_page} 页重读",
                "studentCode": e.code,
                "decodedPage": e.decoded_page,
                "requestedPage": e.requested_page,
                "retake": False,
            })
        except LowQuality as e:
            self._json(422, {
                "ok": False, "requestId": rid, "error": "low_quality",
                "message": "照片不合格，请重拍：" + e.reason,
                "retake": True,
                "markerScores": e.scores,
                "threshold": e.threshold,
            })
        except subprocess.TimeoutExpired:
            self._json(504, {"ok": False, "requestId": rid, "error": "timeout",
                             "message": "OMRChecker 超时"})
        except Exception as e:
            self._json(500, {"ok": False, "requestId": rid, "error": "engine_error",
                             "message": str(e)[:400]})


def main() -> int:
    ap = argparse.ArgumentParser()
    here = Path(__file__).resolve().parent
    ap.add_argument("--omrchecker", type=Path,
                    default=here.parent / "omr-bench" / "vendor" / "OMRChecker")
    ap.add_argument("--template", type=Path, default=here.parent / "omr-bench" / "template.json")
    ap.add_argument("--marker", type=Path, default=here.parent / "omr-bench" / "omr_marker.jpg")
    ap.add_argument("--host", default="127.0.0.1")
    ap.add_argument("--port", type=int, default=8799)
    ap.add_argument("--min-marker-score", type=float, default=0.55,
                    help="四角靶标最低匹配度；低于它就返回 low_quality，要求重拍")
    args = ap.parse_args()

    if not (args.omrchecker / "main.py").exists():
        alt = here / "vendor" / "OMRChecker"
        if (alt / "main.py").exists():
            args.omrchecker = alt
    if not (args.omrchecker / "main.py").exists():
        raise SystemExit(f"找不到 OMRChecker：{args.omrchecker}")
    if not args.template.exists():
        raise SystemExit(f"找不到模板：{args.template}")
    if not args.marker.exists():
        raise SystemExit(f"找不到 marker：{args.marker}")

    Handler.engine = Engine(args.omrchecker, args.template, args.marker,
                            min_marker_score=args.min_marker_score)
    srv = ThreadingHTTPServer((args.host, args.port), Handler)
    print(f"OMR 服务已启动：http://{args.host}:{args.port}")
    print(f"模板：{args.template} ({Handler.engine.template_hash[:20]}…)")
    print(f"引擎：{args.omrchecker}")
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        print("\n已停止")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
