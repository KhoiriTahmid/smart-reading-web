import {
  Accessibility,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Code2,
  FlaskConical,
  GraduationCap,
  Laptop,
  LayoutDashboard,
  Mail,
  UserCheck,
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
    { title: "About Us · Smart Reading" },
    {
      name: "description",
      content:
        "Learn about Smart Reading's story from an undergraduate thesis, faculty advisors, developer, contact email, and open-source GitHub repositories.",
    },
  ];
}

const valueItems = [
  { key: "v1", icon: Accessibility },
  { key: "v2", icon: Laptop },
  { key: "v3", icon: FlaskConical },
] as const;

const lecturerMembers = ["nenny", "nashrul", "luh"] as const;

const githubRepos = [
  {
    key: "web",
    name: "smart-reading-web",
    url: "https://github.com/KhoiriTahmid/smart-reading-web",
  },
  {
    key: "be",
    name: "smart-reading-be",
    url: "https://github.com/KhoiriTahmid/smart-reading-be",
  },
  {
    key: "ocrTts",
    name: "smart-reading-be-ocr-tts",
    url: "https://github.com/KhoiriTahmid/smart-reading-be-ocr-tts",
  },
  {
    key: "device",
    name: "smart-reading-device",
    url: "https://github.com/KhoiriTahmid/smart-reading-device",
  },
] as const;

const DEV_EMAIL = "muhkho2@gmail.com";

export default function AboutRoute() {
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

  const highlights = t("about.ecosystem.highlights", {
    returnObjects: true,
  }) as string[];

  return (
    <div className="bg-bg text-ink min-h-dvh">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-xl focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-bg focus:shadow-lg"
      >
        {t("about.skipToContent")}
      </a>

      {/* Navigation */}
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
            <Link to="/" className="text-mute hover:text-ink transition-colors">
              {t("about.nav.home")}
            </Link>
            <Link
              to="/about"
              aria-current="page"
              className="text-ink font-semibold"
            >
              {t("about.nav.about")}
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
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-5 pt-12 pb-16 md:px-8 md:pt-20 md:pb-24">
          <p className="text-acc font-mono text-xs font-semibold tracking-wider uppercase">
            {t("about.hero.eyebrow")}
          </p>
          <h1 className="mt-3 max-w-4xl text-4xl leading-[1.08] font-bold tracking-[-0.03em] sm:text-6xl">
            {t("about.hero.title")}
          </h1>
          <p className="text-mute mt-6 max-w-2xl text-base leading-relaxed sm:text-lg">
            {t("about.hero.subtitle")}
          </p>
        </section>

        {/* Mission & Background */}
        <section className="border-line border-t py-16 md:py-24">
          <div className="mx-auto grid max-w-6xl gap-8 px-5 md:px-8 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
            <div>
              <p className="text-acc font-mono text-xs font-semibold tracking-wider uppercase">
                {t("about.mission.label")}
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
                {t("about.mission.title")}
              </h2>
            </div>

            <div className="text-mute space-y-5 text-sm leading-relaxed sm:text-base">
              <p>{t("about.mission.p1")}</p>
              <p>{t("about.mission.p2")}</p>
            </div>
          </div>
        </section>

        {/* Core Principles */}
        <section className="border-line border-t py-16 md:py-24">
          <div className="mx-auto max-w-6xl px-5 md:px-8">
            <p className="text-acc font-mono text-xs font-semibold tracking-wider uppercase">
              {t("about.values.label")}
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
              {t("about.values.title")}
            </h2>

            <div className="mt-8 grid gap-5 md:grid-cols-3">
              {valueItems.map(({ key, icon: Icon }) => (
                <div
                  key={key}
                  className="border-line bg-card rounded-2xl border p-6"
                >
                  <div className="bg-accbg text-acc grid size-10 place-items-center rounded-xl">
                    <Icon className="size-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 text-base font-bold tracking-tight">
                    {t(`about.values.items.${key}.title`)}
                  </h3>
                  <p className="text-mute mt-2 text-sm leading-relaxed">
                    {t(`about.values.items.${key}.desc`)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Ecosystem & Device Visual */}
        <section className="border-line border-t py-16 md:py-24">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 md:px-8 lg:grid-cols-2 lg:gap-14">
            <div className="border-line bg-card overflow-hidden rounded-2xl border p-3">
              <img
                src="/images/smart-reading-device.jpg"
                alt={t("landing.hero.spread.deviceImageAlt")}
                width={1280}
                height={720}
                className="aspect-[16/10] w-full rounded-xl object-cover"
              />
            </div>

            <div>
              <p className="text-acc font-mono text-xs font-semibold tracking-wider uppercase">
                {t("about.ecosystem.label")}
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
                {t("about.ecosystem.title")}
              </h2>
              <p className="text-mute mt-4 text-sm leading-relaxed sm:text-base">
                {t("about.ecosystem.desc")}
              </p>

              <ul className="mt-6 space-y-3">
                {Array.isArray(highlights) &&
                  highlights.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-sm leading-relaxed"
                    >
                      <CheckCircle2
                        className="text-acc mt-0.5 size-4 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Team & Advisors */}
        <section className="border-line border-t py-16 md:py-24">
          <div className="mx-auto max-w-6xl px-5 md:px-8">
            <p className="text-acc font-mono text-xs font-semibold tracking-wider uppercase">
              {t("about.team.label")}
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
              {t("about.team.title")}
            </h2>
            <p className="text-mute mt-3 max-w-2xl text-sm leading-relaxed sm:text-base">
              {t("about.team.desc")}
            </p>

            {/* Faculty Advisors & Research Contributors */}
            <div className="mt-10">
              <p className="text-mute font-mono text-[11px] font-semibold tracking-wider uppercase">
                {t("about.team.lecturersLabel")}
              </p>
              <div className="mt-4 grid gap-4 md:grid-cols-3">
                {lecturerMembers.map((key) => (
                  <div
                    key={key}
                    className="border-line bg-card rounded-2xl border p-5"
                  >
                    <div className="bg-soft text-ink grid size-9 place-items-center rounded-xl">
                      <GraduationCap className="size-4" aria-hidden="true" />
                    </div>
                    <h3 className="mt-3.5 text-sm font-bold tracking-tight">
                      {t(`about.team.members.${key}.name`)}
                    </h3>
                    <p className="text-mute mt-1 text-xs leading-relaxed">
                      {t(`about.team.members.${key}.role`)}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Visually Impaired Informant */}
            <div className="mt-8">
              <p className="text-mute font-mono text-[11px] font-semibold tracking-wider uppercase">
                {t("about.team.informantLabel")}
              </p>
              <div className="border-line bg-card mt-4 flex items-start gap-3.5 rounded-2xl border p-6">
                <div className="bg-accbg text-acc grid size-10 shrink-0 place-items-center rounded-xl">
                  <UserCheck className="size-5" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-base font-bold tracking-tight">
                    {t("about.team.members.rayhan.name")}
                  </h3>
                  <p className="text-mute mt-0.5 text-sm font-medium">
                    {t("about.team.members.rayhan.role")}
                  </p>
                  <p className="text-mute mt-2 text-xs leading-relaxed sm:text-sm">
                    {t("about.team.members.rayhan.note")}
                  </p>
                </div>
              </div>
            </div>

            {/* Developer */}
            <div className="mt-8">
              <p className="text-mute font-mono text-[11px] font-semibold tracking-wider uppercase">
                {t("about.team.developerLabel")}
              </p>
              <div className="border-line bg-card mt-4 flex flex-col justify-between gap-4 rounded-2xl border p-6 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3.5">
                  <div className="bg-accbg text-acc grid size-10 shrink-0 place-items-center rounded-xl">
                    <Code2 className="size-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold tracking-tight">
                      {t("about.team.members.khoiri.name")}
                    </h3>
                    <p className="text-mute mt-0.5 text-sm">
                      {t("about.team.members.khoiri.role")}
                    </p>
                  </div>
                </div>
                <a
                  href={`mailto:${DEV_EMAIL}`}
                  className="border-line bg-soft/60 text-ink hover:bg-soft inline-flex shrink-0 items-center gap-2 self-start rounded-xl border px-4 py-2.5 font-mono text-xs font-semibold transition-colors sm:self-auto"
                >
                  <Mail className="size-3.5" aria-hidden="true" />
                  <span>{DEV_EMAIL}</span>
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Contact & GitHub Repositories */}
        <section className="border-line border-t py-16 md:py-24">
          <div className="mx-auto max-w-6xl px-5 md:px-8">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
              <div className="max-w-2xl">
                <p className="text-acc font-mono text-xs font-semibold tracking-wider uppercase">
                  {t("about.contact.label")}
                </p>
                <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
                  {t("about.contact.title")}
                </h2>
                <p className="text-mute mt-3 text-sm leading-relaxed sm:text-base">
                  {t("about.contact.desc")}
                </p>
              </div>

              <a
                href={`mailto:${DEV_EMAIL}`}
                className="bg-ink text-bg inline-flex shrink-0 items-center gap-2 self-start rounded-xl px-5 py-3 text-sm font-semibold transition-opacity hover:opacity-90 lg:self-auto"
              >
                <Mail className="size-4" aria-hidden="true" />
                <span>{t("about.contact.emailAction")}</span>
              </a>
            </div>

            <div className="mt-8">
              <p className="text-mute font-mono text-[11px] font-semibold tracking-wider uppercase">
                {t("about.contact.reposLabel")}
              </p>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {githubRepos.map(({ key, name, url }) => (
                  <a
                    key={key}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="border-line bg-card hover:border-acc/50 group flex items-start justify-between gap-4 rounded-2xl border p-5 transition-colors"
                  >
                    <div className="min-w-0">
                      <p
                        translate="no"
                        className="font-mono text-sm font-bold tracking-tight group-hover:text-acc transition-colors"
                      >
                        KhoiriTahmid/{name}
                      </p>
                      <p className="text-mute mt-1.5 text-xs leading-relaxed sm:text-sm">
                        {t(`about.contact.repos.${key}`)}
                      </p>
                    </div>
                    <ArrowUpRight
                      className="text-mute group-hover:text-acc mt-0.5 size-4 shrink-0 transition-colors"
                      aria-hidden="true"
                    />
                  </a>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Closing CTA */}
        <section className="border-line border-t py-16 md:py-20">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-5 md:flex-row md:items-center md:px-8">
            <div className="max-w-xl">
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                {t("about.cta.title")}
              </h2>
              <p className="text-mute mt-2 text-sm leading-relaxed sm:text-base">
                {t("about.cta.subtitle")}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {isAuthenticated ? (
                <Link
                  to="/dashboard"
                  className="bg-ink text-bg inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition-opacity hover:opacity-90"
                >
                  <LayoutDashboard className="size-4" aria-hidden="true" />
                  <span>{t("about.cta.dashboard")}</span>
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => setAuthModalMode("register")}
                  className="bg-ink text-bg inline-flex cursor-pointer items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition-opacity hover:opacity-90"
                >
                  <span>{t("about.cta.primary")}</span>
                  <ArrowRight className="size-4" aria-hidden="true" />
                </button>
              )}
              <Link
                to="/"
                className="border-line bg-card text-ink hover:bg-soft inline-flex items-center gap-1.5 rounded-xl border px-5 py-3 text-sm font-semibold transition-colors"
              >
                <ArrowLeft className="size-4" aria-hidden="true" />
                <span>{t("about.cta.backHome")}</span>
              </Link>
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
              to="/"
              className="text-mute hover:text-ink text-xs font-medium transition-colors"
            >
              {t("about.nav.home")}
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
