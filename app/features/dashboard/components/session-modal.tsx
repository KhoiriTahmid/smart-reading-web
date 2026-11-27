import { Globe, Lock, QrCode, Sliders, Volume2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "~/components/ui/button";
import { Field, Input, Select } from "~/components/ui/field";
import {
  startDeviceSession,
  type SessionMode,
  type StartSessionResult,
} from "~/services/devices.service";
import { useDeviceStore } from "~/stores/device.store";
import type { ReadingHistory, ReadingVisibility } from "~/types/domain";

interface SessionConfigModalProps {
  open: boolean;
  initialSerial?: string;
  recentHistories: ReadingHistory[];
  onClose: () => void;
  onSessionStarted: (
    result: StartSessionResult,
    config: {
      language: "id" | "en";
      speed: number;
      volume: number;
      visibility: ReadingVisibility;
    },
  ) => void;
}

const SPEED_OPTIONS = [
  { label: "0.75x (Lambat)", value: 0.75 },
  { label: "1.0x (Normal)", value: 1.0 },
  { label: "1.25x (Cepat)", value: 1.25 },
  { label: "1.5x (Sangat Cepat)", value: 1.5 },
] as const;

export function SessionConfigModal({
  open,
  initialSerial = "",
  recentHistories,
  onClose,
  onSessionStarted,
}: SessionConfigModalProps) {
  const { t } = useTranslation();
  const storeSpeed = useDeviceStore((s) => s.state?.speed ?? 1.0);
  const storeVolume = useDeviceStore((s) => s.state?.volume ?? 80);

  const [serialNumber, setSerialNumber] = useState(initialSerial);
  const [language, setLanguage] = useState<"id" | "en">("id");
  const [speed, setSpeed] = useState<number>(storeSpeed);
  const [volume, setVolume] = useState<number>(storeVolume);
  const [sessionMode, setSessionMode] = useState<SessionMode>("NEW");
  const [visibility, setVisibility] = useState<ReadingVisibility>("PRIVATE");
  const [sessionTitle, setSessionTitle] = useState("");
  const [readingHistoryId, setReadingHistoryId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setSpeed(storeSpeed);
      setVolume(storeVolume);
    }
  }, [open, storeSpeed, storeVolume]);

  useEffect(() => {
    if (initialSerial) {
      setSerialNumber(initialSerial);
    }
  }, [initialSerial]);

  useEffect(() => {
    if (!readingHistoryId && recentHistories.length > 0) {
      setReadingHistoryId(recentHistories[0].id);
    }
  }, [recentHistories, readingHistoryId]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedSerial = serialNumber.trim();
    if (!trimmedSerial) {
      setError(
        t("dashboard.sessionModal.serialRequired", {
          defaultValue: "Nomor seri alat wajib diisi (contoh: SR-RPI4-001).",
        }),
      );
      return;
    }

    if (sessionMode === "CONTINUE" && !readingHistoryId) {
      setError(
        t("dashboard.sessionModal.historyRequired", {
          defaultValue: "Pilih riwayat bacaan yang ingin dilanjutkan.",
        }),
      );
      return;
    }

    setSubmitting(true);
    try {
      const result = await startDeviceSession({
        serialNumber: trimmedSerial,
        sessionMode,
        sessionTitle:
          sessionMode === "NEW"
            ? sessionTitle.trim() ||
              `Sesi Membaca - ${new Date().toLocaleDateString("id-ID")}`
            : undefined,
        readingHistoryId:
          sessionMode === "CONTINUE" ? readingHistoryId : undefined,
        language,
        speed,
        volume,
        visibility,
      });
      onSessionStarted(result, { language, speed, volume, visibility });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : t("dashboard.sessionModal.failed", {
              defaultValue: "Gagal memulai sesi perangkat.",
            }),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="session-modal-title"
    >
      <div
        className="border-line bg-card flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="border-line flex items-start justify-between gap-3 border-b px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="bg-acc/15 text-acc grid size-9 place-items-center rounded-xl">
              <Sliders className="size-4" aria-hidden="true" />
            </div>
            <div>
              <h2 id="session-modal-title" className="text-base font-bold">
                {t("dashboard.sessionModal.title", {
                  defaultValue: "Pengaturan Perangkat Sebelum Mulai Sesi",
                })}
              </h2>
              <p className="text-mute text-xs">
                {t("dashboard.sessionModal.subtitle", {
                  defaultValue:
                    "Atur bahasa, kecepatan, volume, dan target penyimpanan sesi bacaan.",
                })}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("history.modal.close", { defaultValue: "Tutup" })}
            className="text-mute hover:bg-soft hover:text-ink grid size-8 place-items-center rounded-lg transition-colors"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="flex flex-col gap-4 overflow-y-auto overscroll-contain px-6 py-5"
        >
          {error && (
            <div
              role="alert"
              aria-live="polite"
              className="border-bad/30 bg-badbg text-bad rounded-xl border px-3.5 py-2.5 text-xs font-medium"
            >
              {error}
            </div>
          )}

          <Field
            label={t("dashboard.sessionModal.serialLabel", {
              defaultValue: "Nomor Seri Alat (QR / Stasiun Baca)",
            })}
          >
            <div className="relative">
              <QrCode className="text-mute pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" aria-hidden="true" />
              <Input
                name="serialNumber"
                autoComplete="off"
                spellCheck={false}
                value={serialNumber}
                onChange={(e) => setSerialNumber(e.target.value)}
                placeholder="SR-RPI4-001…"
                className="pl-9 font-mono"
                required
              />
            </div>
          </Field>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field
              label={t("dashboard.sessionModal.languageLabel", {
                defaultValue: "Bahasa Bacaan (OCR & Suara)",
              })}
            >
              <Select
                value={language}
                onChange={(e) => setLanguage(e.target.value as "id" | "en")}
              >
                <option value="id">Bahasa Indonesia (ID)</option>
                <option value="en">English (EN)</option>
              </Select>
            </Field>

            <Field
              label={t("dashboard.sessionModal.speedLabel", {
                defaultValue: "Kecepatan Baca",
              })}
            >
              <Select
                value={String(speed)}
                onChange={(e) => setSpeed(Number(e.target.value))}
              >
                {SPEED_OPTIONS.map((opt) => (
                  <option key={opt.value} value={String(opt.value)}>
                    {opt.label}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <div className="bg-soft rounded-xl p-3.5">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="text-mute inline-flex items-center gap-1.5 font-semibold">
                <Volume2 className="size-3.5" aria-hidden="true" />
                {t("dashboard.sessionModal.volumeLabel", {
                  defaultValue: "Volume Speaker Alat",
                })}
              </span>
              <span className="font-mono font-bold">{volume}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={volume}
              aria-label={t("dashboard.sessionModal.volumeLabel", {
                defaultValue: "Volume Speaker Alat",
              })}
              aria-valuetext={`${volume}%`}
              onChange={(e) => setVolume(Number(e.target.value))}
              className="accent-acc w-full cursor-pointer"
            />
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-mute text-xs font-semibold">
              {t("dashboard.sessionModal.visibilityLabel", {
                defaultValue: "Visibilitas Riwayat Bacaan",
              })}
            </span>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                aria-pressed={visibility === "PRIVATE"}
                onClick={() => setVisibility("PRIVATE")}
                className={`flex items-start gap-2.5 rounded-xl border p-3 text-left text-xs transition-colors ${
                  visibility === "PRIVATE"
                    ? "border-acc bg-acc/10"
                    : "border-line bg-soft/60 hover:bg-soft"
                }`}
              >
                <Lock className="text-acc mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-bold">
                    {t("dashboard.sessionModal.privateTitle", {
                      defaultValue: "Pribadi (Private)",
                    })}
                  </p>
                  <p className="text-mute mt-0.5 text-[11px]">
                    {t("dashboard.sessionModal.privateDesc", {
                      defaultValue: "Hanya saya & Admin yang dapat melihat",
                    })}
                  </p>
                </div>
              </button>
              <button
                type="button"
                aria-pressed={visibility === "PUBLIC"}
                onClick={() => setVisibility("PUBLIC")}
                className={`flex items-start gap-2.5 rounded-xl border p-3 text-left text-xs transition-colors ${
                  visibility === "PUBLIC"
                    ? "border-acc bg-acc/10"
                    : "border-line bg-soft/60 hover:bg-soft"
                }`}
              >
                <Globe className="text-acc mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-bold">
                    {t("dashboard.sessionModal.publicTitle", {
                      defaultValue: "Publik (Public)",
                    })}
                  </p>
                  <p className="text-mute mt-0.5 text-[11px]">
                    {t("dashboard.sessionModal.publicDesc", {
                      defaultValue: "Dapat dilihat semua pengguna",
                    })}
                  </p>
                </div>
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-mute text-xs font-semibold">
              {t("dashboard.sessionModal.sessionTargetLabel", {
                defaultValue: "Masukkan dalam Session (Riwayat Bacaan) Apa?",
              })}
            </span>

            <div className="grid grid-cols-1 gap-2">
              <label
                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-xs transition-colors ${
                  sessionMode === "NEW"
                    ? "border-acc bg-acc/10"
                    : "border-line bg-soft/60 hover:bg-soft"
                }`}
              >
                <input
                  type="radio"
                  name="sessionMode"
                  checked={sessionMode === "NEW"}
                  onChange={() => setSessionMode("NEW")}
                  className="mt-0.5"
                />
                <div className="flex-1">
                  <p className="font-bold">
                    {t("dashboard.sessionModal.modeNew", {
                      defaultValue: "Buat Sesi Baru (Multi-Halaman)",
                    })}
                  </p>
                  <p className="text-mute mt-0.5">
                    {t("dashboard.sessionModal.modeNewDesc", {
                      defaultValue:
                        "Setiap pindaian berikutnya otomatis digabung sebagai halaman berurutan dalam satu buku.",
                    })}
                  </p>
                  {sessionMode === "NEW" && (
                    <div className="mt-2.5">
                      <Input
                        value={sessionTitle}
                        onChange={(e) => setSessionTitle(e.target.value)}
                        placeholder={t(
                          "dashboard.sessionModal.sessionTitlePlaceholder",
                          {
                            defaultValue:
                              "Judul buku / sesi (contoh: Buku Ekonomi Bab 1)",
                          },
                        )}
                      />
                    </div>
                  )}
                </div>
              </label>

              <label
                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-xs transition-colors ${
                  sessionMode === "CONTINUE"
                    ? "border-acc bg-acc/10"
                    : "border-line bg-soft/60 hover:bg-soft"
                }`}
              >
                <input
                  type="radio"
                  name="sessionMode"
                  checked={sessionMode === "CONTINUE"}
                  onChange={() => setSessionMode("CONTINUE")}
                  className="mt-0.5"
                />
                <div className="flex-1">
                  <p className="font-bold">
                    {t("dashboard.sessionModal.modeContinue", {
                      defaultValue: "Masukkan ke Sesi yang Sudah Ada",
                    })}
                  </p>
                  <p className="text-mute mt-0.5">
                    {t("dashboard.sessionModal.modeContinueDesc", {
                      defaultValue:
                        "Tambahkan halaman pindaian baru ke riwayat bacaan sebelumnya.",
                    })}
                  </p>
                  {sessionMode === "CONTINUE" && (
                    <div className="mt-2.5">
                      {recentHistories.length > 0 ? (
                        <Select
                          value={readingHistoryId}
                          onChange={(e) => setReadingHistoryId(e.target.value)}
                        >
                          {recentHistories.map((h) => (
                            <option key={h.id} value={h.id}>
                              {h.title} ({h.pageCount ?? 1} hal)
                            </option>
                          ))}
                        </Select>
                      ) : (
                        <p className="text-bad text-xs">
                          Belum ada riwayat bacaan. Silakan pilih Buat Sesi Baru.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </label>

              <label
                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-xs transition-colors ${
                  sessionMode === "NONE"
                    ? "border-acc bg-acc/10"
                    : "border-line bg-soft/60 hover:bg-soft"
                }`}
              >
                <input
                  type="radio"
                  name="sessionMode"
                  checked={sessionMode === "NONE"}
                  onChange={() => setSessionMode("NONE")}
                  className="mt-0.5"
                />
                <div className="flex-1">
                  <p className="font-bold">
                    {t("dashboard.sessionModal.modeNone", {
                      defaultValue: "Tanpa Sesi (1 Pindaian = 1 Riwayat)",
                    })}
                  </p>
                  <p className="text-mute mt-0.5">
                    {t("dashboard.sessionModal.modeNoneDesc", {
                      defaultValue:
                        "Setiap kali tombol pindai ditekan, hasil disimpan sebagai baris riwayat terpisah.",
                    })}
                  </p>
                </div>
              </label>
            </div>
          </div>

          <div className="border-line flex items-center justify-end gap-2 border-t pt-4">
            <Button type="button" variant="ghost" onClick={onClose}>
              {t("dashboard.sessionModal.cancel", { defaultValue: "Batal" })}
            </Button>
            <Button type="submit" variant="primary" disabled={submitting}>
              {submitting
                ? t("dashboard.sessionModal.starting", {
                    defaultValue: "Memulai...",
                  })
                : t("dashboard.sessionModal.confirm", {
                    defaultValue: "Oke, Buka Dashboard",
                  })}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
