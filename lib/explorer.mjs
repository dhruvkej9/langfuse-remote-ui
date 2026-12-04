import operations from "./operations.json" with {type:"json"};
const byOperation = new Map(operations.map(op => [op.method+" "+op.path, op]));
export {operations};

export async function explore(input, request, HttpError, signal) {
  const fail = message => {throw new HttpError(400, message);};
  const op = byOperation.get(input.get("operation"));
  if (!op || op.method !== "GET") fail("Unknown operation.");
  let params;
  try { params = JSON.parse(input.get("params") ?? "{}"); } catch { fail("Invalid JSON parameters."); }
  if (!params || typeof params !== "object" || Array.isArray(params)) fail("Parameters must be a JSON object.");
  let path = op.path;
  const query = Object.create(null);
  for (const param of op.params) {
    let value = params[param.name];
    if (value == null || value === "") {
      if (param.required) fail("Missing " + param.name);
      if (param.name !== "limit") continue;
      value = 25;
    }
    if (param.location === "path") {
      if (typeof value !== "string" || !value || value.length > 512 || value.split("/").some(part => part === "." || part === "..") || /[%\\?#]/.test(value)) fail("Invalid path parameter.");
      path = path.replace("{"+param.name+"}", () => encodeURIComponent(value));
    } else {
      if (param.name === "limit" && (!Number.isInteger(Number(value)) || Number(value)<1 || Number(value)>100)) fail("Limit must be 1–100.");
      query[param.name] = typeof value === "object" && param.type !== "array" ? JSON.stringify(value) : value;
    }
  }
  if (path.includes("{")) fail("Incomplete API path.");
  return request(path, query, signal);
}
