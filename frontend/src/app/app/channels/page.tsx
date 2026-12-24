"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Copy, Link2, Send } from "lucide-react";
import { useState } from "react";
import { useI18n } from "../../../i18n/I18nContext";
import { api, type ChannelItem, type ChannelTestResult } from "../../../lib/api";

export default function ChannelsPage() {
  const { locale, t } = useI18n();
  const qc = useQueryClient();

  const { data: channels = [] } = useQuery({
    queryKey: ["channels"],
    queryFn: api.listChannels,
  });
  const { data: workflows = [] } = useQuery({
    queryKey: ["workflows"],
    queryFn: api.listWorkflows,
  });

  const [tokens, setTokens] = useState<Record<string, string>>({});
  const [secrets, setSecrets] = useState<Record<string, string>>({});
  const [workflowMap, setWorkflowMap] = useState<Record<string, string>>({});
  const [publicUrl, setPublicUrl] = useState("");
  const [testMessages, setTestMessages] = useState<Record<string, string>>({});
  const [testRecipients, setTestRecipients] = useState<Record<string, string>>({});
  const [testResults, setTestResults] = useState<Record<string, ChannelTestResult>>({});
  const [hookFeedback, setHookFeedback] = useState<Record<string, string>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [savedProvider, setSavedProvider] = useState<string | null>(null);

  const saveMutation = useMutation({
    mutationFn: (ch: ChannelItem) => {
      const wfId = workflowMap[ch.provider] ?? ch.default_workflow_id ?? "";
      return api.upsertChannel(ch.provider, {
        display_name: ch.display_name,
        is_enabled: true,
        access_token: tokens[ch.provider] || undefined,
        webhook_secret: secrets[ch.provider] || undefined,
        default_workflow_id: wfId || null,
      });
    },
    onSuccess: (updated) => {
      setTokens((p) => ({ ...p, [updated.provider]: "" }));
      setSecrets((p) => ({ ...p, [updated.provider]: "" }));
      setSavedProvider(updated.provider);
      setTimeout(() => setSavedProvider(null), 1800);
      qc.invalidateQueries({ queryKey: ["channels"] });
    },
  });

  const registerMutation = useMutation({
    mutationFn: (provider: string) => api.registerChannelWebhook(provider, publicUrl),
    onSuccess: (res, provider) => {
      setHookFeedback((p) => ({
        ...p,
        [provider]: res.ok ? `Webhook registered: ${res.webhook_url}` : `Error: ${res.detail}`,
      }));
    },
    onError: (err, provider) => {
      setHookFeedback((p) => ({
        ...p,
        [provider]: err instanceof Error ? err.message : "Failed to register webhook",
      }));
    },
  });

  const testMutation = useMutation({
    mutationFn: (provider: string) =>
      api.testChannel(provider, {
        message: testMessages[provider] || "မင်္ဂလာပါ။ Hello from KhitFlow test!",
        recipient_id: testRecipients[provider] || undefined,
      }),
    onSuccess: (res, provider) => {
      setTestResults((p) => ({ ...p, [provider]: res }));
      qc.invalidateQueries({ queryKey: ["runs"] });
    },
  });

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 p-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#141413]">{t("channelsTitle")}</h1>
          <p className="mt-1 text-xs text-[#57534e]">
            Connect Telegram or Viber bot tokens, bind a workflow, register your HTTPS tunnel
            webhook, and test replies directly.
          </p>
        </div>

        <div className="flex w-full items-center gap-2 sm:w-auto">
          <input
            value={publicUrl}
            onChange={(e) => setPublicUrl(e.target.value)}
            placeholder="https://your-tunnel.trycloudflare.com"
            className="w-full rounded-lg border border-[#e7e5e0] bg-white px-3 py-2 font-mono text-xs sm:w-72 focus:border-[#0f766e] focus:outline-none"
          />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {channels.map((ch) => {
          const isTgOrViber = ch.provider === "telegram" || ch.provider === "viber";
          const boundWf = workflowMap[ch.provider] ?? ch.default_workflow_id ?? "";
          const testRes = testResults[ch.provider];

          return (
            <div
              key={ch.id}
              className="flex flex-col justify-between rounded-2xl border border-[#e7e5e0] bg-white p-5 shadow-[0_1px_2px_rgba(20,20,19,0.03)]"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-[#141413]">{ch.display_name}</h2>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      ch.is_enabled
                        ? "bg-emerald-50 text-[var(--status-ok)]"
                        : "bg-stone-100 text-[#78716c]"
                    }`}
                  >
                    {ch.is_enabled ? t("flowActive") : t("flowPaused")}
                  </span>
                </div>

                {ch.provider !== "web_chat" && (
                  <>
                    <div>
                      <p className="text-[11px] font-semibold text-[#78716c]">
                        {t("channelsWebhookUrl")}
                      </p>
                      <div className="mt-1 flex items-center gap-1.5 rounded-lg border border-[#e7e5e0] bg-[#fafaf8] px-2.5 py-1.5 text-xs">
                        <span className="truncate font-mono text-[11px]">{ch.webhook_url}</span>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(ch.webhook_url);
                            setCopiedId(ch.id);
                            setTimeout(() => setCopiedId(null), 1500);
                          }}
                          className="ml-auto cursor-pointer text-[#78716c] hover:text-[#141413]"
                          aria-label="Copy webhook URL"
                        >
                          {copiedId === ch.id ? (
                            <Check className="h-3.5 w-3.5 text-[var(--status-ok)]" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-[#57534e]">
                        Default Workflow
                      </label>
                      <select
                        value={boundWf}
                        onChange={(e) =>
                          setWorkflowMap((p) => ({ ...p, [ch.provider]: e.target.value }))
                        }
                        className="w-full rounded-lg border border-[#e7e5e0] bg-white px-2.5 py-2 text-xs text-[#141413]"
                      >
                        <option value="">(First active workflow)</option>
                        {workflows.map((wf) => (
                          <option key={wf.id} value={wf.id}>
                            {locale === "my" && wf.name_my ? wf.name_my : wf.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-[#57534e]">
                        {ch.provider === "telegram"
                          ? "Telegram Bot Token (@BotFather)"
                          : ch.provider === "viber"
                            ? "Viber Bot Auth Token"
                            : "Access Token"}
                      </label>
                      <input
                        type="password"
                        autoComplete="off"
                        value={tokens[ch.provider] || ""}
                        onChange={(e) =>
                          setTokens((p) => ({ ...p, [ch.provider]: e.target.value }))
                        }
                        placeholder={
                          ch.has_access_token
                            ? "•••••••• (token saved)"
                            : ch.provider === "telegram"
                              ? "123456789:AAH..."
                              : "Paste bot token"
                        }
                        className="w-full rounded-lg border border-[#e7e5e0] px-3 py-2 font-mono text-xs focus:border-[#0f766e] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-[#57534e]">
                        Webhook Secret {ch.provider === "viber" ? "(optional — defaults to Auth Token)" : ""}
                      </label>
                      <input
                        type="password"
                        autoComplete="off"
                        value={secrets[ch.provider] || ""}
                        onChange={(e) =>
                          setSecrets((p) => ({ ...p, [ch.provider]: e.target.value }))
                        }
                        placeholder={
                          ch.has_webhook_secret ? "•••••••• (configured)" : "Webhook secret"
                        }
                        className="w-full rounded-lg border border-[#e7e5e0] px-3 py-2 font-mono text-xs focus:border-[#0f766e] focus:outline-none"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        disabled={saveMutation.isPending}
                        onClick={() => saveMutation.mutate(ch)}
                        className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#141413] py-2 text-xs font-semibold text-white hover:bg-black"
                      >
                        {savedProvider === ch.provider && <Check className="h-3.5 w-3.5" />}
                        {savedProvider === ch.provider ? t("flowSaved") : t("channelsSave")}
                      </button>

                      {isTgOrViber && (
                        <button
                          type="button"
                          disabled={!publicUrl || registerMutation.isPending}
                          onClick={() => registerMutation.mutate(ch.provider)}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#e7e5e0] bg-[#fafaf8] px-3 py-2 text-xs font-medium text-[#141413] hover:bg-[#f5f5f2] disabled:opacity-45"
                        >
                          <Link2 className="h-3.5 w-3.5 text-[#0f766e]" />
                          Set Webhook
                        </button>
                      )}
                    </div>

                    {hookFeedback[ch.provider] && (
                      <p className="rounded-lg bg-[#f0fdfa] px-2.5 py-1.5 font-mono text-[11px] text-[#0f766e]">
                        {hookFeedback[ch.provider]}
                      </p>
                    )}

                    {/* 1-Click Pipeline Simulator & Live Outbound Reply Tester */}
                    {isTgOrViber && (
                      <div className="space-y-2 rounded-xl border border-[#eceae4] bg-[#fafaf8] p-3">
                        <p className="text-[11px] font-semibold text-[#141413]">
                          Quick Test ({ch.provider === "telegram" ? "Telegram" : "Viber"})
                        </p>
                        <input
                          value={testMessages[ch.provider] || ""}
                          onChange={(e) =>
                            setTestMessages((p) => ({ ...p, [ch.provider]: e.target.value }))
                          }
                          placeholder="Test message (e.g. မင်္ဂလာပါ၊ ဆိုင်ဖွင့်ချိန်ဘယ်အချိန်လဲ?)"
                          className="w-full rounded-lg border border-[#e7e5e0] bg-white px-2.5 py-1.5 text-xs"
                        />
                        <div className="flex gap-2">
                          <input
                            value={testRecipients[ch.provider] || ""}
                            onChange={(e) =>
                              setTestRecipients((p) => ({ ...p, [ch.provider]: e.target.value }))
                            }
                            placeholder={
                              ch.provider === "telegram"
                                ? "Optional chat_id for live send"
                                : "Optional Viber user_id for live send"
                            }
                            className="flex-1 rounded-lg border border-[#e7e5e0] bg-white px-2.5 py-1.5 font-mono text-[11px]"
                          />
                          <button
                            type="button"
                            disabled={testMutation.isPending}
                            onClick={() => testMutation.mutate(ch.provider)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#0f766e] bg-white px-3 py-1.5 text-xs font-semibold text-[#0f766e] hover:bg-[#f0fdfa]"
                          >
                            <Send className="h-3 w-3" />
                            Test
                          </button>
                        </div>
                        {testRes && (
                          <div className="rounded-lg border border-[#e7e5e0] bg-white p-2.5 text-[11px]">
                            <p className="font-semibold text-[#0f766e]">
                              AI Reply ({testRes.workflow_status}):
                            </p>
                            <p className="mt-0.5 text-[#141413]">{testRes.reply}</p>
                            {testRes.delivery && (
                              <p className="mt-1 font-mono text-[10px] text-[#78716c]">
                                Delivery: {testRes.delivery.sent ? "Sent ✓" : `Not sent (${testRes.delivery.detail})`}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
