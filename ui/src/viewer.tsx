import { Metric } from "./upstream/Metric";
import { SidebarNavigation } from "./upstream/SidebarNavigation";
import { DetailViewHeaderShell } from "./upstream/DetailViewHeaderShell";
import { EntityTitle } from "./upstream/EntityTitle";
import { IOSection } from "./upstream/IOSection";
import JSONView from "react18-json-view";
import "react18-json-view/src/style.css";
import { useState, useMemo, useLayoutEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { Timeline } from "./upstream/Timeline/Timeline";
import { prepareTimeline } from "./upstream/Timeline/fns/prepareTimeline";
import { VirtualizedTreeNodeWrapper } from "./upstream/VirtualizedTreeNodeWrapper";
import {
  Table,
  TableBody,
  TableHeader,
  TableRow,
  TableCell,
  TableHead,
} from "./upstream/table";

class ViewerPart extends HTMLElement {
  connectedCallback() {
    this.root = createRoot(this);
    this.root.render(this.view);
  }
  disconnectedCallback() {
    this.root?.unmount();
  }
}
customElements.define("lf-viewer-part", ViewerPart);
function mount(view, style = "") {
  const host = document.createElement("lf-viewer-part");
  host.className = "lf-embed " + style;
  host.view = view;
  return host;
}
function CellContent({ value }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    ref.current.replaceChildren(...[value].flat().filter((v) => v != null));
  }, [value]);
  return <span ref={ref} />;
}
export function dataTable(rows, columns, hrefFor, go, icon) {
  return mount(
    <Table className="table-auto">
      <TableHeader>
        <TableRow>
          {columns.map(([name, , align, glyph]) => (
            <TableHead key={name} className={align}>
              {glyph && <CellContent value={icon(glyph)} />}
              {name}
            </TableHead>
          ))}
          <TableHead className="trailing" />
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => {
          const href = hrefFor(row);
          return (
            <TableRow
              key={row.id || row.name}
              className={href ? "clickable" : ""}
              onClick={(e) => {
                if (
                  href &&
                  !e.target.closest("a,button") &&
                  !e.metaKey &&
                  !e.ctrlKey &&
                  !e.shiftKey &&
                  !window.getSelection()?.toString()
                )
                  go(href);
              }}
            >
              {columns.map(([name, render, align]) => (
                <TableCell key={name} className={align}>
                  <CellContent value={render(row, href)} />
                </TableCell>
              ))}
              <TableCell className="trailing">
                {href && <CellContent value={icon("chevron")} />}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>,
    "table-frame",
  );
}
function forest(rows) {
  const nodes = new Map(
    rows.map((row) => [
      row.id,
      {
        ...row,
        startTime: new Date(row.startTime),
        endTime: row.endTime ? new Date(row.endTime) : null,
        completionStartTime: row.completionStartTime
          ? new Date(row.completionStartTime)
          : null,
        children: [],
      },
    ]),
  );
  const roots = [];
  for (const node of nodes.values()) {
    const parent = nodes.get(node.parentObservationId);
    let ancestor = parent;
    const seen = new Set([node.id]);
    while (ancestor && !seen.has(ancestor.id)) {
      seen.add(ancestor.id);
      ancestor = nodes.get(ancestor.parentObservationId);
    }
    if (parent && !ancestor) parent.children.push(node);
    else roots.push(node);
  }
  return roots;
}
function Tree({ rows, selected, onSelect, collapsed, duration }) {
  const [, update] = useState(0);
  const roots = useMemo(() => forest(rows), [rows]);
  return prepareTimeline(roots, collapsed).rows.map(({ node, ...meta }) => (
    <VirtualizedTreeNodeWrapper
      key={node.id}
      metadata={{ ...meta, maxVisualDepth: 7 }}
      nodeType={node.type}
      hasChildren={meta.hasChildren}
      isCollapsed={meta.isCollapsed}
      isSelected={selected === node.id}
      onSelect={() => onSelect(node)}
      onToggleCollapse={() => {
        if (collapsed.has(node.id)) collapsed.delete(node.id);
        else collapsed.add(node.id);
        update((n) => n + 1);
      }}
    >
      <button
        type="button"
        className="flex w-full items-center gap-2 text-xs"
        onClick={(e) => {
          e.stopPropagation();
          onSelect(node);
        }}
      >
        <span className="flex-1 truncate text-left">
          {node.name || node.id}
        </span>
        <span className="mono">{duration(node.latency)}</span>
      </button>
    </VirtualizedTreeNodeWrapper>
  ));
}
export function observationTree(rows, selected, onSelect, collapsed, duration) {
  return mount(<Tree {...{ rows, selected, onSelect, collapsed, duration }} />);
}
function Chart({ rows, selected, onSelect }) {
  const ref = useRef(null);
  const [box, resize] = useState(null);
  const [rowLayout, setLayout] = useState("tree");
  const roots = useMemo(
    () =>
      forest(rows.filter((row) => Number.isFinite(Date.parse(row.startTime)))),
    [rows],
  );
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      resize({ width, height });
    });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return (
    <div className="lf-timeline" ref={ref}>
      {box && roots.length > 0 && (
        <Timeline
          roots={roots}
          box={box}
          selectedId={selected || null}
          gutter="auto"
          pointer={matchMedia("(pointer:coarse)").matches ? "coarse" : "fine"}
          barColor="type"
          compress={false}
          showReadout={false}
          rowLayout={rowLayout}
          onRowLayoutChange={setLayout}
          onSelect={(id) => onSelect(rows.find((row) => row.id === id))}
        />
      )}
    </div>
  );
}
export function observationTimeline(rows, selected, onSelect) {
  return mount(<Chart {...{ rows, selected, onSelect }} />);
}

export function projectNavigation(groups, isActive, route, icon) {
  const items = { ungrouped: [], grouped: {} };
  for (const [group, entries] of groups) {
    const navigationItems = entries.map(([name, title, glyph]) => ({
      title,
      url: route(name),
      isActive: isActive(name),
      icon: () => <CellContent value={icon(glyph)} />,
    }));
    if (group) items.grouped[group] = navigationItems;
    else items.ungrouped.push(...navigationItems);
  }
  return mount(
    <SidebarNavigation items={items} label="Project navigation" />,
    "lf-navigation",
  );
}

export function detailTitle(title, type, level, isHeading = false) {
  return mount(
    <DetailViewHeaderShell>
      <EntityTitle
        type={type}
        title={title}
        level={level}
        size="sm"
        as={isHeading ? "h2" : "span"}
      />
    </DetailViewHeaderShell>,
  );
}

function ReadOnlyValue({ value }) {
  if (value == null) return <pre>—</pre>;
  if (typeof value === "string") {
    return (
      <pre className="lf-payload">
        {value.length > 300000 ? value.slice(0, 300000) + "…" : value}
      </pre>
    );
  }
  const serialized = JSON.stringify(value);
  if (typeof value !== "object" || serialized.length > 100000) {
    return (
      <pre className="lf-payload">
        {serialized.slice(0, 100000)}
        {serialized.length > 100000 ? "…" : ""}
      </pre>
    );
  }
  return (
    <JSONView
      src={value}
      collapsed={2}
      enableClipboard={false}
      theme="default"
    />
  );
}

export function detailFields(fields, copy) {
  return mount(
    <div className="space-y-3">
      {fields.map(({ title, value, collapsed, tone }) => (
        <IOSection
          key={title}
          title={title}
          tone={tone}
          defaultCollapsed={collapsed}
          onCopy={
            value == null
              ? undefined
              : () =>
                  copy(
                    typeof value === "string"
                      ? value
                      : JSON.stringify(value, null, 2),
                  )
          }
        >
          <ReadOnlyValue value={value} />
        </IOSection>
      ))}
    </div>,
    "lf-detail-fields",
  );
}

export function detailMetrics(items) {
  return mount(
    <DetailViewHeaderShell>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        {items
          .filter(([, value]) => value != null && value !== "")
          .map(([label, value]) =>
            value instanceof HTMLAnchorElement ? (
              <Metric
                key={label}
                label={label}
                value={value.textContent}
                href={value.getAttribute("href")}
              />
            ) : value instanceof Node ? (
              <Metric key={label}>
                <span>{label}:</span>
                <CellContent value={value} />
              </Metric>
            ) : (
              <Metric key={label} label={label} value={String(value)} />
            ),
          )}
      </div>
    </DetailViewHeaderShell>,
  );
}
