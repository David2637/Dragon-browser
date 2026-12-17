const {app,BrowserWindow,session,ipcMain}=require("electron");
const path=require("node:path");
const fs=require("node:fs");
const {spawn}=require("node:child_process");

function createWindow(){
  const win=new BrowserWindow({
    width:1440,height:900,minWidth:850,minHeight:600,
    backgroundColor:"#09090d",title:"Dragon Browser",autoHideMenuBar:true,
    webPreferences:{
      preload:path.join(__dirname,"preload.cjs"),
      contextIsolation:true,nodeIntegration:false,sandbox:true,webviewTag:true
    }
  });
  win.loadFile(path.join(__dirname,"../index.html"));
}

ipcMain.handle("dragon:uninstall",()=>{
  if(process.platform!=="win32") return {ok:false,error:"The in-app uninstaller is available on Windows only."};
  const uninstaller=path.join(path.dirname(process.execPath),"Uninstall Dragon Browser.exe");
  if(!fs.existsSync(uninstaller)) return {ok:false,error:"The uninstaller could not be found. Please uninstall Dragon Browser from Windows Settings instead."};
  return new Promise(resolve=>{
    const child=spawn(uninstaller,[],{detached:true,stdio:"ignore",windowsHide:true});
    child.once("error",()=>resolve({ok:false,error:"Windows could not start the uninstaller. Please use Windows Settings instead."}));
    child.once("spawn",()=>{child.unref();app.quit();resolve({ok:true});});
  });
});

app.whenReady().then(()=>{
  session.defaultSession.setPermissionRequestHandler((_wc,permission,callback)=>callback(["fullscreen","media","geolocation","notifications"].includes(permission)));
  createWindow();
  app.on("activate",()=>{if(BrowserWindow.getAllWindows().length===0)createWindow()});
});
app.on("window-all-closed",()=>{if(process.platform!=="darwin")app.quit()});
