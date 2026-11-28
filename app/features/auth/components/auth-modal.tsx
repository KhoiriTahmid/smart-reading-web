import { BookOpen, X } from "lucide-react";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import {
  LoginForm,
  RegisterForm,
} from "~/features/auth/components/auth-forms";

export type AuthModalMode = "login" | "register" | null;

interface AuthModalProps {
  mode: AuthModalMode;
  onModeChange: (mode: AuthModalMode) => void;
}

export function AuthModal({ mode, onModeChange }: AuthModalProps) {
  const { t } = useTranslation();

  useEffect(() => {
    if (!mode) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onModeChange(null);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [mode, onModeChange]);

  if (!mode) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={
        mode === "login" ? t("auth.login.title") : t("auth.register.title")
      }
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onModeChange(null);
      }}
    >
      <div className="border-line bg-card text-ink relative my-auto w-full max-w-[420px] rounded-2xl border p-6 shadow-2xl sm:p-7">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="bg-ink text-bg grid size-7 place-items-center rounded-lg">
              <BookOpen className="size-3.5" aria-hidden="true" />
            </div>
            <span translate="no" className="text-sm font-bold tracking-tight">
              {t("auth.brand.name")}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onModeChange(null)}
            aria-label={t("common.close", { defaultValue: "Close" })}
            className="text-mute hover:bg-soft hover:text-ink grid size-8 cursor-pointer place-items-center rounded-lg transition-colors"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        {mode === "login" ? (
          <LoginForm
            onSwitchToRegister={() => onModeChange("register")}
            onSuccess={() => onModeChange(null)}
          />
        ) : (
          <RegisterForm onSwitchToLogin={() => onModeChange("login")} />
        )}
      </div>
    </div>
  );
}
