"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { useI18n } from "../../../i18n/I18nContext";
import { api, type ChannelItem } from "../../../lib/api";

export default function ChannelsPage() {
  const { t } = useI18n();
  const qc = useQueryClient();
  const { data: channels = [] } = useQuery({
    queryKey: ["channels"],
    queryFn: api.listChannels,
  });

  const [secrets, setSecrets] = useState<Record<string, string>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const saveMutation = useMutation({
    mutationFn: (ch: ChannelItem) =>
      api.upsertChannel(ch.provider, {
        display_name: ch.display_name,
        is_enabled: !ch.is_enabled || Boolean(secrets[ch.provider]),
        webhook_secret: secrets[ch.provider] || undefined,
        default_workflow_id: ch.default_workflow_id,
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["channels"] }),
  });

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 p-6">
      <h1 className="text-xl font-bold">{t("channelsTitle")}</h1>
      <div className="grid gap-4 md:grid-cols-2">
        {channels.map((ch) => (
          <div
            key={ch.id}
            className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
          >
            <div>
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold">{ch.display_name}</h2>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    ch.is_enabled
                      ? "bg-emerald-50 text-[var(--status-ok)]"
                      : "bg-stone-100 text-[var(--ink-muted)]"
                  }`}
                >
                  {ch.is_enabled ? t("flowActive") : t("flowPaused")}
                </span>
              </div>

              {ch.provider !== "web_chat" && (
                <div className="mt-4 space-y-3">
                  <div>
                    <p className="text-[11px] font-semibold text-[var(--ink-muted)]">
                      {t("channelsWebhookUrl")}
                    </p>
                    <div className="mt-1 flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-ground)] px-2.5 py-1.5 text-xs">
                      <span className="truncate font-mono text-[11px]">{ch.webhook_url}</span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(ch.webhook_url);
                          setCopiedId(ch.id);
                          setTimeout(() => setCopiedId(null), 1500);
                        }}
                        className="ml-auto cursor-pointer text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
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

                  <input
                    type="password"
                    value={secrets[ch.provider] || ""}
                    onChange={(e) =>
                      setSecrets((prev) => ({ ...prev, [ch.provider]: e.target.value }))
                    }
                    placeholder={
                      ch.has_webhook_secret ? "•••••••• (configured)" : "Webhook secret / token"
                    }
                    className="w-full rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-xs focus:border-[var(--accent-jade)] focus:outline-none"
                  />
                </div>
              )}
            </div>

            {ch.provider !== "web_chat" && (
              <button
                type="button"
                onClick={() => saveMutation.mutate(ch)}
                className="mt-4 w-full cursor-pointer rounded-lg border border-[var(--border-strong)] bg-[var(--bg-ground)] py-2 text-xs font-semibold text-[var(--ink-primary)] hover:border-[var(--accent-jade)] hover:text-[var(--accent-jade)]"
              >
                {t("channelsSave")}
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
