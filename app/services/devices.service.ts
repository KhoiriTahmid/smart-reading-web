import { apiFetch } from "~/lib/api-client";
import type { ReadingVisibility } from "~/types/domain";
import { PATHS } from "./paths";
import type { Pagiantion } from "./roles.service";

export type DeviceConnectionState = "CONNECTED" | "DISCONNECTED";
export type SessionMode = "NEW" | "CONTINUE" | "NONE";

export interface DeviceRecord {
  deviceId: string;
  serialNumber: string;
  status: DeviceConnectionState;
  lastSeenAt: string | null;
  activeReadingHistoryId?: string | null;
  activeSessionUserId?: string | null;
  activeSessionVisibility?: ReadingVisibility | null;
  sessionExpiresAt?: string | null;
  createdAt?: string;
  createdByUser?: {
    name: string;
  } | null;
  /** Returned only once upon create or regenerate-key */
  apiKey?: string;
}

export interface StartSessionInput {
  serialNumber: string;
  sessionMode: SessionMode;
  sessionTitle?: string;
  readingHistoryId?: string;
  language?: "id" | "en";
  speed?: number;
  volume?: number;
  visibility?: ReadingVisibility;
}

export interface StartSessionResult {
  device: DeviceRecord;
  activeReadingHistoryId: string | null;
  sessionMode: SessionMode;
  visibility?: ReadingVisibility;
  sessionExpiresAt: string;
}

interface DeviceListResponse extends Pagiantion<DeviceRecord[]> {}

export async function getDevices(): Promise<DeviceRecord[]> {
  const res = await apiFetch<DeviceListResponse>(`${PATHS.devices}?limit=100`);
  return Array.isArray(res) ? res : (res?.results ?? []);
}

export async function createDevice(serialNumber: string): Promise<DeviceRecord> {
  return apiFetch<DeviceRecord>(PATHS.devices, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ serialNumber }),
  });
}

export async function regenerateDeviceApiKey(
  deviceId: string,
): Promise<{ deviceId: string; serialNumber: string; apiKey: string }> {
  return apiFetch<{ deviceId: string; serialNumber: string; apiKey: string }>(
    `${PATHS.devices}/${deviceId}/regenerate-key`,
    { method: "POST" },
  );
}

export async function deleteDevice(deviceId: string): Promise<void> {
  await apiFetch<unknown>(`${PATHS.devices}/${deviceId}?isForceDelete=true`, {
    method: "DELETE",
  });
}

export async function pairDevice(serialNumber: string): Promise<DeviceRecord> {
  return apiFetch<DeviceRecord>(`${PATHS.devices}/pair`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ serialNumber }),
  });
}

export async function unpairDevice(): Promise<void> {
  await apiFetch<unknown>(`${PATHS.devices}/unpair`, {
    method: "POST",
  });
}

export async function startDeviceSession(
  input: StartSessionInput,
): Promise<StartSessionResult> {
  return apiFetch<StartSessionResult>(`${PATHS.devices}/session/start`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
}

export async function extendDeviceSession(
  serialNumber?: string,
): Promise<{ extended: boolean; sessionExpiresAt: string }> {
  return apiFetch<{ extended: boolean; sessionExpiresAt: string }>(
    `${PATHS.devices}/session/extend`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ serialNumber }),
    },
  );
}

export async function endDeviceSession(serialNumber?: string): Promise<void> {
  await apiFetch<unknown>(`${PATHS.devices}/session/end`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ serialNumber }),
  });
}
