const { app, BrowserWindow, shell, ipcMain, dialog, desktopCapturer, screen, globalShortcut } = require('electron');
const path = require('node:path');
const fs = require('node:fs/promises');
const { randomUUID } = require('node:crypto');
const { resolveSafe, listFiles, readText, writeText } = require('./files.cjs');
const { validateAction } = require('./control.cjs');
const URL_HOME = 'https://isarorostudio.com';
let mainWindow;
const grants = new Map();
let control = null;
let nut;
let desktopBusy = false;
async function onDesktop(token, fn) {
 if (desktopBusy) throw new Error('Hay otra acción en curso');
 desktopBusy = true;
 try {
  active(token);
  mainWindow.hide();
  await new Promise(resolve => setTimeout(resolve, 700));
  active(token);
  return await fn();
 } finally {desktopBusy = false; if(mainWindow && !mainWindow.isDestroyed()) mainWindow.show();}
}
function authorized(event) {
 if (!mainWindow || event.sender !== mainWindow.webContents || event.senderFrame !== mainWindow.webContents.mainFrame || new URL(event.senderFrame.url).origin !== URL_HOME) throw new Error('Acceso no autorizado');
}
function folder(token) {
 const grant = grants.get(token);
 if (!grant) throw new Error('Vuelve a vincular la carpeta del proyecto');
 return grant.root;
}
async function approve(message) {
 const result = await dialog.showMessageBox(mainWindow, {type:'question',title:'Permiso de IsaBot',message,buttons:['Cancelar','Permitir'],defaultId:0,cancelId:0});
 if (result.response !== 1) throw new Error('Acción cancelada');
}
function active(token) {
 if (!control || control.id !== token || Date.now() > control.expires || control.count >= 24) throw new Error('Control detenido o vencido');
 return control;
}
function stop() { control = null; }
async function engine() {
 if (!nut) { nut = require('@nut-tree-fork/nut-js'); nut.keyboard.config.autoDelayMs = 30; }
 return nut;
}
ipcMain.handle('isa:folder', async (e, projectId) => {
 authorized(e);
 if (typeof projectId !== 'string' || projectId.length > 100) throw new Error('Proyecto inválido');
 const picked = await dialog.showOpenDialog(mainWindow, {title:'Elegir carpeta para este proyecto',properties:['openDirectory']});
 if (picked.canceled || !picked.filePaths[0]) return null;
 const root = await fs.realpath(picked.filePaths[0]);
 const home = app.getPath('home');
 if (root === path.parse(root).root || root === home || ['.ssh','.aws','Library','Windows','System','Applications'].includes(path.basename(root))) throw new Error('Elige una carpeta de proyecto, no una carpeta del sistema');
 await approve(`Vincular «${path.basename(root)}» a este proyecto. IsaBot podrá listar y leer textos de esta carpeta; los textos elegidos para IA se compartirán con el servicio de IA. Cada modificación requiere otra aprobación.`);
 const id = randomUUID(); grants.set(id, {root, projectId});
 return {id, name:path.basename(root)};
});
ipcMain.handle('isa:list', (e, token, relative = '') => {authorized(e); return listFiles(folder(token), relative);});
ipcMain.handle('isa:read', (e, token, relative) => {authorized(e); return readText(folder(token), relative);});
ipcMain.handle('isa:write', async (e, token, relative, text, expected) => {
 authorized(e); await resolveSafe(folder(token), relative, true);
 await approve(`${expected === null ? 'Crear' : 'Editar'} «${relative}». ${expected === null ? '' : 'Se conservará una copia del original.'}`);
 await writeText(folder(token), relative, text, expected); return true;
});
ipcMain.handle('isa:mkdir', async (e, token, relative) => {authorized(e); const target = await resolveSafe(folder(token), relative, true); await approve(`Crear carpeta «${relative}»`); await resolveSafe(folder(token), relative, true); await fs.mkdir(target); return true;});
ipcMain.handle('isa:rename', async (e, token, from, to) => {
 authorized(e); await resolveSafe(folder(token), from); await resolveSafe(folder(token), to, true); await approve(`Renombrar «${from}» a «${to}»`);
 const source = await resolveSafe(folder(token), from); const target = await resolveSafe(folder(token), to, true);
 try {await fs.lstat(target); throw new Error('El destino ya existe');} catch(error) {if(error.code !== 'ENOENT') throw error;}
 await fs.rename(source, target); return true;
});
ipcMain.handle('isa:trash', async (e, token, relative) => {authorized(e); await resolveSafe(folder(token), relative); await approve(`Enviar «${relative}» a la papelera. No se eliminará permanentemente.`); await shell.trashItem(await resolveSafe(folder(token), relative)); return true;});
ipcMain.handle('isa:revoke', (e, token) => {authorized(e); grants.delete(token);});
ipcMain.handle('isa:revoke-all', (e) => {authorized(e); grants.clear(); stop();});
ipcMain.handle('isa:open-app', async e => {
 authorized(e);
 const filters = process.platform === 'win32' ? [{name:'Aplicaciones',extensions:['exe']}] : [];
 const picked = await dialog.showOpenDialog(mainWindow, {title:'Elegir aplicación para abrir',properties:['openFile'],filters});
 if (picked.canceled || !picked.filePaths[0]) return false;
 const target = picked.filePaths[0];
 if (process.platform === 'darwin' && !target.endsWith('.app')) throw new Error('Selecciona una aplicación .app');
 if (process.platform === 'win32' && !target.toLowerCase().endsWith('.exe')) throw new Error('Selecciona una aplicación .exe');
 if (process.platform === 'linux' && !(await fs.stat(target)).isFile()) throw new Error('Selecciona una aplicación');
 await approve(`Abrir la aplicación «${path.basename(target)}». No se ejecutarán comandos de terminal.`);
 const error = await shell.openPath(target); if(error) throw new Error(error); return true;
});
ipcMain.handle('isa:begin-control', async e => {
 authorized(e); stop();
 await approve('IsaBot podrá ver la pantalla y proponerte clics o escritura durante 5 minutos. Las capturas se comparten con IA. Cierra información sensible. Cada acción se confirma; Ctrl/Cmd+Shift+Esc detiene el control.');
 await engine(); control = {id:randomUUID(),expires:Date.now()+300000,count:0}; return control.id;
});
ipcMain.handle('isa:capture', async (e, token) => {
 authorized(e); active(token); await approve('Compartir una captura de la pantalla principal con IA para preparar el siguiente paso.'); active(token);
 return onDesktop(token, async () => {
 const display = screen.getPrimaryDisplay();
 const sources = await desktopCapturer.getSources({types:['screen'],thumbnailSize:{width:display.size.width,height:display.size.height}});
 const source = sources.find(s => String(s.display_id) === String(display.id));
 if (!source || source.thumbnail.isEmpty()) throw new Error('No se puede capturar la pantalla; revisa los permisos del sistema');
 const size = source.thumbnail.getSize();
 return {image:source.thumbnail.toDataURL(),width:size.width,height:size.height};
 });
});
ipcMain.handle('isa:act', async (e, token, proposal) => {
 authorized(e); active(token);
 const display = screen.getPrimaryDisplay();
 const action = validateAction(proposal, display.size.width, display.size.height);
 await approve(`Ejecutar acción: ${JSON.stringify(action)}\nRevisa la aplicación activa antes de permitirla. No autorices pagos, contraseñas ni cambios de seguridad.`);
 active(token); const n = await engine();
 return onDesktop(token, async () => {
 if (action.type === 'click' || action.type === 'double_click') {
  await n.mouse.setPosition(new n.Point(display.bounds.x + action.x, display.bounds.y + action.y)); active(token);
  if (action.type === 'click') await n.mouse.click(n.Button.LEFT); else await n.mouse.doubleClick(n.Button.LEFT);
 } else if (action.type === 'type') {for(let i=0;i<action.text.length;i+=32){active(token);await n.keyboard.type(action.text.slice(i,i+32));}} else {const key = n.Key[action.key]; if(key === undefined) throw new Error('Tecla no disponible'); await n.keyboard.pressKey(key); await n.keyboard.releaseKey(key);}
 active(token).count++; return true;
 });
});
ipcMain.handle('isa:stop', e => {authorized(e); stop();});
function createWindow() {
 const window = new BrowserWindow({width:1280,height:860,minWidth:360,minHeight:600,title:'IsaHaven',webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true}});
 mainWindow = window;
 window.webContents.on('did-start-navigation', (_event,_url,_inPlace,isMainFrame) => {if(isMainFrame) {grants.clear();stop();}});
 window.webContents.session.setPermissionRequestHandler((_contents,_permission,callback) => callback(false));
 window.on('closed', () => {grants.clear();stop();mainWindow=null;});
 window.setMenuBarVisibility(false);
 window.webContents.setWindowOpenHandler(({url}) => { if (/^https?:\/\//.test(url)) shell.openExternal(url); return {action:'deny'}; });
 window.webContents.on('will-navigate',(event,url)=>{if(new URL(url).origin!==URL_HOME){event.preventDefault();if(/^https?:\/\//.test(url))shell.openExternal(url);}});
 window.loadURL(URL_HOME);
}
app.whenReady().then(() => {createWindow(); globalShortcut.register('CommandOrControl+Shift+Escape', stop);});
app.on('will-quit', () => globalShortcut.unregisterAll());
app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit();});
app.on('activate',()=>{if(BrowserWindow.getAllWindows().length===0)createWindow();});
