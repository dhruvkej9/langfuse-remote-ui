# Upstream UI sources

Langfuse revision `fdd6b20f9a79f3bb8138942245a12e02c15d2fc7` supplies the following MIT-licensed components and dependencies. The license notice is in the project root under LICENSE-LANGFUSE.

- `web/src/components/ui/table.tsx`
- `web/src/features/traces/components/VirtualizedTreeNodeWrapper.tsx`
- `web/src/features/traces/components/TraceTimeline/components/Timeline/`
- `web/src/features/traces/components/TraceTimeline/types.ts`
- `web/src/hooks/usePanZoomGestures.ts`, `web/src/utils/panZoomGestures.ts`, and `web/src/features/sessions/sessionIdleGap.ts`
- Observation-type color tokens from `web/src/styles/globals.css`

The port adjusts type-import paths and scopes the timeline color probe to the component stylesheet. The build aliases shared UI dependencies to the controls in `src/chrome.tsx`. The adapter in `src/viewer.tsx` maps public API observations to the upstream layout model. Third-party notices for the browser bundle are under `licenses/`.

The port also includes `SidebarNavigation`, `SidebarNavItem` and their CSS modules, `DetailViewHeaderShell`, `EntityTitle`, `IOSection`, `ObservationLevelBadge`, `Metric`, and `Badge` from the same revision. The data adapters supply the available routes and public API fields. The expandable JSON view uses the same `react18-json-view` package as Langfuse’s JSON view.
