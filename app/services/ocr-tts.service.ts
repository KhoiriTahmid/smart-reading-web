// app/services/ocr-tts.service.ts
import { apiFetch, apiFetchForm } from "~/lib/api-client";
import type {
  OcrLang,
  ReadingHistoryResponse,
  ReadingVisibility,
  TtsVoice,
} from "~/types/domain";
import { PATHS } from "./paths";

export async function createOcrTtsJob(
  file: File,
  voice: TtsVoice,
  name?: string,
  lang: OcrLang = "id",
  visibility: ReadingVisibility = "PRIVATE",
): Promise<ReadingHistoryResponse> {
  const form = new FormData();
  form.append("file", file);
  form.append("voice", voice);
  form.append("lang", lang);
  form.append("visibility", visibility);
  if (name) form.append("name", name);

  return apiFetchForm<ReadingHistoryResponse>(PATHS.ocrTts, {
    method: "POST",
    body: form,
  });
}

export async function getOcrTtsJob(
  historyId: string,
): Promise<ReadingHistoryResponse> {
  return apiFetch<ReadingHistoryResponse>(`${PATHS.ocrTts}/${historyId}`);
}

export async function retryOcrTtsJob(
  historyId: string,
): Promise<ReadingHistoryResponse> {
  return apiFetch<ReadingHistoryResponse>(
    `${PATHS.ocrTts}/${historyId}/retry`,
    { method: "POST" },
  );
}
