const {contextBridge,ipcRenderer}=require("electron");
contextBridge.exposeInMainWorld("dragonUpdate",{
  onState:callback=>{const listener=(_event,state)=>callback(state);ipcRenderer.on("dragon:update-window:state",listener);return ()=>ipcRenderer.removeListener("dragon:update-window:state",listener)},
  download:()=>ipcRenderer.send("dragon:update-window:download"),
  later:()=>ipcRenderer.send("dragon:update-window:later"),
  restart:()=>ipcRenderer.send("dragon:update-window:restart"),
  restartLater:()=>ipcRenderer.send("dragon:update-window:restart-later")
});
