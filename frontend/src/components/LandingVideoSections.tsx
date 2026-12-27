"use client";

import {
  CalendarClock,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  GitBranch,
  KeyRound,
  Layers,
  Lock,
  MessageSquare,
  Plus,
  ShieldCheck,
  Sparkles,
  Users,
  Webhook,
  Workflow,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useI18n } from "../i18n/I18nContext";

/* -------------------------------------------------------------------------- */
/* 1. Playfield 3-Pane Workspace Showcase (Screenshot 1)                      */
/* -------------------------------------------------------------------------- */

interface ShowcaseRun {
  id: string;
  group: "needs" | "working" | "done";
  channel: string;
  title: string;
  subtitle: string;
  time: string;
  customerMsg: string;
  workflowLabel: string;
  jevRoute: string;
  jevConfidence: string;
  model: string;
  summaryEn: string;
  summaryMy: string;
  checks: string[];
  needsApproval: boolean;
}

const SHOWCASE_RUNS: ShowcaseRun[] = [
  {
    id: "kbzpay-slip",
    group: "needs",
    channel: "Messenger",
    title: "KBZPay 150,000 MMK slip",
    subtitle: "Ready for approval · 3 checks passed",
    time: "1m",
    customerMsg: "KBZPay နဲ့ 150,000 MMK ငွေလွှဲစလစ်ပို့လိုက်ပါတယ်",
    workflowLabel: "Retail KBZPay Verification",
    jevRoute: "payment_slip → high_value (true)",
    jevConfidence: "95.2%",
    model: "GPT-6 Luna",
    summaryEn:
      "Extracted transfer amount (150,000 MMK) and matched order #KF-408. Paused at ADK RequestInput gate because transfer exceeds 100,000 MMK threshold.",
    summaryMy:
      "KBZPay ၁၅၀,၀၀၀ ကျပ် ငွေလွှဲစလစ်ကို စစ်ဆေးပြီး အော်ဒါ #KF-408 နှင့် ကိုက်ညီပါသည်။ ၁ သိန်းကျော်သဖြင့် ဝန်ထမ်းအတည်ပြုချက်စောင့်နေပါသည်။",
    checks: [
      "Webhook HMAC-SHA256 verified",
      "Jev probability calibrated (95.2%)",
      "Prompt-injection guardrail passed",
    ],
    needsApproval: true,
  },
  {
    id: "vip-refund",
    group: "needs",
    channel: "Viber",
    title: "VIP refund escalation",
    subtitle: "Waiting for manager sign-off",
    time: "4m",
    customerMsg: "Wrong size delivered to Bahan — need an urgent exchange or refund.",
    workflowLabel: "Bilingual Support & VIP Desk",
    jevRoute: "vip_complaint → manager_gate",
    jevConfidence: "93.8%",
    model: "Gemini 3.8 Flash",
    summaryEn:
      "Drafted an apology and free same-day Bahan courier swap. Held in Approvals Inbox until a manager clicks Approve.",
    summaryMy:
      "ဗဟန်းမြို့နယ်အတွက် နေ့ချင်းပြန်လဲလှယ်ပေးရန် တောင်းပန်စာပြင်ဆင်ပြီး မန်နေဂျာအတည်ပြုချက်စောင့်နေပါသည်။",
    checks: [
      "Viber signature verified",
      "VIP sentiment flagged (93.8%)",
      "Policy & tone check passed",
    ],
    needsApproval: true,
  },
  {
    id: "cod-address",
    group: "working",
    channel: "Telegram",
    title: "Yangon COD address gate",
    subtitle: "Verifying Hledan township & phone",
    time: "2m",
    customerMsg: "Hledan Township, Yangon, 09-791234567 — COD 2 linen shirts",
    workflowLabel: "Logistics COD Address Gate",
    jevRoute: "address_complete (true)",
    jevConfidence: "92.0%",
    model: "GPT-6 Luna",
    summaryEn:
      "Township, city, and Myanmar phone number verified automatically. Dispatch ticket #KF-2026 created and sent on Telegram.",
    summaryMy:
      "မြို့နယ်၊ မြို့နှင့် ဖုန်းနံပါတ်ပြည့်စုံကြောင်း Jev ဖြင့် စစ်ဆေးပြီး COD တိုကင် #KF-2026 ဖန်တီးပေးပြီးပါပြီ။",
    checks: [
      "Telegram secret token verified",
      "Address completeness passed (92.0%)",
      "Dispatch reply delivered",
    ],
    needsApproval: false,
  },
  {
    id: "clinic-slot",
    group: "done",
    channel: "Viber",
    title: "Dentist slot · Thu 10:00 AM",
    subtitle: "Confirmed automatically on Viber",
    time: "14m",
    customerMsg: "မနက်ဖြန် နံနက် ၁၀ နာရီ သွားဆရာဝန်နဲ့ ရက်ချိန်းယူချင်ပါတယ်",
    workflowLabel: "Clinic Appointment Desk",
    jevRoute: "book_appointment",
    jevConfidence: "94.1%",
    model: "Claude Haiku 5.5",
    summaryEn:
      "Reserved 10:00 AM slot and sent a natural Burmese confirmation with clinic hours and location.",
    summaryMy:
      "မနက်ဖြန် နံနက် ၁၀:၀၀ နာရီ ရက်ချိန်းမှတ်သားပြီး ဆေးခန်းလိပ်စာနှင့်တကွ Viber မှ အတည်ပြုပေးပြီးပါပြီ။",
    checks: [
      "Viber webhook verified",
      "Intent routed by Jev (94.1%)",
      "Bilingual reply delivered",
    ],
    needsApproval: false,
  },
];

export function PlayfieldWorkspaceShowcase() {
  const { locale, t } = useI18n();
  const [selectedId, setSelectedId] = useState(SHOWCASE_RUNS[0].id);
  const [approvedIds, setApprovedIds] = useState<Record<string, boolean>>({});

  const active = SHOWCASE_RUNS.find((r) => r.id === selectedId) ?? SHOWCASE_RUNS[0];
  const isApproved = Boolean(approvedIds[active.id]);

  return (
    <section id="live-demo" className="mx-auto max-w-6xl px-4 pb-12 pt-2 sm:px-6">
      <div className="relative overflow-hidden rounded-[28px] border border-[var(--border-subtle)] bg-gradient-to-br from-[#eef6f4] via-[#f7f7f5] to-[#f4efe8] p-3 shadow-sm sm:p-6 md:p-8">
        {/* macOS-style 3-pane workspace frame */}
        <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-white shadow-[0_18px_50px_rgba(20,20,19,0.08)]">
          {/* Window chrome */}
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[#fafaf9] px-4 py-2.5 text-xs">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-[#e5e2dc]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#e5e2dc]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#e5e2dc]" />
              <span className="ml-2 font-semibold text-[var(--ink-primary)]">
                KhitFlow Workspace
              </span>
            </div>
            <span className="rounded-full border border-[var(--accent-jade-border)] bg-[var(--accent-jade-soft)] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--accent-jade)]">
              ADK 2.0 · TypeSafe Jev
            </span>
          </div>

          <div className="grid lg:grid-cols-12">
            {/* Pane 1: Left sidebar */}
            <aside className="hidden border-r border-[var(--border-subtle)] bg-[#fbfaf8] p-3.5 text-xs lg:col-span-3 lg:block">
              <div className="mb-3 flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-white px-2.5 py-1.5 font-semibold">
                <span className="flex h-5 w-5 items-center justify-center rounded bg-[var(--ink-primary)] text-[9px] font-bold text-white">
                  KF
                </span>
                <span className="truncate">Yangon Style Shop</span>
              </div>
              <div className="space-y-0.5 text-[11px] text-[var(--ink-secondary)]">
                <p className="rounded-md px-2 py-1.5 font-medium text-[var(--ink-primary)]">
                  Coordinator
                </p>
                <p className="rounded-md bg-[var(--bg-subtle)] px-2 py-1.5 font-semibold text-[var(--ink-primary)]">
                  All runs
                </p>
                <div className="space-y-0.5 pl-3">
                  <p className="flex items-center justify-between py-1">
                    <span className="flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-[var(--status-warn)]" />
                      Needs you
                    </span>
                    <span className="font-mono text-[10px]">2</span>
                  </p>
                  <p className="flex items-center gap-1.5 py-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-jade)]" />
                    Working
                  </p>
                  <p className="flex items-center gap-1.5 py-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--status-ok)]" />
                    Done
                  </p>
                </div>
              </div>
              <div className="mt-4 border-t border-[var(--border-subtle)] pt-3 text-[11px]">
                <p className="mb-1.5 px-2 text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                  Workflows
                </p>
                <div className="space-y-1 text-[var(--ink-secondary)]">
                  <p className="truncate px-2 py-0.5">KBZPay Slip Verify</p>
                  <p className="truncate px-2 py-0.5">VIP Support Desk</p>
                  <p className="truncate px-2 py-0.5">Clinic Booking</p>
                  <p className="truncate px-2 py-0.5">Logistics COD Gate</p>
                </div>
              </div>
            </aside>

            {/* Pane 2: Runs list */}
            <div className="border-b border-[var(--border-subtle)] p-3.5 lg:col-span-4 lg:border-b-0 lg:border-r">
              <p className="mb-2.5 px-1 text-xs font-semibold text-[var(--ink-primary)]">
                All runs
              </p>
              <div className="space-y-1.5">
                {SHOWCASE_RUNS.map((run) => {
                  const selected = run.id === active.id;
                  const done = !run.needsApproval || Boolean(approvedIds[run.id]);
                  return (
                    <button
                      key={run.id}
                      type="button"
                      onClick={() => setSelectedId(run.id)}
                      className={`w-full cursor-pointer rounded-xl border p-2.5 text-left transition-colors ${
                        selected
                          ? "border-[var(--border-strong)] bg-[var(--bg-rail)]"
                          : "border-transparent hover:bg-[var(--bg-rail)]/60"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="flex items-center gap-1.5 font-semibold text-[var(--ink-primary)]">
                          <span
                            className={`h-2 w-2 rounded-full ${
                              done ? "bg-[var(--status-ok)]" : "bg-[var(--status-warn)]"
                            }`}
                          />
                          <span className="truncate">
                            {run.channel} / {run.title}
                          </span>
                        </span>
                        <span className="shrink-0 font-mono text-[10px] text-[var(--ink-muted)]">
                          {run.time}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate pl-3.5 text-[11px] text-[var(--ink-muted)]">
                        {done && run.needsApproval ? "Approved by staff · Sent" : run.subtitle}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Pane 3: Live run detail & 1-click approval */}
            <div className="flex flex-col justify-between p-4 sm:p-5 lg:col-span-5">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
                  <span className="text-xs font-semibold text-[var(--ink-primary)]">
                    {active.title}
                  </span>
                  <span className="rounded bg-[var(--bg-subtle)] px-2 py-0.5 font-mono text-[10px] text-[var(--ink-secondary)]">
                    {active.workflowLabel}
                  </span>
                </div>

                {/* Customer message bubble */}
                <div className="ml-auto max-w-sm rounded-2xl bg-[var(--bg-subtle)] px-3.5 py-2.5 text-xs font-medium text-[var(--ink-primary)]">
                  “{active.customerMsg}”
                </div>

                {/* Jev trace pill */}
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--ink-muted)]">
                  <GitBranch className="h-3.5 w-3.5 text-[var(--accent-jade)]" />
                  <span>Routed by Jev</span>
                  <span className="rounded bg-[var(--accent-jade-soft)] px-1.5 py-0.5 font-mono font-semibold text-[var(--accent-jade)]">
                    {active.jevRoute}
                  </span>
                  <span className="font-mono font-semibold text-[var(--accent-jade)]">
                    {active.jevConfidence}
                  </span>
                </div>

                {/* Summary copy */}
                <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {isApproved
                    ? locale === "my"
                      ? "ဝန်ထမ်းအတည်ပြုပြီး! ဖောက်သည်ထံ အတည်ပြုစာ ပေးပို့ပြီးပါပြီ။"
                      : "Approved by staff. Bilingual confirmation delivered to the customer immediately."
                    : locale === "my"
                      ? active.summaryMy
                      : active.summaryEn}
                </p>

                {/* Checks list */}
                <div className="space-y-1.5 rounded-xl border border-[var(--border-subtle)] bg-[#fafaf9] p-3 text-[11px]">
                  {active.checks.map((chk) => (
                    <div key={chk} className="flex items-center gap-2 text-[var(--ink-secondary)]">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--status-ok)]" />
                      <span>{chk}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Bottom action bar (Playfield style) */}
              <div className="mt-5 space-y-2.5">
                <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[#fafaf9] px-3 py-2 text-xs">
                  {active.needsApproval && !isApproved ? (
                    <>
                      <span className="flex items-center gap-1.5 font-medium text-[var(--ink-primary)]">
                        <span className="h-2 w-2 rounded-full bg-[var(--status-warn)]" />
                        Ready to confirm · 3 checks passed
                      </span>
                      <button
                        type="button"
                        onClick={() => setApprovedIds((prev) => ({ ...prev, [active.id]: true }))}
                        className="cursor-pointer rounded-lg bg-[var(--ink-primary)] px-3 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-black"
                      >
                        {t("inboxApprove")} ⌘↵
                      </button>
                    </>
                  ) : (
                    <span className="flex items-center gap-1.5 font-semibold text-[var(--status-ok)]">
                      <CheckCircle2 className="h-4 w-4" />
                      Workflow completed · {active.channel} reply sent
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-white px-3 py-2 text-[11px] text-[var(--ink-muted)]">
                  <span>Send the agent a note...</span>
                  <span className="inline-flex items-center gap-1 rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 font-medium text-[var(--ink-primary)]">
                    <Sparkles className="h-3 w-3 text-[var(--accent-jade)]" />
                    {active.model}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. Channel Pill Strip (Screenshot 4 bottom)                                */
/* -------------------------------------------------------------------------- */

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

/* -------------------------------------------------------------------------- */
/* 3. Playfield 2x2 Hairline Quad Grid (Screenshot 2)                         */
/* -------------------------------------------------------------------------- */

export function PlayfieldQuadGrid() {
  const { t } = useI18n();
  return (
    <section id="how-it-works" className="border-t border-[var(--border-subtle)] bg-white py-16 sm:py-20">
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

/* -------------------------------------------------------------------------- */
/* 4. "Configure once. Every channel follows it." (Screenshot 5 top)          */
/* -------------------------------------------------------------------------- */

export function ExplainOnceShowcase() {
  const { t } = useI18n();
  return (
    <section className="border-t border-[var(--border-subtle)] bg-[#fafaf9] py-16 sm:py-24">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <h2 className="text-center text-3xl font-bold tracking-tight sm:text-4xl">
          {t("explainTitle1")}
          <br />
          {t("explainTitle2")}
        </h2>

        <div className="mt-10 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-white shadow-sm">
          {/* Header bar */}
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[#f4f7f9] px-5 py-3 text-xs">
            <div className="flex items-center gap-2 font-semibold text-[var(--ink-primary)]">
              <span className="flex h-5 w-5 items-center justify-center rounded bg-[var(--accent-jade)] text-[9px] font-bold text-white">
                KF
              </span>
              <span>Yangon Style Shop&apos;s workspace</span>
            </div>
            <span className="font-mono text-[10px] text-[var(--ink-muted)]">
              ADK 2.0 · 4 channels synced
            </span>
          </div>

          <div className="grid divide-y divide-[var(--border-subtle)] md:grid-cols-3 md:divide-x md:divide-y-0">
            {/* Column 1 */}
            <div className="flex flex-col justify-between p-5">
              <div className="space-y-2 text-xs">
                {[
                  { name: "kbzpay-rules.flow", tag: "Threshold" },
                  { name: "yangon-townships.json", tag: "COD Gate" },
                  { name: "burmese-tone.prompt", tag: "Bilingual" },
                  { name: "vip-escalation.rule", tag: "HITL" },
                ].map((item) => (
                  <div
                    key={item.name}
                    className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[#fafaf9] px-3 py-2"
                  >
                    <span className="truncate font-medium text-[var(--ink-primary)]">
                      {item.name}
                    </span>
                    <span className="text-[10px] text-[var(--ink-muted)]">{item.tag}</span>
                  </div>
                ))}
              </div>
              <div className="mt-6">
                <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                  {t("explainCol1Title")}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {t("explainCol1Desc")}
                </p>
              </div>
            </div>

            {/* Column 2 */}
            <div className="flex flex-col justify-between p-5">
              <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[#fafaf9] p-3 text-xs">
                <p className="text-[11px] font-medium text-[var(--ink-muted)]">
                  KBZPay 150,000 MMK slip?
                </p>
                {[
                  { name: "TypeSafe Jev", status: "Routed ✓" },
                  { name: "GPT-6 Luna", status: "Drafted ✓" },
                  { name: "Gemini 3.8 Flash", status: "Ready ✓" },
                ].map((m) => (
                  <div
                    key={m.name}
                    className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-white px-2.5 py-2"
                  >
                    <span className="font-medium text-[var(--ink-primary)]">{m.name}</span>
                    <span className="font-mono text-[10px] font-semibold text-[var(--accent-jade)]">
                      {m.status}
                    </span>
                  </div>
                ))}
              </div>
              <div className="mt-6">
                <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                  {t("explainCol2Title")}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {t("explainCol2Desc")}
                </p>
              </div>
            </div>

            {/* Column 3 */}
            <div className="flex flex-col justify-between p-5">
              <div className="space-y-2.5 rounded-xl border border-[var(--border-subtle)] bg-[#fafaf9] p-3.5 text-xs">
                <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[var(--ink-primary)]">
                  <FileText className="h-3.5 w-3.5 text-[var(--accent-jade)]" />
                  <span>trace · clf_intent</span>
                </div>
                <div className="space-y-1 text-[11px] text-[var(--ink-secondary)]">
                  <p>Route: payment_slip (95.2%)</p>
                  <p>High-value gate: true (≥ 100k)</p>
                  <p>Status: Paused for owner</p>
                </div>
                <div className="rounded-lg border border-[var(--accent-jade-border)] bg-[var(--accent-jade-soft)] px-2.5 py-1.5 font-mono text-[11px] font-semibold text-[var(--accent-jade)]">
                  adk:RequestInput · Safe
                </div>
              </div>
              <div className="mt-6">
                <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                  {t("explainCol3Title")}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {t("explainCol3Desc")}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. "One workspace for each business." + Human/Agent Toggle (Screenshot 5b) */
/* -------------------------------------------------------------------------- */

const WORKSPACE_CARDS = [
  {
    name: "Yangon Style Shop",
    meta: "4 flows · 3 staff",
    accent: "bg-[#0f766e]",
    humanFiles: ["kbzpay-verify.flow", "cod-address.flow", "vip-support.flow"],
    agentMeta: ["Classifier: jev-latest", "Model: openai/gpt-6-luna", "Channels: Messenger, Viber"],
    channels: "Messenger · Viber",
  },
  {
    name: "Mingalar Clinic",
    meta: "2 flows · 2 staff",
    accent: "bg-[#141413]",
    humanFiles: ["dentist-booking.flow", "hours-and-fees.flow", "viber-reminders.flow"],
    agentMeta: ["Classifier: jev-latest", "Model: gemini-3.8-flash", "Channels: Viber, Web Chat"],
    channels: "Viber · Web Chat",
  },
  {
    name: "Shwe Express COD",
    meta: "3 flows · 4 staff",
    accent: "bg-[#b45309]",
    humanFiles: ["township-gate.flow", "parcel-status.flow", "refund-review.flow"],
    agentMeta: ["Classifier: jev-latest", "Model: claude-haiku-5-5", "Channels: Telegram, WhatsApp"],
    channels: "Telegram · WhatsApp",
  },
];

export function MultiWorkspaceShowcase() {
  const { t } = useI18n();
  const [viewMode, setViewMode] = useState<"human" | "agent">("human");

  return (
    <section className="border-t border-[var(--border-subtle)] bg-white py-16 sm:py-24">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <div className="text-center">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            {t("multiWsTitle1")}
            <br />
            {t("multiWsTitle2")}
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-sm text-[var(--ink-secondary)]">
            {t("multiWsSubtitle")}
          </p>

          {/* Segmented toggle */}
          <div className="mt-6 inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-rail)] p-1 text-xs font-medium">
            <button
              type="button"
              onClick={() => setViewMode("human")}
              className={`cursor-pointer rounded-lg px-3.5 py-1.5 transition-colors ${
                viewMode === "human"
                  ? "bg-white text-[var(--ink-primary)] shadow-sm"
                  : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              }`}
            >
              {t("multiWsHumanMode")}
            </button>
            <button
              type="button"
              onClick={() => setViewMode("agent")}
              className={`cursor-pointer rounded-lg px-3.5 py-1.5 transition-colors ${
                viewMode === "agent"
                  ? "bg-white text-[var(--ink-primary)] shadow-sm"
                  : "text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              }`}
            >
              {t("multiWsAgentMode")}
            </button>
          </div>
        </div>

        {/* Framed 3-workspace card container */}
        <div className="mt-8 rounded-2xl border border-[var(--border-subtle)] bg-gradient-to-r from-[#f4f7f9] via-[#fafaf9] to-[#eef6f4] p-3 sm:p-4">
          <div className="grid gap-3 md:grid-cols-3">
            {WORKSPACE_CARDS.map((ws) => (
              <div
                key={ws.name}
                className="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-white p-4 shadow-sm"
              >
                <div>
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`flex h-7 w-7 items-center justify-center rounded-lg text-[10px] font-bold text-white ${ws.accent}`}
                    >
                      {ws.name.slice(0, 2).toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[var(--ink-primary)]">
                        {ws.name}
                      </p>
                      <p className="text-[10px] text-[var(--ink-muted)]">{ws.meta}</p>
                    </div>
                  </div>

                  <div className="mt-3.5 divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)] text-[11px]">
                    {(viewMode === "human" ? ws.humanFiles : ws.agentMeta).map((line) => (
                      <div key={line} className="flex items-center gap-2 py-2 text-[var(--ink-secondary)]">
                        <Workflow className="h-3 w-3 shrink-0 text-[var(--accent-jade)]" />
                        <span className="truncate font-mono text-[11px]">{line}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-[var(--border-subtle)] pt-2.5 text-[10px] text-[var(--ink-muted)]">
                  <span>Connected</span>
                  <span className="font-medium text-[var(--ink-primary)]">{ws.channels}</span>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-2.5 px-1">
            <Link
              href="/register"
              className="text-xs font-medium text-[var(--ink-muted)] transition-colors hover:text-[var(--ink-primary)]"
            >
              + New workspace
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 6. Three Pillars Asymmetric Bento (Screenshot 6 top)                       */
/* -------------------------------------------------------------------------- */

export function ThreePillarsBento() {
  const { locale, t } = useI18n();

  return (
    <section className="border-t border-[var(--border-subtle)] bg-white py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <h2 className="max-w-2xl text-balance text-3xl font-bold tracking-tight sm:text-4xl">
          {t("bentoTitle")}
        </h2>

        <div className="mt-10 grid gap-5 lg:grid-cols-12">
          {/* Tall Left Card — Triage */}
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
            {/* Top Right — Reusable Flows */}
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
                    <span className="flex h-4 w-4 items-center justify-center rounded bg-[var(--bg-subtle)] font-mono text-[10px]">
                      1
                    </span>
                    Classify message with Jev
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="flex h-4 w-4 items-center justify-center rounded bg-[var(--bg-subtle)] font-mono text-[10px]">
                      2
                    </span>
                    Draft bilingual reply (GPT-6 Luna)
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="flex h-4 w-4 items-center justify-center rounded bg-[var(--bg-subtle)] font-mono text-[10px]">
                      3
                    </span>
                    Hold transfers ≥ 100k MMK
                  </li>
                </ol>
              </div>
            </div>

            {/* Bottom Right — Approvals & Audit */}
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

/* -------------------------------------------------------------------------- */
/* 7. "Your agent proposes. You approve." 4-Step Strip (Screenshot 6 bottom)  */
/* -------------------------------------------------------------------------- */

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

/* -------------------------------------------------------------------------- */
/* 8. "Connected in three steps." + Dark Tabbed Webhook Box (Screenshot 7t)   */
/* -------------------------------------------------------------------------- */

const CHANNEL_SNIPPETS: Record<string, { label: string; cmd: string }> = {
  telegram: {
    label: "Telegram",
    cmd: "POST /api/v1/webhooks/telegram/{workspace_id}  -H 'X-Telegram-Bot-Api-Secret-Token: <secret>'",
  },
  viber: {
    label: "Viber",
    cmd: "POST /api/v1/webhooks/viber/{workspace_id}  -H 'X-Viber-Content-Signature: <hmac-sha256>'",
  },
  messenger: {
    label: "Messenger",
    cmd: "POST /api/v1/webhooks/messenger/{workspace_id}  -H 'X-Hub-Signature-256: sha256=<hmac>'",
  },
  whatsapp: {
    label: "WhatsApp",
    cmd: "POST /api/v1/webhooks/whatsapp/{workspace_id}  -H 'X-Hub-Signature-256: sha256=<hmac>'",
  },
};

export function ConnectedThreeSteps() {
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState<keyof typeof CHANNEL_SNIPPETS>("telegram");
  const [copied, setCopied] = useState(false);

  const snippet = CHANNEL_SNIPPETS[activeTab];

  const handleCopy = () => {
    navigator.clipboard.writeText(snippet.cmd);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <section id="channels" className="border-t border-[var(--border-subtle)] bg-white py-16 sm:py-24">
      <div className="mx-auto grid max-w-6xl items-start gap-10 px-4 sm:px-6 lg:grid-cols-12">
        {/* Left numbered 01 / 02 / 03 steps */}
        <div className="lg:col-span-5">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{t("stepsTitle")}</h2>
          <ol className="mt-8 divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)]">
            {[
              { n: "01", title: t("step1Title"), desc: t("step1Desc") },
              { n: "02", title: t("step2Title"), desc: t("step2Desc") },
              { n: "03", title: t("step3Title"), desc: t("step3Desc") },
            ].map((item) => (
              <li key={item.n} className="flex gap-4 py-5">
                <span className="font-mono text-xs font-semibold text-[var(--ink-muted)]">
                  {item.n}
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-[var(--ink-primary)]">{item.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                    {item.desc}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        {/* Right dark command bar + soft sky-jade live bilingual card preview */}
        <div className="space-y-4 lg:col-span-7">
          <div className="overflow-hidden rounded-2xl border border-[#2a2a28] bg-[#141413] text-stone-100 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-2.5">
              <div className="flex flex-wrap gap-1">
                {Object.entries(CHANNEL_SNIPPETS).map(([key, item]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setActiveTab(key as keyof typeof CHANNEL_SNIPPETS)}
                    className={`h-7 cursor-pointer rounded-md px-2.5 text-xs font-medium transition-colors ${
                      activeTab === key
                        ? "bg-white/15 text-white"
                        : "text-stone-400 hover:text-stone-200"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md border border-white/15 px-2.5 text-xs font-medium text-stone-200 hover:bg-white/10"
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
            <div className="overflow-x-auto px-4 py-3.5 font-mono text-xs text-stone-200">
              {snippet.cmd}
            </div>
          </div>

          {/* Soft sky-jade preview frame matching Screenshot 7 */}
          <div className="grid gap-4 rounded-2xl border border-[var(--border-subtle)] bg-gradient-to-br from-[#e7f1f8] via-[#eef6f4] to-[#f4f7f9] p-5 sm:grid-cols-2">
            <div className="rounded-xl border border-white/80 bg-white/95 p-4 text-xs shadow-sm">
              <p className="font-semibold text-[var(--ink-primary)]">Messenger · GPT-6 Luna</p>
              <p className="mt-1.5 text-[11px] text-[var(--ink-muted)]">
                KBZPay 150,000 MMK slip?
              </p>
              <p className="mt-2 font-medium text-[var(--ink-primary)]">
                Held for 1-click owner verification. Order #KF-408 queued.
              </p>
              <span className="mt-3 inline-block rounded bg-[var(--accent-jade-soft)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--accent-jade)]">
                Retail / KBZPay Verify
              </span>
            </div>
            <div className="rounded-xl border border-white/80 bg-white/95 p-4 text-xs shadow-sm sm:mt-6">
              <p className="font-semibold text-[var(--ink-primary)]">Viber · Gemini 3.8 Flash</p>
              <p className="mt-1.5 text-[11px] text-[var(--ink-muted)]">
                မနက်ဖြန် ၁၀ နာရီ ရက်ချိန်းရမလား?
              </p>
              <p className="mt-2 font-medium text-[var(--ink-primary)]">
                ရပါတယ်ခင်ဗျာ — နံနက် ၁၀:၀၀ နာရီအတွက် မှတ်သားပေးပြီးပါပြီ။
              </p>
              <span className="mt-3 inline-block rounded bg-[var(--accent-jade-soft)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--accent-jade)]">
                Clinic / Booking Desk
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
            <span className="text-[var(--ink-muted)]">{t("stepsFooterNote")}</span>
            <Link
              href="/register"
              className="font-semibold text-[var(--ink-primary)] hover:text-[var(--accent-jade)]"
            >
              {t("stepsFooterCta")}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 9. Live Bot Delivery Split Diagram (Screenshot 7 bottom)                   */
/* -------------------------------------------------------------------------- */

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
                    <p className="text-[11px] text-[var(--ink-muted)]">
                      Messenger · Viber · Telegram
                    </p>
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

/* -------------------------------------------------------------------------- */
/* 10. "You stay in control." 3-Column Trust Bar (Screenshot 8 top)           */
/* -------------------------------------------------------------------------- */

export function ControlTrustBar() {
  const { t } = useI18n();
  return (
    <section className="mx-auto max-w-6xl px-4 pb-8 pt-4 sm:px-6">
      <div className="grid items-center gap-6 rounded-2xl border border-[var(--border-subtle)] bg-[#fafaf9] p-6 lg:grid-cols-12">
        <div className="flex items-center gap-3.5 lg:col-span-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#475569] text-white shadow-sm">
            <Lock className="h-4 w-4" />
          </span>
          <p className="text-sm font-bold leading-snug text-[var(--ink-primary)]">
            {t("controlTitle")}
          </p>
        </div>
        <div className="grid gap-5 sm:grid-cols-3 lg:col-span-9">
          <div>
            <p className="text-xs font-semibold text-[var(--ink-primary)]">
              {t("controlCol1Title")}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
              {t("controlCol1Desc")}
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold text-[var(--ink-primary)]">
              {t("controlCol2Title")}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
              {t("controlCol2Desc")}
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold text-[var(--ink-primary)]">
              {t("controlCol3Title")}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
              {t("controlCol3Desc")}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 11. Pricing Section — Starter $0 + Team $19 (Screenshot 8 bottom)          */
/* -------------------------------------------------------------------------- */

export function PricingSection() {
  const { t } = useI18n();
  return (
    <section id="pricing" className="py-16 sm:py-24">
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <div className="text-center">
          <h2 className="text-3xl font-bold tracking-tight sm:text-5xl">
            {t("pricingTitle1")}
            <br />
            {t("pricingTitle2")}
          </h2>
          <p className="mt-3 text-sm text-[var(--ink-secondary)]">{t("pricingSubtitle")}</p>
        </div>

        <div className="mt-10 grid gap-4 rounded-3xl border border-[var(--border-subtle)] bg-[#f7f7f5] p-3 md:grid-cols-2">
          {/* Starter $0 */}
          <div className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-white p-6">
            <div>
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#475569] text-white">
                  <Users className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold">{t("pricingFreeName")}</p>
                  <p className="text-xs text-[var(--ink-muted)]">{t("pricingFreeSub")}</p>
                </div>
              </div>

              <div className="mt-6 flex items-baseline gap-2">
                <span className="text-4xl font-bold tracking-tight">$0</span>
                <span className="text-xs text-[var(--ink-muted)]">{t("pricingFreeMeta")}</span>
              </div>

              <ul className="mt-6 divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)] bg-[#fafaf9] px-3.5 text-xs text-[var(--ink-secondary)]">
                {[
                  "1 workspace & all 4 Day-1 SME workflows",
                  "Built-in Web Chat + 1 messaging channel",
                  "Zero-key demo mode or bring your own API keys",
                  "1-click Approvals Inbox & run trace log",
                  "Self-hostable with Docker Compose + Postgres 16",
                ].map((feat) => (
                  <li key={feat} className="flex items-center gap-2.5 py-2.5">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--accent-jade)]" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <Link
              href="/register"
              className="mt-6 flex h-11 items-center justify-center rounded-xl border border-[var(--border-strong)] bg-white text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--bg-subtle)]"
            >
              {t("pricingFreeCta")}
            </Link>
          </div>

          {/* Team $19 */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#b9d9eb] bg-gradient-to-b from-[#d8edf9] via-[#eef6f4] to-white p-6">
            <div>
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-jade)] text-white shadow-sm">
                  <KeyRound className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold">{t("pricingTeamName")}</p>
                  <p className="text-xs text-[var(--ink-secondary)]">{t("pricingTeamSub")}</p>
                </div>
              </div>

              <div className="mt-6 flex items-baseline gap-2">
                <span className="text-4xl font-bold tracking-tight">$19</span>
                <span className="text-xs text-[var(--ink-secondary)]">{t("pricingTeamMeta")}</span>
              </div>

              <ul className="mt-6 divide-y divide-[var(--border-subtle)] rounded-xl border border-white/80 bg-white/90 px-3.5 text-xs text-[var(--ink-primary)] shadow-sm">
                {[
                  "Up to 5 staff seats across branches",
                  "All 4 channels: Messenger, Viber, Telegram, WhatsApp",
                  "TypeSafe Jev + multi-model LiteLLM routing",
                  "Auto Telegram & Viber webhook registration",
                  "Encrypted BYOK vault & full audit history",
                ].map((feat) => (
                  <li key={feat} className="flex items-center gap-2.5 py-2.5">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--accent-jade)]" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>

              <p className="mt-4 text-[11px] leading-relaxed text-[var(--ink-secondary)]">
                {t("pricingTeamEnterprise")}{" "}
                <a href="mailto:hello@khitflow.com" className="underline hover:text-[var(--ink-primary)]">
                  Email us
                </a>
              </p>
            </div>

            <Link
              href="/register"
              className="mt-6 flex h-11 items-center justify-center rounded-xl bg-[var(--ink-primary)] text-xs font-semibold text-white transition-colors hover:bg-black"
            >
              {t("pricingTeamCta")}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 12. Grouped 3-Column FAQ Accordion (Screenshots 9 & 10)                    */
/* -------------------------------------------------------------------------- */

export function GroupedFaqSection() {
  const { t } = useI18n();
  const [openKey, setOpenKey] = useState<string | null>("faq1");

  const groups = [
    {
      label: t("faqGroupBasics"),
      items: [
        { key: "faq1", q: t("faq1Q"), a: t("faq1A") },
        { key: "faq5", q: t("faq5Q"), a: t("faq5A") },
      ],
    },
    {
      label: t("faqGroupSetup"),
      items: [
        { key: "faq2", q: t("faq2Q"), a: t("faq2A") },
        { key: "faq6", q: t("faq6Q"), a: t("faq6A") },
      ],
    },
    {
      label: t("faqGroupSafety"),
      items: [
        { key: "faq3", q: t("faq3Q"), a: t("faq3A") },
        { key: "faq4", q: t("faq4Q"), a: t("faq4A") },
      ],
    },
    {
      label: t("faqGroupPlans"),
      items: [{ key: "faq7", q: t("faq7Q"), a: t("faq7A") }],
    },
  ];

  return (
    <section id="faq" className="border-t border-[var(--border-subtle)] bg-white py-16 sm:py-24">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            {t("faqHeadline1")}
            <br />
            {t("faqHeadline2")}
          </h2>
        </div>

        <div className="space-y-8 lg:col-span-8">
          {groups.map((group) => (
            <div
              key={group.label}
              className="grid gap-3 border-t border-[var(--border-subtle)] pt-5 sm:grid-cols-12"
            >
              <p className="text-xs font-medium text-[var(--ink-muted)] sm:col-span-4">
                {group.label}
              </p>
              <div className="divide-y divide-[var(--border-subtle)] sm:col-span-8">
                {group.items.map((item) => {
                  const open = openKey === item.key;
                  return (
                    <div key={item.key}>
                      <button
                        type="button"
                        onClick={() => setOpenKey(open ? null : item.key)}
                        className="flex w-full cursor-pointer items-center justify-between gap-4 py-3.5 text-left text-sm font-semibold text-[var(--ink-primary)]"
                        aria-expanded={open}
                      >
                        <span>{item.q}</span>
                        {open ? (
                          <X className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
                        ) : (
                          <Plus className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
                        )}
                      </button>
                      {open && (
                        <p className="pb-4 text-sm leading-relaxed text-[var(--ink-secondary)]">
                          {item.a}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 13. Playfield Email Hand-Off Closer (Screenshots 2 & 3 bottom)             */
/* -------------------------------------------------------------------------- */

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
    <section className="border-t border-[var(--border-subtle)] bg-gradient-to-b from-white via-[#fafaf9] to-[#eef6f4] py-20 text-center">
      <div className="mx-auto max-w-xl px-4 sm:px-6">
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
        <p className="mt-5 text-xs text-[var(--ink-muted)]">
          KhitFlow © 2026 &nbsp;/&nbsp; hello@khitflow.com
        </p>
      </div>
    </section>
  );
}
