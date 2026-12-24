"use client";

import {
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  GitBranch,
  Globe,
  Menu,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Workflow,
  X,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useI18n } from "../i18n/I18nContext";
import { HeroAgentStage } from "./HeroAgentStage";
import {
  ChannelPillStrip,
  LiveBotDeliveryBand,
  ProposalApprovalStrip,
  ThreePillarsBento,
} from "./LandingVideoSections";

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

const NARRATIVE_STEPS = [
  {
    id: "triage",
    num: "01",
    titleEn: "Triage every chat with TypeSafe Jev",
    titleMy: "TypeSafe Jev ဖြင့် မက်ဆေ့ချ်တိုင်းကို အမြန်ခွဲခြားပါ",
    descEn: "Zero-fluff System-1 probability routing splits orders, payment slips, bookings, and VIP complaints in milliseconds.",
    descMy: "အော်ဒါ၊ ငွေလွှဲစလစ်၊ ရက်ချိန်းနှင့် VIP တိုင်ကြားမှုများကို စက္ကန့်ပိုင်းအတွင်း တိကျစွာ ခွဲခြားပေးသည်။",
    badge: "ClassifierNode · jev-latest",
    rows: [
      { label: "payment_slip", value: "95.2%", bar: 95 },
      { label: "new_order", value: "3.1%", bar: 12 },
      { label: "delivery_status", value: "1.7%", bar: 6 },
    ],
  },
  {
    id: "draft",
    num: "02",
    titleEn: "Draft replies with your choice of latest model",
    titleMy: "နောက်ဆုံးပေါ် AI မော်ဒယ်များဖြင့် သဘာဝကျကျ ဖြေကြားပါ",
    descEn: "Switch seamlessly between OpenAI GPT-6 Luna, Gemini 3.8 Flash, and Claude Haiku 5.5 via LiteLLM — always replying in the customer's language.",
    descMy: "GPT-6 Luna, Gemini 3.8 Flash နှင့် Claude Haiku 5.5 တို့ကို LiteLLM ဖြင့် လွယ်ကူစွာ ပြောင်းသုံးနိုင်သည်။",
    badge: "LiteLLM · openai/gpt-6-luna",
    rows: [
      { label: "Burmese tone match", value: "Active", bar: 100 },
      { label: "Slip amount extract", value: "150,000 MMK", bar: 92 },
      { label: "Safety guardrail", value: "Passed", bar: 100 },
    ],
  },
  {
    id: "approve",
    num: "03",
    titleEn: "Pause high-value payments for 1-click sign-off",
    titleMy: "ငွေပမာဏမြင့်မားသော စလစ်များကို ၁ ချက်တည်း အတည်ပြုပါ",
    descEn: "ADK 2.0 RequestInput freezes the workflow cleanly inside your Approvals Inbox until staff verify the transfer and press Approve ⌘↵.",
    descMy: "ADK 2.0 RequestInput ဖြင့် Inbox တွင် ခေတ္တရပ်ထားပြီး ဝန်ထမ်းမှ Approve နှိပ်မှ ဆက်လက်ပေးပို့သည်။",
    badge: "ADK 2.0 · RequestInput HITL",
    rows: [
      { label: "Threshold rule", value: "≥ 100,000 MMK", bar: 100 },
      { label: "Channel state", value: "Paused safely", bar: 65 },
      { label: "Human resume", value: "Approve ⌘↵", bar: 100 },
    ],
  },
];

const CHANNEL_SNIPPETS: Record<string, { label: string; header: string; path: string; body: string }> = {
  messenger: {
    label: "Messenger",
    header: "X-Hub-Signature-256: sha256=<hmac>",
    path: "POST /api/v1/webhooks/messenger/{workspace_id}",
    body: `{\n  "entry": [{ "messaging": [{ "sender": { "id": "psid_91" },\n    "message": { "text": "KBZPay 150,000 MMK slip" } }] }]\n}`,
  },
  viber: {
    label: "Viber",
    header: "X-Viber-Content-Signature: <hmac-sha256>",
    path: "POST /api/v1/webhooks/viber/{workspace_id}",
    body: `{\n  "event": "message",\n  "sender": { "id": "viber_u8" },\n  "message": { "text": "မနက်ဖြန် ရက်ချိန်းယူချင်ပါတယ်" }\n}`,
  },
  telegram: {
    label: "Telegram",
    header: "X-Telegram-Bot-Api-Secret-Token: <secret>",
    path: "POST /api/v1/webhooks/telegram/{workspace_id}",
    body: `{\n  "message": { "from": { "id": 42 },\n    "text": "Hledan Township, Yangon, 09-791234567" }\n}`,
  },
  whatsapp: {
    label: "WhatsApp",
    header: "X-Hub-Signature-256: sha256=<hmac>",
    path: "POST /api/v1/webhooks/whatsapp/{workspace_id}",
    body: `{\n  "entry": [{ "changes": [{ "value": { "messages": [\n    { "from": "95979...", "text": { "body": "Refund request" } }\n  ] } }] }]\n}`,
  },
};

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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedDemo, setSelectedDemo] = useState<DemoScenario>(DEMO_SCENARIOS[0]);
  const [approvedDemo, setApprovedDemo] = useState(false);
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [activeChannel, setActiveChannel] = useState<keyof typeof CHANNEL_SNIPPETS>("messenger");
  const [copiedSnippet, setCopiedSnippet] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const activeNarrative = NARRATIVE_STEPS[activeStepIdx];
  const snippet = CHANNEL_SNIPPETS[activeChannel];

  const faqs = [
    { q: t("faq1Q"), a: t("faq1A") },
    { q: t("faq2Q"), a: t("faq2A") },
    { q: t("faq3Q"), a: t("faq3A") },
    { q: t("faq4Q"), a: t("faq4A") },
  ];

  const pickDemo = (scenario: DemoScenario) => {
    setSelectedDemo(scenario);
    setApprovedDemo(false);
  };

  const copySnippet = () => {
    navigator.clipboard.writeText(`${snippet.path}\n${snippet.header}\n${snippet.body}`);
    setCopiedSnippet(true);
    setTimeout(() => setCopiedSnippet(false), 1600);
  };

  return (
    <div className="min-h-screen bg-white text-[var(--ink-primary)]">
      {/* Minimal Linear-style sticky top navigation */}
      <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)]/80 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[var(--ink-primary)] text-[11px] font-bold text-white">
              KF
            </span>
            <span className="text-[15px] font-semibold tracking-tight">KhitFlow</span>
          </Link>

          <nav className="hidden items-center gap-7 text-[13px] font-medium text-[var(--ink-secondary)] md:flex">
            <a href="#how-it-works" className="transition-colors hover:text-[var(--ink-primary)]">
              {t("navFeatures")}
            </a>
            <a href="#channels" className="transition-colors hover:text-[var(--ink-primary)]">
              {t("navChannels")}
            </a>
            <a href="#templates" className="transition-colors hover:text-[var(--ink-primary)]">
              {t("navTemplates")}
            </a>
            <a href="#faq" className="transition-colors hover:text-[var(--ink-primary)]">
              {t("navFaq")}
            </a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={toggleLocale}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-white px-3 text-xs font-medium text-[var(--ink-primary)] transition-colors hover:border-[var(--border-strong)]"
              aria-label="Toggle language"
            >
              <Globe className="h-3.5 w-3.5 text-[var(--accent-jade)]" />
              <span>{locale === "en" ? "မြန်မာ" : "EN"}</span>
            </button>
            <Link
              href="/login"
              className="hidden px-2 py-2 text-[13px] font-medium text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink-primary)] sm:inline-block"
            >
              {t("navSignIn")}
            </Link>
            <Link
              href="/register"
              className="hidden items-center rounded-full bg-[var(--ink-primary)] px-4 py-2 text-[13px] font-medium text-white transition-colors hover:bg-black sm:inline-flex"
            >
              {t("navStart")}
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-subtle)] md:hidden"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-[var(--border-subtle)] bg-white px-4 py-4 md:hidden">
            <nav className="flex flex-col gap-1 text-sm font-medium">
              <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-3 py-3 hover:bg-[var(--bg-subtle)]">
                {t("navFeatures")}
              </a>
              <a href="#channels" onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-3 py-3 hover:bg-[var(--bg-subtle)]">
                {t("navChannels")}
              </a>
              <a href="#templates" onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-3 py-3 hover:bg-[var(--bg-subtle)]">
                {t("navTemplates")}
              </a>
              <a href="#faq" onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-3 py-3 hover:bg-[var(--bg-subtle)]">
                {t("navFaq")}
              </a>
              <div className="mt-2 grid grid-cols-2 gap-2 border-t border-[var(--border-subtle)] pt-3">
                <Link
                  href="/login"
                  className="flex h-11 items-center justify-center rounded-full border border-[var(--border-strong)] text-sm font-medium"
                >
                  {t("navSignIn")}
                </Link>
                <Link
                  href="/register"
                  className="flex h-11 items-center justify-center rounded-full bg-[var(--ink-primary)] text-sm font-medium text-white"
                >
                  {t("navStart")}
                </Link>
              </div>
            </nav>
          </div>
        )}
      </header>

      <main>
        {/* Screen 1: Editorial Serif Hero + Animated Reaching Hand & Agent Flock */}
        <section className="mx-auto flex min-h-[min(calc(100vh-64px),820px)] max-w-6xl flex-col items-center justify-center px-4 pb-10 pt-10 text-center sm:px-6 sm:pt-14">
          <div className="hero-enter space-y-4">
            <h1 className="font-editorial text-5xl font-normal leading-[1.04] tracking-[-0.025em] text-[var(--ink-primary)] sm:text-7xl">
              {t("heroTitleLine1")}
              <br />
              {t("heroTitleLine2")}
            </h1>
            <p className="mx-auto max-w-2xl text-balance text-sm text-[var(--ink-secondary)] sm:text-base">
              {t("heroSubtitle")}
            </p>
            <div className="flex flex-col items-center justify-center gap-3 pt-2 sm:flex-row">
              <Link
                href="/register"
                className="inline-flex h-11 w-full items-center justify-center rounded-full bg-[var(--ink-primary)] px-6 text-sm font-medium text-white transition-transform hover:-translate-y-0.5 hover:bg-black sm:w-auto"
              >
                {t("heroPrimaryCta")}
              </Link>
              <a
                href="#live-demo"
                className="inline-flex h-11 w-full items-center justify-center rounded-full border border-[var(--border-strong)] bg-white px-6 text-sm font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--bg-subtle)] sm:w-auto"
              >
                {t("heroSecondaryCta")}
              </a>
            </div>
          </div>

          <div className="mt-4 w-full sm:mt-2">
            <HeroAgentStage />
          </div>

          {/* Narrow editorial manifesto intro (matches screenshot bottom prose rhythm) */}
          <div className="mt-8 max-w-xl space-y-2.5 text-left">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)]">
              {t("manifestoLabel")}
            </p>
            <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
              {t("manifestoBody")}
            </p>
          </div>
        </section>

        {/* Channel pill strip (Notara video inspiration) */}
        <ChannelPillStrip />

        {/* Screen 2: Playfield-inspired Interactive Live Workflow Frame */}
        <section id="live-demo" className="border-t border-[var(--border-subtle)] bg-[var(--bg-rail)] py-16 sm:py-24">
          <div className="mx-auto max-w-5xl px-4 sm:px-6">
            <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{t("liveDemoTitle")}</h2>
                <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">{t("liveDemoHint")}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {DEMO_SCENARIOS.map((sc) => {
                  const active = sc.id === selectedDemo.id;
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => pickDemo(sc)}
                      className={`h-10 cursor-pointer rounded-full border px-4 text-xs font-medium transition-colors ${
                        active
                          ? "border-[var(--ink-primary)] bg-[var(--ink-primary)] text-white"
                          : "border-[var(--border-subtle)] bg-white text-[var(--ink-secondary)] hover:border-[var(--border-strong)]"
                      }`}
                    >
                      {locale === "my" ? sc.chipMy : sc.chipEn}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Simulated Orbit-style 2-column live run frame */}
            <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-rail)] px-5 py-3">
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <Sparkles className="h-4 w-4 text-[var(--accent-jade)]" />
                  <span>{selectedDemo.channel} → KhitFlow Engine</span>
                </div>
                <span className="rounded-full border border-[var(--accent-jade-border)] bg-[var(--accent-jade-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent-jade)]">
                  ADK 2.0 + TypeSafe Jev
                </span>
              </div>

              <div className="grid gap-6 p-5 sm:p-7 md:grid-cols-12">
                <div className="space-y-4 md:col-span-7">
                  <div className="ml-auto max-w-md rounded-2xl bg-[var(--bg-subtle)] px-4 py-3 text-sm font-medium text-[var(--ink-primary)]">
                    “{selectedDemo.customerMsg}”
                  </div>
                  <div className="flex items-center gap-2 text-xs text-[var(--ink-muted)]">
                    <GitBranch className="h-3.5 w-3.5 text-[var(--accent-jade)]" />
                    <span>Jev Classifier routed to</span>
                    <span className="rounded bg-[var(--accent-jade-soft)] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--accent-jade)]">
                      {selectedDemo.jevRoute}
                    </span>
                    <span className="font-mono font-semibold text-[var(--accent-jade)]">
                      {selectedDemo.jevConfidence}
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
                    {approvedDemo
                      ? locale === "my"
                        ? "ဝန်ထမ်းအတည်ပြုပြီး! ဖောက်သည်ထံ အော်ဒါအတည်ပြုချက် ပေးပို့ပြီးပါပြီ။"
                        : "Approved by staff! Bilingual order confirmation sent immediately."
                      : locale === "my"
                        ? selectedDemo.replyMy
                        : selectedDemo.replyEn}
                  </p>
                </div>

                <div className="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-rail)] p-4 md:col-span-5">
                  <div className="space-y-2.5 text-xs">
                    <div className="flex items-center justify-between font-semibold">
                      <span>Execution checks</span>
                      <span className="text-[var(--status-ok)]">3/3 passed</span>
                    </div>
                    <div className="flex items-center gap-2 text-[var(--ink-secondary)]">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[var(--status-ok)]" />
                      <span>Webhook signature verified</span>
                    </div>
                    <div className="flex items-center gap-2 text-[var(--ink-secondary)]">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[var(--status-ok)]" />
                      <span>Jev probability calibrated ({selectedDemo.jevConfidence})</span>
                    </div>
                    <div className="flex items-center gap-2 text-[var(--ink-secondary)]">
                      <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent-jade)]" />
                      <span>Prompt-injection guardrail passed</span>
                    </div>
                  </div>

                  {selectedDemo.needsApproval && !approvedDemo ? (
                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
                      <span className="flex items-center gap-1.5 text-xs font-medium text-[var(--status-warn)]">
                        <span className="h-2 w-2 rounded-full bg-[var(--status-warn)]" />
                        Needs you
                      </span>
                      <button
                        type="button"
                        onClick={() => setApprovedDemo(true)}
                        className="h-9 cursor-pointer rounded-lg bg-[var(--ink-primary)] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-black"
                      >
                        {t("inboxApprove")} ⌘↵
                      </button>
                    </div>
                  ) : (
                    <div className="mt-4 flex items-center gap-2 border-t border-[var(--border-subtle)] pt-3 text-xs font-semibold text-[var(--status-ok)]">
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Workflow completed</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3-Card Asymmetric Bento + 4-Step Approval Strip (video inspiration, jade/slate palette) */}
        <ThreePillarsBento />
        <ProposalApprovalStrip />

        {/* Screen 3: Causa Prima-inspired Interactive Narrative + Hairline Stats */}
        <section id="how-it-works" className="border-t border-[var(--border-subtle)] bg-white py-16 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl space-y-2.5">
              <h2 className="text-3xl font-bold tracking-tight">{t("narrativeTitle")}</h2>
              <p className="text-sm text-[var(--ink-secondary)] sm:text-base">{t("narrativeDesc")}</p>
            </div>

            <div className="mt-10 grid items-start gap-8 lg:grid-cols-12">
              <div className="space-y-2 lg:col-span-6">
                {NARRATIVE_STEPS.map((st, idx) => {
                  const active = idx === activeStepIdx;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setActiveStepIdx(idx)}
                      className={`w-full cursor-pointer rounded-xl border p-5 text-left transition-all ${
                        active
                          ? "border-[var(--ink-primary)] bg-[var(--bg-rail)] opacity-100"
                          : "border-transparent bg-white opacity-55 hover:opacity-85"
                      }`}
                    >
                      <span className="font-mono text-xs font-semibold text-[var(--accent-jade)]">
                        {st.num}
                      </span>
                      <h3 className="mt-1 text-lg font-semibold text-[var(--ink-primary)]">
                        {locale === "my" ? st.titleMy : st.titleEn}
                      </h3>
                      <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
                        {locale === "my" ? st.descMy : st.descEn}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-rail)] p-6 lg:col-span-6">
                <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
                  <span className="font-mono text-xs font-semibold text-[var(--accent-jade)]">
                    {activeNarrative.badge}
                  </span>
                  <span className="signal-pulse h-2 w-2 rounded-full bg-[var(--accent-jade)]" />
                </div>
                <div className="mt-5 space-y-4">
                  {activeNarrative.rows.map((row) => (
                    <div key={row.label} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[var(--ink-primary)]">{row.label}</span>
                        <span className="font-mono font-semibold text-[var(--ink-secondary)]">
                          {row.value}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--border-subtle)]">
                        <div
                          className="h-full rounded-full bg-[var(--accent-jade)] transition-all duration-500"
                          style={{ width: `${row.bar}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-6 grid grid-cols-2 gap-3 border-t border-[var(--border-subtle)] pt-5">
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-white p-3.5">
                    <MessageSquare className="h-4 w-4 text-[var(--accent-jade)]" />
                    <p className="mt-2 text-xs font-semibold">{t("chatCardTitle")}</p>
                  </div>
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-white p-3.5">
                    <Workflow className="h-4 w-4 text-[var(--accent-jade)]" />
                    <p className="mt-2 text-xs font-semibold">{t("canvasCardTitle")}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Clean hairline stat strip */}
            <div className="mt-14 grid grid-cols-2 gap-6 border-t border-[var(--border-subtle)] pt-10 md:grid-cols-4">
              <div>
                <p className="text-3xl font-bold tracking-tight">4</p>
                <p className="mt-1 text-xs text-[var(--ink-secondary)]">{t("statChannels")}</p>
              </div>
              <div>
                <p className="text-3xl font-bold tracking-tight">&lt;1s</p>
                <p className="mt-1 text-xs text-[var(--ink-secondary)]">{t("statTriage")}</p>
              </div>
              <div>
                <p className="text-3xl font-bold tracking-tight">4</p>
                <p className="mt-1 text-xs text-[var(--ink-secondary)]">{t("statFlows")}</p>
              </div>
              <div>
                <p className="text-3xl font-bold tracking-tight">100%</p>
                <p className="mt-1 text-xs text-[var(--ink-secondary)]">{t("statPortable")}</p>
              </div>
            </div>
          </div>
        </section>

        {/* Screen 4: Notara-inspired "Connected in three steps" + Dark Tabbed Webhook Box */}
        <section id="channels" className="border-t border-[var(--border-subtle)] bg-[var(--bg-rail)] py-16 sm:py-24">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-5">
              <div>
                <h2 className="text-3xl font-bold tracking-tight">{t("stepsTitle")}</h2>
                <p className="mt-2 text-sm text-[var(--ink-secondary)]">{t("stepsDesc")}</p>
              </div>
              <ol className="space-y-5">
                {[
                  { n: "1", title: t("step1Title"), desc: t("step1Desc") },
                  { n: "2", title: t("step2Title"), desc: t("step2Desc") },
                  { n: "3", title: t("step3Title"), desc: t("step3Desc") },
                ].map((item) => (
                  <li key={item.n} className="flex gap-3.5">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[var(--border-strong)] bg-white text-xs font-semibold">
                      {item.n}
                    </span>
                    <div>
                      <h3 className="text-sm font-semibold">{item.title}</h3>
                      <p className="mt-0.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                        {item.desc}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <div className="overflow-hidden rounded-2xl border border-[#2a2a28] bg-[#141413] text-stone-100 shadow-sm lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-2.5">
                <div className="flex flex-wrap gap-1">
                  {Object.entries(CHANNEL_SNIPPETS).map(([key, item]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setActiveChannel(key as keyof typeof CHANNEL_SNIPPETS)}
                      className={`h-8 cursor-pointer rounded-md px-3 text-xs font-medium transition-colors ${
                        activeChannel === key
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
                  onClick={copySnippet}
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-white/15 px-2.5 text-xs font-medium text-stone-200 hover:bg-white/10"
                >
                  {copiedSnippet ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedSnippet ? "Copied" : "Copy"}
                </button>
              </div>
              <div className="overflow-x-auto p-5 font-mono text-xs leading-relaxed">
                <p className="text-emerald-400">{snippet.path}</p>
                <p className="mt-1 text-stone-400">{snippet.header}</p>
                <pre className="mt-4 text-stone-200">{snippet.body}</pre>
              </div>
            </div>
          </div>
        </section>

        {/* Live Bot Delivery Split Diagram (video inspiration, jade mist palette) */}
        <LiveBotDeliveryBand />

        {/* Screen 5: 4 Day-1 Showcase Flows + Grouped FAQ Accordion */}
        <section id="templates" className="border-t border-[var(--border-subtle)] bg-white py-16 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl space-y-2.5">
              <h2 className="text-3xl font-bold tracking-tight">{t("sectionTemplatesTitle")}</h2>
              <p className="text-sm text-[var(--ink-secondary)] sm:text-base">
                {t("sectionTemplatesDesc")}
              </p>
            </div>

            <div className="mt-10 grid gap-4 md:grid-cols-2">
              {DAY1_FLOWS.map((flow) => (
                <div
                  key={flow.id}
                  className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-rail)] p-6 transition-colors hover:border-[var(--border-strong)]"
                >
                  <div>
                    <h3 className="text-base font-semibold">{locale === "my" ? flow.my : flow.en}</h3>
                    <p className="mt-2 text-sm text-[var(--ink-secondary)]">
                      {locale === "my" ? flow.summaryMy : flow.summaryEn}
                    </p>
                  </div>
                  <div className="mt-5 flex flex-wrap gap-2">
                    {flow.channels.map((c) => (
                      <span
                        key={c}
                        className="rounded-md border border-[var(--border-subtle)] bg-white px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)]"
                      >
                        {c}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Grouped 3-column FAQ Accordion (video inspiration) */}
            <div id="faq" className="mt-20 grid gap-8 border-t border-[var(--border-subtle)] pt-16 lg:grid-cols-12">
              <div className="lg:col-span-4">
                <h2 className="text-3xl font-bold tracking-tight">{t("faqTitle")}</h2>
              </div>
              <div className="space-y-8 lg:col-span-8">
                {[
                  { group: t("faqGroupBasics"), items: [faqs[0]] },
                  { group: t("faqGroupSetup"), items: [faqs[1]] },
                  { group: t("faqGroupSafety"), items: [faqs[2], faqs[3]] },
                ].map((section) => (
                  <div
                    key={section.group}
                    className="grid gap-3 border-t border-[var(--border-subtle)] pt-5 sm:grid-cols-12"
                  >
                    <p className="text-xs font-medium text-[var(--ink-muted)] sm:col-span-4">
                      {section.group}
                    </p>
                    <div className="divide-y divide-[var(--border-subtle)] sm:col-span-8">
                      {section.items.map((item) => {
                        const idx = faqs.indexOf(item);
                        const open = openFaq === idx;
                        return (
                          <div key={item.q}>
                            <button
                              type="button"
                              onClick={() => setOpenFaq(open ? null : idx)}
                              className="flex w-full cursor-pointer items-center justify-between gap-4 py-3 text-left text-sm font-semibold"
                              aria-expanded={open}
                            >
                              <span>{item.q}</span>
                              <ChevronDown
                                className={`h-4 w-4 shrink-0 text-[var(--ink-muted)] transition-transform ${
                                  open ? "rotate-180" : ""
                                }`}
                              />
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

            {/* Calm Dark Close Band */}
            <div className="mt-20 flex flex-col items-start justify-between gap-6 rounded-2xl bg-[var(--ink-primary)] p-8 text-white sm:flex-row sm:items-center sm:p-10">
              <h2 className="max-w-xl font-editorial text-3xl font-normal tracking-tight">
                {t("footerCtaTitle")}
              </h2>
              <Link
                href="/register"
                className="inline-flex h-11 shrink-0 items-center rounded-full bg-white px-6 text-sm font-semibold text-[var(--ink-primary)] transition-colors hover:bg-stone-100"
              >
                {t("footerCtaBtn")}
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--border-subtle)] bg-white py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid gap-10 md:grid-cols-12">
            <div className="space-y-3 md:col-span-4">
              <Link href="/" className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[var(--ink-primary)] text-[10px] font-bold text-white">
                  KF
                </span>
                <span className="text-sm font-bold">KhitFlow</span>
              </Link>
              <p className="max-w-xs text-xs leading-relaxed text-[var(--ink-muted)]">
                {t("footerTagline")}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-6 text-xs sm:grid-cols-3 md:col-span-8">
              <div className="space-y-2.5">
                <p className="font-semibold text-[var(--ink-primary)]">Product</p>
                <a href="#live-demo" className="block text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]">
                  Live demo
                </a>
                <a href="#how-it-works" className="block text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]">
                  {t("navFeatures")}
                </a>
                <a href="#templates" className="block text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]">
                  {t("navTemplates")}
                </a>
                <a href="#faq" className="block text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]">
                  {t("navFaq")}
                </a>
              </div>
              <div className="space-y-2.5">
                <p className="font-semibold text-[var(--ink-primary)]">{t("navChannels")}</p>
                <a href="#channels" className="block text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]">
                  Messenger
                </a>
                <a href="#channels" className="block text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]">
                  Viber
                </a>
                <a href="#channels" className="block text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]">
                  Telegram
                </a>
                <a href="#channels" className="block text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]">
                  WhatsApp
                </a>
              </div>
              <div className="space-y-2.5">
                <p className="font-semibold text-[var(--ink-primary)]">Workspace</p>
                <Link href="/register" className="block text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]">
                  {t("heroPrimaryCta")}
                </Link>
                <Link href="/login" className="block text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]">
                  {t("navSignIn")}
                </Link>
              </div>
            </div>
          </div>
          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-subtle)] pt-6 text-xs text-[var(--ink-muted)]">
            <span>© 2026 KhitFlow · Yangon, Myanmar</span>
            <span>Powered by Google ADK 2.0, TypeSafe Jev & LiteLLM</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
