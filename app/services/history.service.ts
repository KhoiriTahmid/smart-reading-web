// app/services/history.service.ts
import { apiFetch } from "~/lib/api-client";
import type {
  ReadingHistory,
  ReadingHistoryResponse,
  ReadingJobStatus,
  ReadingVisibility,
  ReadStatus,
} from "~/types/domain";
import { PATHS } from "./paths";
import type { Pagiantion } from "./roles.service";

interface HistoryListResponse extends Pagiantion<ReadingHistoryResponse[]> {}

export interface MergeHistoryInput {
  historyIds: string[];
  targetName: string;
  collectionName?: string;
  visibility?: ReadingVisibility;
  deleteOriginals?: boolean;
}

function mapStatus(status: ReadingJobStatus): ReadStatus {
  if (status === "COMPLETED") return "done";
  if (status === "FAILED") return "failed";
  return "processing";
}

function toReadingHistory(row: ReadingHistoryResponse): ReadingHistory {
  const deviceSerial =
    typeof row.metaDevice?.serialNumber === "string"
      ? row.metaDevice.serialNumber
      : null;

  return {
    id: row.historyId,
    title: row.name || "Untitled Scan",
    collectionName: row.collectionName ?? null,
    visibility: row.visibility ?? "PUBLIC",
    createdByUserId: row.createdByUserId ?? null,
    createdByDeviceId: row.createdByDeviceId ?? null,
    deviceSerial,
    reader: row.createdByUser?.name || "—",
    extractedText: row.extractedText,
    audioUrl: row.audioUrl,
    imageUrl: row.imageUrl,
    sourceMimeType: row.sourceMimeType,
    pageCount: row.pageCount ?? 1,
    pagesData: row.pages ?? null,
    voice: row.voice,
    lang: row.metaDevice?.lang,
    remark: row.remark,
    errorMessage: row.errorMessage,
    rawStatus: row.status,
    readAt: row.createdAt,
    updatedAt: row.updatedAt,
    status: mapStatus(row.status),
  };
}

export async function getHistory(options?: {
  source?: "device" | "web";
}): Promise<ReadingHistory[]> {
  const sourceParam = options?.source ? `&source=${options.source}` : "";
  const response = await apiFetch<HistoryListResponse>(
    `${PATHS.history}?limit=100${sourceParam}`,
  );
  const items = Array.isArray(response) ? response : (response?.results ?? []);
  return items.map(toReadingHistory);
}

export async function getHistoryDetail(
  historyId: string,
): Promise<ReadingHistory> {
  const row = await apiFetch<ReadingHistoryResponse>(
    `${PATHS.history}/${historyId}`,
  );
  return toReadingHistory(row);
}

export async function updateHistory(
  historyId: string,
  payload: {
    name?: string;
    collectionName?: string;
    visibility?: ReadingVisibility;
    remark?: string;
  },
): Promise<void> {
  await apiFetch<unknown>(`${PATHS.history}/${historyId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function mergeHistories(
  input: MergeHistoryInput,
): Promise<ReadingHistory> {
  const row = await apiFetch<ReadingHistoryResponse>(`${PATHS.history}/merge`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  return toReadingHistory(row);
}

export async function retryHistory(historyId: string): Promise<void> {
  await apiFetch<ReadingHistoryResponse>(`${PATHS.history}/${historyId}/retry`, {
    method: "POST",
  });
}

export async function deleteHistory(historyId: string): Promise<void> {
  await apiFetch<unknown>(`${PATHS.history}/${historyId}`, {
    method: "DELETE",
  });
}
