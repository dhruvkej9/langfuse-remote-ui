import { dataTable, observationTree, observationTimeline, projectNavigation, detailTitle, detailFields, detailMetrics } from "./upstream.js";
const paths = {
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  home: '<path d="m3 10 9-7 9 7v10H3z"/><path d="M9 20v-6h6v6"/>',
  chart: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M8 16v-4m4 4V8m4 8v-6"/>',
  tracing: '<path d="M4 5h7M4 5v13h5M4 11h5m5-6h6m-8 6h8m-8 7h8"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/>',
  prompt: '<path d="M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10zM13 3v7h7m-12 4-1 2 1 2m8-4 1 2-1 2"/>',
  score: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="m9 15 6-6m-6 0h.01M15 15h.01"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/><circle cx="12" cy="12" r="7"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>',
  moon: '<path d="M20.9 13.3A8.8 8.8 0 1 1 10.7 3.1 7 7 0 0 0 20.9 13.3z"/>',
  chevron: '<path d="m9 18 6-6-6-6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  left: '<path d="m15 18-6-6 6-6"/>',
  search: '<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 4 4"/>',
  filter: '<path d="M4 7h16M7 12h10m-7 5h4"/>',
  columns: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M9 5v14m6-14v14"/>',
  calendar: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4m8-4v4M4 10h16"/>',
  refresh: '<path d="M20 7v5h-5M4 17v-5h5"/><path d="M5 8a8 8 0 0 1 13-2l2 6M4 12l2 6a8 8 0 0 0 13-2"/>',
  external: '<path d="M13 4h7v7m0-7-9 9m7 0v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5"/>',
  trace: '<circle cx="6" cy="5" r="2"/><circle cx="6" cy="19" r="2"/><circle cx="18" cy="12" r="2"/><path d="M6 7v10m0-8c0 3 3 3 10 3"/>',
  box: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3zm0 9 8-4.5M12 12 4 7.5m8 4.5v9"/>',
  bolt: '<path d="m13 2-9 12h7l-1 8 10-12h-7z"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  hash: '<path d="M10 4 8 20m8-16-2 16M4 9h16M3 15h16"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 5V4H4v12h1"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  alert: '<path d="M12 3 2 20h20L12 3zm0 6v5m0 3h.01"/>',
  link: '<path d="m10 14 4-4M8 16l-1 1a3 3 0 1 1-4-4l4-4a3 3 0 0 1 4 0m2 6a3 3 0 0 0 4 0l4-4a3 3 0 0 0-4-4l-1 1"/>',
  tag: '<path d="M3 4h8l10 10-7 7L4 11zM8 8h.01"/>',
  list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
  timeline: '<path d="M4 4v16m5-13h9M7 12h9m-4 5h8"/>',
};
const SVG = "http://www.w3.org/2000/svg";
function svg(tag, attributes = {}) {
  const item = document.createElementNS(SVG, tag);
  for (const [key, value] of Object.entries(attributes)) item.setAttribute(key, value);
  return item;
}
function icon(name) {
  const item = svg("svg", { viewBox: "0 0 24 24", class: "icon", fill: "none", stroke: "currentColor",
    "stroke-width": "1.75", "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" });
  item.innerHTML = paths[name] || paths.info;
  return item;
}
function el(tag, className, ...children) {
  const item = document.createElement(tag);
  if (className) item.className = className;
  item.append(...children.flat().filter((child) => child != null));
  return item;
}
function button(text, glyph, action, style = "button") {
  const item = el("button", style, glyph ? icon(glyph) : null, text);
  item.type = "button";
  if (action) item.addEventListener("click", action);
  return item;
}
function iconButton(label, glyph, action, style = "icon-button") {
  const item = button(null, glyph, action, style);
  item.title = label;
  item.setAttribute("aria-label", label);
  return item;
}
function link(text, href, className, glyph) {
  const item = el("a", className, glyph ? icon(glyph) : null, text);
  item.href = href;
  return item;
}
function external(text, href) {
  const item = link(text, href, "button", "external");
  item.target = "_blank";
  item.rel = "noreferrer";
  return item;
}
function pill(text, kind = "") {
  return el("span", "pill " + kind, String(text));
}
function selectControl(label, options, value, change) {
  const select = el("select");
  select.setAttribute("aria-label", label);
  for (const [key, text] of options) {
    const option = el("option", "", text);
    option.value = key;
    select.append(option);
  }
  select.value = value;
  select.addEventListener("change", () => change(select.value));
  return el("span", "select-wrap", select, icon("down"));
}

const main = document.querySelector("#main");
const drawer = document.querySelector("#drawer");
const editor = document.querySelector("#editor");
const sidebar = document.querySelector("#sidebar");
const topbar = document.querySelector("#topbar");
const pages = {
  home: "Home", traces: "Tracing", observations: "Tracing", sessions: "Sessions",
  prompts: "Prompts", scores: "Scores", explorer: "API explorer", connections: "Connections",
};
const navGroups = [
  ["", [["home", "Home", "home"]]],
  ["Observability", [["traces", "Tracing", "tracing"], ["sessions", "Sessions", "clock"]]],
  ["Context management", [["prompts", "Prompts", "prompt"]]],
  ["Evaluation", [["scores", "Scores", "score"]]],
  ["Project", [["explorer", "API explorer", "list"]]],
];
const defaultFilters = () => ({ range: "24h", limit: "25" });
let connections = [];
let connection;
let project;
let connectionStatus = "loading";
let currentPage;
let currentKey;
let filters = defaultFilters();
let hiddenColumns = new Set();
let page = 1;
let cursors = [null];
let snapshotTo = new Date();
let listController;
let projectController;
let detailController;
let contentController;
let activeDetail;
let resultZone;
let summaryNote;
let searchTimer;
let toastTimer;

const prettyNumber = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 });
const shortDate = new Intl.DateTimeFormat(undefined, { month: "short", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" });
const isNumber = (value) => typeof value === "number" && Number.isFinite(value);
const number = (value) => isNumber(value) ? prettyNumber.format(value) : "—";
const timestamp = (value) => value && Number.isFinite(Date.parse(value)) ? shortDate.format(new Date(value)) : "—";
const duration = (value) => isNumber(value) && value >= 0 ? value < 1 ? `${Math.round(value * 1000)} ms` : `${value.toFixed(2)} s` : "—";
const cost = (value) => isNumber(value) && value >= 0 ? "$" + value.toFixed(value < .01 && value > 0 ? 6 : 4) : "—";
const tokens = (row) => row.usageDetails?.total ?? row.usage?.total ?? row.totalTokens;
const rowCost = (row) => {
  const value = row.totalCost ?? row.calculatedTotalCost ?? row.costDetails?.total ?? row.totalPrice;
  return typeof value === "string" && value.length ? Number(value) : value;
};
const rowLatency = (row) => row.latency ?? (row.endTime && row.startTime ? (Date.parse(row.endTime) - Date.parse(row.startTime)) / 1000 : undefined);
const shortId = (value) => value?.length > 14 ? value.slice(0, 12) + "…" : value || "—";
const projectName = () => project?.name || connection?.name || "Langfuse";
const isTracing = () => currentPage === "traces" || currentPage === "observations";

const BASE = new URL(".", import.meta.url).pathname.replace(/\/$/, "");
function route(pageName, options = {}) {
  const params = new URLSearchParams();
  if (connection && connection.id !== connections[0]?.id) params.set("c", connection.id);
  for (const [key, value] of Object.entries(options)) if (value) params.set(key, value);
  return BASE + "/" + pageName + (params.size ? "?" + params : "");
}
function go(href, replace = false) {
  if (location.pathname + location.search === href) return;
  if (replace) history.replaceState(null, "", href);
  else history.pushState(null, "", href);
  updateRoute();
}
function detailHref(kind, id, extra = {}) {
  return route(currentPage, { kind, id, ...extra });
}
function toast(message) {
  clearTimeout(toastTimer);
  const zone = document.querySelector("#toast");
  zone.replaceChildren(el("span", "toast", message));
  toastTimer = setTimeout(() => zone.replaceChildren(), 2400);
}
async function copy(value) {
  try { await navigator.clipboard.writeText(value); toast("Copied"); }
  catch { toast("Clipboard unavailable"); }
}
async function api(resource, params = {}, options = {}) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (value !== undefined && value !== null && value !== "") query.set(key, value);
  const response = await fetch("api/" + encodeURIComponent(connection.id) + "/" + resource + (query.size ? "?" + query : ""), {
    signal: options.signal,
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Request failed.");
  return data;
}

const saved = {
  get(key) { try { return localStorage.getItem(key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(key, value); } catch {} },
};
let dark = saved.get("langfuse-theme") === "dark";
function updateTheme() {
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  const theme = document.querySelector("#theme-button");
  theme.replaceChildren(icon(dark ? "sun" : "moon"), dark ? "Light mode" : "Dark mode");
  theme.onclick = () => { dark = !dark; saved.set("langfuse-theme", dark ? "dark" : "light"); updateTheme(); };
}
updateTheme();

function renderShell() {
  const chosen = el("select");
  chosen.setAttribute("aria-label", "Project connection");
  for (const item of connections) {
    const option = el("option", "", item.id === connection.id ? projectName() : item.name);
    option.value = item.id;
    chosen.append(option);
  }
  chosen.value = connection.id;
  chosen.onchange = () => {
    const params = new URLSearchParams();
    if (chosen.value !== connections[0].id) params.set("c", chosen.value);
    go(location.pathname + (params.size ? "?" + params : ""));
  };
  document.querySelector("#project-switcher").replaceChildren(el("div", "project-select",
    el("span", "project-symbol", projectName().trim().charAt(0).toUpperCase() || "L"),
    el("span", "project-title", projectName(), el("span", "project-subtitle", connection.demo ? "Demo project" : "Langfuse project")),
    icon("down"), chosen));
  const navigation = document.querySelector("#navigation");
  navigation.replaceChildren(projectNavigation(navGroups,
    name => name === currentPage || (name === "traces" && isTracing()), route, icon));
  const settings = document.querySelector("#settings-link");
  settings.href = route("connections");
  settings.replaceChildren(icon("settings"), "Connections");
  if (currentPage === "connections") settings.setAttribute("aria-current", "page");
  else settings.removeAttribute("aria-current");
  const text = connection.demo ? "Demo data" : { loading: "Connecting", ok: "API connected", error: "Connection error" }[connectionStatus];
  const status = el("span", "source", el("span", "status-dot " + (connection.demo ? "demo" : connectionStatus)), text);
  const menu = iconButton("Toggle navigation", "menu", () => sidebar.classList.toggle("mobile-open"), "icon-button plain mobile-menu");
  topbar.replaceChildren(menu, el("span", "crumb-project", projectName()), el("span", "slash", "/"),
    el("span", "crumb-page", pages[currentPage]), el("span", "spacer"), status);
}

async function loadProject() {
  projectController?.abort();
  const controller = new AbortController();
  projectController = controller;
  try {
    const data = await api("project", {}, { signal: controller.signal });
    if (controller.signal.aborted) return;
    project = data.data?.[0];
    connectionStatus = "ok";
  } catch {
    if (controller.signal.aborted) return;
    connectionStatus = "error";
  }
  renderShell();
  if (currentPage === "connections") renderConnections();
}

function updateRoute() {
  if (!connections.length) return;
  const url = new URL(location.href);
  const selected = connections.find((item) => item.id === url.searchParams.get("c")) || connections[0];
  const name = url.pathname.slice(BASE.length + 1).replace(/\/$/, "");
  const nextPage = Object.hasOwn(pages, name) ? name : "traces";
  const connectionChanged = connection !== selected;
  if (connectionChanged) {
    connection = selected;
    project = undefined;
    connectionStatus = "loading";
  }
  const key = selected.id + "/" + nextPage;
  if (key !== currentKey) {
    currentKey = key;
    currentPage = nextPage;
    filters = defaultFilters();
    hiddenColumns = new Set();
    page = 1;
    cursors = [null];
    snapshotTo = new Date();
    clearTimeout(searchTimer);
    listController?.abort();
    sidebar.classList.remove("mobile-open");
    document.title = pages[currentPage] + " · Langfuse Remote UI";
    renderShell();
    renderPage();
  }
  if (connectionChanged) loadProject();
  const id = url.searchParams.get("id");
  const kind = url.searchParams.get("kind");
  const traceId = url.searchParams.get("trace");
  const start = url.searchParams.get("start");
  if (id && ["trace", "observation", "session", "prompt"].includes(kind)) {
    const detailKey = JSON.stringify([key, kind, id, traceId]);
    if (activeDetail?.key !== detailKey) openDetail({ key: detailKey, kind, id, traceId, start });
  } else if (drawer.open) {
    abortDetail();
    drawer.close();
  }
}
window.addEventListener("popstate", updateRoute);
document.addEventListener("click", (event) => {
  const anchor = event.target.closest("a[href]");
  if (!anchor || anchor.target || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const target = new URL(anchor.href);
  if (target.origin !== location.origin || !target.pathname.startsWith(BASE + "/") || !Object.hasOwn(pages, target.pathname.slice(BASE.length + 1))) return;
  event.preventDefault();
  go(target.pathname + target.search);
});

function empty(title, description, glyph = "trace", retry) {
  return el("div", "empty", icon(glyph), el("h3", "", title),
    description ? el("p", "", description) : null, retry ? button("Retry", "refresh", retry) : null);
}
function heading(name, actions = [], help) {
  const title = el("div", "title-group", el("h1", "", name));
  if (help) {
    const docs = link("", help, "icon-button plain small", "info");
    docs.target = "_blank";
    docs.rel = "noreferrer";
    docs.setAttribute("aria-label", "Documentation");
    docs.title = "Documentation";
    title.append(docs);
  }
  return el("div", "page-heading", title, el("div", "heading-actions", actions));
}
function tabs() {
  return el("div", "tabbar", [["traces", "Traces", "trace"], ["observations", "Observations", "box"]].map(([name, label, glyph]) => {
    const item = link(label, route(name), "tab" + (currentPage === name ? " active" : ""), glyph);
    if (currentPage === name) item.setAttribute("aria-current", "page");
    return item;
  }));
}
const rangeOptions = [["1h", "Last hour"], ["24h", "Last 24 hours"], ["7d", "Last 7 days"], ["30d", "Last 30 days"], ["all", "All time"], ["custom", "Custom range"]];
function queryFilters() {
  const { range, from, to, limit, minCost, maxCost, ...values } = filters;
  const amount = (value) => value === "" || value == null ? undefined : Number(value);
  const costFilters = [];
  if (Number.isFinite(amount(minCost))) costFilters.push({ type: "number", column: "totalCost", operator: ">=", value: amount(minCost) });
  if (Number.isFinite(amount(maxCost))) costFilters.push({ type: "number", column: "totalCost", operator: "<=", value: amount(maxCost) });
  if (costFilters.length) values.filter = JSON.stringify(costFilters);
  const relative = { "1h": 3600e3, "24h": 86400e3, "7d": 604800e3, "30d": 2592000e3 }[range];
  const date = (value) => value && Number.isFinite(Date.parse(value)) ? new Date(value).toISOString() : undefined;
  if (relative) {
    values.from = new Date(snapshotTo.getTime() - relative).toISOString();
    values.to = snapshotTo.toISOString();
  } else if (range === "custom") {
    values.from = date(from);
    values.to = date(to);
  }
  return { ...values, limit, page, cursor: cursors[page - 1] };
}
function refresh(reset = true) {
  if (reset) {
    page = 1;
    cursors = [null];
    snapshotTo = new Date();
  }
  loadRows();
}
function field(label, name, type = "text", value = "") {
  const item = el("input");
  item.name = name;
  item.type = type;
  item.value = value;
  return el("label", "field", label, item);
}
function fieldSelect(label, name, options, value) {
  const wrapped = selectControl(label, options, value, () => {});
  wrapped.querySelector("select").name = name;
  return el("label", "field", label, wrapped);
}
function filterPanel() {
  const form = el("form", "filter-panel");
  form.hidden = true;
  const options = currentPage === "prompts" ? [["Label", "label"], ["Tag", "tag"]]
    : [["Environment", "environment"], ...(isTracing() ? [["Model", "model"], ["User ID", "userId"], ["Session ID", "sessionId"],
      ["Min cost ($)", "minCost"], ["Max cost ($)", "maxCost"]] : [])];
  for (const [text, key] of options) form.append(field(text, key, "text", filters[key] || ""));
  if (isTracing()) form.append(fieldSelect("Level", "level",
    [["", "Any level"], ["ERROR", "Error"], ["WARNING", "Warning"], ["DEFAULT", "Default"], ["DEBUG", "Debug"]], filters.level || ""));
  if (currentPage === "observations") form.append(fieldSelect("Type", "type",
    [["", "Any type"], ...["GENERATION", "SPAN", "EVENT", "AGENT", "CHAIN", "TOOL", "RETRIEVER", "EVALUATOR", "EMBEDDING", "GUARDRAIL"].map((value) => [value, value])], filters.type || ""));
  const from = field("From", "from", "datetime-local", filters.from);
  const to = field("To", "to", "datetime-local", filters.to);
  from.hidden = to.hidden = currentPage === "prompts" || filters.range !== "custom";
  form.append(from, to);
  const apply = button("Apply", null, null, "button primary");
  apply.type = "submit";
  form.append(apply, button("Clear", null, () => {
    for (const input of form.querySelectorAll("input,select")) {
      input.value = "";
      delete filters[input.name];
    }
    refresh();
  }, "button plain"));
  form.onsubmit = (event) => {
    event.preventDefault();
    const range = filters.range === "custom";
    for (const [key, value] of new FormData(form)) {
      if (range || !["from", "to"].includes(key)) filters[key] = value.trim();
    }
    refresh();
  };
  return form;
}

function viewPicker() {
  const key = JSON.stringify(["views", connection.id, currentPage]);
  let views;
  try { views = JSON.parse(saved.get(key) || "[]"); } catch { views = []; }
  if (!Array.isArray(views)) views = [];
  const options = [["", "Views"], ["default", "Reset view"], ...views.map((item, i) => [String(i), item.name]), ["save", "Save current view…"]];
  if (views.length) options.push(["delete", "Delete saved view…"]);
  return selectControl("Saved views", options, "", (value) => {
    if (value === "save") {
      editorDialog("Save current view", [field("View name", "name")], "Save", async ({name}) => {
        name = name.trim();
        if (!name) throw new Error("Enter a view name.");
        views = views.filter(item => item.name !== name);
        views.push({name, filters: {...filters}, columns: [...hiddenColumns]});
        saved.set(key, JSON.stringify(views));
        renderPage();
      });
    } else if (value === "delete") {
      editorDialog("Delete saved view", [fieldSelect("View", "index", views.map((item, i) => [String(i), item.name]), "0")], "Delete", async ({index}) => {
        views.splice(Number(index), 1);
        saved.set(key, JSON.stringify(views));
        renderPage();
      });
    } else if (value) {
      const selection = value === "default" ? null : views[Number(value)];
      filters = {...defaultFilters(), ...selection?.filters};
      hiddenColumns = new Set(selection?.columns || []);
      renderPage();
    }
  });
}
function renderPage() {
  if (currentPage === "explorer") return renderExplorer();
  if (currentPage === "connections") return renderConnections();
  const actions = [iconButton("Refresh", "refresh", () => refresh())];
  const help = isTracing() ? "https://langfuse.com/docs/observability/data-model" :
    currentPage === "prompts" ? "https://langfuse.com/docs/prompt-management/overview" : undefined;
  const tableColumns = columnsFor(currentPage);
  const panel = filterPanel();
  const columnPanel = el("div", "filter-panel column-options");
  columnPanel.hidden = true;
  for (const column of tableColumns.slice(1)) {
    const checkbox = el("input");
    checkbox.type = "checkbox";
    checkbox.checked = !hiddenColumns.has(column[0]);
    checkbox.onchange = () => {
      if (checkbox.checked) hiddenColumns.delete(column[0]);
      else hiddenColumns.add(column[0]);
      if (lastList) renderRows(lastList);
    };
    columnPanel.append(el("label", "", checkbox, column[0]));
  }
  const filtersButton = button("Filters", "filter", () => {
    panel.hidden = !panel.hidden;
    filtersButton.setAttribute("aria-expanded", String(!panel.hidden));
  });
  filtersButton.setAttribute("aria-expanded", "false");
  const controls = el("div", "toolbar-group");
  if (["traces", "observations", "prompts", "scores"].includes(currentPage)) {
    const search = el("input");
    search.type = "search";
    search.placeholder = currentPage === "prompts" ? "Search prompts…" : "Search by name…";
    search.setAttribute("aria-label", "Search by name");
    search.value = filters.name || "";
    search.oninput = () => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => { filters.name = search.value.trim(); refresh(); }, 320);
    };
    search.onkeydown = (event) => {
      if (event.key === "Enter") {
        clearTimeout(searchTimer);
        filters.name = search.value.trim();
        refresh();
      }
    };
    controls.append(el("label", "search", icon("search"), search));
  }
  controls.append(filtersButton);
  const right = el("div", "toolbar-group");
  if (currentPage !== "prompts") {
    const ranges = currentPage === "home" ? rangeOptions.filter(([value]) => value !== "all") : rangeOptions;
    actions.unshift(selectControl("Time range", ranges, filters.range, (value) => {
      filters.range = value;
      panel.querySelector("[name=from]").parentElement.hidden = value !== "custom";
      panel.querySelector("[name=to]").parentElement.hidden = value !== "custom";
      if (value === "custom") {
        panel.hidden = false;
        filtersButton.setAttribute("aria-expanded", "true");
      } else refresh();
    }));
  }
  if (tableColumns.length) {
    const columns = button("Columns", "columns", () => {
      columnPanel.hidden = !columnPanel.hidden;
      columns.setAttribute("aria-expanded", String(!columnPanel.hidden));
    });
    columns.setAttribute("aria-expanded", "false");
    const densityKey = "row-height-" + currentPage;
    const sizes = [["s", "Small"], ["m", "Medium"], ["l", "Large"]];
    const storedSize = saved.get(densityKey);
    const size = sizes.some(([key]) => key === storedSize) ? storedSize : "s";
    main.dataset.rowHeight = size;
    right.append(viewPicker(), selectControl("Row height", sizes, size, (value) => {
      saved.set(densityKey, value);
      main.dataset.rowHeight = value;
    }), columns);
  }
  summaryNote = el("p", "dataset-caption");
  summaryNote.hidden = true;
  resultZone = el("section", tableColumns.length ? "stack list-zone" : "stack");
  main.replaceChildren(heading(pages[currentPage], actions, help), isTracing() ? tabs() : "",
    el("div", "toolbar", controls, right), panel, columnPanel, summaryNote, resultZone);
  refresh();
}

async function renderExplorer() {
  const controller = new AbortController();
  listController = controller;
  main.replaceChildren(heading("API explorer"));
  try {
    const response = await fetch("api/operations", {signal: controller.signal});
    if (!response.ok) throw new Error("Could not load the API catalog.");
    const operations = await response.json();
    if (controller.signal.aborted) return;
    const select = el("select");
    select.setAttribute("aria-label", "API operation");
    for (const [i, op] of operations.entries()) {
      const option = el("option", "", op.method + " " + op.path + (op.legacy ? " (legacy)" : ""));
      option.value = String(i);
      select.append(option);
    }
    const fields = el("div", "stack");
    const output = el("div");
    const form = el("form", "card stack", el("label", "field", "Project API operation", select), fields);
    function configure() {
      const op = operations[Number(select.value)];
      const key = op.method + " " + op.path;
      const inputs = op.params.map(param => {
        const input = field(param.name + (param.required ? " *" : ""), param.name, "text", param.name === "limit" ? "25" : "");
        input.querySelector("input").required = param.required;
        return input;
      });
      const execute = button("Run query", null, null, "button primary");
      execute.type = "submit";
      execute.disabled = connection.demo;
      const reason = connection.demo ? "Select a live Langfuse connection to execute requests." : "";
      const params = el("div", "properties", inputs);
      fields.replaceChildren(el("p", "", op.description), params,
        el("div", "heading-actions", execute, external("API reference", "https://api.reference.langfuse.com/")), el("p", "dim", reason));
      output.replaceChildren();
      form.onsubmit = async event => {
        event.preventDefault();
        if (execute.disabled) return;
        execute.disabled = select.disabled = true;
        try {
          const values = Object.fromEntries(new FormData(form));
          for (const param of op.params) if (param.type === "array" && values[param.name]) values[param.name] = JSON.parse(values[param.name]);
          const data = await api("explore", {operation: key, params: JSON.stringify(values)}, {signal: controller.signal});
          if (!controller.signal.aborted) output.replaceChildren(codeBlock("Response", data));
        } catch (error) {
          if (!controller.signal.aborted) output.replaceChildren(el("p", "error-banner", error.message));
        } finally { execute.disabled = select.disabled = false; }
      };
    }
    select.onchange = configure;
    configure();
    main.append(form, output);
  } catch (error) {
    if (!controller.signal.aborted) main.append(el("p", "error-banner", error.message));
  }
}
function renderConnections() {
  if (currentPage !== "connections") return;
  const status = connection.demo ? "Demo project" : connectionStatus === "ok" ? "Connected" : connectionStatus === "error" ? "Connection failed" : "Connecting";
  const card = el("div", "card stack",
    el("div", "heading-actions", el("h2", "", projectName()), pill(status, connectionStatus === "error" ? "error" : connection.demo ? "warn" : "good")),
    properties([["Connection", connection.id], ["API host", connection.host], ["API version", connection.apiVersion],
      ["Access", "Read only"], ["Project ID", project?.id]]));
  if (!connection.demo && project?.id) card.append(el("div", "", external("Open in Langfuse", connection.host + "/project/" + encodeURIComponent(project.id))));
  const setup = el("div", "card stack",
    el("h2", "", "Configure a connection"),
    el("p", "", "Set your project’s API keys and Cloud region in the server’s .env file, then restart the viewer."),
    codeBlock(".env", "LANGFUSE_HOST=https://cloud.langfuse.com\nLANGFUSE_PUBLIC_KEY=pk-lf-…\nLANGFUSE_SECRET_KEY=sk-lf-…"),
    el("p", "", "Use LANGFUSE_CONNECTIONS to configure additional projects. The README lists the settings and Cloud hosts."));
  const save = button("Add project", null, null, "button primary");
  save.type = "submit";
  const feedback = el("p", "dim");
  const addForm = el("form", "card stack",
    el("h2", "", "Add a project"),
    el("p", "", "Enter a project alias and its API keys. The keys are stored on the server and the project appears in the switcher."),
    field("Alias", "name", "text", ""),
    field("Public key", "publicKey", "text", "pk-lf-…"),
    field("Secret key", "secretKey", "password", ""),
    field("API host", "host", "text", "https://cloud.langfuse.com"),
    el("div", "heading-actions", save),
    feedback);
  addForm.onsubmit = async event => {
    event.preventDefault();
    save.disabled = true;
    feedback.replaceChildren();
    try {
      const response = await fetch("api/connections", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(Object.fromEntries(new FormData(addForm))),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || "Could not add the project.");
      location.reload();
    } catch (error) {
      feedback.replaceChildren(el("p", "error-banner", error.message));
    } finally {
      save.disabled = false;
    }
  };
  main.replaceChildren(heading("Connections", [button("Test connection", "refresh", () => {
    connectionStatus = "loading";
    renderShell();
    renderConnections();
    loadProject();
  })]), el("div", "stack", card, addForm, setup));
}

let lastList;
async function loadRows() {
  listController?.abort();
  const controller = new AbortController();
  listController = controller;
  lastList = undefined;
  const target = resultZone;
  const pageName = currentPage;
  const query = queryFilters();
  target.setAttribute("aria-busy", "true");
  target.replaceChildren(el("div", "table-frame", empty("Loading…")));
  summaryNote.hidden = true;
  try {
    const response = await api(pageName === "home" ? "metrics" : pageName, query, { signal: controller.signal });
    if (controller.signal.aborted) return;
    if (pageName === "home") renderMetrics(response, query);
    else {
      lastList = response;
      renderRows(response);
    }
  } catch (error) {
    if (controller.signal.aborted) return;
    target.replaceChildren(el("div", "table-frame", empty("Could not load " + (pageName === "home" ? "metrics" : pageName), error.message, "alert", () => refresh(false))));
  } finally {
    if (!controller.signal.aborted) target.removeAttribute("aria-busy");
  }
}

function statusPill(level) {
  if (!level) return "—";
  return pill({ DEFAULT: "Default", ERROR: "Error", WARNING: "Warning", DEBUG: "Debug" }[level] || level,
    { DEFAULT: "", ERROR: "error", WARNING: "warn", DEBUG: "info" }[level] || "");
}
function typePill(type) {
  return type ? pill(type, type === "GENERATION" ? "accent" : type === "EVENT" ? "info" : "") : "—";
}
function rowLink(text, href, glyph) {
  const item = link(text || "Untitled", href, "row-link");
  if (glyph) item.prepend(el("span", "row-marker", icon(glyph)));
  return item;
}
function detailsForRow(row) {
  switch (currentPage) {
    case "traces": return detailHref("trace", row.id);
    case "observations": return detailHref("observation", row.id, { trace: row.traceId, start: row.startTime });
    case "sessions": return detailHref("session", row.id);
    case "prompts": return detailHref("prompt", row.name);
    case "scores": return row.traceId ? detailHref("trace", row.traceId) : null;
  }
}
function columnsFor(name) {
  const date = (label, key) => [label, (row) => timestamp(row[key]), "", "clock"];
  const id = (label, key = "id") => [label, (row) => {
    const item = el("span", "mono", shortId(row[key]));
    if (row[key]) item.title = row[key];
    return item;
  }, "", "hash"];
  const nameColumn = (glyph) => ["Name", (row, href) => rowLink(row.name || row.id, href, glyph)];
  const environment = ["Environment", (row) => row.environment ? pill(row.environment, "outline") : "—"];
  const model = ["Model", (row) => el("span", "mono", row.model || "—")];
  const latency = ["Latency", (row) => duration(rowLatency(row)), "num"];
  const totalCost = ["Total cost", (row) => cost(rowCost(row)), "num"];
  const totalTokens = ["Tokens", (row) => number(tokens(row)), "num"];
  const status = ["Level", (row) => statusPill(row.level)];
  const user = ["User", (row) => el("span", "mono", row.userId || "—")];
  switch (name) {
    case "traces": return [date("Timestamp", "timestamp"), nameColumn("trace"), id("Trace ID"), status,
      latency, totalTokens, totalCost, environment, user];
    case "observations": return [date("Start time", "startTime"), nameColumn("box"), ["Type", (row) => typePill(row.type)],
      model, status, latency, totalTokens, totalCost, environment, id("Trace ID", "traceId")];
    case "sessions": return [["Session", (row, href) => rowLink(row.id, href, "clock")],
      ["Timestamp", (row) => timestamp(row.lastSeen || row.createdAt || row.timestamp), "", "clock"],
      environment, user, ["Traces on page", (row) => number(row.traceCount), "num"]];
    case "prompts": return [nameColumn("prompt"), ["Type", (row) => pill(row.type || "—")],
      ["Latest version", (row) => number(row.versions?.length ? Math.max(...row.versions) : row.version)],
      ["Labels", (row) => (row.labels || []).slice(0, 8).map((label) => pill(label, label === "production" ? "good" : "outline"))],
      ["Tags", (row) => (row.tags || []).slice(0, 8).map((tag) => pill(tag))], date("Updated", "lastUpdatedAt")];
    case "scores": return [date("Timestamp", "timestamp"), ["Name", (row, href) => href ? rowLink(row.name, href, "score") : row.name],
      ["Value", (row) => row.stringValue ?? String(row.value ?? "—"), "num"], ["Type", (row) => pill(row.dataType || "—")],
      ["Source", (row) => row.source || "—"], environment, id("Trace ID", "traceId")];
    default: return [];
  }
}
function table(rows, columns, hrefFor) {
  return dataTable(rows, columns, hrefFor, go, icon);
}
function renderRows(data) {
  const label = currentPage === "traces" ? "traces" : currentPage;
  summaryNote.hidden = !(data.source === "v2" && ["sessions", "traces"].includes(label));
  summaryNote.textContent = label === "sessions" ? "Sessions are grouped from the observations on each page." :
    filters.model || filters.level ? "Traces are grouped from matching observations on each page." : "Latest root observations from the Langfuse API.";
  const columns = columnsFor(currentPage).filter((column) => !hiddenColumns.has(column[0]));
  const rows = data.rows || [];
  const title = `${number(rows.length)} ${label}` + (isNumber(data.total) ? ` · ${number(data.total)} total` : "");
  const previous = iconButton("Previous page", "left", () => { page--; refresh(false); });
  const next = iconButton("Next page", "chevron", () => {
    cursors[page] = data.cursor || null;
    page++;
    refresh(false);
  });
  previous.disabled = page === 1;
  next.disabled = !data.next;
  resultZone.replaceChildren(
    rows.length ? table(rows, columns, detailsForRow) :
      el("div", "table-frame", empty("No " + label + " on this page",
        data.next ? "Continue to the next page." : "Try changing the filters or time range.")),
    el("div", "pagination", el("span", "", title), el("div", "pagination-controls",
      selectControl("Rows per page", [["10", "10 rows"], ["25", "25 rows"], ["50", "50 rows"], ["100", "100 rows"]], filters.limit, (value) => { filters.limit = value; refresh(); }),
      previous, el("span", "", "Page " + page), next)));
}

function metricValue(row, measure, aggregation) {
  const aliases = [aggregation + "_" + measure, measure + "_" + aggregation, measure, aggregation + measure.charAt(0).toUpperCase() + measure.slice(1)];
  return aliases.map((key) => row[key]).find(isNumber);
}
function chart(label, series, measure, aggregation, format) {
  const drawing = svg("svg", { class: "chart", viewBox: "0 0 480 165", role: "img", "aria-label": label, preserveAspectRatio: "none" });
  const rows = series.filter((row) => isNumber(metricValue(row, measure, aggregation))).slice(-100);
  const values = rows.map((row) => metricValue(row, measure, aggregation));
  const max = Math.max(1, ...values);
  for (const y of [15, 56, 97, 138]) drawing.append(svg("line", { x1: 49, y1: y, x2: 477, y2: y, class: "chart-line" }));
  const maxLabel = svg("text", { x: 0, y: 21 });
  maxLabel.textContent = format(max);
  drawing.append(maxLabel);
  const step = 414 / Math.max(rows.length, 1);
  for (const [i, row] of rows.entries()) {
    const height = Math.max(0, values[i] / max * 119);
    const width = Math.min(step * .7, 33);
    const bar = svg("rect", { x: 55 + i * step + (step - width) / 2, y: 137 - height, width, height, rx: 2, class: "chart-bar" });
    const title = svg("title");
    title.textContent = `${timestamp(row.time ?? row.timestamp ?? row.timeBucket)} · ${format(values[i])}`;
    bar.append(title);
    drawing.append(bar);
  }
  if (rows.length) {
    const first = svg("text", { x: 51, y: 156 });
    first.textContent = timestamp(rows[0].time ?? rows[0].timestamp ?? rows[0].timeBucket);
    drawing.append(first);
    if (rows.length > 1) {
      const last = svg("text", { x: 477, y: 156, "text-anchor": "end" });
      last.textContent = timestamp(rows.at(-1).time ?? rows.at(-1).timestamp ?? rows.at(-1).timeBucket);
      drawing.append(last);
    }
  }
  return drawing;
}
function renderMetrics(data, query) {
  const metrics = [
    ["Observations", "count", "count", number, "tracing"],
    ["Total tokens", "totalTokens", "sum", number, "hash"],
    ["Total cost", "totalCost", "sum", cost, "chart"],
    ["P95 latency", "latency", "p95", (value) => isNumber(value) ? duration(value / 1000) : "—", "clock"],
  ];
  resultZone.replaceChildren(el("div", "cards", metrics.map(([label, measure, aggregation, format, glyph]) =>
    el("div", "card metric-card", el("div", "metric-label", label, icon(glyph)),
      el("div", "metric-value", format(metricValue(data.totals, measure, aggregation)))))),
    el("div", "chart-grid", metrics.map(([label, measure, aggregation, format]) =>
      el("div", "card", el("h2", "", label + " over time"),
        data.series.length ? chart(label + " over time", data.series, measure, aggregation, format) :
          el("p", "", "No observations in this range.")))),
    el("p", "dataset-caption", query.from && query.to ? `${timestamp(query.from)} – ${timestamp(query.to)}` : ""));
}

function properties(items) {
  return el("dl", "properties", items.filter(([, value]) => value != null && value !== "").map(([name, value]) =>
    el("div", "property", el("dt", "", name), el("dd", "", value instanceof Node ? value : String(value)))));
}
function codeBlock(title, value) {
  const text = typeof value === "string" ? value : JSON.stringify(value, null, 2);
  const clipped = text?.length > 200000;
  return el("section", "code-block", el("div", "code-heading", title,
    text ? iconButton("Copy " + title.toLowerCase(), "copy", () => copy(text), "icon-button plain small") : null),
    el("pre", "", clipped ? text.slice(0, 200000) + "\n… (display truncated)" : text ?? "—"));
}
const escapeHtml = (text) => String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
function markdownHtml(text) {
  let html = escapeHtml(text).replace(/```(\w*)\n([\s\S]*?)```/g, (_, lang, body) => "<pre class=\"md-code\">" + body + "</pre>");
  html = html.replace(/`([^`\n]+)`/g, "<code>$1</code>")
    .replace(/^###### (.*)$/gm, "<h6>$1</h6>").replace(/^##### (.*)$/gm, "<h5>$1</h5>")
    .replace(/^#### (.*)$/gm, "<h4>$1</h4>").replace(/^### (.*)$/gm, "<h3>$1</h3>")
    .replace(/^## (.*)$/gm, "<h2>$1</h2>").replace(/^# (.*)$/gm, "<h1>$1</h1>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>")
    .replace(/^\s*[-*] (.*)$/gm, "<li>$1</li>").replace(/^\s*(\d+)\. (.*)$/gm, "<li>$2</li>")
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noreferrer noopener">$1</a>')
    .replace(/(<li>[\s\S]*?<\/li>)(?!\s*<li>)/g, "<ul>$1</ul>")
    .replace(/\n{2,}/g, "</p><p>").replace(/\n/g, "<br>");
  return "<p>" + html + "</p>";
}
const decodeEscapes = (text) => text.replace(/\\([nrt"\\])/g, (_, c) => ({ n: "\n", r: "", t: "\t", '"': '"', "\\": "\\" }[c]));
function markdownBlock(value) {
  if (value == null) return null;
  const text = decodeEscapes(typeof value === "string" ? value : JSON.stringify(value, null, 2));
  if (!text.trim()) return null;
  const view = el("div", "md-view");
  view.innerHTML = markdownHtml(text);
  return view;
}
function formatPayload(value) {
  if (typeof value !== "string" || value.length > 200000 || !/^[\s]*[\[{]/.test(value)) return value;
  try { return JSON.parse(value); }
  catch { return value; }
}
function observationWindow(start) {
  const instant = Date.parse(start);
  if (!Number.isFinite(instant)) return {};
  return { from: new Date(instant - 1000).toISOString(), to: new Date(instant + 1000).toISOString() };
}
function drawerHeader(title, subtitle, actions = [], type) {
  const entity = detailTitle(title, type || (subtitle.toLowerCase() === "trace" ? "TRACE" : undefined), undefined, true);
  entity.id = "drawer-title";
  return el("header", "drawer-header lf-detail-header",
    el("div", "lf-detail-label", el("div", "drawer-kicker", subtitle), entity),
    el("div", "heading-actions", actions,
      iconButton("Close details", "close", closeDrawer, "icon-button plain")));
}
function closeDrawer() {
  go(route(currentPage), true);
}
function abortDetail() {
  detailController?.abort();
  contentController?.abort();
  activeDetail = undefined;
}
drawer.addEventListener("cancel", (event) => {
  event.preventDefault();
  closeDrawer();
});
drawer.addEventListener("click", (event) => { if (event.target === drawer) closeDrawer(); });

function detailError(target, error, retry) {
  target.replaceChildren(empty("Could not load details", error.message, "alert", retry));
}
async function openDetail(detail) {
  abortDetail();
  activeDetail = detail;
  const controller = new AbortController();
  detailController = controller;
  drawer.replaceChildren(drawerHeader(detail.id, detail.kind), el("div", "drawer-body", empty("Loading…")));
  if (!drawer.open) drawer.showModal();

  try {
    let data;
    if (detail.kind === "prompt") {
      const args = { name: detail.id, label: "latest" };
      const [value, versions] = await Promise.all([
        api("prompt", args, { signal: controller.signal }),
        api("prompts", { name: detail.id }, { signal: controller.signal }).catch(() => ({ rows: [] })),
      ]);
      data = { value, meta: versions.rows.find((row) => row.name === detail.id) };
    } else {
      data = await api(detail.kind, {
        id: detail.id, traceId: detail.traceId, limit: detail.kind === "trace" ? 75 : 25, ...observationWindow(detail.start),
      }, { signal: controller.signal });
    }
    if (controller.signal.aborted) return;
    if (detail.kind === "trace") renderTrace(detail, data, controller);
    else if (detail.kind === "session") renderSession(detail, data, controller);
    else if (detail.kind === "prompt") renderPrompt(detail, data.value, data.meta);
    else {
      const obs = data.observation;
      drawer.replaceChildren(drawerHeader(obs.name || obs.id, "Observation",
        obs.traceId ? [link("View trace", detailHref("trace", obs.traceId), "button", "trace")] : [], obs.type),
        el("div", "drawer-body padded", record(obs)));
    }
  } catch (error) {
    if (controller.signal.aborted) return;
    detailError(drawer.querySelector(".drawer-body"), error, () => openDetail(detail));
  }
}
function record(row, isTrace = false) {
  const attrs = [
    ["ID", el("span", "mono", row.id || "—")], ["Type", row.type], ["Level", row.level ? statusPill(row.level) : null],
    ["Environment", row.environment], ["Started", timestamp(row.startTime || row.timestamp)],
    ["Latency", duration(rowLatency(row))], ["Model", row.model], ["Tokens", number(tokens(row))],
    ["Cost", cost(rowCost(row))], ["Time to first token", row.timeToFirstToken == null ? null : duration(row.timeToFirstToken)],
    ["User", row.userId], ["Session", row.sessionId ? link(row.sessionId, detailHref("session", row.sessionId)) : null],
    ["Prompt", row.promptName ? link(row.promptName + (row.promptVersion ? " · v" + row.promptVersion : ""),
      detailHref("prompt", row.promptName)) : null],
  ];
  const fields = [];
  if (row.statusMessage) fields.push({title: "Status message", value: row.statusMessage, tone: row.level === "ERROR" ? "danger" : "warning"});
  fields.push({title: "Input", value: formatPayload(row.input)}, {title: "Output", value: formatPayload(row.output)});
  for (const [title, value] of [["Metadata", row.metadata], ["Model parameters", row.modelParameters],
    ["Usage breakdown", row.usageDetails ?? row.usage], ["Cost breakdown", row.costDetails],
    ["Scores", isTrace && row.scores?.length ? row.scores : null]]) {
    if (value != null) fields.push({title, value, collapsed: true});
  }
  const mdView = el("div", "card stack");
  mdView.hidden = true;
  for (const [title, value] of [["Input", row.input], ["Output", row.output]]) {
    const block = markdownBlock(value);
    if (!block) continue;
    mdView.append(el("h2", "", title), block,
      codeBlock("Copy " + title.toLowerCase(), typeof value === "string" ? value : JSON.stringify(value, null, 2)));
  }
  const mdToggle = mdView.childElementCount ? button("Markdown view", "code", () => {
    mdView.hidden = !mdView.hidden;
    mdToggle.setAttribute("aria-pressed", String(!mdView.hidden));
  }, "button plain small") : null;
  if (mdToggle) mdToggle.setAttribute("aria-pressed", "false");
  return el("div", "", detailMetrics(attrs), mdToggle ? el("div", "heading-actions", mdToggle) : null, mdView, detailFields(fields, copy));
}

function renderTrace(detail, data, controller) {
  const trace = data.trace;
  let rows = data.rows || [];
  let selected;
  let inTimeline = false;
  let next = data.next;
  let cursor = data.cursor;
  let current = 1;
  let waiting = false;
  const left = el("div", "trace-sidebar");
  const body = el("div", "trace-content");
  const treeZone = el("div");
  const loadZone = el("div", "trace-load");
  const timelineToggle = iconButton("Toggle timeline", "timeline", () => {
    inTimeline = !inTimeline;
    timelineToggle.setAttribute("aria-pressed", String(inTimeline));
    renderContent();
  }, "icon-button small");
  timelineToggle.setAttribute("aria-pressed", "false");
  const overview = trace ? button("Trace", "trace", () => select(undefined), "button plain small") : null;

  const collapsed = new Set();
  function renderTree() {
    treeZone.replaceChildren(observationTree(rows, selected?.id, select, collapsed, duration));
  }
  function select(row) {
    selected = row;
    if (inTimeline) {
      inTimeline = false;
      timelineToggle.setAttribute("aria-pressed", "false");
    }
    renderTree();
    renderContent();
  }
  async function renderContent() {
    contentController?.abort();
    if (inTimeline) {
      body.replaceChildren(el("h3", "", "Execution timeline"), observationTimeline(rows, selected?.id, select));
      return;
    }
    if (!selected) {
      body.replaceChildren(trace ? record(trace, true) : empty("No observations on this page", next ? "Load the next page for more observations." : "This trace has no observations.", "trace"));
      return;
    }
    if (data.source === "v1") {
      body.replaceChildren(record(selected));
      return;
    }
    const detailLoad = new AbortController();
    contentController = detailLoad;
    body.replaceChildren(detailTitle(selected.name || selected.id, selected.type, selected.level), empty("Loading observation…", null, "box"));
    try {
      const value = await api("observation", { id: selected.id, traceId: detail.id, ...observationWindow(selected.startTime) }, { signal: detailLoad.signal });
      if (!detailLoad.signal.aborted) body.replaceChildren(detailTitle(selected.name || selected.id, selected.type, selected.level), record(value.observation));
    } catch (error) {
      if (!detailLoad.signal.aborted) detailError(body, error, renderContent);
    }
  }

  function renderLoad() {
    loadZone.replaceChildren();
    loadZone.hidden = !next;
    if (!next) return;
    const load = button(rows.length >= 450 ? "Next observation page" : "Load more observations", "list", async () => {
      if (waiting) return;
      waiting = true;
      load.disabled = true;
      try {
        const result = await api("trace", { id: detail.id, page: current + 1, cursor, limit: 75 }, { signal: controller.signal });
        if (controller.signal.aborted) return;
        const replace = rows.length >= 450;
        const unique = new Map((replace ? [] : rows).map((row) => [row.id, row]));
        for (const row of result.rows) unique.set(row.id, row);
        rows = [...unique.values()];
        next = result.next && (!result.cursor || cursor !== result.cursor);
        cursor = result.cursor;
        current++;
        if (replace) select(rows[0]);
        else {
          renderTree();
          if (inTimeline || (!selected && !trace && rows.length)) select(rows[0]);
        }
        renderLoad();
      } catch (error) {
        if (!controller.signal.aborted) loadZone.append(el("p", "error-banner", error.message));
      } finally {
        waiting = false;
        load.disabled = false;
      }
    }, "button small");
    loadZone.append(load);
  }
  const root = rows.find((row) => row.isRootObservation) || rows.find((row) => !row.parentObservationId) || rows[0];
  const title = trace?.name || root?.traceName || root?.name || detail.id;
  left.append(el("div", "trace-sidebar-toolbar", el("div", "heading-actions", overview, el("h3", "", "Observations")), timelineToggle), treeZone, loadZone);
  drawer.replaceChildren(drawerHeader(title, "Trace", [
    iconButton("Copy trace ID", "copy", () => copy(detail.id), "icon-button plain"),
    project?.id && connection.host ? external("Open in Langfuse", connection.host + "/project/" + encodeURIComponent(project.id) + "/traces/" + encodeURIComponent(detail.id)) : null,
  ]), el("div", "drawer-body", el("div", "trace-layout", left, body)));
  selected = trace ? undefined : root;
  renderTree();
  renderLoad();
  renderContent();
}

function renderSession(detail, data, controller) {
  const body = el("div", "drawer-body padded");
  drawer.replaceChildren(drawerHeader(detail.id, "Session", [
    iconButton("Copy session ID", "copy", () => copy(detail.id), "icon-button plain"),
  ]), body);
  let cursor = data.cursor;
  let next = data.next;
  let pageNumber = 1;
  let rows = data.rows;
  function render() {
    const columns = columnsFor("traces").filter((column) => ["Timestamp", "Name", "Trace ID", "Latency", "Total cost"].includes(column[0]));
    body.replaceChildren(properties([["Session ID", detail.id], ["Environment", data.session?.environment],
      ["Created", data.session?.createdAt ? timestamp(data.session.createdAt) : null]]),
    rows.length ? table(rows, columns, (row) => detailHref("trace", row.id)) :
      empty("No traces on this page", next ? "Continue to the next page." : null));
    if (next) {
      const load = button("Next trace page", "chevron", async () => {
        load.disabled = true;
        try {
          const result = await api("session", { id: detail.id, cursor, page: pageNumber + 1 }, { signal: controller.signal });
          if (controller.signal.aborted) return;
          rows = result.rows;
          next = result.next && (!result.cursor || result.cursor !== cursor);
          cursor = result.cursor;
          pageNumber++;
          render();
        } catch (error) {
          if (!controller.signal.aborted) body.append(el("p", "error-banner", error.message));
        } finally { load.disabled = false; }
      });
      body.append(el("div", "pagination", el("span", "", "Page " + pageNumber), load));
    }
  }
  render();
}

function renderPrompt(detail, prompt, meta) {
  const versions = [...new Set([...(meta?.versions || []), prompt.version])].sort((a, b) => b - a);
  const versionPicker = selectControl("Prompt version", versions.map((value) => [String(value), "Version " + value]), String(prompt.version),
    async (value) => {
      contentController?.abort();
      const controller = new AbortController();
      contentController = controller;
      try {
        const selected = await api("prompt", { name: detail.id, version: value }, { signal: controller.signal });
        if (!controller.signal.aborted) renderPrompt(detail, selected, meta);
      } catch (error) {
        if (!controller.signal.aborted) toast(error.message);
      }
    });
  const actions = [versionPicker];
  const labels = el("div", "heading-actions", (prompt.labels || []).slice(0, 20).map((value) => pill(value, value === "production" ? "good" : "outline")));
  drawer.replaceChildren(drawerHeader(prompt.name, "Prompt", actions),
    el("div", "drawer-body padded stack", labels,
      properties([["Type", prompt.type], ["Version", prompt.version], ["Tags", (prompt.tags || []).join(", ")], ["Commit message", prompt.commitMessage]]),
      detailFields([{title: "Prompt", value: prompt.prompt}, {title: "Configuration", value: prompt.config ?? {}}], copy)));
}
function editorDialog(title, fields, submitText, submit) {
  const error = el("p", "error-banner");
  error.hidden = true;
  error.setAttribute("role", "alert");
  const save = button(submitText, null, null, "button primary");
  save.type = "submit";
  const cancel = button("Cancel", null, () => editor.close());
  const form = el("form", "editor-form", fields, error, el("div", "heading-actions", cancel, save));
  form.onsubmit = async (event) => {
    event.preventDefault();
    error.hidden = true;
    save.disabled = cancel.disabled = true;
    try {
      await submit(Object.fromEntries(new FormData(form)));
      editor.close();
    } catch (failure) {
      error.textContent = failure.message;
      error.hidden = false;
    } finally { save.disabled = cancel.disabled = false; }
  };
  const titleElement = el("h2", "", title);
  titleElement.id = "editor-title";
  editor.replaceChildren(el("header", "drawer-header", titleElement,
    iconButton("Close editor", "close", () => { if (!save.disabled) editor.close(); }, "icon-button plain")), form);
  editor.oncancel = (event) => { if (save.disabled) event.preventDefault(); };
  editor.showModal();
}
try {
  const response = await fetch("api/config");
  const config = await response.json();
  if (!response.ok || !config.connections?.length) throw new Error(config.error || "No connections configured.");
  connections = config.connections;
  updateRoute();
} catch (error) {
  main.replaceChildren(heading("Langfuse Remote UI"), empty("Could not start the viewer", error.message, "alert", () => location.reload()));
}
