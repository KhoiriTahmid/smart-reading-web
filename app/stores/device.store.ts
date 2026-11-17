import { create } from "zustand";
import type {
  ConnectionStatus,
  StateMessage,
  TelemetryMessage,
} from "~/types/device";

export interface DeviceStore {
  pairedSerial: string | null;
  status: ConnectionStatus;
  state: StateMessage | null;
  telemetry: TelemetryMessage[];
  setPairedSerial: (serial: string | null) => void;
  setStatus: (status: ConnectionStatus) => void;
  setState: (state: StateMessage | null) => void;
  patchState: (partial: Partial<Omit<StateMessage, "type">>) => void;
  pushTelemetry: (data: TelemetryMessage) => void;
  reset: () => void;
}

const STORAGE_KEY_PREFS = "sr_device_audio_prefs";

function loadAudioPrefs(): { volume: number; speed: number } {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      const raw = window.localStorage.getItem(STORAGE_KEY_PREFS);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          volume: typeof parsed.volume === "number" ? parsed.volume : 75,
          speed: typeof parsed.speed === "number" ? parsed.speed : 1,
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return { volume: 75, speed: 1 };
}

function saveAudioPrefs(volume: number, speed: number) {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.setItem(
        STORAGE_KEY_PREFS,
        JSON.stringify({ volume, speed }),
      );
    }
  } catch {
    // ignore storage errors
  }
}

export const useDeviceStore = create<DeviceStore>((set) => {
  const initialPrefs = loadAudioPrefs();
  return {
    pairedSerial: null,
    status: "closed",
    state: {
      type: "state",
      mode: "standby",
      page: 1,
      volume: initialPrefs.volume,
      speed: initialPrefs.speed,
    },
    telemetry: [],

    setPairedSerial: (pairedSerial) => set({ pairedSerial }),

    setStatus: (status) => set({ status }),

    setState: (state) => {
      if (state) {
        saveAudioPrefs(state.volume, state.speed);
      }
      set({ state });
    },

    patchState: (partial) =>
      set((s) => {
        const next: StateMessage = {
          type: "state",
          mode: s.state?.mode ?? "standby",
          page: s.state?.page ?? 1,
          volume: s.state?.volume ?? 75,
          speed: s.state?.speed ?? 1,
          ...partial,
        };
        saveAudioPrefs(next.volume, next.speed);
        return { state: next };
      }),

    pushTelemetry: (data) =>
      set((s) => ({
        telemetry: [...s.telemetry.slice(-19), data],
      })),

    reset: () =>
      set((s) => ({
        pairedSerial: null,
        status: "closed",
        state: {
          type: "state",
          mode: "standby",
          page: 1,
          volume: s.state?.volume ?? 75,
          speed: s.state?.speed ?? 1,
        },
        telemetry: [],
      })),
  };
});
