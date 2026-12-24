"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Background,
  BackgroundVariant,
  Controls,
  MarkerType,
  ReactFlow,
  type Connection,
  type Edge,
  type OnNodesChange,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  ArrowLeft,
  Check,
  Code2,
  GitBranch,
  LayoutGrid,
  Play,
  Plus,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  Workflow,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import {
  computeVerticalLayout,
  KHITFLOW_NODE_TYPES,
  type KhitFlowNode,
} from "../../../components/FlowCanvasNode";
import { useI18n } from "../../../i18n/I18nContext";
import {
  api,
  type ChannelItem,
  type FlowNodeSpec,
  type WorkflowGraphSpec,
  type WorkflowItem,
} from "../../../lib/api";

const FIT_VIEW_OPTIONS = { padding: 0.28, maxZoom: 1 };

const MODEL_OPTIONS = [
  "openai/gpt-6-luna",
  "gemini/gemini-3.8-flash",
  "gemini/gemini-flash-lite-latest",
  "anthropic/claude-haiku-5-5",
];

const ADD_STEPS = [
  { type: "classifier" as const, label: "Jev Classifier", icon: GitBranch },
  { type: "llm_agent" as const, label: "AI Assistant", icon: Sparkles },
  { type: "approval" as const, label: "Approval Gate", icon: ShieldCheck },
  { type: "reply" as const, label: "Send Reply", icon: Send },
];

function createNodeSpec(
  type: Exclude<FlowNodeSpec["type"], "trigger">,
  existing: FlowNodeSpec[],
): FlowNodeSpec {
  const id = `${type}_${existing.length + 1}_${Date.now().toString(36).slice(-3)}`;
  const maxY = existing.reduce((m, n) => Math.max(m, n.position.y), 40);
  const pos = { x: 360, y: maxY + 205 };

  if (type === "classifier") {
    return {
      id,
      type,
      label: "Jev Classifier",
      label_my: "Jev ခွဲခြားမှု",
      position: pos,
      classifier: {
        engine: "auto",
        jev_model: "jev-latest",
        llm_model: "openai/gpt-6-luna",
        question_type: "binary",
        instructions: "Does this message require manual review?",
        criteria: {},
        binary_criteria: "True if urgent, high-value, or ambiguous.",
        threshold: 0.8,
      },
    };
  }
  if (type === "llm_agent") {
    return {
      id,
      type,
      label: "AI Assistant",
      label_my: "AI လက်ထောက်",
      position: pos,
      llm_agent: {
        model: "openai/gpt-6-luna",
        system_prompt: "Draft a helpful, concise reply in the customer's language.",
        respond_in_user_language: true,
      },
    };
  }
  if (type === "approval") {
    return {
      id,
      type,
      label: "Human Approval",
      label_my: "ဝန်ထမ်းအတည်ပြုချက်",
      position: pos,
      approval: {
        title: "Staff Review Required",
        instructions: "Verify details and approve before sending to the customer.",
      },
    };
  }
  return {
    id,
    type: "reply",
    label: "Send Reply",
    label_my: "ပြန်ကြားချက်ပို့ရန်",
    position: pos,
    reply: { template: "{{last_output}}" },
  };
}

function summarizeStep(node: FlowNodeSpec): string {
  if (node.type === "trigger") {
    return `Runs on ${(node.trigger?.channels || ["telegram"]).join(", ")} messages`;
  }
  if (node.type === "classifier") {
    return node.classifier?.instructions || "Routes message with TypeSafe Jev";
  }
  if (node.type === "llm_agent") {
    return node.llm_agent?.system_prompt || "Generates response with AI model";
  }
  if (node.type === "approval") {
    return node.approval?.instructions || "Pauses for staff approval";
  }
  return `Sends ${node.reply?.template || "{{last_output}}"}`;
}

function AgentCanvasInner() {
  const { locale, t } = useI18n();
  const qc = useQueryClient();
  const searchParams = useSearchParams();
  const wfQueryId = searchParams.get("wf");

  const { data: workflows = [] } = useQuery({
    queryKey: ["workflows"],
    queryFn: api.listWorkflows,
  });
  const { data: channels = [] } = useQuery({
    queryKey: ["channels"],
    queryFn: api.listChannels,
  });

  const [selectedId, setSelectedId] = useState<string>("");
  const [draftSpec, setDraftSpec] = useState<WorkflowGraphSpec | null>(null);
  const [rfNodes, setRfNodes] = useState<KhitFlowNode[]>([]);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"build" | "json">("build");
  const [savedNotice, setSavedNotice] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (wfQueryId) setSelectedId(wfQueryId);
  }, [wfQueryId]);

  const activeWorkflow: WorkflowItem | undefined =
    workflows.find((w) => w.id === selectedId) || workflows[0];

  useEffect(() => {
    if (!activeWorkflow) return;
    const cloned = structuredClone(activeWorkflow.graph_spec);
    const verticalPos = computeVerticalLayout(cloned.nodes, cloned.edges, false);
    cloned.nodes = cloned.nodes.map((n) => ({
      ...n,
      position: verticalPos[n.id] || n.position,
    }));
    setDraftSpec(cloned);
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
    setDirty(false);
    setSaveError("");
  }, [activeWorkflow?.id]);

  const toggleMutation = useMutation({
    mutationFn: ({ id, is_active }: { id: string; is_active: boolean }) =>
      api.updateWorkflow(id, { is_active }),
    onMutate: async ({ id, is_active }) => {
      await qc.cancelQueries({ queryKey: ["workflows"] });
      const prev = qc.getQueryData<WorkflowItem[]>(["workflows"]);
      qc.setQueryData<WorkflowItem[]>(["workflows"], (old) =>
        old?.map((w) => (w.id === id ? { ...w, is_active } : w)),
      );
      return { prev };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(["workflows"], ctx.prev);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["workflows"] }),
  });

  const saveMutation = useMutation({
    mutationFn: ({ id, graph_spec }: { id: string; graph_spec: WorkflowGraphSpec }) =>
      api.updateWorkflow(id, { graph_spec }),
    onSuccess: () => {
      setSavedNotice(true);
      setDirty(false);
      setSaveError("");
      setTimeout(() => setSavedNotice(false), 1800);
      qc.invalidateQueries({ queryKey: ["workflows"] });
    },
    onError: (err) => {
      setSaveError(err instanceof Error ? err.message : "Failed to save workflow");
    },
  });

  const bindChannelMutation = useMutation({
    mutationFn: ({ channel, workflowId }: { channel: ChannelItem; workflowId: string | null }) =>
      api.upsertChannel(channel.provider, {
        display_name: channel.display_name,
        is_enabled: channel.is_enabled,
        default_workflow_id: workflowId,
      }),
    onMutate: async ({ channel, workflowId }) => {
      await qc.cancelQueries({ queryKey: ["channels"] });
      const prev = qc.getQueryData<ChannelItem[]>(["channels"]);
      qc.setQueryData<ChannelItem[]>(["channels"], (old) =>
        old?.map((c) =>
          c.provider === channel.provider ? { ...c, default_workflow_id: workflowId } : c,
        ),
      );
      return { prev };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(["channels"], ctx.prev);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["channels"] }),
  });

  const connectedChannelsKey = useMemo(
    () =>
      channels
        .filter((c) => c.is_enabled && c.default_workflow_id === activeWorkflow?.id)
        .map((c) => c.provider)
        .sort()
        .join(","),
    [channels, activeWorkflow?.id],
  );
  const connectedChannels = useMemo(
    () => (connectedChannelsKey ? connectedChannelsKey.split(",") : []),
    [connectedChannelsKey],
  );

  const updateDraft = (fn: (spec: WorkflowGraphSpec) => WorkflowGraphSpec) => {
    setDraftSpec((prev) => {
      if (!prev) return prev;
      setDirty(true);
      setSaveError("");
      return fn(prev);
    });
  };

  const addNode = (type: Exclude<FlowNodeSpec["type"], "trigger">) => {
    updateDraft((prev) => {
      const nextNode = createNodeSpec(type, prev.nodes);
      const lastNode = prev.nodes[prev.nodes.length - 1];
      const nextEdges =
        lastNode && lastNode.type !== "reply"
          ? [
              ...prev.edges,
              {
                id: `e_${Date.now().toString(36)}`,
                source: lastNode.id,
                target: nextNode.id,
                route: null,
              },
            ]
          : prev.edges;
      setSelectedNodeId(nextNode.id);
      setSelectedEdgeId(null);
      return { ...prev, nodes: [...prev.nodes, nextNode], edges: nextEdges };
    });
  };

  const autoLayout = () => {
    updateDraft((prev) => {
      const verticalPos = computeVerticalLayout(prev.nodes, prev.edges, true);
      return {
        ...prev,
        nodes: prev.nodes.map((n) => ({ ...n, position: verticalPos[n.id] || n.position })),
      };
    });
  };

  const updateNode = (id: string, patch: Partial<FlowNodeSpec>) => {
    updateDraft((prev) => ({
      ...prev,
      nodes: prev.nodes.map((n) => (n.id === id ? { ...n, ...patch } : n)),
    }));
  };

  const deleteNode = (id: string) => {
    updateDraft((prev) => ({
      ...prev,
      nodes: prev.nodes.filter((n) => n.id !== id),
      edges: prev.edges.filter((e) => e.source !== id && e.target !== id),
    }));
    setSelectedNodeId(null);
  };

  const handleConnect = useCallback((conn: Connection) => {
    if (!conn.source || !conn.target) return;
    setDraftSpec((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        edges: [
          ...prev.edges,
          { id: `e_${Date.now().toString(36)}`, source: conn.source!, target: conn.target!, route: null },
        ],
      };
    });
    setDirty(true);
    setSaveError("");
  }, []);

  // Sync draftSpec / locale changes into React Flow's node state while preserving measured/drag state
  useEffect(() => {
    if (!draftSpec) {
      setRfNodes([]);
      return;
    }
    setRfNodes((prev) => {
      const prevById = new Map(prev.map((n) => [n.id, n]));
      return draftSpec.nodes.map((n) => {
        const existing = prevById.get(n.id);
        const triggerChannels = n.type === "trigger" ? connectedChannels : undefined;
        if (
          existing &&
          existing.data.spec === n &&
          existing.data.locale === locale &&
          existing.data.connectedChannels === triggerChannels &&
          (existing.dragging ||
            (existing.position.x === n.position.x && existing.position.y === n.position.y))
        ) {
          return existing;
        }
        return {
          ...(existing || {}),
          id: n.id,
          type: "khitflow",
          position: existing?.dragging ? existing.position : n.position,
          data:
            existing &&
            existing.data.spec === n &&
            existing.data.locale === locale &&
            existing.data.connectedChannels === triggerChannels
              ? existing.data
              : { spec: n, locale, connectedChannels: triggerChannels },
        };
      });
    });
  }, [draftSpec, locale, connectedChannels]);

  // Sync selection highlight without rebuilding node data or resetting positions
  useEffect(() => {
    setRfNodes((prev) => {
      let changed = false;
      const next = prev.map((n) => {
        const shouldSelect = n.id === selectedNodeId;
        if (Boolean(n.selected) === shouldSelect) return n;
        changed = true;
        return { ...n, selected: shouldSelect };
      });
      return changed ? next : prev;
    });
  }, [selectedNodeId]);

  const onNodesChange: OnNodesChange<KhitFlowNode> = useCallback((changes) => {
    setRfNodes((prev) => changes.applyTo(prev));
  }, []);

  const onNodeDragStop = useCallback((_e: unknown, node: KhitFlowNode) => {
    const rounded = { x: Math.round(node.position.x), y: Math.round(node.position.y) };
    setDraftSpec((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        nodes: prev.nodes.map((n) => (n.id === node.id ? { ...n, position: rounded } : n)),
      };
    });
    setDirty(true);
    setSaveError("");
  }, []);

  const onNodeClick = useCallback((_e: unknown, node: KhitFlowNode) => {
    setSelectedNodeId(node.id);
    setSelectedEdgeId(null);
  }, []);

  const onEdgeClick = useCallback((_e: unknown, edge: Edge) => {
    setSelectedEdgeId(edge.id);
    setSelectedNodeId(null);
  }, []);

  const onPaneClick = useCallback(() => {
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
  }, []);

  const rfEdges: Edge[] = useMemo(() => {
    if (!draftSpec) return [];
    return draftSpec.edges.map((e) => {
      const isSel = e.id === selectedEdgeId;
      const stroke = isSel ? "#0f766e" : "#c8c4bc";
      return {
        id: e.id,
        source: e.source,
        target: e.target,
        type: "smoothstep",
        label: e.route || undefined,
        markerEnd: { type: MarkerType.ArrowClosed, width: 14, height: 14, color: stroke },
        style: { stroke, strokeWidth: isSel ? 2 : 1.4 },
        labelStyle: { fill: isSel ? "#0f766e" : "#57534e", fontSize: 11, fontWeight: 500 },
        labelBgStyle: { fill: "#ffffff", stroke: isSel ? "#0f766e" : "#e7e5e0", strokeWidth: 1 },
        labelBgPadding: [7, 3] as [number, number],
        labelBgBorderRadius: 6,
      };
    });
  }, [draftSpec, selectedEdgeId]);

  const selectedNode = draftSpec?.nodes.find((n) => n.id === selectedNodeId);
  const selectedEdge = draftSpec?.edges.find((e) => e.id === selectedEdgeId);

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col bg-[#fbfaf8]">
      {/* Minimal Studio Top Bar */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e7e5e0] bg-white px-4 py-2.5 sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#f0fdfa] text-[#0f766e]">
            <Workflow className="h-3.5 w-3.5" />
          </span>
          <select
            aria-label="Select workflow"
            value={activeWorkflow?.id || ""}
            onChange={(e) => setSelectedId(e.target.value)}
            className="max-w-[230px] cursor-pointer truncate rounded-md border border-transparent bg-transparent py-1 pr-2 text-sm font-semibold text-[#141413] hover:bg-[#f5f5f2] focus:border-[#e7e5e0] focus:outline-none sm:max-w-[320px]"
          >
            {workflows.map((wf) => (
              <option key={wf.id} value={wf.id}>
                {locale === "my" && wf.name_my ? wf.name_my : wf.name}
              </option>
            ))}
          </select>
          <span className="hidden rounded-md border border-[#eceae4] bg-[#fafaf8] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#78716c] sm:inline">
            ADK 2.0
          </span>
        </div>

        {/* Center Build | JSON Switcher */}
        <div className="hidden items-center gap-1 rounded-lg bg-[#f5f5f2] p-0.5 text-xs md:flex">
          <button
            type="button"
            onClick={() => setViewMode("build")}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1 font-medium transition-colors ${
              viewMode === "build"
                ? "bg-white text-[#141413] shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
                : "text-[#78716c] hover:text-[#141413]"
            }`}
          >
            <Sparkles className="h-3 w-3 text-[#0f766e]" />
            Build
          </button>
          <button
            type="button"
            onClick={() => setViewMode("json")}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1 font-medium transition-colors ${
              viewMode === "json"
                ? "bg-white text-[#141413] shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
                : "text-[#78716c] hover:text-[#141413]"
            }`}
          >
            <Code2 className="h-3 w-3" />
            JSON
          </button>
        </div>

        {/* Right Status + Publish */}
        <div className="flex items-center gap-2">
          {dirty && (
            <span className="rounded-md bg-amber-50 px-2 py-1 text-[11px] font-medium text-amber-800">
              Editing
            </span>
          )}
          {activeWorkflow && (
            <button
              type="button"
              onClick={() =>
                toggleMutation.mutate({ id: activeWorkflow.id, is_active: !activeWorkflow.is_active })
              }
              className={`h-8 cursor-pointer rounded-lg border px-2.5 text-xs font-medium transition-colors ${
                activeWorkflow.is_active
                  ? "border-[#e7e5e0] bg-[#fafaf8] text-[#141413]"
                  : "border-[#e7e5e0] bg-white text-[#78716c]"
              }`}
            >
              {activeWorkflow.is_active ? t("flowActive") : t("flowPaused")}
            </button>
          )}
          {activeWorkflow && draftSpec && (
            <button
              type="button"
              disabled={saveMutation.isPending}
              onClick={() => saveMutation.mutate({ id: activeWorkflow.id, graph_spec: draftSpec })}
              className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-[#141413] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-black disabled:opacity-50"
            >
              {savedNotice && <Check className="h-3.5 w-3.5" />}
              {savedNotice ? t("flowSaved") : t("flowSave")}
            </button>
          )}
        </div>
      </header>

      {saveError && (
        <div className="border-b border-red-200 bg-red-50 px-5 py-2 text-xs font-medium text-[var(--status-danger)]">
          {saveError}
        </div>
      )}

      {/* Main Split: Wide Clean Paper Canvas + Docked Right Companion Panel */}
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* Left/Center Canvas */}
        <div className="relative min-h-[440px] flex-1 bg-[#fbfaf8]">
          {viewMode === "json" ? (
            <div className="h-full overflow-auto p-6">
              <pre className="mx-auto max-w-2xl rounded-xl border border-[#e7e5e0] bg-white p-5 font-mono text-xs leading-relaxed text-[#141413]">
                {JSON.stringify(draftSpec, null, 2)}
              </pre>
            </div>
          ) : (
            <ReactFlow
              key={activeWorkflow?.id || "canvas"}
              className="light"
              nodeTypes={KHITFLOW_NODE_TYPES}
              nodes={rfNodes}
              edges={rfEdges}
              fitView
              fitViewOptions={FIT_VIEW_OPTIONS}
              onNodesChange={onNodesChange}
              onNodeClick={onNodeClick}
              onEdgeClick={onEdgeClick}
              onPaneClick={onPaneClick}
              onNodeDragStop={onNodeDragStop}
              onConnect={handleConnect}
              panOnScroll
              selectionOnDrag={false}
            >
              <Background variant={BackgroundVariant.Dots} color="#e5e2dc" gap={20} size={1} />
              <Controls showInteractive={false} position="bottom-left" />
            </ReactFlow>
          )}

          {/* Bottom-right compact Auto-Layout + Visual/JSON toggle (mirrors clean studio footer) */}
          <div className="absolute bottom-3.5 right-3.5 z-10 flex items-center gap-1.5">
            {viewMode === "build" && (
              <button
                type="button"
                onClick={autoLayout}
                title="Auto-align vertical layout"
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-[#e7e5e0] bg-white px-2.5 text-[11px] font-medium text-[#57534e] shadow-[0_1px_3px_rgba(20,20,19,0.05)] hover:bg-[#f5f5f2] hover:text-[#141413]"
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Align</span>
              </button>
            )}
            <div className="flex items-center rounded-lg border border-[#e7e5e0] bg-white p-0.5 shadow-[0_1px_3px_rgba(20,20,19,0.05)]">
              <button
                type="button"
                onClick={() => setViewMode("build")}
                aria-label="Visual canvas view"
                className={`cursor-pointer rounded-md p-1.5 ${
                  viewMode === "build"
                    ? "bg-[#f5f5f2] text-[#141413]"
                    : "text-[#78716c] hover:text-[#141413]"
                }`}
              >
                <Workflow className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("json")}
                aria-label="JSON spec view"
                className={`cursor-pointer rounded-md p-1.5 ${
                  viewMode === "json"
                    ? "bg-[#f5f5f2] text-[#141413]"
                    : "text-[#78716c] hover:text-[#141413]"
                }`}
              >
                <Code2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Right Docked Companion Panel (Overview + Step Inspector) */}
        <aside className="flex w-full shrink-0 flex-col border-t border-[#e7e5e0] bg-white lg:w-[350px] lg:border-l lg:border-t-0">
          {selectedNode ? (
            <>
              <div className="flex items-center justify-between border-b border-[#f1f0ec] px-4 py-3">
                <button
                  type="button"
                  onClick={() => setSelectedNodeId(null)}
                  className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[#57534e] hover:text-[#141413]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Overview
                </button>
                <span className="rounded-md bg-[#f5f5f2] px-2 py-0.5 font-mono text-[10px] font-medium text-[#57534e]">
                  {selectedNode.type.replace("_", " ")}
                </span>
              </div>

              <div className="flex-1 space-y-3.5 overflow-y-auto p-4 text-xs">
                <div>
                  <label className="mb-1 block font-medium text-[#57534e]">Step title (EN)</label>
                  <input
                    value={selectedNode.label}
                    onChange={(e) => updateNode(selectedNode.id, { label: e.target.value })}
                    className="w-full rounded-lg border border-[#e7e5e0] px-2.5 py-2 text-[#141413] focus:border-[#0f766e] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-[#57534e]">Step title (MY)</label>
                  <input
                    value={selectedNode.label_my}
                    onChange={(e) => updateNode(selectedNode.id, { label_my: e.target.value })}
                    className="w-full rounded-lg border border-[#e7e5e0] px-2.5 py-2 text-[#141413] focus:border-[#0f766e] focus:outline-none"
                  />
                </div>

                {selectedNode.type === "trigger" && activeWorkflow && (
                  <div className="space-y-2 border-t border-[#f1f0ec] pt-3">
                    <div className="flex items-center justify-between">
                      <label className="font-semibold text-[#141413]">Connected Channels</label>
                      <Link
                        href="/app/channels"
                        className="text-[11px] font-medium text-[#0f766e] hover:underline"
                      >
                        Manage tokens →
                      </Link>
                    </div>
                    <p className="text-[11px] leading-relaxed text-[#78716c]">
                      Toggle which channels route incoming messages into this workflow.
                    </p>
                    <div className="space-y-1.5">
                      {channels.map((ch) => {
                        const nodeChannels = selectedNode.trigger?.channels || [];
                        const isBoundHere = ch.default_workflow_id === activeWorkflow.id;
                        const isChecked =
                          isBoundHere ||
                          (ch.provider === "web_chat" && nodeChannels.includes("web_chat"));
                        const otherWf =
                          ch.default_workflow_id && ch.default_workflow_id !== activeWorkflow.id
                            ? workflows.find((w) => w.id === ch.default_workflow_id)
                            : null;

                        const toggleChannel = () => {
                          const nextSet = new Set(nodeChannels);
                          if (isChecked) {
                            nextSet.delete(ch.provider);
                          } else {
                            nextSet.add(ch.provider);
                          }
                          updateNode(selectedNode.id, {
                            trigger: { channels: Array.from(nextSet) },
                          });
                          if (ch.provider !== "web_chat") {
                            bindChannelMutation.mutate({
                              channel: ch,
                              workflowId: isChecked ? null : activeWorkflow.id,
                            });
                          }
                        };

                        return (
                          <button
                            key={ch.id}
                            type="button"
                            onClick={toggleChannel}
                            className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left transition-colors ${
                              isChecked
                                ? "border-[#0f766e]/40 bg-[#f0fdfa]/70"
                                : "border-[#e7e5e0] bg-white hover:bg-[#fafaf8]"
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span
                                  className={`h-2 w-2 shrink-0 rounded-full ${
                                    ch.is_enabled && isBoundHere
                                      ? "bg-emerald-500"
                                      : ch.is_enabled
                                        ? "bg-[#0f766e]/50"
                                        : "bg-stone-300"
                                  }`}
                                />
                                <span className="truncate font-medium text-[#141413]">
                                  {ch.display_name}
                                </span>
                              </div>
                              <p className="mt-0.5 truncate pl-3.5 text-[10px] text-[#78716c]">
                                {ch.is_enabled && isBoundHere
                                  ? "Live · bound to this workflow"
                                  : otherWf
                                    ? `Currently on: ${otherWf.name}`
                                    : ch.is_enabled
                                      ? "Connected · click to bind"
                                      : "Not connected yet"}
                              </p>
                            </div>
                            <span
                              className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                isChecked
                                  ? "bg-[#0f766e] text-white"
                                  : "bg-[#f5f5f2] text-[#78716c]"
                              }`}
                            >
                              {isChecked ? "On" : "Off"}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {selectedNode.classifier && (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="mb-1 block font-medium text-[#57534e]">Engine</label>
                        <select
                          value={selectedNode.classifier.engine}
                          onChange={(e) =>
                            updateNode(selectedNode.id, {
                              classifier: {
                                ...selectedNode.classifier!,
                                engine: e.target.value as "jev" | "llm" | "auto",
                              },
                            })
                          }
                          className="w-full rounded-lg border border-[#e7e5e0] bg-white px-2 py-2"
                        >
                          <option value="auto">Auto (Jev)</option>
                          <option value="jev">TypeSafe Jev</option>
                          <option value="llm">LLM Fallback</option>
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block font-medium text-[#57534e]">Mode</label>
                        <select
                          value={selectedNode.classifier.question_type}
                          onChange={(e) =>
                            updateNode(selectedNode.id, {
                              classifier: {
                                ...selectedNode.classifier!,
                                question_type: e.target.value as "choice" | "binary",
                              },
                            })
                          }
                          className="w-full rounded-lg border border-[#e7e5e0] bg-white px-2 py-2"
                        >
                          <option value="choice">Choice</option>
                          <option value="binary">Binary Gate</option>
                        </select>
                      </div>
                    </div>

                    {selectedNode.classifier.question_type === "binary" && (
                      <div>
                        <label className="mb-1 flex justify-between font-medium text-[#57534e]">
                          <span>Confidence threshold</span>
                          <span className="font-mono">
                            {Math.round(selectedNode.classifier.threshold * 100)}%
                          </span>
                        </label>
                        <input
                          type="range"
                          min={0.1}
                          max={0.99}
                          step={0.05}
                          value={selectedNode.classifier.threshold}
                          onChange={(e) =>
                            updateNode(selectedNode.id, {
                              classifier: {
                                ...selectedNode.classifier!,
                                threshold: Number(e.target.value),
                              },
                            })
                          }
                          className="w-full accent-[#0f766e]"
                        />
                      </div>
                    )}

                    <div>
                      <label className="mb-1 block font-medium text-[#57534e]">Instructions</label>
                      <textarea
                        rows={4}
                        value={selectedNode.classifier.instructions}
                        onChange={(e) =>
                          updateNode(selectedNode.id, {
                            classifier: {
                              ...selectedNode.classifier!,
                              instructions: e.target.value,
                            },
                          })
                        }
                        className="w-full rounded-lg border border-[#e7e5e0] p-2.5 leading-relaxed focus:border-[#0f766e] focus:outline-none"
                      />
                    </div>
                  </>
                )}

                {selectedNode.llm_agent && (
                  <>
                    <div>
                      <label className="mb-1 block font-medium text-[#57534e]">Model</label>
                      <select
                        value={selectedNode.llm_agent.model}
                        onChange={(e) =>
                          updateNode(selectedNode.id, {
                            llm_agent: { ...selectedNode.llm_agent!, model: e.target.value },
                          })
                        }
                        className="w-full rounded-lg border border-[#e7e5e0] bg-white px-2.5 py-2"
                      >
                        {MODEL_OPTIONS.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block font-medium text-[#57534e]">Instructions</label>
                      <textarea
                        rows={4}
                        value={selectedNode.llm_agent.system_prompt}
                        onChange={(e) =>
                          updateNode(selectedNode.id, {
                            llm_agent: {
                              ...selectedNode.llm_agent!,
                              system_prompt: e.target.value,
                            },
                          })
                        }
                        className="w-full rounded-lg border border-[#e7e5e0] p-2.5 leading-relaxed focus:border-[#0f766e] focus:outline-none"
                      />
                    </div>
                  </>
                )}

                {selectedNode.approval && (
                  <>
                    <div>
                      <label className="mb-1 block font-medium text-[#57534e]">Approval title</label>
                      <input
                        value={selectedNode.approval.title}
                        onChange={(e) =>
                          updateNode(selectedNode.id, {
                            approval: { ...selectedNode.approval!, title: e.target.value },
                          })
                        }
                        className="w-full rounded-lg border border-[#e7e5e0] px-2.5 py-2"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-medium text-[#57534e]">
                        Staff instructions
                      </label>
                      <textarea
                        rows={3}
                        value={selectedNode.approval.instructions}
                        onChange={(e) =>
                          updateNode(selectedNode.id, {
                            approval: { ...selectedNode.approval!, instructions: e.target.value },
                          })
                        }
                        className="w-full rounded-lg border border-[#e7e5e0] p-2.5 leading-relaxed"
                      />
                    </div>
                  </>
                )}

                {selectedNode.reply && (
                  <div>
                    <label className="mb-1 block font-medium text-[#57534e]">Reply template</label>
                    <input
                      value={selectedNode.reply.template}
                      onChange={(e) =>
                        updateNode(selectedNode.id, {
                          reply: { template: e.target.value },
                        })
                      }
                      className="w-full rounded-lg border border-[#e7e5e0] px-2.5 py-2 font-mono"
                    />
                  </div>
                )}

                {selectedNode.type !== "trigger" && (
                  <button
                    type="button"
                    onClick={() => deleteNode(selectedNode.id)}
                    className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-red-50 py-2 text-xs font-semibold text-[var(--status-danger)] hover:bg-red-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete step
                  </button>
                )}
              </div>
            </>
          ) : selectedEdge ? (
            <>
              <div className="flex items-center justify-between border-b border-[#f1f0ec] px-4 py-3">
                <button
                  type="button"
                  onClick={() => setSelectedEdgeId(null)}
                  className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[#57534e] hover:text-[#141413]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Overview
                </button>
                <span className="rounded-md bg-[#f5f5f2] px-2 py-0.5 font-mono text-[10px] font-medium text-[#57534e]">
                  Branch route
                </span>
              </div>
              <div className="flex-1 space-y-3.5 p-4 text-xs">
                <div>
                  <label className="mb-1 block font-medium text-[#57534e]">
                    Route label (e.g. payment_slip, true, false)
                  </label>
                  <input
                    value={selectedEdge.route || ""}
                    placeholder="(default connection)"
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        edges: prev.edges.map((ed) =>
                          ed.id === selectedEdge.id
                            ? { ...ed, route: e.target.value.trim() || null }
                            : ed,
                        ),
                      }))
                    }
                    className="w-full rounded-lg border border-[#e7e5e0] px-2.5 py-2 font-mono focus:border-[#0f766e] focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    updateDraft((prev) => ({
                      ...prev,
                      edges: prev.edges.filter((ed) => ed.id !== selectedEdge.id),
                    }));
                    setSelectedEdgeId(null);
                  }}
                  className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-red-50 py-2 text-xs font-semibold text-[var(--status-danger)]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete connection
                </button>
              </div>
            </>
          ) : (
            /* Default Overview Panel — clean structured outline + Add Step + Ready to test card */
            <>
              <div className="flex items-center justify-between border-b border-[#f1f0ec] px-4 py-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#141413]">
                  <Sparkles className="h-3.5 w-3.5 text-[#0f766e]" />
                  Workflow Summary
                </div>
                <span className="text-[11px] text-[#78716c]">
                  {draftSpec?.nodes.length || 0} steps
                </span>
              </div>

              <div className="flex-1 space-y-5 overflow-y-auto p-4">
                <div>
                  <p className="text-sm font-semibold text-[#141413]">
                    {activeWorkflow
                      ? locale === "my" && activeWorkflow.name_my
                        ? activeWorkflow.name_my
                        : activeWorkflow.name
                      : "Workflow"}
                  </p>
                  {activeWorkflow && (
                    <p className="mt-1 text-xs leading-relaxed text-[#78716c]">
                      {locale === "my" && activeWorkflow.description_my
                        ? activeWorkflow.description_my
                        : activeWorkflow.description}
                    </p>
                  )}
                </div>

                {/* Clickable Step Outline */}
                <ul className="space-y-2.5">
                  {(draftSpec?.nodes || []).map((n) => (
                    <li key={n.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedNodeId(n.id)}
                        className="group flex w-full cursor-pointer items-start gap-2.5 rounded-lg p-1.5 text-left transition-colors hover:bg-[#f7f7f5]"
                      >
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#141413] group-hover:bg-[#0f766e]" />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#141413]">
                            {locale === "my" && n.label_my ? n.label_my : n.label}
                          </p>
                          <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-[#78716c]">
                            {summarizeStep(n)}
                          </p>
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>

                {/* Clean 2x2 Add Step Palette */}
                <div className="border-t border-[#f1f0ec] pt-4">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[#78716c]">
                    Add step
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {ADD_STEPS.map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.type}
                          type="button"
                          onClick={() => addNode(item.type)}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#e7e5e0] bg-white px-2.5 py-2 text-left text-[11px] font-medium text-[#141413] transition-colors hover:border-[#d4d0c8] hover:bg-[#fafaf8]"
                        >
                          <Plus className="h-3 w-3 text-[#0f766e]" />
                          <Icon className="h-3 w-3 text-[#57534e]" />
                          <span className="truncate">{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Bottom "Ready to test" Card */}
              <div className="border-t border-[#f1f0ec] p-3.5">
                <div className="rounded-xl border border-[#e7e5e0] bg-[#fafaf8] p-3.5">
                  <p className="text-xs font-semibold text-[#141413]">Ready to test</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#57534e]">
                    Run a live customer message through ADK 2.0 + TypeSafe Jev. Approval gates pause
                    automatically before sending.
                  </p>
                  <div className="mt-3 flex items-center justify-end gap-2">
                    <Link
                      href="/app/chat"
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#141413] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-black"
                    >
                      <Play className="h-3 w-3" />
                      Test in Chat
                    </Link>
                  </div>
                </div>
              </div>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}

export default function FlowsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-full items-center justify-center bg-[#fbfaf8] text-xs text-[#78716c]">
          Loading Agent Canvas...
        </div>
      }
    >
      <AgentCanvasInner />
    </Suspense>
  );
}
