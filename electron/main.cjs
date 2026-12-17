const {app,BrowserWindow,session,ipcMain}=require("electron");
const path=require("node:path");
const fs=require("node:fs");
const {spawn}=require("node:child_process");
const {shell}=require("electron");

function createSplash(){
  const splash=new BrowserWindow({
    width:620,height:360,frame:false,resizable:false,transparent:false,
    alwaysOnTop:true,center:true,show:true,backgroundColor:"#09090d",
    webPreferences:{contextIsolation:true,nodeIntegration:false,sandbox:true}
  });
  const page=`<!doctype html><html><head><meta charset="utf-8"><style>
  *{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#09090d;color:#fff;font-family:Segoe UI,Arial,sans-serif}
  body{display:grid;place-items:center;background:radial-gradient(ellipse at 50% 48%,#321019 0%,#160d13 42%,#09090d 78%)}
  .wrap{text-align:center;animation:appear .7s ease-out both}.mark{width:92px;height:92px;margin:0 auto 23px;border-radius:26px;display:grid;place-items:center;font-size:60px;font-weight:900;color:#fff;background:linear-gradient(145deg,#ff5360,#8d101d);box-shadow:0 0 55px #f13b4b55;animation:glow 2s ease-in-out infinite alternate}
  h1{font-size:39px;letter-spacing:11px;margin:0 0 9px;font-weight:900}h1 span{color:#f13b4b}.tag{font-size:10px;letter-spacing:5px;color:#f15b68;font-weight:700}
  .track{width:190px;height:3px;margin:35px auto 0;border-radius:5px;background:#35232a;overflow:hidden}.bar{height:100%;width:35%;border-radius:5px;background:#f13b4b;animation:load 1.7s ease-in-out infinite}
  .foot{position:absolute;bottom:23px;left:0;right:0;text-align:center;color:#70636a;font-size:9px;letter-spacing:2px}
  @keyframes load{0%{transform:translateX(-110%)}100%{transform:translateX(390%)}}@keyframes glow{from{box-shadow:0 0 28px #f13b4b33}to{box-shadow:0 0 65px #f13b4b88}}@keyframes appear{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
  </style></head><body><main class="wrap"><div class="mark">D</div><h1>DR<span>A</span>GON</h1><div class="tag">BROWSE WITH FIRE.</div><div class="track"><div class="bar"></div></div></main><div class="foot">DRAGON SOFTWARE</div></body></html>`;
  splash.loadURL("data:text/html;charset=UTF-8,"+encodeURIComponent(page));
  return splash;
}

function createWindow(){
  const splash=createSplash();
  const win=new BrowserWindow({
    width:1440,height:900,minWidth:850,minHeight:600,
    backgroundColor:"#09090d",title:"Dragon Browser",autoHideMenuBar:true,show:false,
    webPreferences:{
      preload:path.join(__dirname,"preload.cjs"),
      contextIsolation:true,nodeIntegration:false,sandbox:true,webviewTag:true
    }
  });
  win.once("ready-to-show",()=>{
    if(!splash.isDestroyed())splash.close();
    win.show();
  });
  win.loadFile(path.join(__dirname,"../index.html"));
  win.on("closed",()=>{if(!splash.isDestroyed())splash.close()});
}

ipcMain.handle("dragon:uninstall",()=>{
  if(process.platform==="win32"){
    const uninstaller=path.join(path.dirname(process.execPath),"Uninstall Dragon Browser.exe");
    if(!fs.existsSync(uninstaller)) return {ok:false,error:"The uninstaller could not be found. Please uninstall Dragon Browser from Windows Settings instead."};
    return new Promise(resolve=>{
      const child=spawn(uninstaller,[],{detached:true,stdio:"ignore",windowsHide:true});
      child.once("error",()=>resolve({ok:false,error:"Windows could not start the uninstaller. Please use Windows Settings instead."}));
      child.once("spawn",()=>{child.unref();app.quit();resolve({ok:true});});
    });
  }
  if(process.platform==="linux"){
    const appImage=process.env.APPIMAGE;
    if(appImage){
      shell.openPath(path.dirname(appImage));
      return {ok:false,error:"This is the portable AppImage version. Close Dragon Browser, then delete the Dragon Browser AppImage file from the folder that has just opened. No system package will be removed."};
    }
    return new Promise(resolve=>{
      const child=spawn("pkexec",["apt-get","remove","-y","dragon-browser"],{stdio:"ignore"});
      child.once("error",()=>resolve({ok:false,error:"Could not start the Linux package remover. If you installed the .deb package, remove Dragon Browser using your Linux Software app or run: sudo apt remove dragon-browser"}));
      child.once("close",code=>{
        if(code===0){app.quit();resolve({ok:true});}
        else resolve({ok:false,error:"Uninstallation was cancelled or failed. You can remove it from your Linux Software app or run: sudo apt remove dragon-browser"}); 
      });
    });
  }
  if(process.platform==="darwin"){
    const appBundle=path.resolve(path.dirname(process.execPath),"..","..");
    if(!app.isPackaged||!appBundle.endsWith(".app")) return {ok:false,error:"To uninstall Dragon Browser during development, remove the app from your Applications folder manually."};
    return shell.trashItem(appBundle).then(()=>{app.quit();return {ok:true};}).catch(()=>({ok:false,error:"macOS could not move Dragon Browser to the Trash. Quit the browser and drag Dragon Browser.app from Applications to the Trash."}));
  }
  return {ok:false,error:"Use your operating system's software manager to uninstall Dragon Browser."};
});

app.whenReady().then(()=>{
  session.defaultSession.setPermissionRequestHandler((_wc,permission,callback)=>callback(["fullscreen","media","geolocation","notifications"].includes(permission)));
  createWindow();
  app.on("activate",()=>{if(BrowserWindow.getAllWindows().length===0)createWindow()});
});
app.on("window-all-closed",()=>{if(process.platform!=="darwin")app.quit()});
