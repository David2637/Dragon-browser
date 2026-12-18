const {contextBridge,ipcRenderer}=require("electron");

contextBridge.exposeInMainWorld("dragon",{
  platform:process.platform,
  uninstall:()=>ipcRenderer.invoke("dragon:uninstall"),
  getDownloads:()=>ipcRenderer.invoke("dragon:downloads:list"),
  openDownload:id=>ipcRenderer.invoke("dragon:downloads:open",id),
  showDownload:id=>ipcRenderer.invoke("dragon:downloads:show",id),
  cancelDownload:id=>ipcRenderer.invoke("dragon:downloads:cancel",id),
  onDownloadsUpdated:callback=>{const listener=(_event,items)=>callback(items);ipcRenderer.on("dragon:downloads-updated",listener);return ()=>ipcRenderer.removeListener("dragon:downloads-updated",listener)}
});
