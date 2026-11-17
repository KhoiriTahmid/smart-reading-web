import { apiFetch } from "~/lib/api-client";
import { delay, USE_MOCK } from "~/lib/env";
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

const mockDevices: DeviceRecord[] = [
  {
    deviceId: "dev-mock-1",
    serialNumber: "SR-RPI4-001",
    status: "CONNECTED",
    lastSeenAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    createdByUser: { name: "Admin" },
  },
];

export async function getDevices(): Promise<DeviceRecord[]> {
  if (USE_MOCK) {
    await delay(150);
    return structuredClone(mockDevices);
  }
  const res = await apiFetch<DeviceListResponse>(`${PATHS.devices}?limit=100`);
  return Array.isArray(res) ? res : (res?.results ?? []);
}

export async function createDevice(serialNumber: string): Promise<DeviceRecord> {
  if (USE_MOCK) {
    await delay(200);
    const created: DeviceRecord = {
      deviceId: `dev-${Date.now()}`,
      serialNumber,
      status: "DISCONNECTED",
      lastSeenAt: null,
      createdAt: new Date().toISOString(),
      apiKey: `sr_mock_${Math.random().toString(16).slice(2)}`,
    };
    mockDevices.unshift(created);
    return created;
  }
  return apiFetch<DeviceRecord>(PATHS.devices, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ serialNumber }),
  });
}

export async function regenerateDeviceApiKey(
  deviceId: string,
): Promise<{ deviceId: string; serialNumber: string; apiKey: string }> {
  if (USE_MOCK) {
    await delay(200);
    return {
      deviceId,
      serialNumber: "SR-RPI4-001",
      apiKey: `sr_mock_${Math.random().toString(16).slice(2)}`,
    };
  }
  return apiFetch<{ deviceId: string; serialNumber: string; apiKey: string }>(
    `${PATHS.devices}/${deviceId}/regenerate-key`,
    { method: "POST" },
  );
}

export async function deleteDevice(deviceId: string): Promise<void> {
  if (USE_MOCK) {
    await delay(150);
    const idx = mockDevices.findIndex((d) => d.deviceId === deviceId);
    if (idx >= 0) mockDevices.splice(idx, 1);
    return;
  }
  await apiFetch<unknown>(`${PATHS.devices}/${deviceId}?isForceDelete=true`, {
    method: "DELETE",
  });
}

export async function pairDevice(serialNumber: string): Promise<DeviceRecord> {
  if (USE_MOCK) {
    await delay(150);
    return {
      deviceId: "dev-mock-1",
      serialNumber,
      status: "CONNECTED",
      lastSeenAt: new Date().toISOString(),
    };
  }
  return apiFetch<DeviceRecord>(`${PATHS.devices}/pair`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ serialNumber }),
  });
}

export async function unpairDevice(): Promise<void> {
  if (USE_MOCK) {
    await delay(150);
    return;
  }
  await apiFetch<unknown>(`${PATHS.devices}/unpair`, {
    method: "POST",
  });
}

export async function startDeviceSession(
  input: StartSessionInput,
): Promise<StartSessionResult> {
  if (USE_MOCK) {
    await delay(200);
    return {
      device: {
        deviceId: "dev-mock-1",
        serialNumber: input.serialNumber,
        status: "CONNECTED",
        lastSeenAt: new Date().toISOString(),
        activeReadingHistoryId:
          input.sessionMode === "CONTINUE"
            ? (input.readingHistoryId ?? "h1")
            : input.sessionMode === "NEW"
              ? "h1"
              : null,
      },
      activeReadingHistoryId:
        input.sessionMode === "CONTINUE"
          ? (input.readingHistoryId ?? "h1")
          : input.sessionMode === "NEW"
            ? "h1"
            : null,
      sessionMode: input.sessionMode,
      sessionExpiresAt: new Date(Date.now() + 30 * 60_000).toISOString(),
    };
  }
  return apiFetch<StartSessionResult>(`${PATHS.devices}/session/start`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
}

export async function extendDeviceSession(
  serialNumber?: string,
): Promise<{ extended: boolean; sessionExpiresAt: string }> {
  if (USE_MOCK) {
    await delay(100);
    return {
      extended: true,
      sessionExpiresAt: new Date(Date.now() + 30 * 60_000).toISOString(),
    };
  }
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
  if (USE_MOCK) {
    await delay(150);
    return;
  }
  await apiFetch<unknown>(`${PATHS.devices}/session/end`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ serialNumber }),
  });
}
