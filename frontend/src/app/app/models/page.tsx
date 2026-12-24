"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, KeyRound, ShieldCheck, Trash2 } from "lucide-react";
import { useState } from "react";
import { useI18n } from "../../../i18n/I18nContext";
import { api, type AIProviderItem } from "../../../lib/api";

const MODEL_CHOICES: Record<AIProviderItem["provider"], string[]> = {
  openai: ["openai/gpt-6-luna", "openai/gpt-5-mini", "openai/gpt-4.1-mini"],
  typesafe_jev: ["jev-latest"],
  gemini: ["gemini/gemini-3.8-flash", "gemini/gemini-flash-lite-latest"],
  anthropic: ["anthropic/claude-haiku-5-5", "anthropic/claude-sonnet-5-5"],
};

const PLACEHOLDERS: Record<AIProviderItem["provider"], string> = {
  openai: "sk-proj-...",
  typesafe_jev: "ts_...",
  gemini: "AIza...",
  anthropic: "sk-ant-...",
};

export default function AIModelsPage() {
  const { t } = useI18n();
  const qc = useQueryClient();

  const { data: providers = [], isLoading } = useQuery({
    queryKey: ["ai-providers"],
    queryFn: api.listAIProviders,
  });

  const [keyInputs, setKeyInputs] = useState<Record<string, string>>({});
  const [modelInputs, setModelInputs] = useState<Record<string, string>>({});
  const [urlInputs, setUrlInputs] = useState<Record<string, string>>({});
  const [savedProvider, setSavedProvider] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  const saveMutation = useMutation({
    mutationFn: (item: AIProviderItem) =>
      api.upsertAIProvider(item.provider, {
        api_key: keyInputs[item.provider] || undefined,
        default_model: modelInputs[item.provider] ?? item.default_model,
        base_url: urlInputs[item.provider] ?? item.base_url,
        is_enabled: item.is_enabled,
      }),
    onSuccess: (updated) => {
      setKeyInputs((prev) => ({ ...prev, [updated.provider]: "" }));
      setSavedProvider(updated.provider);
      setErrorMsg("");
      setTimeout(() => setSavedProvider(null), 1800);
      qc.invalidateQueries({ queryKey: ["ai-providers"] });
    },
    onError: (err) => setErrorMsg(err instanceof Error ? err.message : "Failed to save key"),
  });

  const toggleMutation = useMutation({
    mutationFn: (item: AIProviderItem) =>
      api.upsertAIProvider(item.provider, {
        default_model: item.default_model,
        base_url: item.base_url,
        is_enabled: !item.is_enabled,
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["ai-providers"] }),
  });

  const clearMutation = useMutation({
    mutationFn: (provider: AIProviderItem["provider"]) => api.clearAIProviderKey(provider),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["ai-providers"] }),
  });

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#141413]">{t("modelsTitle")}</h1>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[#57534e]">
            {t("modelsSubtitle")}
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e7e5e0] bg-[#fafaf8] px-3 py-1 text-[11px] font-medium text-[#0f766e]">
          <ShieldCheck className="h-3.5 w-3.5" />
          Encrypted in PostgreSQL
        </span>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-[var(--status-danger)]">
          {errorMsg}
        </div>
      )}

      {isLoading ? (
        <div className="py-12 text-center text-xs text-[#78716c]">Loading AI providers...</div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {providers.map((item) => {
            const choices = MODEL_CHOICES[item.provider] || [item.default_model];
            const selectedModel = modelInputs[item.provider] ?? item.default_model;
            const isSaved = savedProvider === item.provider;

            return (
              <div
                key={item.provider}
                className="flex flex-col justify-between rounded-2xl border border-[#e7e5e0] bg-white p-5 shadow-[0_1px_2px_rgba(20,20,19,0.03)]"
              >
                <div className="space-y-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#f0fdfa] text-[#0f766e]">
                        <KeyRound className="h-4 w-4" />
                      </span>
                      <div>
                        <h2 className="text-sm font-semibold text-[#141413]">
                          {item.display_name}
                        </h2>
                        <p className="font-mono text-[11px] text-[#78716c]">
                          {item.has_key ? item.key_hint : t("modelsNotSet")}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleMutation.mutate(item)}
                      className={`cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${
                        item.has_key && item.is_enabled
                          ? "bg-emerald-50 text-[var(--status-ok)]"
                          : "bg-stone-100 text-[#78716c]"
                      }`}
                    >
                      {item.has_key && item.is_enabled
                        ? t("modelsConfigured")
                        : item.is_enabled
                          ? t("modelsNotSet")
                          : t("flowPaused")}
                    </button>
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[#57534e]">
                      API Key (BYOK)
                    </label>
                    <input
                      type="password"
                      autoComplete="off"
                      value={keyInputs[item.provider] || ""}
                      onChange={(e) =>
                        setKeyInputs((prev) => ({ ...prev, [item.provider]: e.target.value }))
                      }
                      placeholder={
                        item.has_key
                          ? `${item.key_hint} (enter new key to rotate)`
                          : PLACEHOLDERS[item.provider]
                      }
                      className="w-full rounded-lg border border-[#e7e5e0] px-3 py-2 font-mono text-xs text-[#141413] focus:border-[#0f766e] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[#57534e]">
                      Default Model
                    </label>
                    <select
                      value={selectedModel}
                      onChange={(e) =>
                        setModelInputs((prev) => ({ ...prev, [item.provider]: e.target.value }))
                      }
                      className="w-full rounded-lg border border-[#e7e5e0] bg-white px-2.5 py-2 text-xs text-[#141413] focus:border-[#0f766e] focus:outline-none"
                    >
                      {choices.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>

                  {item.provider === "typesafe_jev" && (
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-[#57534e]">
                        Endpoint Base URL
                      </label>
                      <input
                        value={urlInputs[item.provider] ?? item.base_url}
                        onChange={(e) =>
                          setUrlInputs((prev) => ({ ...prev, [item.provider]: e.target.value }))
                        }
                        placeholder="https://api.typesafe.ai/v1"
                        className="w-full rounded-lg border border-[#e7e5e0] px-3 py-2 font-mono text-xs text-[#141413] focus:border-[#0f766e] focus:outline-none"
                      />
                    </div>
                  )}
                </div>

                <div className="mt-4 flex items-center gap-2 pt-2">
                  <button
                    type="button"
                    disabled={saveMutation.isPending}
                    onClick={() => saveMutation.mutate(item)}
                    className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#141413] py-2 text-xs font-semibold text-white transition-colors hover:bg-black disabled:opacity-50"
                  >
                    {isSaved && <Check className="h-3.5 w-3.5" />}
                    {isSaved ? t("modelsSaved") : t("modelsSave")}
                  </button>
                  {item.has_key && (
                    <button
                      type="button"
                      disabled={clearMutation.isPending}
                      onClick={() => clearMutation.mutate(item.provider)}
                      title={t("modelsClear")}
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-red-200 bg-red-50 text-[var(--status-danger)] hover:bg-red-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
