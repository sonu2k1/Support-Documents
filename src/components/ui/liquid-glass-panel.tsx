"use client";

import React, { useRef, useState, useEffect, type ReactNode } from "react";
import { ArrowLeftToLine, ArrowRightFromLine, ArrowLeftFromLine, ArrowRightToLine } from "lucide-react";
import { useNavigationRefraction } from "./liquid-glass-expandable-sidebar";

interface LiquidGlassPanelProps {
  side: "left" | "right";
  title: string;
  subtitle?: string;
  icon: ReactNode;
  accentClass?: string;
  defaultExpanded?: boolean;
  expandedWidthClass?: string;
  children: ReactNode;
}

const glassPanelStyles = `
.lgp-surface {
  background:
    linear-gradient(155deg, rgba(255, 255, 255, 0.72) 0%, rgba(255, 255, 255, 0.42) 48%, rgba(248, 250, 252, 0.56) 100%);
  -webkit-backdrop-filter: blur(18px) saturate(1.45);
  backdrop-filter: blur(18px) saturate(1.45) var(--gn-displacement, blur(0px));
  mask-image: var(--gn-lens-mask, none);
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, 0.68),
    inset 0 1px 1.5px rgba(255, 255, 255, 0.95),
    inset 0 -1px 1.5px rgba(255, 255, 255, 0.55),
    inset 0 10px 16px -10px rgba(255, 255, 255, 0.8),
    inset 0 -8px 14px -10px rgba(15, 23, 42, 0.08),
    0 14px 32px -18px rgba(15, 23, 42, 0.24),
    0 2px 8px -2px rgba(15, 23, 42, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.55);
}

.lgp-rail {
  background:
    linear-gradient(160deg, rgba(255, 255, 255, 0.82) 0%, rgba(255, 255, 255, 0.52) 100%);
  -webkit-backdrop-filter: blur(20px) saturate(1.5);
  backdrop-filter: blur(20px) saturate(1.5);
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, 0.78),
    inset 0 1px 1.5px rgba(255, 255, 255, 0.98),
    0 12px 28px -14px rgba(15, 23, 42, 0.22);
  border: 1px solid rgba(255, 255, 255, 0.65);
}

.lgp-scroll[data-scrollable="true"] {
  mask-image: linear-gradient(
    transparent,
    black var(--lgp-fade-top, 0px),
    black calc(100% - var(--lgp-fade-bottom, 0px)),
    transparent
  );
}
.lgp-scroll[data-scroll-start="true"] { --lgp-fade-top: 12px; }
.lgp-scroll[data-scroll-end="true"] { --lgp-fade-bottom: 16px; }
.lgp-scroll:focus-within { mask-image: none; }

@media (prefers-reduced-transparency: reduce) {
  .lgp-surface, .lgp-rail {
    background: rgba(255, 255, 255, 0.96);
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
  }
}
`;

export const LiquidGlassPanel: React.FC<LiquidGlassPanelProps> = ({
  side,
  title,
  subtitle,
  icon,
  accentClass = "bg-indigo-100/80 text-indigo-700",
  defaultExpanded = true,
  expandedWidthClass = "lg:w-[320px] xl:w-[350px]",
  children,
}) => {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const scopeRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useNavigationRefraction(scopeRef, 18);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el || !expanded) return;

    const updateEdges = () => {
      const remaining = el.scrollHeight - el.clientHeight;
      el.dataset.scrollable = String(remaining > 2);
      el.dataset.scrollStart = String(el.scrollTop > 2);
      el.dataset.scrollEnd = String(remaining - el.scrollTop > 2);
    };

    updateEdges();
    const ro = new ResizeObserver(updateEdges);
    ro.observe(el);
    el.addEventListener("scroll", updateEdges, { passive: true });
    return () => {
      ro.disconnect();
      el.removeEventListener("scroll", updateEdges);
    };
  }, [expanded]);

  const CollapseIcon = side === "left" ? ArrowLeftToLine : ArrowRightToLine;
  const ExpandIcon = side === "left" ? ArrowRightFromLine : ArrowLeftFromLine;

  return (
    <div
      ref={scopeRef}
      className={`relative h-full flex-shrink-0 transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] w-full ${
        expanded ? expandedWidthClass : "lg:w-[62px]"
      }`}
    >
      <style dangerouslySetInnerHTML={{ __html: glassPanelStyles }} />

      {!expanded ? (
        <aside
          data-gn-lens={side}
          onClick={() => setExpanded(true)}
          title={`Expand ${title}`}
          className="lgp-rail h-full w-full rounded-[28px] py-3 px-1.5 flex lg:flex-col items-center justify-between lg:justify-start gap-3 cursor-pointer hover:brightness-[1.03] transition select-none"
        >
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center shadow-xs flex-shrink-0 ${accentClass}`}>
            {icon}
          </div>

          <button
            type="button"
            aria-label={`Expand ${title}`}
            onClick={(e) => {
              e.stopPropagation();
              setExpanded(true);
            }}
            className="w-9 h-9 rounded-xl hover:bg-white/60 flex items-center justify-center text-slate-700 transition flex-shrink-0"
          >
            <ExpandIcon className="w-4 h-4" />
          </button>

          <div
            className="hidden lg:flex flex-1 items-center justify-center overflow-hidden"
            style={{ writingMode: "vertical-rl" }}
          >
            <span className="text-[11px] font-bold tracking-wider uppercase text-slate-600/90 rotate-180 whitespace-nowrap">
              {title}
            </span>
          </div>
          <span className="lg:hidden text-xs font-bold text-slate-700">{title}</span>
        </aside>
      ) : (
        <aside
          data-gn-lens={side}
          className="lgp-surface h-full w-full rounded-[24px] flex flex-col overflow-hidden"
        >
          {/* Glass Panel Header */}
          <div
            className={`flex-shrink-0 px-3.5 py-2.5 border-b border-white/60 flex items-center gap-2.5 bg-white/30 ${
              side === "right" ? "flex-row-reverse" : ""
            }`}
          >
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center shadow-xs flex-shrink-0 ${accentClass}`}>
              {icon}
            </div>
            <div className={`min-w-0 flex-1 ${side === "right" ? "text-right" : ""}`}>
              <div className="text-xs font-bold text-slate-900 truncate leading-tight">
                {title}
              </div>
              {subtitle && (
                <div className="text-[10.5px] text-slate-500 truncate leading-tight mt-0.5">
                  {subtitle}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => setExpanded(false)}
              title={`Collapse ${title}`}
              aria-label={`Collapse ${title}`}
              className="w-8 h-8 rounded-xl hover:bg-white/70 active:scale-95 flex items-center justify-center text-slate-600 hover:text-slate-900 transition flex-shrink-0"
            >
              <CollapseIcon className="w-4 h-4" />
            </button>
          </div>

          {/* Independent Scroll Body */}
          <div
            ref={scrollRef}
            className="lgp-scroll flex-1 min-h-0 overflow-y-auto overflow-x-hidden p-2.5 space-y-3 custom-scrollbar"
          >
            {children}
          </div>
        </aside>
      )}
    </div>
  );
};
