"use client";

import {
  CalendarClock,
  Check,
  CheckCircle2,
  GitBranch,
  Layers,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Webhook,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useI18n } from "../i18n/I18nContext";

const CHANNELS_PILL = [
  "Messenger",
  "Viber",
  "Telegram",
  "WhatsApp",
  "Web Chat",
  "KBZPay & WavePay",
  "Any Webhook",
];

export function ChannelPillStrip() {
  const { t } = useI18n();
  return (
    <div className="mx-auto max-w-5xl px-4 pb-16 pt-2 text-center sm:px-6">
      <p className="mb-4 text-xs font-medium text-[var(--ink-muted)]">{t("stripLabel")}</p>
      <div className="flex flex-wrap items-center justify-center gap-2">
        {CHANNELS_PILL.map((name) => (
          <span
            key={name}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-white px-3.5 py-1.5 text-xs font-medium text-[var(--ink-primary)] shadow-[0_1px_2px_rgba(0,0,0,0.02)]"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-jade)]" />
            {name}
          </span>
        ))}
      </div>
    </div>
  );
}

export function ThreePillarsBento() {
  const { locale, t } = useI18n();

  return (
    <section className="border-t border-[var(--border-subtle)] bg-white py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <h2 className="max-w-2xl text-balance text-3xl font-bold tracking-tight sm:text-4xl">
          {t("bentoTitle")}
        </h2>

        <div className="mt-10 grid gap-5 lg:grid-cols-12">
          {/* Tall Left Card — Triage (soft cool slate mist, zero violet) */}
          <div className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[#f4f7f9] p-6 sm:p-7 lg:col-span-6">
            <div>
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--ink-primary)] text-white shadow-sm">
                <GitBranch className="h-4 w-4" />
              </span>
              <h3 className="mt-4 text-xl font-semibold">{t("bentoTriageTitle")}</h3>
              <p className="mt-1.5 max-w-md text-sm text-[var(--ink-secondary)]">
                {t("bentoTriageDesc")}
              </p>
            </div>

            <div className="relative mt-8 grid gap-3 sm:grid-cols-12">
              <div className="space-y-1.5 rounded-xl border border-[var(--border-subtle)] bg-white p-3.5 text-xs shadow-sm sm:col-span-6">
                <p className="pb-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                  Incoming stream
                </p>
                {[
                  { label: "KBZPay slip · 150k", active: true },
                  { label: "Order 2 shirts · Hledan", active: false },
                  { label: "Clinic slot · Thu 10AM", active: false },
                  { label: "COD township check", active: false },
                ].map((row) => (
                  <div
                    key={row.label}
                    className={`rounded-lg px-2.5 py-2 font-medium ${
                      row.active
                        ? "bg-[var(--accent-jade-soft)] text-[var(--accent-jade)]"
                        : "text-[var(--ink-secondary)]"
                    }`}
                  >
                    {row.label}
                  </div>
                ))}
              </div>

              <div className="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-white p-4 text-xs shadow-md sm:col-span-6 sm:mt-8">
                <div>
                  <p className="font-semibold text-[var(--ink-primary)]">
                    {locale === "my" ? "ငွေလွှဲစလစ် ခွဲခြားမှု" : "KBZPay transfer"}
                  </p>
                  <p className="mt-1.5 leading-relaxed text-[var(--ink-secondary)]">
                    {locale === "my"
                      ? "150,000 MMK ဖြစ်သောကြောင့် Inbox သို့ အလိုအလျောက်ပို့ထားသည်။"
                      : "Detected 150,000 MMK slip. Queued for 1-click staff review."}
                  </p>
                </div>
                <div className="mt-3 flex items-center justify-between rounded-md bg-[var(--accent-jade-soft)] px-2.5 py-1.5 font-mono text-[11px] font-semibold text-[var(--accent-jade)]">
                  <span>payment_slip</span>
                  <span>95.2%</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Stacked Pair */}
          <div className="flex flex-col gap-5 lg:col-span-6">
            {/* Top Right — Reusable Flows (warm neutral stone) */}
            <div className="flex flex-1 flex-col justify-between gap-6 rounded-2xl border border-[var(--border-subtle)] bg-[#f7f7f5] p-6 sm:flex-row sm:items-center sm:p-7">
              <div className="max-w-[230px]">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-jade)] text-white shadow-sm">
                  <Layers className="h-4 w-4" />
                </span>
                <h3 className="mt-4 text-xl font-semibold">{t("bentoFlowsTitle")}</h3>
                <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">{t("bentoFlowsDesc")}</p>
              </div>
              <div className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-white p-3.5 text-xs shadow-sm">
                <div className="mb-2.5 flex items-center justify-between">
                  <span className="font-semibold">Order replies</span>
                  <span className="rounded-full bg-[var(--status-ok-bg)] px-2 py-0.5 text-[10px] font-semibold text-[var(--status-ok)]">
                    Live · v1
                  </span>
                </div>
                <ol className="space-y-1.5 text-[11px] text-[var(--ink-secondary)]">
                  <li className="flex items-center gap-2">
                    <span className="flex h-4 w-4 items-center justify-center rounded bg-[var(--bg-subtle)] font-mono text-[10px]">1</span>
                    Classify message with Jev
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="flex h-4 w-4 items-center justify-center rounded bg-[var(--bg-subtle)] font-mono text-[10px]">2</span>
                    Draft bilingual reply (GPT-6 Luna)
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="flex h-4 w-4 items-center justify-center rounded bg-[var(--bg-subtle)] font-mono text-[10px]">3</span>
                    Hold transfers ≥ 100k MMK
                  </li>
                </ol>
              </div>
            </div>

            {/* Bottom Right — Approvals & Audit (soft Burmese jade mist) */}
            <div className="flex flex-1 flex-col justify-between gap-6 rounded-2xl border border-[var(--border-subtle)] bg-[#f0f7f5] p-6 sm:flex-row sm:items-center sm:p-7">
              <div className="max-w-[230px]">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#115e59] text-white shadow-sm">
                  <ShieldCheck className="h-4 w-4" />
                </span>
                <h3 className="mt-4 text-xl font-semibold">{t("bentoAuditTitle")}</h3>
                <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">{t("bentoAuditDesc")}</p>
              </div>
              <div className="flex-1 space-y-2 text-xs">
                {[
                  { title: "KBZPay #9821 verified", meta: "Approved by owner" },
                  { title: "Yangon COD address OK", meta: "Auto-confirmed · Jev 92%" },
                  { title: "Refund draft escalated", meta: "Held for manager" },
                ].map((item) => (
                  <div
                    key={item.title}
                    className="flex items-center gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-white px-3 py-2.5 shadow-[0_1px_2px_rgba(0,0,0,0.02)]"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--accent-jade)]" />
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[var(--ink-primary)]">
                        {item.title}
                      </p>
                      <p className="truncate text-[11px] text-[var(--ink-muted)]">{item.meta}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function ProposalApprovalStrip() {
  const { t } = useI18n();
  return (
    <section className="border-t border-[var(--border-subtle)] bg-[var(--bg-rail)] py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <h2 className="max-w-sm text-3xl font-bold tracking-tight sm:text-4xl">
            {t("proposeTitle")}
          </h2>
          <p className="max-w-xs text-sm text-[var(--ink-secondary)]">{t("proposeDesc")}</p>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {/* 1. It drafts */}
          <div className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-white p-4">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-rail)] p-3 text-xs">
              <p className="font-semibold">GPT-6 Luna</p>
              <p className="mt-1 text-[11px] text-[var(--ink-secondary)]">
                Extracted KBZPay 150,000 MMK and held order confirmation.
              </p>
              <span className="mt-2 inline-block rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-[var(--status-warn)]">
                Pending review
              </span>
            </div>
            <div className="mt-4">
              <p className="text-sm font-semibold">{t("propose1Title")}</p>
              <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">{t("propose1Desc")}</p>
            </div>
          </div>

          {/* 2. You compare */}
          <div className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-white p-4">
            <div className="space-y-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-rail)] p-3 text-[11px]">
              <p className="rounded bg-red-50 px-2 py-1 text-[var(--status-danger)]">
                Unverified slip
              </p>
              <p className="rounded bg-emerald-50 px-2 py-1 font-medium text-[var(--status-ok)]">
                KBZPay · 150,000 MMK
              </p>
              <p className="pt-0.5 text-[10px] text-[var(--ink-muted)]">Guardrail scan: clean</p>
            </div>
            <div className="mt-4">
              <p className="text-sm font-semibold">{t("propose2Title")}</p>
              <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">{t("propose2Desc")}</p>
            </div>
          </div>

          {/* 3. You approve */}
          <div className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-white p-4">
            <div className="flex h-[108px] items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[#f0f7f5]">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--ink-primary)] px-4 py-2 text-xs font-semibold text-white shadow-md">
                <Check className="h-3.5 w-3.5" />
                Approve ⌘↵
              </span>
            </div>
            <div className="mt-4">
              <p className="text-sm font-semibold">{t("propose3Title")}</p>
              <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">{t("propose3Desc")}</p>
            </div>
          </div>

          {/* 4. Full history */}
          <div className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-white p-4">
            <div className="space-y-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-rail)] p-3 text-[11px]">
              {[
                { label: "Approved · Owner", tag: "Sent" },
                { label: "Paused · RequestInput", tag: "HITL" },
                { label: "Routed · Jev 95%", tag: "Trace" },
              ].map((h) => (
                <div key={h.label} className="flex items-center justify-between gap-2">
                  <span className="truncate font-medium">{h.label}</span>
                  <span className="text-[10px] text-[var(--ink-muted)]">{h.tag}</span>
                </div>
              ))}
            </div>
            <div className="mt-4">
              <p className="text-sm font-semibold">{t("propose4Title")}</p>
              <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">{t("propose4Desc")}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function LiveBotDeliveryBand() {
  const { locale, t } = useI18n();
  return (
    <section className="border-t border-[var(--border-subtle)] bg-white py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <h2 className="max-w-md text-3xl font-bold tracking-tight sm:text-4xl">
            {t("botTitle")}
          </h2>
          <p className="max-w-sm text-sm text-[var(--ink-secondary)]">{t("botDesc")}</p>
        </div>

        {/* Soft jade mist delivery diagram (zero Slack-purple!) */}
        <div className="mt-10 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[#eef6f4] p-5 sm:p-8">
          <div className="grid items-center gap-6 lg:grid-cols-12">
            {/* Left triggers */}
            <div className="space-y-3 lg:col-span-4">
              <div className="rounded-xl border border-[var(--border-subtle)] bg-white p-4 shadow-sm">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-[var(--status-warn)]">
                    <CalendarClock className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold">Incoming message</p>
                    <p className="text-[11px] text-[var(--ink-muted)]">Messenger · Viber · Telegram</p>
                  </div>
                </div>
                <p className="mt-2.5 rounded-md bg-[var(--bg-rail)] px-2.5 py-1.5 text-[11px] text-[var(--ink-secondary)]">
                  KBZPay 150,000 MMK slip
                </p>
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-white p-4 shadow-sm">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-jade-soft)] text-[var(--accent-jade)]">
                    <Webhook className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold">From a webhook</p>
                    <p className="text-[11px] text-[var(--ink-muted)]">HMAC-SHA256 verified</p>
                  </div>
                </div>
                <p className="mt-2.5 rounded-md bg-[var(--bg-rail)] px-2.5 py-1.5 text-[11px] text-[var(--ink-secondary)]">
                  New COD order: Hledan
                </p>
              </div>
            </div>

            {/* Center hub badge */}
            <div className="flex flex-col items-center justify-center lg:col-span-2">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--ink-primary)] text-lg font-bold text-white shadow-md">
                KF
              </div>
              <span className="mt-2 text-xs font-medium text-[var(--ink-secondary)]">
                Your bot
              </span>
            </div>

            {/* Right dark-sidebar channel preview */}
            <div className="grid overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-white shadow-sm sm:grid-cols-12 lg:col-span-6">
              <div className="space-y-1 bg-[#141413] p-4 text-xs text-stone-300 sm:col-span-4">
                <p className="mb-3 font-semibold text-white">Yangon Shop</p>
                {["# payments", "# orders", "# support", "# bookings"].map((ch, idx) => (
                  <div
                    key={ch}
                    className={`rounded-md px-2 py-1.5 text-[11px] ${
                      idx === 0 ? "bg-white/15 font-semibold text-white" : "text-stone-400"
                    }`}
                  >
                    {ch}
                  </div>
                ))}
              </div>
              <div className="space-y-4 p-4 text-xs sm:col-span-8">
                <div className="border-b border-[var(--border-subtle)] pb-2 font-semibold">
                  # payments
                </div>
                <div className="flex gap-2.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[var(--ink-primary)] text-[10px] font-bold text-white">
                    KF
                  </span>
                  <div>
                    <p className="font-semibold">
                      KhitFlow{" "}
                      <span className="ml-1 rounded bg-[var(--bg-subtle)] px-1 py-0.5 text-[9px] font-medium text-[var(--ink-muted)]">
                        APP
                      </span>
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed text-[var(--ink-secondary)]">
                      {locale === "my"
                        ? "KBZPay ၁၅၀,၀၀၀ ကျပ် စလစ်လက်ခံရရှိပါသည်။ ဝန်ထမ်းအတည်ပြုချက်ယူပြီးပါပြီ။"
                        : "KBZPay 150,000 MMK slip routed by Jev (95.2%) and confirmed by staff."}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[var(--accent-jade)] text-white">
                    <MessageSquare className="h-3.5 w-3.5" />
                  </span>
                  <div>
                    <p className="font-semibold">COD Dispatch</p>
                    <p className="mt-1 rounded border-l-2 border-[var(--accent-jade)] pl-2 text-[11px] text-[var(--ink-secondary)]">
                      Hledan Township · 09-791234567 · Ticket #KF-2026
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function PlayfieldQuadGrid() {
  const { t } = useI18n();
  return (
    <section className="border-t border-[var(--border-subtle)] bg-white py-16 sm:py-20">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <div className="grid overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-white md:grid-cols-2">
          {/* Q1: Coordinator */}
          <div className="flex flex-col justify-between border-b border-[var(--border-subtle)] p-6 sm:p-8 md:border-r">
            <div className="mb-6 flex items-center justify-center rounded-xl bg-[var(--bg-rail)] p-5">
              <div className="grid w-full max-w-xs grid-cols-12 gap-2.5 rounded-lg border border-[var(--border-subtle)] bg-white p-3 text-[11px] shadow-sm">
                <div className="col-span-5 space-y-1 border-r border-[var(--border-subtle)] pr-2">
                  <div className="flex items-center gap-1.5 font-semibold">
                    <span className="flex h-4 w-4 items-center justify-center rounded bg-[var(--ink-primary)] text-[8px] font-bold text-white">
                      KF
                    </span>
                    <span className="truncate">Shop</span>
                  </div>
                  <p className="rounded bg-[var(--bg-subtle)] px-1.5 py-1 font-medium">Coordinator</p>
                  <p className="px-1.5 py-0.5 text-[var(--ink-muted)]">New run</p>
                  <p className="px-1.5 py-0.5 text-[var(--ink-muted)]">Activity</p>
                </div>
                <div className="col-span-7 space-y-2">
                  <p className="rounded-md bg-[var(--bg-subtle)] px-2 py-1 text-[10px] font-medium">
                    Verify KBZPay & COD
                  </p>
                  <p className="text-[10px] text-[var(--ink-secondary)]">
                    Started: Slip review{" "}
                    <span className="font-semibold text-[var(--accent-jade)]">Open</span>
                  </p>
                  <p className="text-[10px] text-[var(--ink-secondary)]">
                    Started: Address gate{" "}
                    <span className="font-semibold text-[var(--accent-jade)]">Open</span>
                  </p>
                </div>
              </div>
            </div>
            <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
              <strong className="font-semibold text-[var(--ink-primary)]">{t("quad1Label")}</strong>{" "}
              {t("quad1Desc")}
            </p>
          </div>

          {/* Q2: Agent Canvas */}
          <div className="flex flex-col justify-between border-b border-[var(--border-subtle)] p-6 sm:p-8">
            <div className="mb-6 flex flex-col items-center justify-center rounded-xl bg-[var(--bg-rail)] p-5 text-[11px]">
              <div className="flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-1.5 font-medium shadow-sm">
                <GitBranch className="h-3.5 w-3.5 text-[var(--accent-jade)]" />
                <span>Jev Intent Triage</span>
              </div>
              <div className="h-3 w-px bg-[var(--border-strong)]" />
              <div className="flex items-center gap-1.5 rounded-lg border border-amber-200 bg-white px-3 py-1.5 font-medium shadow-sm">
                <Sparkles className="h-3.5 w-3.5 text-[var(--status-warn)]" />
                <span>Staff Approval Gate</span>
              </div>
              <div className="h-3 w-px bg-[var(--border-strong)]" />
              <div className="flex gap-2">
                <span className="rounded-lg border border-[var(--border-subtle)] bg-white px-2.5 py-1 text-[10px] font-medium shadow-sm">
                  GPT-6 Luna
                </span>
                <span className="rounded-lg border border-[var(--border-subtle)] bg-white px-2.5 py-1 text-[10px] font-medium shadow-sm">
                  Gemini 3.8 Flash
                </span>
              </div>
            </div>
            <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
              <strong className="font-semibold text-[var(--ink-primary)]">{t("quad2Label")}</strong>{" "}
              {t("quad2Desc")}
            </p>
          </div>

          {/* Q3: Automations */}
          <div className="flex flex-col justify-between border-b border-[var(--border-subtle)] p-6 sm:p-8 md:border-b-0 md:border-r">
            <div className="mb-6 flex items-center justify-center rounded-xl bg-[var(--bg-rail)] p-5">
              <div className="flex w-full max-w-xs items-start gap-3 rounded-xl border border-[var(--border-subtle)] bg-white p-3.5 shadow-sm">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--ink-primary)] text-[10px] font-bold text-white">
                  KF
                </span>
                <div className="min-w-0 flex-1 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">KhitFlow</span>
                    <span className="text-[10px] text-[var(--ink-muted)]">now</span>
                  </div>
                  <p className="mt-0.5 text-[11px] font-medium">New KBZPay slip received</p>
                  <p className="text-[11px] text-[var(--ink-muted)]">
                    Verification flow paused in Inbox
                  </p>
                </div>
              </div>
            </div>
            <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
              <strong className="font-semibold text-[var(--ink-primary)]">{t("quad3Label")}</strong>{" "}
              {t("quad3Desc")}
            </p>
          </div>

          {/* Q4: Checks & review */}
          <div className="flex flex-col justify-between p-6 sm:p-8">
            <div className="mb-6 flex items-center justify-center rounded-xl bg-[var(--bg-rail)] p-5">
              <div className="w-full max-w-xs space-y-2 rounded-xl border border-[var(--border-subtle)] bg-white p-3.5 text-[11px] shadow-sm">
                <p className="flex items-center gap-1.5 text-[var(--ink-secondary)]">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[var(--status-ok)]" />
                  Webhook signature verified
                </p>
                <p className="flex items-center gap-1.5 text-[var(--ink-secondary)]">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[var(--status-ok)]" />
                  Jev confidence threshold met
                </p>
                <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-2.5">
                  <span className="flex items-center gap-1.5 font-medium">
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--status-ok)]" />
                    Ready to send
                  </span>
                  <span className="rounded-md bg-[var(--ink-primary)] px-2.5 py-1 text-[10px] font-semibold text-white">
                    Approve ⌘↵
                  </span>
                </div>
              </div>
            </div>
            <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
              <strong className="font-semibold text-[var(--ink-primary)]">{t("quad4Label")}</strong>{" "}
              {t("quad4Desc")}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

export function HandOffCloser() {
  const { t } = useI18n();
  const router = useRouter();
  const [email, setEmail] = useState("");

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    router.push(trimmed ? `/register?email=${encodeURIComponent(trimmed)}` : "/register");
  };

  return (
    <div className="mt-20 border-t border-[var(--border-subtle)] pt-16 text-center">
      <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{t("closerTitle")}</h2>
      <form
        onSubmit={handleSubmit}
        className="mx-auto mt-6 flex max-w-md flex-col gap-2.5 sm:flex-row"
      >
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={t("closerPlaceholder")}
          className="h-11 flex-1 rounded-full border border-[var(--border-strong)] bg-white px-4 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--ink-primary)] focus:outline-none"
        />
        <button
          type="submit"
          className="h-11 shrink-0 cursor-pointer rounded-full bg-[var(--ink-primary)] px-6 text-sm font-semibold text-white transition-colors hover:bg-black"
        >
          {t("closerBtn")}
        </button>
      </form>
    </div>
  );
}
