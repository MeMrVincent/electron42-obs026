# Electron-OBS Project Implementation Differences (0.22.15 vs 0.26)

This document describes the key differences in technology stack and code implementation when integrating OBS Studio Node between the two projects.

## Core Parameters Comparison

| Dimension | `electron30-obs02215` | `electron42-obs026` |
| :--- | :--- | :--- |
| **Electron Version** | `30.5.1` (Chromium 124) | `42.5.0` (Chromium 134) |
| **OBS Node Version** | `0.22.15` (LibOBS 27.6.x) | `0.26` (0.26.29b10, LibOBS 31.1.2sl*) |
| **Preview Mechanism** | **OBS Native HWND Mounting** (Native Display) | **Chromium WebRTC Capture** (`getDisplayMedia`) |
| **Module Namespace** | `obs-studio-node` | `@streamlabs/obs-studio-node` |
| **WGC Disabling Switch** | Not disabled (system default) | Explicitly disabled (forces DXGI Duplication fallback) |
| **Main Process Exception Capture** | Not captured (could crash silently) | Captured globally with detailed stack prints |
| **DevTools Debugging** | Relies on default behavior | Global shortcut `Ctrl+Shift+I` registered |

## Key Differences Explained

### 1. Preview Implementation Architecture
- **Electron 30 (OBS 0.22.15)**: Calls the underlying OBS graphics engine directly to bind the video rendering canvas to the window handle (`HWND`) of Electron, overlaying it on a specific region. Front-end uses `ResizeObserver` to monitor DOM coordinates and sends IPC bounds to the main process frequently.
- **Electron 42 (OBS 0.26)**: OBS runs silently in the background and outputs to the virtual camera; the front-end preview is decoupled from OBS, using WebRTC (`getDisplayMedia`) inside Chromium to capture the screen and play it in a `<video>` tag. Main process configures `setDisplayMediaRequestHandler` to automatically return the screen source without prompting.

### 2. Capture Mode & WGC Compatibility
- **Electron 42**: To prevent the built-in WGC (Windows Graphics Capture) from returning `E_ACCESSDENIED` in Administrator mode (elevated processes) which causes a black screen, WGC is disabled in the main process, forcing a fallback to DXGI Desktop Duplication.
- **Electron 30**: No limits are applied to WGC.

### 3. Lifecycle Management & Deadlock Prevention
- **Electron 30**: Since synchronous calls to `OBS_service_stopVirtualCam` in OBS Node 0.22.15 are highly prone to thread hang and deadlocks, the project directly disconnects IPC (`NodeObs.IPC.disconnect()`) upon stopping instead of calling the camera stop function, leaving resources to be reclaimed by the OS.
- **Electron 42**: Thread safety in OBS 0.26 has been improved. The code explicitly calls `OBS_service_stopVirtualCam` during shutdown for a graceful exit.

### 4. Dependency Namespace & Packaging Path
- **Electron 30**: Uses `"obs-studio-node"`, and the work directory is set within `node_modules` after extraction.
- **Electron 42**: Uses `@streamlabs/obs-studio-node` with local fallback loading. The work directory is located in the external `vendor/obs-studio-node` folder to bypass ASAR constraints.

### 5. Debugging & Robustness
- **Electron 42**: Configures global interceptors for `uncaughtException` and `unhandledRejection` in the main process, and registers a global shortcut `CommandOrControl+Shift+I` to open Chromium DevTools.
- **Electron 30**: Does not contain these features.
