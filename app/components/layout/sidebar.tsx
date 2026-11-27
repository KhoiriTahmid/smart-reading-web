import {
  BookOpen,
  Cpu,
  History,
  LayoutDashboard,
  Loader2,
  LogOut,
  ScanText,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { NavLink, useNavigate } from "react-router";
import { UserAvatar } from "~/components/ui/avatar";
import { cn } from "~/lib/cn";
import { canAccessRoute } from "~/lib/permissions";
import { logout } from "~/services/auth.service";
import { useDeviceStore } from "~/stores/device.store";
import { useOcrTtsStore } from "~/stores/ocr-tts.store";
import type { AuthUser } from "~/types/auth";

const items = [
  { to: "/", key: "nav.dashboard", icon: LayoutDashboard },
  { to: "/ocr-tts", key: "nav.ocrTts", icon: ScanText },
  { to: "/history", key: "nav.history", icon: History },
  { to: "/devices", key: "nav.devices", icon: Cpu },
  { to: "/users", key: "nav.users", icon: Users },
  { to: "/roles", key: "nav.roles", icon: ShieldCheck },
] as const;

export function Sidebar({ user }: { user: AuthUser }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);
  const resetOcrStore = useOcrTtsStore((s) => s.reset);
  const resetDeviceStore = useDeviceStore((s) => s.reset);
  const visibleItems = items.filter((item) => canAccessRoute(user, item.to));

  const avatar = <UserAvatar name={user.name} picture={user.picture} size="sm" />;

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);

    try {
      await logout();
    } catch {
      // The session may already be expired; still return to the login page.
    } finally {
      resetOcrStore();
      resetDeviceStore();
      navigate("/login", { replace: true });
    }
  };

  return (
    <aside className="border-line bg-card flex w-16 shrink-0 flex-col gap-1.5 border-r px-2 py-4 md:w-64 md:px-4 md:py-5">
      <div className="flex items-center justify-center gap-2.5 pb-4 md:h-[72px] md:justify-start md:px-2">
        <div className="bg-ink text-bg grid size-9 shrink-0 place-items-center rounded-xl shadow-xs">
          <BookOpen className="size-[18px]" aria-hidden="true" />
        </div>
        <span
          translate="no"
          className="hidden text-[15px] font-bold tracking-tight md:block"
        >
          Smart Reading
        </span>
      </div>

      <nav
        aria-label={t("nav.label", { defaultValue: "Main navigation" })}
        className="flex flex-col gap-1"
      >
        {visibleItems.map(({ to, key, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            title={t(key)}
            aria-label={t(key)}
            className={({ isActive }) =>
              cn(
                "group flex items-center justify-center gap-3 rounded-xl border px-3 py-2.5 text-sm font-medium transition-[background-color,border-color,color] md:justify-start",
                isActive
                  ? "border-acc/25 bg-accbg text-acc font-semibold shadow-[0_1px_2px_rgba(16,185,129,0.08)]"
                  : "border-transparent text-mute hover:bg-soft hover:text-ink",
              )
            }
          >
            <Icon className="size-[18px] shrink-0" aria-hidden="true" />
            <span className="hidden truncate md:block">{t(key)}</span>
          </NavLink>
        ))}
      </nav>

      <div className="flex-1" />

      <div className="border-line border-t pt-3.5">
        <div className="flex flex-col items-center gap-2 md:hidden">
          {avatar}
        </div>

        <div className="bg-soft/60 border-line/70 hidden items-center gap-2.5 rounded-xl border p-2 md:flex">
          {avatar}
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-semibold leading-tight">
              {user.name}
            </p>
            <p className="text-mute mt-0.5 truncate text-xs leading-tight">
              {user.email}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleLogout()}
            disabled={loggingOut}
            title={t("auth.logout")}
            aria-label={t("auth.logout")}
            className="text-mute hover:bg-card hover:text-ink grid size-8 shrink-0 place-items-center rounded-lg transition-[background-color,color] disabled:opacity-50"
          >
            {loggingOut ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <LogOut className="size-4" aria-hidden="true" />
            )}
          </button>
        </div>

        <button
          type="button"
          onClick={() => void handleLogout()}
          disabled={loggingOut}
          title={t("auth.logout")}
          aria-label={t("auth.logout")}
          className="text-mute hover:bg-soft hover:text-ink mt-2 flex w-full items-center justify-center rounded-lg py-2 transition-[background-color,color] disabled:opacity-50 md:hidden"
        >
          {loggingOut ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <LogOut className="size-4" aria-hidden="true" />
          )}
        </button>
      </div>
    </aside>
  );
}
