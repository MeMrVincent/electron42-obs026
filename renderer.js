const startButton = document.getElementById('start-record-btn');
const stopButton = document.getElementById('stop-record-btn');
const statusText = document.getElementById('status-text');
const systemText = document.getElementById('system-text');
const recordingStatusText = document.getElementById('recording-status-text');
const previewVideo = document.getElementById('preview-video');

let starting = false;
let stopping = false;
let previewStream = null;

init();

async function init() {
  const info = await window.screenVirtualCamera.getSystemInfo();
  systemText.textContent = [
    `Electron ${info.electronVersion}`,
    `Chromium ${info.chromeVersion}`,
    `Node ${info.nodeVersion}`,
    `OBS Node ${info.obsNodeVersion}`,
  ].join(' / ');

  renderStatus(await window.screenVirtualCamera.getStatus());
}

startButton.addEventListener('click', async () => {
  if (starting) return;

  starting = true;
  startButton.disabled = true;
  statusText.textContent = 'Entering recording mode...';

  const result = await window.screenVirtualCamera.start();
  if (result.code === 0) {
    setMode('recording');
    renderStatus(result.data);
    // Start desktop preview. The main process will auto-select screen via setDisplayMediaRequestHandler
    await startDesktopPreview();
  } else {
    statusText.textContent = result.msg || 'Failed to start recording';
  }

  startButton.disabled = false;
  starting = false;
});

stopButton.addEventListener('click', async () => {
  if (stopping) return;

  stopping = true;
  stopButton.disabled = true;
  stopButton.textContent = 'Stopping...';

  stopDesktopPreview();

  const result = await window.screenVirtualCamera.stop();
  setMode('home');
  renderStatus(result.data);

  stopButton.textContent = 'Stop Recording';
  stopButton.disabled = false;
  stopping = false;
});

function setMode(mode) {
  document.body.dataset.mode = mode;
}

function renderStatus(status) {
  if (status && status.virtualCamActive) {
    const label = `Recording: ${status.sourceType || 'screen'} -> OBS Virtual Camera`;
    statusText.textContent = label;
    if (recordingStatusText) recordingStatusText.textContent = label;
    return;
  }

  statusText.textContent = 'Recording mode is idle';
}

// Use modern getDisplayMedia() API
// Main process automatically selects the screen via setDisplayMediaRequestHandler without prompt
async function startDesktopPreview() {
  try {
    console.log('[preview] Calling getDisplayMedia...');
    previewStream = await navigator.mediaDevices.getDisplayMedia({
      video: {
        frameRate: { ideal: 30, max: 30 },
        width: { ideal: 1920 },
        height: { ideal: 1080 },
      },
      audio: false,
    });

    previewVideo.srcObject = previewStream;
    console.log('[preview] srcObject assigned, calling play()...');

    await previewVideo.play();
    console.log('[preview] play() succeeded — preview is live');

    // If the user stops sharing at the system level, stop recording synchronously
    previewStream.getVideoTracks()[0]?.addEventListener('ended', () => {
      console.log('[preview] stream ended by system');
      stopDesktopPreview();
    });
  } catch (error) {
    console.error('[preview] getDisplayMedia failed:', error.name, error.message);
    if (recordingStatusText) {
      recordingStatusText.textContent = `Preview failed: ${error.name} — ${error.message}`;
    }
  }
}

// Stop and release preview stream
function stopDesktopPreview() {
  if (previewStream) {
    previewStream.getTracks().forEach(track => track.stop());
    previewStream = null;
  }
  if (previewVideo) {
    previewVideo.srcObject = null;
  }
}
