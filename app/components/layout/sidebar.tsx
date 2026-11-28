import {
  BookOpen,
  Cpu,
  History,
  LayoutDashboard,
  Loader2,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Radio,
  ShieldCheck,
  Upload,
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

const workspaceItems = [
  { to: "/dashboard", key: "nav.dashboard", icon: LayoutDashboard },
  { to: "/ocr-tts", key: "nav.ocrTts", icon: Upload },
  { to: "/history", key: "nav.history", icon: History },
] as const;

const adminItems = [
  { to: "/devices", key: "nav.devices", icon: Cpu },
  { to: "/users", key: "nav.users", icon: Users },
  { to: "/roles", key: "nav.roles", icon: ShieldCheck },
] as const;

export function Sidebar({ user }: { user: AuthUser }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const resetOcrStore = useOcrTtsStore((s) => s.reset);
  const resetDeviceStore = useDeviceStore((s) => s.reset);
  const deviceStatus = useDeviceStore((s) => s.status);
  const pairedSerial = useDeviceStore((s) => s.pairedSerial);

  const visibleWorkspace = workspaceItems.filter((item) =>
    canAccessRoute(user, item.to),
  );
  const visibleAdmin = adminItems.filter((item) =>
    canAccessRoute(user, item.to),
  );

  const avatar = <UserAvatar name={user.name} picture={user.picture} size="sm" />;
  const isOnline = deviceStatus === "open";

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

  const renderNavItem = ({
    to,
    key,
    icon: Icon,
  }: (typeof workspaceItems)[number] | (typeof adminItems)[number]) => (
    <NavLink
      key={to}
      to={to}
      end={to === "/dashboard"}
      title={t(key)}
      aria-label={t(key)}
      className={({ isActive }) =>
        cn(
          "group flex items-center justify-center gap-2.5 rounded-xl border px-2.5 py-2 text-[13px] font-medium transition-[background-color,border-color,color]",
          !collapsed && "md:justify-start",
          isActive
            ? "border-acc/25 bg-accbg text-acc font-semibold shadow-[0_1px_2px_rgba(16,185,129,0.08)]"
            : "border-transparent text-mute hover:bg-soft hover:text-ink",
        )
      }
    >
      <Icon className="size-4 shrink-0" aria-hidden="true" />
      {!collapsed && <span className="hidden truncate md:block">{t(key)}</span>}
    </NavLink>
  );

  return (
    <aside
      className={cn(
        "border-line bg-card flex w-16 shrink-0 flex-col border-r",
        collapsed ? "md:w-16" : "md:w-56",
      )}
    >
      {/* Compact Brand Header + Minimize Toggle */}
      <div
        className={cn(
          "border-line flex h-14 items-center justify-center gap-2 border-b px-2",
          !collapsed && "md:justify-between md:px-3.5",
        )}
      >
        <div
          className={cn(
            "flex min-w-0 items-center gap-2.5",
            collapsed && "md:hidden",
          )}
        >
          <div className="bg-ink text-bg grid size-8 shrink-0 place-items-center rounded-lg">
            <BookOpen className="size-4" aria-hidden="true" />
          </div>
          {!collapsed && (
            <div className="hidden min-w-0 md:block">
              <p
                translate="no"
                className="truncate text-sm font-bold leading-tight tracking-tight"
              >
                Smart Reading
              </p>
              {user.role?.name && (
                <p className="text-mute truncate font-mono text-[10px] leading-tight uppercase">
                  {user.role.name}
                </p>
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          title={
            collapsed
              ? t("nav.expandSidebar", { defaultValue: "Expand sidebar" })
              : t("nav.minimizeSidebar", { defaultValue: "Minimize sidebar" })
          }
          aria-label={
            collapsed
              ? t("nav.expandSidebar", { defaultValue: "Expand sidebar" })
              : t("nav.minimizeSidebar", { defaultValue: "Minimize sidebar" })
          }
          className="text-mute hover:bg-soft hover:text-ink hidden size-8 shrink-0 cursor-pointer place-items-center rounded-lg transition-colors md:grid"
        >
          {collapsed ? (
            <PanelLeftOpen className="size-4" aria-hidden="true" />
          ) : (
            <PanelLeftClose className="size-4" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Grouped Navigation */}
      <nav
        aria-label={t("nav.label", { defaultValue: "Main navigation" })}
        className={cn(
          "flex flex-1 flex-col gap-4 overflow-y-auto px-2 py-3.5",
          !collapsed && "md:px-3",
        )}
      >
        {visibleWorkspace.length > 0 && (
          <div className="flex flex-col gap-1">
            {!collapsed && (
              <p className="text-mute hidden px-2.5 pb-1 font-mono text-[10px] font-semibold tracking-wider uppercase md:block">
                {t("nav.groups.workspace", { defaultValue: "Workspace" })}
              </p>
            )}
            {visibleWorkspace.map(renderNavItem)}
          </div>
        )}

        {visibleAdmin.length > 0 && (
          <div className="flex flex-col gap-1">
            {!collapsed && (
              <p className="text-mute hidden px-2.5 pb-1 font-mono text-[10px] font-semibold tracking-wider uppercase md:block">
                {t("nav.groups.management", { defaultValue: "Management" })}
              </p>
            )}
            {visibleAdmin.map(renderNavItem)}
          </div>
        )}
      </nav>

      {/* Bottom Status & Compact User Bar */}
      <div
        className={cn(
          "border-line flex flex-col gap-2.5 border-t p-2",
          !collapsed && "md:p-3",
        )}
      >
        {/* Ambient Device Status Pill (Desktop Expanded) */}
        {!collapsed && (
          <div className="border-line/70 bg-soft/60 hidden items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-[11px] md:flex">
            <div className="flex min-w-0 items-center gap-2">
              <span
                className={cn(
                  "size-2 shrink-0 rounded-full",
                  isOnline ? "bg-ok" : "bg-line",
                )}
                aria-hidden="true"
              />
              <span className="text-mute truncate font-medium">
                {pairedSerial || t("controls.offline")}
              </span>
            </div>
            <Radio
              className={cn(
                "size-3.5 shrink-0",
                isOnline ? "text-ok" : "text-mute/60",
              )}
              aria-hidden="true"
            />
          </div>
        )}

        {/* Compact Avatar + Logout (Mobile OR Desktop Collapsed) */}
        <div
          className={cn(
            "flex flex-col items-center gap-1.5",
            !collapsed && "md:hidden",
          )}
        >
          {avatar}
          <button
            type="button"
            onClick={() => void handleLogout()}
            disabled={loggingOut}
            title={t("auth.logout")}
            aria-label={t("auth.logout")}
            className="text-mute hover:bg-soft hover:text-ink flex w-full cursor-pointer items-center justify-center rounded-lg py-1.5 transition-[background-color,color] disabled:opacity-50"
          >
            {loggingOut ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <LogOut className="size-4" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Desktop Expanded User Card */}
        {!collapsed && (
          <div className="bg-soft/60 border-line/70 hidden items-center gap-2 rounded-xl border p-2 md:flex">
            {avatar}
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold leading-tight">
                {user.name}
              </p>
              <p className="text-mute mt-0.5 truncate text-[11px] leading-tight">
                {user.email}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleLogout()}
              disabled={loggingOut}
              title={t("auth.logout")}
              aria-label={t("auth.logout")}
              className="text-mute hover:bg-card hover:text-ink grid size-7 shrink-0 cursor-pointer place-items-center rounded-md transition-[background-color,color] disabled:opacity-50"
            >
              {loggingOut ? (
                <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <LogOut className="size-3.5" aria-hidden="true" />
              )}
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
