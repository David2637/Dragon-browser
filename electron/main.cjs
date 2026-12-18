const {app,BrowserWindow,session,ipcMain,dialog,Menu}=require("electron");
const {autoUpdater}=require("electron-updater");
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


const UPDATE_REMINDER_MS=24*60*60*1000;
const updatePrefsPath=()=>path.join(app.getPath("userData"),"update-prefs.json");
let availableUpdate=null;
let updatePromptOpen=false;
let updateReminderTimer=null;
let mainWindow=null;
ipcMain.handle("dragon:app-version",()=>app.getVersion());
const downloadItems=new Map();
let downloads=[];
const downloadsFile=()=>path.join(app.getPath("userData"),"downloads.json");
function saveDownloads(){try{fs.writeFileSync(downloadsFile(),JSON.stringify(downloads.slice(0,200),null,2));}catch(_){}}
function publishDownloads(){if(mainWindow&&!mainWindow.isDestroyed())mainWindow.webContents.send("dragon:downloads-updated",downloads);}
function setupDownloads(){
  try{downloads=JSON.parse(fs.readFileSync(downloadsFile(),"utf8"))||[];}catch(_){downloads=[];}
  session.defaultSession.on("will-download",(_event,item)=>{
    const id=String(Date.now())+"-"+Math.random().toString(36).slice(2,8);
    const folder=app.getPath("downloads");
    const original=item.getFilename().replace(/[\\/:*?\"<>|]/g,"_");
    let filename=original||"download";let target=path.join(folder,filename);let n=1;
    while(fs.existsSync(target)){const ext=path.extname(original);const base=path.basename(original,ext);filename=base+" ("+(n++)+")"+ext;target=path.join(folder,filename);}
    item.setSavePath(target);
    const record={id,filename,url:item.getURL(),path:target,state:"downloading",received:0,total:item.getTotalBytes(),startedAt:Date.now()};
    downloads.unshift(record);downloads=downloads.slice(0,200);downloadItems.set(id,item);saveDownloads();publishDownloads();
    item.on("updated",(_event,state)=>{record.received=item.getReceivedBytes();record.total=item.getTotalBytes();if(state==="interrupted")record.state="interrupted";publishDownloads();});
    item.once("done",(_event,state)=>{record.received=item.getReceivedBytes();record.total=item.getTotalBytes();record.state=state==="completed"?"completed":state==="cancelled"?"cancelled":"interrupted";record.finishedAt=Date.now();downloadItems.delete(id);saveDownloads();publishDownloads();});
  });
}
ipcMain.handle("dragon:downloads:list",()=>downloads);
ipcMain.handle("dragon:downloads:open",async(_event,id)=>{const d=downloads.find(x=>x.id===id&&x.state==="completed");if(!d||!fs.existsSync(d.path))return {ok:false,error:"That downloaded file could not be found."};const error=await shell.openPath(d.path);return error?{ok:false,error}:{ok:true};});
ipcMain.handle("dragon:downloads:show",(_event,id)=>{const d=downloads.find(x=>x.id===id);if(!d||!fs.existsSync(d.path))return {ok:false,error:"That downloaded file could not be found."};shell.showItemInFolder(d.path);return {ok:true};});
ipcMain.handle("dragon:downloads:cancel",(_event,id)=>{const item=downloadItems.get(id);if(!item)return {ok:false,error:"This download is no longer active."};item.cancel();return {ok:true};});

const extensionsFile=()=>path.join(app.getPath("userData"),"extensions.json");
let installedExtensions=[];
function saveExtensions(){try{fs.writeFileSync(extensionsFile(),JSON.stringify(installedExtensions,null,2));}catch(_){}}
function readExtensions(){try{const value=JSON.parse(fs.readFileSync(extensionsFile(),"utf8"));return Array.isArray(value)?value:[];}catch(_){return [];}}
function readExtensionManifest(folder){
  const manifestPath=path.join(folder,"manifest.json");
  if(!fs.existsSync(manifestPath))throw new Error("Choose an unpacked extension folder containing manifest.json.");
  const manifest=JSON.parse(fs.readFileSync(manifestPath,"utf8"));
  if(![2,3].includes(manifest.manifest_version)||!manifest.name||!manifest.version)throw new Error("This extension has an invalid or unsupported manifest.");
  return manifest;
}
async function loadSavedExtensions(){
  installedExtensions=[];
  for(const saved of readExtensions()){
    try{
      const manifest=readExtensionManifest(saved.path);
      const loaded=await session.defaultSession.extensions.loadExtension(saved.path);
      installedExtensions.push({id:loaded.id,name:manifest.name,version:manifest.version,path:saved.path});
    }catch(error){console.warn("Could not load Dragon extension:",error?.message||error);}
  }
  saveExtensions();
}
ipcMain.handle("dragon:extensions:list",()=>installedExtensions.map(({id,name,version})=>({id,name,version})));
ipcMain.handle("dragon:extensions:add",async()=>{
  const choice=await dialog.showOpenDialog(mainWindow,{title:"Choose an unpacked browser extension folder",properties:["openDirectory"]});
  if(choice.canceled||!choice.filePaths?.[0])return {ok:false,cancelled:true};
  const folder=path.resolve(choice.filePaths[0]);
  try{
    const manifest=readExtensionManifest(folder);
    if(installedExtensions.some(item=>item.path===folder))return {ok:false,error:"That extension is already installed."};
    const loaded=await session.defaultSession.extensions.loadExtension(folder);
    installedExtensions.push({id:loaded.id,name:manifest.name,version:manifest.version,path:folder});
    saveExtensions();
    return {ok:true,extensions:installedExtensions.map(({id,name,version})=>({id,name,version}))};
  }catch(error){return {ok:false,error:error?.message||"Could not install this extension."};}
});
ipcMain.handle("dragon:extensions:remove",(_event,id)=>{
  const item=installedExtensions.find(extension=>extension.id===id);
  if(!item)return {ok:false,error:"That extension is not installed."};
  try{session.defaultSession.extensions.removeExtension(id);}catch(error){return {ok:false,error:error?.message||"Could not disable this extension."};}
  installedExtensions=installedExtensions.filter(extension=>extension.id!==id);
  saveExtensions();
  return {ok:true,extensions:installedExtensions.map(({id,name,version})=>({id,name,version}))};
});


function readUpdatePrefs(){
  try{return JSON.parse(fs.readFileSync(updatePrefsPath(),"utf8"))||{};}catch(_){return {};}
}
function writeUpdatePrefs(prefs){
  try{fs.mkdirSync(path.dirname(updatePrefsPath()),{recursive:true});fs.writeFileSync(updatePrefsPath(),JSON.stringify(prefs));}catch(_){}
}
function scheduleUpdateReminder(){
  if(updateReminderTimer)clearTimeout(updateReminderTimer);
  const remindAt=Number(readUpdatePrefs().remindAt||0);
  if(!remindAt)return;
  const delay=Math.max(1000,remindAt-Date.now());
  updateReminderTimer=setTimeout(()=>{if(availableUpdate)promptForUpdate(availableUpdate);else checkForUpdates();},delay);
}
let updateWindow=null;
function showUpdateWindow(state,info={}){
  if(!app.isReady())return;
  if(updateWindow&&!updateWindow.isDestroyed()){
    updateWindow.webContents.send("dragon:update-window:state",{state,version:info.version||availableUpdate?.version||"",progress:info});
    updateWindow.show();updateWindow.focus();return;
  }
  updateWindow=new BrowserWindow({width:540,height:500,minWidth:500,minHeight:460,resizable:false,frame:false,backgroundColor:"#0b090d",parent:mainWindow&&!mainWindow.isDestroyed()?mainWindow:undefined,modal:false,show:false,webPreferences:{preload:path.join(__dirname,"update-preload.cjs"),contextIsolation:true,nodeIntegration:false,sandbox:true}});
  updateWindow.loadFile(path.join(__dirname,"update.html"));
  updateWindow.once("ready-to-show",()=>{if(!updateWindow.isDestroyed()){updateWindow.show();updateWindow.webContents.send("dragon:update-window:state",{state,version:info.version||availableUpdate?.version||"",progress:info});}});
  updateWindow.on("closed",()=>{updateWindow=null;updatePromptOpen=false;});
}
async function promptForUpdate(info){
  if(!info||!app.isReady())return;
  const remindAt=Number(readUpdatePrefs().remindAt||0);
  if(remindAt>Date.now()){scheduleUpdateReminder();return;}
  updatePromptOpen=true;
  showUpdateWindow("available",info);
}
function publishUpdateStatus(status){
  if(mainWindow&&!mainWindow.isDestroyed())mainWindow.webContents.send("dragon:updates:status",status);
  if(updateWindow&&!updateWindow.isDestroyed())updateWindow.webContents.send("dragon:update-window:state",status);
}
ipcMain.on("dragon:update-window:download",()=>{
  writeUpdatePrefs({remindAt:0});if(updateReminderTimer)clearTimeout(updateReminderTimer);
  showUpdateWindow("downloading",{version:availableUpdate?.version});
  autoUpdater.downloadUpdate().catch(error=>{const message=error?.message||"The update download failed.";showUpdateWindow("error",{version:availableUpdate?.version,message});});
});
ipcMain.on("dragon:update-window:later",()=>{
  writeUpdatePrefs({remindAt:Date.now()+UPDATE_REMINDER_MS});scheduleUpdateReminder();
  if(updateWindow&&!updateWindow.isDestroyed())updateWindow.close();
});
ipcMain.on("dragon:update-window:restart",()=>{
  if(updateWindow&&!updateWindow.isDestroyed())updateWindow.close();
  autoUpdater.quitAndInstall();
});
ipcMain.on("dragon:update-window:restart-later",()=>{if(updateWindow&&!updateWindow.isDestroyed())updateWindow.close();});
async function checkForUpdates(){
  if(!app.isPackaged)return {ok:false,error:"Update checks are only available in the installed version of Dragon Browser."};
  if(process.platform==="linux"&&!process.env.APPIMAGE)return {ok:false,error:"Automatic update checks are not supported by this Linux package."};
  publishUpdateStatus({state:"checking"});
  try{await autoUpdater.checkForUpdates();return {ok:true};}
  catch(error){const message=error?.message||"The update check failed.";publishUpdateStatus({state:"error",message});return {ok:false,error:message};}
}
ipcMain.handle("dragon:updates:check",()=>checkForUpdates());
autoUpdater.autoDownload=false;
autoUpdater.autoInstallOnAppQuit=true;
autoUpdater.on("update-available",info=>{availableUpdate=info;publishUpdateStatus({state:"available",version:info.version});promptForUpdate(info);});
autoUpdater.on("update-not-available",()=>{availableUpdate=null;publishUpdateStatus({state:"latest"});});
autoUpdater.on("download-progress",progress=>{
  publishUpdateStatus({state:"downloading",percent:progress.percent||0,bytesPerSecond:progress.bytesPerSecond||0,transferred:progress.transferred||0,total:progress.total||0});
});
autoUpdater.on("update-downloaded",info=>{
  availableUpdate=info;
  showUpdateWindow("downloaded",info);
  publishUpdateStatus({state:"downloaded",version:info.version});
});
autoUpdater.on("error",error=>{console.error("Dragon Browser updater:",error?.message||error);publishUpdateStatus({state:"error",message:error?.message||"The update check failed."});});


function installWebContextMenus(){
  app.on("web-contents-created",(_event,contents)=>{
    const isPage=contents.getType()==="webview";
    contents.on("context-menu",(event,params)=>{
      event.preventDefault();
      const template=[];
      const add=(label,click,enabled=true)=>template.push({label,click,enabled});
      if(!isPage){
        if(params.isEditable){
          add("Undo",()=>contents.undo(),params.editFlags?.canUndo);
          add("Redo",()=>contents.redo(),params.editFlags?.canRedo);
          template.push({type:"separator"});
          add("Cut",()=>contents.cut(),params.editFlags?.canCut);
          add("Copy",()=>contents.copy(),params.editFlags?.canCopy);
          add("Paste",()=>contents.paste(),params.editFlags?.canPaste);
          add("Select all",()=>contents.selectAll());
        } else if(params.selectionText) add("Copy",()=>contents.copy());
        if(!template.length)return;
        Menu.buildFromTemplate(template).popup({window:mainWindow&&!mainWindow.isDestroyed()?mainWindow:undefined});
        return;
      }
      if(params.linkURL){
        add("Open link",()=>shell.openExternal(params.linkURL));
        add("Copy link address",()=>require("electron").clipboard.writeText(params.linkURL));
        add("Save link as…",()=>contents.downloadURL(params.linkURL));
        template.push({type:"separator"});
      }
      if(params.srcURL&&(params.mediaType==="image"||params.mediaType==="canvas")){
        add("Save image as…",()=>contents.downloadURL(params.srcURL));
        add("Copy image address",()=>require("electron").clipboard.writeText(params.srcURL));
        template.push({type:"separator"});
      }
      if(params.isEditable){
        add("Undo",()=>contents.undo(),params.editFlags?.canUndo);
        add("Redo",()=>contents.redo(),params.editFlags?.canRedo);
        template.push({type:"separator"});
        add("Cut",()=>contents.cut(),params.editFlags?.canCut);
        add("Copy",()=>contents.copy(),params.editFlags?.canCopy);
        add("Paste",()=>contents.paste(),params.editFlags?.canPaste);
        add("Select all",()=>contents.selectAll());
      }else if(params.selectionText){
        add("Copy",()=>contents.copy());
        add("Search Google for “"+params.selectionText.slice(0,55)+"”",()=>contents.loadURL("https://www.google.com/search?q="+encodeURIComponent(params.selectionText)));
      }
      if(params.mediaType==="video"||params.mediaType==="audio"){
        if(template.length)template.push({type:"separator"});
        add("Save media as…",()=>contents.downloadURL(params.srcURL),!!params.srcURL);
      }
      if(template.length)template.push({type:"separator"});
      add("Back",()=>contents.goBack(),contents.canGoBack());
      add("Forward",()=>contents.goForward(),contents.canGoForward());
      add("Reload",()=>contents.reload());
      const menu=Menu.buildFromTemplate(template);
      menu.popup({window:mainWindow&&!mainWindow.isDestroyed()?mainWindow:undefined});
    });
  });
}

function createWindow(){
  const splash=createSplash();
  const appIcon=path.join(__dirname,"../assets/dragon.ico");
  const win=new BrowserWindow({
    width:1440,height:900,minWidth:850,minHeight:600,
    backgroundColor:"#09090d",title:"Dragon Browser",autoHideMenuBar:true,show:false,
    ...(process.platform==="win32"&&fs.existsSync(appIcon)?{icon:appIcon}:{}),
    webPreferences:{
      preload:path.join(__dirname,"preload.cjs"),
      contextIsolation:true,nodeIntegration:false,sandbox:true,webviewTag:true
    }
  });
  mainWindow=win;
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

app.whenReady().then(async()=>{
  session.defaultSession.setPermissionRequestHandler((_wc,permission,callback)=>callback(["fullscreen","media","geolocation","notifications"].includes(permission)));
  installWebContextMenus();
  await loadSavedExtensions();
  createWindow();
  setupDownloads();
  setTimeout(()=>{checkForUpdates();scheduleUpdateReminder();},20000);
  setInterval(checkForUpdates,6*60*60*1000);
  app.on("activate",()=>{if(BrowserWindow.getAllWindows().length===0)createWindow()});
});
app.on("window-all-closed",()=>{if(process.platform!=="darwin")app.quit()});
