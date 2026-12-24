"use client";

import { useQuery } from "@tanstack/react-query";
import { Globe, Inbox, LogOut, MessageSquare, Plug, Workflow } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useI18n } from "../i18n/I18nContext";
import { api } from "../lib/api";
import { useAuth } from "../lib/AuthContext";

export function WorkspaceLayout({ children }: { children: ReactNode }) {
  const { locale, toggleLocale, t } = useI18n();
  const { user, loading, signOut } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [loading, user, router]);

  const { data: approvals = [] } = useQuery({
    queryKey: ["approvals"],
    queryFn: api.listApprovals,
    refetchInterval: 8000,
    enabled: Boolean(user),
  });
  const pendingCount = approvals.filter((a) => a.status === "pending").length;

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-[var(--ink-muted)]">
        Loading KhitFlow...
      </div>
    );
  }

  const navItems = [
    { to: "/app/chat", label: t("wsChat"), icon: MessageSquare, badge: 0 },
    { to: "/app/flows", label: t("wsFlows"), icon: Workflow, badge: 0 },
    { to: "/app/inbox", label: t("wsInbox"), icon: Inbox, badge: pendingCount },
    { to: "/app/channels", label: t("wsChannels"), icon: Plug, badge: 0 },
  ];

  return (
    <div className="flex min-h-screen bg-[var(--bg-ground)] text-[var(--ink-primary)]">
      {/* Sidebar */}
      <aside className="flex w-60 shrink-0 flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="flex items-center gap-2.5 border-b border-[var(--border-subtle)] px-5 py-4">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-jade)] text-xs font-bold text-white">
            KF
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold">KhitFlow</p>
            <p className="truncate text-xs text-[var(--ink-muted)]">{user.workspace_name}</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.to || pathname.startsWith(`${item.to}/`);
            return (
              <Link
                key={item.to}
                href={item.to}
                className={`flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-[var(--accent-jade-soft)] text-[var(--accent-jade)]"
                    : "text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4" />
                  {item.label}
                </span>
                {item.badge > 0 && (
                  <span className="rounded-full bg-[var(--status-warn)] px-2 py-0.5 text-xs font-bold text-white">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-[var(--border-subtle)] p-3">
          <button
            type="button"
            onClick={toggleLocale}
            className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[var(--border-subtle)] py-2 text-xs font-semibold hover:bg-[var(--bg-subtle)]"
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
            className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
          >
            <LogOut className="h-3.5 w-3.5" />
            {t("wsLogout")}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">{children}</div>
    </div>
  );
}
