"use client";

import { Globe, Menu, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useI18n } from "../i18n/I18nContext";
import { HeroAgentStage } from "./HeroAgentStage";
import {
  ChannelPillStrip,
  ConnectedThreeSteps,
  ControlTrustBar,
  ExplainOnceShowcase,
  GroupedFaqSection,
  HandOffCloser,
  LiveBotDeliveryBand,
  MultiWorkspaceShowcase,
  PlayfieldQuadGrid,
  PlayfieldWorkspaceShowcase,
  PricingSection,
  ProposalApprovalStrip,
  ThreePillarsBento,
} from "./LandingVideoSections";

export function LandingPage() {
  const { locale, toggleLocale, t } = useI18n();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-white text-[var(--ink-primary)]">
      {/* Minimal sticky top navigation */}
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
            <a href="#pricing" className="transition-colors hover:text-[var(--ink-primary)]">
              {t("navPricing")}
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
              <a
                href="#how-it-works"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-3 hover:bg-[var(--bg-subtle)]"
              >
                {t("navFeatures")}
              </a>
              <a
                href="#channels"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-3 hover:bg-[var(--bg-subtle)]"
              >
                {t("navChannels")}
              </a>
              <a
                href="#pricing"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-3 hover:bg-[var(--bg-subtle)]"
              >
                {t("navPricing")}
              </a>
              <a
                href="#faq"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-3 hover:bg-[var(--bg-subtle)]"
              >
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
        {/* Preserved Hero Section UI (Editorial Serif + Reaching Hand & Agent Flock) */}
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

          <div className="mt-8 max-w-xl space-y-2.5 text-left">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)]">
              {t("manifestoLabel")}
            </p>
            <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
              {t("manifestoBody")}
            </p>
          </div>
        </section>

        {/* Screenshot-inspired sections tailored to KhitFlow */}
        <PlayfieldWorkspaceShowcase />
        <ChannelPillStrip />
        <PlayfieldQuadGrid />
        <ExplainOnceShowcase />
        <MultiWorkspaceShowcase />
        <ThreePillarsBento />
        <ProposalApprovalStrip />
        <ConnectedThreeSteps />
        <LiveBotDeliveryBand />
        <ControlTrustBar />
        <PricingSection />
        <GroupedFaqSection />
        <HandOffCloser />
      </main>

      {/* Clean 4-column footer (Screenshot 10 bottom) */}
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
            <div className="grid grid-cols-2 gap-6 text-xs sm:grid-cols-4 md:col-span-8">
              <div className="space-y-2.5">
                <p className="font-semibold text-[var(--ink-primary)]">Product</p>
                <a href="#live-demo" className="block text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]">
                  Live workspace
                </a>
                <a href="#how-it-works" className="block text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]">
                  {t("navFeatures")}
                </a>
                <a href="#pricing" className="block text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]">
                  {t("navPricing")}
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
                <p className="font-semibold text-[var(--ink-primary)]">Workflows</p>
                <Link href="/register" className="block text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]">
                  KBZPay Verify
                </Link>
                <Link href="/register" className="block text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]">
                  VIP Support
                </Link>
                <Link href="/register" className="block text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]">
                  Clinic Booking
                </Link>
                <Link href="/register" className="block text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]">
                  COD Address Gate
                </Link>
              </div>
              <div className="space-y-2.5">
                <p className="font-semibold text-[var(--ink-primary)]">Company</p>
                <Link href="/register" className="block text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]">
                  {t("navStart")}
                </Link>
                <Link href="/login" className="block text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]">
                  {t("navSignIn")}
                </Link>
                <a href="mailto:hello@khitflow.com" className="block text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]">
                  Contact
                </a>
              </div>
            </div>
          </div>
          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-subtle)] pt-6 text-xs text-[var(--ink-muted)]">
            <span>© 2026 KhitFlow · Yangon, Myanmar</span>
            <span>Powered by Google ADK 2.0, TypeSafe Jev &amp; LiteLLM</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
