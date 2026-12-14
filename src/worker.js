const SESSION_COOKIE_NAME = "admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB
const LOGIN_MAX_ATTEMPTS = 5;
const LOGIN_WINDOW_SECONDS = 15 * 60; // 15 minutes

const ALLOWED_IMAGE_TYPES = new Map([
  ["image/jpeg", "jpg"],
  ["image/jpg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
  ["image/gif", "gif"]
]);

const DATA_KEYS = {
  de: { kvKey: "site-data:de", assetPath: "/data/site-data.json" },
  en: { kvKey: "site-data:en", assetPath: "/data/site-data.en.json" }
};

function jsonResponse(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...extraHeaders
    }
  });
}

function base64UrlEncode(bytes) {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64UrlDecode(str) {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((str.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function timingSafeStringEqual(a, b) {
  const enc = new TextEncoder();
  const [hashA, hashB] = await Promise.all([
    crypto.subtle.digest("SHA-256", enc.encode(String(a || ""))),
    crypto.subtle.digest("SHA-256", enc.encode(String(b || "")))
  ]);
  const viewA = new Uint8Array(hashA);
  const viewB = new Uint8Array(hashB);
  let diff = 0;
  for (let i = 0; i < viewA.length; i++) {
    diff |= viewA[i] ^ viewB[i];
  }
  return diff === 0;
}

async function signHmac(data, secret) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(data));
  return base64UrlEncode(new Uint8Array(sig));
}

async function createSessionToken(secret) {
  const now = Math.floor(Date.now() / 1000);
  const payload = JSON.stringify({ sub: "admin", iat: now, exp: now + SESSION_TTL_SECONDS });
  const payloadB64 = base64UrlEncode(new TextEncoder().encode(payload));
  const sigB64 = await signHmac(payloadB64, secret);
  return `${payloadB64}.${sigB64}`;
}

async function verifySessionToken(token, secret) {
  if (!token || !secret || typeof token !== "string") return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payloadB64, sigB64] = parts;
  const expectedSig = await signHmac(payloadB64, secret);
  if (!(await timingSafeStringEqual(sigB64, expectedSig))) return false;
  try {
    const payload = JSON.parse(new TextDecoder().decode(base64UrlDecode(payloadB64)));
    const now = Math.floor(Date.now() / 1000);
    return payload.sub === "admin" && typeof payload.exp === "number" && payload.exp > now;
  } catch {
    return false;
  }
}

function parseCookies(cookieHeader) {
  const out = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    out[key] = decodeURIComponent(val);
  }
  return out;
}

function buildSessionCookie(value, maxAge, isHttps) {
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(value)}`,
    "Path=/",
    `Max-Age=${maxAge}`,
    "HttpOnly",
    "SameSite=Strict"
  ];
  if (isHttps) parts.push("Secure");
  return parts.join("; ");
}

async function isAuthenticated(request, env) {
  if (!env.ADMIN_SESSION_SECRET) return false;
  const cookies = parseCookies(request.headers.get("Cookie"));
  const token = cookies[SESSION_COOKIE_NAME];
  return verifySessionToken(token, env.ADMIN_SESSION_SECRET);
}

async function serveSiteData(lang, request, env) {
  const cfg = DATA_KEYS[lang];
  if (!cfg) return jsonResponse({ error: "Unsupported language" }, 400);

  if (env.CONTENT_KV) {
    const kvValue = await env.CONTENT_KV.get(cfg.kvKey);
    if (kvValue !== null) {
      return new Response(kvValue, {
        status: 200,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "public, max-age=0, must-revalidate",
          "X-Content-Source": "kv"
        }
      });
    }
  }

  const assetUrl = new URL(cfg.assetPath, request.url);
  const assetRes = await env.ASSETS.fetch(new Request(assetUrl, { method: "GET" }));
  const headers = new Headers(assetRes.headers);
  headers.set("Cache-Control", "public, max-age=0, must-revalidate");
  headers.set("X-Content-Source", "asset");
  return new Response(assetRes.body, {
    status: assetRes.status,
    headers
  });
}

async function sendSecurityAlertEmail(env, clientIp, userAgent) {
  if (!env.EMAIL) {
    console.warn(JSON.stringify({ event: "alert_email_skipped_no_binding" }));
    return;
  }
  const timestamp = new Date().toISOString();
  const text = [
    "Sicherheitswarnung für colin-buck.dev/admin",
    "",
    `Es gab ${LOGIN_MAX_ATTEMPTS} fehlgeschlagene Admin-Login-Versuche in Folge.`,
    "Die IP wurde für 15 Minuten gesperrt.",
    "",
    `Zeitpunkt (UTC): ${timestamp}`,
    `IP-Adresse: ${clientIp}`,
    `User-Agent: ${userAgent || "unbekannt"}`
  ].join("\n");

  const html = `
    <h2>Sicherheitswarnung: colin-buck.dev/admin</h2>
    <p>Es gab <strong>${LOGIN_MAX_ATTEMPTS} fehlgeschlagene Admin-Login-Versuche</strong> in Folge. Die IP wurde automatisch für 15 Minuten gesperrt.</p>
    <ul>
      <li><strong>Zeitpunkt (UTC):</strong> ${timestamp}</li>
      <li><strong>IP-Adresse:</strong> ${clientIp}</li>
      <li><strong>User-Agent:</strong> ${userAgent || "unbekannt"}</li>
    </ul>
  `;

  try {
    await env.EMAIL.send({
      from: { email: "security@colin-buck.dev", name: "colin-buck.dev Security" },
      to: "colin.buck@web.de",
      subject: "[colin-buck.dev] 5 fehlgeschlagene Admin-Logins",
      text,
      html
    });
    console.log(JSON.stringify({ event: "alert_email_sent", ip: clientIp }));
  } catch (err) {
    console.error(JSON.stringify({ event: "alert_email_failed", error: err?.message || String(err) }));
  }
}

async function handleApi(request, url, env, ctx) {
  const path = url.pathname;
  const isHttps = url.protocol === "https:";

  if (path === "/api/admin/session" && request.method === "GET") {
    const authed = await isAuthenticated(request, env);
    return jsonResponse({ authenticated: authed });
  }

  if (path === "/api/admin/login" && request.method === "POST") {
    if (!env.ADMIN_PASSWORD || !env.ADMIN_SESSION_SECRET) {
      console.error(JSON.stringify({ event: "admin_login_misconfigured" }));
      return jsonResponse({ error: "Admin credentials not configured on Worker" }, 500);
    }

    const clientIp = request.headers.get("CF-Connecting-IP") || "unknown";
    const rlKey = `ratelimit:login:${clientIp}`;
    const now = Date.now();
    const rlRecord = env.CONTENT_KV ? await env.CONTENT_KV.get(rlKey, "json") : null;
    if (rlRecord && rlRecord.count >= LOGIN_MAX_ATTEMPTS && now < rlRecord.resetAt) {
      const retryAfterSec = Math.max(1, Math.ceil((rlRecord.resetAt - now) / 1000));
      const retryMins = Math.ceil(retryAfterSec / 60);
      console.warn(JSON.stringify({ event: "admin_login_rate_limited", ip: clientIp, retryAfterSec }));
      return jsonResponse(
        { error: `Zu viele Fehlversuche. Bitte in ${retryMins} Minute(n) erneut versuchen.` },
        429,
        { "Retry-After": String(retryAfterSec) }
      );
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return jsonResponse({ error: "Invalid JSON body" }, 400);
    }

    const valid = await timingSafeStringEqual(body?.password || "", env.ADMIN_PASSWORD);
    if (!valid) {
      const activeWindow = rlRecord && now < rlRecord.resetAt;
      const nextCount = activeWindow ? rlRecord.count + 1 : 1;
      const nextResetAt = activeWindow ? rlRecord.resetAt : now + LOGIN_WINDOW_SECONDS * 1000;
      if (env.CONTENT_KV) {
        await env.CONTENT_KV.put(
          rlKey,
          JSON.stringify({ count: nextCount, resetAt: nextResetAt }),
          { expirationTtl: LOGIN_WINDOW_SECONDS }
        );
      }
      console.warn(JSON.stringify({ event: "admin_login_failed", ip: clientIp, attempt: nextCount }));
      if (nextCount === LOGIN_MAX_ATTEMPTS && ctx?.waitUntil) {
        const userAgent = request.headers.get("User-Agent") || "";
        ctx.waitUntil(sendSecurityAlertEmail(env, clientIp, userAgent));
      }
      await new Promise((r) => setTimeout(r, 300));
      return jsonResponse({ error: "Falsches Passwort." }, 401);
    }

    if (env.CONTENT_KV && rlRecord) {
      await env.CONTENT_KV.delete(rlKey);
    }

    const token = await createSessionToken(env.ADMIN_SESSION_SECRET);
    console.log(JSON.stringify({ event: "admin_login_success", ip: clientIp }));
    return jsonResponse(
      { ok: true },
      200,
      { "Set-Cookie": buildSessionCookie(token, SESSION_TTL_SECONDS, isHttps) }
    );
  }

  if (path === "/api/admin/logout" && request.method === "POST") {
    return jsonResponse(
      { ok: true },
      200,
      { "Set-Cookie": buildSessionCookie("", 0, isHttps) }
    );
  }

  // All routes below require an authenticated admin session
  if (!(await isAuthenticated(request, env))) {
    return jsonResponse({ error: "Unauthorized" }, 401);
  }

  if (path === "/api/admin/site-data") {
    const lang = url.searchParams.get("lang") || "de";
    const cfg = DATA_KEYS[lang];
    if (!cfg) return jsonResponse({ error: "Invalid lang" }, 400);

    if (request.method === "GET") {
      const kvValue = env.CONTENT_KV ? await env.CONTENT_KV.get(cfg.kvKey) : null;
      if (kvValue !== null) {
        return jsonResponse({ source: "kv", data: JSON.parse(kvValue) });
      }
      const assetUrl = new URL(cfg.assetPath, request.url);
      const assetRes = await env.ASSETS.fetch(new Request(assetUrl, { method: "GET" }));
      if (!assetRes.ok) return jsonResponse({ error: "Asset not found" }, 404);
      const data = await assetRes.json();
      return jsonResponse({ source: "asset", data });
    }

    if (request.method === "PUT") {
      let payload;
      try {
        payload = await request.json();
      } catch {
        return jsonResponse({ error: "Invalid JSON" }, 400);
      }
      if (!payload || typeof payload !== "object" || !payload.profile || !Array.isArray(payload.projects)) {
        return jsonResponse({ error: "Expected object with profile and projects array" }, 400);
      }
      await env.CONTENT_KV.put(cfg.kvKey, JSON.stringify(payload, null, 2));
      console.log(JSON.stringify({ event: "site_data_updated", lang, projectsCount: payload.projects.length }));
      return jsonResponse({ ok: true, lang });
    }

    if (request.method === "DELETE") {
      await env.CONTENT_KV.delete(cfg.kvKey);
      console.log(JSON.stringify({ event: "site_data_reset", lang }));
      return jsonResponse({ ok: true, lang });
    }
  }

  if (path === "/api/admin/upload" && request.method === "POST") {
    let formData;
    try {
      formData = await request.formData();
    } catch {
      return jsonResponse({ error: "Expected multipart/form-data" }, 400);
    }

    const file = formData.get("file");
    if (!file || typeof file === "string") {
      return jsonResponse({ error: "No file provided" }, 400);
    }
    const ext = ALLOWED_IMAGE_TYPES.get(file.type);
    if (!ext) {
      return jsonResponse({ error: "Only JPG, PNG, WebP, or GIF images are allowed" }, 400);
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      return jsonResponse({ error: "Image exceeds 10 MB limit" }, 400);
    }

    const rawName = (file.name || "image").replace(/\.[^.]+$/, "").toLowerCase().replace(/[^a-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "image";
    const rand = crypto.randomUUID().slice(0, 8);
    const filename = `${rawName}-${Date.now()}-${rand}.${ext}`;
    const bytes = await file.arrayBuffer();

    await env.CONTENT_KV.put(`upload:${filename}`, bytes, {
      metadata: {
        contentType: file.type,
        size: file.size,
        uploadedAt: new Date().toISOString()
      }
    });

    console.log(JSON.stringify({ event: "image_uploaded", filename, size: file.size, contentType: file.type }));
    return jsonResponse({ ok: true, filename, url: `/uploads/${filename}` });
  }

  if (path === "/api/admin/uploads" && request.method === "GET") {
    const list = await env.CONTENT_KV.list({ prefix: "upload:" });
    const files = list.keys.map((k) => ({
      filename: k.name.slice("upload:".length),
      url: `/uploads/${k.name.slice("upload:".length)}`,
      ...(k.metadata || {})
    }));
    return jsonResponse({ files });
  }

  if (path.startsWith("/api/admin/uploads/") && request.method === "DELETE") {
    const filename = decodeURIComponent(path.slice("/api/admin/uploads/".length));
    if (!filename || filename.includes("/") || filename.includes("..")) {
      return jsonResponse({ error: "Invalid filename" }, 400);
    }
    await env.CONTENT_KV.delete(`upload:${filename}`);
    console.log(JSON.stringify({ event: "image_deleted", filename }));
    return jsonResponse({ ok: true, filename });
  }

  return jsonResponse({ error: "Not found" }, 404);
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (path.startsWith("/api/admin/")) {
      return handleApi(request, url, env, ctx);
    }

    if (path === "/data/site-data.json" && request.method === "GET") {
      return serveSiteData("de", request, env);
    }

    if (path === "/data/site-data.en.json" && request.method === "GET") {
      return serveSiteData("en", request, env);
    }

    if (path.startsWith("/uploads/") && request.method === "GET") {
      const filename = decodeURIComponent(path.slice("/uploads/".length));
      if (!filename || filename.includes("/") || filename.includes("..")) {
        return new Response("Not found", { status: 404 });
      }
      const { value, metadata } = await env.CONTENT_KV.getWithMetadata(`upload:${filename}`, "arrayBuffer");
      if (!value) {
        return new Response("Not found", { status: 404 });
      }
      return new Response(value, {
        status: 200,
        headers: {
          "Content-Type": metadata?.contentType || "application/octet-stream",
          "Cache-Control": "public, max-age=31536000, immutable"
        }
      });
    }

    const adminPath = (env.ADMIN_PATH || "/admin").replace(/\/+$/, "") || "/admin";

    if (path === adminPath || path === `${adminPath}/`) {
      const adminUrl = new URL("/admin", request.url);
      const res = await env.ASSETS.fetch(new Request(adminUrl, { method: request.method, headers: request.headers }));
      const headers = new Headers(res.headers);
      headers.set("X-Robots-Tag", "noindex, nofollow");
      return new Response(res.body, { status: res.status, headers });
    }

    if (
      adminPath !== "/admin" &&
      (path === "/admin" || path === "/admin/" || path === "/admin.html")
    ) {
      return new Response("Not found", { status: 404 });
    }

    return env.ASSETS.fetch(request);
  }
};
