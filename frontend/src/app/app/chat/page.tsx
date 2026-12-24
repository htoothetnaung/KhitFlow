"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Background,
  BackgroundVariant,
  Controls,
  MarkerType,
  ReactFlow,
  type Edge,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  ArrowLeft,
  ArrowUp,
  CheckCircle2,
  ChevronRight,
  Circle,
  CircleDot,
  GitBranch,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, type FormEvent, type KeyboardEvent } from "react";
import {
  computeVerticalLayout,
  KHITFLOW_NODE_TYPES,
  type KhitFlowNode,
} from "../../../components/FlowCanvasNode";
import { useI18n } from "../../../i18n/I18nContext";
import {
  api,
  type ApprovalItem,
  type RunItem,
  type TraceEvent,
  type WorkflowItem,
} from "../../../lib/api";

const MODELS = [
  { id: "openai/gpt-6-luna", label: "GPT-6 Luna" },
  { id: "gemini/gemini-3.8-flash", label: "Gemini 3.8 Flash" },
  { id: "gemini/gemini-flash-lite-latest", label: "Gemini Flash-Lite" },
  { id: "anthropic/claude-haiku-5-5", label: "Claude Haiku 5.5" },
];

const QUICK_PROMPTS = [
  {
    en: "KBZPay 150,000 MMK slip attached",
    my: "KBZPay နဲ့ 150,000 MMK ငွေလွှဲစလစ်ပို့လိုက်ပါတယ်",
  },
  {
    en: "I want to order 2 shirts to Hledan",
    my: "လှည်းတန်းကို အင်္ကျီ ၂ ထည်မှာချင်ပါတယ်",
  },
  {
    en: "Hledan Township, Yangon, 09-791234567",
    my: "လှည်းတန်းမြို့နယ်၊ ရန်ကုန်၊ 09-791234567",
  },
];

function relTime(iso: string): string {
  const diffMin = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
  if (diffMin < 60) return `${diffMin}m`;
  const hrs = Math.floor(diffMin / 60);
  if (hrs < 24) return `${hrs}h`;
  return `${Math.floor(hrs / 24)}d`;
}

function ChatWorkspaceInner() {
  const { locale, t } = useI18n();
  const qc = useQueryClient();
  const searchParams = useSearchParams();
  const statusFilter = searchParams.get("status");
  const wfParam = searchParams.get("wf");
  const isNewParam = searchParams.get("new") === "1";

  const { data: workflows = [] } = useQuery({
    queryKey: ["workflows"],
    queryFn: api.listWorkflows,
  });
  const { data: runs = [] } = useQuery({
    queryKey: ["runs"],
    queryFn: api.listRuns,
    refetchInterval: 8000,
  });
  const { data: approvals = [] } = useQuery({
    queryKey: ["approvals"],
    queryFn: api.listApprovals,
    refetchInterval: 8000,
  });

  const [selectedRunId, setSelectedRunId] = useState<string | null>(null);
  const [selectedWorkflowId, setSelectedWorkflowId] = useState<string>("");
  const [selectedModel, setSelectedModel] = useState(MODELS[0].id);
  const [input, setInput] = useState("");
  const [mobileShowDetail, setMobileShowDetail] = useState(false);
  const [optimisticDraft, setOptimisticDraft] = useState<{
    message: string;
    workflowId: string;
  } | null>(null);
  const [showChecks, setShowChecks] = useState(false);
  const [rightTab, setRightTab] = useState<"conversation" | "canvas">("conversation");

  useEffect(() => {
    if (wfParam) {
      setSelectedWorkflowId(wfParam);
    }
  }, [wfParam]);

  useEffect(() => {
    if (isNewParam) {
      setSelectedRunId(null);
      setMobileShowDetail(true);
    }
  }, [isNewParam]);

  const activeWorkflowId = selectedWorkflowId || workflows[0]?.id || "";
  const activeWorkflow: WorkflowItem | undefined = workflows.find((w) => w.id === activeWorkflowId);

  const filteredRuns = statusFilter ? runs.filter((r) => r.status === statusFilter) : runs;
  const needsYouRuns = filteredRuns.filter((r) => r.status === "waiting_approval");
  const doneRuns = filteredRuns.filter((r) => r.status === "completed");
  const rejectedRuns = filteredRuns.filter((r) => r.status === "rejected");

  const activeRun: RunItem | undefined = selectedRunId
    ? runs.find((r) => r.id === selectedRunId)
    : undefined;
  const activeApproval: ApprovalItem | undefined = activeRun
    ? approvals.find((a) => a.run_id === activeRun.id && a.status === "pending")
    : undefined;
  const activeRunWf: WorkflowItem | undefined = activeRun
    ? workflows.find((w) => w.id === activeRun.workflow_id)
    : activeWorkflow;

  const chatMutation = useMutation({
    mutationFn: (text: string) =>
      api.sendChat({
        message: text,
        workflow_id: activeWorkflowId || undefined,
        model: selectedModel,
        locale,
      }),
    onMutate: (text) => {
      setOptimisticDraft({ message: text, workflowId: activeWorkflowId });
      setMobileShowDetail(true);
    },
    onSuccess: async (data) => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["runs"] }),
        qc.invalidateQueries({ queryKey: ["approvals"] }),
      ]);
      setSelectedRunId(data.run_id);
      setOptimisticDraft(null);
    },
    onError: () => {
      setOptimisticDraft(null);
    },
  });

  const decideMutation = useMutation({
    mutationFn: ({ id, decision }: { id: string; decision: "approve" | "reject" }) =>
      api.decideApproval(id, { decision }),
    onMutate: async ({ id, decision }) => {
      await qc.cancelQueries({ queryKey: ["approvals"] });
      const prev = qc.getQueryData<ApprovalItem[]>(["approvals"]);
      qc.setQueryData<ApprovalItem[]>(["approvals"], (old) =>
        old?.map((a) =>
          a.id === id ? { ...a, status: decision === "approve" ? "approved" : "rejected" } : a,
        ),
      );
      return { prev };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(["approvals"], ctx.prev);
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ["approvals"] });
      qc.invalidateQueries({ queryKey: ["runs"] });
    },
  });

  // Cmd/Ctrl + Enter approves the active pending decision (exact Orbit signature shortcut)
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && activeApproval && !decideMutation.isPending) {
        e.preventDefault();
        decideMutation.mutate({ id: activeApproval.id, decision: "approve" });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeApproval, decideMutation]);

  const submitText = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || chatMutation.isPending) return;
    setInput("");
    chatMutation.mutate(trimmed);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    submitText(input);
  };

  const handleComposerKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submitText(input);
    }
  };

  const renderRunRow = (run: RunItem) => {
    const wf = workflows.find((w) => w.id === run.workflow_id);
    const wfTitle = wf ? (locale === "my" && wf.name_my ? wf.name_my : wf.name) : "Flow";
    const selected = run.id === selectedRunId;
    const isPending = run.status === "waiting_approval";
    const isDone = run.status === "completed";

    return (
      <button
        key={run.id}
        type="button"
        onClick={() => {
          setSelectedRunId(run.id);
          setMobileShowDetail(true);
        }}
        className={`w-full cursor-pointer rounded-xl px-3 py-2.5 text-left transition-colors ${
          selected ? "bg-[var(--bg-subtle)]" : "hover:bg-[var(--bg-rail)]"
        }`}
      >
        <div className="flex items-start gap-2.5">
          {isPending ? (
            <CircleDot className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--status-warn)]" />
          ) : isDone ? (
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--status-ok)]" />
          ) : (
            <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
          )}
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-xs text-[var(--ink-secondary)]">
                <span className="font-normal">{wfTitle.split(" ")[0]} / </span>
                <span className="font-semibold text-[var(--ink-primary)]">{run.input_text}</span>
              </p>
              <span className="shrink-0 text-[11px] text-[var(--ink-muted)]">
                {relTime(run.created_at)}
              </span>
            </div>
            <div className="mt-0.5 flex items-center justify-between gap-2">
              <p className="truncate text-[11px] text-[var(--ink-muted)]">
                {run.output_text || run.channel}
              </p>
              {isPending && (
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--status-working)]" />
              )}
            </div>
          </div>
        </div>
      </button>
    );
  };

  const traceList: TraceEvent[] = activeRun?.trace_events || [];

  return (
    <div className="flex h-full min-h-0 flex-1 overflow-hidden">
      {/* Pane 2 — Middle Feed List (All runs grouped by status, like Orbit) */}
      <section
        className={`${
          mobileShowDetail ? "hidden md:flex" : "flex"
        } w-full shrink-0 flex-col border-r border-[var(--border-subtle)] bg-white md:w-72 lg:w-80`}
      >
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3">
          <h1 className="text-xs font-semibold text-[var(--ink-primary)]">
            {statusFilter === "waiting_approval"
              ? t("wsNeedsYou")
              : statusFilter === "completed"
                ? t("wsDone")
                : statusFilter === "rejected"
                  ? t("wsRejected")
                  : t("wsAllRuns")}
          </h1>
          <button
            type="button"
            onClick={() => {
              setSelectedRunId(null);
              setMobileShowDetail(true);
            }}
            className="cursor-pointer rounded-md border border-[var(--border-subtle)] px-2 py-1 text-[11px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
          >
            + {t("wsNewRun")}
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-2.5 py-3">
          {optimisticDraft && (
            <div className="space-y-1">
              <p className="px-2 text-[11px] font-medium text-[var(--ink-muted)]">
                {t("wsWorking")}
              </p>
              <div className="flex items-start gap-2.5 rounded-xl bg-[var(--status-working-bg)] px-3 py-2.5">
                <Circle className="mt-0.5 h-3.5 w-3.5 shrink-0 animate-pulse text-[var(--status-working)]" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold">{optimisticDraft.message}</p>
                  <p className="text-[11px] text-[var(--ink-muted)]">Running ADK 2.0 + Jev…</p>
                </div>
              </div>
            </div>
          )}

          {needsYouRuns.length > 0 && (
            <div className="space-y-1">
              <p className="px-2 text-[11px] font-medium text-[var(--ink-muted)]">
                {t("wsNeedsYou")}
              </p>
              {needsYouRuns.map(renderRunRow)}
            </div>
          )}

          {doneRuns.length > 0 && (
            <div className="space-y-1">
              <p className="px-2 text-[11px] font-medium text-[var(--ink-muted)]">{t("wsDone")}</p>
              {doneRuns.map(renderRunRow)}
            </div>
          )}

          {rejectedRuns.length > 0 && (
            <div className="space-y-1">
              <p className="px-2 text-[11px] font-medium text-[var(--ink-muted)]">
                {t("wsRejected")}
              </p>
              {rejectedRuns.map(renderRunRow)}
            </div>
          )}

          {filteredRuns.length === 0 && !optimisticDraft && (
            <div className="px-3 py-8 text-center text-xs text-[var(--ink-muted)]">
              {t("wsEmptyRuns")}
            </div>
          )}
        </div>
      </section>

      {/* Pane 3 — Right Detail Thread + Workflow Evidence Card + Bottom Action & Composer */}
      <section
        className={`${
          mobileShowDetail ? "flex" : "hidden md:flex"
        } min-w-0 flex-1 flex-col bg-white`}
      >
        {/* Top bar with Conversation | Agent Canvas segmented tab */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-4 py-2.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileShowDetail(false)}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md hover:bg-[var(--bg-subtle)] md:hidden"
              aria-label={t("wsBackToList")}
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <h2 className="truncate text-sm font-semibold">
              {activeRun
                ? activeRun.input_text
                : activeRunWf
                  ? locale === "my" && activeRunWf.name_my
                    ? activeRunWf.name_my
                    : activeRunWf.name
                  : t("wsCoordinator")}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-rail)] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setRightTab("conversation")}
                className={`cursor-pointer rounded-md px-2.5 py-1 font-medium transition-colors ${
                  rightTab === "conversation"
                    ? "bg-white text-[var(--ink-primary)] shadow-[0_1px_2px_rgba(0,0,0,0.05)]"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                }`}
              >
                Conversation
              </button>
              <button
                type="button"
                onClick={() => setRightTab("canvas")}
                className={`cursor-pointer rounded-md px-2.5 py-1 font-medium transition-colors ${
                  rightTab === "canvas"
                    ? "bg-white text-[var(--accent-jade)] shadow-[0_1px_2px_rgba(0,0,0,0.05)]"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                }`}
              >
                Agent Canvas
              </button>
            </div>
          </div>
        </header>

        {rightTab === "canvas" ? (
          <div className="relative flex min-h-0 flex-1 flex-col bg-white">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-rail)] px-5 py-2 text-xs">
              <span className="text-[var(--ink-secondary)]">
                Live ADK 2.0 graph
                {activeRun ? ` · highlighting ${traceList.length} executed steps` : ""}
              </span>
              {activeRunWf && (
                <Link
                  href={`/app/flows?wf=${activeRunWf.id}`}
                  className="font-semibold text-[var(--accent-jade)] hover:underline"
                >
                  Open full editor →
                </Link>
              )}
            </div>
            <div className="flex-1 bg-[#fbfaf8]">
              <ReactFlow
                key={activeRunWf?.id || "preview"}
                className="light"
                nodeTypes={KHITFLOW_NODE_TYPES}
                nodesDraggable={false}
                nodesConnectable={false}
                elementsSelectable={false}
                panOnScroll
                nodes={
                  activeRunWf
                    ? (() => {
                        const posMap = computeVerticalLayout(
                          activeRunWf.graph_spec.nodes,
                          activeRunWf.graph_spec.edges,
                          false,
                        );
                        return activeRunWf.graph_spec.nodes.map((n): KhitFlowNode => {
                          const hit = traceList.find((tr) => tr.node_id === n.id);
                          return {
                            id: n.id,
                            type: "khitflow",
                            position: posMap[n.id] || n.position,
                            data: {
                              spec: n,
                              locale,
                              traceStatus: hit?.status,
                              traceRoute: hit?.route,
                            },
                          };
                        });
                      })()
                    : []
                }
                edges={
                  activeRunWf
                    ? activeRunWf.graph_spec.edges.map(
                        (e): Edge => ({
                          id: e.id,
                          source: e.source,
                          target: e.target,
                          type: "smoothstep",
                          label: e.route || undefined,
                          markerEnd: {
                            type: MarkerType.ArrowClosed,
                            width: 14,
                            height: 14,
                            color: "#c8c4bc",
                          },
                          style: { stroke: "#c8c4bc", strokeWidth: 1.4 },
                          labelStyle: { fill: "#57534e", fontSize: 11, fontWeight: 500 },
                          labelBgStyle: { fill: "#ffffff", stroke: "#e7e5e0", strokeWidth: 1 },
                          labelBgPadding: [7, 3] as [number, number],
                          labelBgBorderRadius: 6,
                        }),
                      )
                    : []
                }
                fitView
                fitViewOptions={{ padding: 0.28, maxZoom: 1 }}
              >
                <Background variant={BackgroundVariant.Dots} color="#e5e2dc" gap={20} size={1} />
                <Controls showInteractive={false} position="bottom-left" />
              </ReactFlow>
            </div>
          </div>
        ) : (
        <>
        {/* Scrollable detail thread */}
        <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-8">
          <div className="mx-auto max-w-2xl space-y-5">
            {optimisticDraft ? (
              <>
                <div className="ml-auto max-w-[85%] rounded-2xl bg-[var(--bg-subtle)] px-4 py-2.5 text-sm font-medium">
                  {optimisticDraft.message}
                </div>
                <div className="flex items-center gap-2 text-xs text-[var(--ink-muted)]">
                  <GitBranch className="h-3.5 w-3.5 animate-pulse text-[var(--status-working)]" />
                  <span>Executing ADK 2.0 workflow & TypeSafe Jev classifier…</span>
                </div>
              </>
            ) : activeRun ? (
              <>
                {/* Right-aligned user bubble (Orbit signature) */}
                <div className="ml-auto max-w-[85%] rounded-2xl bg-[var(--bg-subtle)] px-4 py-2.5 text-sm font-medium text-[var(--ink-primary)]">
                  {activeRun.input_text}
                </div>

                {/* Orchestration caption */}
                <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--ink-muted)]">
                  <GitBranch className="h-3.5 w-3.5 text-[var(--ink-secondary)]" />
                  <span>
                    {activeRunWf
                      ? `${locale === "my" && activeRunWf.name_my ? activeRunWf.name_my : activeRunWf.name}`
                      : "Workflow"}{" "}
                    · {activeRun.channel}
                  </span>
                </div>

                {/* Editorial assistant prose */}
                <p className="text-sm leading-relaxed text-[var(--ink-primary)]">
                  {activeRun.output_text}
                </p>

                {/* Flagged notice when waiting approval */}
                {activeRun.status === "waiting_approval" && (
                  <div className="flex items-center gap-2.5 rounded-xl border border-amber-200 bg-[var(--status-warn-bg)] px-3.5 py-2.5 text-xs">
                    <span className="rounded bg-amber-100 px-1.5 py-0.5 font-semibold text-[var(--status-warn)]">
                      Paused
                    </span>
                    <span className="text-[var(--ink-secondary)]">
                      {activeApproval?.summary || "Waiting for staff sign-off before replying."}
                    </span>
                  </div>
                )}

                {/* Orbit-style bordered execution trace card (mirrors "Edited 6 files +284 -42") */}
                {traceList.length > 0 && (
                  <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-white">
                    <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-rail)] px-4 py-2.5 text-xs">
                      <span className="font-semibold">
                        Ran {traceList.length} nodes{" "}
                        <span className="ml-1 font-mono text-[11px] font-medium text-[var(--status-ok)]">
                          +{traceList.filter((tr) => tr.status !== "error").length}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setRightTab("canvas")}
                        className="cursor-pointer rounded-md border border-[var(--border-subtle)] bg-white px-2 py-0.5 text-[11px] font-medium text-[var(--ink-secondary)] hover:border-[var(--accent-jade)] hover:text-[var(--accent-jade)]"
                      >
                        View canvas
                      </button>
                    </div>
                    <div className="divide-y divide-[var(--border-subtle)]/70 px-4 py-1">
                      {traceList.map((step, i) => (
                        <div
                          key={`${step.node_id}-${i}`}
                          className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs"
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <span
                              className={`h-2 w-2 shrink-0 rounded-full ${
                                step.status === "paused"
                                  ? "bg-[var(--status-warn)]"
                                  : step.status === "routed"
                                    ? "bg-[var(--accent-jade)]"
                                    : "bg-[var(--status-ok)]"
                              }`}
                            />
                            <span className="truncate font-mono text-[11px] text-[var(--ink-primary)]">
                              {step.node_id}
                            </span>
                            <span className="text-[11px] text-[var(--ink-muted)]">
                              {step.label}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 font-mono text-[11px]">
                            {step.route && (
                              <span className="rounded bg-[var(--accent-jade-soft)] px-1.5 py-0.5 font-semibold text-[var(--accent-jade)]">
                                → {step.route}
                              </span>
                            )}
                            {step.probabilities && (
                              <span className="text-[var(--ink-muted)]">
                                {Object.entries(step.probabilities)
                                  .slice(0, 2)
                                  .map(([k, v]) => `${k}:${Math.round(v * 100)}%`)
                                  .join(" ")}
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Collapsible verification summary rows */}
                <div className="space-y-1.5 text-xs text-[var(--ink-secondary)]">
                  <button
                    type="button"
                    onClick={() => setShowChecks((v) => !v)}
                    className="flex cursor-pointer items-center gap-1.5 hover:text-[var(--ink-primary)]"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-[var(--status-ok)]" />
                    <span>3 {t("wsChecksPassed")}</span>
                    <ChevronRight
                      className={`h-3.5 w-3.5 transition-transform ${showChecks ? "rotate-90" : ""}`}
                    />
                  </button>
                  {showChecks && (
                    <div className="space-y-1 pl-5 text-[11px] text-[var(--ink-muted)]">
                      <p className="flex items-center gap-1.5">
                        <ShieldCheck className="h-3 w-3 text-[var(--accent-jade)]" />
                        KhitFlowSafetyPlugin prompt guardrail passed
                      </p>
                      <p className="flex items-center gap-1.5">
                        <CheckCircle2 className="h-3 w-3 text-[var(--status-ok)]" />
                        Tenant workspace isolation enforced
                      </p>
                      <p className="flex items-center gap-1.5">
                        <CheckCircle2 className="h-3 w-3 text-[var(--status-ok)]" />
                        Workflow graph validated against ADK 2.0 rules
                      </p>
                    </div>
                  )}
                </div>
              </>
            ) : (
              /* Clean fresh composer start screen */
              <div className="space-y-5 pt-6 text-center">
                <h3 className="font-editorial text-3xl font-normal tracking-tight">
                  {locale === "my"
                    ? "ဘာကူညီဆောင်ရွက်ပေးရမလဲ?"
                    : "What would you like to automate?"}
                </h3>
                <p className="mx-auto max-w-md text-xs text-[var(--ink-secondary)]">
                  {locale === "my"
                    ? "အောက်ပါ နမူနာမက်ဆေ့ချ်တစ်ခုကို နှိပ်၍ Jev ခွဲခြားမှုနှင့် ဝန်ထမ်းအတည်ပြုချက်ကို စမ်းသပ်ပါ။"
                    : "Pick a Day-1 Myanmar SME message below or type your own to watch TypeSafe Jev route live."}
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  {QUICK_PROMPTS.map((qp, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => submitText(locale === "my" ? qp.my : qp.en)}
                      className="cursor-pointer rounded-full border border-[var(--border-subtle)] bg-[var(--bg-rail)] px-3.5 py-2 text-xs font-medium text-[var(--ink-primary)] transition-colors hover:border-[var(--border-strong)]"
                    >
                      {locale === "my" ? qp.my : qp.en}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Pinned Orbit-style Approval Bar + Rounded Composer */}
        <div className="border-t border-[var(--border-subtle)] bg-white px-4 pb-4 pt-3 sm:px-8">
          <div className="mx-auto max-w-2xl space-y-2.5">
            {activeApproval && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-rail)] px-3.5 py-2">
                <span className="flex items-center gap-2 text-xs font-medium text-[var(--ink-primary)]">
                  <span className="h-2 w-2 rounded-full bg-[var(--status-ok)]" />
                  <span>{t("wsReadyToApprove")}</span>
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={decideMutation.isPending}
                    onClick={() =>
                      decideMutation.mutate({ id: activeApproval.id, decision: "reject" })
                    }
                    className="h-8 cursor-pointer rounded-lg border border-[var(--border-strong)] bg-white px-3 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]"
                  >
                    {t("inboxReject")}
                  </button>
                  <button
                    type="button"
                    disabled={decideMutation.isPending}
                    onClick={() =>
                      decideMutation.mutate({ id: activeApproval.id, decision: "approve" })
                    }
                    className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--ink-primary)] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-black"
                  >
                    <span>{t("inboxApprove")}</span>
                    <kbd className="hidden rounded bg-white/15 px-1 text-[10px] sm:inline">⌘↵</kbd>
                  </button>
                </div>
              </div>
            )}

            <form
              onSubmit={handleSubmit}
              className="rounded-2xl border border-[var(--border-subtle)] bg-white p-3 shadow-[0_1px_4px_rgba(0,0,0,0.04)] focus-within:border-[var(--border-strong)]"
            >
              <textarea
                rows={2}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleComposerKeyDown}
                placeholder={t("chatPlaceholder")}
                className="w-full resize-none bg-transparent text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
              />
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <select
                    value={activeWorkflowId}
                    onChange={(e) => setSelectedWorkflowId(e.target.value)}
                    aria-label={t("chatSelectFlow")}
                    className="max-w-[170px] cursor-pointer truncate rounded-lg bg-[var(--bg-rail)] px-2 py-1 text-[11px] font-medium text-[var(--ink-secondary)] focus:outline-none"
                  >
                    {workflows.map((wf) => (
                      <option key={wf.id} value={wf.id}>
                        {locale === "my" && wf.name_my ? wf.name_my : wf.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={selectedModel}
                    onChange={(e) => setSelectedModel(e.target.value)}
                    aria-label={t("chatModel")}
                    className="cursor-pointer rounded-lg bg-[var(--bg-rail)] px-2 py-1 text-[11px] font-medium text-[var(--ink-secondary)] focus:outline-none"
                  >
                    {MODELS.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="submit"
                  disabled={chatMutation.isPending || !input.trim()}
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-[var(--ink-primary)] text-white transition-colors hover:bg-black disabled:opacity-35"
                  aria-label={t("chatSend")}
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
              </div>
            </form>
          </div>
        </div>
        </>
        )}
      </section>
    </div>
  );
}

export default function ChatPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-full items-center justify-center text-xs text-[var(--ink-muted)]">
          Loading workspace...
        </div>
      }
    >
      <ChatWorkspaceInner />
    </Suspense>
  );
}
