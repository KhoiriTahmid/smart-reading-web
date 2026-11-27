import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  FileText,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Send,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Badge, type BadgeTone } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { useDevice } from "~/hooks/use-device-context";
import { useLanguage } from "~/hooks/use-language";
import { getHistoryDetail } from "~/services/history.service";
import { useDeviceStore } from "~/stores/device.store";
import type { ReadingHistory, ReadStatus } from "~/types/domain";

const tone: Record<ReadStatus, BadgeTone> = {
  done: "ok",
  processing: "info",
  stopped: "warn",
  failed: "bad",
};

interface HistoryDetailModalProps {
  item: ReadingHistory | null;
  onClose: () => void;
  onRetry?: (id: string) => void;
}

export function HistoryDetailModal({
  item,
  onClose,
  onRetry,
}: HistoryDetailModalProps) {
  const { t } = useTranslation();
  const { lang } = useLanguage();
  const { send } = useDevice();
  const speed = useDeviceStore((s) => s.state?.speed ?? 1);
  const volume = useDeviceStore((s) => s.state?.volume ?? 75);

  const [detail, setDetail] = useState<ReadingHistory | null>(item);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [sent, setSent] = useState(false);
  const [selectedPage, setSelectedPage] = useState(1);
  const [isPlayingAll, setIsPlayingAll] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    setSelectedPage(1);
    setIsPlayingAll(false);
  }, [item?.id]);

  const totalPages = detail?.pageCount ?? detail?.pagesData?.length ?? 1;
  const activePage = detail?.pagesData?.find((p) => p.pageNumber === selectedPage);
  const currentText = activePage?.text ?? detail?.extractedText ?? "";
  const currentAudio = activePage?.audioUrl ?? detail?.audioUrl ?? "";
  const currentSourceUrl = activePage?.imageUrl ?? detail?.imageUrl ?? "";

  const isFromDevice = Boolean(
    detail?.createdByDeviceId || detail?.deviceSerial,
  );
  const isPdf = Boolean(
    detail?.sourceMimeType === "application/pdf" ||
      detail?.title?.toLowerCase().endsWith(".pdf") ||
      currentSourceUrl.toLowerCase().includes(".pdf"),
  );
  const pdfPageNumber = activePage?.sourcePageNumber ?? selectedPage;
  const pdfViewerUrl =
    isPdf && currentSourceUrl
      ? `${currentSourceUrl.split("#")[0]}#page=${pdfPageNumber}`
      : currentSourceUrl;

  useEffect(() => {
    if (isPlayingAll && audioRef.current && currentAudio) {
      audioRef.current.load();
      audioRef.current.defaultPlaybackRate = speed;
      audioRef.current.playbackRate = speed;
      audioRef.current.volume = Math.max(0, Math.min(1, volume / 100));
      const playPromise = audioRef.current.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          // Ignore autoplay restriction or interaction cancellation
        });
      }
    }
  }, [currentAudio, isPlayingAll, speed, volume]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.defaultPlaybackRate = speed;
      audioRef.current.playbackRate = speed;
      audioRef.current.volume = Math.max(0, Math.min(1, volume / 100));
    }
  }, [speed, volume, currentAudio, selectedPage]);

  const handleTogglePlayAll = () => {
    if (isPlayingAll) {
      setIsPlayingAll(false);
      audioRef.current?.pause();
    } else {
      setIsPlayingAll(true);
      if (audioRef.current) {
        audioRef.current.play().catch(() => {});
      }
    }
  };

  const handleAudioEnded = () => {
    if (isPlayingAll) {
      if (selectedPage < totalPages) {
        setSelectedPage((prev) => prev + 1);
      } else {
        setIsPlayingAll(false);
      }
    }
  };

  const fmt = useMemo(
    () =>
      new Intl.DateTimeFormat(lang === "id" ? "id-ID" : "en-US", {
        dateStyle: "long",
        timeStyle: "medium",
      }),
    [lang],
  );

  useEffect(() => {
    setDetail(item);
    setCopied(false);
    setSent(false);
    if (!item) return;

    let active = true;
    setLoading(true);
    getHistoryDetail(item.id)
      .then((fresh) => {
        if (active) setDetail(fresh);
      })
      .catch(() => {
        // Fallback to the row item already passed in
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [item]);

  useEffect(() => {
    if (!item) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [item, onClose]);

  if (!item || !detail) return null;

  const charCount = detail.extractedText?.length ?? 0;
  const wordCount = detail.extractedText
    ? detail.extractedText.trim().split(/\s+/).filter(Boolean).length
    : 0;

  const copyText = async () => {
    if (!currentText) return;
    try {
      await navigator.clipboard.writeText(currentText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="history-detail-title"
    >
      <div
        className="border-line bg-card flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="border-line flex items-start justify-between gap-4 border-b px-6 py-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id="history-detail-title"
                className="text-ink break-words text-lg font-bold"
              >
                {detail.title}
              </h2>
              <Badge tone={tone[detail.status]}>
                {t(`history.status.${detail.status}`)}
              </Badge>
              {loading && (
                <Loader2 className="text-mute size-4 animate-spin" aria-hidden="true" />
              )}
            </div>
            <p className="text-mute mt-1 font-mono text-xs">ID: {detail.id}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("history.modal.close", { defaultValue: "Close" })}
            className="text-mute hover:bg-soft hover:text-ink grid size-8 shrink-0 place-items-center rounded-lg transition-colors"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex flex-col gap-5 overflow-y-auto overscroll-contain px-6 py-5">
          {/* Metadata Grid */}
          <div className="bg-soft grid grid-cols-2 gap-3 rounded-xl p-4 text-xs sm:grid-cols-3">
            <div>
              <p className="text-mute">{t("history.cols.reader")}</p>
              <p className="text-ink mt-0.5 font-semibold">{detail.reader}</p>
            </div>
            <div>
              <p className="text-mute">{t("history.cols.voice")}</p>
              <p className="text-ink mt-0.5 font-semibold capitalize">
                {detail.voice
                  ? t(`ocr.voices.${detail.voice}`, {
                      defaultValue: detail.voice,
                    })
                  : "—"}
              </p>
            </div>
            <div>
              <p className="text-mute">
                {t("ocr.lang", { defaultValue: "Language" })}
              </p>
              <p className="text-ink mt-0.5 font-semibold">
                {detail.lang
                  ? t(`ocr.langs.${detail.lang}`, {
                      defaultValue: detail.lang.toUpperCase(),
                    })
                  : "—"}
              </p>
            </div>
            <div>
              <p className="text-mute">{t("history.cols.date")}</p>
              <p className="text-ink mt-0.5 font-semibold">
                {fmt.format(new Date(detail.readAt))}
              </p>
            </div>
            <div>
              <p className="text-mute">
                {t("history.modal.pipelineStage", {
                  defaultValue: "Pipeline Status",
                })}
              </p>
              <p className="text-ink mt-0.5 font-mono font-semibold">
                {detail.rawStatus ?? detail.status.toUpperCase()}
              </p>
            </div>
            <div>
              <p className="text-mute">
                {t("history.modal.textStats", {
                  defaultValue: "Text Length",
                })}
              </p>
              <p className="text-ink mt-0.5 font-semibold">
                {t("history.modal.wordsChars", {
                  words: wordCount,
                  chars: charCount,
                  defaultValue: `${wordCount} words · ${charCount} chars`,
                })}
              </p>
            </div>
          </div>

          {/* Error message or Remark */}
          {detail.errorMessage && (
            <div className="border-bad/30 bg-bad/10 text-bad rounded-xl border px-4 py-3 text-xs">
              <p className="font-semibold">
                {t("history.modal.errorTitle", {
                  defaultValue: "Error Details",
                })}
              </p>
              <p className="mt-1">{detail.errorMessage}</p>
            </div>
          )}

          {detail.remark && (
            <div className="border-line bg-soft text-mute rounded-xl border px-4 py-2.5 text-xs italic">
              {detail.remark}
            </div>
          )}

          {/* Audio Player Section (on top of pagination) */}
          <div className="bg-soft flex flex-col gap-2.5 rounded-xl p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold">
                  {t("ocr.audio", { defaultValue: "Audio Output" })}
                </span>
                {totalPages > 1 && (
                  <Badge tone={isPlayingAll ? "ok" : "info"}>
                    {t("ocr.pageAudioBadge", {
                      current: selectedPage,
                      total: totalPages,
                      defaultValue: `Page ${selectedPage} / ${totalPages}`,
                    })}
                  </Badge>
                )}
              </div>

              <div className="flex items-center gap-2">
                {totalPages > 1 && (
                  <Button
                    size="sm"
                    variant={isPlayingAll ? "accent" : "ghost"}
                    aria-pressed={isPlayingAll}
                    onClick={handleTogglePlayAll}
                    className="h-7 gap-1 px-2.5 text-xs font-medium"
                    title={
                      isPlayingAll
                        ? t("ocr.pauseAll", { defaultValue: "Pause continuous playback" })
                        : t("ocr.playAll", { defaultValue: "Play all pages continuously" })
                    }
                  >
                    {isPlayingAll ? (
                      <>
                        <Pause className="size-3.5" aria-hidden="true" />
                        <span>{t("ocr.pauseAll", { defaultValue: "Pause All" })}</span>
                      </>
                    ) : (
                      <>
                        <Play className="size-3.5" aria-hidden="true" />
                        <span>{t("ocr.playAll", { defaultValue: "Play All Pages" })}</span>
                      </>
                    )}
                  </Button>
                )}
                {sent && (
                  <Badge tone="ok">
                    {t("ocr.sent", { defaultValue: "Sent" })}
                  </Badge>
                )}
              </div>
            </div>

            {currentAudio ? (
              <audio
                ref={audioRef}
                controls
                src={currentAudio}
                aria-label={t("history.audioFor", {
                  title: detail.title,
                  defaultValue: `Audio for ${detail.title}`,
                })}
                className="w-full"
                onLoadedMetadata={(e) => {
                  e.currentTarget.defaultPlaybackRate = speed;
                  e.currentTarget.playbackRate = speed;
                  e.currentTarget.volume = Math.max(0, Math.min(1, volume / 100));
                }}
                onPlay={(e) => {
                  e.currentTarget.defaultPlaybackRate = speed;
                  e.currentTarget.playbackRate = speed;
                  e.currentTarget.volume = Math.max(0, Math.min(1, volume / 100));
                }}
                onEnded={handleAudioEnded}
              />
            ) : (
              <p className="text-mute text-xs">
                {t("history.modal.noAudio", {
                  defaultValue: "No synthesized audio available for this page.",
                })}
              </p>
            )}
          </div>

          {/* Multi-page switcher (pagination section) */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between rounded-xl bg-soft px-3.5 py-2 text-xs">
              <span className="font-semibold text-mute">
                {t("ocr.pageInfo", {
                  current: selectedPage,
                  total: totalPages,
                  defaultValue: `Page ${selectedPage} of ${totalPages}`,
                })}
              </span>
              <div className="flex items-center gap-1">
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={selectedPage <= 1}
                  onClick={() => setSelectedPage((p) => Math.max(1, p - 1))}
                  title={t("ocr.prevPage", { defaultValue: "Previous Page" })}
                  aria-label={t("ocr.prevPage", { defaultValue: "Previous Page" })}
                >
                  <ChevronLeft className="size-4" aria-hidden="true" />
                </Button>
                <span className="px-2 font-medium">
                  {selectedPage} / {totalPages}
                </span>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={selectedPage >= totalPages}
                  onClick={() =>
                    setSelectedPage((p) => Math.min(totalPages, p + 1))
                  }
                  title={t("ocr.nextPage", { defaultValue: "Next Page" })}
                  aria-label={t("ocr.nextPage", { defaultValue: "Next Page" })}
                >
                  <ChevronRight className="size-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
          )}

          {/* Extracted Text & Source Document (PDF or Image) */}
          <div className="grid gap-4 lg:grid-cols-[1fr_220px]">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold">
                  {t("ocr.text", { defaultValue: "Extracted Text" })}
                </span>
                {currentText && (
                  <Button size="sm" variant="ghost" onClick={() => void copyText()}>
                    {copied ? (
                      <Check className="size-3.5" aria-hidden="true" />
                    ) : (
                      <Copy className="size-3.5" aria-hidden="true" />
                    )}
                    {copied
                      ? t("history.modal.copied", { defaultValue: "Copied" })
                      : t("history.modal.copy", { defaultValue: "Copy" })}
                  </Button>
                )}
              </div>
              <div className="border-line bg-bg max-h-64 min-h-36 overflow-y-auto rounded-xl border p-3.5 text-sm leading-relaxed whitespace-pre-wrap">
                {currentText || (
                  <span className="text-mute italic">
                    {t("history.modal.noText", {
                      defaultValue: "No extracted text available.",
                    })}
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold">
                  {isPdf
                    ? t("history.modal.sourcePdf", { defaultValue: "Source PDF" })
                    : t("history.modal.sourceImage", {
                        defaultValue: "Source Image",
                      })}
                </span>
                {currentSourceUrl && (
                  <a
                    href={pdfViewerUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-acc inline-flex items-center gap-1 text-xs font-medium hover:underline"
                  >
                    {isPdf
                      ? t("history.modal.openPdf", { defaultValue: "Open PDF" })
                      : t("history.modal.openFull", { defaultValue: "Open" })}
                    <ExternalLink className="size-3" aria-hidden="true" />
                  </a>
                )}
              </div>
              {currentSourceUrl ? (
                isPdf ? (
                  <div className="border-line bg-soft relative flex h-64 w-full flex-col overflow-hidden rounded-xl border">
                    <object
                      key={`${currentSourceUrl}-${pdfPageNumber}`}
                      data={pdfViewerUrl}
                      type="application/pdf"
                      className="h-full w-full"
                    >
                      <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-4 text-center">
                        <FileText className="size-8 text-acc" aria-hidden="true" />
                        <p className="line-clamp-2 text-xs font-medium text-mute">
                          {detail.title || "PDF Document"}
                        </p>
                        <a
                          href={pdfViewerUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg bg-acc px-2.5 py-1 text-xs font-semibold text-white hover:opacity-90"
                        >
                          <ExternalLink className="size-3" aria-hidden="true" />
                          {t("history.modal.openPdf", {
                            defaultValue: "Open PDF in New Tab",
                          })}
                        </a>
                      </div>
                    </object>
                  </div>
                ) : (
                  <a
                    href={currentSourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="border-line bg-soft flex h-64 items-center justify-center overflow-hidden rounded-xl border p-1"
                  >
                    <img
                      src={currentSourceUrl}
                      alt={detail.title}
                      className="max-h-full max-w-full object-contain"
                    />
                  </a>
                )
              ) : (
                <div className="border-line bg-soft text-mute flex h-36 items-center justify-center rounded-xl border text-xs">
                  {isPdf
                    ? t("history.modal.noPdf", {
                        defaultValue: "No PDF preview",
                      })
                    : t("history.modal.noImage", {
                        defaultValue: "No image preview",
                      })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="border-line flex flex-wrap items-center justify-between gap-2 border-t px-6 py-3.5">
          <div className="flex flex-wrap gap-2">
            {isFromDevice && currentText && (
              <Button
                size="sm"
                variant="primary"
                onClick={() => {
                  send({ type: "play_text", text: currentText });
                  setSent(true);
                }}
              >
                <Send className="size-3.5" aria-hidden="true" />
                {t("ocr.send", { defaultValue: "Send to Device" })}
              </Button>
            )}
            {onRetry && detail.status === "failed" && (
              <Button
                size="sm"
                variant="accent"
                onClick={() => {
                  onRetry(detail.id);
                  onClose();
                }}
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                {t("ocr.retry", { defaultValue: "Retry" })}
              </Button>
            )}
          </div>
          <Button size="sm" onClick={onClose}>
            {t("history.modal.close", { defaultValue: "Close" })}
          </Button>
        </div>
      </div>
    </div>
  );
}
