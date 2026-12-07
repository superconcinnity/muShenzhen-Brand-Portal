# HerStory AI 硬件手作课封面

本目录提供 Circuit Signal（A）和 Quiet Editorial（C）两套封面，活动时间为 2026 年 12 月 16 日（周三）16:00–18:00，深圳时间。成品 PNG 与 SVG 均为 1080 × 1080；SVG 保留可编辑标题、日期和时间，并嵌入 PNG 图窗。

从仓库根目录运行下列命令。需要 Python 3.9+、Pillow、NumPy，以及官方渲染器依赖的 HarfBuzz `hb-view` 和 librsvg `rsvg-convert`（或官方支持的 Inkscape 后备工具链）。XML 和图片元数据检查分别使用 `xmllint` 与 macOS `sips`。字体随模板提供，详见 `templates/sola-covers/README.md`。

先测试并重建 1080 × 478 图窗：

```bash
python3 -m unittest poster.tests.test_composition -v
python3 poster/scripts/compose_image_windows.py --herstory-source poster/assets/source/herstory --ai-art templates/sola-covers/assets/art/intelligence.png --fonts templates/sola-covers/assets/fonts --out poster/assets/composed
```

校验单独活动记录和批量记录；批量记录按 A、C 顺序包含两条完整活动数据：

```bash
python3 -m json.tool poster/events/herstory-ai-hardware-circuit-signal.json
python3 -m json.tool poster/events/herstory-ai-hardware-quiet-editorial.json
python3 -m json.tool poster/events/events.json
python3 -m unittest poster.tests.test_event_configs -v
```

运行验证器测试与完整测试集，然后用官方渲染器一次生成两套成品：

```bash
python3 -m unittest poster.tests.test_verify_outputs -v
python3 -m unittest discover -s poster/tests -v
python3 templates/sola-covers/render.py poster/events/events.json --out poster/output
```

验证正式成品的语义、尺寸、XML 和文件格式：

```bash
python3 poster/scripts/verify_outputs.py --output poster/output
xmllint --noout poster/output/SVG/herstory-ai-hardware-circuit-signal.svg poster/output/SVG/herstory-ai-hardware-quiet-editorial.svg
sips -g pixelWidth -g pixelHeight -g format poster/output/PNG/herstory-ai-hardware-circuit-signal.png poster/output/PNG/herstory-ai-hardware-quiet-editorial.png
file poster/output/PNG/*.png poster/output/SVG/*.svg
```

验证成功输出 `PASS: 2 verified PNG/SVG pairs`。验证器逐个检查 PNG 的存在、文件格式与尺寸；检查 SVG 的尺寸、viewBox、完整标题、九个文本 ID 及其精确值，以及嵌入 PNG 的严格 Base64 解码、文件完整性和 1080 × 478 尺寸。发现错误时逐行输出到 stderr 并以非零状态退出。

成品渲染与验证后，重新生成并排对比图：

```bash
python3 poster/scripts/make_comparison.py --output-root poster/output
```

`poster/output/comparison.png` 是 2220 × 1160、RGB 模式的交付文件，按 A、C 顺序以原始尺寸并排展示两套封面。

两套成品分别位于 `output/PNG/herstory-ai-hardware-circuit-signal.png`、`output/PNG/herstory-ai-hardware-quiet-editorial.png`，对应可编辑文件在 `output/SVG/` 下使用相同文件名。重新生成会更新同名成品。原始 HerStory 图片位于 `assets/source/herstory/`，署名见 `credits.txt`；品牌使用要求见仓库根目录 `USAGE.md`。
