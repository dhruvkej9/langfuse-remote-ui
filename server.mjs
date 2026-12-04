import { createServer } from "node:http";
import { createHash, timingSafeEqual } from "node:crypto";
import { readFile, stat } from "node:fs/promises";
import { createReadStream } from "node:fs";
import { demo } from "./lib/demo.mjs";
import { createLangfuse, HttpError } from "./lib/langfuse.mjs";

const env = process.env;
const bind = env.BIND_HOST || "127.0.0.1";
const port = Number(env.PORT || 3000);
const password = env.VIEWER_PASSWORD;
const username = env.VIEWER_USERNAME || "viewer";
const assets = new Map([
  ["/app.js", "text/javascript; charset=utf-8"], ["/styles.css", "text/css; charset=utf-8"],
  ["/icon.svg", "image/svg+xml"],
  ["/fonts/IBMPlexSans-Variable.woff2", "font/woff2"], ["/fonts/IBMPlexMono-Regular.woff2", "font/woff2"],
]);
const pages = new Set(["/", "/home", "/traces", "/observations", "/sessions", "/prompts", "/scores", "/connections"]);
const resources = new Set(["project", "traces", "trace", "observations", "observation", "sessions", "session", "prompts", "prompt", "metrics", "scores"]);
const loopback = new Set(["127.0.0.1", "localhost", "[::1]", "::1"]);
const publicRoot = new URL("./public/", import.meta.url);
const index = await readFile(new URL("index.html", publicRoot));

function addConnection(connections, entry) {
  const { id, name, publicKey, secretKey, apiVersion = "auto", promptWrites = false } = entry;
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
  const info = { id, name: String(name || id), host, apiVersion, promptWrites: promptWrites === true, demo: false };
  connections.set(id, { info, dispatch: createLangfuse({ ...info, publicKey, secretKey }) });
}

function loadConnections() {
  const entries = env.LANGFUSE_CONNECTIONS ? JSON.parse(env.LANGFUSE_CONNECTIONS) : [];
  if (!Array.isArray(entries)) throw new Error("LANGFUSE_CONNECTIONS must be a JSON array.");
  if (env.LANGFUSE_PUBLIC_KEY || env.LANGFUSE_SECRET_KEY) entries.unshift({
    id: "default", name: env.LANGFUSE_PROJECT_NAME || "Langfuse Cloud",
    host: env.LANGFUSE_HOST || "https://cloud.langfuse.com",
    publicKey: env.LANGFUSE_PUBLIC_KEY, secretKey: env.LANGFUSE_SECRET_KEY,
    apiVersion: env.LANGFUSE_API_VERSION, promptWrites: env.LANGFUSE_PROMPT_WRITES === "1",
  });
  const connections = new Map();
  for (const entry of entries) addConnection(connections, entry);
  if (!connections.size) {
    connections.set("demo", { info: { id: "demo", name: "LLM Observability", demo: true, promptWrites: false }, dispatch: demo });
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

async function readBody(request) {
  if (request.headers["content-type"]?.split(";")[0].trim() !== "application/json") {
    throw new HttpError(415, "Send a JSON request.");
  }
  const bytes = [];
  let size = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    size += chunk.byteLength;
    if (size > 256 * 1024) {
      request.resume();
      throw new HttpError(413, "The prompt request exceeds 256 KB.");
    }
    bytes.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(bytes).toString("utf8"));
  } catch {
    throw new HttpError(400, "Invalid JSON request.");
  }
}

function validateBody(resource, body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new HttpError(400, "Expected a JSON object.");
  const strings = (value) => Array.isArray(value) && value.every((item) => typeof item === "string" && item.length > 0);
  if (resource === "prompt") {
    const { newLabels = [], removeLabels = [] } = body;
    if (!strings(newLabels) || !strings(removeLabels) || [...newLabels, ...removeLabels].includes("latest")) {
      throw new HttpError(400, "Supply valid labels. Langfuse manages the latest label.");
    }
    return { newLabels, removeLabels };
  }
  const { name, type, prompt, config = {}, tags = [], labels = [], commitMessage } = body;
  if (typeof name !== "string" || !name.trim() || name.length > 255 || name === "." || name === "..") {
    throw new HttpError(400, "Enter a prompt name of 1 to 255 characters.");
  }
  const validContent = type === "text" ? typeof prompt === "string" : type === "chat" && Array.isArray(prompt);
  if (!validContent || !config || typeof config !== "object" || Array.isArray(config) ||
      !strings(tags) || !strings(labels) || labels.includes("latest") ||
      (commitMessage !== undefined && typeof commitMessage !== "string")) {
    throw new HttpError(400, "Check the prompt, configuration, tags, and labels.");
  }
  return { name: name.trim(), type, prompt, config, tags, labels, commitMessage };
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
    const read = request.method === "GET" || request.method === "HEAD";
    if (url.pathname === "/api/connect" && request.method === "POST") {
      if (connections.size >= 20) throw new HttpError(429, "Too many connections configured.");
      const body = await readBody(request);
      const id = String(body.id || "live-" + Date.now().toString(36)).toLowerCase();
      try {
        addConnection(connections, { id, name: body.name, host: body.host, publicKey: body.publicKey, secretKey: body.secretKey });
      } catch (error) {
        throw new HttpError(400, error.message);
      }
      return sendJson(response, 200, { connections: [...connections.values()].map((connection) => connection.info) });
    }
    if (url.pathname === "/api/config" && request.method === "GET") {
      return sendJson(response, 200, { connections: [...connections.values()].map((connection) => connection.info) });
    }
    const route = /^\/api\/([a-zA-Z0-9_-]+)\/([a-z]+)$/.exec(url.pathname);
    if (route) {
      const [, id, resource] = route;
      const connection = connections.get(id);
      if (!connection || !resources.has(resource)) throw new HttpError(404, "Unknown connection or resource.");
      const write = (resource === "prompts" && request.method === "POST") ||
        (resource === "prompt" && request.method === "PATCH");
      if (request.method !== "GET" && !write) throw new HttpError(405, "Method not supported.");
      if (write && !connection.info.promptWrites) throw new HttpError(403, "Prompt writes are disabled for this connection.");
      if (write && request.headers.origin && !["http://" + request.headers.host, "https://" + request.headers.host].includes(request.headers.origin)) {
        throw new HttpError(403, "Cross-origin prompt writes are blocked.");
      }
      if (active >= 12) throw new HttpError(503, "The viewer is busy. Retry shortly.");
      active++;
      const controller = new AbortController();
      response.once("close", () => controller.abort());
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(25000)]);
      try {
        const body = write ? validateBody(resource, await readBody(request)) : undefined;
        const data = await connection.dispatch(resource, url.searchParams, request.method, body, signal);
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
