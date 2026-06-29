# Electron 42 + OBS Studio Node 0.26 推流 Demo

本项目使用 **Electron 42** 和 **OBS Studio Node 0.26** 构建桌面端推流验证程序，用于验证 Windows 环境下基于 OBS 的屏幕录制、本地视频流生成和虚拟摄像头输出链路。

## 虚拟摄像头设备名称

在直播软件或会议软件中，请选择下面这个摄像头设备：

```text
Streamlabs OBS Virtual Webcam
```

## 核心能力

- 屏幕录屏：采集 Windows 桌面画面，并通过 OBS 场景输出。
- OBS 虚拟摄像头：将当前 OBS 输出画面注册为系统摄像头，供直播伴侣、会议软件或其他客户端读取。
- 本地化页面：提供英文、日文和中文的 Demo 页面进行测试。

## 技术版本
- Electron: `42.5.0`
- OBS Studio Node: `0.26` (0.26.29b10)
- 打包工具: `electron-builder`
- Windows 安装包: `NSIS`

### OBS Node 与 libobs 版本对应关系
- `obs-studio-node 0.22.15 -> LibOBSVersion 27.6.x`
- `obs-studio-node 0.23.x -> LibOBSVersion 27.6.x / 28.2.x`
- `obs-studio-node 0.24.x -> LibOBSVersion 29.1.x`
- `obs-studio-node 0.25.x -> LibOBSVersion 30.2.x`
- `obs-studio-node 0.26.x -> LibOBSVersion 31.1.2sl*`


## 项目结构

```text
main.js           Electron 主进程，负责 OBS 初始化、场景创建和虚拟摄像头控制
preload.js        安全暴露 IPC API 给渲染进程
renderer.js       三个语言 demo 页面共用的页面交互逻辑
index.html        语言选择入口页面
html/en.html      英文 demo 页面
html/cn.html      中文 demo 页面
html/jp.html      日文 demo 页面
html/styles.css   三个 demo 页面共用的样式文件
vendor/           OBS Studio Node 0.26 运行时
```

## 安装与运行

```powershell
npm install
npm run check
npm start
```

## 打包

```powershell
npm run package
```

项目已配置 `electron-builder` + `NSIS`，打包产物会输出到 `dist/` 目录。

## 注意事项

- `vendor/obs-studio-node` 必须包含 OBS Studio Node 0.26 的完整 Windows 运行时。
- OBS 原生依赖不能直接运行在 `app.asar` 内，打包配置中已通过 `asarUnpack` 处理。
- 本项目是 OBS 方案的 Electron 42 兼容验证版本；后续去 OBS 的原生 DirectShow 实现在 `electron-native-virtual-camera-streaming-demo` 和 `electron-native-virtual-camera-streaming-production` 中。

## 软件协议

本项目使用 MIT 自由分发协议。你可以在协议允许范围内自由使用、复制、修改、分发和再授权。

## 关于代码

本项目代码由Codex和Google Antigravity共同协作完成。
