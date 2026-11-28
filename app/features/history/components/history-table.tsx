import {
  ExternalLink,
  Eye,
  FolderPlus,
  Globe,
  Layers,
  Lock,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Badge, type BadgeTone } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card } from "~/components/ui/card";
import { ConfirmButton } from "~/components/ui/confirm-button";
import { Field, Input, Select } from "~/components/ui/field";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeadCell,
  TableRow,
} from "~/components/ui/table";
import { useLanguage } from "~/hooks/use-language";
import { isAdminUser } from "~/lib/permissions";
import type { MergeHistoryInput } from "~/services/history.service";
import type { AuthUser } from "~/types/auth";
import type {
  ReadingHistory,
  ReadingVisibility,
  ReadStatus,
} from "~/types/domain";
import { HistoryDetailModal } from "./history-detail-modal";

const tone: Record<ReadStatus, BadgeTone> = {
  done: "ok",
  processing: "info",
  stopped: "warn",
  failed: "bad",
};
const cols = [
  "title",
  "reader",
  "voice",
  "audio",
  "date",
  "status",
] as const;

interface HistoryTableProps {
  items: ReadingHistory[];
  currentUser?: AuthUser;
  onRetry?: (id: string) => void;
  onDelete?: (id: string) => void;
  onMerge?: (input: MergeHistoryInput) => Promise<void>;
  onUpdateCollection?: (
    id: string,
    collectionName: string | null,
    visibility?: ReadingVisibility,
  ) => Promise<void>;
}

export function HistoryTable({
  items,
  currentUser,
  onRetry,
  onDelete,
  onMerge,
  onUpdateCollection,
}: HistoryTableProps) {
  const { t } = useTranslation();
  const { lang } = useLanguage();
  const isAdmin = isAdminUser(currentUser);
  const canManageItem = (item: ReadingHistory) => {
    if (!currentUser) return true;
    if (isAdmin) return true;
    return Boolean(
      item.createdByUserId && item.createdByUserId === currentUser.userId,
    );
  };
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"all" | ReadStatus>("all");
  const [visibilityFilter, setVisibilityFilter] = useState<
    "all" | ReadingVisibility
  >("all");
  const [collectionFilter, setCollectionFilter] = useState<string>("all");
  const [selectedItem, setSelectedItem] = useState<ReadingHistory | null>(null);

  // Multi-select for Merge / Unite
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [mergeModalOpen, setMergeModalOpen] = useState(false);
  const [mergeTitle, setMergeTitle] = useState("");
  const [mergeCollection, setMergeCollection] = useState("");
  const [mergeVisibility, setMergeVisibility] =
    useState<ReadingVisibility>("PRIVATE");
  const [deleteOriginals, setDeleteOriginals] = useState(false);
  const [merging, setMerging] = useState(false);

  // Quick collection tag modal
  const [collectionTarget, setCollectionTarget] =
    useState<ReadingHistory | null>(null);
  const [collectionInput, setCollectionInput] = useState("");
  const [visibilityInput, setVisibilityInput] =
    useState<ReadingVisibility>("PRIVATE");

  useEffect(() => {
    if (!mergeModalOpen && !collectionTarget) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (mergeModalOpen) setMergeModalOpen(false);
        if (collectionTarget) setCollectionTarget(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mergeModalOpen, collectionTarget]);

  const fmt = useMemo(
    () =>
      new Intl.DateTimeFormat(lang === "id" ? "id-ID" : "en-US", {
        dateStyle: "medium",
        timeStyle: "short",
      }),
    [lang],
  );

  const collections = useMemo(() => {
    const set = new Set<string>();
    for (const item of items) {
      if (item.collectionName?.trim()) {
        set.add(item.collectionName.trim());
      }
    }
    return Array.from(set).sort();
  }, [items]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter(
      (i) =>
        (status === "all" || i.status === status) &&
        (visibilityFilter === "all" ||
          (i.visibility ?? "PUBLIC") === visibilityFilter) &&
        (collectionFilter === "all" ||
          (i.collectionName ?? "") === collectionFilter) &&
        (!q ||
          `${i.title} ${i.collectionName ?? ""} ${i.reader} ${i.extractedText ?? ""}`
            .toLowerCase()
            .includes(q)),
    );
  }, [items, query, status, visibilityFilter, collectionFilter]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handleOpenMerge = () => {
    const chosen = items.filter((i) => selectedIds.includes(i.id));
    if (chosen.length >= 2) {
      setMergeTitle(`${chosen[0].title} (Gabungan ${chosen.length} Bagian)`);
      setMergeCollection(chosen[0].collectionName ?? "");
      setMergeVisibility(chosen[0].visibility ?? "PRIVATE");
      setMergeModalOpen(true);
    }
  };

  const handleConfirmMerge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onMerge || selectedIds.length < 2 || !mergeTitle.trim()) return;
    setMerging(true);
    try {
      await onMerge({
        historyIds: selectedIds,
        targetName: mergeTitle.trim(),
        collectionName: mergeCollection.trim() || undefined,
        visibility: mergeVisibility,
        deleteOriginals,
      });
      setSelectedIds([]);
      setMergeModalOpen(false);
    } finally {
      setMerging(false);
    }
  };

  const handleSaveCollection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!collectionTarget || !onUpdateCollection) return;
    await onUpdateCollection(
      collectionTarget.id,
      collectionInput.trim() || null,
      visibilityInput,
    );
    setCollectionTarget(null);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="text-mute pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" aria-hidden="true" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("history.search")}
              aria-label={t("history.search")}
              className="pl-9"
            />
          </div>
          <div className="w-full sm:w-44">
            <Select
              value={status}
              aria-label={t("history.allStatus")}
              onChange={(e) => setStatus(e.target.value as "all" | ReadStatus)}
            >
              <option value="all">{t("history.allStatus")}</option>
              <option value="done">{t("history.status.done")}</option>
              <option value="processing">
                {t("history.status.processing", { defaultValue: "Processing" })}
              </option>
              <option value="failed">{t("history.status.failed")}</option>
            </Select>
          </div>
          <div className="w-full sm:w-44">
            <Select
              value={visibilityFilter}
              aria-label={t("history.allVisibility", {
                defaultValue: "Semua Visibilitas",
              })}
              onChange={(e) =>
                setVisibilityFilter(
                  e.target.value as "all" | ReadingVisibility,
                )
              }
            >
              <option value="all">
                {t("history.allVisibility", {
                  defaultValue: "Semua Visibilitas",
                })}
              </option>
              <option value="PRIVATE">
                {t("history.private", { defaultValue: "Pribadi (Private)" })}
              </option>
              <option value="PUBLIC">
                {t("history.public", { defaultValue: "Publik (Public)" })}
              </option>
            </Select>
          </div>
          {collections.length > 0 && (
            <div className="w-full sm:w-48">
              <Select
                value={collectionFilter}
                aria-label={t("history.allCollections", {
                  defaultValue: "Semua Koleksi",
                })}
                onChange={(e) => setCollectionFilter(e.target.value)}
              >
                <option value="all">
                  {t("history.allCollections", {
                    defaultValue: "Semua Koleksi",
                  })}
                </option>
                {collections.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </div>
          )}
        </div>

        {onMerge && selectedIds.length >= 2 && (
          <div className="flex items-center gap-2">
            <span className="text-mute text-xs font-semibold">
              {selectedIds.length} dipilih
            </span>
            <Button size="sm" variant="primary" onClick={handleOpenMerge}>
              <Layers className="size-3.5" aria-hidden="true" />
              {t("history.mergeBtn", {
                defaultValue: `Gabungkan (${selectedIds.length}) jadi 1 Buku`,
              })}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setSelectedIds([])}
            >
              Batal
            </Button>
          </div>
        )}
      </div>

      <Card className="p-2">
        <Table>
          <TableHead>
            <TableRow>
              {onMerge && <TableHeadCell className="w-10" />}
              {cols.map((c) => (
                <TableHeadCell key={c}>{t(`history.cols.${c}`)}</TableHeadCell>
              ))}
              <TableHeadCell />
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={cols.length + (onMerge ? 2 : 1)}
                  className="text-mute py-10 text-center"
                >
                  {t("history.empty")}
                </TableCell>
              </TableRow>
            )}
            {rows.map((i) => {
              const checked = selectedIds.includes(i.id);
              return (
                <TableRow key={i.id}>
                  {onMerge && (
                    <TableCell className="w-10">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleSelect(i.id)}
                        className="accent-acc size-4 cursor-pointer rounded"
                        aria-label={`Select ${i.title}`}
                      />
                    </TableCell>
                  )}
                  <TableCell className="max-w-xs">
                    <div className="flex flex-wrap items-center gap-1.5 font-semibold">
                      <button
                        type="button"
                        onClick={() => setSelectedItem(i)}
                        className="hover:text-acc truncate text-left transition-colors hover:underline"
                      >
                        {i.title}
                      </button>
                      {(i.pageCount ?? 1) > 1 && (
                        <Badge tone="info">{i.pageCount} hal</Badge>
                      )}
                      {i.visibility === "PRIVATE" ? (
                        <Badge tone="warn">
                          <Lock className="mr-1 inline size-3" aria-hidden="true" />
                          Pribadi
                        </Badge>
                      ) : (
                        <Badge tone="neutral">
                          <Globe className="mr-1 inline size-3" aria-hidden="true" />
                          Publik
                        </Badge>
                      )}
                      {i.collectionName && (
                        <Badge tone="neutral">{i.collectionName}</Badge>
                      )}
                      {i.imageUrl && (
                        <a
                          href={i.imageUrl}
                          target="_blank"
                          rel="noreferrer"
                          title={t("history.viewImage", {
                            defaultValue: "View source image",
                          })}
                          aria-label={t("history.viewImage", {
                            defaultValue: "View source image",
                          })}
                          className="text-mute hover:text-acc shrink-0"
                        >
                          <ExternalLink className="size-3.5" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                    {i.extractedText && (
                      <p className="text-mute mt-0.5 line-clamp-2 text-xs">
                        {i.extractedText}
                      </p>
                    )}
                    {i.errorMessage && i.status === "failed" && (
                      <p className="text-bad mt-0.5 line-clamp-2 text-xs">
                        {i.errorMessage}
                      </p>
                    )}
                  </TableCell>
                  <TableCell>{i.reader}</TableCell>
                  <TableCell className="capitalize">
                    {i.voice
                      ? t(`ocr.voices.${i.voice}`, { defaultValue: i.voice })
                      : i.pages ?? "—"}
                  </TableCell>
                  <TableCell className="min-w-48">
                    {i.audioUrl ? (
                      <audio
                        controls
                        preload="none"
                        src={i.audioUrl}
                        aria-label={t("history.audioFor", {
                          title: i.title,
                          defaultValue: `Audio for ${i.title}`,
                        })}
                        className="h-8 w-48 max-w-full"
                      />
                    ) : i.durationMin !== undefined ? (
                      t("history.minutes", { count: i.durationMin })
                    ) : (
                      <span className="text-mute text-xs">—</span>
                    )}
                  </TableCell>
                  <TableCell className="text-mute whitespace-nowrap text-xs">
                    {fmt.format(new Date(i.readAt))}
                  </TableCell>
                  <TableCell>
                    <Badge tone={tone[i.status]}>
                      {t(`history.status.${i.status}`)}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center justify-end gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setSelectedItem(i)}
                        title={t("history.detail", { defaultValue: "Detail" })}
                        aria-label={`${t("history.detail", { defaultValue: "Detail" })} ${i.title}`}
                        className="size-8 p-0"
                      >
                        <Eye className="size-4" aria-hidden="true" />
                      </Button>
                      {onUpdateCollection && canManageItem(i) && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setCollectionTarget(i);
                            setCollectionInput(i.collectionName ?? "");
                            setVisibilityInput(i.visibility ?? "PUBLIC");
                          }}
                          title={t("history.collectionBtn", {
                            defaultValue: "Atur Koleksi & Visibilitas",
                          })}
                          aria-label={t("history.collectionBtn", {
                            defaultValue: "Atur Koleksi & Visibilitas",
                          })}
                          className="size-8 p-0"
                        >
                          <FolderPlus className="size-4" aria-hidden="true" />
                        </Button>
                      )}
                      {onRetry && i.status === "failed" && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => onRetry(i.id)}
                          title={t("ocr.retry", { defaultValue: "Retry" })}
                          aria-label={t("ocr.retry", { defaultValue: "Retry" })}
                          className="size-8 p-0"
                        >
                          <RotateCcw className="size-4" aria-hidden="true" />
                        </Button>
                      )}
                      {onDelete && canManageItem(i) && (
                        <ConfirmButton
                          size="sm"
                          variant="ghost"
                          iconOnly
                          label={t("history.delete", { defaultValue: "Delete" })}
                          confirmLabel={t("history.confirmDelete", {
                            defaultValue: "Confirm",
                          })}
                          onConfirm={() => onDelete(i.id)}
                        />
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Card>

      {/* Merge / Unite Modal */}
      {mergeModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={() => setMergeModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="merge-modal-title"
        >
          <div
            className="border-line bg-card flex w-full max-w-md flex-col gap-4 rounded-2xl border p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 id="merge-modal-title" className="text-base font-bold">
                  {t("history.mergeModal.title", {
                    defaultValue: "Gabungkan Bacaan Menjadi 1 Buku Multi-Halaman",
                  })}
                </h3>
                <p className="text-mute mt-0.5 text-xs">
                  {t("history.mergeModal.sub", {
                    defaultValue:
                      "Semua halaman teks dan audio akan disatukan secara berurutan.",
                  })}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMergeModalOpen(false)}
                aria-label={t("history.modal.close", { defaultValue: "Close" })}
                className="text-mute hover:bg-soft grid size-8 place-items-center rounded-lg"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>

            <form
              onSubmit={(e) => void handleConfirmMerge(e)}
              className="flex flex-col gap-3.5"
            >
              <Field
                label={t("history.mergeModal.targetName", {
                  defaultValue: "Judul Buku / Bacaan Gabungan",
                })}
              >
                <Input
                  value={mergeTitle}
                  onChange={(e) => setMergeTitle(e.target.value)}
                  required
                />
              </Field>

              <Field
                label={t("history.mergeModal.collectionName", {
                  defaultValue: "Nama Koleksi / Grup (Opsional)",
                })}
              >
                <Input
                  value={mergeCollection}
                  onChange={(e) => setMergeCollection(e.target.value)}
                  placeholder="Contoh: Semester Ganjil / Fisika Dasar"
                />
              </Field>

              <Field
                label={t("history.mergeModal.visibility", {
                  defaultValue: "Visibilitas Buku Gabungan",
                })}
              >
                <Select
                  value={mergeVisibility}
                  onChange={(e) =>
                    setMergeVisibility(e.target.value as ReadingVisibility)
                  }
                >
                  <option value="PRIVATE">
                    Pribadi (Hanya Saya & Admin)
                  </option>
                  <option value="PUBLIC">Publik (Semua Pengguna)</option>
                </Select>
              </Field>

              <label className="flex cursor-pointer items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={deleteOriginals}
                  onChange={(e) => setDeleteOriginals(e.target.checked)}
                />
                <span>
                  {t("history.mergeModal.deleteOriginals", {
                    defaultValue:
                      "Arsipkan baris pindaian asli setelah digabungkan",
                  })}
                </span>
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setMergeModalOpen(false)}
                >
                  Batal
                </Button>
                <Button type="submit" variant="primary" disabled={merging}>
                  {merging ? "Menggabungkan..." : "Gabungkan Sekarang"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Collection Tagging Modal */}
      {collectionTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={() => setCollectionTarget(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="collection-modal-title"
        >
          <div
            className="border-line bg-card flex w-full max-w-sm flex-col gap-4 rounded-2xl border p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 id="collection-modal-title" className="text-sm font-bold">
              Atur Koleksi & Visibilitas untuk &ldquo;{collectionTarget.title}
              &rdquo;
            </h3>
            <form
              onSubmit={(e) => void handleSaveCollection(e)}
              className="flex flex-col gap-3"
            >
              <Field label="Nama Koleksi / Buku">
                <Input
                  value={collectionInput}
                  onChange={(e) => setCollectionInput(e.target.value)}
                  placeholder="Nama Koleksi / Buku (kosongkan untuk hapus)"
                />
              </Field>
              <Field label="Visibilitas">
                <Select
                  value={visibilityInput}
                  onChange={(e) =>
                    setVisibilityInput(e.target.value as ReadingVisibility)
                  }
                >
                  <option value="PRIVATE">
                    Pribadi (Hanya Saya & Admin)
                  </option>
                  <option value="PUBLIC">Publik (Semua Pengguna)</option>
                </Select>
              </Field>
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setCollectionTarget(null)}
                >
                  Batal
                </Button>
                <Button type="submit" variant="primary">
                  Simpan
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      <HistoryDetailModal
        item={selectedItem}
        onClose={() => setSelectedItem(null)}
        onRetry={onRetry}
      />
    </div>
  );
}
