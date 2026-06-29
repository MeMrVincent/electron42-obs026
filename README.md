# Electron 42 + OBS Studio Node 0.26 Streaming Demo

This project uses **Electron 42** and **OBS Studio Node 0.26** to build a desktop streaming proof of concept. It verifies the OBS-based pipeline for screen recording, local video stream generation, and virtual camera output on Windows.

## Core Features

- Screen recording: capture the Windows desktop and output it through an OBS scene.
- Virtual camera output: expose the current OBS output as a system camera for live tools, meeting apps, or other clients.
- Localized interface: English, Japanese, and Chinese demo pages for testing.

## Virtual Camera Device Name

In live tools or meeting apps, select this camera device:

```text
Streamlabs OBS Virtual Webcam
```

## Versions
- Electron: `42.5.0`
- OBS Studio Node: `0.26` (0.26.29b10)
- Builder: `electron-builder`
- Windows installer: `NSIS`

### OBS Node to libobs Version Mapping
- `obs-studio-node 0.22.15 -> LibOBSVersion 27.6.x`
- `obs-studio-node 0.23.x -> LibOBSVersion 27.6.x / 28.2.x`
- `obs-studio-node 0.24.x -> LibOBSVersion 29.1.x`
- `obs-studio-node 0.25.x -> LibOBSVersion 30.2.x`
- `obs-studio-node 0.26.x -> LibOBSVersion 31.1.2sl*`


## Project Structure

```text
main.js           Electron main process. Initializes OBS, creates scenes, and controls virtual camera output.
preload.js        Safely exposes IPC APIs to the renderer process.
renderer.js       Shared renderer-side UI logic for all language demo pages.
index.html        Language selector entry page.
html/en.html      English demo page.
html/cn.html      Chinese demo page.
html/jp.html      Japanese demo page.
html/styles.css   Shared styles for the three demo pages.
vendor/           OBS Studio Node 0.26 runtime.
```

## Install And Run

```powershell
npm install
npm run check
npm start
```

## Package

```powershell
npm run package
```

The project is configured with `electron-builder` and `NSIS`. Build output is written to the `dist/` directory.

## Notes

- `vendor/obs-studio-node` must contain the complete OBS Studio Node 0.26 Windows runtime.
- OBS native dependencies cannot run directly inside `app.asar`, so the package configuration uses `asarUnpack`.
- This project is the Electron 42 compatibility version of the OBS-based approach. The product-owned no-OBS implementation is in `electron-native-virtual-camera-streaming-demo` and the customized Gemini variant is in `electron-native-virtual-camera-streaming-production`.

## License

This project is released under the MIT License. You are free to use, copy, modify, distribute, and sublicense it under the terms of the license.

## About the Code

This project was co-developed through the collaboration of Codex and Google Antigravity.
