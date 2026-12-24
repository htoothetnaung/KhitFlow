"use client";

import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  CheckCircle2,
  Circle,
  CircleDot,
  Globe,
  KeyRound,
  LogOut,
  Menu,
  MessageSquare,
  Plug,
  SquarePen,
  Workflow,
  X,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { useI18n } from "../i18n/I18nContext";
import { api } from "../lib/api";
import { useAuth } from "../lib/AuthContext";

export function WorkspaceLayout({ children }: { children: ReactNode }) {
  const { locale, toggleLocale, t } = useI18n();
  const { user, loading, signOut } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [loading, user, router]);

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  const { data: approvals = [] } = useQuery({
    queryKey: ["approvals"],
    queryFn: api.listApprovals,
    refetchInterval: 8000,
    enabled: Boolean(user),
  });
  const { data: workflows = [] } = useQuery({
    queryKey: ["workflows"],
    queryFn: api.listWorkflows,
    enabled: Boolean(user),
  });
  const { data: runs = [] } = useQuery({
    queryKey: ["runs"],
    queryFn: api.listRuns,
    refetchInterval: 10000,
    enabled: Boolean(user),
  });

  const pendingCount = approvals.filter((a) => a.status === "pending").length;
  const completedCount = runs.filter((r) => r.status === "completed").length;
  const rejectedCount = runs.filter((r) => r.status === "rejected").length;

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg-rail)] text-sm text-[var(--ink-muted)]">
        Loading KhitFlow...
      </div>
    );
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[var(--bg-rail)] text-[var(--ink-primary)]">
      {/* Workspace header pill */}
      <div className="flex items-center justify-between gap-2 px-3 pt-3.5 pb-2">
        <Link
          href="/app/chat"
          className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-white px-2.5 py-2 shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
        >
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[var(--ink-primary)] text-[10px] font-bold text-white">
            KF
          </span>
          <span className="truncate text-xs font-semibold">{user.workspace_name}</span>
        </Link>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[var(--ink-muted)] hover:bg-[var(--bg-hover)] md:hidden"
          aria-label="Close sidebar"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-2.5 py-2 text-[13px]">
        {/* Primary */}
        <div className="space-y-0.5">
          <Link
            href="/app/chat"
            className={`flex items-center gap-2 rounded-lg px-2.5 py-1.5 font-medium transition-colors ${
              pathname === "/app/chat"
                ? "bg-[var(--bg-hover)] text-[var(--ink-primary)]"
                : "text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)]"
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5" />
            <span>{t("wsCoordinator")}</span>
          </Link>
          <Link
            href="/app/chat?new=1"
            className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--bg-hover)]"
          >
            <SquarePen className="h-3.5 w-3.5" />
            <span>{t("wsNewRun")}</span>
          </Link>
          <Link
            href="/app/inbox"
            className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 font-medium transition-colors ${
              pathname === "/app/inbox"
                ? "bg-[var(--bg-hover)] text-[var(--ink-primary)]"
                : "text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)]"
            }`}
          >
            <span className="flex items-center gap-2">
              <Activity className="h-3.5 w-3.5" />
              <span>{t("wsActivity")}</span>
            </span>
            {pendingCount > 0 && (
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--status-working)]" />
            )}
          </Link>
          <Link
            href="/app/flows"
            className={`flex items-center gap-2 rounded-lg px-2.5 py-1.5 font-medium transition-colors ${
              pathname === "/app/flows"
                ? "bg-[var(--bg-hover)] text-[var(--ink-primary)]"
                : "text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)]"
            }`}
          >
            <Workflow className="h-3.5 w-3.5 text-[var(--accent-jade)]" />
            <span>Agent Canvas</span>
          </Link>
        </div>

        {/* Status filters (exact left-rail hierarchy) */}
        <div className="space-y-0.5">
          <Link
            href="/app/chat"
            className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
              pathname === "/app/chat"
                ? "bg-[var(--bg-hover)] text-[var(--ink-primary)]"
                : "text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)]"
            }`}
          >
            <span>{t("wsAllRuns")}</span>
            <span className="font-mono text-[11px] text-[var(--ink-muted)]">{runs.length}</span>
          </Link>
          <div className="space-y-0.5 pl-2">
            <Link
              href="/app/chat?status=waiting_approval"
              className="flex items-center justify-between rounded-lg px-2 py-1 text-xs text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)]"
            >
              <span className="flex items-center gap-2">
                <CircleDot className="h-3.5 w-3.5 text-[var(--status-warn)]" />
                <span>{t("wsNeedsYou")}</span>
              </span>
              {pendingCount > 0 && (
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--status-working)]" />
              )}
            </Link>
            <Link
              href="/app/chat?status=completed"
              className="flex items-center justify-between rounded-lg px-2 py-1 text-xs text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)]"
            >
              <span className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 text-[var(--status-ok)]" />
                <span>{t("wsDone")}</span>
              </span>
              <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                {completedCount}
              </span>
            </Link>
            <Link
              href="/app/chat?status=rejected"
              className="flex items-center justify-between rounded-lg px-2 py-1 text-xs text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)]"
            >
              <span className="flex items-center gap-2">
                <XCircle className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                <span>{t("wsRejected")}</span>
              </span>
              {rejectedCount > 0 && (
                <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                  {rejectedCount}
                </span>
              )}
            </Link>
          </div>
        </div>

        {/* Workflows list */}
        <div className="space-y-0.5">
          <p className="px-2.5 pb-1 text-[11px] font-medium text-[var(--ink-muted)]">
            {t("wsWorkflowsSection")}
          </p>
          {workflows.slice(0, 5).map((wf) => (
            <Link
              key={wf.id}
              href={`/app/chat?wf=${wf.id}`}
              className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)]"
            >
              <Circle
                className={`h-2 w-2 shrink-0 ${
                  wf.is_active
                    ? "fill-[var(--accent-jade)] text-[var(--accent-jade)]"
                    : "fill-stone-300 text-stone-300"
                }`}
              />
              <span className="truncate">
                {locale === "my" && wf.name_my ? wf.name_my : wf.name}
              </span>
            </Link>
          ))}
        </div>

        {/* Workspace links */}
        <div className="space-y-0.5">
          <p className="px-2.5 pb-1 text-[11px] font-medium text-[var(--ink-muted)]">
            {t("wsWorkspaceSection")}
          </p>
          <Link
            href="/app/channels"
            className={`flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
              pathname === "/app/channels"
                ? "bg-[var(--bg-hover)] text-[var(--ink-primary)]"
                : "text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)]"
            }`}
          >
            <Plug className="h-3.5 w-3.5" />
            <span>{t("wsChannels")}</span>
          </Link>
          <Link
            href="/app/models"
            className={`flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
              pathname === "/app/models"
                ? "bg-[var(--bg-hover)] text-[var(--ink-primary)]"
                : "text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)]"
            }`}
          >
            <KeyRound className="h-3.5 w-3.5 text-[var(--accent-jade)]" />
            <span>{t("wsModels")}</span>
          </Link>
        </div>
      </nav>

      {/* Bottom controls */}
      <div className="space-y-1 border-t border-[var(--border-subtle)] p-2.5">
        <button
          type="button"
          onClick={toggleLocale}
          className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-white py-2 text-xs font-medium hover:bg-[var(--bg-hover)]"
        >
          <Globe className="h-3.5 w-3.5 text-[var(--accent-jade)]" />
          {locale === "en" ? "မြန်မာဘာသာ" : "English"}
        </button>
        <button
          type="button"
          onClick={async () => {
            await signOut();
            router.push("/");
          }}
          className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-medium text-[var(--ink-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--ink-primary)]"
        >
          <LogOut className="h-3.5 w-3.5" />
          {t("wsLogout")}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen w-full overflow-hidden bg-white text-[var(--ink-primary)]">
      {/* Desktop slim sidebar */}
      <aside className="hidden w-56 shrink-0 border-r border-[var(--border-subtle)] md:block">
        {sidebarContent}
      </aside>

      {/* Mobile drawer sidebar */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="w-64 max-w-[82vw] border-r border-[var(--border-subtle)] bg-[var(--bg-rail)] shadow-xl">
            {sidebarContent}
          </div>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            className="flex-1 bg-black/20 backdrop-blur-[1px]"
            aria-label="Close sidebar overlay"
          />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Compact mobile top bar */}
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-rail)] px-3 py-2 md:hidden">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg hover:bg-[var(--bg-hover)]"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="truncate text-xs font-semibold">{user.workspace_name}</span>
          <button
            type="button"
            onClick={toggleLocale}
            className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-white px-2.5 text-[11px] font-medium"
          >
            {locale === "en" ? "MY" : "EN"}
          </button>
        </div>

        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}
