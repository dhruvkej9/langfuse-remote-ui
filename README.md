# Langfuse Remote UI

An unofficial standalone viewer for Langfuse Cloud projects. It adapts the open-source Langfuse project navigation, tracing tables, observation tree, and visual theme to run on the public API. It uses one Node.js process, plain browser JavaScript, and zero runtime dependencies. There is no database, build step, worker, local sync, or background polling.

## Start

Requires Node.js 22.21 or newer.

```sh
cp .env.example .env
```

Put your project key pair in `.env` and select the region where the keys were issued.

```dotenv
LANGFUSE_PUBLIC_KEY=pk-lf-your-project-key
LANGFUSE_SECRET_KEY=sk-lf-your-project-secret
LANGFUSE_HOST=https://cloud.langfuse.com
```

| Region | API host |
| --- | --- |
| EU | `https://cloud.langfuse.com` |
| US | `https://us.cloud.langfuse.com` |
| Japan | `https://jp.cloud.langfuse.com` |
| HIPAA | `https://hipaa.cloud.langfuse.com` |

Run `npm start` and visit `http://127.0.0.1:3000`. On Windows, copy the example in File Explorer or run `Copy-Item .env.example .env` in PowerShell. Omit both keys to explore the built-in demo.

**Connections** in the sidebar shows the configured host, project, connection status, and a connection test. To apply credentials or configuration changes, restart the server.

## What you can do

- Browse traces and observations by date, environment, model, and level. Open a trace to inspect the observation tree and timeline. Open individual observations to see inputs, outputs, metadata, errors, latency, tokens, and costs.
- Browse sessions and the traces associated with each session. The current Cloud API returns observations, so the viewer groups those observations by trace and session ID on each page. A trace or session can appear on more than one page. Some API pages can be empty and still have a next cursor.
- View project metrics and scores where the corresponding public endpoints are available. Trace list values on the current API describe the returned observation. The detail tree shows per-observation values.
- Read prompts and older versions. Enable prompt writes explicitly to create prompts, publish versions, and edit deployment labels.
- Switch between configured Langfuse projects. Each project uses its own API key pair.
- Use light or dark mode. The browser saves the theme preference locally.

The viewer implements the API-backed workflows above. The full Langfuse application includes additional features that depend on the original application, its private endpoints, or licensed enterprise modules.

## Configuration

| Setting | Default and behavior |
| --- | --- |
| `LANGFUSE_HOST` | EU Cloud. Use the project’s API base URL without `/api/public`. |
| `LANGFUSE_PROJECT_NAME` | Initial connection label. The API project name appears after connection. |
| `LANGFUSE_API_VERSION` | `auto`. Probes current observation fields and falls back to legacy REST reads where available. Set `v2` for the current observations API or `v1` for older deployments. In legacy mode, use Observations for model filtering. |
| `LANGFUSE_PROMPT_WRITES` | Off. Set to `1` to enable prompt creation and label changes on the default connection. Moving a label may change the version used by clients that request that label. |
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

## Publish the source on GitHub

Extract the ZIP and upload the contents of the `langfuse-remote-ui` folder to the root of your repository. Include the dotfiles `.gitignore` and `.env.example`. Keep API keys and client data out of the repository. The Node.js server runs the viewer and keeps API credentials server-side.

## License and attribution

The viewer code is available under the [MIT License](LICENSE). Its interface uses color tokens and design references from Langfuse revision `fdd6b20f9a79f3bb8138942245a12e02c15d2fc7`. See [LICENSE-LANGFUSE](LICENSE-LANGFUSE) for the upstream notice and `public/fonts` for the IBM Plex font licenses.

- [Langfuse source](https://github.com/langfuse/langfuse/tree/fdd6b20f9a79f3bb8138942245a12e02c15d2fc7)
- [Public API reference](https://api.reference.langfuse.com/)
- [Cloud regions](https://langfuse.com/docs/api-and-data-platform/features/data-regions)
