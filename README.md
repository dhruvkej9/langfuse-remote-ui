# Langfuse Remote UI

An unofficial standalone viewer for Langfuse Cloud projects. It adapts the open-source Langfuse project navigation, tracing tables, observation tree, and visual theme to run on the public API. It uses one Node.js process, a prebuilt browser UI, and zero server package dependencies. There is no database, build step, worker, local sync, or background polling.

## Quick start

Requires Node.js 22.21 or newer.

```sh
git clone https://github.com/dhruvkej9/langfuse-remote-ui.git
cd langfuse-remote-ui
npm start
```

Open `http://127.0.0.1:3000`. With no keys configured, the viewer starts in demo mode with a built-in sample project, so the whole interface can be explored before connecting anything.

### Connect a live project

```sh
cp .env.example .env
```

Put your project key pair in `.env` and select the region where the keys were issued.

```dotenv
LANGFUSE_PUBLIC_KEY=pk-lf-...-key
LANGFUSE_SECRET_KEY=sk-lf-...cret
LANGFUSE_HOST=https://cloud.langfuse.com
```

| Region | API host |
| --- | --- |
| EU | `https://cloud.langfuse.com` |
| US | `https://us.cloud.langfuse.com` |
| Japan | `https://jp.cloud.langfuse.com` |
| HIPAA | `https://hipaa.cloud.langfuse.com` |

Run `npm start` again to apply the new credentials. On Windows, copy the example in File Explorer or run `Copy-Item .env.example .env` in PowerShell.

**Connections** in the sidebar shows the configured host, project, connection status, and a connection test. To apply credentials or configuration changes, restart the server.

## What you can do

- Browse traces and observations by date, environment, model, and level. Open a trace to inspect the observation tree and timeline. Open individual observations to see inputs, outputs, metadata, errors, latency, tokens, and costs.
- Browse sessions and the traces associated with each session. The current Cloud API returns observations, so the viewer groups those observations by trace and session ID on each page. A trace or session can appear on more than one page. Some API pages can be empty and still have a next cursor.
- View project metrics and scores where the corresponding public endpoints are available. Trace list values on the current API describe the returned observation. The detail tree shows per-observation values.
- Inspect published prompts and browse older versions.
- Switch between configured Langfuse projects. Each project uses its own API key pair.
- Use light or dark mode. The browser saves the theme preference locally.

The viewer implements the API-backed workflows above. The full Langfuse application includes additional features that depend on the original application, its private endpoints, or licensed enterprise modules.

## Hosting under /langfuse/ on OCI

For a reverse proxy on the same VM, set `BASE_PATH=/langfuse`, `BIND_HOST=127.0.0.1`, and `PORT=3000` in the viewer’s `.env`. Set `VIEWER_PASSWORD` for access to live projects. If the reverse proxy already authenticates every request, the loopback-bound server also supports `TRUST_PROXY=1`.

Add this location to the existing HTTPS Nginx server block for `ankittayal.me`. The proxy_pass URL has no trailing slash so Nginx forwards the full path.

```nginx
location = /langfuse {
    return 308 /langfuse/$is_args$args;
}
location /langfuse/ {
    proxy_pass http://127.0.0.1:3000;
    proxy_set_header Host $http_host;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```

Start the application with `npm start`. After validating and reloading Nginx, open `https://ankittayal.me/langfuse/`. For existing installations where the proxy strips the prefix, leave `BASE_PATH` unset and keep the proxy’s trailing-slash redirect.

## Configuration

| Setting | Default and behavior |
| --- | --- |
| `LANGFUSE_HOST` | EU Cloud. Use the project’s API base URL without `/api/public`. |
| `LANGFUSE_PROJECT_NAME` | Initial connection label. The API project name appears after connection. |
| `LANGFUSE_API_VERSION` | `auto`. Probes current observation fields and falls back to legacy REST reads where available. Set `v2` for the current observations API or `v1` for older deployments. In legacy mode, use Observations for model filtering. |
| `LANGFUSE_CONNECTIONS` | Optional JSON array of project connections. |
| `BIND_HOST` | `127.0.0.1`. Use `0.0.0.0` only when the viewer needs to accept connections from other machines. |
| `PORT` | `3000`. |
| `VIEWER_USERNAME` | `viewer` when HTTP Basic authentication is enabled. |
| `VIEWER_PASSWORD` | Enables HTTP Basic authentication for the viewer. Required when binding live data to a non-loopback address. Terminate TLS in a trusted reverse proxy when accessing the viewer remotely. The proxy should preserve the external Host header. |

For multiple projects, add a single-line entry to `.env`. The default key pair may coexist with this list.

```dotenv
LANGFUSE_CONNECTIONS='[{"id":"client-us","name":"Client US","host":"https://us.cloud.langfuse.com","publicKey":"pk-lf-…","secretKey":"sk-lf-…","apiVersion":"auto","promptWrites":false}]'
```

Key pairs stay on the server and travel over HTTPS to the configured host using Langfuse’s project API authentication. The viewer does not send upstream keys to the browser, log them, or use them to authenticate to the Langfuse website. Every person who can access the viewer can read its configured projects. Keep the viewer local for single-user access, or restrict access at the proxy. The browser receives the requested trace data, which can contain sensitive inputs and outputs.

## Resource usage

The viewer reads only one table page at a time and loads observation content when selected. It keeps no local data cache or on-disk replica. Langfuse responses are capped at 8 MiB, requests have a timeout, and the proxy accepts at most 12 concurrent API calls. Large trace trees load incrementally. If a single legacy trace or observation exceeds the response limit, use the Langfuse web UI to inspect it.

## Upstream components and API coverage

The trace, observation, session, prompt and score lists use Langfuse’s table primitives. The trace inspector uses its observation-tree row renderer and interactive timeline, including pan, zoom, and packed layout when spans overlap. Saved table views are stored in the current browser for each connection. The project navigation and detail headers and sections use Langfuse’s components. The viewer provides the project connection controls and the public API data adapters.

**API explorer** exposes 53 GET operations from the current and legacy public API definitions. Examples include datasets, dataset items, experiments, comments, score configurations, annotation queues, models, and dashboard widgets. Availability depends on the deployment, license, and project key. Select an operation, enter its parameters, and run it against the selected connection. Array parameters accept JSON arrays. The viewer makes only GET requests to Langfuse. Configure project connections in the server’s environment.

### Building the frontend components

The release includes the compiled frontend. To modify the upstream component port, run `npm ci` and `npm run build` in `ui/` using Node.js 22.21 or newer. Component sources and their revision are documented in `ui/UPSTREAM.md`.

## License and attribution

The viewer code is available under the [MIT License](LICENSE). Its interface uses color tokens and design references from Langfuse revision `fdd6b20f9a79f3bb8138942245a12e02c15d2fc7`. See [LICENSE-LANGFUSE](LICENSE-LANGFUSE) for the upstream notice and `public/fonts` for the IBM Plex font licenses.

- [Langfuse source](https://github.com/langfuse/langfuse/tree/fdd6b20f9a79f3bb8138942245a12e02c15d2fc7)
- [Public API reference](https://api.reference.langfuse.com/)
- [Cloud regions](https://langfuse.com/docs/api-and-data-platform/features/data-regions)
