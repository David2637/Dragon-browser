const {contextBridge,ipcRenderer}=require("electron");

contextBridge.exposeInMainWorld("dragon",{
  platform:process.platform,
  uninstall:()=>ipcRenderer.invoke("dragon:uninstall")
});
