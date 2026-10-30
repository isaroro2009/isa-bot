const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('isaComputer', Object.freeze({
  version: 2,
  chooseFolder: (projectId) => ipcRenderer.invoke('isa:folder', projectId),
  list: (grant, relative) => ipcRenderer.invoke('isa:list', grant, relative),
  read: (grant, relative) => ipcRenderer.invoke('isa:read', grant, relative),
  write: (grant, relative, text, expected) => ipcRenderer.invoke('isa:write', grant, relative, text, expected),
  mkdir: (grant, relative) => ipcRenderer.invoke('isa:mkdir', grant, relative),
  rename: (grant, from, to) => ipcRenderer.invoke('isa:rename', grant, from, to),
  trash: (grant, relative) => ipcRenderer.invoke('isa:trash', grant, relative),
  revoke: (grant) => ipcRenderer.invoke('isa:revoke', grant),
  revokeAll: () => ipcRenderer.invoke('isa:revoke-all'),
  openApp: () => ipcRenderer.invoke('isa:open-app'),
  beginControl: () => ipcRenderer.invoke('isa:begin-control'),
  capture: (session) => ipcRenderer.invoke('isa:capture', session),
  act: (session, action) => ipcRenderer.invoke('isa:act', session, action),
  stop: () => ipcRenderer.invoke('isa:stop'),
}));