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
  pushTelemetry: (data: TelemetryMessage) => void;
  reset: () => void;
}

export const useDeviceStore = create<DeviceStore>((set) => ({
  pairedSerial: null,
  status: "closed",
  state: null,
  telemetry: [],

  setPairedSerial: (pairedSerial) => set({ pairedSerial }),

  setStatus: (status) => set({ status }),

  setState: (state) => set({ state }),

  pushTelemetry: (data) =>
    set((s) => ({
      telemetry: [...s.telemetry.slice(-19), data],
    })),

  reset: () =>
    set({
      pairedSerial: null,
      status: "closed",
      state: null,
      telemetry: [],
    }),
}));
