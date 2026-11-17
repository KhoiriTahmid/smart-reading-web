import { AlertTriangle, CheckCircle2, Clock, Unplug } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useRevalidator } from "react-router";
import { Button } from "~/components/ui/button";
import {
  endDeviceSession,
  extendDeviceSession,
  unpairDevice,
} from "~/services/devices.service";
import { useDeviceStore } from "~/stores/device.store";

/** 30 minutes of inactivity before prompting verification */
export const IDLE_SESSION_TIMEOUT_MS = 30 * 60 * 1000;
/** 60-second countdown to respond to the verification modal before auto-ending */
export const VERIFICATION_COUNTDOWN_SEC = 60;
/** Sync activity heartbeat to backend at most once every 5 minutes */
const HEARTBEAT_THROTTLE_MS = 5 * 60 * 1000;

export function IdleSessionWatcher() {
  const { t } = useTranslation();
  const { revalidate } = useRevalidator();
  const pairedSerial = useDeviceStore((s) => s.pairedSerial);
  const deviceState = useDeviceStore((s) => s.state);
  const resetDeviceStore = useDeviceStore((s) => s.reset);

  const [verifying, setVerifying] = useState(false);
  const [countdown, setCountdown] = useState(VERIFICATION_COUNTDOWN_SEC);
  const [autoEndedSerial, setAutoEndedSerial] = useState<string | null>(null);
  const [extending, setExtending] = useState(false);

  const lastActivityRef = useRef<number>(Date.now());
  const lastBackendSyncRef = useRef<number>(Date.now());
  const verifyingRef = useRef<boolean>(false);

  useEffect(() => {
    verifyingRef.current = verifying;
  }, [verifying]);

  // Physical device interaction (changing page or mode on the Pi) also counts as activity
  useEffect(() => {
    if (!verifyingRef.current && deviceState) {
      lastActivityRef.current = Date.now();
    }
  }, [deviceState?.mode, deviceState?.page]);

  const handleAutoEndSession = useCallback(
    async (serial: string) => {
      setVerifying(false);
      setAutoEndedSerial(serial);
      try {
        await endDeviceSession(serial).catch(() => {});
        await unpairDevice().catch(() => {});
      } finally {
        resetDeviceStore();
        await revalidate();
      }
    },
    [resetDeviceStore, revalidate],
  );

  const handleKeepSessionAlive = async () => {
    if (!pairedSerial) return;
    setExtending(true);
    try {
      await extendDeviceSession(pairedSerial).catch(() => {});
      const now = Date.now();
      lastActivityRef.current = now;
      lastBackendSyncRef.current = now;
      setVerifying(false);
      setCountdown(VERIFICATION_COUNTDOWN_SEC);
    } finally {
      setExtending(false);
    }
  };

  // Reset timers whenever a new device is paired
  useEffect(() => {
    if (!pairedSerial) {
      setVerifying(false);
      setCountdown(VERIFICATION_COUNTDOWN_SEC);
      return;
    }

    const now = Date.now();
    lastActivityRef.current = now;
    lastBackendSyncRef.current = now;

    const recordActivity = () => {
      // Do not auto-dismiss once the 30-minute verification modal is already open;
      // require the user to explicitly click "Ya, Lanjutkan Sesi".
      if (verifyingRef.current) return;

      const current = Date.now();
      lastActivityRef.current = current;

      if (current - lastBackendSyncRef.current >= HEARTBEAT_THROTTLE_MS) {
        lastBackendSyncRef.current = current;
        void extendDeviceSession(pairedSerial).catch(() => {});
      }
    };

    const events: (keyof WindowEventMap)[] = [
      "mousedown",
      "keydown",
      "touchstart",
      "scroll",
      "click",
    ];

    for (const ev of events) {
      window.addEventListener(ev, recordActivity, { passive: true });
    }

    const checkInterval = setInterval(() => {
      if (verifyingRef.current) return;
      const idleMs = Date.now() - lastActivityRef.current;
      if (idleMs >= IDLE_SESSION_TIMEOUT_MS) {
        setCountdown(VERIFICATION_COUNTDOWN_SEC);
        setVerifying(true);
      }
    }, 5_000);

    return () => {
      for (const ev of events) {
        window.removeEventListener(ev, recordActivity);
      }
      clearInterval(checkInterval);
    };
  }, [pairedSerial]);

  // Countdown timer while verification modal is open
  useEffect(() => {
    if (!verifying || !pairedSerial) return;

    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          void handleAutoEndSession(pairedSerial);
          return 0;
        }
        return prev - 1;
      });
    }, 1_000);

    return () => clearInterval(timer);
  }, [verifying, pairedSerial, handleAutoEndSession]);

  if (!verifying && !autoEndedSerial) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      {verifying && pairedSerial ? (
        <div className="border-line bg-card flex w-full max-w-md flex-col gap-4 rounded-2xl border p-6 shadow-2xl">
          <div className="flex items-start gap-3">
            <div className="bg-warn/15 text-warn grid size-10 shrink-0 place-items-center rounded-xl">
              <Clock className="size-5" />
            </div>
            <div>
              <h3 className="text-base font-bold">
                {t("dashboard.idleModal.title", {
                  defaultValue: "Verifikasi Sesi Alat Pembaca (30 Menit Pasif)",
                })}
              </h3>
              <p className="text-mute mt-1 text-xs leading-relaxed">
                {t("dashboard.idleModal.desc", {
                  defaultValue: `Tidak ada aktivitas selama 30 menit pada stasiun baca ${pairedSerial}. Apakah Anda masih menggunakan alat ini?`,
                })}
              </p>
            </div>
          </div>

          <div className="bg-soft flex items-center justify-between rounded-xl px-4 py-3 text-xs">
            <span className="text-mute font-medium">
              {t("dashboard.idleModal.autoEndIn", {
                defaultValue: "Sesi otomatis diakhiri dalam:",
              })}
            </span>
            <span className="text-warn font-mono text-sm font-bold">
              {countdown} detik
            </span>
          </div>

          <div className="flex flex-wrap justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="ghost"
              onClick={() => void handleAutoEndSession(pairedSerial)}
            >
              <Unplug className="size-3.5" />
              {t("dashboard.idleModal.endNow", {
                defaultValue: "Akhiri Sesi",
              })}
            </Button>
            <Button
              type="button"
              variant="primary"
              disabled={extending}
              onClick={() => void handleKeepSessionAlive()}
            >
              <CheckCircle2 className="size-3.5" />
              {extending
                ? "Memperpanjang..."
                : t("dashboard.idleModal.keepAlive", {
                    defaultValue: "Ya, Lanjutkan Sesi",
                  })}
            </Button>
          </div>
        </div>
      ) : (
        autoEndedSerial && (
          <div className="border-line bg-card flex w-full max-w-md flex-col gap-4 rounded-2xl border p-6 shadow-2xl">
            <div className="flex items-start gap-3">
              <div className="bg-bad/15 text-bad grid size-10 shrink-0 place-items-center rounded-xl">
                <AlertTriangle className="size-5" />
              </div>
              <div>
                <h3 className="text-base font-bold">
                  {t("dashboard.idleModal.endedTitle", {
                    defaultValue: "Sesi Perangkat Berakhir Otomatis",
                  })}
                </h3>
                <p className="text-mute mt-1 text-xs leading-relaxed">
                  {t("dashboard.idleModal.endedDesc", {
                    defaultValue: `Sesi pada perangkat ${autoEndedSerial} telah diakhiri dan diputuskan secara otomatis karena tidak ada aktivitas selama 30 menit.`,
                  })}
                </p>
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <Button
                type="button"
                variant="primary"
                onClick={() => setAutoEndedSerial(null)}
              >
                {t("dashboard.idleModal.ok", { defaultValue: "Mengerti" })}
              </Button>
            </div>
          </div>
        )
      )}
    </div>
  );
}
