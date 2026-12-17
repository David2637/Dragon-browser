const {contextBridge,ipcRenderer}=require("electron");

contextBridge.exposeInMainWorld("dragon",{
  uninstall:()=>ipcRenderer.invoke("dragon:uninstall")
});
