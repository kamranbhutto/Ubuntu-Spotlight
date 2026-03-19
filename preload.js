const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
    search: (query) => ipcRenderer.invoke('search-files', query),
    open: (path) => ipcRenderer.invoke('open-file', path),
    close: () => ipcRenderer.send('close-window')
});
