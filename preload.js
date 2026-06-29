const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('screenVirtualCamera', {
  getSystemInfo: () => ipcRenderer.invoke('get-system-info'),
  start: () => ipcRenderer.invoke('start-screen-virtual-camera'),
  stop: () => ipcRenderer.invoke('stop-screen-virtual-camera'),
  getStatus: () => ipcRenderer.invoke('get-screen-virtual-camera-status'),
});
