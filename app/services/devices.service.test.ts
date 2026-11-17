import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("~/lib/api-client", () => ({ apiFetch: vi.fn() }));

import { apiFetch } from "~/lib/api-client";
import {
  createDevice,
  endDeviceSession,
  getDevices,
  pairDevice,
  regenerateDeviceApiKey,
  startDeviceSession,
} from "./devices.service";

const mockedFetch = vi.mocked(apiFetch);

beforeEach(() => mockedFetch.mockReset());

describe("devices.service", () => {
  it("getDevices fetches registered devices list", async () => {
    mockedFetch.mockResolvedValueOnce({
      count: 1,
      results: [
        {
          deviceId: "dev-1",
          serialNumber: "SR-RPI4-001",
          status: "CONNECTED",
          lastSeenAt: "2026-11-12T00:00:00Z",
        },
      ],
    });
    const list = await getDevices();
    expect(mockedFetch).toHaveBeenCalledWith("/devices?limit=100");
    expect(list).toHaveLength(1);
    expect(list[0].serialNumber).toBe("SR-RPI4-001");
  });

  it("createDevice registers serial number and returns one-time apiKey", async () => {
    mockedFetch.mockResolvedValueOnce({
      deviceId: "dev-2",
      serialNumber: "SR-RPI4-002",
      status: "DISCONNECTED",
      apiKey: "sr_secret123",
    });
    const created = await createDevice("SR-RPI4-002");
    expect(mockedFetch).toHaveBeenCalledWith(
      "/devices",
      expect.objectContaining({ method: "POST" }),
    );
    expect(created.apiKey).toBe("sr_secret123");
  });

  it("regenerateDeviceApiKey POSTs to regenerate-key endpoint", async () => {
    mockedFetch.mockResolvedValueOnce({
      deviceId: "dev-1",
      serialNumber: "SR-RPI4-001",
      apiKey: "sr_newkey456",
    });
    const res = await regenerateDeviceApiKey("dev-1");
    expect(mockedFetch).toHaveBeenCalledWith("/devices/dev-1/regenerate-key", {
      method: "POST",
    });
    expect(res.apiKey).toBe("sr_newkey456");
  });

  it("startDeviceSession POSTs pre-session configuration to /devices/session/start", async () => {
    mockedFetch.mockResolvedValueOnce({
      device: {
        deviceId: "dev-1",
        serialNumber: "SR-RPI4-001",
        status: "CONNECTED",
        lastSeenAt: null,
      },
      activeReadingHistoryId: "hist-new-1",
      sessionMode: "NEW",
      sessionExpiresAt: "2026-11-12T08:00:00Z",
    });

    const res = await startDeviceSession({
      serialNumber: "SR-RPI4-001",
      sessionMode: "NEW",
      sessionTitle: "Bab 1 Ekonomi",
      language: "id",
      speed: 1.25,
      volume: 85,
    });

    expect(mockedFetch).toHaveBeenCalledWith(
      "/devices/session/start",
      expect.objectContaining({ method: "POST" }),
    );
    expect(res.activeReadingHistoryId).toBe("hist-new-1");
  });

  it("pairDevice and endDeviceSession call their respective endpoints", async () => {
    mockedFetch.mockResolvedValueOnce({
      deviceId: "dev-1",
      serialNumber: "SR-RPI4-001",
    });
    await pairDevice("SR-RPI4-001");
    expect(mockedFetch).toHaveBeenCalledWith(
      "/devices/pair",
      expect.objectContaining({ method: "POST" }),
    );

    mockedFetch.mockResolvedValueOnce({ ended: true });
    await endDeviceSession("SR-RPI4-001");
    expect(mockedFetch).toHaveBeenCalledWith(
      "/devices/session/end",
      expect.objectContaining({ method: "POST" }),
    );
  });
});
