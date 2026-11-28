import { ArrowLeft, BookOpen } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { LanguageSwitcher } from "~/components/layout/language-switcher";
import { ThemeToggle } from "~/components/layout/theme-toggle";

export function AuthShell({ children }: { children: ReactNode }) {
  const { t } = useTranslation();

  return (
    <div className="bg-bg text-ink flex min-h-dvh flex-col">
      <header className="border-line border-b">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3.5 md:px-8">
          <div className="flex items-center gap-4">
            <Link
              to="/"
              className="inline-flex items-center gap-2.5 transition-opacity hover:opacity-85"
            >
              <div className="bg-ink text-bg grid size-8 shrink-0 place-items-center rounded-lg">
                <BookOpen className="size-4" aria-hidden="true" />
              </div>
              <span
                translate="no"
                className="text-[15px] font-bold tracking-tight"
              >
                {t("auth.brand.name")}
              </span>
            </Link>

            <Link
              to="/"
              className="text-mute hover:text-ink hidden items-center gap-1 text-xs font-medium transition-colors sm:inline-flex"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              <span>{t("about.nav.home")}</span>
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-5 py-10">
        <div className="w-full max-w-[420px]">{children}</div>
      </main>

      <footer className="border-line border-t py-5">
        <div className="text-mute mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 text-xs md:px-8">
          <span>
            {t("auth.hero.footer", { year: new Date().getFullYear() })}
          </span>
          <Link
            to="/about"
            className="hover:text-ink font-medium transition-colors"
          >
            {t("landing.nav.about")}
          </Link>
        </div>
      </footer>
    </div>
  );
}
