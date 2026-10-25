const { app, BrowserWindow, shell } = require('electron');
const URL_HOME = 'https://isarorostudio.com';
function createWindow() {
 const window = new BrowserWindow({width:1280,height:860,minWidth:360,minHeight:600,title:'IsaHaven',webPreferences:{contextIsolation:true,nodeIntegration:false,sandbox:true}});
 window.setMenuBarVisibility(false);
 window.webContents.setWindowOpenHandler(({url}) => { if (/^https?:\/\//.test(url)) shell.openExternal(url); return {action:'deny'}; });
 window.webContents.on('will-navigate',(event,url)=>{if(new URL(url).origin!==URL_HOME){event.preventDefault();if(/^https?:\/\//.test(url))shell.openExternal(url);}});
 window.loadURL(URL_HOME);
}
app.whenReady().then(createWindow);
app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit();});
app.on('activate',()=>{if(BrowserWindow.getAllWindows().length===0)createWindow();});
