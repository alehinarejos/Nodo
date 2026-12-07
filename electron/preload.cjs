const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('alifeNative', {
  isElectron: true,
  platform: process.platform,
  readState: () => ipcRenderer.invoke('alife:read-state'),
  writeState: (state) => ipcRenderer.invoke('alife:write-state', state),
  openExternal: (url) => ipcRenderer.invoke('alife:open-external', url),
  otaInfo: () => ipcRenderer.invoke('alife:ota-info'),
  otaInstall: (params) => ipcRenderer.invoke('alife:ota-install', params),
  otaReset: () => ipcRenderer.invoke('alife:ota-reset'),
  googleGetCachedToken: (params) =>
    ipcRenderer.invoke('alife:google-get-cached-token', params),
  googleLogin: (params) => ipcRenderer.invoke('alife:google-login', params),
  googleLogout: () => ipcRenderer.invoke('alife:google-logout')
});
