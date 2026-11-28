import {
  ArrowRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Eye,
  Pause,
  Play,
  QrCode,
  Radio,
  Send,
  Sliders,
  Unplug,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardHeader } from "~/components/ui/card";
import { DashboardSessionSkeleton } from "~/features/dashboard/components/dashboard-session-skeleton";
import { DeviceControls } from "~/features/dashboard/components/device-controls";
import { SessionConfigModal } from "~/features/dashboard/components/session-modal";
import { StatusCards } from "~/features/dashboard/components/status-cards";
import { SystemHealth } from "~/features/dashboard/components/system-health";
import { WpmChart } from "~/features/dashboard/components/wpm-chart";
import { useDashboardData } from "~/features/dashboard/hooks/use-dashboard-data";
import { HistoryDetailModal } from "~/features/history/components/history-detail-modal";
import { useDevice } from "~/hooks/use-device-context";
import {
  getDashboardSummary,
  type DashboardSummary,
} from "~/services/dashboard.service";
import {
  endDeviceSession,
  unpairDevice,
  type SessionMode,
  type StartSessionResult,
} from "~/services/devices.service";
import { getHistory } from "~/services/history.service";
import { useDeviceStore } from "~/stores/device.store";
import type { ReadingHistory } from "~/types/domain";

const POLL_MS = 8_000;

export default function DashboardRoute() {
  const { t } = useTranslation();
  const { send, user } = useDevice();
  const d = useDashboardData();
  const setStorePairedSerial = useDeviceStore((s) => s.setPairedSerial);
  const patchDeviceState = useDeviceStore((s) => s.patchState);
  const resetDeviceStore = useDeviceStore((s) => s.reset);
  const [searchParams, setSearchParams] = useSearchParams();

  const qrSerial = searchParams.get("serial") ?? "";
  const [pairedSerial, setPairedSerial] = useState<string>(
    qrSerial || user?.device?.serialNumber || "",
  );
  const [activeHistoryId, setActiveHistoryId] = useState<string | null>(
    user?.device?.activeReadingHistoryId ?? null,
  );
  const [sessionMode, setSessionMode] = useState<SessionMode | null>(
    user?.device?.activeReadingHistoryId ? "NEW" : null,
  );
  const [sessionModalOpen, setSessionModalOpen] = useState<boolean>(
    Boolean(qrSerial),
  );

  const [histories, setHistories] = useState<ReadingHistory[]>([]);
  const [selectedHistoryId, setSelectedHistoryId] = useState<string | null>(
    null,
  );
  const [selectedPage, setSelectedPage] = useState<number>(1);
  const [isPlayingAll, setIsPlayingAll] = useState<boolean>(false);
  const [detailModalItem, setDetailModalItem] = useState<ReadingHistory | null>(
    null,
  );
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [summary, setSummary] = useState<DashboardSummary>({
    backend: { healthy: true, latencyMs: null },
    queueTasks: 0,
  });

  useEffect(() => {
    if (qrSerial) {
      setPairedSerial(qrSerial);
      setSessionModalOpen(true);
    }
  }, [qrSerial]);

  useEffect(() => {
    if (qrSerial) return;
    const nextSerial = user?.device?.serialNumber ?? "";
    const nextActiveHistory = user?.device?.activeReadingHistoryId ?? null;
    setPairedSerial(nextSerial);
    setActiveHistoryId(nextActiveHistory);
    setSessionMode(nextActiveHistory ? "NEW" : null);
  }, [
    user?.userId,
    user?.device?.serialNumber,
    user?.device?.activeReadingHistoryId,
    qrSerial,
  ]);

  const hasActiveDeviceSession = Boolean(
    pairedSerial && (activeHistoryId || sessionMode),
  );

  const loadSummary = useCallback(async () => {
    const nextSummary = await getDashboardSummary();
    setSummary(nextSummary);
  }, []);

  const loadHistories = useCallback(async () => {
    const nextHistories = await getHistory({ source: "device" }).catch(
      () => [] as ReadingHistory[],
    );
    setHistories(
      nextHistories.filter(
        (h) => Boolean(h.createdByDeviceId || h.deviceSerial),
      ),
    );
  }, []);

  useEffect(() => {
    void loadSummary();
    if (hasActiveDeviceSession) {
      void loadHistories();
    }
    const id = setInterval(() => {
      void loadSummary();
      if (hasActiveDeviceSession) {
        void loadHistories();
      }
    }, POLL_MS);
    return () => clearInterval(id);
  }, [hasActiveDeviceSession, loadSummary, loadHistories]);

  // Load device histories on demand only when the user opens the session config modal
  useEffect(() => {
    if (sessionModalOpen && histories.length === 0) {
      void loadHistories();
    }
  }, [sessionModalOpen, histories.length, loadHistories]);

  // Immediately refresh reading histories when the physical device updates its page or mode
  useEffect(() => {
    if (hasActiveDeviceSession && d.status === "open") {
      void loadSummary();
      void loadHistories();
    }
  }, [hasActiveDeviceSession, d.status, d.mode, d.page, loadSummary, loadHistories]);

  // Recent books on dashboard: strictly limited to top 4 items
  const recentBooks = useMemo(() => histories.slice(0, 4), [histories]);

  // Determine the Now Reading item (active session history, or user-selected, or most recent)
  const nowReading = useMemo(() => {
    if (activeHistoryId) {
      const found = histories.find((h) => h.id === activeHistoryId);
      if (found) return found;
    }
    if (selectedHistoryId) {
      const found = histories.find((h) => h.id === selectedHistoryId);
      if (found) return found;
    }
    return recentBooks[0] ?? null;
  }, [activeHistoryId, selectedHistoryId, histories, recentBooks]);

  const totalPages = Math.max(
    1,
    nowReading?.pageCount ?? nowReading?.pagesData?.length ?? 1,
  );
  const activePageData = nowReading?.pagesData?.find(
    (p) => p.pageNumber === selectedPage,
  );
  const currentText =
    activePageData?.text ?? nowReading?.extractedText ?? "";
  const currentAudio =
    activePageData?.audioUrl ?? nowReading?.audioUrl ?? "";

  useEffect(() => {
    setSelectedPage(1);
    setIsPlayingAll(false);
  }, [nowReading?.id]);

  useEffect(() => {
    if (isPlayingAll && audioRef.current && currentAudio) {
      audioRef.current.load();
      audioRef.current.defaultPlaybackRate = d.speed;
      audioRef.current.playbackRate = d.speed;
      audioRef.current.volume = Math.max(0, Math.min(1, d.volume / 100));
      audioRef.current.play().catch(() => {});
    }
  }, [currentAudio, isPlayingAll, d.speed, d.volume]);

  // Keep the web HTML5 <audio> player speed and volume synchronized with Session Modal & Speed Slider
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.defaultPlaybackRate = d.speed;
      audioRef.current.playbackRate = d.speed;
      audioRef.current.volume = Math.max(0, Math.min(1, d.volume / 100));
    }
  }, [d.speed, d.volume, currentAudio, selectedPage]);

  const handleSessionStarted = (
    result: StartSessionResult,
    config: { language: "id" | "en"; speed: number; volume: number },
  ) => {
    setPairedSerial(result.device.serialNumber);
    setStorePairedSerial(result.device.serialNumber);
    patchDeviceState({ volume: config.volume, speed: config.speed });
    setActiveHistoryId(result.activeReadingHistoryId);
    setSessionMode(result.sessionMode);
    if (result.activeReadingHistoryId) {
      setSelectedHistoryId(result.activeReadingHistoryId);
    }

    send({ type: "volume", value: config.volume });
    send({
      type: "tts_speed",
      value: config.speed,
    });
    send({ type: "language", value: config.language });

    if (searchParams.has("serial")) {
      searchParams.delete("serial");
      setSearchParams(searchParams, { replace: true });
    }
    void loadSummary();
    void loadHistories();
  };

  const handleEndSession = async () => {
    await endDeviceSession(pairedSerial || undefined).catch(() => {});
    setActiveHistoryId(null);
    setSessionMode(null);
    setSelectedHistoryId(null);
    setHistories([]);
  };

  const handleUnpair = async () => {
    await unpairDevice().catch(() => {});
    setPairedSerial("");
    setActiveHistoryId(null);
    setSessionMode(null);
    setSelectedHistoryId(null);
    setHistories([]);
    resetDeviceStore();
  };

  const isDeviceOnline = d.status === "open";

  return (
    <div className="flex flex-col gap-5">
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {pairedSerial
          ? `${pairedSerial}: ${isDeviceOnline ? "Online" : "Menunggu Alat"}, ${d.mode}`
          : t("dashboard.station.unpairedTitle", {
              defaultValue: "Belum Terhubung ke Alat Pembaca",
            })}
      </div>
      {/* Scanner Station & Session Banner */}
      <Card className="border-acc/30 flex flex-col justify-between gap-4 border lg:flex-row lg:items-center">
        <div className="flex items-start gap-3.5">
          <div className="bg-acc/15 text-acc grid size-11 shrink-0 place-items-center rounded-xl">
            <QrCode className="size-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold">
                {pairedSerial
                  ? `${t("dashboard.station.pairedTitle", { defaultValue: "Stasiun Baca Terhubung:" })} ${pairedSerial}`
                  : t("dashboard.station.unpairedTitle", {
                      defaultValue: "Belum Terhubung ke Alat Pembaca",
                    })}
              </h2>
              {pairedSerial && (
                <Badge tone={isDeviceOnline ? "ok" : "warn"}>
                  <Radio className="mr-1 inline size-3" aria-hidden="true" />
                  {isDeviceOnline ? "Online" : "Menunggu Alat"}
                </Badge>
              )}
              {sessionMode && (
                <Badge tone="info">
                  {sessionMode === "NONE"
                    ? t("dashboard.station.modeNoneBadge", {
                        defaultValue: "Mode Tanpa Sesi (Per-Pindaian)",
                      })
                    : t("dashboard.station.modeActiveBadge", {
                        defaultValue: "Sesi Multi-Halaman Aktif",
                      })}
                </Badge>
              )}
            </div>
            <p className="text-mute mt-1 text-xs">
              {pairedSerial
                ? activeHistoryId
                  ? t("dashboard.station.activeDesc", {
                      defaultValue:
                        "Setiap pindaian baru dari kamera kiri & kanan pada alat akan otomatis ditambahkan ke sesi bacaan aktif.",
                    })
                  : t("dashboard.station.readyDesc", {
                      defaultValue:
                        "Klik 'Atur / Mulai Sesi Membaca' untuk memilih bahasa, kecepatan, volume, dan target sesi sebelum menekan tombol fisik alat.",
                    })
                : t("dashboard.station.unpairedDesc", {
                    defaultValue:
                      "Pindai QR Code pada alat pembaca di perpustakaan atau klik tombol di samping untuk menghubungkan nomor seri alat.",
                  })}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="primary"
            onClick={() => setSessionModalOpen(true)}
          >
            <Sliders className="size-3.5" aria-hidden="true" />
            {pairedSerial
              ? t("dashboard.station.configureSession", {
                  defaultValue: "Atur / Mulai Sesi Membaca",
                })
              : t("dashboard.station.connectQr", {
                  defaultValue: "+ Hubungkan Alat & Mulai Sesi",
                })}
          </Button>
          {(activeHistoryId || sessionMode) && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => void handleEndSession()}
            >
              {t("dashboard.station.endSession", {
                defaultValue: "Akhiri Sesi",
              })}
            </Button>
          )}
          {pairedSerial && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => void handleUnpair()}
              title={t("dashboard.station.unpair", {
                defaultValue: "Putuskan Alat",
              })}
            >
              <Unplug className="size-3.5" aria-hidden="true" />
              {t("dashboard.station.unpair", {
                defaultValue: "Putuskan",
              })}
            </Button>
          )}
        </div>
      </Card>

      {/* KPI Status Cards */}
      <StatusCards
        status={d.status}
        mode={d.mode}
        page={d.page}
        backend={summary.backend}
        queueTasks={summary.queueTasks}
      />

      {!hasActiveDeviceSession ? (
        <DashboardSessionSkeleton
          pairedSerial={pairedSerial}
          onStartSession={() => setSessionModalOpen(true)}
        />
      ) : (
        <>
          {/* Main User Reading Workspace: Now Reading (Multi-Page) + Recent Books */}
          <div className="grid gap-5 lg:grid-cols-[1.45fr_1fr]">
        {/* Now Reading Card */}
        <Card className="flex flex-col gap-4">
          <CardHeader
            title={
              nowReading
                ? `${t("dashboard.nowReading.title", { defaultValue: "Sedang Dibaca:" })} ${nowReading.title}`
                : t("dashboard.nowReading.emptyTitle", {
                    defaultValue: "Sedang Dibaca",
                  })
            }
            description={
              nowReading
                ? t("dashboard.nowReading.sub", {
                    defaultValue:
                      "Pratinjau teks OCR per halaman dan pemutar suara sinkron dengan alat.",
                  })
                : t("dashboard.nowReading.emptySub", {
                    defaultValue:
                      "Mulai sesi membaca atau pilih salah satu buku terbaru untuk mendengarkan.",
                  })
            }
            action={
              nowReading ? (
                <div className="flex items-center gap-2">
                  <Badge
                    tone={
                      nowReading.status === "done"
                        ? "ok"
                        : nowReading.status === "failed"
                          ? "bad"
                          : "info"
                    }
                  >
                    {t(`history.status.${nowReading.status}`, {
                      defaultValue: nowReading.status,
                    })}
                  </Badge>
                  <span className="text-mute text-xs font-semibold">
                    {totalPages} {t("dashboard.nowReading.pages", { defaultValue: "Halaman" })}
                  </span>
                </div>
              ) : undefined
            }
          />

          {nowReading ? (
            <>
              {/* Audio Player Bar */}
              <div className="bg-soft flex flex-col gap-2.5 rounded-xl p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold">
                      {t("ocr.audio", { defaultValue: "Audio Halaman" })}{" "}
                      {selectedPage} / {totalPages}
                    </span>
                    <Badge tone="info">
                      {d.speed.toFixed(2).replace(/0$/, "").replace(/\.$/, "")}x
                    </Badge>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {totalPages > 1 && (
                      <Button
                        size="sm"
                        variant={isPlayingAll ? "accent" : "ghost"}
                        aria-pressed={isPlayingAll}
                        onClick={() => {
                          if (isPlayingAll) {
                            setIsPlayingAll(false);
                            audioRef.current?.pause();
                          } else {
                            setIsPlayingAll(true);
                            audioRef.current?.play().catch(() => {});
                          }
                        }}
                      >
                        {isPlayingAll ? (
                          <>
                            <Pause className="size-3.5" aria-hidden="true" />
                            <span>Pause Semua</span>
                          </>
                        ) : (
                          <>
                            <Play className="size-3.5" aria-hidden="true" />
                            <span>Putar Semua Halaman</span>
                          </>
                        )}
                      </Button>
                    )}
                    {Boolean(
                      nowReading.createdByDeviceId || nowReading.deviceSerial,
                    ) &&
                      currentText && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            send({ type: "play_text", text: currentText })
                          }
                        >
                          <Send className="size-3.5" aria-hidden="true" />
                          <span>Putar di Alat</span>
                        </Button>
                      )}
                  </div>
                </div>

                {currentAudio ? (
                  <audio
                    ref={audioRef}
                    controls
                    src={currentAudio}
                    aria-label={`${nowReading.title} - ${t("ocr.audio", { defaultValue: "Audio Halaman" })} ${selectedPage}`}
                    className="h-9 w-full"
                    onLoadedMetadata={(e) => {
                      e.currentTarget.defaultPlaybackRate = d.speed;
                      e.currentTarget.playbackRate = d.speed;
                      e.currentTarget.volume = Math.max(
                        0,
                        Math.min(1, d.volume / 100),
                      );
                    }}
                    onPlay={(e) => {
                      e.currentTarget.defaultPlaybackRate = d.speed;
                      e.currentTarget.playbackRate = d.speed;
                      e.currentTarget.volume = Math.max(
                        0,
                        Math.min(1, d.volume / 100),
                      );
                    }}
                    onEnded={() => {
                      if (isPlayingAll) {
                        if (selectedPage < totalPages) {
                          setSelectedPage((p) => p + 1);
                        } else {
                          setIsPlayingAll(false);
                        }
                      }
                    }}
                  />
                ) : (
                  <p className="text-mute text-xs">
                    {nowReading.pageCount === 0
                      ? t("dashboard.nowReading.waitingFirstScan", {
                          defaultValue:
                            "Sesi telah siap. Tekan tombol fisik pada alat untuk memindai halaman pertama.",
                        })
                      : t("history.modal.noAudio", {
                          defaultValue:
                            "Audio sedang diproses atau belum tersedia untuk halaman ini.",
                        })}
                  </p>
                )}
              </div>

              {/* Multi-page navigation bar */}
              <div className="bg-soft/80 border-line/70 flex items-center justify-between rounded-xl border px-3.5 py-2 text-xs">
                <span className="text-mute font-semibold tabular-nums">
                  {t("ocr.pageInfo", {
                    current: selectedPage,
                    total: totalPages,
                    defaultValue: `Halaman ${selectedPage} dari ${totalPages}`,
                  })}
                </span>
                <div className="flex items-center gap-1">
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={selectedPage <= 1}
                    aria-label={t("ocr.prevPage", {
                      defaultValue: "Halaman sebelumnya",
                    })}
                    onClick={() => setSelectedPage((p) => Math.max(1, p - 1))}
                  >
                    <ChevronLeft className="size-4" aria-hidden="true" />
                  </Button>
                  <span className="px-2 font-mono font-semibold tabular-nums">
                    {selectedPage} / {totalPages}
                  </span>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={selectedPage >= totalPages}
                    aria-label={t("ocr.nextPage", {
                      defaultValue: "Halaman berikutnya",
                    })}
                    onClick={() =>
                      setSelectedPage((p) => Math.min(totalPages, p + 1))
                    }
                  >
                    <ChevronRight className="size-4" aria-hidden="true" />
                  </Button>
                </div>
              </div>

              {/* Extracted Text Box */}
              <div className="border-line bg-bg max-h-56 min-h-36 overflow-y-auto rounded-xl border p-4 text-sm leading-relaxed whitespace-pre-wrap">
                {currentText || (
                  <span className="text-mute italic">
                    {nowReading.pageCount === 0
                      ? t("dashboard.nowReading.waitingScanText", {
                          defaultValue:
                            "Menunggu hasil pindaian kamera kiri (Hal 1) dan kamera kanan (Hal 2) dari alat…",
                        })
                      : t("history.modal.noText", {
                          defaultValue: "Belum ada teks terekstrak.",
                        })}
                  </span>
                )}
              </div>
            </>
          ) : (
            <div className="bg-soft text-mute flex min-h-48 flex-col items-center justify-center gap-2 rounded-xl p-6 text-center text-xs">
              <BookOpen className="text-acc size-7" aria-hidden="true" />
              <p>
                {t("dashboard.nowReading.noBookYet", {
                  defaultValue:
                    "Belum ada bacaan aktif. Mulai sesi baru dengan alat atau unggah dokumen di menu OCR & Suara.",
                })}
              </p>
            </div>
          )}
        </Card>

        {/* Recent Books Card (Only top 4 recent books; full list is in /history) */}
        <Card className="flex flex-col justify-between gap-4">
          <div className="flex flex-col gap-3">
            <CardHeader
              title={t("dashboard.recentBooks.title", {
                defaultValue: "Buku & Bacaan Terbaru",
              })}
              description={t("dashboard.recentBooks.sub", {
                defaultValue:
                  "Menampilkan bacaan terakhir. Untuk arsip lengkap, penggabungan, dan koleksi buka halaman Riwayat Bacaan.",
              })}
              action={
                <Link
                  to="/history"
                  className="text-acc inline-flex items-center gap-1 text-xs font-semibold hover:underline"
                >
                  <span>
                    {t("dashboard.recentBooks.viewAll", {
                      defaultValue: "Lihat Semua",
                    })}
                  </span>
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              }
            />

            {recentBooks.length === 0 ? (
              <div className="bg-soft text-mute rounded-xl p-6 text-center text-xs">
                {t("history.empty", {
                  defaultValue: "Belum ada riwayat bacaan.",
                })}
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                {recentBooks.map((item) => {
                  const isCurrent = nowReading?.id === item.id;
                  const isActiveSession = activeHistoryId === item.id;
                  return (
                    <div
                      key={item.id}
                      className={`flex items-center justify-between gap-3 rounded-xl border p-3 transition-[background-color,border-color] ${
                        isCurrent
                          ? "border-acc/50 bg-accbg/60"
                          : "border-line bg-soft/50 hover:bg-soft"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedHistoryId(item.id)}
                        className="min-w-0 flex-1 rounded-lg text-left"
                      >
                        <div className="flex items-center gap-2">
                          <p className="truncate text-sm font-bold">
                            {item.title}
                          </p>
                          {isActiveSession && (
                            <Badge tone="info">Sesi Aktif</Badge>
                          )}
                          {item.collectionName && (
                            <Badge tone="neutral">{item.collectionName}</Badge>
                          )}
                        </div>
                        <p className="text-mute mt-0.5 line-clamp-1 text-xs tabular-nums">
                          {item.pageCount ?? 1} halaman ·{" "}
                          {item.extractedText
                            ? item.extractedText.slice(0, 70)
                            : "Menunggu pindaian…"}
                        </p>
                      </button>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <Badge
                          tone={
                            item.status === "done"
                              ? "ok"
                              : item.status === "failed"
                                ? "bad"
                                : "info"
                          }
                        >
                          {t(`history.status.${item.status}`, {
                            defaultValue: item.status,
                          })}
                        </Badge>
                        <Button
                          size="sm"
                          variant="ghost"
                          title={t("history.detail", { defaultValue: "Detail" })}
                          aria-label={`${t("history.detail", { defaultValue: "Detail" })} ${item.title}`}
                          onClick={() => setDetailModalItem(item)}
                          className="size-8 p-0"
                        >
                          <Eye className="size-4" aria-hidden="true" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="border-line flex items-center justify-between border-t pt-3 text-xs">
            <span className="text-mute">
              {t("dashboard.recentBooks.footerHint", {
                defaultValue: "Ingin menggabungkan beberapa pindaian buku?",
              })}
            </span>
            <Link
              to="/history"
              className="text-acc inline-flex items-center gap-1 font-semibold hover:underline"
            >
              <span>
                {t("dashboard.recentBooks.openArchive", {
                  defaultValue: "Buka Riwayat Bacaan",
                })}
              </span>
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        </Card>
      </div>

      {/* Hardware Controls & Telemetry */}
      <DeviceControls
        send={send}
        status={d.status}
        mode={d.mode}
        page={d.page}
        volume={d.volume}
        speed={d.speed}
      />
      <div className="grid gap-5 lg:grid-cols-2">
        <WpmChart data={d.chart} avg={d.avgWpm} />
        <SystemHealth data={d.chart} latest={d.latest} />
      </div>
        </>
      )}

      {/* Pre-Session Configuration Modal */}
      <SessionConfigModal
        open={sessionModalOpen}
        initialSerial={pairedSerial}
        recentHistories={histories}
        onClose={() => setSessionModalOpen(false)}
        onSessionStarted={handleSessionStarted}
      />

      {/* Detail Modal */}
      <HistoryDetailModal
        item={detailModalItem}
        onClose={() => setDetailModalItem(null)}
      />
    </div>
  );
}
