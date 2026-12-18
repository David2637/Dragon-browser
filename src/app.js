const $=id=>document.getElementById(id);
const isElectron=/ electron\//i.test(navigator.userAgent);
const DEFAULT_MARKETPLACE_API="https://dragon-themes-api.davidmoffat305.workers.dev";
const API=(localStorage.getItem("dragon-market-api")||DEFAULT_MARKETPLACE_API).replace(/\/$/,"");
let tabs=[],activeId=null,nextId=1;
let bookmarks=JSON.parse(localStorage.getItem("dragon-bookmarks")||"[]");
let historyItems=JSON.parse(localStorage.getItem("dragon-history")||"[]");
let customSounds={},activeAudio=null;
const defaultAccessibility={fontSize:"normal",highContrast:false,reducedMotion:false,underlinedLinks:false,strongFocus:true};
let accessibility={...defaultAccessibility,...JSON.parse(localStorage.getItem("dragon-accessibility")||"{}")};
function applyAccessibility(){
 document.documentElement.style.setProperty("--access-font-size",({small:"14px",normal:"16px",large:"19px",largest:"22px"})[accessibility.fontSize]||"16px");
 document.body.classList.toggle("access-high-contrast",!!accessibility.highContrast);
 document.body.classList.toggle("access-reduced-motion",!!accessibility.reducedMotion);
 document.body.classList.toggle("access-underlined-links",!!accessibility.underlinedLinks);
 document.body.classList.toggle("access-strong-focus",!!accessibility.strongFocus);
}
function saveAccessibility(){localStorage.setItem("dragon-accessibility",JSON.stringify(accessibility));applyAccessibility()}

const SEARCH_ENGINES={
 google:"https://www.google.com/search?q=",
 bing:"https://www.bing.com/search?q=",
 duckduckgo:"https://duckduckgo.com/?q=",
 yahoo:"https://search.yahoo.com/search?p=",
 brave:"https://search.brave.com/search?q=",
 ecosia:"https://www.ecosia.org/search?q="
};
let searchEngine=localStorage.getItem("dragon-search-engine")||"google";
if(!SEARCH_ENGINES[searchEngine])searchEngine="google";
function normalise(v){v=v.trim();if(!v)return null;if(/^(https?:\/\/|file:\/\/)/i.test(v))return v;if(/^[\w.-]+\.[a-z]{2,}(:\d+)?(\/.*)?$/i.test(v))return "https://"+v;return SEARCH_ENGINES[searchEngine]+encodeURIComponent(v)}
function current(){return tabs.find(t=>t.id===activeId)}
function createTab(url=null){const t={id:nextId++,title:"New Tab",url:null,view:null};tabs.push(t);activeId=t.id;
 if(isElectron){const v=document.createElement("webview");v.setAttribute("allowpopups","");v.setAttribute("webpreferences","contextIsolation=yes,sandbox=yes,nodeIntegration=no");v.src=url||"about:blank";v.addEventListener("page-title-updated",e=>{t.title=e.title||"Page";renderTabs()});v.addEventListener("did-navigate",e=>{t.url=e.url;if(e.url!=="about:blank")saveHistory(e.url,t.title);updateAddress()});v.addEventListener("did-navigate-in-page",e=>{t.url=e.url;updateAddress()});t.view=v;$("webviewHost").append(v)}
 else if(url)window.open(url,"_blank","noopener");
 showTab(t.id);renderTabs()}
function showTab(id){activeId=id;tabs.forEach(t=>t.view&&t.view.classList.toggle("active",t.id===id));const t=current();$("startpage").classList.toggle("hidden",!!(t?.url&&t.url!=="about:blank"));$("webviewHost").classList.toggle("hidden",!isElectron||!(t?.url&&t.url!=="about:blank"));$("pagePanel").classList.add("hidden");updateAddress();renderTabs()}
function renderTabs(){$("tabs").innerHTML="";tabs.forEach(t=>{const b=document.createElement("button");b.className="tab"+(t.id===activeId?" active":"");const s=document.createElement("span");s.className="tab-title";s.textContent=t.title;const x=document.createElement("span");x.className="tab-close";x.textContent="×";x.onclick=e=>{e.stopPropagation();closeTab(t.id)};b.append(s,x);b.onclick=()=>showTab(t.id);$("tabs").append(b)})}
function closeTab(id){const i=tabs.findIndex(t=>t.id===id);if(i<0)return;tabs[i].view?.remove();tabs.splice(i,1);if(!tabs.length)createTab();else showTab(tabs[Math.max(0,i-1)].id)}
function navigate(v){const url=normalise(v);if(!url)return;const t=current();$("pagePanel").classList.add("hidden");if(isElectron&&t?.view){t.view.loadURL(url).catch(()=>{});t.url=url;$("startpage").classList.add("hidden");$("webviewHost").classList.remove("hidden")}else window.open(url,"_blank","noopener");$("address").value=url}
function updateAddress(){$("address").value=current()?.url||""}
function saveHistory(url,title){historyItems.unshift({url,title,at:new Date().toLocaleString()});historyItems=historyItems.slice(0,300);localStorage.setItem("dragon-history",JSON.stringify(historyItems))}
function showPage(name){$("startpage").classList.add("hidden");$("webviewHost").classList.add("hidden");const p=$("pagePanel");p.classList.remove("hidden");document.querySelectorAll(".side[data-page]").forEach(b=>b.classList.toggle("active",b.dataset.page===name));
 if(name==="home"){showTab(activeId);return}
 if(name==="studio")renderStudio();else if(name==="community")renderCommunity();else if(name==="bookmarks")renderList("Bookmarks",bookmarks);else if(name==="history")renderList("History",historyItems);else if(name==="downloads")renderDownloads();else if(name==="extensions")renderExtensions();else renderSettings()}
function renderList(title,data){$("pagePanel").innerHTML=`<h2>${title}</h2><p class="subtext">Saved in this browser profile.</p>`;if(!data.length)$("pagePanel").insertAdjacentHTML("beforeend","<p class='subtext'>Nothing here yet.</p>");data.forEach(x=>{const b=document.createElement("button");b.className="secondary";b.textContent=x.title||x.url;b.onclick=()=>{showTab(activeId);navigate(x.url)};$("pagePanel").append(b)})}
function readFile(file){return new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(file)})}
function loadTheme(theme){if(theme.accent)document.documentElement.style.setProperty("--accent",theme.accent);if(theme.accent2)document.documentElement.style.setProperty("--accent2",theme.accent2);if(theme.wallpaper)document.documentElement.style.setProperty("--wallpaper",`url("${theme.wallpaper}")`);localStorage.setItem("dragon-active-theme",JSON.stringify(theme));customSounds=theme.sounds||{};if(theme.music&&theme.musicEnabled===true){playAudio(theme.music,true)}else stopAudio();$("status").textContent="Theme applied: "+(theme.name||"Custom")}
function playAudio(src,loop=false){stopAudio();activeAudio=new Audio(src);activeAudio.loop=loop;activeAudio.volume=.25;activeAudio.play().catch(()=>{$("status").textContent="Audio ready — press play to start"})}
function stopAudio(){if(activeAudio){activeAudio.pause();activeAudio=null}}
function sound(event){const src=customSounds[event];if(src){const a=new Audio(src);a.volume=.45;a.play().catch(()=>{})}}
function renderStudio(){const p=$("pagePanel");p.innerHTML=`<h2>Customise Dragon</h2><p class="subtext">Create your own look and sound. Upload a wallpaper, splash screen, sound effects and background music. Your custom pack is saved on this device; export it to share.</p>
<div class="card-grid">
 <div class="card"><h3>Appearance</h3><label class="field">Accent colour<input id="accent" type="color" value="#f13b4b"></label><label class="field">Secondary colour<input id="accent2" type="color" value="#741c29"></label><label class="field">Browser background picture<input id="wallpaper" type="file" accept="image/*"></label><label class="field">Startup splash screen<input id="splash" type="file" accept="image/*"></label></div>
 <div class="card"><h3>Browser sounds</h3><label class="field">Tab opened<input id="tabSound" type="file" accept="audio/*"></label><label class="field">Tab closed<input id="closeSound" type="file" accept="audio/*"></label><label class="field">Navigation / click<input id="clickSound" type="file" accept="audio/*"></label><label class="field">Keyboard typing<input id="keySound" type="file" accept="audio/*"></label></div>
 <div class="card"><h3>Background music</h3><label class="field">Music track<input id="music" type="file" accept="audio/*"></label><p class="subtext">Music loops while the browser is open. Browser autoplay rules may require a user click first.</p><div class="actions"><button class="secondary" id="previewMusic">▶ Preview</button><button class="secondary" id="stopMusic">■ Stop</button><button class="secondary" id="removeMusic">Remove saved music</button></div></div>
</div>
<div class="card"><h3>Save and share your pack</h3><label class="field">Pack name<input id="packName" placeholder="My Dragon theme"></label><div class="actions"><button class="primary" id="applyTheme">Apply & save</button><button class="secondary" id="exportTheme">Export theme pack</button><label class="secondary">Import a pack<input id="importTheme" type="file" accept=".dragonpack,.json,application/json" hidden></label></div></div>`;
 const active=JSON.parse(localStorage.getItem("dragon-active-theme")||"{}");let musicRemoved=false;$("accent").value=active.accent||"#f13b4b";$("accent2").value=active.accent2||"#741c29";$("packName").value=active.name||"";
 $("previewMusic").onclick=async()=>{const f=$("music").files[0];if(f)playAudio(await readFile(f),true);else if(active.music)playAudio(active.music,true)};
 $("stopMusic").onclick=stopAudio;
 $("removeMusic").onclick=()=>{musicRemoved=true;stopAudio();$("music").value="";$("status").textContent="Saved background music will be removed when you apply the theme."};
 $("applyTheme").onclick=async()=>{const prev=JSON.parse(localStorage.getItem("dragon-active-theme")||"{}");const t={name:$("packName").value||"My Dragon theme",accent:$("accent").value,accent2:$("accent2").value,wallpaper:prev.wallpaper||null,splash:prev.splash||null,sounds:prev.sounds||{},music:musicRemoved?null:(prev.music||null),musicEnabled:!musicRemoved&&prev.musicEnabled===true};
  for(const [id,key] of [["wallpaper","wallpaper"],["splash","splash"],["music","music"],["tabSound","tab"],["closeSound","close"],["clickSound","click"],["keySound","key"]]){const f=$(id).files[0];if(f){const data=await readFile(f);if(["tab","close","click","key"].includes(key))t.sounds[key]=data;else{t[key]=data;if(key==="music")t.musicEnabled=true}}}
  loadTheme(t);$("status").textContent="Theme saved on this device"};
 $("exportTheme").onclick=()=>{const t=JSON.parse(localStorage.getItem("dragon-active-theme")||"{}");if(!t.name){$("status").textContent="Apply a theme before exporting";return}const blob=new Blob([JSON.stringify(t)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=t.name.replace(/[^a-z0-9-_]/gi,"-")+".dragonpack";a.click();URL.revokeObjectURL(a.href)};
 $("importTheme").onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const t=JSON.parse(await f.text());if(t.music)t.musicEnabled=true;loadTheme(t);$("status").textContent="Imported "+(t.name||"theme")}catch{$("status").textContent="That theme pack could not be read"}};
}
function renderCommunity(){const p=$("pagePanel");p.innerHTML=`<h2>Dragon Community</h2><p class="subtext">Share your creations so other Dragon users can discover and install them. Community sharing needs a hosted Dragon Marketplace server. Run the included server and enter its address below.</p>
<div class="card"><h3>Marketplace connection</h3><label class="field">Marketplace server URL<input id="marketUrl" value="${escapeHtml(localStorage.getItem("dragon-market-api")||DEFAULT_MARKETPLACE_API)}"></label><div class="actions"><button class="primary" id="connectMarket">Connect</button><button class="secondary" id="refreshMarket">Refresh packs</button></div><p class="subtext">Dragon Browser uses the shared Dragon Themes cloud marketplace by default. You can enter another compatible server address if you run your own.</p></div>
<div class="card"><h3>Publish your theme</h3><label class="field">Creator name<input id="creator" maxlength="32" placeholder="Your display name"></label><label class="field">Description<textarea id="description" maxlength="240" rows="2" placeholder="Describe your theme"></textarea></label><button class="primary" id="publishTheme">Upload current theme</button><p class="subtext">Only publish content you created or have permission to share. The server limits file size and accepts image/audio assets.</p></div>
<h3>Community packs</h3><div id="marketPacks" class="card-grid"><p class="subtext">Connect to a marketplace server to load shared packs.</p></div>`;
 $("connectMarket").onclick=()=>{localStorage.setItem("dragon-market-api",$("marketUrl").value.replace(/\/$/,""));$("status").textContent="Marketplace address saved";fetchPacks()};
 $("refreshMarket").onclick=fetchPacks;$("publishTheme").onclick=publishTheme;fetchPacks()}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
async function fetchPacks(){const box=$("marketPacks");if(!box)return;try{const r=await fetch(API+"/api/packs");if(!r.ok)throw Error();const packs=await r.json();box.innerHTML="";if(!packs.length){box.textContent="No community packs have been published yet.";return}packs.forEach(pack=>{const c=document.createElement("div");c.className="card pack-card";c.innerHTML=`<div class="preview">DRAGON</div><h3>${escapeHtml(pack.name)}</h3><small>by ${escapeHtml(pack.creator||"Dragon user")}</small><p>${escapeHtml(pack.description||"")}</p><button class="primary">Install pack</button>`;c.querySelector("button").onclick=async()=>{try{const rr=await fetch(API+"/api/packs/"+encodeURIComponent(pack.id));const t=await rr.json();loadTheme(t);$("status").textContent="Installed "+pack.name}catch{$("status").textContent="Could not install pack"}};box.append(c)})}catch{box.innerHTML="<p class='subtext'>Marketplace unavailable. Start the included server or check its URL.</p>"}}
async function publishTheme(){try{const t=JSON.parse(localStorage.getItem("dragon-active-theme")||"{}");if(!t.name)throw Error("Save a theme first in Customise.");const payload={...t,creator:$("creator").value||"Dragon user",description:$("description").value};const r=await fetch(API+"/api/packs",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});const data=await r.json();if(!r.ok)throw Error(data.error||"Upload failed");$("status").textContent="Published to the community";fetchPacks()}catch(e){$("status").textContent=e.message}}

function renderDownloads(){
 const p=$("pagePanel");p.innerHTML=`<div class="downloads-heading"><div><h2>Downloads</h2><p class="subtext">Files you download in Dragon Browser are saved to your device's Downloads folder.</p></div></div><div id="downloadsList" class="downloads-list"><p class="subtext">Loading downloads…</p></div>`;
 const list=$("downloadsList");
 const draw=items=>{if(!$("downloadsList"))return;list.innerHTML="";if(!items.length){list.innerHTML='<p class="subtext">You have not downloaded anything yet. Download a file from a website and it will appear here.</p>';return;}
 items.forEach(d=>{const card=document.createElement("div");card.className="download-item";const info=document.createElement("div");info.className="download-info";const name=document.createElement("strong");name.textContent=d.filename;const meta=document.createElement("small");meta.textContent=d.state==="downloading"?(formatBytes(d.received)+" of "+(d.total?formatBytes(d.total):"unknown size")+" · Downloading"):d.state==="completed"?"Completed":d.state==="cancelled"?"Cancelled":"Interrupted";info.append(name,meta);card.append(info);
 if(d.state==="downloading"){const progress=document.createElement("progress");progress.max=d.total||1;progress.value=d.received||0;card.append(progress);const cancel=document.createElement("button");cancel.className="secondary";cancel.textContent="Cancel";cancel.onclick=()=>window.dragon.cancelDownload(d.id);card.append(cancel);}
 else if(d.state==="completed"){const open=document.createElement("button");open.className="secondary";open.textContent="Open";open.onclick=async()=>{const r=await window.dragon.openDownload(d.id);if(!r.ok)window.alert(r.error)};const show=document.createElement("button");show.className="secondary";show.textContent="Show in folder";show.onclick=async()=>{const r=await window.dragon.showDownload(d.id);if(!r.ok)window.alert(r.error)};card.append(open,show);}
 list.append(card);});};
 window.dragon.getDownloads().then(draw);window.dragon.onDownloadsUpdated(draw);
}

const QUICK_ACCESS_KEY="dragon-quick-access";
let splitView=null,geminiView=null,splitControls=null;
function renderQuickAccess(){
 const host=$("speedDial");if(!host)return;
 host.querySelectorAll("[data-custom-shortcut]").forEach(node=>node.remove());
 const items=JSON.parse(localStorage.getItem(QUICK_ACCESS_KEY)||"[]");
 items.forEach((item,index)=>{
  const b=document.createElement("button");b.dataset.customShortcut=String(index);b.dataset.url=item.url;b.title=item.url;
  const fallback=document.createElement("b");fallback.className="custom-shortcut-mark";fallback.textContent=(item.title||"W").trim().slice(0,1).toUpperCase();
  const logo=document.createElement("img");logo.className="site-logo custom-site-logo";logo.alt="";logo.loading="lazy";logo.referrerPolicy="no-referrer";
  let fallbackUsed=false;
  logo.onerror=()=>{
   if(!fallbackUsed){
    fallbackUsed=true;
    try{const hostName=new URL(item.url).hostname;logo.src="https://www.google.com/s2/favicons?domain="+encodeURIComponent(hostName)+"&sz=128";return}catch{}
   }
   logo.remove();fallback.hidden=false;
  };
  fallback.hidden=true;
  try{const hostName=new URL(item.url).hostname;logo.src="https://icons.duckduckgo.com/ip3/"+encodeURIComponent(hostName)+".ico"}catch{fallback.hidden=false}
  const label=document.createElement("span");label.textContent=item.title||item.url;
  b.append(logo,fallback,label);b.onclick=()=>navigate(item.url);host.insertBefore(b,$("addSpeedDial"));
 });
}
function addQuickAccess(){
 if($("quickAccessDialog"))return;
 const overlay=document.createElement("div");overlay.id="quickAccessDialog";overlay.className="quick-access-dialog";
 overlay.innerHTML=`<form class="quick-access-card" role="dialog" aria-modal="true" aria-labelledby="quickAccessTitle">
  <h2 id="quickAccessTitle">Add a website</h2><p class="subtext">Create your own Quick Access shortcut.</p>
  <label class="field">Website name<input name="title" maxlength="32" placeholder="e.g. My favourite site" required></label>
  <label class="field">Website address<input name="url" type="text" placeholder="https://example.com" required></label>
  <p class="quick-access-error" aria-live="polite"></p>
  <div class="actions"><button type="button" class="secondary" data-cancel>Cancel</button><button type="submit" class="primary">Add website</button></div>
 </form>`;
 const style=document.createElement("style");style.textContent=".quick-access-dialog{position:fixed;inset:0;z-index:10000;background:#000b;display:grid;place-items:center;padding:20px}.quick-access-card{width:min(440px,100%);padding:26px;background:#17151b;border:1px solid #49313a;border-radius:18px;box-shadow:0 20px 80px #0009;color:#fff}.quick-access-card h2{margin:0 0 8px}.quick-access-card .field{display:grid;gap:8px;margin:16px 0;color:#ddd}.quick-access-card input{width:100%;padding:12px;border:1px solid #51434b;border-radius:9px;background:#0c0b10;color:#fff;font:inherit;box-sizing:border-box}.quick-access-error{min-height:18px;color:#ff7883;font-size:13px}.quick-access-card .actions{display:flex;justify-content:flex-end;gap:10px}";
 document.head.append(style);document.body.append(overlay);
 const form=overlay.querySelector("form"),titleInput=form.elements.title,urlInput=form.elements.url,error=overlay.querySelector(".quick-access-error");
 const close=()=>{overlay.remove();style.remove()};
 overlay.querySelector("[data-cancel]").onclick=close;overlay.addEventListener("click",e=>{if(e.target===overlay)close()});
 form.onsubmit=e=>{
  e.preventDefault();const title=titleInput.value.trim(),raw=urlInput.value.trim();
  if(!title){error.textContent="Enter a name for this shortcut.";titleInput.focus();return}
  const url=normalise(raw);if(!url||!/^https?:\/\//i.test(url)){error.textContent="Enter a valid website address, such as https://example.com.";urlInput.focus();return}
  let items=[];try{items=JSON.parse(localStorage.getItem(QUICK_ACCESS_KEY)||"[]");if(!Array.isArray(items))items=[]}catch{}
  if(items.length>=16){error.textContent="You can save up to 16 custom shortcuts.";return}
  items.push({title:title.slice(0,32),url});localStorage.setItem(QUICK_ACCESS_KEY,JSON.stringify(items));renderQuickAccess();close();
 };
 titleInput.focus();
}
function makeGuestView(url){
 const view=document.createElement("webview");view.setAttribute("allowpopups","");
 view.setAttribute("webpreferences","contextIsolation=yes,sandbox=yes,nodeIntegration=no");view.src=url;return view;
}
function toggleGemini(){
 if(geminiView){geminiView.remove();geminiView=null;const panel=$("geminiPanel");panel?.remove();$("geminiToggle")?.classList.remove("active");return}
 if(!isElectron){window.open("https://gemini.google.com/","_blank","noopener");return}
 const panel=document.createElement("aside");panel.id="geminiPanel";panel.className="gemini-panel";
 const head=document.createElement("div");head.className="gemini-panel-head";head.innerHTML="<strong>Google Gemini</strong><button type='button' aria-label='Close Gemini'>×</button>";
 head.querySelector("button").onclick=toggleGemini;geminiView=makeGuestView("https://gemini.google.com/");panel.append(head,geminiView);$("content").append(panel);$("geminiToggle")?.classList.add("active");
}
function toggleSplit(){
 if(splitView){splitView.remove();splitView=null;splitControls?.remove();splitControls=null;$("webviewHost").classList.remove("split");$("splitToggle").classList.remove("active");return}
 if(!isElectron){$("status").textContent="Split screen is available in the installed desktop app.";return}
 const t=current();if(!t?.view){$("status").textContent="Open a website first, then enable split screen.";return}
 splitView=makeGuestView("https://www.google.com");splitView.classList.add("split-secondary");$("webviewHost").append(splitView);$("webviewHost").classList.add("split");
 splitControls=document.createElement("form");splitControls.className="split-controls";
 splitControls.innerHTML="<input aria-label='Second website address' placeholder='Search or enter second website'><button type='submit'>Go</button><button type='button' class='split-close' aria-label='Close split screen'>×</button>";
 splitControls.onsubmit=e=>{e.preventDefault();const address=splitControls.querySelector("input");const url=normalise(address.value);if(url){splitView.loadURL(url).catch(()=>{});address.value=url}};
 splitControls.querySelector(".split-close").onclick=toggleSplit;$("content").append(splitControls);$("splitToggle").classList.add("active");
}
function formatBytes(value){if(!value)return "0 B";const units=["B","KB","MB","GB"];const i=Math.min(Math.floor(Math.log(value)/Math.log(1024)),3);return (value/Math.pow(1024,i)).toFixed(i?1:0)+" "+units[i]}

async function renderExtensions(){
 const p=$("pagePanel");
 p.innerHTML=`<h2>Extensions</h2><p class="subtext">Add compatible Chromium extensions from an unpacked folder on your computer. Extensions can read or change website data, so only install ones you trust.</p>
 <div class="card"><h3>Install an extension</h3><p class="subtext">Choose the folder that contains the extension's manifest.json file. ZIP files and .crx installers are not supported yet; extract ZIP files first.</p><button class="primary" id="addExtension">＋ Add extension folder</button><p class="subtext" id="extensionStatus" aria-live="polite"></p></div>
 <h3>Installed extensions</h3><div id="extensionList" class="downloads-list"><p class="subtext">Loading extensions…</p></div>
 <p class="subtext">Compatibility note: Dragon Browser uses Electron's partial Chrome extension support. Some Chrome Web Store extensions and features may not work.</p>`;
 const status=$("extensionStatus"),list=$("extensionList");
 const draw=items=>{
  list.innerHTML="";
  if(!items.length){list.innerHTML='<p class="subtext">No extensions installed yet.</p>';return;}
  items.forEach(item=>{
   const card=document.createElement("div");card.className="download-item";
   const info=document.createElement("div");info.className="download-info";
   const name=document.createElement("strong");name.textContent=item.name;
   const meta=document.createElement("small");meta.textContent="Version "+item.version;
   info.append(name,meta);
   const remove=document.createElement("button");remove.className="secondary";remove.textContent="Remove";
   remove.onclick=async()=>{if(!window.confirm("Remove "+item.name+" from Dragon Browser?"))return;remove.disabled=true;const result=await window.dragon.removeExtension(item.id);if(result?.ok){draw(result.extensions);status.textContent=item.name+" was removed."}else{remove.disabled=false;status.textContent=result?.error||"Could not remove extension."}};
   card.append(info,remove);list.append(card);
  });
 };
 try{draw(await window.dragon.getExtensions())}catch{list.textContent="Could not read installed extensions."}
 $("addExtension").onclick=async()=>{
  const button=$("addExtension");button.disabled=true;status.textContent="Choose an extension folder…";
  try{const result=await window.dragon.addExtension();if(result?.ok){draw(result.extensions);status.textContent="Extension installed. It is now available to browser pages."}else if(!result?.cancelled)status.textContent=result?.error||"Could not install extension."}
  catch{status.textContent="Could not install extension."}
  finally{button.disabled=false;}
 };
}
function renderSettings(){
 const platform=window.dragon?.platform;
 const uninstallCard=platform==="win32"?`<div class="card"><h3>Uninstall Dragon Browser</h3><p class="subtext">Remove Dragon Browser from this Windows PC. You will be asked to confirm before the Windows uninstaller opens. Some personal browser data may remain on the device.</p><button class="secondary" id="uninstallDragon">Uninstall Dragon Browser</button></div>`:platform==="linux"?`<div class="card"><h3>Uninstall Dragon Browser</h3><p class="subtext">For the Debian/Ubuntu package, this opens your system authorisation prompt and removes Dragon Browser. For the portable AppImage, it opens the folder so you can delete the AppImage file yourself.</p><button class="secondary" id="uninstallDragon">Uninstall Dragon Browser</button></div>`:platform==="darwin"?`<div class="card"><h3>Uninstall Dragon Browser</h3><p class="subtext">Move Dragon Browser from your Applications folder to the macOS Trash. Your personal browser data may remain on this Mac.</p><button class="secondary" id="uninstallDragon">Uninstall Dragon Browser</button></div>`:"";
 $("pagePanel").innerHTML=`<h2>Settings</h2>
 ${isElectron?`<div class="card"><h3>Software updates</h3><p class="subtext">Check whether a newer version of Dragon Browser is available.</p><button class="secondary" id="checkUpdates">Check for updates</button><p class="subtext" id="updateStatus" aria-live="polite"></p></div>`:""}
 <div class="card"><h3>Accessibility</h3><p class="subtext">Adjust Dragon Browser to make it easier to read and use. These preferences are saved on this device.</p>
 <label class="field" for="accessFontSize">Text size<select id="accessFontSize"><option value="small">Small</option><option value="normal">Normal</option><option value="large">Large</option><option value="largest">Largest</option></select></label>
 <label class="field"><span><input id="accessHighContrast" type="checkbox"> High contrast mode</span><span class="subtext">Use stronger contrast throughout browser controls.</span></label>
 <label class="field"><span><input id="accessReducedMotion" type="checkbox"> Reduce motion</span><span class="subtext">Reduce animations and transitions.</span></label>
 <label class="field"><span><input id="accessUnderlinedLinks" type="checkbox"> Underline links</span><span class="subtext">Make links easier to identify.</span></label>
 <label class="field"><span><input id="accessStrongFocus" type="checkbox"> Strong keyboard focus indicator</span><span class="subtext">Show a bright outline around the control selected by keyboard.</span></label>
 <div class="actions"><button class="secondary" id="resetAccessibility">Reset accessibility settings</button></div></div>
 <div class="card"><h3>Search engine</h3><p class="subtext">Choose which search engine Dragon Browser uses when you type a search or question into the address bar. This setting is saved on this browser profile.</p><label class="field" for="searchEngine">Default search engine<select id="searchEngine"><option value="google">Google</option><option value="bing">Microsoft Bing</option><option value="duckduckgo">DuckDuckGo</option><option value="yahoo">Yahoo</option><option value="brave">Brave Search</option><option value="ecosia">Ecosia</option></select></label><p class="subtext" id="searchEngineStatus" aria-live="polite"></p></div><div class="card"><h3>Privacy and security</h3><p class="subtext">This is an early project build. Do not use it for sensitive browsing until security, sandboxing, updates and privacy controls have been fully reviewed.</p></div>${isElectron?uninstallCard:""}`;
 $("searchEngine").value=searchEngine;
 $("searchEngine").onchange=()=>{searchEngine=$("searchEngine").value;if(!SEARCH_ENGINES[searchEngine])searchEngine="google";localStorage.setItem("dragon-search-engine",searchEngine);$("searchEngineStatus").textContent="Default search engine changed to "+$("searchEngine").selectedOptions[0].text+".";
 };
 $("accessFontSize").value=accessibility.fontSize;
 for(const [id,key] of [["accessHighContrast","highContrast"],["accessReducedMotion","reducedMotion"],["accessUnderlinedLinks","underlinedLinks"],["accessStrongFocus","strongFocus"]]){
  $(id).checked=!!accessibility[key];$(id).onchange=()=>{accessibility[key]=$(id).checked;saveAccessibility()};
 }
 $("accessFontSize").onchange=()=>{accessibility.fontSize=$("accessFontSize").value;saveAccessibility()};
 $("resetAccessibility").onclick=()=>{accessibility={...defaultAccessibility};saveAccessibility();renderSettings()};
 if(isElectron){
  const checkButton=$("checkUpdates"),updateStatus=$("updateStatus");
  if(checkButton)checkButton.onclick=async()=>{
   checkButton.disabled=true;updateStatus.textContent="Checking for updates…";
   try{const result=await window.dragon.checkForUpdates();if(!result?.ok)updateStatus.textContent=result?.error||"Could not check for updates.";}
   catch{updateStatus.textContent="Could not check for updates. Please try again later.";}
   finally{checkButton.disabled=false;}
  };
  window.dragon.onUpdateStatus(status=>{
   if(!updateStatus)return;
   if(status.state==="checking")updateStatus.textContent="Checking for updates…";
   else if(status.state==="latest")updateStatus.textContent="Dragon Browser is up to date.";
   else if(status.state==="available")updateStatus.textContent="An update is available. Follow the download prompt to install it.";
   else if(status.state==="error")updateStatus.textContent=status.message||"Could not check for updates.";
  });
 }
 const uninstallButton=$("uninstallDragon");
 if(uninstallButton)uninstallButton.onclick=async()=>{
  const prompt=platform==="linux"?"Continue to the Linux uninstall steps? If this is the AppImage version, you will need to delete its file yourself.":platform==="darwin"?"Move Dragon Browser.app to the Trash? Your browser data may remain.":"Are you sure you want to uninstall Dragon Browser?";
  if(!window.confirm(prompt))return;
  uninstallButton.disabled=true;uninstallButton.textContent="Opening uninstaller…";
  try{const result=await window.dragon.uninstall();if(!result?.ok){window.alert(result?.error||"Could not start the uninstaller.");uninstallButton.disabled=false;uninstallButton.textContent="Uninstall Dragon Browser";}}
  catch{window.alert("Could not start the uninstaller. Please use your system software manager instead.");uninstallButton.disabled=false;uninstallButton.textContent="Uninstall Dragon Browser";}
 };
}
$("addressForm").onsubmit=e=>{e.preventDefault();navigate($("address").value)};$("heroSearch").onsubmit=e=>{e.preventDefault();navigate($("heroInput").value)};
$("newTab").onclick=()=>{createTab();sound("tab")};$("back").onclick=()=>current()?.view?.canGoBack()&&current().view.goBack();$("forward").onclick=()=>current()?.view?.canGoForward()&&current().view.goForward();$("reload").onclick=()=>current()?.view?.reload();$("home").onclick=()=>showTab(activeId);
$("bookmarkCurrent").onclick=()=>{const t=current();if(t?.url&&!bookmarks.some(x=>x.url===t.url)){bookmarks.push({url:t.url,title:t.title});localStorage.setItem("dragon-bookmarks",JSON.stringify(bookmarks));$("bookmarkCurrent").textContent="★"}};
document.querySelectorAll(".side[data-page]").forEach(b=>b.onclick=()=>showPage(b.dataset.page));document.querySelectorAll(".speed-dial button[data-url]").forEach(b=>b.onclick=()=>navigate(b.dataset.url));
$("addSpeedDial").onclick=addQuickAccess;$("sidebarToggle").onclick=()=>document.querySelector(".app").classList.toggle("sidebar-collapsed");$("geminiToggle").onclick=toggleGemini;$("splitToggle").onclick=toggleSplit;renderQuickAccess();
window.addEventListener("keydown",e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="l"){$("address").focus();$("address").select()}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="t"){e.preventDefault();createTab();sound("tab")}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="w"){e.preventDefault();closeTab(activeId)}if(e.key.length===1&&!e.ctrlKey&&!e.metaKey)sound("key")});
const saved=localStorage.getItem("dragon-active-theme");if(saved){try{loadTheme(JSON.parse(saved))}catch{}}
applyAccessibility();
const versionLabel=$("appVersion");
if(versionLabel){
 const showVersion=version=>{if(versionLabel)versionLabel.textContent="VERSION "+version};
 if(window.dragon?.getVersion)window.dragon.getVersion().then(showVersion).catch(()=>{});
}
createTab();
