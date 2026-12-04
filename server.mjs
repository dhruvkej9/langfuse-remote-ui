import {operations} from "./lib/explorer.mjs";
import { createServer } from "node:http";
import { createHash, timingSafeEqual } from "node:crypto";
import { readFile, stat } from "node:fs/promises";
import { createReadStream } from "node:fs";
import { demo } from "./lib/demo.mjs";
import { createLangfuse, HttpError } from "./lib/langfuse.mjs";

const env = process.env;
const bind = env.BIND_HOST || "127.0.0.1";
const port = Number(env.PORT || 3000);
const basePath = (env.BASE_PATH || "").replace(/\/+$/, "");
if (basePath && !/^([/][a-zA-Z0-9_-]+)+$/.test(basePath)) {
  throw new Error("BASE_PATH must be a URL path such as /langfuse.");
}
const password = env.VIEWER_PASSWORD;
const username = env.VIEWER_USERNAME || "viewer";
const assets = new Map([
  ["/app.js", "text/javascript; charset=utf-8"], ["/styles.css", "text/css; charset=utf-8"],
  ["/upstream.js", "text/javascript; charset=utf-8"], ["/upstream.css", "text/css; charset=utf-8"],
  ["/upstream-utilities.css", "text/css; charset=utf-8"],
  ["/icon.svg", "image/svg+xml"],
  ["/fonts/IBMPlexSans-Variable.woff2", "font/woff2"], ["/fonts/IBMPlexMono-Regular.woff2", "font/woff2"],
]);
const pages = new Set(["/", "/home", "/traces", "/observations", "/sessions", "/prompts", "/scores", "/explorer", "/connections"]);
const resources = new Set(["project", "traces", "trace", "observations", "observation", "sessions", "session", "prompts", "prompt", "metrics", "scores", "explore"]);
const loopback = new Set(["127.0.0.1", "localhost", "[::1]", "::1"]);
const publicRoot = new URL("./public/", import.meta.url);
const index = await readFile(new URL("index.html", publicRoot));

function addConnection(connections, entry) {
  const { id, name, publicKey, secretKey, apiVersion = "auto" } = entry;
  if (typeof id !== "string" || !/^[a-zA-Z0-9_-]{1,40}$/.test(id) || connections.has(id)) {
    throw new Error("Each connection needs a unique alphanumeric id.");
  }
  if (typeof publicKey !== "string" || !publicKey.startsWith("pk-lf-") ||
      typeof secretKey !== "string" || !secretKey.startsWith("sk-lf-")) {
    throw new Error(`Connection "${id}" needs both Langfuse project API keys.`);
  }
  let url;
  try { url = new URL(entry.host || "https://cloud.langfuse.com"); }
  catch { throw new Error(`Connection "${id}" needs a valid API host URL.`); }
  if (!(url.protocol === "https:" || (url.protocol === "http:" && loopback.has(url.hostname))) ||
      url.username || url.password || url.search || url.hash) {
    throw new Error(`Connection "${id}" needs an HTTPS API base URL without credentials or query parameters.`);
  }
  if (!["auto", "v1", "v2"].includes(apiVersion)) throw new Error("Invalid Langfuse API version. Use auto, v1, or v2.");
  const host = url.href.replace(/\/+$/, "");
  const info = { id, name: String(name || id), host, apiVersion, demo: false };
  connections.set(id, { info, keys: { publicKey, secretKey }, dispatch: createLangfuse({ ...info, publicKey, secretKey }) });
}

function loadConnections() {
  const entries = env.LANGFUSE_CONNECTIONS ? JSON.parse(env.LANGFUSE_CONNECTIONS) : [];
  if (!Array.isArray(entries)) throw new Error("LANGFUSE_CONNECTIONS must be a JSON array.");
  if (env.LANGFUSE_PUBLIC_KEY || env.LANGFUSE_SECRET_KEY) entries.unshift({
    id: "default", name: env.LANGFUSE_PROJECT_NAME || "Langfuse Cloud",
    host: env.LANGFUSE_HOST || "https://cloud.langfuse.com",
    publicKey: env.LANGFUSE_PUBLIC_KEY, secretKey: env.LANGFUSE_SECRET_KEY,
    apiVersion: env.LANGFUSE_API_VERSION,
  });
  const connections = new Map();
  for (const entry of entries) addConnection(connections, entry);
  if (!connections.size) {
    connections.set("demo", { info: { id: "demo", name: "LLM Observability", demo: true }, dispatch: demo });
  } else if (!password && !loopback.has(bind)) {
    throw new Error("Set VIEWER_PASSWORD to bind a live connection to a non-loopback address.");
  }
  return connections;
}

const connections = loadConnections();
const hasLiveConnections = () => [...connections.values()].some(({ info }) => !info.demo);
const digest = (value) => createHash("sha256").update(value).digest();
const expectedAuth = password ? digest("Basic " + Buffer.from(username + ":" + password).toString("base64")) : null;
let active = 0;

function sendJson(response, status, body) {
  response.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
  response.end(JSON.stringify(body));
}

const server = createServer({ requestTimeout: 25000, maxHeaderSize: 16384 }, async (request, response) => {
  response.setHeader("X-Content-Type-Options", "nosniff");
  response.setHeader("Referrer-Policy", "no-referrer");
  response.setHeader("Content-Security-Policy", "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; base-uri 'none'; object-src 'none'; frame-ancestors 'self'; form-action 'self'");
  try {
    if (expectedAuth && !timingSafeEqual(expectedAuth, digest(request.headers.authorization || ""))) {
      response.setHeader("WWW-Authenticate", 'Basic realm="Langfuse Remote UI", charset="UTF-8"');
      return sendJson(response, 401, { error: "Viewer authentication required." });
    }
    let hostname;
    try { hostname = new URL("http://" + (request.headers.host || "")).hostname; }
    catch { throw new HttpError(400, "Invalid Host header."); }
    if (!expectedAuth && hasLiveConnections() && !loopback.has(hostname) && env.TRUST_PROXY !== "1") throw new HttpError(403, "Use the local viewer address.");
    if (!request.url?.startsWith("/") || request.url.startsWith("//")) throw new HttpError(400, "Invalid request URL.");
    const url = new URL(request.url, "http://localhost");
    const addConnectionRequest = request.method === "POST" && url.pathname.endsWith("/api/connections");
    const read = request.method === "GET" || request.method === "HEAD";
    if (!read && !addConnectionRequest) {
      response.setHeader("Allow", "GET, HEAD");
      throw new HttpError(405, "This viewer only supports read requests.");
    }
    if (basePath) {
      if (url.pathname === basePath) {
        response.writeHead(308, { location: basePath + "/" + url.search });
        return response.end();
      }
      if (!url.pathname.startsWith(basePath + "/")) throw new HttpError(404, "Page not found.");
      url.pathname = url.pathname.slice(basePath.length);
    }
    if (request.method === "HEAD" && url.pathname.startsWith("/api/")) {
      response.setHeader("Allow", "GET");
      throw new HttpError(405, "Use GET for this API.");
    }
    if (url.pathname === "/api/config" && request.method === "GET") {
      return sendJson(response, 200, { connections: [...connections.values()].map((connection) => connection.info) });
    }
    if (url.pathname === "/api/operations" && request.method === "GET") return sendJson(response, 200, operations);
    if (addConnectionRequest) {
      const body = await new Promise((resolve, reject) => {
        let size = 0; const chunks = [];
        request.on("data", (chunk) => { size += chunk.length; if (size > 8192) { request.destroy(); reject(new HttpError(413, "Connection details are too large.")); } else chunks.push(chunk); });
        request.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
        request.on("error", reject);
      });
      let entry;
      try { entry = JSON.parse(body); } catch { throw new HttpError(400, "Send the connection as JSON."); }
      const id = String(entry.id || entry.name || "").toLowerCase().replace(/[^a-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
      const record = { id, name: entry.name || id, host: entry.host || "https://cloud.langfuse.com",
        publicKey: entry.publicKey, secretKey: entry.secretKey, apiVersion: entry.apiVersion || "auto" };
      try { addConnection(connections, record); }
      catch (error) { throw new HttpError(400, error.message); }
      return sendJson(response, 200, { connections: [...connections.values()].map((c) => c.info) });
    }
    const route = /^\/api\/([a-zA-Z0-9_-]+)\/([a-z]+)$/.exec(url.pathname);
    if (route) {
      const [, id, resource] = route;
      const connection = connections.get(id);
      if (!connection || !resources.has(resource)) throw new HttpError(404, "Unknown connection or resource.");
      if (resource === "explore" && connection.info.demo) throw new HttpError(400, "Select a live connection to run an API operation.");
      if (active >= 12) throw new HttpError(503, "The viewer is busy. Retry shortly.");
      active++;
      const controller = new AbortController();
      response.once("close", () => controller.abort());
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(25000)]);
      try {
        const data = await connection.dispatch(resource, url.searchParams, signal);
        if (!response.destroyed) return sendJson(response, 200, data);
      } finally {
        active--;
      }
      return;
    }
    if (read && pages.has(url.pathname)) {
      response.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "content-length": index.length });
      return response.end(request.method === "HEAD" ? undefined : index);
    }
    const contentType = assets.get(url.pathname);
    if (read && contentType) {
      const file = new URL(url.pathname.slice(1), publicRoot);
      const { size } = await stat(file);
      response.writeHead(200, { "content-type": contentType, "content-length": size, "cache-control": "private, max-age=3600" });
      if (request.method === "HEAD") return response.end();
      const stream = createReadStream(file);
      response.on("close", () => stream.destroy());
      stream.on("error", () => response.destroy());
      stream.pipe(response);
      return;
    }
    throw new HttpError(404, "Page not found.");
  } catch (error) {
    if (!response.destroyed && !response.headersSent) {
      sendJson(response, error instanceof HttpError ? error.status : 500,
        { error: error instanceof HttpError ? error.message : "The viewer could not complete the request." });
    }
  }
});

server.listen(port, bind, () => {
  const host = bind.includes(":") && !bind.startsWith("[") ? `[${bind}]` : bind;
  console.log(`Langfuse Remote UI listening on http://${host}:${server.address().port}`);
});
