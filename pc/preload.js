'use strict';
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('NATIVO', { ler: () => ipcRenderer.sendSync('ler'), salvar: t => { ipcRenderer.sendSync('salvar', t); }, tela: c => ipcRenderer.send('tela', c), fechar: () => ipcRenderer.send('fechar'), conquista: id => ipcRenderer.send('conquista', id),
  steam: { pede: (f, a, b) => ipcRenderer.invoke('steam', f, a, b), manda: (texto, garantido) => ipcRenderer.send('steam-manda', texto, garantido), ouvir: fn => { ipcRenderer.on('steam', (e, x) => fn(x)); } } });
if (process.argv.includes('--demo-agua')) contextBridge.exposeInMainWorld('SO_DEMO', true);
