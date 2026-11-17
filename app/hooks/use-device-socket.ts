import { useEffect, useRef } from "react";
import { API_BASE_URL } from "~/lib/api-client";
import { ReconnectingWebSocketClient } from "~/lib/ws-client";
import { MockDeviceSocket } from "~/mocks/device.mock";
import { useDeviceStore } from "~/stores/device.store";
import type { PiCommand, PiMessage } from "~/types/device";

export function useDeviceSocket(serialNumber?: string | null) {
  const { setStatus, setState, patchState, pushTelemetry, status } =
    useDeviceStore();
  const clientRef = useRef<
    ReconnectingWebSocketClient | MockDeviceSocket | null
  >(null);

  useEffect(() => {
    const isMock = import.meta.env.VITE_USE_MOCK === "true";
    const trimmedSerial = serialNumber?.trim() || "";

    // If this user account has not paired any device, keep status "closed" and do not subscribe
    if (!isMock && !trimmedSerial) {
      setStatus("closed");
      return;
    }

    const baseWs =
      import.meta.env.VITE_WS_URL ||
      `${API_BASE_URL.replace(/^http/, "ws")}/ws`;
    const separator = baseWs.includes("?") ? "&" : "?";
    const wsUrl = `${baseWs}${separator}role=client${
      trimmedSerial ? `&serial=${encodeURIComponent(trimmedSerial)}` : ""
    }`;

    const client = isMock
      ? new MockDeviceSocket()
      : new ReconnectingWebSocketClient(wsUrl);

    client.onStatus = (nextStatus) => {
      // Only mark "open" when the physical device confirms connection via status/telemetry/state
      if (nextStatus === "closed") {
        setStatus("closed");
      } else if (nextStatus === "connecting") {
        setStatus("connecting");
      }
    };

    client.onMessage = (msg: PiMessage) => {
      if (import.meta.env.DEV) {
        console.log("[WS/Mock Device Message]:", msg);
      }
      if (msg.type === "telemetry") {
        setStatus("open");
        pushTelemetry(msg);
      } else if (msg.type === "state") {
        setStatus("open");
        setState(msg);
      } else if (msg.type === "status") {
        setStatus(msg.connected ? "open" : "closed");
        if (!msg.connected) {
          patchState({ mode: "off" });
        }
      }
    };

    client.connect();
    clientRef.current = client;

    return () => {
      client.close();
      clientRef.current = null;
    };
  }, [serialNumber, setStatus, setState, patchState, pushTelemetry]);

  const send = (cmd: PiCommand) => {
    clientRef.current?.send(cmd);
  };

  return { send, status };
}
