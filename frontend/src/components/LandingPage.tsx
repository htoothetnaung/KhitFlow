"use client";

import { useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  GitBranch,
  Globe,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Workflow,
} from "lucide-react";
import { useI18n } from "../i18n/I18nContext";

interface DemoScenario {
  id: string;
  chipEn: string;
  chipMy: string;
  customerMsg: string;
  channel: string;
  jevRoute: string;
  jevConfidence: string;
  needsApproval: boolean;
  replyEn: string;
  replyMy: string;
}

const DEMO_SCENARIOS: DemoScenario[] = [
  {
    id: "kbzpay",
    chipEn: "KBZPay 150,000 MMK Slip",
    chipMy: "KBZPay ၁၅၀,၀၀၀ ကျပ် စလစ်",
    customerMsg: "KBZPay နဲ့ 150,000 MMK ငွေလွှဲစလစ်ပို့လိုက်ပါတယ်",
    channel: "Messenger",
    jevRoute: "payment_slip → high_value (true)",
    jevConfidence: "95.2%",
    needsApproval: true,
    replyEn: "Paused in Approvals Inbox for 1-click staff verification before confirming order.",
    replyMy: "ငွေပမာဏမြင့်မားသဖြင့် ဝန်ထမ်း ၁ ချက်တည်းအတည်ပြုရန် Inbox သို့ ပို့ထားပါသည်။",
  },
  {
    id: "cod",
    chipEn: "Yangon COD Address",
    chipMy: "ရန်ကုန် COD လိပ်စာ",
    customerMsg: "Hledan Township, Yangon, 09-791234567 — COD 2 shirts",
    channel: "Telegram",
    jevRoute: "address_complete (true)",
    jevConfidence: "92.0%",
    needsApproval: false,
    replyEn: "Address verified automatically. Dispatch ticket #KF-2026 created and sent.",
    replyMy: "လိပ်စာပြည့်စုံကြောင်း Jev ဖြင့် စစ်ဆေးပြီး COD တိုကင် #KF-2026 ဖန်တီးပြီးပါပြီ။",
  },
  {
    id: "clinic",
    chipEn: "Clinic Booking",
    chipMy: "ဆေးခန်း ရက်ချိန်း",
    customerMsg: "မနက်ဖြန် နံနက် ၁၀ နာရီ သွားဆရာဝန်နဲ့ ရက်ချိန်းယူချင်ပါတယ်",
    channel: "Viber",
    jevRoute: "book_appointment",
    jevConfidence: "94.1%",
    needsApproval: false,
    replyEn: "Tentatively booked 10:00 AM tomorrow. Bilingual confirmation sent on Viber.",
    replyMy: "မနက်ဖြန် နံနက် ၁၀:၀၀ နာရီအတွက် ရက်ချိန်းမှတ်သားပြီး Viber မှ အတည်ပြုပေးပြီးပါပြီ။",
  },
];

const DAY1_FLOWS = [
  {
    id: "retail",
    en: "Online Shop Order & KBZPay Verification",
    my: "အွန်လိုင်းဆိုင် အော်ဒါနှင့် KBZPay စလစ်စစ်ဆေးခြင်း",
    summaryEn: "Jev Choice triage + Jev Binary high-value gate + 1-click staff approval in Inbox.",
    summaryMy: "Jev ဖြင့် ရည်ရွယ်ချက်ခွဲခြားပြီး ငွေပမာဏမြင့်မားသောစလစ်များကို ဝန်ထမ်းအတည်ပြုချက်ဖြင့် စစ်ဆေးသည်။",
    channels: ["Messenger", "Viber", "Web Chat"],
  },
  {
    id: "support",
    en: "Bilingual Customer Support & VIP Escalation",
    my: "ဖောက်သည်ဝန်ဆောင်မှုနှင့် VIP အမြန်ဖြေရှင်းရေး",
    summaryEn: "Instant answers for routine FAQs; manager sign-off for refunds and VIP complaints.",
    summaryMy: "ပုံမှန်မေးခွန်းများကို ချက်ချင်းဖြေကြားပြီး ငွေပြန်အမ်းမှုများကို မန်နေဂျာအတည်ပြုချက်ယူသည်။",
    channels: ["Telegram", "WhatsApp", "Web Chat"],
  },
  {
    id: "clinic",
    en: "Clinic, Salon & Showroom Appointment Desk",
    my: "ဆေးခန်းနှင့် ဝန်ဆောင်မှု ရက်ချိန်းစီမံခန့်ခွဲခြင်း",
    summaryEn: "Classifies bookings, reschedules, and fees automatically in natural Burmese or English.",
    summaryMy: "ရက်ချိန်းယူခြင်း၊ ပြောင်းလဲခြင်းနှင့် ဝန်ဆောင်ခမေးမြန်းမှုများကို အလိုအလျောက်ဖြေကြားသည်။",
    channels: ["Viber", "Messenger", "Web Chat"],
  },
  {
    id: "logistics",
    en: "Logistics COD & Myanmar Address Gate",
    my: "ပို့ဆောင်ရေး COD နှင့် မြန်မာလိပ်စာစစ်ဆေးခြင်း",
    summaryEn: "Jev Binary gate verifies township, street, and phone completeness before dispatching.",
    summaryMy: "မြို့နယ်၊ လမ်းအမည်နှင့် ဖုန်းနံပါတ်ပြည့်စုံမှုကို Jev Binary ဖြင့် စစ်ဆေးပြီး COD ဖန်တီးသည်။",
    channels: ["Telegram", "Messenger", "Web Chat"],
  },
];

export function LandingPage() {
  const { locale, toggleLocale, t } = useI18n();
  const [selectedDemo, setSelectedDemo] = useState<DemoScenario>(DEMO_SCENARIOS[0]);
  const [approvedDemo, setApprovedDemo] = useState(false);

  const pickDemo = (scenario: DemoScenario) => {
    setSelectedDemo(scenario);
    setApprovedDemo(false);
  };

  return (
    <div className="min-h-screen bg-[var(--bg-ground)] text-[var(--ink-primary)]">
      {/* Navigation */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-ground)]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-jade)] text-sm font-bold text-white">
              KF
            </span>
            <span className="text-lg font-bold tracking-tight">KhitFlow</span>
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-[var(--ink-secondary)] md:flex">
            <a href="#how-it-works" className="transition-colors hover:text-[var(--ink-primary)]">
              {t("navFeatures")}
            </a>
            <a href="#channels" className="transition-colors hover:text-[var(--ink-primary)]">
              {t("navChannels")}
            </a>
            <a href="#templates" className="transition-colors hover:text-[var(--ink-primary)]">
              {t("navTemplates")}
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleLocale}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:border-[var(--border-strong)]"
              aria-label="Toggle language"
            >
              <Globe className="h-3.5 w-3.5 text-[var(--accent-jade)]" />
              {locale === "en" ? "မြန်မာ" : "EN"}
            </button>
            <Link
              href="/login"
              className="hidden rounded-lg px-3 py-2 text-sm font-medium text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink-primary)] sm:inline-block"
            >
              {t("navSignIn")}
            </Link>
            <Link
              href="/register"
              className="rounded-lg bg-[var(--accent-jade)] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-jade-hover)]"
            >
              {t("navStart")}
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Screen 1: Hero + Live Interactive App Frame */}
        <section className="hero-enter mx-auto grid max-w-6xl items-center gap-12 px-6 py-16 lg:min-h-[82vh] lg:grid-cols-12 lg:py-20">
          <div className="space-y-6 lg:col-span-6">
            <p className="text-sm font-medium text-[var(--accent-jade)]">{t("heroFact")}</p>
            <h1 className="max-w-xl text-4xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-5xl">
              {t("heroTitle")}
            </h1>
            <p className="max-w-xl text-base text-[var(--ink-secondary)] sm:text-lg">
              {t("heroSubtitle")}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/register"
                className="inline-flex items-center justify-center rounded-lg bg-[var(--accent-jade)] px-5 py-3 text-sm font-semibold text-white transition-transform hover:-translate-y-0.5 hover:bg-[var(--accent-jade-hover)]"
              >
                {t("heroPrimaryCta")}
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 py-3 text-sm font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--bg-subtle)]"
              >
                {t("heroSecondaryCta")}
              </Link>
            </div>
          </div>

          {/* Live Interactive HTML Product Frame (app-frame) */}
          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-sm">
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ink-primary)]">
                  <Sparkles className="h-4 w-4 text-[var(--accent-jade)]" />
                  {t("liveDemoTitle")}
                </div>
                <span className="rounded-md bg-[var(--accent-jade-soft)] px-2 py-0.5 text-xs font-semibold text-[var(--accent-jade)]">
                  ADK 2.0 + TypeSafe Jev
                </span>
              </div>

              <div className="space-y-4 p-5">
                <p className="text-xs text-[var(--ink-secondary)]">{t("liveDemoHint")}</p>
                <div className="flex flex-wrap gap-2">
                  {DEMO_SCENARIOS.map((sc) => {
                    const active = sc.id === selectedDemo.id;
                    return (
                      <button
                        key={sc.id}
                        type="button"
                        onClick={() => pickDemo(sc)}
                        className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                          active
                            ? "border-[var(--accent-jade)] bg-[var(--accent-jade-soft)] text-[var(--accent-jade)]"
                            : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]"
                        }`}
                      >
                        {locale === "my" ? sc.chipMy : sc.chipEn}
                      </button>
                    );
                  })}
                </div>

                {/* Simulated live execution trace */}
                <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-ground)] p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-xs font-semibold text-[var(--ink-muted)]">
                        {selectedDemo.channel}
                      </span>
                      <p className="mt-0.5 text-sm font-medium text-[var(--ink-primary)]">
                        “{selectedDemo.customerMsg}”
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--accent-jade-border)] bg-[var(--accent-jade-soft)] px-3 py-2 text-xs">
                    <span className="flex items-center gap-1.5 font-semibold text-[var(--accent-jade)]">
                      <GitBranch className="h-3.5 w-3.5" />
                      Jev Classifier: {selectedDemo.jevRoute}
                    </span>
                    <span className="font-mono font-semibold text-[var(--accent-jade)]">
                      {selectedDemo.jevConfidence}
                    </span>
                  </div>

                  <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-sm text-[var(--ink-primary)]">
                    {selectedDemo.needsApproval && !approvedDemo ? (
                      <div className="space-y-3">
                        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--status-warn)]">
                          <ShieldCheck className="h-4 w-4" />
                          {locale === "my"
                            ? "ဝန်ထမ်းအတည်ပြုချက် စောင့်ဆိုင်းနေသည် (ADK RequestInput)"
                            : "Waiting for Staff Approval (ADK RequestInput)"}
                        </div>
                        <p className="text-xs text-[var(--ink-secondary)]">
                          {locale === "my" ? selectedDemo.replyMy : selectedDemo.replyEn}
                        </p>
                        <button
                          type="button"
                          onClick={() => setApprovedDemo(true)}
                          className="cursor-pointer rounded-md bg-[var(--accent-jade)] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[var(--accent-jade-hover)]"
                        >
                          {t("inboxApprove")}
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-ok)]" />
                        <p className="text-xs text-[var(--ink-primary)]">
                          {approvedDemo
                            ? locale === "my"
                              ? "ဝန်ထမ်းအတည်ပြုပြီး! ဖောက်သည်ထံ အော်ဒါအတည်ပြုချက် ပေးပို့ပြီးပါပြီ။"
                              : "Approved by staff! Bilingual order confirmation sent immediately."
                            : locale === "my"
                              ? selectedDemo.replyMy
                              : selectedDemo.replyEn}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Screen 2: Two Ways to Work */}
        <section
          id="how-it-works"
          className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] py-20"
        >
          <div className="mx-auto max-w-6xl px-6">
            <div className="max-w-2xl space-y-3">
              <h2 className="text-3xl font-bold tracking-tight">{t("sectionTwoTitle")}</h2>
              <p className="text-base text-[var(--ink-secondary)]">{t("sectionTwoDesc")}</p>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-2">
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-ground)] p-7">
                <MessageSquare className="h-6 w-6 text-[var(--accent-jade)]" />
                <h3 className="mt-4 text-xl font-semibold">{t("chatCardTitle")}</h3>
                <p className="mt-2 text-sm text-[var(--ink-secondary)]">{t("chatCardDesc")}</p>
              </div>
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-ground)] p-7">
                <Workflow className="h-6 w-6 text-[var(--accent-jade)]" />
                <h3 className="mt-4 text-xl font-semibold">{t("canvasCardTitle")}</h3>
                <p className="mt-2 text-sm text-[var(--ink-secondary)]">{t("canvasCardDesc")}</p>
              </div>
            </div>
          </div>
        </section>

        {/* Screen 3: Myanmar Channels Hub Diagram */}
        <section id="channels" className="border-t border-[var(--border-subtle)] py-20">
          <div className="mx-auto max-w-6xl px-6">
            <div className="max-w-2xl space-y-3">
              <h2 className="text-3xl font-bold tracking-tight">{t("sectionChannelsTitle")}</h2>
              <p className="text-base text-[var(--ink-secondary)]">{t("sectionChannelsDesc")}</p>
            </div>

            <div className="mt-10 grid items-center gap-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 md:grid-cols-3">
              <div className="space-y-2.5">
                {["Facebook Messenger", "Viber Bot", "Telegram Bot", "WhatsApp Cloud API"].map(
                  (ch) => (
                    <div
                      key={ch}
                      className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-ground)] px-4 py-2.5 text-sm font-medium"
                    >
                      <span>{ch}</span>
                      <span className="signal-pulse h-2 w-2 rounded-full bg-[var(--accent-jade)]" />
                    </div>
                  ),
                )}
              </div>

              <div className="flex flex-col items-center justify-center rounded-xl border border-[var(--accent-jade-border)] bg-[var(--accent-jade-soft)] p-6 text-center">
                <span className="text-xs font-semibold text-[var(--accent-jade)]">
                  Google ADK 2.0 + TypeSafe Jev
                </span>
                <p className="mt-1 text-lg font-bold text-[var(--ink-primary)]">KhitFlow Engine</p>
                <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                  HMAC Verified · LiteLLM Multi-Model
                </p>
              </div>

              <div className="space-y-3">
                <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-ground)] p-4">
                  <p className="text-sm font-semibold">Instant Bilingual Replies</p>
                  <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                    Burmese & English responses matched to the customer automatically.
                  </p>
                </div>
                <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-ground)] p-4">
                  <p className="text-sm font-semibold">1-Click Staff Approval Gate</p>
                  <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                    High-value KBZPay/WavePay slips pause safely until staff approve.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Screen 4: 4 Day-1 Showcase Workflows + Clean Footer CTA */}
        <section
          id="templates"
          className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] py-20"
        >
          <div className="mx-auto max-w-6xl px-6">
            <div className="max-w-2xl space-y-3">
              <h2 className="text-3xl font-bold tracking-tight">{t("sectionTemplatesTitle")}</h2>
              <p className="text-base text-[var(--ink-secondary)]">{t("sectionTemplatesDesc")}</p>
            </div>

            <div className="mt-10 grid gap-5 md:grid-cols-2">
              {DAY1_FLOWS.map((flow) => (
                <div
                  key={flow.id}
                  className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-ground)] p-6"
                >
                  <div>
                    <h3 className="text-lg font-semibold">
                      {locale === "my" ? flow.my : flow.en}
                    </h3>
                    <p className="mt-2 text-sm text-[var(--ink-secondary)]">
                      {locale === "my" ? flow.summaryMy : flow.summaryEn}
                    </p>
                  </div>
                  <div className="mt-5 flex flex-wrap gap-2">
                    {flow.channels.map((c) => (
                      <span
                        key={c}
                        className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)]"
                      >
                        {c}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-16 flex flex-col items-start justify-between gap-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--ink-primary)] p-8 text-white sm:flex-row sm:items-center">
              <h2 className="max-w-xl text-2xl font-bold tracking-tight">{t("footerCtaTitle")}</h2>
              <Link
                href="/register"
                className="shrink-0 rounded-lg bg-[var(--accent-jade)] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-jade-hover)]"
              >
                {t("footerCtaBtn")}
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--border-subtle)] py-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 text-xs text-[var(--ink-muted)]">
          <span>© 2026 KhitFlow · Yangon, Myanmar</span>
          <span>Powered by Google ADK 2.0, TypeSafe Jev & LiteLLM</span>
        </div>
      </footer>
    </div>
  );
}
