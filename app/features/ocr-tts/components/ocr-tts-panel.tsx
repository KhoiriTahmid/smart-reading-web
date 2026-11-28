import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  FileText,
  Globe,
  Image as ImageIcon,
  Lock,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  Square,
  Upload,
  Volume2,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardHeader } from "~/components/ui/card";
import { Field, Select, Textarea } from "~/components/ui/field";
import { Progress } from "~/components/ui/progress";
import { cn } from "~/lib/cn";
import type { OcrLang, ReadingVisibility, TtsVoice } from "~/types/domain";
import { useOcrTts } from "../hooks/use-ocr-tts";

const formatSize = (bytes: number) =>
  bytes > 1_048_576
    ? `${(bytes / 1_048_576).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;

export function OcrTtsPanel() {
  const { t } = useTranslation();
  const o = useOcrTts();

  const [drag, setDrag] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [copied, setCopied] = useState(false);
  const [panelCollapsed, setPanelCollapsed] = useState(false);

  useEffect(
    () => () => {
      window.speechSynthesis.cancel();
    },
    [],
  );

  const togglePreview = () => {
    const synth = window.speechSynthesis;
    if (speaking) {
      synth.cancel();
      setSpeaking(false);
      return;
    }
    const u = new SpeechSynthesisUtterance(o.text);
    if (o.lang !== "auto") u.lang = o.lang === "id" ? "id-ID" : "en-US";
    u.onend = () => setSpeaking(false);
    setSpeaking(true);
    synth.speak(u);
  };

  const handleCopy = async () => {
    if (!o.text) return;
    try {
      await navigator.clipboard.writeText(o.text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const running = o.phase === "running";
  const hasResult = o.phase === "done";
  const activeFileName = o.file?.name ?? o.fileMeta?.name ?? null;
  const activeFileSize = o.file?.size ?? o.fileMeta?.size ?? 0;
  const isPdf = activeFileName?.toLowerCase().endsWith(".pdf") ?? false;

  const getRunningStageText = () => {
    if (!o.jobStatus) return t("ocr.running");
    switch (o.jobStatus) {
      case "PENDING":
        return t("ocr.stages.pending", {
          defaultValue: "Queued for processing...",
        });
      case "OCR_PROCESSING":
        return t("ocr.stages.ocr", {
          defaultValue: "Extracting text from image (OCR)...",
        });
      case "OCR_DONE":
      case "TTS_PROCESSING":
        return t("ocr.stages.tts", {
          defaultValue: "Synthesizing speech (TTS)...",
        });
      default:
        return t("ocr.running");
    }
  };

  const statusText = o.error
    ? o.errorMessage || t(`ocr.errors.${o.error}`)
    : running
      ? getRunningStageText()
      : hasResult
        ? t("ocr.done")
        : activeFileName
          ? t("ocr.ready")
          : t("ocr.waiting");

  const statusBadgeTone = o.error
    ? "bad"
    : running
      ? "info"
      : hasResult
        ? "ok"
        : "neutral";

  const wordCount = o.text.trim() ? o.text.trim().split(/\s+/).length : 0;

  return (
    <div
      className={cn(
        "grid items-stretch gap-5",
        panelCollapsed
          ? "lg:grid-cols-[64px_minmax(0,1fr)]"
          : "lg:grid-cols-[400px_minmax(0,1fr)] xl:grid-cols-[430px_minmax(0,1fr)]",
      )}
    >
      {/* Left Column: Upload & Options (Collapsible) */}
      {panelCollapsed ? (
        <Card className="flex min-w-0 flex-row items-center justify-between gap-3 p-3 lg:flex-col lg:justify-start lg:py-4">
          <div className="flex items-center gap-2.5 lg:flex-col">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setPanelCollapsed(false)}
              title={t("ocr.expandPanel", { defaultValue: "Expand upload panel" })}
              aria-label={t("ocr.expandPanel", { defaultValue: "Expand upload panel" })}
              className="size-9 p-0"
            >
              <PanelLeftOpen className="size-4" aria-hidden="true" />
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setPanelCollapsed(false)}
              title={t("ocr.upload")}
              aria-label={t("ocr.upload")}
              className="size-9 p-0"
            >
              <Upload className="size-4" aria-hidden="true" />
            </Button>
            <span className="text-xs font-semibold lg:hidden">
              {activeFileName ?? t("ocr.upload")}
            </span>
          </div>

          <span
            title={statusText}
            aria-label={statusText}
            className={cn(
              "size-2.5 shrink-0 rounded-full lg:mt-auto",
              o.error
                ? "bg-bad"
                : running
                  ? "bg-acc animate-pulse"
                  : hasResult
                    ? "bg-ok"
                    : "bg-line",
            )}
          />
        </Card>
      ) : (
        <Card className="flex h-full min-w-0 flex-col gap-5 overflow-hidden">
          <CardHeader
            title={t("ocr.upload")}
            action={
              <div className="flex items-center gap-2">
                <span className="text-mute font-mono text-[11px] font-medium">
                  PDF · PNG · JPG
                </span>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setPanelCollapsed(true)}
                  title={t("ocr.minimizePanel", {
                    defaultValue: "Minimize upload panel",
                  })}
                  aria-label={t("ocr.minimizePanel", {
                    defaultValue: "Minimize upload panel",
                  })}
                  className="size-8 p-0"
                >
                  <PanelLeftClose className="size-4" aria-hidden="true" />
                </Button>
              </div>
            }
          />

        <label
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            const f = e.dataTransfer.files[0];
            if (f) o.pick(f);
          }}
          className={cn(
            "border-line text-mute bg-bg/50 flex cursor-pointer flex-col items-center gap-2.5 rounded-2xl border-[1.5px] border-dashed px-5 py-8 text-center transition-[border-color,background-color,color] focus-within:border-acc focus-within:ring-2 focus-within:ring-acc/20",
            drag
              ? "border-acc bg-accbg text-acc"
              : "hover:border-acc hover:bg-accbg/60 hover:text-acc",
          )}
        >
          <div className="bg-card border-line text-ink grid size-11 place-items-center rounded-xl border shadow-xs">
            {activeFileName ? (
              isPdf ? (
                <FileText className="text-acc size-5" aria-hidden="true" />
              ) : (
                <ImageIcon className="text-acc size-5" aria-hidden="true" />
              )
            ) : (
              <Upload className="size-5" aria-hidden="true" />
            )}
          </div>
          <div className="max-w-full space-y-1">
            <p className="text-ink truncate text-sm font-semibold">
              {activeFileName ?? t("ocr.drop")}
            </p>
            <p className="text-xs">
              {activeFileName && activeFileSize > 0
                ? `${formatSize(activeFileSize)} · ${t("ocr.hint")}`
                : t("ocr.hint")}
            </p>
          </div>
          <input
            type="file"
            accept="image/png,image/jpeg,application/pdf"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) o.pick(f);
              e.target.value = "";
            }}
          />
        </label>

        {/* Grouped Conversion Settings */}
        <div className="bg-soft/50 border-line/70 flex flex-col gap-3.5 rounded-xl border p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label={t("ocr.lang")}>
              <Select
                value={o.lang}
                onChange={(e) => o.setLang(e.target.value as OcrLang)}
              >
                <option value="id">{t("ocr.langs.id")}</option>
                <option value="en">{t("ocr.langs.en")}</option>
                <option value="auto">{t("ocr.langs.auto")}</option>
              </Select>
            </Field>
            <Field label={t("ocr.voice")}>
              <Select
                value={o.voice}
                onChange={(e) => o.setVoice(e.target.value as TtsVoice)}
              >
                <option value="female">{t("ocr.voices.female")}</option>
                <option value="male">{t("ocr.voices.male")}</option>
              </Select>
            </Field>
          </div>

          <Field
            label={t("ocr.visibility", {
              defaultValue: "Visibilitas",
            })}
          >
            <Select
              value={o.visibility}
              onChange={(e) =>
                o.setVisibility(e.target.value as ReadingVisibility)
              }
            >
              <option value="PRIVATE">
                {t("ocr.visibilities.private", {
                  defaultValue: "Pribadi (Private)",
                })}
              </option>
              <option value="PUBLIC">
                {t("ocr.visibilities.public", {
                  defaultValue: "Publik (Public)",
                })}
              </option>
            </Select>
          </Field>

          <p className="text-mute flex items-start gap-1.5 text-xs leading-relaxed">
            {o.visibility === "PRIVATE" ? (
              <>
                <Lock className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {t("ocr.visibilityHintPrivate", {
                    defaultValue:
                      "Pribadi: Hanya Anda dan Admin yang dapat melihat hasil unggahan ini.",
                  })}
                </span>
              </>
            ) : (
              <>
                <Globe className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {t("ocr.visibilityHintPublic", {
                    defaultValue:
                      "Publik: Hasil unggahan dapat dilihat oleh pengguna lain di Riwayat Baca.",
                  })}
                </span>
              </>
            )}
          </p>
        </div>

        <div className="flex gap-2">
          <Button
            variant="accent"
            className="h-11 flex-1"
            disabled={!o.file || running}
            onClick={() => void o.convert(o.lang, o.voice, o.visibility)}
          >
            {running ? t("ocr.running") : t("ocr.convert")}
          </Button>
          {o.phase === "error" && o.historyId && (
            <Button
              variant="primary"
              className="h-11"
              disabled={running}
              onClick={() => void o.retry()}
            >
              <RotateCcw className="size-4" aria-hidden="true" />
              {t("ocr.retry", { defaultValue: "Retry" })}
            </Button>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className={cn(o.error ? "text-bad font-medium" : "text-mute")}>
              {statusText}
            </span>
            {(running || hasResult) && (
              <span className="text-mute font-mono tabular-nums">
                {Math.round(o.progress)}%
              </span>
            )}
          </div>
          <Progress value={o.progress} />
          {o.remark && (
            <p className="text-mute text-xs italic">{o.remark}</p>
          )}
        </div>
        </Card>
      )}

      {/* Right Column: Audio Player & Extracted Text Workspace */}
      <Card className="flex h-full min-w-0 flex-col gap-4">
        <CardHeader
          title={t("ocr.result")}
          action={
            <div className="flex flex-wrap items-center gap-2">
              {panelCollapsed && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setPanelCollapsed(false)}
                >
                  <PanelLeftOpen className="size-3.5" aria-hidden="true" />
                  <span>{t("ocr.upload")}</span>
                </Button>
              )}
              <Badge tone={statusBadgeTone}>{statusText}</Badge>
              {o.text && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => void handleCopy()}
                >
                  {copied ? (
                    <Check className="size-3.5" aria-hidden="true" />
                  ) : (
                    <Copy className="size-3.5" aria-hidden="true" />
                  )}
                  <span>
                    {copied
                      ? t("history.modal.copied", { defaultValue: "Copied" })
                      : t("history.modal.copy", { defaultValue: "Copy" })}
                  </span>
                </Button>
              )}
            </div>
          }
        />

        {/* Audio Output Bar (Top for immediate playback) */}
        <div className="bg-soft flex flex-col gap-3 rounded-xl p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Volume2 className="text-acc size-4" aria-hidden="true" />
              <p className="text-[13px] font-semibold">{t("ocr.audio")}</p>
              {o.pageCount > 1 && (
                <Badge tone="info">
                  {t("ocr.pageAudioBadge", {
                    current: o.currentPage,
                    total: o.pageCount,
                    defaultValue: `Page ${o.currentPage} / ${o.pageCount}`,
                  })}
                </Badge>
              )}
            </div>
            {!o.audioUrl && (
              <Button
                size="sm"
                variant="ghost"
                disabled={!o.text}
                onClick={togglePreview}
              >
                {speaking ? (
                  <Square className="size-3.5" aria-hidden="true" />
                ) : (
                  <Volume2 className="size-3.5" aria-hidden="true" />
                )}
                <span>{speaking ? t("ocr.stop") : t("ocr.preview")}</span>
              </Button>
            )}
          </div>

          {o.audioUrl ? (
            <audio
              key={o.audioUrl}
              controls
              src={o.audioUrl}
              className="h-10 w-full"
            />
          ) : (
            <p className="text-mute text-xs">
              {o.text
                ? t("ocr.preview", { defaultValue: "Preview" })
                : t("ocr.waiting")}
            </p>
          )}
        </div>

        {/* Multi-Page Navigation Bar */}
        {o.pageCount > 1 && (
          <div className="bg-soft/80 border-line/70 flex items-center justify-between rounded-xl border px-3.5 py-2 text-xs">
            <span className="text-mute font-semibold tabular-nums">
              {t("ocr.pageInfo", {
                current: o.currentPage,
                total: o.pageCount,
                defaultValue: `Page ${o.currentPage} of ${o.pageCount}`,
              })}
            </span>
            <div className="flex items-center gap-1">
              <Button
                size="sm"
                variant="ghost"
                disabled={o.currentPage <= 1}
                onClick={() => o.setCurrentPage(o.currentPage - 1)}
                title={t("ocr.prevPage", { defaultValue: "Previous Page" })}
                aria-label={t("ocr.prevPage", { defaultValue: "Previous Page" })}
              >
                <ChevronLeft className="size-4" aria-hidden="true" />
              </Button>
              <span className="px-2 font-mono font-semibold tabular-nums">
                {o.currentPage} / {o.pageCount}
              </span>
              <Button
                size="sm"
                variant="ghost"
                disabled={o.currentPage >= o.pageCount}
                onClick={() => o.setCurrentPage(o.currentPage + 1)}
                title={t("ocr.nextPage", { defaultValue: "Next Page" })}
                aria-label={t("ocr.nextPage", { defaultValue: "Next Page" })}
              >
                <ChevronRight className="size-4" aria-hidden="true" />
              </Button>
            </div>
          </div>
        )}

        {/* Spacious Extracted Text Editor (stretches to match left card height) */}
        <Field label={t("ocr.text")} className="flex-1">
          <Textarea
            value={o.text}
            onChange={(e) => {
              o.setText(e.target.value);
            }}
            placeholder={t("ocr.textPlaceholder")}
            className="min-h-[340px] flex-1 resize-none leading-relaxed"
          />
        </Field>

        {o.text && (
          <div className="text-mute flex items-center justify-end font-mono text-[11px] tabular-nums">
            {t("history.modal.wordsChars", {
              words: wordCount,
              chars: o.text.length,
              defaultValue: `${wordCount} words · ${o.text.length} chars`,
            })}
          </div>
        )}
      </Card>
    </div>
  );
}
