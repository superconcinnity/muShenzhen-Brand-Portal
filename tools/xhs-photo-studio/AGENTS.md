# 小红书影像小工具开发

改动前先读 README.md。只在 tools/xhs-photo-studio 内工作，除非用户要求改仓库其他位置。保留已确认的品牌 SVG 路径、裁切和填色，不用字体或生成图代替符号。
自有脚本保持 Standard.js，单行不超过 80 列。src/assets/seg/ 是内置分割运行时，不要手改。界面改动后在小红书 App 内核对模式、抠图、预览和发布。
图片处理留在本机。不提交令牌、本机路径、缓存、登录二维码、测试日志或其他 zip。容器内不使用网络、WASM、eval、Worker 或 localStorage。
mushenzhen-photo-studio-v1.3.zip 是上传小红书的包，可以入库。完整发布只在小红书 App 内可用，没有单独的网页地址。
后续开发使用 codex/ 分支和 PR。不为本仓库或照片另造许可证。字体许可见 ChakraPetch-OFL.txt。
