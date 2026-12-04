import { HttpError } from "./langfuse.mjs";

const services = [
  ["chat-completion", "gpt-4.1-mini", "Assistant request", "production"],
  ["rag-pipeline", "claude-sonnet-4-5", "Knowledge retrieval", "production"],
  ["classify-intent", "gpt-4o-mini", "Intent classification", "production"],
  ["support-agent", "claude-sonnet-4-5", "Support assistant", "production"],
  ["generate-summary", "gpt-4.1-mini", "Document summary", "staging"],
  ["answer-query", "gemini-2.5-flash", "Search response", "production"],
  ["extract-entities", "gpt-4o-mini", "Entity extraction", "production"],
  ["evaluation-run", "gpt-4.1", "Response evaluation", "staging"],
  ["route-request", "gpt-4.1-mini", "Request routing", "production"],
  ["tool-invocation", "claude-sonnet-4-5", "Tool invocation", "production"],
  ["embed-documents", "text-embedding-3-small", "Document embeddings", "production"],
  ["conversation-turn", "gpt-4.1-mini", "Conversation turn", "production"],
];

const anchor = Date.now() - 120000;
const traces = Array.from({ length: 64 }, (_, i) => {
  const [name, model, title, environment] = services[i % services.length];
  const timestamp = new Date(anchor - i * 247000).toISOString();
  const id = `a${(0x781cf5 + i * 139601).toString(16)}1ce94f42bef8${String(i).padStart(4, "0")}`;
  const latency = [1.23, 2.48, .62, 3.14, 1.86, 1.07, .84, 2.32, .43, 1.67, .38, 1.54][i % 12];
  const total = 460 + (i * 253) % 3260;
  const level = i % 11 === 3 ? "ERROR" : i % 13 === 8 ? "WARNING" : "DEFAULT";
  return {
    id, traceId: id, name, model, environment, timestamp, startTime: timestamp, latency, level,
    endTime: new Date(Date.parse(timestamp) + latency * 1000).toISOString(),
    totalCost: level === "ERROR" ? 0 : total * .0000016,
    usageDetails: { input: Math.floor(total * .8), output: Math.ceil(total * .2), total },
    userId: `user_${1042 + (i % 9) * 13}`, sessionId: `session_${1001 + Math.floor(i / 3)}`,
    rootId: id + "-root", tags: i % 4 === 0 ? ["chat", "v2"] : i % 4 === 1 ? ["rag"] : [],
    input: { messages: [{ role: "user", content: "What is included in my subscription?" }] },
    output: { response: "Your subscription includes access to the dashboard and priority support.", workflow: title },
    metadata: { source: "demo", workflow: name, region: "us-east-1" },
  };
});

function observations(trace) {
  const start = Date.parse(trace.timestamp);
  const span = (suffix, type, name, offset, length, extra = {}) => ({
    traceId: trace.id, id: trace.id + "-" + suffix, type, name,
    startTime: new Date(start + offset).toISOString(), endTime: new Date(start + offset + length).toISOString(),
    latency: length / 1000, parentObservationId: suffix === "root" ? null : trace.rootId,
    level: "DEFAULT", environment: trace.environment, sessionId: trace.sessionId, userId: trace.userId,
    ...extra,
  });
  return [
    span("root", "CHAIN", trace.name, 0, trace.latency * 1000, { isRootObservation: true, input: trace.input, output: trace.output, metadata: trace.metadata }),
    span("prepare", "SPAN", "prepare-context", 8, 52, { input: { user: trace.userId }, output: { context: "Subscription help center" } }),
    span("retrieve", "RETRIEVER", "retrieve-documents", 68, 120, { output: [{ source: "plans.md", relevance: .94 }] }),
    span("generate", "GENERATION", "generate-response", 190, trace.latency * 1000 - 220, {
      model: trace.model, level: trace.level, statusMessage: trace.level === "ERROR" ? "503: Model provider timed out" : null,
      usageDetails: trace.usageDetails, totalCost: trace.totalCost, timeToFirstToken: .19, input: trace.input,
      output: trace.level === "ERROR" ? null : trace.output, metadata: { temperature: .2 }, promptName: "support/response", promptVersion: 3,
    }),
    span("done", "EVENT", "request-completed", trace.latency * 1000 - 18, 12, { output: { status: trace.level === "ERROR" ? "error" : "complete" } }),
  ];
}

const prompts = [
  { name: "support/response", type: "chat", versions: [1, 2, 3], labels: ["production", "latest"], tags: ["support"], lastUpdatedAt: new Date(anchor).toISOString() },
  { name: "rag/retrieval-query", type: "text", versions: [1, 2], labels: ["production", "latest"], tags: ["rag"], lastUpdatedAt: new Date(anchor - 86400000).toISOString() },
  { name: "classify-intent", type: "text", versions: [1, 2, 3, 4], labels: ["staging", "latest"], tags: ["routing"], lastUpdatedAt: new Date(anchor - 172800000).toISOString() },
];

function page(rows, query) {
  const size = Math.min(100, Math.max(1, Number(query.get("limit")) || 25));
  const from = (Math.max(1, Number(query.get("page")) || 1) - 1) * size;
  return { rows: rows.slice(from, from + size), next: rows.length > from + size, total: rows.length, source: "demo" };
}

function select(rows, query) {
  return rows.filter((row) => {
    for (const field of ["environment", "model", "level", "type", "userId", "sessionId"]) {
      if (query.get(field) && row[field] !== query.get(field)) return false;
    }
    if (query.get("name") && !row.name?.toLowerCase().includes(query.get("name").toLowerCase())) return false;
    const date = row.timestamp || row.startTime || row.lastSeen || row.lastUpdatedAt;
    if (query.get("from") && date < query.get("from")) return false;
    if (query.get("to") && date > query.get("to")) return false;
    return true;
  });
}

const summary = (row) => {
  const { input, output, metadata, ...fields } = row;
  return fields;
};

export function demo(resource, query) {
  const id = query.get("id");
  switch (resource) {
    case "project": return { data: [{ id: "demo", name: "LLM Observability" }] };
    case "traces": return page(select(traces, query).map(summary), query);
    case "observations": return page(select(traces.flatMap(observations), query).map(summary), query);
    case "sessions": {
      const sessions = traces.filter((_, i) => i % 3 === 0).map((trace) => ({
        id: trace.sessionId, userId: trace.userId, environment: trace.environment, lastSeen: trace.timestamp,
        traceCount: traces.filter((row) => row.sessionId === trace.sessionId).length,
      }));
      return page(select(sessions, query), query);
    }
    case "session": return { session: { id }, ...page(traces.filter((row) => row.sessionId === id).map(summary), query) };
    case "trace": {
      const trace = traces.find((row) => row.id === id);
      if (trace) return { trace, ...page(observations(trace).map(summary), query) };
      break;
    }
    case "observation": {
      const trace = traces.find((row) => id?.startsWith(row.id + "-"));
      const observation = trace && observations(trace).find((row) => row.id === id);
      if (observation) return { observation };
      break;
    }
    case "scores": return page(select(traces.slice(0, 18).map((trace, i) => ({
      id: "score-" + i, name: i % 2 ? "helpfulness" : "correctness", value: i % 5 ? .95 : .72,
      dataType: "NUMERIC", timestamp: trace.timestamp, traceId: trace.id, environment: trace.environment, source: "EVAL",
    })), query), query);
    case "prompts": return page(select(prompts, query).filter((row) =>
      (!query.get("label") || row.labels.includes(query.get("label"))) &&
      (!query.get("tag") || row.tags.includes(query.get("tag")))), query);
    case "prompt": {
      const prompt = prompts.find((row) => row.name === query.get("name"));
      if (!prompt) break;
      const { versions, labels, ...metadata } = prompt;
      const version = Number(query.get("version")) || versions.at(-1);
      if (!versions.includes(version)) break;
      return { ...metadata, version, labels: version === versions.at(-1) ? labels : [],
        prompt: prompt.type === "chat" ? [
          { role: "system", content: "You are a support assistant. Answer using the supplied context." },
          { role: "user", content: "{{question}}" },
        ] : "Use the supplied context to answer: {{question}}",
        config: { temperature: .2, model: "gpt-4.1-mini" },
      };
    }
    case "metrics": {
      const data = select(traces, query);
      const totals = {
        count_count: data.length * 5,
        sum_totalTokens: data.reduce((sum, row) => sum + row.usageDetails.total, 0),
        sum_totalCost: data.reduce((sum, row) => sum + row.totalCost, 0),
        p95_latency: data.map((row) => row.latency * 1000).sort((a, b) => a - b)[Math.ceil(data.length * .95) - 1] || 0,
      };
      const groups = Map.groupBy(data, (row) => row.timestamp.slice(0, 10));
      const series = [...groups.entries()].reverse().map(([time, rows]) => ({
        time, count_count: rows.length * 5,
        sum_totalTokens: rows.reduce((sum, row) => sum + row.usageDetails.total, 0),
        sum_totalCost: rows.reduce((sum, row) => sum + row.totalCost, 0),
        p95_latency: rows.map((row) => row.latency * 1000).sort((a, b) => a - b)[Math.ceil(rows.length * .95) - 1],
      }));
      return { totals, series };
    }
  }
  throw new HttpError(404, "This demo item does not exist.");
}
