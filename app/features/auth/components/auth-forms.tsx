import {
  Loader2,
  LogIn,
  MailCheck,
  RefreshCw,
  UserPlus,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router";
import { Button } from "~/components/ui/button";
import { Field, Input } from "~/components/ui/field";
import { getAuthErrorMessage } from "~/features/auth/auth-error";
import {
  FormError,
  FormSuccess,
  OrDivider,
} from "~/features/auth/components/auth-form-parts";
import { GoogleButton } from "~/features/auth/components/google-button";
import { PasswordInput } from "~/features/auth/components/password-input";
import { CustomApiError } from "~/lib/api-client";
import {
  loginByEmail,
  registerByEmail,
  resendVerificationEmail,
} from "~/services/auth.service";

interface LoginFormProps {
  onSwitchToRegister?: () => void;
  onSuccess?: () => void;
}

export function LoginForm({ onSwitchToRegister, onSuccess }: LoginFormProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [resending, setResending] = useState(false);
  const [resentMessage, setResentMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setResentMessage(null);
    setNeedsVerification(false);
    setBusy(true);

    try {
      await loginByEmail({ email: email.trim(), password });
      onSuccess?.();
      navigate("/dashboard", { replace: true });
    } catch (err) {
      if (err instanceof CustomApiError && err.status === 403) {
        setNeedsVerification(true);
      }

      setError(
        getAuthErrorMessage(err, {
          fallback: t("auth.errors.generic"),
          byStatus: {
            401: t("auth.errors.invalidCredentials"),
            403: t("auth.errors.emailNotVerified"),
          },
        }),
      );
    } finally {
      setBusy(false);
    }
  };

  const handleResendVerification = async () => {
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setError(t("auth.errors.emailRequired"));
      return;
    }

    setResending(true);
    setResentMessage(null);

    try {
      await resendVerificationEmail(cleanEmail);
      setError(null);
      setNeedsVerification(false);
      setResentMessage(t("auth.login.verificationResent"));
    } catch (err) {
      setError(
        getAuthErrorMessage(err, {
          fallback: t("auth.errors.generic"),
          byStatus: { 404: t("auth.errors.accountNotFound") },
        }),
      );
    } finally {
      setResending(false);
    }
  };

  return (
    <div>
      <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
        {t("auth.login.title")}
      </h2>
      <p className="text-mute mt-1 text-sm">{t("auth.login.subtitle")}</p>

      <div className="mt-5 flex flex-col gap-3.5">
        <GoogleButton label={t("auth.googleContinue")} />
        <OrDivider label={t("auth.or")} />
        {error && <FormError message={error} />}
        {resentMessage && <FormSuccess message={resentMessage} />}

        {needsVerification && (
          <Button
            type="button"
            variant="ghost"
            className="h-9 w-full text-xs font-semibold"
            onClick={handleResendVerification}
            disabled={resending}
          >
            {resending ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <RefreshCw className="size-3.5" />
            )}
            {resending
              ? t("auth.login.resendingVerification")
              : t("auth.login.resendVerification")}
          </Button>
        )}

        <form onSubmit={submit} className="flex flex-col gap-3.5">
          <Field label={t("auth.email")}>
            <Input
              type="email"
              name="email"
              autoComplete="email"
              placeholder={t("auth.emailPlaceholder")}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              autoFocus
              disabled={busy}
            />
          </Field>

          <div className="flex flex-col gap-1.5">
            <Field label={t("auth.password")}>
              <PasswordInput
                name="password"
                autoComplete="current-password"
                placeholder={t("auth.passwordPlaceholder")}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                disabled={busy}
              />
            </Field>
            <div className="flex justify-end">
              <Link
                to="/forgot-password"
                className="text-acc text-xs font-semibold hover:underline"
              >
                {t("auth.login.forgotPassword")}
              </Link>
            </div>
          </div>

          <Button
            type="submit"
            variant="primary"
            className="mt-1 h-11 w-full"
            disabled={busy}
          >
            {busy ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <LogIn className="size-4" />
            )}
            {busy ? t("auth.login.submitting") : t("auth.login.submit")}
          </Button>
        </form>
      </div>

      <p className="text-mute mt-5 text-center text-sm">
        {t("auth.login.noAccount")}{" "}
        {onSwitchToRegister ? (
          <button
            type="button"
            onClick={onSwitchToRegister}
            className="text-acc cursor-pointer font-semibold hover:underline"
          >
            {t("auth.login.createAccount")}
          </button>
        ) : (
          <Link
            to="/register"
            className="text-acc font-semibold hover:underline"
          >
            {t("auth.login.createAccount")}
          </Link>
        )}
      </p>
    </div>
  );
}

interface RegisterFormProps {
  onSwitchToLogin?: () => void;
}

export function RegisterForm({ onSwitchToLogin }: RegisterFormProps) {
  const { t } = useTranslation();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const [resentMessage, setResentMessage] = useState<string | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError(t("auth.errors.nameRequired"));
      return;
    }

    if (!email.trim()) {
      setError(t("auth.errors.emailRequired"));
      return;
    }

    if (password.length < 8) {
      setError(t("auth.errors.passwordLength"));
      return;
    }

    if (password !== confirmPassword) {
      setError(t("auth.errors.passwordMismatch"));
      return;
    }

    setBusy(true);

    try {
      const cleanEmail = email.trim();
      await registerByEmail({
        name: name.trim(),
        email: cleanEmail,
        password,
      });
      setRegisteredEmail(cleanEmail);
    } catch (err) {
      setError(
        getAuthErrorMessage(err, {
          fallback: t("auth.errors.generic"),
          byStatus: { 409: t("auth.errors.emailTaken") },
        }),
      );
    } finally {
      setBusy(false);
    }
  };

  const handleResend = async () => {
    if (!registeredEmail) return;
    setError(null);
    setResentMessage(null);
    setResending(true);

    try {
      await resendVerificationEmail(registeredEmail);
      setResentMessage(t("auth.register.resentSuccess"));
    } catch (err) {
      setError(
        getAuthErrorMessage(err, {
          fallback: t("auth.errors.generic"),
        }),
      );
    } finally {
      setResending(false);
    }
  };

  if (registeredEmail) {
    return (
      <div className="flex flex-col items-center text-center">
        <div className="bg-accbg text-acc mb-4 flex size-14 items-center justify-center rounded-2xl">
          <MailCheck className="size-7" />
        </div>

        <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
          {t("auth.register.verifyTitle")}
        </h2>
        <p className="text-mute mt-2 text-sm leading-relaxed">
          {t("auth.register.verifyDescription", { email: registeredEmail })}
        </p>

        <div className="mt-5 flex w-full flex-col gap-3 text-left">
          {error && <FormError message={error} />}
          {resentMessage && <FormSuccess message={resentMessage} />}
        </div>

        <div className="border-line bg-soft/60 mt-5 flex w-full flex-col items-center gap-2.5 rounded-xl border p-4">
          <p className="text-mute text-xs">
            {t("auth.register.didNotReceive")}
          </p>
          <Button
            type="button"
            variant="ghost"
            className="h-9 w-full text-xs font-semibold"
            onClick={handleResend}
            disabled={resending}
          >
            {resending ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <RefreshCw className="size-3.5" />
            )}
            {resending
              ? t("auth.register.resending")
              : t("auth.register.resendBtn")}
          </Button>
        </div>

        <p className="text-mute mt-5 text-center text-sm">
          {onSwitchToLogin ? (
            <button
              type="button"
              onClick={onSwitchToLogin}
              className="text-acc cursor-pointer font-semibold hover:underline"
            >
              {t("auth.register.signIn")}
            </button>
          ) : (
            <Link
              to="/login"
              className="text-acc font-semibold hover:underline"
            >
              {t("auth.register.signIn")}
            </Link>
          )}
        </p>
      </div>
    );
  }

  return (
    <div>
      <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
        {t("auth.register.title")}
      </h2>
      <p className="text-mute mt-1 text-sm">{t("auth.register.subtitle")}</p>

      <div className="mt-5 flex flex-col gap-3.5">
        <GoogleButton label={t("auth.googleSignup")} />
        <OrDivider label={t("auth.or")} />
        {error && <FormError message={error} />}

        <form onSubmit={submit} className="flex flex-col gap-3.5">
          <Field label={t("auth.name")}>
            <Input
              type="text"
              name="name"
              autoComplete="name"
              placeholder={t("auth.namePlaceholder")}
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
              maxLength={100}
              autoFocus
              disabled={busy}
            />
          </Field>

          <Field label={t("auth.email")}>
            <Input
              type="email"
              name="email"
              autoComplete="email"
              placeholder={t("auth.emailPlaceholder")}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              disabled={busy}
            />
          </Field>

          <Field label={t("auth.password")}>
            <PasswordInput
              name="password"
              autoComplete="new-password"
              placeholder={t("auth.passwordPlaceholder")}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              minLength={8}
              maxLength={128}
              disabled={busy}
            />
          </Field>

          <Field label={t("auth.confirmPassword")}>
            <PasswordInput
              name="confirmPassword"
              autoComplete="new-password"
              placeholder={t("auth.confirmPasswordPlaceholder")}
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              required
              minLength={8}
              maxLength={128}
              disabled={busy}
            />
          </Field>

          <p className="text-mute -mt-1 text-xs">
            {t("auth.register.passwordHint")}
          </p>

          <Button
            type="submit"
            variant="primary"
            className="mt-1 h-11 w-full"
            disabled={busy}
          >
            {busy ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <UserPlus className="size-4" />
            )}
            {busy ? t("auth.register.submitting") : t("auth.register.submit")}
          </Button>
        </form>
      </div>

      <p className="text-mute mt-5 text-center text-sm">
        {t("auth.register.haveAccount")}{" "}
        {onSwitchToLogin ? (
          <button
            type="button"
            onClick={onSwitchToLogin}
            className="text-acc cursor-pointer font-semibold hover:underline"
          >
            {t("auth.register.signIn")}
          </button>
        ) : (
          <Link to="/login" className="text-acc font-semibold hover:underline">
            {t("auth.register.signIn")}
          </Link>
        )}
      </p>
    </div>
  );
}
