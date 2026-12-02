#!/usr/bin/env bash
# 打包：压缩 src/ 的“内容”（index.html 在 zip 根），并运行 minitool-zip-builder 审计
set -euo pipefail
cd "$(dirname "$0")"
SKILL=/home/box/agent-data/workflows/minitool-zip-builder
OUTZIP=${OUTZIP:-release/mushenzhen-photo-studio-v1.zip}
CHECK_ONLY=0
if [ "${1:-}" = "--check" ] || [ "${1:-}" = "check" ]; then
  CHECK_ONLY=1
fi
if [ "$CHECK_ONLY" -eq 0 ]; then
  mkdir -p release && rm -f "$OUTZIP"
fi
echo "== Standard.js lint + 80 列检查（自有源码）"
npx standard 'src/**/*.js' && echo "OK: standard 0 errors" || exit 1
python3 - <<'PY'
import glob, sys
bad = [(f, i) for f in glob.glob('src/assets/*.js')
       for i, l in enumerate(open(f, encoding='utf-8'), 1) if len(l.rstrip('\n')) > 80]
print('OK: no line > 80 chars' if not bad else 'LONG LINES: %s' % bad)
sys.exit(1 if bad else 0)
PY
echo "== XSS 门禁：自有源码不得出现 innerHTML / outerHTML / insertAdjacentHTML / document.write"
if grep -nE 'innerHTML|outerHTML|insertAdjacentHTML|document\.write' src/index.html src/assets/{config,util,photo-renderer,ascii-overlay,poster-renderer,splash,object-cutout,segmentation,host-bridge,app}.js; then echo "XSS gate failed"; exit 1; else echo "OK"; fi
echo "== 文件类型检查"
bad=$(cd src && find . -type f ! \( -name '*.html' -o -name '*.css' -o -name '*.js' -o -name '*.png' -o -name '*.jpg' -o -name '*.jpeg' -o -name '*.gif' -o -name '*.webp' -o -name '*.svg' -o -name '*.woff' -o -name '*.woff2' -o -name '*.json' \) || true)
[ -z "$bad" ] && echo "OK" || { echo "不允许的文件: $bad"; exit 1; }
echo "== 禁用能力扫描（app.js / index.html 严格；seg-runtime.js 列出残留）"
pat='fetch\(|XMLHttpRequest|new WebSocket|EventSource|RTCPeerConnection|geolocation|navigator\.clipboard|execCommand|new Worker|SharedWorker|serviceWorker|eval\(|new Function|WebAssembly|window\.open|window\.prompt|requestFullscreen|target="_blank"|download=|<iframe|<object|https?://|type="module"|localStorage|sessionStorage|indexedDB'
if grep -nE "$pat" src/index.html src/assets/config.js src/assets/util.js src/assets/photo-renderer.js src/assets/poster-renderer.js src/assets/splash.js src/assets/ascii-overlay.js src/assets/object-cutout.js src/assets/segmentation.js src/assets/host-bridge.js src/assets/app.js src/assets/style.css; then echo "发现禁用模式"; exit 1; else echo "OK: 业务代码无命中"; fi
grep -oE "$pat" src/assets/seg/seg-runtime.js | sort | uniq -c || true
grep -nE '<script>|onclick=|javascript:' src/index.html && { echo "内联脚本/事件"; exit 1; } || echo "OK: 无内联脚本"
echo "== 审计目录"
node "$SKILL/scripts/audit_artifact.mjs" ./src
if [ "$CHECK_ONLY" -eq 1 ]; then
  echo "check-only: skip zip"
  exit 0
fi
python3 - "$OUTZIP" <<'PY'
import os, sys, zipfile
out = sys.argv[1]
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    for root, dirs, files in os.walk('src'):
        dirs.sort()
        for f in sorted(files):
            if f == '.DS_Store' or f.startswith('.'): continue
            full = os.path.join(root, f)
            z.write(full, os.path.relpath(full, 'src'))
PY
echo "== 审计 zip"
node "$SKILL/scripts/audit_artifact.mjs" "./$OUTZIP"
python3 "$SKILL/scripts/audit_artifact.py" "./$OUTZIP"
ls -la "$OUTZIP"; python3 -c "import zipfile,sys; [print(i.file_size, i.compress_size, i.filename) for i in zipfile.ZipFile(sys.argv[1]).infolist()]" "$OUTZIP"
