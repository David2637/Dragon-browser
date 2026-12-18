// Simple community theme marketplace starter. Put behind HTTPS before public deployment.
const express=require("express");const fs=require("node:fs");const path=require("node:path");const crypto=require("node:crypto");
const app=express();const PORT=process.env.PORT||3030;const DB=path.join(__dirname,"packs.json");
app.use(express.json({limit:"18mb"}));
app.use((req,res,next)=>{const origin=req.headers.origin;const allowed=process.env.CORS_ORIGIN||"*";res.setHeader("Access-Control-Allow-Origin",allowed==="*"? "*":(origin===allowed?allowed:allowed));res.setHeader("Access-Control-Allow-Methods","GET,POST,OPTIONS");res.setHeader("Access-Control-Allow-Headers","Content-Type");if(req.method==="OPTIONS")return res.sendStatus(204);next()});
function read(){try{return JSON.parse(fs.readFileSync(DB,"utf8"))}catch{return []}}
function write(data){fs.writeFileSync(DB,JSON.stringify(data,null,2))}
const allowedData=(v)=>typeof v==="string"&&v.length<8*1024*1024&&/^data:(image\/(png|jpeg|webp|gif)|audio\/(mpeg|mp3|wav|ogg|webm|mp4|aac|x-wav));base64,/.test(v);
app.get("/api/packs",(_req,res)=>res.json(read().map(({id,name,creator,description,createdAt})=>({id,name,creator,description,createdAt}))));
app.get("/api/packs/:id",(req,res)=>{const p=read().find(x=>x.id===req.params.id);if(!p)return res.status(404).json({error:"Pack not found"});res.json(p.theme)});
app.post("/api/packs",(req,res)=>{const b=req.body||{};if(typeof b.name!=="string"||!b.name.trim()||b.name.length>60)return res.status(400).json({error:"A pack name up to 60 characters is required."});
 const theme={name:b.name.trim(),accent:/^#[0-9a-f]{6}$/i.test(b.accent)?b.accent:"#f13b4b",accent2:/^#[0-9a-f]{6}$/i.test(b.accent2)?b.accent2:"#741c29",wallpaper:allowedData(b.wallpaper)?b.wallpaper:null,splash:allowedData(b.splash)?b.splash:null,music:allowedData(b.music)?b.music:null,sounds:{}};
 for(const k of ["tab","close","click","key"])if(allowedData(b.sounds?.[k]))theme.sounds[k]=b.sounds[k];
 const id=crypto.randomUUID();const packs=read();packs.unshift({id,name:theme.name,creator:String(b.creator||"Dragon user").slice(0,32),description:String(b.description||"").slice(0,240),createdAt:new Date().toISOString(),theme});if(packs.length>200)packs.length=200;write(packs);res.status(201).json({id});
});
app.get("/health",(_req,res)=>res.json({ok:true,service:"Dragon Community Marketplace"}));
app.listen(PORT,()=>console.log(`Dragon marketplace listening on http://localhost:${PORT}`));