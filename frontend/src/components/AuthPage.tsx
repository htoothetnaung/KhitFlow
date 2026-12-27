"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Globe, Sparkles } from "lucide-react";
import { useI18n } from "../i18n/I18nContext";
import { api } from "../lib/api";
import { useAuth } from "../lib/AuthContext";

export function AuthPage({ mode }: { mode: "login" | "register" }) {
  const { locale, toggleLocale, t } = useI18n();
  const { setSession } = useAuth();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [workspaceName, setWorkspaceName] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [demoEnabled, setDemoEnabled] = useState(false);

  useEffect(() => {
    const preset = new URLSearchParams(window.location.search).get("email");
    if (preset) setEmail(preset);
    api
      .healthLive()
      .then((res) => setDemoEnabled(Boolean(res.demo_login)))
      .catch(() => setDemoEnabled(false));
  }, []);

  const handleDemoLogin = async () => {
    setError("");
    setSubmitting(true);
    try {
      const resp = await api.demoLogin();
      setSession(resp.access_token, resp.user);
      router.push("/app/chat");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Demo login failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const resp =
        mode === "register"
          ? await api.register({
              email,
              password,
              full_name: fullName,
              workspace_name: workspaceName,
              preferred_locale: locale,
            })
          : await api.login({ email, password });
      setSession(resp.access_token, resp.user);
      router.push("/app/chat");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg-ground)] px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8">
        <div className="mb-6 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-jade)] text-sm font-bold text-white">
              KF
            </span>
            <span className="text-lg font-bold">KhitFlow</span>
          </Link>
          <button
            type="button"
            onClick={toggleLocale}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs font-semibold"
          >
            <Globe className="h-3.5 w-3.5 text-[var(--accent-jade)]" />
            {locale === "en" ? "မြန်မာ" : "EN"}
          </button>
        </div>

        <h1 className="text-2xl font-bold">
          {mode === "register" ? t("authRegisterTitle") : t("authSignInTitle")}
        </h1>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {mode === "register" && (
            <>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--ink-secondary)]">
                  {t("authName")}
                </label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border-subtle)] px-3.5 py-2.5 text-sm focus:border-[var(--accent-jade)] focus:outline-none"
                  placeholder="Kyaw Zin"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--ink-secondary)]">
                  {t("authWorkspace")}
                </label>
                <input
                  required
                  value={workspaceName}
                  onChange={(e) => setWorkspaceName(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border-subtle)] px-3.5 py-2.5 text-sm focus:border-[var(--accent-jade)] focus:outline-none"
                  placeholder="Yangon Style Shop"
                />
              </div>
            </>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--ink-secondary)]">
              {t("authEmail")}
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-[var(--border-subtle)] px-3.5 py-2.5 text-sm focus:border-[var(--accent-jade)] focus:outline-none"
              placeholder="owner@shop.mm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--ink-secondary)]">
              {t("authPassword")}
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-[var(--border-subtle)] px-3.5 py-2.5 text-sm focus:border-[var(--accent-jade)] focus:outline-none"
              placeholder="••••••••"
            />
          </div>

          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-[var(--status-danger)]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full cursor-pointer rounded-lg bg-[var(--accent-jade)] py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-jade-hover)] disabled:opacity-60"
          >
            {submitting
              ? "..."
              : mode === "register"
                ? t("authRegisterBtn")
                : t("authSignInBtn")}
          </button>
        </form>

        {demoEnabled && (
          <div className="mt-4 border-t border-[var(--border-subtle)] pt-4">
            <button
              type="button"
              onClick={handleDemoLogin}
              disabled={submitting}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[var(--accent-jade)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-jade)] transition-colors hover:bg-[var(--accent-jade-soft)] disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" />
              {t("authDemoBtn")}
            </button>
            <p className="mt-1.5 text-center text-[11px] text-[var(--ink-muted)]">
              {t("authDemoHint")}
            </p>
          </div>
        )}

        <div className="mt-5 text-center text-xs text-[var(--ink-secondary)]">
          {mode === "register" ? (
            <Link href="/login" className="font-semibold text-[var(--accent-jade)] hover:underline">
              {t("authSwitchToLogin")}
            </Link>
          ) : (
            <Link href="/register" className="font-semibold text-[var(--accent-jade)] hover:underline">
              {t("authSwitchToRegister")}
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
