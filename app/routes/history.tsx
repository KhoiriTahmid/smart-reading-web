import { useEffect } from "react";
import { useRevalidator } from "react-router";
import { HistoryTable } from "~/features/history/components/history-table";
import { useDevice } from "~/hooks/use-device-context";
import { CustomApiError } from "~/lib/api-client";
import {
  deleteHistory,
  getHistory,
  mergeHistories,
  retryHistory,
  updateHistory,
  type MergeHistoryInput,
} from "~/services/history.service";
import type { Route } from "./+types/history";

export function meta() {
  return [{ title: "History Read · Smart Reading" }];
}

export async function clientLoader() {
  try {
    return { items: await getHistory() };
  } catch (error) {
    if (
      error instanceof CustomApiError &&
      (error.status === 403 || error.status === 404)
    ) {
      return { items: [] };
    }
    throw error;
  }
}

export default function HistoryRoute({ loaderData }: Route.ComponentProps) {
  const { revalidate } = useRevalidator();
  const { user } = useDevice();

  useEffect(() => {
    const id = setInterval(() => {
      void revalidate();
    }, 6_000);
    return () => clearInterval(id);
  }, [revalidate]);

  const handleRetry = async (id: string) => {
    try {
      await retryHistory(id);
      await revalidate();
    } catch (error) {
      console.error("Failed to retry history item:", error);
      throw error;
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteHistory(id);
      await revalidate();
    } catch (error) {
      console.error("Failed to delete history item:", error);
      throw error;
    }
  };

  const handleMerge = async (input: MergeHistoryInput) => {
    await mergeHistories(input);
    await revalidate();
  };

  const handleUpdateCollection = async (
    id: string,
    collectionName: string | null,
    visibility?: "PUBLIC" | "PRIVATE",
  ) => {
    await updateHistory(id, {
      collectionName: collectionName ?? "",
      ...(visibility ? { visibility } : {}),
    });
    await revalidate();
  };

  return (
    <HistoryTable
      items={loaderData.items}
      currentUser={user}
      onRetry={(id) => void handleRetry(id)}
      onDelete={(id) => void handleDelete(id)}
      onMerge={handleMerge}
      onUpdateCollection={handleUpdateCollection}
    />
  );
}
