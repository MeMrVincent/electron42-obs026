const { app, BrowserWindow, ipcMain, screen, desktopCapturer, globalShortcut } = require('electron');

// Record main process uncaught exceptions to prevent silent exit
process.on('uncaughtException', (error) => {
  console.error('[MainProcess] Uncaught exception:', error.message, error.stack);
});
process.on('unhandledRejection', (reason) => {
  console.error('[MainProcess] Unhandled promise rejection:', reason);
});
const path = require('path');
const fs = require('fs');

let mainWindow;
let obsRuntime = createEmptyOBSRuntime();

function createEmptyOBSRuntime() {
  return {
    initialized: false,
    virtualCamActive: false,
    scene: null,
    source: null,
    sourceType: '',
    canvas: null,
  };
}

function createWindow() {
  const primaryDisplay = screen.getPrimaryDisplay();
  const { width, height } = primaryDisplay.workAreaSize;
  const windowWidth = Math.max(720, Math.floor(width * 0.5));
  const windowHeight = Math.max(520, Math.floor(height * 0.5));

  mainWindow = new BrowserWindow({
    width: windowWidth,
    height: windowHeight,
    minWidth: 720,
    minHeight: 520,
    backgroundColor: '#111827',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.loadFile('index.html');

  // setDisplayMediaRequestHandler: When renderer process calls getDisplayMedia(),
  // the main process automatically selects the first screen without showing a selector dialog
  mainWindow.webContents.session.setDisplayMediaRequestHandler(async (request, callback) => {
    try {
      const sources = await desktopCapturer.getSources({
        types: ['screen'],
        thumbnailSize: { width: 0, height: 0 },
      });
      if (sources.length > 0) {
        console.log('[DisplayMedia] Auto-selecting source:', sources[0].id);
        callback({ video: sources[0] });
      } else {
        console.warn('[DisplayMedia] No screen sources found');
        callback({});
      }
    } catch (error) {
      console.error('[DisplayMedia] Handler error:', error.message);
      callback({});
    }
  });
}

// WGC (Windows Graphics Capture) will return E_ACCESSDENIED in elevated processes.
// Disable WGC and force fallback to DXGI Desktop Duplication (compatible with Admin mode)
app.commandLine.appendSwitch('disable-features', 'WebRtcDesktopCapturerViaWgc,WebRtcDesktopCaptureEncoderCapture');

app.whenReady().then(() => {
  createWindow();

  // Ctrl+Shift+I to open DevTools debug console
  globalShortcut.register('CommandOrControl+Shift+I', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.openDevTools();
    }
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', async () => {
  await stopScreenVirtualCamera();
  if (process.platform !== 'darwin') app.quit();
});

app.on('will-quit', () => {
  stopScreenVirtualCamera();
});

ipcMain.handle('get-system-info', () => ({
  electronVersion: process.versions.electron,
  chromeVersion: process.versions.chrome,
  nodeVersion: process.versions.node,
  moduleVersion: process.versions.modules,
  platform: process.platform,
  arch: process.arch,
  obsNodeVersion: '0.26.29b10',
}));

ipcMain.handle('start-screen-virtual-camera', async () => {
  try {
    return await startScreenVirtualCamera();
  } catch (error) {
    console.error('start-screen-virtual-camera failed:', error);
    return { code: -1, msg: error.message || String(error), data: getVirtualCameraStatus() };
  }
});

ipcMain.handle('stop-screen-virtual-camera', async () => {
  try {
    return await stopScreenVirtualCamera();
  } catch (error) {
    console.error('stop-screen-virtual-camera failed:', error);
    return { code: -1, msg: error.message || String(error), data: getVirtualCameraStatus() };
  }
});

ipcMain.handle('get-screen-virtual-camera-status', () => getVirtualCameraStatus());


function loadOBS() {
  try {
    return require('@streamlabs/obs-studio-node');
  } catch (packageError) {
    const localPath = path.join(__dirname, 'vendor', 'obs-studio-node');
    try {
      return require(localPath);
    } catch (localError) {
      throw new Error(`Failed to load OBS Node: ${packageError.message}; ${localError.message}`);
    }
  }
}

function fixPathWhenPackaged(targetPath) {
  return targetPath.replace('app.asar', 'app.asar.unpacked');
}

function callFirst(target, methodNames, ...args) {
  for (const methodName of methodNames) {
    if (typeof target[methodName] === 'function') {
      return target[methodName](...args);
    }
  }

  throw new Error(`Current OBS Node is missing method: ${methodNames.join(' / ')}`);
}

function setObsSetting(NodeObs, category, parameter, value) {
  const settingsPayload = NodeObs.OBS_settings_getSettings(category);
  const settings = settingsPayload && settingsPayload.data;

  if (!Array.isArray(settings)) return false;

  let changed = false;
  for (const subCategory of settings) {
    for (const param of subCategory.parameters || []) {
      if (param.name === parameter && param.currentValue !== value) {
        param.currentValue = value;
        changed = true;
      }
    }
  }

  if (changed) {
    NodeObs.OBS_settings_saveSettings(category, settings);
  }

  return changed;
}

function configureVideo(NodeObs, width, height) {
  setObsSetting(NodeObs, 'Video', 'Base', `${width}x${height}`);
  setObsSetting(NodeObs, 'Video', 'Output', `${width}x${height}`);
  setObsSetting(NodeObs, 'Video', 'FPSType', 'Integer FPS Value');
  setObsSetting(NodeObs, 'Video', 'FPSInt', 30);
  setObsSetting(NodeObs, 'Video', 'ScaleType', 'bicubic');
}

function ensureOBSInitialized() {
  if (obsRuntime.initialized) return loadOBS();

  const obs = loadOBS();
  const { NodeObs } = obs;
  const obsWorkDir = fixPathWhenPackaged(path.join(__dirname, 'vendor', 'obs-studio-node'));
  const obsDataPath = path.join(app.getPath('userData'), 'obs-data');

  fs.mkdirSync(obsDataPath, { recursive: true });
  NodeObs.IPC.host(`electron-news-v1-${Date.now()}`);
  NodeObs.SetWorkingDirectory(obsWorkDir);

  const initResult = NodeObs.OBS_API_initAPI('zh-CN', obsDataPath, app.getVersion());
  if (initResult !== 0) {
    obsRuntime.initialized = false;
    throw new Error(`OBS initialization failed, error code: ${initResult}`);
  }

  obsRuntime.initialized = true;
  return obs;
}

function chooseScreenCaptureType(InputFactory) {
  const types = InputFactory.types();
  const candidates = ['monitor_capture', 'display_capture', 'screen_capture'];
  const sourceType = candidates.find(type => types.includes(type));

  if (!sourceType) {
    throw new Error(`No screen capture source was found. Available source types: ${types.join(', ')}`);
  }

  return sourceType;
}

function createScreenSource(InputFactory, sourceType) {
  if (sourceType === 'monitor_capture') {
    return InputFactory.create(sourceType, `Desktop Screen Capture ${Date.now()}`, {
      monitor: 0,
      capture_cursor: true,
    });
  }

  return InputFactory.create(sourceType, `Desktop Screen Capture ${Date.now()}`, {
    display: 0,
    capture_cursor: true,
  });
}

async function startScreenVirtualCamera() {
  if (obsRuntime.virtualCamActive) {
    return { code: 0, msg: 'Recording mode is already running', data: getVirtualCameraStatus() };
  }

  const obs = ensureOBSInitialized();
  const { NodeObs, InputFactory, SceneFactory, Global } = obs;
  const primaryDisplay = screen.getPrimaryDisplay();
  const width = Math.max(1280, Math.floor(primaryDisplay.size.width));
  const height = Math.max(720, Math.floor(primaryDisplay.size.height));

  configureVideo(NodeObs, width, height);

  const sourceType = chooseScreenCaptureType(InputFactory);
  const scene = SceneFactory.create(`Screen Virtual Camera ${Date.now()}`);
  const source = createScreenSource(InputFactory, sourceType);
  const item = scene.add(source);

  item.position = { x: 0, y: 0 };
  item.scale = { x: 1, y: 1 };
  Global.setOutputSource(1, scene);

  try {
    const installed = callFirst(NodeObs, ['OBS_service_isVirtualCamPluginInstalled']);
    if (!installed) {
      callFirst(NodeObs, ['OBS_service_installVirtualCamPlugin', 'OBS_service_installVirtualWebcamPlugin']);
    }
  } catch (error) {
    console.warn('Virtual camera plugin install check failed:', error);
  }

  callFirst(NodeObs, ['OBS_service_createVirtualCam', 'OBS_service_createVirtualWebcam'], 'electron-news-v1-virtual-camera');
  callFirst(NodeObs, ['OBS_service_startVirtualCam', 'OBS_service_startVirtualWebcam']);

  obsRuntime.virtualCamActive = true;
  obsRuntime.scene = scene;
  obsRuntime.source = source;
  obsRuntime.sourceType = sourceType;
  obsRuntime.canvas = { width, height };

  return { code: 0, msg: 'Recording mode started', data: getVirtualCameraStatus() };
}

async function stopScreenVirtualCamera() {
  if (!obsRuntime.initialized) {
    return { code: 0, msg: 'OBS has not started yet', data: getVirtualCameraStatus() };
  }

  const obs = loadOBS();
  const { NodeObs } = obs;

  if (obsRuntime.virtualCamActive) {
    callFirst(NodeObs, ['OBS_service_stopVirtualCam', 'OBS_service_stopVirtualWebcam']);
    obsRuntime.virtualCamActive = false;
  }

  try {
    if (typeof NodeObs.OBS_service_removeCallback === 'function') {
      NodeObs.OBS_service_removeCallback();
    }
  } catch (error) {
    console.warn('OBS remove callback failed:', error);
  }

  try {
    if (NodeObs.IPC && typeof NodeObs.IPC.disconnect === 'function') {
      NodeObs.IPC.disconnect();
    }
  } catch (error) {
    console.warn('OBS IPC disconnect failed:', error);
  }

  obsRuntime = createEmptyOBSRuntime();
  return { code: 0, msg: 'Recording mode stopped', data: getVirtualCameraStatus() };
}

function getVirtualCameraStatus() {
  return {
    initialized: obsRuntime.initialized,
    virtualCamActive: obsRuntime.virtualCamActive,
    sourceType: obsRuntime.sourceType,
    canvas: obsRuntime.canvas,
    previewActive: false,
  };
}
