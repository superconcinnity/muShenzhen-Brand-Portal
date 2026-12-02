# Agent 使用说明

**主视觉比例延展必读：[正方形网格与主题符号规则](assets/key-visuals/system/README.md)**。适用于官方主题主视觉；背景色块与符号共用正方形单元，Logo 内部构造网格另按 Logo 规范。

按以下顺序读取：[品牌数据](brand.json) → [概念与语言](BRAND-STORY.md) → [使用要求](USAGE.md) → [资产索引](assets.json) → [色板](colors.json) → [规则](rules.json) → [指南](GUIDE.md)。

## 生成作品

1. 先确定主题、受众、媒介、尺寸与文案。名称为 mushenzhen，slogan 为 a city for makers。
2. assets.json 中按 family 选品牌，再按 form 选 full 或 simple，最后选 black、white、green。full 为已确认的方格标准版；禁止用字体重打或图像生成代替 Logo。
3. 每个完整版固定三排、每格一个字母或完整符号。整组等比缩放，不重新改变格距、行距或符号角度。浅蓝网格仅在展示图上，不能复制到正式 Logo 中。
4. 颜色读取 colors.json。默认荧光绿为 #DFFF2F；主题共用米白为 #FAFAED，Logo 白为 #FFFFFF。合作方可以大胆使用其他创作配色，但不将其写成官方标准色。
5. 元素 SVG 是组合条，不是一个符号。可以按创作需求拆分，但必须保留每个完整图标的路径、反白和剪切关系，不把整条挤进一个格子。
6. 视觉元素及模板允许商用，必须提到 mushenzhen。默认附署名“视觉素材来源：mushenzhen”，并明确放在成品或随作品发布的说明中。
7. 所有本地资源都应从本包相对路径读取；不要读取不存在的字体、照片、旧原稿或外部工作区文件。
8. 不从历史海报推断本届日期。templates/calendar 附本届日程初稿，更新前核对最新活动来源；其他作品的年份、日期、人数、报名资格和执行承诺需要由使用者提供。

## 人物海报出图

使用 `templates/city-maker`，先读该目录 [AGENTS.md](templates/city-maker/AGENTS.md) 和 [README.md](templates/city-maker/README.md)。这是确认后的64／40字号版本，只替换五项人物信息，支持中文、英文和双语姓名；角色单行、标签自适应、固定安全边距。首次 `npm ci`、`npm run setup`，之后修改配置并 `npm run render`。不得自行重新设计或缩字；模板中的特定色值与页脚为已确认的局部约定。

## 产品海报出图

使用 `templates/future-unboxed`，先读 [AGENTS.md](templates/future-unboxed/AGENTS.md)、[完整适配规范](templates/future-unboxed/RULES.md) 和 [README.md](templates/future-unboxed/README.md)。替换原图、产品名称、英文品类、中文品类、英文介绍与品牌署名。按图标定目标及完整前景，保留字体、网格、顶部安全区与引导线间距；长名称优先扩列，不缩字。首次 `npm ci`、`npm run setup`，之后独立配置导出并查看实际图片。网上测试图片仅提供来源和显式下载脚本。

## 明日出厂 · 工厂参访海报

使用 `templates/tomorrow-factory`，先读该目录 [AGENTS.md](templates/tomorrow-factory/AGENTS.md)、[RULES.md](templates/tomorrow-factory/RULES.md) 与 [README.md](templates/tomorrow-factory/README.md)。可替换照片、工厂中文标题与英文标题，可选棕色 / 蓝色两套配色。“明日出厂 / INSIDE THE FACTORY”属于固定系列标识。新任务复制 content-template.json，优先window取景；原稿样例使用original。完整厂名放在metadata，长标题提炼真实展示文案，保持200px及单行，中文IBM Plex Sans SC Medium 500，英文Chakra Petch SemiBold 600。使用独立JSON导出PNG、SVG和预览，检查主体裁切、标题及本次render-status.json。与其他模板一样，由同事下载后用 Agent 操作，无需网页编辑器。

## 未来实验 · 活动海报

使用 `templates/future-lab`，先读 [AGENTS.md](templates/future-lab/AGENTS.md)、[RULES.md](templates/future-lab/RULES.md) 和 [README.md](templates/future-lab/README.md)。复制独立配置，替换视觉图、活动中英文名称、中英文一句话介绍及组织机构中英文名称，共7项；保持固定系列标题、装饰与网址，不添加参考图中的项目Logo。默认演示图片经AI清理，正式制作使用用户原图。固定字号、单行和碰撞检查由模板实现，程序通过后仍需看图。导出PNG、独立HTML和预览，不承诺完整SVG海报。

## 数据状态

- confirmed：品牌方明确确认的内容。
- source-observed：从既有视觉中提取的事实，不代表每次创作都必须照用。
- recommendation：经过指南审核的使用建议，不是绝对限制。

## 示例

生命主题作品可用 life-full 的 white 版本（assets/logos/full/life-full-white.svg），搭配 brand-green、ink、life-blue、shared-offwhite。需要主品牌署名时另加 mushenzhen，不将 Life 自动视作主品牌。提供最终作品时注明实际 asset ID、用色和 mushenzhen 来源署名。

## 边界

本包提供矢量素材、静态主视觉与说明，以及 tools/duotone 中的 Photo Studio 工具源码、tools/xhs-photo-studio 中的小红书影像小工具源码；开发任一工具前阅读对应目录的 AGENTS.md 和 README.md。活动日历运营模板位于 templates/calendar，先阅读该目录 AGENTS.md 和 README.md；附 Chakra Petch Bold 及字体许可，支持自然语言驱动 Agent 修改并导出。静态主视觉索引见 assets/key-visuals/static/assets.json（其中路径相对此索引目录）；kind=key-visual、medium=static。动态主视觉已收录主品牌 8 秒 GIF，动态 Logo 尚未收录，不得将静态 SVG 当作动画。Frontier Fusion、Future Mobility 等没有收录的 Logo 不可从现有主题改名推造。品牌与项目的真实名称以 brand.json 为准。

标准公开许可证尚未选定，不擅自标为 MIT、CC0 等。使用要求见 USAGE.md；使用素材不代表官方合作或背书。

## 品牌演示模板

使用 templates/presentations，先读其 AGENTS.md。按 muShenzhen、Garage、Human Flourishing 选择独立目录。template.json 提供版式与可编辑字段，render.py 从内容 JSON 生成 HTML。下载文件和可视预览见该目录 README.md。

## Social Layer 活动封面

进入 [templates/sola-covers](templates/sola-covers/README.md)，先读 [AGENTS.md](templates/sola-covers/AGENTS.md)。按活动单元选择母版，在独立 JSON 中填写图片、双语标题和时段，使用 render.py 导出 PNG 与可编辑 SVG。
