"use client";

import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import {
  ChevronDown,
  GitBranch,
  Globe,
  MessageSquare,
  MoreVertical,
  Send,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import { memo } from "react";
import type { FlowEdgeSpec, FlowNodeSpec } from "../lib/api";

export interface FlowCardData extends Record<string, unknown> {
  spec: FlowNodeSpec;
  locale: "en" | "my";
  selected?: boolean;
  connectedChannels?: string[];
  traceStatus?: "ok" | "routed" | "paused" | "error";
  traceRoute?: string | null;
}

export type KhitFlowNode = Node<FlowCardData, "khitflow">;

/**
 * Computes a clean top-down vertical DAG layout (centered columns, generous spacing)
 * matching the minimal editorial workflow canvas style.
 */
export function computeVerticalLayout(
  nodes: FlowNodeSpec[],
  edges: FlowEdgeSpec[],
  force = false,
): Record<string, { x: number; y: number }> {
  if (nodes.length === 0) return {};

  // Keep user's custom vertical coordinates unless forced or legacy horizontal layout detected
  if (!force && nodes.length >= 2) {
    const ys = nodes.map((n) => n.position.y);
    const xs = nodes.map((n) => n.position.x);
    const ySpan = Math.max(...ys) - Math.min(...ys);
    const xSpan = Math.max(...xs) - Math.min(...xs);
    if (ySpan >= 240 && ySpan >= xSpan * 0.55) {
      return Object.fromEntries(nodes.map((n) => [n.id, n.position]));
    }
  }

  const incoming = new Map<string, number>();
  const outgoing = new Map<string, string[]>();
  for (const n of nodes) {
    incoming.set(n.id, 0);
    outgoing.set(n.id, []);
  }
  for (const e of edges) {
    if (outgoing.has(e.source) && incoming.has(e.target)) {
      outgoing.get(e.source)!.push(e.target);
      incoming.set(e.target, (incoming.get(e.target) || 0) + 1);
    }
  }

  const depth = new Map<string, number>();
  const roots = nodes.filter((n) => n.type === "trigger" || (incoming.get(n.id) || 0) === 0);
  const queue = roots.length > 0 ? roots.map((r) => r.id) : [nodes[0].id];
  for (const id of queue) depth.set(id, 0);

  let idx = 0;
  while (idx < queue.length) {
    const cur = queue[idx++];
    const d = depth.get(cur) || 0;
    for (const next of outgoing.get(cur) || []) {
      if ((depth.get(next) ?? -1) < d + 1 && d < nodes.length) {
        depth.set(next, d + 1);
        queue.push(next);
      }
    }
  }

  const layers = new Map<number, FlowNodeSpec[]>();
  for (const n of nodes) {
    const d = depth.get(n.id) ?? 0;
    if (!layers.has(d)) layers.set(d, []);
    layers.get(d)!.push(n);
  }

  const positions: Record<string, { x: number; y: number }> = {};
  const centerX = 360;
  const colGap = 330;
  const rowGap = 205;

  const sortedDepths = Array.from(layers.keys()).sort((a, b) => a - b);
  sortedDepths.forEach((d, rowIdx) => {
    const row = layers.get(d)!;
    const totalWidth = (row.length - 1) * colGap;
    const startX = centerX - totalWidth / 2;
    row.forEach((n, colIdx) => {
      positions[n.id] = {
        x: Math.round(startX + colIdx * colGap),
        y: Math.round(40 + rowIdx * rowGap),
      };
    });
  });

  return positions;
}

export const FlowCanvasNode = memo(function FlowCanvasNode({
  data,
  selected,
}: NodeProps<KhitFlowNode>) {
  const { spec, locale, traceStatus, traceRoute } = data;
  const displayLabel = locale === "my" && spec.label_my ? spec.label_my : spec.label;
  const isHighlighted = Boolean(selected || data.selected);

  const borderClass =
    traceStatus === "paused"
      ? "border-amber-400 ring-4 ring-amber-500/12"
      : traceStatus === "ok" || traceStatus === "routed"
        ? "border-[#0f766e] ring-4 ring-[#0f766e]/12"
        : isHighlighted
          ? "border-[#0f766e] ring-4 ring-[#0f766e]/12"
          : spec.type === "llm_agent"
            ? "border-[#0f766e]/35 hover:border-[#0f766e]/65"
            : spec.type === "approval"
              ? "border-amber-500/40 hover:border-amber-500/70"
              : "border-[#e7e5e0] hover:border-[#d4d0c8]";

  // Trigger card — crisp two-row header + live bound channel pills + event title + bottom bolt badge
  if (spec.type === "trigger") {
    const channels = spec.trigger?.channels || ["telegram", "messenger"];
    const liveSet = new Set(data.connectedChannels || []);
    const liveCount = channels.filter((c) => liveSet.has(c)).length;

    return (
      <div
        className={`relative w-[292px] select-none rounded-xl border bg-white text-left shadow-[0_1px_2px_rgba(20,20,19,0.04)] transition-[border-color,box-shadow] duration-100 ${borderClass}`}
      >
        <div className="flex items-center justify-between gap-2 border-b border-[#f1f0ec] px-3.5 py-2.5">
          <div className="flex flex-wrap items-center gap-1">
            {channels.slice(0, 3).map((ch) => {
              const isLive = liveSet.has(ch);
              const label =
                ch === "web_chat"
                  ? "Web Chat"
                  : ch.charAt(0).toUpperCase() + ch.slice(1);
              return (
                <span
                  key={ch}
                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                    isLive
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                      : "border-[#eceae4] bg-[#fafaf8] text-[#141413]"
                  }`}
                >
                  {isLive ? (
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  ) : (
                    <MessageSquare className="h-2.5 w-2.5 text-[#78716c]" />
                  )}
                  {label}
                  {isLive && <span className="text-[9px] font-semibold uppercase">Live</span>}
                </span>
              );
            })}
          </div>
          <MoreVertical className="h-3.5 w-3.5 shrink-0 text-[#a8a29e]" />
        </div>
        <div className="flex items-center justify-between gap-2 px-3.5 py-3">
          <p className="text-[13px] font-semibold leading-snug text-[#141413]">{displayLabel}</p>
          {liveCount > 0 && (
            <span className="shrink-0 font-mono text-[10px] font-semibold text-[#0f766e]">
              {liveCount} bound
            </span>
          )}
        </div>

        <Handle
          type="source"
          position={Position.Bottom}
          className="!-bottom-2.5 !flex !h-5 !w-5 !items-center !justify-center !rounded-full !border !border-[#0f766e]/35 !bg-[#f0fdfa]"
        >
          <Zap className="pointer-events-none h-2.5 w-2.5 text-[#0f766e]" />
        </Handle>
      </div>
    );
  }

  // AI Assistant / LLM Agent card — subtle jade hairline border + Model & Tools rows
  if (spec.type === "llm_agent") {
    const modelShort = (spec.llm_agent?.model || "openai/gpt-6-luna").split("/").pop();
    return (
      <div
        className={`relative w-[292px] select-none rounded-xl border bg-white text-left shadow-[0_1px_2px_rgba(20,20,19,0.04)] transition-[border-color,box-shadow] duration-100 ${borderClass}`}
      >
        <Handle type="target" position={Position.Top} />

        <div className="px-3.5 pb-3 pt-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#0f766e]" />
              <p className="truncate text-[13px] font-semibold text-[#141413]">{displayLabel}</p>
            </div>
            <MoreVertical className="h-3.5 w-3.5 shrink-0 text-[#a8a29e]" />
          </div>
          {spec.llm_agent?.system_prompt && (
            <p className="mt-1.5 line-clamp-2 text-[12px] leading-relaxed text-[#57534e]">
              {spec.llm_agent.system_prompt}
            </p>
          )}
        </div>

        <div className="space-y-1.5 border-t border-[#f1f0ec] px-3.5 py-2.5 text-[11px]">
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium text-[#78716c]">Model</span>
            <span className="inline-flex items-center gap-1 rounded-md bg-[#f5f5f2] px-2 py-0.5 font-medium text-[#141413]">
              {modelShort}
              <ChevronDown className="h-3 w-3 text-[#78716c]" />
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium text-[#78716c]">Tools</span>
            <span className="inline-flex items-center gap-1 rounded-md bg-[#f5f5f2] px-2 py-0.5 text-[#57534e]">
              <Globe className="h-3 w-3 text-[#0f766e]" />
              <span>{spec.llm_agent?.respond_in_user_language ? "EN / MY" : "ADK 2.0"}</span>
            </span>
          </div>
        </div>

        <Handle type="source" position={Position.Bottom} />
      </div>
    );
  }

  // Classifier / Approval / Reply cards — crisp neutral or warm-amber structured cards
  const isClassifier = spec.type === "classifier";
  const isApproval = spec.type === "approval";
  const Icon = isClassifier ? GitBranch : isApproval ? ShieldCheck : Send;
  const iconColor = isApproval ? "text-amber-700" : "text-[#57534e]";
  const description = isClassifier
    ? spec.classifier?.instructions
    : isApproval
      ? spec.approval?.instructions
      : spec.reply?.template || "{{last_output}}";

  return (
    <div
      className={`relative w-[292px] select-none rounded-xl border bg-white text-left shadow-[0_1px_2px_rgba(20,20,19,0.04)] transition-[border-color,box-shadow] duration-100 ${borderClass}`}
    >
      <Handle type="target" position={Position.Top} />

      <div className="px-3.5 py-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5">
            <Icon className={`h-3.5 w-3.5 shrink-0 ${iconColor}`} />
            <p className="truncate text-[13px] font-semibold text-[#141413]">{displayLabel}</p>
          </div>
          <MoreVertical className="h-3.5 w-3.5 shrink-0 text-[#a8a29e]" />
        </div>

        {description && (
          <p
            className={`mt-1.5 line-clamp-2 text-[12px] leading-relaxed text-[#57534e] ${
              spec.type === "reply" ? "font-mono text-[11px]" : ""
            }`}
          >
            {description}
          </p>
        )}

        {isClassifier && spec.classifier && (
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1.5 border-t border-[#f1f0ec] pt-2 text-[11px]">
            <span className="font-medium text-[#78716c]">Classifier</span>
            <div className="flex flex-wrap items-center gap-1">
              <span className="rounded-md bg-[#f5f5f2] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#141413]">
                {spec.classifier.question_type === "binary"
                  ? `jev ≥ ${Math.round((spec.classifier.threshold ?? 0.8) * 100)}%`
                  : "jev-latest"}
              </span>
              {Object.keys(spec.classifier.criteria || {})
                .slice(0, 2)
                .map((route) => (
                  <span
                    key={route}
                    className="rounded-md bg-[#f0fdfa] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#0f766e]"
                  >
                    {route}
                  </span>
                ))}
            </div>
          </div>
        )}

        {isApproval && (
          <div className="mt-2.5 flex items-center justify-between border-t border-[#f1f0ec] pt-2 text-[11px]">
            <span className="font-medium text-[#78716c]">Gate</span>
            <span className="rounded-md bg-amber-50 px-2 py-0.5 font-medium text-amber-800">
              Requires approval
            </span>
          </div>
        )}

        {traceRoute && (
          <div className="mt-2 rounded-md bg-[#f0fdfa] px-2 py-1 font-mono text-[10px] font-semibold text-[#0f766e]">
            Routed → {traceRoute}
          </div>
        )}
      </div>

      {spec.type !== "reply" && <Handle type="source" position={Position.Bottom} />}
    </div>
  );
});

export const KHITFLOW_NODE_TYPES = {
  khitflow: FlowCanvasNode,
};
