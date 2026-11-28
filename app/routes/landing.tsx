import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Camera,
  Cpu,
  FileUp,
  Globe,
  Headphones,
  LayoutDashboard,
  ScanText,
  Upload,
  Volume2,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { LanguageSwitcher } from "~/components/layout/language-switcher";
import { ThemeToggle } from "~/components/layout/theme-toggle";
import {
  AuthModal,
  type AuthModalMode,
} from "~/features/auth/components/auth-modal";
import { getCurrentUser } from "~/services/auth.service";

export function meta() {
  return [
    { title: "Smart Reading · Assistive Book Reader & Cloud IoT Platform" },
    {
      name: "description",
      content:
        "Smart Reading Device combining Raspberry Pi automation, OCR, neural Text-to-Speech, and direct web document upload for independent reading.",
    },
  ];
}

const whyPoints = [
  { num: "01", key: "p1" },
  { num: "02", key: "p2" },
  { num: "03", key: "p3" },
] as const;

const systemLayers = [
  { key: "hardware", icon: Cpu },
  { key: "pipeline", icon: ScanText },
  { key: "cloud", icon: Globe },
  { key: "directUpload", icon: Upload },
] as const;

const validationItems = [
  { key: "flip", highlight: true },
  { key: "tests", highlight: false },
  { key: "a11y", highlight: true },
  { key: "sus", highlight: false },
] as const;

const deviceFlowSteps = [
  {
    icon: Camera,
    titleKey: "landing.hero.spread.deviceSteps.s1Title",
    descKey: "landing.hero.spread.deviceSteps.s1Desc",
  },
  {
    icon: ScanText,
    titleKey: "landing.hero.spread.deviceSteps.s2Title",
    descKey: "landing.hero.spread.deviceSteps.s2Desc",
  },
  {
    icon: Volume2,
    titleKey: "landing.hero.spread.deviceSteps.s3Title",
    descKey: "landing.hero.spread.deviceSteps.s3Desc",
  },
] as const;

const directUploadSteps = [
  {
    icon: FileUp,
    titleKey: "landing.hero.directUpload.steps.s1Title",
    descKey: "landing.hero.directUpload.steps.s1Desc",
  },
  {
    icon: ScanText,
    titleKey: "landing.hero.directUpload.steps.s2Title",
    descKey: "landing.hero.directUpload.steps.s2Desc",
  },
  {
    icon: Headphones,
    titleKey: "landing.hero.directUpload.steps.s3Title",
    descKey: "landing.hero.directUpload.steps.s3Desc",
  },
] as const;

export default function LandingRoute() {
  const { t } = useTranslation();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<AuthModalMode>(null);

  useEffect(() => {
    let cancelled = false;
    getCurrentUser()
      .then((user) => {
        if (!cancelled && user) setIsAuthenticated(true);
      })
      .catch(() => {
        // Public visitor
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="bg-bg text-ink min-h-dvh">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-xl focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-bg focus:shadow-lg"
      >
        {t("landing.skipToContent")}
      </a>

      {/* Minimal Editorial Navigation */}
      <header className="bg-bg/90 border-line sticky top-0 z-30 border-b backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3.5 md:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="bg-ink text-bg grid size-8 shrink-0 place-items-center rounded-lg">
              <BookOpen className="size-4" aria-hidden="true" />
            </div>
            <span
              translate="no"
              className="text-[15px] font-bold tracking-tight"
            >
              Smart Reading
            </span>
          </Link>

          <nav
            aria-label="Primary"
            className="hidden items-center gap-7 text-sm font-medium md:flex"
          >
            <a href="#why" className="text-mute hover:text-ink transition-colors">
              {t("landing.nav.why")}
            </a>
            <a
              href="#system"
              className="text-mute hover:text-ink transition-colors"
            >
              {t("landing.nav.system")}
            </a>
            <a
              href="#results"
              className="text-mute hover:text-ink transition-colors"
            >
              {t("landing.nav.results")}
            </a>
            <Link
              to="/about"
              className="text-mute hover:text-ink transition-colors"
            >
              {t("landing.nav.about")}
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <ThemeToggle />
            {isAuthenticated ? (
              <Link
                to="/dashboard"
                className="bg-ink text-bg inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-opacity hover:opacity-90 sm:text-sm"
              >
                <LayoutDashboard className="size-3.5" aria-hidden="true" />
                <span>{t("landing.nav.openDashboard")}</span>
              </Link>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setAuthModalMode("login")}
                  className="text-mute hover:text-ink hidden cursor-pointer px-2.5 py-2 text-sm font-semibold transition-colors sm:inline-flex"
                >
                  {t("landing.nav.signIn")}
                </button>
                <button
                  type="button"
                  onClick={() => setAuthModalMode("register")}
                  className="bg-ink text-bg inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-opacity hover:opacity-90 sm:text-sm"
                >
                  <span>{t("landing.nav.getStarted")}</span>
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className="focus:outline-none">
        {/* Editorial Hero */}
        <section className="mx-auto max-w-6xl px-5 pt-8 pb-16 md:px-8 md:pt-12 md:pb-24">
          {/* Publication Colophon Bar */}
          <div className="border-line text-mute flex flex-wrap items-center justify-between gap-2 border-b pb-3 font-mono text-[11px] tracking-wide uppercase">
            <span>{t("landing.hero.colophonLeft")}</span>
            <span className="text-acc font-medium">
              {t("landing.hero.colophonRight")}
            </span>
          </div>

          <div className="mt-10 grid items-end gap-8 lg:mt-14 lg:grid-cols-[1.25fr_0.75fr]">
            <h1 className="text-4xl leading-[1.06] font-bold tracking-[-0.03em] sm:text-6xl">
              {t("landing.hero.title")}
            </h1>

            <div className="lg:pb-1">
              <p className="text-mute text-sm leading-relaxed sm:text-base">
                {t("landing.hero.subtitle")}
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                {isAuthenticated ? (
                  <Link
                    to="/dashboard"
                    className="bg-ink text-bg inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition-opacity hover:opacity-90"
                  >
                    <LayoutDashboard className="size-4" aria-hidden="true" />
                    <span>{t("landing.hero.dashboardCta")}</span>
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setAuthModalMode("register")}
                      className="bg-ink text-bg inline-flex cursor-pointer items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition-opacity hover:opacity-90"
                    >
                      <span>{t("landing.hero.primaryCta")}</span>
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setAuthModalMode("login")}
                      className="border-line bg-card text-ink hover:bg-soft inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-5 py-3 text-sm font-semibold transition-colors"
                    >
                      <span>{t("landing.hero.secondaryCta")}</span>
                      <ArrowUpRight className="size-4" aria-hidden="true" />
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Primary Workflow: Physical Smart Reading Device + Device OCR & TTS Flow */}
          <div className="border-line bg-card mt-12 overflow-hidden rounded-2xl border shadow-[0_2px_20px_-10px_rgba(18,21,28,0.08)] md:mt-16">
            <div className="divide-line grid divide-y md:grid-cols-2 md:divide-x md:divide-y-0">
              {/* Left Panel: Physical Smart Reading Device Photo */}
              <div className="flex flex-col justify-between p-6 sm:p-8">
                <div>
                  <div className="text-mute flex items-center justify-between gap-2 font-mono text-[11px] uppercase">
                    <span>{t("landing.hero.spread.leftLabel")}</span>
                    <span>{t("landing.hero.spread.leftTag")}</span>
                  </div>

                  <figure className="mt-5">
                    <div className="border-line bg-soft overflow-hidden rounded-xl border">
                      <img
                        src="/images/smart-reading-device.jpg"
                        alt={t("landing.hero.spread.deviceImageAlt")}
                        width={1280}
                        height={720}
                        loading="eager"
                        className="aspect-[16/10] w-full object-cover"
                      />
                    </div>
                    <figcaption className="text-mute mt-3.5 text-sm leading-relaxed">
                      {t("landing.hero.spread.deviceCaption")}
                    </figcaption>
                  </figure>
                </div>

                <div className="border-line text-mute mt-6 flex flex-wrap items-center justify-between gap-2 border-t pt-4 font-mono text-[11px]">
                  <span>{t("landing.hero.spread.hwSpecs")}</span>
                  <span className="text-acc font-semibold">
                    {t("landing.hero.spread.hwBadge")}
                  </span>
                </div>
              </div>

              {/* Right Panel: Device OCR & TTS Workflow */}
              <div className="bg-soft/45 flex flex-col justify-between p-6 sm:p-8">
                <div>
                  <div className="text-mute flex items-center justify-between gap-2 font-mono text-[11px] uppercase">
                    <span>{t("landing.hero.spread.rightLabel")}</span>
                    <span className="text-acc inline-flex items-center gap-1.5 font-medium">
                      <span
                        className="bg-acc size-1.5 rounded-full"
                        aria-hidden="true"
                      />
                      {t("landing.hero.spread.rightTag")}
                    </span>
                  </div>

                  <div className="mt-5">
                    <h2 className="text-lg font-bold tracking-tight sm:text-xl">
                      {t("landing.hero.spread.deviceFlowTitle")}
                    </h2>
                    <p className="text-mute mt-1.5 text-sm leading-relaxed">
                      {t("landing.hero.spread.deviceFlowDesc")}
                    </p>
                  </div>

                  <ul className="mt-5 space-y-3">
                    {deviceFlowSteps.map(({ icon: Icon, titleKey, descKey }) => (
                      <li
                        key={titleKey}
                        className="border-line bg-card flex items-start gap-3 rounded-xl border p-3.5"
                      >
                        <div className="bg-accbg text-acc grid size-8 shrink-0 place-items-center rounded-lg">
                          <Icon className="size-4" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold tracking-tight">
                            {t(titleKey)}
                          </p>
                          <p className="text-mute mt-0.5 text-xs leading-relaxed">
                            {t(descKey)}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="border-line mt-6 flex flex-wrap items-center justify-between gap-3 border-t pt-4 font-mono text-[11px]">
                  <span className="text-mute">
                    {t("landing.hero.spread.deviceFlowMeta")}
                  </span>
                  {isAuthenticated ? (
                    <Link
                      to="/dashboard"
                      className="text-acc inline-flex items-center gap-1 font-semibold hover:underline"
                    >
                      <span>{t("landing.hero.spread.deviceFlowCta")}</span>
                      <ArrowRight className="size-3.5" aria-hidden="true" />
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setAuthModalMode("register")}
                      className="text-acc inline-flex cursor-pointer items-center gap-1 font-semibold hover:underline"
                    >
                      <span>{t("landing.hero.spread.deviceFlowCta")}</span>
                      <ArrowRight className="size-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Alternative Workflow: Direct Web Document Upload (No Device Required) */}
          <div className="border-line bg-card mt-5 rounded-2xl border p-6 shadow-[0_2px_20px_-10px_rgba(18,21,28,0.06)] sm:p-8">
            <div className="text-mute flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] uppercase">
              <span>{t("landing.hero.directUpload.label")}</span>
              <span className="text-acc inline-flex items-center gap-1.5 font-medium">
                <span
                  className="bg-acc size-1.5 rounded-full"
                  aria-hidden="true"
                />
                {t("landing.hero.directUpload.tag")}
              </span>
            </div>

            <div className="mt-4 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
              <div className="max-w-2xl">
                <h2 className="text-lg font-bold tracking-tight sm:text-xl">
                  {t("landing.hero.directUpload.title")}
                </h2>
                <p className="text-mute mt-1.5 text-sm leading-relaxed">
                  {t("landing.hero.directUpload.desc")}
                </p>
              </div>
              {isAuthenticated ? (
                <Link
                  to="/ocr-tts"
                  className="border-line bg-soft/60 text-ink hover:bg-soft inline-flex shrink-0 items-center gap-1.5 self-start rounded-xl border px-4 py-2.5 text-xs font-semibold transition-colors sm:text-sm lg:self-auto"
                >
                  <span>{t("landing.hero.directUpload.cta")}</span>
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => setAuthModalMode("register")}
                  className="border-line bg-soft/60 text-ink hover:bg-soft inline-flex shrink-0 cursor-pointer items-center gap-1.5 self-start rounded-xl border px-4 py-2.5 text-xs font-semibold transition-colors sm:text-sm lg:self-auto"
                >
                  <span>{t("landing.hero.directUpload.cta")}</span>
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            <ul className="mt-6 grid gap-3 md:grid-cols-3">
              {directUploadSteps.map(({ icon: Icon, titleKey, descKey }) => (
                <li
                  key={titleKey}
                  className="border-line bg-bg/60 flex items-start gap-3 rounded-xl border p-4"
                >
                  <div className="bg-accbg text-acc grid size-8 shrink-0 place-items-center rounded-lg">
                    <Icon className="size-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold tracking-tight">
                      {t(titleKey)}
                    </p>
                    <p className="text-mute mt-1 text-xs leading-relaxed">
                      {t(descKey)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Why Section (Concise Editorial Latar Belakang) */}
        <section id="why" className="border-line border-t py-16 md:py-24">
          <div className="mx-auto grid max-w-6xl gap-10 px-5 md:px-8 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
            <div>
              <p className="text-acc font-mono text-xs font-semibold tracking-wider uppercase">
                {t("landing.why.label")}
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
                {t("landing.why.title")}
              </h2>

              <div className="border-line mt-8 border-t pt-6">
                <p className="font-mono text-5xl font-bold tracking-tight tabular-nums sm:text-6xl">
                  {t("landing.why.stat")}
                </p>
                <p className="text-mute mt-2 max-w-xs text-sm leading-relaxed">
                  {t("landing.why.statCaption")}
                </p>
              </div>
            </div>

            <div className="divide-line border-line divide-y border-y">
              {whyPoints.map(({ num, key }) => (
                <div
                  key={key}
                  className="grid gap-2 py-6 sm:grid-cols-[3rem_1fr] sm:gap-4"
                >
                  <span className="text-mute font-mono text-xs font-semibold pt-1">
                    {num}
                  </span>
                  <div>
                    <h3 className="text-base font-bold tracking-tight">
                      {t(`landing.why.points.${key}.title`)}
                    </h3>
                    <p className="text-mute mt-1 text-sm leading-relaxed">
                      {t(`landing.why.points.${key}.desc`)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* System Architecture Spec Bands (from Laporan Akhir.docx) */}
        <section id="system" className="border-line border-t py-16 md:py-24">
          <div className="mx-auto max-w-6xl px-5 md:px-8">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <p className="text-acc font-mono text-xs font-semibold tracking-wider uppercase">
                  {t("landing.system.label")}
                </p>
                <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
                  {t("landing.system.title")}
                </h2>
              </div>
            </div>

            <div className="divide-line border-line mt-10 divide-y border-y">
              {systemLayers.map(({ key, icon: Icon }) => {
                const chips = t(`landing.system.${key}.chips`, {
                  returnObjects: true,
                }) as string[];

                return (
                  <div
                    key={key}
                    className="grid gap-5 py-8 lg:grid-cols-[0.85fr_1.15fr] lg:gap-12"
                  >
                    <div className="flex items-start gap-3.5">
                      <div className="border-line bg-card text-ink grid size-10 shrink-0 place-items-center rounded-xl border">
                        <Icon className="size-[18px]" aria-hidden="true" />
                      </div>
                      <div>
                        <p className="text-mute font-mono text-[11px] uppercase">
                          {t(`landing.system.${key}.tag`)}
                        </p>
                        <h3 className="mt-1 text-lg font-bold tracking-tight">
                          {t(`landing.system.${key}.title`)}
                        </h3>
                      </div>
                    </div>

                    <div>
                      <p className="text-mute text-sm leading-relaxed sm:text-[15px]">
                        {t(`landing.system.${key}.desc`)}
                      </p>
                      <div className="mt-4 flex flex-wrap gap-2">
                        {Array.isArray(chips) &&
                          chips.map((chip) => (
                            <span
                              key={chip}
                              className="border-line bg-card text-ink rounded-lg border px-2.5 py-1 font-mono text-[11px] font-medium"
                            >
                              {chip}
                            </span>
                          ))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Validation Ledger (from Laporan Akhir.docx) */}
        <section id="results" className="border-line border-t py-16 md:py-24">
          <div className="mx-auto max-w-6xl px-5 md:px-8">
            <p className="text-acc font-mono text-xs font-semibold tracking-wider uppercase">
              {t("landing.results.label")}
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
              {t("landing.results.title")}
            </h2>

            <div className="border-line bg-card mt-8 overflow-hidden rounded-2xl border">
              <div className="divide-line grid divide-y sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
                {validationItems.map(({ key, highlight }) => (
                  <div
                    key={key}
                    className="border-line p-6 sm:border-b lg:border-b-0"
                  >
                    <p
                      className={`font-mono text-3xl font-bold tracking-tight tabular-nums sm:text-4xl ${
                        highlight ? "text-acc" : "text-ink"
                      }`}
                    >
                      {t(`landing.results.items.${key}.value`)}
                    </p>
                    <p className="mt-2 text-sm font-bold">
                      {t(`landing.results.items.${key}.label`)}
                    </p>
                    <p className="text-mute mt-1 font-mono text-[11px]">
                      {t(`landing.results.items.${key}.note`)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Clean Editorial Closing CTA */}
        <section className="border-line border-t py-16 md:py-20">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-5 md:flex-row md:items-center md:px-8">
            <div className="max-w-xl">
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                {t("landing.cta.title")}
              </h2>
              <p className="text-mute mt-2 text-sm leading-relaxed sm:text-base">
                {t("landing.cta.subtitle")}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {isAuthenticated ? (
                <Link
                  to="/dashboard"
                  className="bg-ink text-bg inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition-opacity hover:opacity-90"
                >
                  <LayoutDashboard className="size-4" aria-hidden="true" />
                  <span>{t("landing.cta.dashboard")}</span>
                </Link>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setAuthModalMode("register")}
                    className="bg-ink text-bg inline-flex cursor-pointer items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition-opacity hover:opacity-90"
                  >
                    <span>{t("landing.cta.primary")}</span>
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuthModalMode("login")}
                    className="border-line bg-card text-ink hover:bg-soft inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-5 py-3 text-sm font-semibold transition-colors"
                  >
                    {t("landing.cta.secondary")}
                  </button>
                </>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-line border-t py-7">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-3 px-5 sm:flex-row sm:items-center md:px-8">
          <div className="flex flex-wrap items-center gap-4">
            <span
              translate="no"
              className="font-mono text-xs font-semibold tracking-wide uppercase"
            >
              {t("landing.footer.title")}
            </span>
            <Link
              to="/about"
              className="text-mute hover:text-ink text-xs font-medium transition-colors"
            >
              {t("landing.nav.about")}
            </Link>
          </div>
          <p className="text-mute text-xs leading-relaxed sm:text-right">
            {t("landing.footer.credit", { year: new Date().getFullYear() })}
          </p>
        </div>
      </footer>

      <AuthModal mode={authModalMode} onModeChange={setAuthModalMode} />
    </div>
  );
}
