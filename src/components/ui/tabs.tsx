"use client";

import * as React from "react";
import * as TabsPrimitive from "@radix-ui/react-tabs";
import { motion, LayoutGroup } from "framer-motion";
import { cn } from "@/lib/utils";

/**
 * Premium tabs with an animated sliding indicator (framer-motion `layoutId`).
 * Two visual variants:
 *   - "pill"      → segmented glass control, indicator is a floating pill
 *   - "underline" → minimal, indicator is a gradient underline (Claude/Linear-style)
 */
type TabsVariant = "pill" | "underline";

interface TabsCtx {
  variant: TabsVariant;
  /** Unique id so multiple Tabs on one page don't share an indicator. */
  groupId: string;
}
const TabsContext = React.createContext<TabsCtx>({ variant: "pill", groupId: "tabs" });

const Tabs = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Root> & { variant?: TabsVariant }
>(({ variant = "pill", ...props }, ref) => {
  // Stable, unique per-instance id (useId keeps SSR/CSR in sync).
  const reactId = React.useId();
  const groupId = `tabs${reactId}`;
  return (
    <TabsContext.Provider value={{ variant, groupId }}>
      <LayoutGroup id={groupId}>
        <TabsPrimitive.Root ref={ref} {...props} />
      </LayoutGroup>
    </TabsContext.Provider>
  );
});
Tabs.displayName = "Tabs";

const TabsList = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.List>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.List>
>(({ className, ...props }, ref) => {
  const { variant } = React.useContext(TabsContext);
  return (
    <TabsPrimitive.List
      ref={ref}
      className={cn(
        "relative inline-flex items-center text-muted-foreground",
        variant === "pill"
          ? "glass-panel h-11 justify-center gap-1 rounded-2xl p-1"
          : "h-11 gap-6 border-b border-border/60",
        className
      )}
      {...props}
    />
  );
});
TabsList.displayName = TabsPrimitive.List.displayName;

const TabsTrigger = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>
>(({ className, children, value, ...props }, ref) => {
  const { variant, groupId } = React.useContext(TabsContext);

  return (
    <TabsPrimitive.Trigger
      ref={ref}
      value={value}
      className={cn(
        "group relative z-10 inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4",
        variant === "pill"
          ? "rounded-xl px-4 py-1.5 data-[state=active]:text-foreground data-[state=inactive]:hover:text-foreground"
          : "px-1 pb-3 pt-1 data-[state=active]:text-foreground data-[state=inactive]:hover:text-foreground",
        className
      )}
      {...props}
    >
      {/* Sliding indicator — only the active trigger renders it; layoutId lets
          it animate smoothly from tab to tab. */}
      <IndicatorMount groupId={groupId} variant={variant} />
      <span className="relative z-10 inline-flex items-center gap-2">{children}</span>
    </TabsPrimitive.Trigger>
  );
});
TabsTrigger.displayName = TabsPrimitive.Trigger.displayName;

/**
 * Renders the motion indicator when its parent trigger is active. We read the
 * `data-state` from the nearest trigger via a ref on a sibling probe.
 */
function IndicatorMount({ groupId, variant }: { groupId: string; variant: TabsVariant }) {
  const probeRef = React.useRef<HTMLSpanElement | null>(null);
  const [isActive, setIsActive] = React.useState(false);

  React.useEffect(() => {
    const trigger = probeRef.current?.closest("[role=tab]");
    if (!trigger) return;
    const sync = () => setIsActive(trigger.getAttribute("data-state") === "active");
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(trigger, { attributes: true, attributeFilter: ["data-state"] });
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <span ref={probeRef} className="pointer-events-none absolute h-0 w-0" aria-hidden />
      {isActive &&
        (variant === "pill" ? (
          <motion.span
            layoutId={`${groupId}-indicator`}
            className="tab-indicator absolute inset-0 z-0 rounded-xl"
            transition={{ type: "spring", stiffness: 380, damping: 32 }}
          />
        ) : (
          <motion.span
            layoutId={`${groupId}-indicator`}
            className="absolute inset-x-0 -bottom-px z-0 h-0.5 rounded-full bg-gradient-to-r from-white/80 to-white/40 shadow-[0_0_12px_hsl(0_0%_100%_/_0.5)]"
            transition={{ type: "spring", stiffness: 380, damping: 32 }}
          />
        ))}
    </>
  );
}

const TabsContent = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content>
>(({ className, children, ...props }, ref) => (
  <TabsPrimitive.Content
    ref={ref}
    className={cn(
      "mt-5 outline-none focus-visible:ring-2 focus-visible:ring-ring data-[state=active]:animate-fade-up",
      className
    )}
    {...props}
  >
    {children}
  </TabsPrimitive.Content>
));
TabsContent.displayName = TabsPrimitive.Content.displayName;

export { Tabs, TabsList, TabsTrigger, TabsContent };
