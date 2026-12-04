export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const unavailable = (error) => [404, 405, 410, 501].includes(error.status);
const listFields = "basic,model,usage,metrics,trace_context";
const matches = (column, value, operator = "=") => ({ type: "string", column, operator, value });
const identifier = (query, key) => {
  const value = query.get(key);
  if (!value || value.length > 512 || value === "." || value === "..") {
    throw new HttpError(400, `Supply a valid ${key}.`);
  }
  return value;
};

function pageInfo(query, defaultLimit = 25, maxLimit = 100) {
  const page = Math.max(1, Math.min(100000, parseInt(query.get("page"), 10) || 1));
  const limit = Math.max(1, Math.min(maxLimit, parseInt(query.get("limit"), 10) || defaultLimit));
  return { page, limit, cursor: query.get("cursor") || undefined };
}

function result(payload, { page, limit }, source) {
  if (!Array.isArray(payload?.data)) throw new HttpError(502, "Langfuse returned an unexpected list response.");
  const cursor = payload.meta?.cursor || null;
  const totalPages = payload.meta?.totalPages;
  const next = Boolean(cursor || (source === "v1" &&
    (Number.isFinite(totalPages) ? page < totalPages : payload.data.length === limit)));
  return { rows: payload.data, next, cursor, total: payload.meta?.totalItems ?? null, source };
}

function traceRows(observations) {
  const traces = new Map();
  for (const item of observations) {
    const existing = traces.get(item.traceId);
    if (existing && (!item.isRootObservation || existing.isRootObservation)) continue;
    traces.set(item.traceId, {
      ...item, id: item.traceId, timestamp: item.startTime,
      name: item.traceName || item.name, rootId: item.id,
    });
  }
  return [...traces.values()];
}

function sessionRows(observations) {
  const sessions = new Map();
  for (const item of observations) {
    if (!item.sessionId) continue;
    const session = sessions.get(item.sessionId) || {
      id: item.sessionId, lastSeen: item.startTime, environment: item.environment,
      userId: item.userId, traceIds: new Set(),
    };
    if (item.startTime > session.lastSeen) session.lastSeen = item.startTime;
    session.traceIds.add(item.traceId);
    sessions.set(item.sessionId, session);
  }
  return [...sessions.values()].map(({ traceIds, ...session }) => ({ ...session, traceCount: traceIds.size }));
}

function dates(query, startKey, endKey) {
  const params = {};
  for (const [input, output] of [["from", startKey], ["to", endKey]]) {
    if (!query.has(input)) continue;
    const timestamp = Date.parse(query.get(input));
    if (!Number.isFinite(timestamp)) throw new HttpError(400, "Invalid date range.");
    params[output] = new Date(timestamp).toISOString();
  }
  return params;
}

function filters(query, { isTrace, isSession, legacy, dateRange } = {}) {
  const rules = [];
  for (const [input, output] of [["name", isTrace && !legacy ? "traceName" : "name"],
    ["environment", "environment"], ["model", "model"], ["level", "level"],
    ["type", "type"], ["userId", "userId"], ["sessionId", "sessionId"]]) {
    const value = query.get(input);
    if (value) rules.push(matches(output, value, input === "name" ? "contains" : "="));
  }
  if (isSession) rules.push({ type: "null", column: "sessionId", operator: "is not null", value: "" });
  if (legacy && rules.length) {
    const [from, to] = isTrace ? ["fromTimestamp", "toTimestamp"] : ["fromStartTime", "toStartTime"];
    const column = isTrace ? "timestamp" : "startTime";
    if (dateRange[from]) rules.push({ type: "datetime", column, operator: ">=", value: dateRange[from] });
    if (dateRange[to]) rules.push({ type: "datetime", column, operator: "<=", value: dateRange[to] });
  }
  return rules.length ? JSON.stringify(rules) : undefined;
}

async function readJson(response, maxBytes) {
  const reader = response.body?.getReader();
  if (!reader) throw new HttpError(502, "Langfuse returned an empty response.");
  let size = 0;
  const chunks = [];
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel();
      throw new HttpError(413, "The Langfuse response exceeded the viewer’s size limit. Try a smaller page or time range.");
    }
    chunks.push(value);
  }
  try {
    return JSON.parse(Buffer.concat(chunks, size).toString("utf8"));
  } catch {
    throw new HttpError(502, "Expected JSON from Langfuse. Check the configured API host.");
  }
}

export const dashboardMetrics = [
  { measure: "count", aggregation: "count" },
  { measure: "totalTokens", aggregation: "sum" },
  { measure: "totalCost", aggregation: "sum" },
  { measure: "latency", aggregation: "p95" },
];

export function createLangfuse(connection) {
  const authorization = "Basic " + Buffer.from(`${connection.publicKey}:${connection.secretKey}`).toString("base64");
  let mode;

  async function request(path, query = {}, method = "GET", body, signal) {
    const url = new URL(connection.host + "/api/public" + path);
    for (const [key, value] of Object.entries(query)) {
      if (Array.isArray(value)) value.forEach((item) => url.searchParams.append(key, item));
      else if (value !== undefined && value !== null && value !== "") url.searchParams.set(key, value);
    }
    let response;
    try {
      const timeout = AbortSignal.timeout(20000);
      response = await fetch(url, {
        method, redirect: "manual", signal: signal ? AbortSignal.any([timeout, signal]) : timeout,
        headers: { authorization, accept: "application/json", ...(body ? { "content-type": "application/json" } : {}) },
        body: body ? JSON.stringify(body) : undefined,
      });
      if (response.ok) return await readJson(response, 8 * 1024 * 1024);
    } catch (error) {
      if (error instanceof HttpError) throw error;
      if (error.name === "TimeoutError") throw new HttpError(504, "Langfuse took too long to respond.");
      throw new HttpError(502, "Could not reach Langfuse. Check the configured host and network access.");
    }
    await response.body?.cancel().catch(() => {});
    const messages = {
      400: "Langfuse rejected the request. Check the filters or prompt fields.",
      401: "Langfuse rejected the API keys. Check the key pair and Cloud region.",
      403: "The configured Langfuse keys do not have permission for this request.",
      404: "Langfuse could not find this item or API endpoint.",
      405: "This operation is unavailable on the configured Langfuse endpoint.",
      409: "Langfuse reported a conflict. Refresh and check the current values.",
      410: "This endpoint has been retired on the configured Langfuse host.",
      422: "Langfuse could not validate the supplied values.",
      429: "Langfuse rate-limited the request. Try again shortly.",
    };
    if (response.status >= 300 && response.status < 400) {
      throw new HttpError(502, "Langfuse returned a redirect. Use the canonical API host.");
    }
    throw new HttpError(messages[response.status] ? response.status : response.status === 501 ? 501 : 502,
      messages[response.status] || "The Langfuse service could not complete the request.");
  }

  async function getMode(signal) {
    if (connection.apiVersion !== "auto") return connection.apiVersion;
    if (mode) return mode;
    try {
      await request("/v2/observations", { limit: 1, fields: "basic,trace_context", isRootObservation: true }, "GET", undefined, signal);
      mode = "v2";
    } catch (error) {
      if (!unavailable(error) && error.status !== 400) throw error;
      mode = "v1";
    }
    return mode;
  }

  return async function dispatch(resource, query, method, body, signal) {
    const get = (path, params) => request(path, params, "GET", undefined, signal);
    const paging = pageInfo(query);
    if (resource === "project") return get("/projects");
    if (resource === "prompts") {
      if (method === "POST") return request("/v2/prompts", {}, method, body, signal);
      return result(await get("/v2/prompts", { page: paging.page, limit: paging.limit, name: query.get("name"), label: query.get("label"), tag: query.get("tag") }), paging, "v1");
    }
    if (resource === "prompt") {
      const name = encodeURIComponent(identifier(query, "name"));
      const version = query.has("version") ? Number(query.get("version")) : undefined;
      if (version !== undefined && (!Number.isSafeInteger(version) || version < 1)) throw new HttpError(400, "Invalid prompt version.");
      if (method === "PATCH") {
        if (!version) throw new HttpError(400, "Select a prompt version.");
        return request(`/v2/prompts/${name}/versions/${version}`, {}, method, body, signal);
      }
      return get("/v2/prompts/" + name, { version, label: version ? undefined : query.get("label"), resolve: false });
    }

    const apiMode = await getMode(signal);
    const obsPage = (params, p = paging) => get("/v2/observations", { fields: listFields, limit: p.limit, cursor: p.cursor, ...params });
    const traceDates = dates(query, "fromTimestamp", "toTimestamp");
    const obsDates = dates(query, "fromStartTime", "toStartTime");
    if (resource === "metrics") {
      const toTimestamp = traceDates.toTimestamp || new Date().toISOString();
      const fromTimestamp = traceDates.fromTimestamp || new Date(Date.now() - 7 * 86400000).toISOString();
      const params = {
        view: "observations", metrics: dashboardMetrics, dimensions: [],
        filters: query.get("environment") ? [matches("environment", query.get("environment"))] : [],
        timeDimension: { granularity: "auto" }, fromTimestamp, toTimestamp,
      };
      const getMetrics = async (path) => {
        const [totals, series] = await Promise.all([
          get(path, { query: JSON.stringify({ ...params, timeDimension: undefined }) }),
          get(path, { query: JSON.stringify(params) }),
        ]);
        return { totals: totals.data?.[0] || {}, series: series.data || [] };
      };
      try {
        return await getMetrics(apiMode === "v2" ? "/v2/metrics" : "/metrics");
      } catch (error) {
        if (apiMode !== "v2" || !unavailable(error)) throw error;
        return getMetrics("/metrics");
      }
    }

    if (resource === "traces" || resource === "observations" || resource === "sessions") {
      if (apiMode === "v2") {
        const isTrace = resource === "traces";
        const isSession = resource === "sessions";
        const p = isSession ? pageInfo(query, 60) : paging;
        const rootOnly = (isTrace || isSession) && !query.get("model") && !query.get("level");
        const raw = await obsPage({ ...obsDates, isRootObservation: rootOnly ? true : undefined,
          filter: filters(query, { isTrace, isSession }) }, p);
        const data = result(raw, p, "v2");
        if (isTrace) data.rows = traceRows(data.rows);
        if (isSession) data.rows = sessionRows(data.rows);
        return data;
      }
      const params = { page: paging.page, limit: paging.limit, environment: query.get("environment") };
      if (resource === "sessions") return result(await get("/sessions", { ...params, ...traceDates }), paging, "v1");
      const isTrace = resource === "traces";
      if (isTrace && query.get("model")) {
        throw new HttpError(400, "In legacy mode, use the Observations tab to filter by model.");
      }
      return result(await get("/" + resource, {
        ...params, ...(isTrace ? { ...traceDates, fields: "core,metrics", orderBy: "timestamp.desc" } : obsDates),
        filter: filters(query, { isTrace, legacy: true, dateRange: isTrace ? traceDates : obsDates }),
      }), paging, "v1");
    }

    if (resource === "trace" || resource === "observation" || resource === "session") {
      const id = identifier(query, "id");
      if (apiMode === "v1") {
        if (resource === "trace") {
          const trace = await get("/traces/" + encodeURIComponent(id));
          return { trace, rows: Array.isArray(trace.observations) ? trace.observations.filter((row) => row && typeof row === "object") : [], next: false, source: "v1" };
        }
        if (resource === "observation") return { observation: await get("/observations/" + encodeURIComponent(id)) };
        const session = await get("/sessions/" + encodeURIComponent(id));
        return { session, rows: session.traces || [], next: false, source: "v1" };
      }
      if (resource === "observation") {
        let cursor;
        for (let i = 0; i < 4; i++) {
          const raw = await obsPage({
            traceId: query.get("traceId"), filter: JSON.stringify([matches("id", id)]), limit: 1, cursor, ...obsDates,
            fields: "basic,time,io,metadata,model,usage,prompt,metrics,trace_context",
          });
          if (raw.data?.length) return { observation: raw.data[0] };
          if (!raw.meta?.cursor || raw.meta.cursor === cursor) throw new HttpError(404, "Observation not found.");
          cursor = raw.meta.cursor;
        }
        throw new HttpError(503, "Langfuse did not find the observation within the scan limit.");
      }
      if (resource === "session") {
        const data = result(await obsPage({ sessionId: id, isRootObservation: true }), paging, "v2");
        return { ...data, session: { id }, rows: traceRows(data.rows) };
      }
      return result(await obsPage({ traceId: id, fields: "basic,time,model,usage,metrics,trace_context,prompt" }), paging, "v2");
    }

    if (resource === "scores") {
      const params = { ...traceDates, limit: paging.limit, name: query.get("name"), environment: query.get("environment") };
      try {
        return result(await get("/v3/scores", { ...params, cursor: paging.cursor }), paging, "v2");
      } catch (error) {
        if (!unavailable(error) || paging.cursor) throw error;
        return result(await get("/v2/scores", { ...params, page: paging.page }), paging, "v1");
      }
    }
    throw new HttpError(404, "Unknown resource.");
  };
}
