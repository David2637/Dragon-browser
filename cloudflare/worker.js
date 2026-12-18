const MAX_BODY = 8 * 1024 * 1024;
const MAX_ASSET = 2 * 1024 * 1024;
const ALLOWED_ORIGINS = new Set([
  "https://david2637.github.io",
  "null",
  "http://localhost:5173",
  "http://127.0.0.1:5173"
]);
const ASSET_TYPES = new Set([
  "image/png", "image/jpeg", "image/webp", "image/gif",
  "audio/mpeg", "audio/mp3", "audio/wav", "audio/ogg",
  "audio/webm", "audio/mp4", "audio/aac", "audio/x-wav"
]);

function response(data, status = 200, origin = "") {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    "Vary": "Origin"
  };
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS";
    headers["Access-Control-Allow-Headers"] = "Content-Type, Authorization";
    headers["Access-Control-Max-Age"] = "86400";
  }
  return new Response(JSON.stringify(data), { status, headers });
}
function fail(message, status, origin) {
  return response({ error: message }, status, origin);
}
function validColour(value, fallback) {
  return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;
}
function validAsset(value) {
  if (value == null || value === "") return true;
  if (typeof value !== "string" || value.length > MAX_ASSET * 1.5) return false;
  const match = value.match(/^data:([^;,]+);base64,([a-z0-9+/=]+)$/i);
  if (!match || !ASSET_TYPES.has(match[1].toLowerCase())) return false;
  try {
    const binary = atob(match[2]);
    return binary.length <= MAX_ASSET;
  } catch {
    return false;
  }
}
function cleanTheme(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  if (typeof input.name !== "string" || !input.name.trim() || input.name.trim().length > 60) return null;
  const sounds = {};
  for (const key of ["tab", "close", "click", "key"]) {
    const value = input.sounds?.[key];
    if (value != null && value !== "") {
      if (!validAsset(value)) return null;
      sounds[key] = value;
    }
  }
  for (const key of ["wallpaper", "splash", "music"]) {
    if (input[key] != null && input[key] !== "" && !validAsset(input[key])) return null;
  }
  return {
    name: input.name.trim(),
    accent: validColour(input.accent, "#f13b4b"),
    accent2: validColour(input.accent2, "#741c29"),
    wallpaper: validAsset(input.wallpaper) ? (input.wallpaper || null) : null,
    splash: validAsset(input.splash) ? (input.splash || null) : null,
    music: validAsset(input.music) ? (input.music || null) : null,
    sounds
  };
}
async function hashIp(ip) {
  const bytes = new TextEncoder().encode(ip || "unknown");
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map(x => x.toString(16).padStart(2, "0")).join("");
}
function authorised(request, env) {
  const supplied = request.headers.get("Authorization") || "";
  const expected = env.ADMIN_TOKEN || "";
  if (!expected || !supplied.startsWith("Bearer ")) return false;
  const token = supplied.slice(7);
  if (token.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < token.length; i++) diff |= token.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0;
}
async function handle(request, env) {
  const origin = request.headers.get("Origin") || "";
  const url = new URL(request.url);
  if (request.method === "OPTIONS") {
    if (origin && !ALLOWED_ORIGINS.has(origin)) return new Response(null, { status: 403 });
    return new Response(null, { status: 204, headers: {
      "Access-Control-Allow-Origin": origin || "https://david2637.github.io",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      "Access-Control-Max-Age": "86400",
      "Vary": "Origin"
    }});
  }
  if (origin && !ALLOWED_ORIGINS.has(origin)) return fail("Origin not allowed.", 403, "");
  if (!env.DB || !env.PACKS) return fail("Marketplace storage is not configured yet.", 503, origin);
  if (url.pathname === "/health" && request.method === "GET") {
    return response({ ok: true, service: "Dragon Themes Cloudflare API" }, 200, origin);
  }
  if (url.pathname === "/api/packs" && request.method === "GET") {
    const result = await env.DB.prepare(
      "SELECT id, name, creator, description, created_at AS createdAt, accent, accent2 FROM packs WHERE status = 'approved' ORDER BY created_at DESC LIMIT 200"
    ).all();
    return response(result.results || [], 200, origin);
  }
  const packMatch = url.pathname.match(/^\/api\/packs\/([a-f0-9-]{36})$/i);
  if (packMatch && request.method === "GET") {
    const row = await env.DB.prepare(
      "SELECT id FROM packs WHERE id = ? AND status = 'approved'"
    ).bind(packMatch[1]).first();
    if (!row) return fail("Pack not found.", 404, origin);
    const object = await env.PACKS.get("packs/" + row.id + ".json");
    if (!object) return fail("Theme file is missing.", 404, origin);
    return new Response(await object.text(), { headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=60",
      "X-Content-Type-Options": "nosniff",
      "Access-Control-Allow-Origin": origin || "https://david2637.github.io",
      "Vary": "Origin"
    }});
  }
  if (url.pathname === "/api/packs" && request.method === "POST") {
    const length = Number(request.headers.get("Content-Length") || 0);
    if (length > MAX_BODY) return fail("Theme pack is too large. Maximum upload is 8 MB.", 413, origin);
    const raw = await request.text();
    if (new TextEncoder().encode(raw).length > MAX_BODY) return fail("Theme pack is too large. Maximum upload is 8 MB.", 413, origin);
    let body;
    try { body = JSON.parse(raw); } catch { return fail("Invalid JSON theme pack.", 400, origin); }
    const theme = cleanTheme(body);
    if (!theme) return fail("Invalid theme. Check its name, colours and media files.", 400, origin);
    const ipHash = await hashIp(request.headers.get("CF-Connecting-IP") || "");
    const windowStart = Math.floor(Date.now() / 3600000);
    const limit = await env.DB.prepare(
      "INSERT INTO upload_limits (ip_hash, window_start, uploads) VALUES (?, ?, 1) ON CONFLICT(ip_hash, window_start) DO UPDATE SET uploads = uploads + 1 RETURNING uploads"
    ).bind(ipHash, windowStart).first();
    if ((limit?.uploads || 0) > 3) return fail("Upload limit reached. Please try again in an hour.", 429, origin);
    const id = crypto.randomUUID();
    const creator = String(body.creator || "Dragon user").trim().slice(0, 32) || "Dragon user";
    const description = String(body.description || "").trim().slice(0, 240);
    const createdAt = new Date().toISOString();
    await env.PACKS.put("packs/" + id + ".json", JSON.stringify(theme), {
      httpMetadata: { contentType: "application/json" }
    });
    try {
      await env.DB.prepare(
        "INSERT INTO packs (id, name, creator, description, created_at, status, accent, accent2) VALUES (?, ?, ?, ?, ?, 'pending', ?, ?)"
      ).bind(id, theme.name, creator, description, createdAt, theme.accent, theme.accent2).run();
    } catch (error) {
      await env.PACKS.delete("packs/" + id + ".json");
      throw error;
    }
    return response({ id, status: "pending", message: "Thanks! Your theme is waiting for review." }, 201, origin);
  }
  if (url.pathname === "/api/admin/pending" && request.method === "GET") {
    if (!authorised(request, env)) return fail("Unauthorised.", 401, origin);
    const result = await env.DB.prepare(
      "SELECT id, name, creator, description, created_at AS createdAt FROM packs WHERE status = 'pending' ORDER BY created_at ASC LIMIT 100"
    ).all();
    return response(result.results || [], 200, origin);
  }
  const moderation = url.pathname.match(/^\/api\/admin\/packs\/([a-f0-9-]{36})\/(approve|reject)$/i);
  if (moderation && request.method === "POST") {
    if (!authorised(request, env)) return fail("Unauthorised.", 401, origin);
    const [, id, action] = moderation;
    const row = await env.DB.prepare("SELECT id FROM packs WHERE id = ? AND status = 'pending'").bind(id).first();
    if (!row) return fail("Pending theme not found.", 404, origin);
    if (action === "approve") {
      await env.DB.prepare("UPDATE packs SET status = 'approved' WHERE id = ?").bind(id).run();
    } else {
      await env.DB.prepare("DELETE FROM packs WHERE id = ?").bind(id).run();
      await env.PACKS.delete("packs/" + id + ".json");
    }
    return response({ ok: true, status: action === "approve" ? "approved" : "rejected" }, 200, origin);
  }
  return fail("Not found.", 404, origin);
}
export default {
  async fetch(request, env) {
    try { return await handle(request, env); }
    catch (error) {
      console.error("Dragon Themes API error:", error);
      return response({ error: "The marketplace could not complete that request." }, 500, request.headers.get("Origin") || "");
    }
  }
};
