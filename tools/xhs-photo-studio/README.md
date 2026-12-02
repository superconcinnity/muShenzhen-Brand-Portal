# mushenzhen 影像（小红书小工具）

在小红书 App 内上传照片、选择模式和配色，本机生成带目录编号与边框的风格海报，再发布带话题标签的笔记。完整发布功能只在小红书 App 内可用，仓库没有线上地址。照片不发送到服务器。

## 开发

需要 Node.js 20+。无须安装前端依赖。`src/` 是可直接阅读的源码。

```sh
cd tools/xhs-photo-studio
npx standard 'src/**/*.js'
```

`pack.sh` 先做 Standard.js、80 列和禁用能力扫描，再调用打包机上的审计脚本；新克隆的仓库没有该脚本。离线容器不提供网络、WASM、eval、Worker 或 localStorage。

## 功能

- 上传一张照片。抠图结束后按结果自动建议 Makers、Moments 或 Products，也可以手动改模式。
- 荧光、紫荧、纸紫、天蓝、粉、原图颜色；亮度、对比、阈值、柔和。
- 本机抠图：人物用内置分割，物件用频率分离。
- 1080 × 1440 海报：目录编号、模式边框、品牌符号和标题。
- 发布笔记并带上话题标签。没有小红书容器时不能打开发布页。
- 品牌色：荧光绿 #DFFF2F、紫 #5456BE、灰 #ACC0BF、蓝 #00B3FA。

## 文件

- `src/index.html`：首页、编辑和发布界面。
- `src/assets/app.js`：交互、模式建议、发布与存相册。
- `src/assets/poster-renderer.js`：目录编号、边框与符号。
- `src/assets/segmentation.js`、`object-cutout.js`：本机抠图。
- `src/assets/host-bridge.js`：小红书容器的发布与存相册接口。
- `src/assets/brand/`、`src/assets/fonts/`：Logo、符号与 Chakra Petch。许可见 `ChakraPetch-OFL.txt`。
- `mushenzhen-photo-studio-v1.3.zip`：上传到小红书的离线包。本目录忽略其他 zip，只例外保留这一份。
- `pack.sh`：检查与打包。`src/assets/seg/` 是内置分割运行时，不手改。

工具源码已公开，尚未指定软件开源许可证；不擅自套用 MIT/CC0。字体为 SIL OFL。品牌素材使用规则见仓库根目录 USAGE.md。

## 小红书上传指引

打开 [小红书创作服务平台](https://creator.xiaohongshu.com/)，登录后进入 Builder Hub → 小工具。第一次上架就「新建小工具」，填名称、简介和图标，再上传tools/xhs-photo-studio/mushenzhen-photo-studio-v1.3.zip。页面如果先出现「调整为符合小红书规范的代码格式」这一步，可以直接用这份已经打好的包，不必重新打包。然后补封面、版本号、类目和权限（没有特殊权限就选「不需要权限」），勾选《小工具发布安全规范》。部署成功后，建议先在创服模拟器里试一遍，再用 Android 和 iOS 真机扫码确认，再提交审核。
