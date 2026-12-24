"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { GitBranch, Send, ShieldAlert } from "lucide-react";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useI18n } from "../../../i18n/I18nContext";
import { api, type TraceEvent } from "../../../lib/api";

interface ChatBubble {
  id: string;
  role: "user" | "assistant";
  text: string;
  pending?: boolean;
  status?: string;
  approvalId?: string | null;
  trace?: TraceEvent[];
}

const MODELS = [
  { id: "openai/gpt-6-luna", label: "OpenAI GPT-6 Luna (LiteLLM)" },
  { id: "gemini/gemini-3.8-flash", label: "Gemini 3.8 Flash" },
  { id: "gemini/gemini-flash-lite-latest", label: "Gemini Flash-Lite Latest" },
  { id: "anthropic/claude-haiku-5-5", label: "Claude Haiku 5.5 (LiteLLM)" },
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

export default function ChatPage() {
  const { locale, t } = useI18n();
  const qc = useQueryClient();
  const { data: workflows = [] } = useQuery({
    queryKey: ["workflows"],
    queryFn: api.listWorkflows,
  });

  const [selectedWorkflowId, setSelectedWorkflowId] = useState<string>("");
  const [selectedModel, setSelectedModel] = useState(MODELS[0].id);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatBubble[]>([]);

  const activeWorkflowId = selectedWorkflowId || workflows[0]?.id || "";

  const chatMutation = useMutation({
    mutationFn: (text: string) =>
      api.sendChat({
        message: text,
        workflow_id: activeWorkflowId || undefined,
        model: selectedModel,
        locale,
      }),
    onMutate: (text) => {
      const userId = `u-${Date.now()}`;
      const pendingId = `a-${Date.now()}`;
      setMessages((prev) => [
        ...prev,
        { id: userId, role: "user", text },
        { id: pendingId, role: "assistant", text: "...", pending: true },
      ]);
      return { pendingId };
    },
    onSuccess: (data, _vars, ctx) => {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === ctx?.pendingId
            ? {
                id: data.run_id,
                role: "assistant",
                text: data.reply,
                status: data.status,
                approvalId: data.approval_id,
                trace: data.trace,
              }
            : m,
        ),
      );
      qc.invalidateQueries({ queryKey: ["approvals"] });
      qc.invalidateQueries({ queryKey: ["runs"] });
    },
    onError: (err, _vars, ctx) => {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === ctx?.pendingId
            ? {
                ...m,
                pending: false,
                text: err instanceof Error ? err.message : "Failed to send message",
              }
            : m,
        ),
      );
    },
  });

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

  return (
    <div className="flex h-screen flex-col">
      {/* Top Bar */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6 py-3.5">
        <h1 className="text-base font-bold">{t("wsChat")}</h1>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs text-[var(--ink-secondary)]">
            <span>{t("chatSelectFlow")}</span>
            <select
              value={activeWorkflowId}
              onChange={(e) => setSelectedWorkflowId(e.target.value)}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-ground)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink-primary)]"
            >
              {workflows.map((wf) => (
                <option key={wf.id} value={wf.id}>
                  {locale === "my" && wf.name_my ? wf.name_my : wf.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2 text-xs text-[var(--ink-secondary)]">
            <span>{t("chatModel")}</span>
            <select
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-ground)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink-primary)]"
            >
              {MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </header>

      {/* Messages */}
      <div className="flex-1 space-y-4 overflow-y-auto px-6 py-6">
        {messages.length === 0 && (
          <div className="mx-auto max-w-xl rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 text-center">
            <p className="text-sm font-semibold text-[var(--ink-primary)]">
              {locale === "my"
                ? "အောက်ပါ နမူနာမက်ဆေ့ချ်တစ်ခုကို နှိပ်၍ စမ်းသပ်ကြည့်ပါ"
                : "Try a Day-1 Myanmar SME scenario"}
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {QUICK_PROMPTS.map((qp, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => submitText(locale === "my" ? qp.my : qp.en)}
                  className="cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-ground)] px-3 py-2 text-xs font-medium text-[var(--ink-primary)] transition-colors hover:border-[var(--accent-jade)]"
                >
                  {locale === "my" ? qp.my : qp.en}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m) => (
          <div
            key={m.id}
            className={`mx-auto flex max-w-3xl flex-col ${
              m.role === "user" ? "items-end" : "items-start"
            }`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${
                m.role === "user"
                  ? "bg-[var(--accent-jade)] text-white"
                  : "border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-primary)]"
              }`}
            >
              <p className={m.pending ? "animate-pulse text-[var(--ink-muted)]" : ""}>{m.text}</p>

              {m.status === "waiting_approval" && (
                <div className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-amber-200 bg-[var(--status-warn-bg)] px-3 py-2 text-xs">
                  <span className="flex items-center gap-1.5 font-semibold text-[var(--status-warn)]">
                    <ShieldAlert className="h-4 w-4" />
                    {locale === "my" ? "Inbox တွင် ဝန်ထမ်းအတည်ပြုရန် စောင့်နေသည်" : "Paused for Staff Approval"}
                  </span>
                  <Link
                    href="/app/inbox"
                    className="font-semibold text-[var(--accent-jade)] underline"
                  >
                    {t("wsInbox")}
                  </Link>
                </div>
              )}

              {m.trace && m.trace.length > 0 && (
                <div className="mt-3 space-y-1.5 border-t border-[var(--border-subtle)] pt-2.5">
                  {m.trace.map((step, i) => (
                    <div
                      key={`${step.node_id}-${i}`}
                      className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-secondary)]"
                    >
                      <span className="flex items-center gap-1.5 font-medium">
                        <GitBranch className="h-3 w-3 text-[var(--accent-jade)]" />
                        {step.label}
                        {step.route && (
                          <span className="rounded bg-[var(--accent-jade-soft)] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--accent-jade)]">
                            → {step.route}
                          </span>
                        )}
                      </span>
                      {step.probabilities && (
                        <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                          {Object.entries(step.probabilities)
                            .map(([k, v]) => `${k}:${Math.round(v * 100)}%`)
                            .join(" · ")}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Composer */}
      <form
        onSubmit={handleSubmit}
        className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6 py-4"
      >
        <div className="mx-auto flex max-w-3xl gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t("chatPlaceholder")}
            className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-ground)] px-4 py-2.5 text-sm focus:border-[var(--accent-jade)] focus:outline-none"
          />
          <button
            type="submit"
            disabled={chatMutation.isPending || !input.trim()}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[var(--accent-jade)] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-jade-hover)] disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            {t("chatSend")}
          </button>
        </div>
      </form>
    </div>
  );
}
