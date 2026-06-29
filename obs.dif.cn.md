# Electron-OBS 项目实现差异对比 (0.22.15 vs 0.26)

本项目与另一个 Electron-OBS 项目在集成 OBS Studio Node 时的技术路线和代码写法上存在一些关键差异。

## 核心参数对比

| 维度 | `electron30-obs02215` | `electron42-obs026` |
| :--- | :--- | :--- |
| **Electron 版本** | `30.5.1` (对应 Chromium 124) | `42.5.0` (对应 Chromium 134) |
| **OBS Node 版本** | `0.22.15` (基于 LibOBS 27.6.x) | `0.26` (0.26.29b10，基于 LibOBS 31.1.2sl*) |
| **画面预览原理** | **OBS 原生句柄贴图预览** (Native Display) | **Chromium WebRTC 屏幕采集** (`getDisplayMedia`) |
| **加载命名空间** | `obs-studio-node` | `@streamlabs/obs-studio-node` |
| **WGC 禁用开关** | 未禁用 (依赖默认机制) | 已显式禁用 (强制回退至 DXGI Duplication) |
| **主进程异常捕获**| 未捕获 (异常可能导致静默崩溃) | 开启全局捕获，并在控制台详细打印堆栈 |
| **DevTools 调试**  | 依赖默认行为 | 注册全局快捷键 `Ctrl+Shift+I` 呼出 |

## 主要差异详解

### 1. 画面预览实现架构
- **Electron 30 (OBS 0.22.15)**：直接调用 OBS 底层的图形引擎，将视频渲染画布绑定 to Electron 的窗口句柄 (`HWND`) 上，覆盖在前端画面的指定坐标区域。需要前端通过 `ResizeObserver` 实时监听 DOM 坐标并通过 IPC 频繁同步。
- **Electron 42 (OBS 0.26)**：OBS 在后台静默运行并输出虚拟摄像头；前台的预览画面则与 OBS 完全脱离，由网页端通过 Chromium 底层的 WebRTC 管道自己采集屏幕并用 `<video>` 标签播放。主进程中配置 `setDisplayMediaRequestHandler` 自动获取屏幕并返回以实现免弹窗静默授权。

### 2. 采集模式与 WGC 兼容处理
- **Electron 42**：为了防止在 Windows 管理员模式（Elevated Process）下，系统内置 of WGC (Windows Graphics Capture) 采集因为安全沙盒返回 `E_ACCESSDENIED` 导致黑屏，主进程中禁用了 WGC 采集，强制回退至 DXGI Desktop Duplication 模式。
- **Electron 30**：未对 WGC 进行限制。

### 3. 生命周期释放与防死锁
- **Electron 30**：由于 OBS Node 0.22.15 在程序退出/停止录屏时同步调用 `OBS_service_stopVirtualCam` 发生线程挂起和死锁概率极大，因此退场时直接进行 IPC 断连 (`NodeObs.IPC.disconnect()`) 而不显式停用虚拟摄像头，由系统强制回收资源。
- **Electron 42**：OBS 0.26 中多线程安全得到了修复。在 `stop` 时，代码里会显式调用 `OBS_service_stopVirtualCam` 执行优雅的安全退出流程。

### 4. 依赖命名空间及打包定位
- **Electron 30**：使用 `"obs-studio-node"`，工作目录定位到打包解压后的 `node_modules` 目录下。
- **Electron 42**：使用 `@streamlabs/obs-studio-node`，主进程配置了本地回退加载方案，且工作目录指定在解压后的外部 `vendor/obs-studio-node` 目录下。

### 5. 调试能力与健壮性
- **Electron 42**：在主进程配置了全局的 `uncaughtException` 与 `unhandledRejection` 未捕获异常拦截器，并注册了全局快捷键 `CommandOrControl+Shift+I` 用以随时呼出 Chromium 开发者工具进行现场排错。
- **Electron 30**：未添加这部分逻辑。
