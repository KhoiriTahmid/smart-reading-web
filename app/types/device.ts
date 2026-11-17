export type PiCommand =
  | { type: "volume"; value: number }
  | { type: "tts_speed"; value: number }
  | { type: "speed"; value: number }
  | { type: "language"; value: "id" | "en" }
  | { type: "flip"; step: 1 | -1 }
  | { type: "speech"; action: "pause" | "resume" }
  | { type: "power"; mode: "on" | "off" | "restart" }
  | { type: "play_text"; text: string };

export type TelemetryMessage = {
  type: "telemetry";
  cpuTemp: number;
  cpuLoad: number;
  ramUsage: number;
  wpm: number;
  ts: number;
};

export type StateMessage = {
  type: "state";
  mode: "reading" | "paused" | "standby" | "flipping" | "off" | "restarting";
  page: number;
  volume: number;
  speed: number;
};

export type StatusMessage = {
  type: "status";
  connected: boolean;
  message?: string;
};

export type AckMessage = {
  type: "ack";
  ok: boolean;
  ref?: string;
};

export type PiMessage =
  | TelemetryMessage
  | StateMessage
  | StatusMessage
  | AckMessage;

export type ConnectionStatus = "connecting" | "open" | "closed";
