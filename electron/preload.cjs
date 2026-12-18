const {contextBridge,ipcRenderer}=require("electron");

contextBridge.exposeInMainWorld("dragon",{
  platform:process.platform,
  getVersion:()=>ipcRenderer.invoke("dragon:app-version"),
  uninstall:()=>ipcRenderer.invoke("dragon:uninstall"),
  checkForUpdates:()=>ipcRenderer.invoke("dragon:updates:check"),
  onUpdateStatus:callback=>{const listener=(_event,status)=>callback(status);ipcRenderer.on("dragon:updates:status",listener);return ()=>ipcRenderer.removeListener("dragon:updates:status",listener)},
  getDownloads:()=>ipcRenderer.invoke("dragon:downloads:list"),
  getExtensions:()=>ipcRenderer.invoke("dragon:extensions:list"),
  addExtension:()=>ipcRenderer.invoke("dragon:extensions:add"),
  removeExtension:id=>ipcRenderer.invoke("dragon:extensions:remove",id),
  openDownload:id=>ipcRenderer.invoke("dragon:downloads:open",id),
  showDownload:id=>ipcRenderer.invoke("dragon:downloads:show",id),
  cancelDownload:id=>ipcRenderer.invoke("dragon:downloads:cancel",id),
  onDownloadsUpdated:callback=>{const listener=(_event,items)=>callback(items);ipcRenderer.on("dragon:downloads-updated",listener);return ()=>ipcRenderer.removeListener("dragon:downloads-updated",listener)}
});
