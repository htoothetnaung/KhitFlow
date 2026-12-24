"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Clock, XCircle } from "lucide-react";
import { useI18n } from "../../../i18n/I18nContext";
import { api, type ApprovalItem } from "../../../lib/api";

export default function InboxPage() {
  const { t } = useI18n();
  const qc = useQueryClient();

  const { data: approvals = [] } = useQuery({
    queryKey: ["approvals"],
    queryFn: api.listApprovals,
  });
  const { data: runs = [] } = useQuery({
    queryKey: ["runs"],
    queryFn: api.listRuns,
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

  const pending = approvals.filter((a) => a.status === "pending");

  return (
    <div className="mx-auto w-full max-w-5xl space-y-8 p-6">
      <section>
        <h1 className="text-xl font-bold">{t("inboxPending")}</h1>
        {pending.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 text-sm text-[var(--ink-secondary)]">
            {t("inboxEmpty")}
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {pending.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-amber-200 bg-[var(--bg-surface)] p-5 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[var(--status-warn)]">
                    <Clock className="h-3.5 w-3.5" />
                    ADK RequestInput · {item.interrupt_id}
                  </div>
                  <h2 className="text-sm font-bold">{item.title}</h2>
                  <p className="text-xs text-[var(--ink-secondary)]">{item.summary}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => decideMutation.mutate({ id: item.id, decision: "approve" })}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--accent-jade)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-jade-hover)]"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {t("inboxApprove")}
                  </button>
                  <button
                    type="button"
                    onClick={() => decideMutation.mutate({ id: item.id, decision: "reject" })}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]"
                  >
                    <XCircle className="h-3.5 w-3.5 text-[var(--status-danger)]" />
                    {t("inboxReject")}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="text-lg font-bold">{t("inboxRuns")}</h2>
        <div className="mt-4 space-y-2.5">
          {runs.map((run) => (
            <div
              key={run.id}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--ink-muted)]">
                  {run.channel} · {run.id.slice(0, 8)}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    run.status === "completed"
                      ? "bg-emerald-50 text-[var(--status-ok)]"
                      : run.status === "waiting_approval"
                        ? "bg-amber-50 text-[var(--status-warn)]"
                        : "bg-stone-100 text-[var(--ink-secondary)]"
                  }`}
                >
                  {run.status}
                </span>
              </div>
              <p className="mt-1.5 text-sm font-medium">{run.input_text}</p>
              <p className="mt-1 text-xs text-[var(--ink-secondary)]">{run.output_text}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
