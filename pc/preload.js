'use strict';
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('NATIVO', { ler: () => ipcRenderer.sendSync('ler'), salvar: t => { ipcRenderer.sendSync('salvar', t); }, tela: c => ipcRenderer.send('tela', c), fechar: () => ipcRenderer.send('fechar'), conquista: id => ipcRenderer.send('conquista', id) });
if (process.argv.includes('--demo-agua')) contextBridge.exposeInMainWorld('DEMO', true);
