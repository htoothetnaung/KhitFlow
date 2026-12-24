"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Background, Controls, ReactFlow, type Connection, type Edge, type Node } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { Check, Plus, Save, Trash2, X } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useI18n } from "../../../i18n/I18nContext";
import {
  api,
  type FlowNodeSpec,
  type WorkflowGraphSpec,
  type WorkflowItem,
} from "../../../lib/api";

const NODE_BADGE: Record<FlowNodeSpec["type"], { label: string; bg: string; border: string }> = {
  trigger: { label: "Channel Trigger", bg: "#f3f3f1", border: "#d6d3d1" },
  classifier: { label: "Jev Classifier", bg: "#f0fdfa", border: "#0f766e" },
  llm_agent: { label: "AI Assistant", bg: "#ffffff", border: "#141413" },
  approval: { label: "Human Approval", bg: "#fffbeb", border: "#d97706" },
  reply: { label: "Send Reply", bg: "#f0fdf4", border: "#15803d" },
};

const MODEL_OPTIONS = [
  "openai/gpt-6-luna",
  "gemini/gemini-3.8-flash",
  "gemini/gemini-flash-lite-latest",
  "anthropic/claude-haiku-5-5",
];

function createNodeSpec(type: Exclude<FlowNodeSpec["type"], "trigger">, count: number): FlowNodeSpec {
  const id = `${type}_${count + 1}_${Date.now().toString(36).slice(-3)}`;
  const pos = { x: 260 + (count % 4) * 180, y: 120 + (count % 3) * 90 };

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
        system_prompt: "Help the customer clearly and concisely.",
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
        instructions: "Check details and approve or reject before sending.",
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

function AgentCanvasInner() {
  const { locale, t } = useI18n();
  const qc = useQueryClient();
  const searchParams = useSearchParams();
  const wfQueryId = searchParams.get("wf");

  const { data: workflows = [] } = useQuery({
    queryKey: ["workflows"],
    queryFn: api.listWorkflows,
  });

  const [selectedId, setSelectedId] = useState<string>("");
  const [draftSpec, setDraftSpec] = useState<WorkflowGraphSpec | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (wfQueryId) {
      setSelectedId(wfQueryId);
    }
  }, [wfQueryId]);

  const activeWorkflow: WorkflowItem | undefined =
    workflows.find((w) => w.id === selectedId) || workflows[0];

  useEffect(() => {
    if (activeWorkflow) {
      setDraftSpec(structuredClone(activeWorkflow.graph_spec));
      setDirty(false);
      setSaveError("");
    }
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
      const nextNode = createNodeSpec(type, prev.nodes.length);
      return { ...prev, nodes: [...prev.nodes, nextNode] };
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

  const handleConnect = (conn: Connection) => {
    if (!conn.source || !conn.target) return;
    updateDraft((prev) => {
      const id = `e_${Date.now().toString(36)}`;
      return {
        ...prev,
        edges: [...prev.edges, { id, source: conn.source!, target: conn.target!, route: null }],
      };
    });
  };

  const rfNodes: Node[] = useMemo(() => {
    if (!draftSpec) return [];
    return draftSpec.nodes.map((n) => {
      const styleMeta = NODE_BADGE[n.type] || NODE_BADGE.llm_agent;
      const isSelected = n.id === selectedNodeId;
      return {
        id: n.id,
        position: n.position,
        data: {
          label: (
            <div className="min-w-[165px] text-left">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
                {styleMeta.label}
              </div>
              <div className="mt-0.5 text-xs font-bold text-[var(--ink-primary)]">
                {locale === "my" && n.label_my ? n.label_my : n.label}
              </div>
            </div>
          ),
        },
        style: {
          background: styleMeta.bg,
          border: `1.5px solid ${isSelected ? "#0f766e" : styleMeta.border}`,
          boxShadow: isSelected ? "0 0 0 3px rgba(15,118,110,0.16)" : "none",
          borderRadius: 12,
          padding: 10,
        },
      };
    });
  }, [draftSpec, locale, selectedNodeId]);

  const rfEdges: Edge[] = useMemo(() => {
    if (!draftSpec) return [];
    return draftSpec.edges.map((e) => {
      const isSel = e.id === selectedEdgeId;
      return {
        id: e.id,
        source: e.source,
        target: e.target,
        label: e.route || undefined,
        animated: Boolean(e.route),
        style: { stroke: isSel ? "#0f766e" : "#57534e", strokeWidth: isSel ? 2.5 : 1.5 },
      };
    });
  }, [draftSpec, selectedEdgeId]);

  const selectedNode = draftSpec?.nodes.find((n) => n.id === selectedNodeId);
  const selectedEdge = draftSpec?.edges.find((e) => e.id === selectedEdgeId);

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col">
      {/* Header + Add Node Palette */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-white px-4 py-2.5 sm:px-5">
        <div className="min-w-0">
          <h1 className="text-sm font-bold">Agent Canvas</h1>
          {activeWorkflow && (
            <p className="truncate text-[11px] text-[var(--ink-muted)]">
              {locale === "my" && activeWorkflow.name_my
                ? activeWorkflow.name_my
                : activeWorkflow.name}
              {dirty ? " · Unsaved changes" : ""}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(["classifier", "llm_agent", "approval", "reply"] as const).map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => addNode(type)}
              className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-rail)] px-2.5 text-[11px] font-medium text-[var(--ink-primary)] transition-colors hover:border-[var(--border-strong)]"
            >
              <Plus className="h-3 w-3 text-[var(--accent-jade)]" />
              <span>{NODE_BADGE[type].label}</span>
            </button>
          ))}
          {activeWorkflow && draftSpec && (
            <button
              type="button"
              disabled={saveMutation.isPending}
              onClick={() => saveMutation.mutate({ id: activeWorkflow.id, graph_spec: draftSpec })}
              className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--ink-primary)] px-3 text-xs font-semibold text-white hover:bg-black disabled:opacity-50"
            >
              {savedNotice ? <Check className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}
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

      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        {/* Workflow list */}
        <aside className="flex max-h-40 w-full shrink-0 gap-2 overflow-x-auto border-b border-[var(--border-subtle)] bg-[var(--bg-rail)] p-3 md:max-h-none md:w-64 md:flex-col md:overflow-y-auto md:border-b-0 md:border-r">
          {workflows.map((wf) => {
            const active = wf.id === activeWorkflow?.id;
            return (
              <div
                key={wf.id}
                onClick={() => {
                  setSelectedId(wf.id);
                  setSelectedNodeId(null);
                  setSelectedEdgeId(null);
                }}
                className={`w-52 shrink-0 cursor-pointer rounded-xl border p-3 transition-colors md:w-full ${
                  active
                    ? "border-[var(--accent-jade)] bg-[var(--accent-jade-soft)]"
                    : "border-[var(--border-subtle)] bg-white hover:border-[var(--border-strong)]"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-semibold text-[var(--ink-primary)]">
                    {locale === "my" && wf.name_my ? wf.name_my : wf.name}
                  </p>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleMutation.mutate({ id: wf.id, is_active: !wf.is_active });
                    }}
                    className={`shrink-0 cursor-pointer rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      wf.is_active
                        ? "bg-emerald-100 text-[var(--status-ok)]"
                        : "bg-stone-200 text-[var(--ink-muted)]"
                    }`}
                  >
                    {wf.is_active ? t("flowActive") : t("flowPaused")}
                  </button>
                </div>
                <p className="mt-1 text-[11px] text-[var(--ink-muted)]">
                  {wf.graph_spec.nodes.length} nodes · ADK 2.0
                </p>
              </div>
            );
          })}
        </aside>

        {/* Interactive React Flow Canvas */}
        <div className="relative min-h-[420px] flex-1 bg-white">
          <ReactFlow
            nodes={rfNodes}
            edges={rfEdges}
            fitView
            onNodeClick={(_e, node) => {
              setSelectedNodeId(node.id);
              setSelectedEdgeId(null);
            }}
            onEdgeClick={(_e, edge) => {
              setSelectedEdgeId(edge.id);
              setSelectedNodeId(null);
            }}
            onPaneClick={() => {
              setSelectedNodeId(null);
              setSelectedEdgeId(null);
            }}
            onNodeDragStop={(_e, node) => {
              updateNode(node.id, { position: { x: Math.round(node.position.x), y: Math.round(node.position.y) } });
            }}
            onConnect={handleConnect}
          >
            <Background color="#e7e5e4" gap={20} />
            <Controls />
          </ReactFlow>

          {/* Editable Node Inspector */}
          {selectedNode && (
            <div className="absolute bottom-3 left-3 right-3 max-h-[75vh] overflow-y-auto rounded-xl border border-[var(--border-subtle)] bg-white p-4 shadow-lg sm:bottom-auto sm:left-auto sm:right-4 sm:top-4 sm:w-80">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase text-[var(--accent-jade)]">
                  {NODE_BADGE[selectedNode.type].label}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedNodeId(null)}
                  className="cursor-pointer rounded p-1 text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)]"
                  aria-label="Close inspector"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="mt-3 space-y-3 text-xs">
                <div>
                  <label className="mb-1 block font-medium text-[var(--ink-secondary)]">
                    Label (EN)
                  </label>
                  <input
                    value={selectedNode.label}
                    onChange={(e) => updateNode(selectedNode.id, { label: e.target.value })}
                    className="w-full rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 focus:border-[var(--accent-jade)] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-[var(--ink-secondary)]">
                    Label (MY)
                  </label>
                  <input
                    value={selectedNode.label_my}
                    onChange={(e) => updateNode(selectedNode.id, { label_my: e.target.value })}
                    className="w-full rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 focus:border-[var(--accent-jade)] focus:outline-none"
                  />
                </div>

                {selectedNode.classifier && (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="mb-1 block font-medium text-[var(--ink-secondary)]">
                          Engine
                        </label>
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
                          className="w-full rounded-lg border border-[var(--border-subtle)] px-2 py-1.5"
                        >
                          <option value="auto">Auto (Jev)</option>
                          <option value="jev">TypeSafe Jev</option>
                          <option value="llm">LLM Fallback</option>
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block font-medium text-[var(--ink-secondary)]">
                          Type
                        </label>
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
                          className="w-full rounded-lg border border-[var(--border-subtle)] px-2 py-1.5"
                        >
                          <option value="choice">Choice</option>
                          <option value="binary">Binary Gate</option>
                        </select>
                      </div>
                    </div>
                    {selectedNode.classifier.question_type === "binary" && (
                      <div>
                        <label className="mb-1 flex justify-between font-medium text-[var(--ink-secondary)]">
                          <span>Confidence Threshold</span>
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
                          className="w-full accent-[var(--accent-jade)]"
                        />
                      </div>
                    )}
                    <div>
                      <label className="mb-1 block font-medium text-[var(--ink-secondary)]">
                        Instructions
                      </label>
                      <textarea
                        rows={3}
                        value={selectedNode.classifier.instructions}
                        onChange={(e) =>
                          updateNode(selectedNode.id, {
                            classifier: {
                              ...selectedNode.classifier!,
                              instructions: e.target.value,
                            },
                          })
                        }
                        className="w-full rounded-lg border border-[var(--border-subtle)] p-2 focus:border-[var(--accent-jade)] focus:outline-none"
                      />
                    </div>
                  </>
                )}

                {selectedNode.llm_agent && (
                  <>
                    <div>
                      <label className="mb-1 block font-medium text-[var(--ink-secondary)]">
                        Model
                      </label>
                      <select
                        value={selectedNode.llm_agent.model}
                        onChange={(e) =>
                          updateNode(selectedNode.id, {
                            llm_agent: { ...selectedNode.llm_agent!, model: e.target.value },
                          })
                        }
                        className="w-full rounded-lg border border-[var(--border-subtle)] px-2 py-1.5"
                      >
                        {MODEL_OPTIONS.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block font-medium text-[var(--ink-secondary)]">
                        System prompt
                      </label>
                      <textarea
                        rows={3}
                        value={selectedNode.llm_agent.system_prompt}
                        onChange={(e) =>
                          updateNode(selectedNode.id, {
                            llm_agent: {
                              ...selectedNode.llm_agent!,
                              system_prompt: e.target.value,
                            },
                          })
                        }
                        className="w-full rounded-lg border border-[var(--border-subtle)] p-2 focus:border-[var(--accent-jade)] focus:outline-none"
                      />
                    </div>
                  </>
                )}

                {selectedNode.approval && (
                  <>
                    <div>
                      <label className="mb-1 block font-medium text-[var(--ink-secondary)]">
                        Approval title
                      </label>
                      <input
                        value={selectedNode.approval.title}
                        onChange={(e) =>
                          updateNode(selectedNode.id, {
                            approval: { ...selectedNode.approval!, title: e.target.value },
                          })
                        }
                        className="w-full rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-medium text-[var(--ink-secondary)]">
                        Staff instructions
                      </label>
                      <textarea
                        rows={2}
                        value={selectedNode.approval.instructions}
                        onChange={(e) =>
                          updateNode(selectedNode.id, {
                            approval: { ...selectedNode.approval!, instructions: e.target.value },
                          })
                        }
                        className="w-full rounded-lg border border-[var(--border-subtle)] p-2"
                      />
                    </div>
                  </>
                )}

                {selectedNode.type !== "trigger" && (
                  <button
                    type="button"
                    onClick={() => deleteNode(selectedNode.id)}
                    className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-red-50 py-2 text-xs font-semibold text-[var(--status-danger)] hover:bg-red-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete node
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Edge Route Inspector */}
          {selectedEdge && (
            <div className="absolute bottom-3 left-3 right-3 rounded-xl border border-[var(--border-subtle)] bg-white p-4 shadow-lg sm:bottom-auto sm:left-auto sm:right-4 sm:top-4 sm:w-72">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase text-[var(--accent-jade)]">
                  Edge Route
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedEdgeId(null)}
                  className="cursor-pointer rounded p-1 text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="mt-3 space-y-3 text-xs">
                <div>
                  <label className="mb-1 block font-medium text-[var(--ink-secondary)]">
                    Route label (e.g. payment_slip, true, false)
                  </label>
                  <input
                    value={selectedEdge.route || ""}
                    placeholder="(default edge)"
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
                    className="w-full rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 font-mono"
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
                  Delete edge
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function FlowsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-full items-center justify-center text-xs text-[var(--ink-muted)]">
          Loading Agent Canvas...
        </div>
      }
    >
      <AgentCanvasInner />
    </Suspense>
  );
}
