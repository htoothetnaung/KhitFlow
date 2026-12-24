"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Background, Controls, ReactFlow, type Edge, type Node } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { Check, Save } from "lucide-react";
import { useMemo, useState } from "react";
import { useI18n } from "../../../i18n/I18nContext";
import { api, type FlowNodeSpec, type WorkflowItem } from "../../../lib/api";

const NODE_BADGE: Record<string, { label: string; bg: string; border: string }> = {
  trigger: { label: "Channel Trigger", bg: "#f3f2ee", border: "#d6d3d1" },
  classifier: { label: "Jev Classifier", bg: "#f0fdfa", border: "#0f766e" },
  llm_agent: { label: "AI Assistant", bg: "#ffffff", border: "#d6d3d1" },
  approval: { label: "Human Approval", bg: "#fffbeb", border: "#b45309" },
  reply: { label: "Send Reply", bg: "#f0fdf4", border: "#15803d" },
};

export default function FlowsPage() {
  const { locale, t } = useI18n();
  const qc = useQueryClient();
  const { data: workflows = [] } = useQuery({
    queryKey: ["workflows"],
    queryFn: api.listWorkflows,
  });

  const [selectedId, setSelectedId] = useState<string>("");
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const activeWorkflow: WorkflowItem | undefined =
    workflows.find((w) => w.id === selectedId) || workflows[0];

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
    mutationFn: (wf: WorkflowItem) => api.updateWorkflow(wf.id, { graph_spec: wf.graph_spec }),
    onSuccess: () => {
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 1800);
      qc.invalidateQueries({ queryKey: ["workflows"] });
    },
  });

  const rfNodes: Node[] = useMemo(() => {
    if (!activeWorkflow) return [];
    return activeWorkflow.graph_spec.nodes.map((n) => {
      const styleMeta = NODE_BADGE[n.type] || NODE_BADGE.llm_agent;
      return {
        id: n.id,
        position: n.position,
        data: {
          label: (
            <div className="min-w-[170px] text-left">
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
          border: `1.5px solid ${styleMeta.border}`,
          borderRadius: 12,
          padding: 10,
        },
      };
    });
  }, [activeWorkflow, locale]);

  const rfEdges: Edge[] = useMemo(() => {
    if (!activeWorkflow) return [];
    return activeWorkflow.graph_spec.edges.map((e) => ({
      id: e.id,
      source: e.source,
      target: e.target,
      label: e.route || undefined,
      animated: Boolean(e.route),
      style: { stroke: "#57534e", strokeWidth: 1.5 },
    }));
  }, [activeWorkflow]);

  const selectedNode: FlowNodeSpec | undefined = activeWorkflow?.graph_spec.nodes.find(
    (n) => n.id === selectedNodeId,
  );

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-white px-4 py-3 sm:px-6">
        <div className="min-w-0">
          <h1 className="text-sm font-bold">{t("wsFlows")}</h1>
          {activeWorkflow && (
            <p className="truncate text-xs text-[var(--ink-secondary)]">
              {locale === "my" && activeWorkflow.description_my
                ? activeWorkflow.description_my
                : activeWorkflow.description}
            </p>
          )}
        </div>
        {activeWorkflow && (
          <button
            type="button"
            onClick={() => saveMutation.mutate(activeWorkflow)}
            className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--ink-primary)] px-3.5 text-xs font-semibold text-white hover:bg-black"
          >
            {savedNotice ? <Check className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}
            {savedNotice ? t("flowSaved") : t("flowSave")}
          </button>
        )}
      </header>

      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        {/* Workflow list */}
        <aside className="flex max-h-48 w-full shrink-0 gap-2 overflow-x-auto border-b border-[var(--border-subtle)] bg-[var(--bg-rail)] p-3 md:max-h-none md:w-72 md:flex-col md:overflow-y-auto md:border-b-0 md:border-r">
          {workflows.map((wf) => {
            const active = wf.id === activeWorkflow?.id;
            return (
              <div
                key={wf.id}
                onClick={() => {
                  setSelectedId(wf.id);
                  setSelectedNodeId(null);
                }}
                className={`w-56 shrink-0 cursor-pointer rounded-xl border p-3 transition-colors md:w-full ${
                  active
                    ? "border-[var(--accent-jade)] bg-[var(--accent-jade-soft)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-ground)] hover:border-[var(--border-strong)]"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-bold text-[var(--ink-primary)]">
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
                <p className="mt-1 text-[11px] text-[var(--ink-secondary)]">
                  {wf.graph_spec.nodes.length} blocks · ADK 2.0 + Jev
                </p>
              </div>
            );
          })}
        </aside>

        {/* React Flow Canvas */}
        <div className="relative min-h-[380px] flex-1 bg-white">
          <ReactFlow
            nodes={rfNodes}
            edges={rfEdges}
            fitView
            onNodeClick={(_e, node) => setSelectedNodeId(node.id)}
          >
            <Background color="#d6d3d1" gap={20} />
            <Controls />
          </ReactFlow>

          {selectedNode && (
            <div className="absolute bottom-3 left-3 right-3 rounded-xl border border-[var(--border-subtle)] bg-white p-4 shadow-md sm:bottom-auto sm:left-auto sm:right-4 sm:top-4 sm:w-80">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-[var(--accent-jade)]">
                  {selectedNode.type}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedNodeId(null)}
                  className="cursor-pointer text-xs text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                >
                  ✕
                </button>
              </div>
              <p className="mt-1 text-sm font-bold">
                {locale === "my" && selectedNode.label_my ? selectedNode.label_my : selectedNode.label}
              </p>

              {selectedNode.classifier && (
                <div className="mt-3 space-y-2 text-xs text-[var(--ink-secondary)]">
                  <p>
                    <strong>Engine:</strong> TypeSafe Jev ({selectedNode.classifier.jev_model})
                  </p>
                  <p>
                    <strong>Question:</strong> {selectedNode.classifier.question_type}
                    {selectedNode.classifier.question_type === "binary" &&
                      ` (threshold ${Math.round(selectedNode.classifier.threshold * 100)}%)`}
                  </p>
                  <p className="rounded-lg bg-[var(--bg-ground)] p-2">
                    {selectedNode.classifier.instructions}
                  </p>
                </div>
              )}

              {selectedNode.llm_agent && (
                <div className="mt-3 space-y-2 text-xs text-[var(--ink-secondary)]">
                  <p>
                    <strong>Model:</strong> {selectedNode.llm_agent.model}
                  </p>
                  <p className="rounded-lg bg-[var(--bg-ground)] p-2">
                    {selectedNode.llm_agent.system_prompt}
                  </p>
                </div>
              )}

              {selectedNode.approval && (
                <div className="mt-3 space-y-1 text-xs text-[var(--ink-secondary)]">
                  <p>
                    <strong>ADK HITL Gate:</strong> RequestInput
                  </p>
                  <p>{selectedNode.approval.instructions}</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
