import { build } from "esbuild";
import { resolve } from "node:path";
const chrome = resolve("src/chrome.tsx");
const alias = Object.fromEntries(
  [
    "next-themes",
    "@langfuse/icons",
    "@/src/components/ItemBadge",
    "@/src/components/ui/button",
    "@/src/utils/tailwind",
    ...["Layer", "Switch", "Tooltip"].map(
      (name) => "@/src/components/design-system/" + name + "/" + name,
    ),
  ].map((key) => [key, chrome]),
);
for (const [path, file] of [
  ["hooks/usePanZoomGestures", "usePanZoomGestures"],
  ["utils/panZoomGestures", "panZoomGestures"],
  ["features/sessions/sessionIdleGap", "sessionIdleGap"],
])
  alias["@/src/" + path] = resolve("src/upstream/" + file + ".ts");
for (const path of [
  "components/design-system/FloatingController/FloatingController",
  "features/app-shell/contexts/SidebarSurfaceProvider",
  "features/app-shell/contexts/AppShellSidebarProvider",
  "components/layouts/routes",
  "components/layouts/doc-popup",
  "components/design-system/Spinner/Spinner",
  "components/design-system/Tabs/Tabs",
  "components/design-system/HoverCard/HoverCard",
])
  alias["@/src/" + path] = chrome;
for (const [path, file] of [
  ["components/nav/SidebarNavItem", "SidebarNavItem"],
  ["components/design-system/Badge/Badge", "Badge"],
  ["features/traces/components/ObservationLevelBadge", "ObservationLevelBadge"],
])
  alias["@/src/" + path] = resolve("src/upstream/" + file + ".tsx");
await build({
  entryPoints: ["src/viewer.tsx"],
  outfile: "../public/upstream.js",
  format: "esm",
  bundle: true,
  minify: true,
  jsx: "automatic",
  alias,
  define: { "process.env.NODE_ENV": '"production"' },
});
