'use strict';
/* Olha a Água! no computador: janela em tela cheia, jogo guardado em arquivo e, com a Steam aberta, conquistas e online (steam.js).
   O jogo em si é a pasta jogo/, igual à versão do navegador. */
const { app, BrowserWindow, ipcMain, shell } = require('electron'), fs = require('fs'), path = require('path');
app.commandLine.appendSwitch('ignore-gpu-blocklist'); app.commandLine.appendSwitch('force_high_performance_gpu'); app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
if (!app.requestSingleInstanceLock()) app.quit();
const DEMO = process.argv.includes('--demo') || fs.existsSync(path.join(__dirname, 'demo.txt'));
const pasta = () => app.getPath('userData'), arq = () => path.join(pasta(), DEMO ? 'salvo-demo.json' : 'salvo.json');
let jan = null, steam = null;

const ler = () => { for (const f of [arq(), arq() + '.bak']) try { const t = fs.readFileSync(f, 'utf8'); JSON.parse(t); return t; } catch (e) {} return ''; };
/* escreve ao lado e troca, para uma queda de luz não estragar o arquivo; a versão anterior fica em .bak */
const salvar = t => { try { JSON.parse(t); fs.mkdirSync(pasta(), { recursive: true }); fs.writeFileSync(arq() + '.novo', t); if (fs.existsSync(arq())) fs.copyFileSync(arq(), arq() + '.bak'); fs.renameSync(arq() + '.novo', arq()); } catch (e) { console.error('salvar', e.message); } };
ipcMain.on('ler', e => { e.returnValue = ler(); }); ipcMain.on('salvar', (e, t) => { salvar(String(t)); e.returnValue = 1; }); ipcMain.on('tela', (e, cheia) => jan && jan.setFullScreen(!!cheia)); ipcMain.on('fechar', () => app.quit());
ipcMain.on('conquista', (e, id) => { if (steam && /^[a-z0-9_]+$/.test(id)) steam.conquista(id); });

function abrir() {
  let cheia = true; try { cheia = JSON.parse(ler()).cheia !== false; } catch (e) {}
  jan = new BrowserWindow({ width: 1280, height: 720, minWidth: 960, minHeight: 540, fullscreen: cheia && !process.env.TESTE, backgroundColor: '#05060b', title: 'Olha a Água!', autoHideMenuBar: true, icon: path.join(__dirname, 'icone.png'), webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false, additionalArguments: DEMO ? ['--demo-agua'] : [] } });
  jan.removeMenu(); jan.loadFile(path.join(__dirname, 'jogo', 'index.html'));
  jan.webContents.setWindowOpenHandler(({ url }) => { if (/^https:/.test(url)) shell.openExternal(url); return { action: 'deny' }; }); jan.webContents.on('will-navigate', e => e.preventDefault());
  jan.webContents.on('before-input-event', (e, i) => { if (i.type === 'keyDown' && i.key === 'F11') { jan.setFullScreen(!jan.isFullScreen()); e.preventDefault(); } });
  if (process.env.TESTE) require(path.resolve(process.env.TESTE))(jan, app);
}
app.whenReady().then(() => { steam = require('./steam.js').ligarSteam({ app, ipcMain, janela: () => jan, versao: app.getVersion() }); if (steam.reiniciar) return app.quit(); abrir(); }); app.on('second-instance', (e, argv) => { if (steam && steam.segunda) steam.segunda(argv); if (jan) { if (jan.isMinimized()) jan.restore(); jan.focus(); } }); app.on('window-all-closed', () => app.quit());
let indo = false; app.on('before-quit', e => { if (indo || !steam || !steam.tem) return; e.preventDefault(); indo = true; steam.fechar().finally(() => app.quit()); });
