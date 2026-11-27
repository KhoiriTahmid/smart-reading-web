import {
  Check,
  Copy,
  Cpu,
  Download,
  ExternalLink,
  KeyRound,
  Plus,
  QrCode,
  Radio,
  RefreshCw,
  X,
} from "lucide-react";
import QRCode from "qrcode";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardHeader } from "~/components/ui/card";
import { ConfirmButton } from "~/components/ui/confirm-button";
import { Input } from "~/components/ui/field";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeadCell,
  TableRow,
} from "~/components/ui/table";
import { DeviceControls } from "~/features/dashboard/components/device-controls";
import { SystemHealth } from "~/features/dashboard/components/system-health";
import { useDashboardData } from "~/features/dashboard/hooks/use-dashboard-data";
import { useDevice } from "~/hooks/use-device-context";
import {
  createDevice,
  deleteDevice,
  getDevices,
  regenerateDeviceApiKey,
  type DeviceRecord,
} from "~/services/devices.service";
import { useDeviceStore } from "~/stores/device.store";

export default function DevicesRoute() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { send } = useDevice();
  const d = useDashboardData();
  const pairedSerial = useDeviceStore((s) => s.pairedSerial);
  const setPairedSerial = useDeviceStore((s) => s.setPairedSerial);

  const [devices, setDevices] = useState<DeviceRecord[]>([]);
  const [newSerial, setNewSerial] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [issuedCredentials, setIssuedCredentials] = useState<{
    serialNumber: string;
    apiKey: string;
  } | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);

  // Visual QR Code Modal state
  const [qrModalSerial, setQrModalSerial] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [copiedQrUrl, setCopiedQrUrl] = useState(false);

  const loadDevices = useCallback(async () => {
    try {
      const list = await getDevices();
      setDevices(list);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat daftar perangkat",
      );
    }
  }, []);

  useEffect(() => {
    if (!pairedSerial && devices.length > 0) {
      const preferred =
        devices.find((dev) => dev.status === "CONNECTED") ?? devices[0];
      if (preferred) {
        setPairedSerial(preferred.serialNumber);
      }
    }
  }, [devices, pairedSerial, setPairedSerial]);

  useEffect(() => {
    void loadDevices();
    const id = setInterval(() => void loadDevices(), 10_000);
    return () => clearInterval(id);
  }, [loadDevices]);

  const getPairUrl = useCallback((serialNumber: string) => {
    const origin =
      typeof window !== "undefined"
        ? window.location.origin
        : "http://localhost:5173";
    return `${origin}/?serial=${encodeURIComponent(serialNumber)}`;
  }, []);

  useEffect(() => {
    if (!qrModalSerial) {
      setQrDataUrl("");
      return;
    }
    const url = getPairUrl(qrModalSerial);
    QRCode.toDataURL(url, {
      width: 280,
      margin: 2,
      color: {
        dark: "#111827",
        light: "#FFFFFF",
      },
    })
      .then((dataUrl) => setQrDataUrl(dataUrl))
      .catch(() => setQrDataUrl(""));
  }, [qrModalSerial, getPairUrl]);

  useEffect(() => {
    if (!qrModalSerial) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setQrModalSerial(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [qrModalSerial]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newSerial.trim();
    if (!trimmed) return;
    setError(null);
    setCreating(true);
    try {
      const created = await createDevice(trimmed);
      setNewSerial("");
      if (created.apiKey) {
        setIssuedCredentials({
          serialNumber: created.serialNumber,
          apiKey: created.apiKey,
        });
      }
      await loadDevices();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal mendaftarkan perangkat",
      );
    } finally {
      setCreating(false);
    }
  };

  const handleRegenerateKey = async (deviceId: string) => {
    setError(null);
    try {
      const res = await regenerateDeviceApiKey(deviceId);
      setIssuedCredentials({
        serialNumber: res.serialNumber,
        apiKey: res.apiKey,
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memperbarui API Key",
      );
    }
  };

  const handleDelete = async (deviceId: string) => {
    setError(null);
    try {
      await deleteDevice(deviceId);
      await loadDevices();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus perangkat");
    }
  };

  const copyApiKey = async () => {
    if (!issuedCredentials) return;
    try {
      await navigator.clipboard.writeText(issuedCredentials.apiKey);
      setCopiedKey(true);
      setTimeout(() => setCopiedKey(false), 2000);
    } catch {
      // Ignore clipboard error
    }
  };

  const copyQrLink = async (serialNumber: string) => {
    try {
      const url = getPairUrl(serialNumber);
      await navigator.clipboard.writeText(url);
      setCopiedQrUrl(true);
      setTimeout(() => setCopiedQrUrl(false), 2000);
    } catch {
      // Ignore clipboard error
    }
  };

  const onlineCount = devices.filter((dev) => dev.status === "CONNECTED").length;
  const activeSessionsCount = devices.filter(
    (dev) => Boolean(dev.activeReadingHistoryId || dev.activeSessionUserId),
  ).length;

  return (
    <div className="flex flex-col gap-5">
      {/* Top Admin Hardware Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="flex items-center gap-3.5">
          <div className="bg-acc/15 text-acc grid size-11 place-items-center rounded-xl">
            <Cpu className="size-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-mute text-xs font-semibold">
              {t("devices.cards.registered", {
                defaultValue: "Total Perangkat Terdaftar",
              })}
            </p>
            <p className="mt-1 text-lg font-extrabold">{devices.length} Unit</p>
          </div>
        </Card>

        <Card className="flex items-center gap-3.5">
          <div className="bg-ok/15 text-ok grid size-11 place-items-center rounded-xl">
            <Radio className="size-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-mute text-xs font-semibold">
              {t("devices.cards.online", {
                defaultValue: "Perangkat Terhubung (WS)",
              })}
            </p>
            <p className="mt-1 text-lg font-extrabold">
              {onlineCount} Online
            </p>
          </div>
        </Card>

        <Card className="flex items-center gap-3.5">
          <div className="bg-acc/15 text-acc grid size-11 place-items-center rounded-xl">
            <QrCode className="size-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-mute text-xs font-semibold">
              {t("devices.cards.activeSessions", {
                defaultValue: "Sesi Bacaan Aktif",
              })}
            </p>
            <p className="mt-1 text-lg font-extrabold">
              {activeSessionsCount} Sesi
            </p>
          </div>
        </Card>

        <Card className="flex items-center gap-3.5">
          <div className="bg-warn/15 text-warn grid size-11 place-items-center rounded-xl">
            <KeyRound className="size-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-mute text-xs font-semibold">
              {t("devices.cards.telemetry", {
                defaultValue: "Suhu & Beban CPU Alat",
              })}
            </p>
            <p className="mt-1 text-lg font-extrabold">
              {d.latest ? `${d.latest.cpuTemp}°C · ${d.latest.cpuLoad}%` : "—"}
            </p>
          </div>
        </Card>
      </div>

      {/* One-Time API Key Banner after Create / Regenerate */}
      {issuedCredentials && (
        <Card className="border-acc bg-acc/10 flex flex-col gap-3 border">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold">
                {t("devices.apiKeyBanner.title", {
                  defaultValue:
                    "API Key Perangkat Berhasil Dibuat (Hanya Ditampilkan Sekali)",
                })}
              </h3>
              <p className="text-mute mt-0.5 text-xs">
                {t("devices.apiKeyBanner.desc", {
                  defaultValue:
                    "Salin kredensial di bawah ini ke file .env pada Raspberry Pi atau jalankan simulator di terminal.",
                })}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="accent"
                onClick={() => setQrModalSerial(issuedCredentials.serialNumber)}
              >
                <QrCode className="size-3.5" />
                <span>Tampilkan QR Code</span>
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setIssuedCredentials(null)}
              >
                Tutup
              </Button>
            </div>
          </div>

          <div className="border-line bg-card flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 font-mono text-xs">
            <div className="flex flex-col gap-1 overflow-x-auto">
              <div>
                <span className="text-mute">DEVICE_SERIAL=</span>
                <span className="font-bold">
                  {issuedCredentials.serialNumber}
                </span>
              </div>
              <div>
                <span className="text-mute">DEVICE_API_KEY=</span>
                <span className="text-acc font-bold">
                  {issuedCredentials.apiKey}
                </span>
              </div>
              <div className="text-mute mt-1 text-[11px]">
                Test simulator tanpa Raspi:{" "}
                <code className="text-ink font-semibold">
                  node simulate-pi.mjs --serial={issuedCredentials.serialNumber}{" "}
                  --key={issuedCredentials.apiKey}
                </code>
              </div>
            </div>
            <Button size="sm" variant="primary" onClick={() => void copyApiKey()}>
              {copiedKey ? (
                <>
                  <Check className="size-3.5" />
                  <span>Tersalin</span>
                </>
              ) : (
                <>
                  <Copy className="size-3.5" />
                  <span>Salin API Key</span>
                </>
              )}
            </Button>
          </div>
        </Card>
      )}

      {/* Register & Manage Devices Card */}
      <Card className="flex flex-col gap-4">
        <CardHeader
          title={t("devices.listTitle", {
            defaultValue: "Manajemen Perangkat Pembaca (Admin: Serial & API Key)",
          })}
          description={t("devices.listSub", {
            defaultValue:
              "Daftarkan nomor seri Raspberry Pi baru, kelola API Key autentikasi alat, dan tampilkan QR Code untuk di-scan oleh pengguna.",
          })}
        />

        {error && (
          <div className="border-bad/30 bg-bad/10 text-bad rounded-xl border px-4 py-2.5 text-xs">
            {error}
          </div>
        )}

        <form
          onSubmit={(e) => void handleRegister(e)}
          className="flex flex-wrap items-center gap-3"
        >
          <div className="w-full sm:w-72">
            <Input
              value={newSerial}
              onChange={(e) => setNewSerial(e.target.value)}
              placeholder={t("devices.serialPlaceholder", {
                defaultValue: "Nomor Seri Baru (contoh: SR-RPI4-002)",
              })}
              aria-label={t("devices.serialPlaceholder", {
                defaultValue: "Nomor Seri Baru (contoh: SR-RPI4-002)",
              })}
              className="font-mono"
            />
          </div>
          <Button type="submit" variant="primary" disabled={creating}>
            <Plus className="size-4" aria-hidden="true" />
            {creating
              ? t("devices.registering", { defaultValue: "Mendaftarkan..." })
              : t("devices.registerBtn", { defaultValue: "Daftarkan Alat" })}
          </Button>
        </form>

        <Table>
          <TableHead>
            <TableRow>
              <TableHeadCell>Serial Number</TableHeadCell>
              <TableHeadCell>Status Koneksi</TableHeadCell>
              <TableHeadCell>Sesi Bacaan</TableHeadCell>
              <TableHeadCell>Terakhir Aktif</TableHeadCell>
              <TableHeadCell>Didaftarkan Oleh</TableHeadCell>
              <TableHeadCell />
            </TableRow>
          </TableHead>
          <TableBody>
            {devices.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-mute py-8 text-center">
                  {t("devices.empty", {
                    defaultValue: "Belum ada perangkat terdaftar.",
                  })}
                </TableCell>
              </TableRow>
            ) : (
              devices.map((dev) => (
                <TableRow key={dev.deviceId}>
                  <TableCell className="font-mono font-bold">
                    {dev.serialNumber}
                  </TableCell>
                  <TableCell>
                    <Badge
                      tone={dev.status === "CONNECTED" ? "ok" : "neutral"}
                    >
                      {dev.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {dev.activeReadingHistoryId ? (
                      <Badge tone="info">Sesi Multi-Halaman Aktif</Badge>
                    ) : (
                      <span className="text-mute text-xs">Standby / Mandiri</span>
                    )}
                  </TableCell>
                  <TableCell className="text-mute text-xs">
                    {dev.lastSeenAt
                      ? new Date(dev.lastSeenAt).toLocaleString("id-ID")
                      : "—"}
                  </TableCell>
                  <TableCell className="text-xs">
                    {dev.createdByUser?.name ?? "Admin"}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      <Button
                        size="sm"
                        variant={
                          pairedSerial === dev.serialNumber
                            ? "primary"
                            : "ghost"
                        }
                        aria-pressed={pairedSerial === dev.serialNumber}
                        onClick={() => setPairedSerial(dev.serialNumber)}
                        title="Pantau telemetri dan kontrol perangkat keras stasiun ini"
                      >
                        <Radio className="size-3.5" aria-hidden="true" />
                        <span>
                          {pairedSerial === dev.serialNumber
                            ? "Dipantau"
                            : "Pantau Alat"}
                        </span>
                      </Button>
                      <Button
                        size="sm"
                        variant="accent"
                        onClick={() => setQrModalSerial(dev.serialNumber)}
                        title="Tampilkan Gambar QR Code Stasiun Baca"
                      >
                        <QrCode className="size-3.5" aria-hidden="true" />
                        <span>QR Code</span>
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => void handleRegenerateKey(dev.deviceId)}
                        title="Buat ulang API Key untuk Raspberry Pi ini"
                      >
                        <RefreshCw className="size-3.5" aria-hidden="true" />
                        <span>Reset API Key</span>
                      </Button>
                      <ConfirmButton
                        size="sm"
                        variant="ghost"
                        iconOnly
                        label="Hapus"
                        confirmLabel="Yakin?"
                        onConfirm={() => void handleDelete(dev.deviceId)}
                      />
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>

      {/* Hardware Diagnostic Controls & System Telemetry */}
      <div className="grid gap-5 lg:grid-cols-2">
        <DeviceControls
          send={send}
          status={d.status}
          mode={d.mode}
          page={d.page}
          volume={d.volume}
          speed={d.speed}
        />
        <SystemHealth data={d.chart} latest={d.latest} />
      </div>

      {/* Visual QR Code Modal */}
      {qrModalSerial && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={() => setQrModalSerial(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="qr-modal-title"
        >
          <div
            className="border-line bg-card flex max-h-[90dvh] w-full max-w-md flex-col items-center gap-4 overflow-y-auto overscroll-contain rounded-2xl border p-6 text-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex w-full items-start justify-between">
              <div className="text-left">
                <h3 id="qr-modal-title" className="text-base font-bold">
                  QR Code Stasiun Baca
                </h3>
                <p className="text-mute font-mono text-xs">{qrModalSerial}</p>
              </div>
              <button
                type="button"
                onClick={() => setQrModalSerial(null)}
                aria-label={t("history.modal.close", { defaultValue: "Tutup" })}
                className="text-mute hover:bg-soft hover:text-ink grid size-8 place-items-center rounded-lg transition-colors"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>

            <div className="border-line flex flex-col items-center gap-2 rounded-2xl border bg-white p-4 shadow-xs">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt={`QR Code ${qrModalSerial}`}
                  width={240}
                  height={240}
                  className="size-60 object-contain"
                />
              ) : (
                <div className="grid size-60 place-items-center text-xs text-gray-500">
                  Membuat QR Code…
                </div>
              )}
              <span className="font-mono text-xs font-bold text-gray-900">
                {qrModalSerial}
              </span>
            </div>

            <p className="text-mute text-xs">
              Pindai QR Code ini dengan kamera ponsel/tablet untuk membuka
              pengaturan sesi membaca pada alat <strong>{qrModalSerial}</strong>,
              atau klik tombol simulasi di bawah untuk mengetes langsung di
              browser ini.
            </p>

            <div className="bg-soft w-full truncate rounded-xl px-3 py-2 font-mono text-xs">
              {getPairUrl(qrModalSerial)}
            </div>

            <div className="flex w-full flex-wrap items-center justify-center gap-2">
              <Button
                size="sm"
                variant="primary"
                onClick={() => {
                  const targetSerial = qrModalSerial;
                  setQrModalSerial(null);
                  navigate(`/?serial=${encodeURIComponent(targetSerial)}`);
                }}
              >
                <ExternalLink className="size-3.5" aria-hidden="true" />
                <span>Simulasikan Scan QR Sekarang</span>
              </Button>

              <Button
                size="sm"
                variant="ghost"
                onClick={() => void copyQrLink(qrModalSerial)}
              >
                {copiedQrUrl ? (
                  <>
                    <Check className="size-3.5" aria-hidden="true" />
                    <span>URL Tersalin</span>
                  </>
                ) : (
                  <>
                    <Copy className="size-3.5" aria-hidden="true" />
                    <span>Salin URL</span>
                  </>
                )}
              </Button>

              {qrDataUrl && (
                <a
                  href={qrDataUrl}
                  download={`QR-${qrModalSerial}.png`}
                  className="border-line hover:bg-soft inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors"
                >
                  <Download className="size-3.5" aria-hidden="true" />
                  <span>Unduh PNG</span>
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
