import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import {
  Box,
  ArrowUpRight as Arrow,
  Check as Tick,
  Copy as CopyGlyph,
  Info as InfoGlyph,
  RefreshCw as Reload,
  ChevronDown as Down,
  Zap,
  Clock,
  Workflow,
  Wrench,
  Search,
  ChevronRight as Chevron,
  Minus as Subtract,
  Plus as Add,
  Scan as Fit,
  UnfoldVertical as Expand,
} from "lucide-react";
export const cn = (...values) => twMerge(clsx(values));
const glyph =
  (Icon) =>
  ({ size }) => <Icon size={size === "sm" ? 12 : 16} aria-hidden="true" />;
export const Scan = glyph(Fit),
  Minus = glyph(Subtract),
  Plus = glyph(Add),
  UnfoldVertical = glyph(Expand),
  ChevronRight = glyph(Chevron),
  ChevronDown = glyph(Down),
  ArrowUpRight = glyph(Arrow),
  Check = glyph(Tick),
  Copy = glyph(CopyGlyph),
  Info = glyph(InfoGlyph);
export function ItemTypeIcon({ type, size }) {
  const Icon =
    {
      GENERATION: Zap,
      EVENT: Clock,
      TOOL: Wrench,
      RETRIEVER: Search,
      CHAIN: Workflow,
    }[type] || Box;
  return <Icon size={size === "sm" ? 12 : 16} aria-label={type} />;
}
export function useTheme() {
  return { resolvedTheme: document.documentElement.dataset.theme || "light" };
}
export function Button({ size, variant, ...props }) {
  return <button type="button" {...props} />;
}
export function Switch({ size, onCheckedChange, checked, ...props }) {
  return (
    <input
      type="checkbox"
      role="switch"
      checked={checked}
      onChange={(e) => onCheckedChange?.(e.target.checked)}
      {...props}
    />
  );
}
export function Tooltip({ label, children }) {
  return children({ getTriggerProps: () => ({ title: label }) });
}
export function Layer({ children }) {
  return children;
}

export type LinkProps = React.ComponentProps<"a">;

export function Link({ onNavigate, ...props }) {
  return (
    <a
      {...props}
      onClick={(event) => {
        props.onClick?.(event);
        if (
          !event.defaultPrevented &&
          !event.metaKey &&
          !event.shiftKey &&
          !event.ctrlKey &&
          !event.altKey
        )
          onNavigate?.();
      }}
    />
  );
}

export function FloatingController({ children, enabled }) {
  return children({
    getTriggerProps: (props = {}) => ({
      ...props,
      ...(enabled && props["aria-label"] ? { title: props["aria-label"] } : {}),
    }),
  });
}

export function useSidebarSurface() {
  return "expanded";
}

export function useAppShellSidebarActions() {
  return {
    close: () =>
      document.querySelector("#sidebar")?.classList.remove("mobile-open"),
  };
}

export const ROUTE_GROUP_BADGES = {};

export function ItemTypeTile({ type }) {
  return (
    <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-sm bg-muted">
      <ItemTypeIcon type={type} />
    </span>
  );
}

export function Spinner() {
  return <Reload className="animate-spin" size={12} aria-hidden="true" />;
}

export function HoverCard({ children }) {
  return children({ getTriggerProps: () => ({}) });
}

export function Tabs({ children }) {
  return <div>{children}</div>;
}

Tabs.List = function TabList({ children }) {
  return <div>{children}</div>;
};
Tabs.Trigger = function TabTrigger({ children }) {
  return <span>{children}</span>;
};

export function DocPopup({ children }) {
  return children({ getTriggerProps: () => ({}) });
}

export function DocPopupTrigger({ triggerProps }) {
  return <Info {...triggerProps} />;
}
