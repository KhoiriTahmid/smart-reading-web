import {
  ArrowRight,
  Pause,
  Play,
  Power,
  RotateCcw,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "~/components/ui/button";
import { Card, CardHeader } from "~/components/ui/card";
import { Slider } from "~/components/ui/slider";
import type { DeviceOutletContext } from "~/hooks/use-device-context";
import { useDeviceStore } from "~/stores/device.store";
import type { ConnStatus, DeviceMode } from "../types";
import { ConfirmButton } from "~/components/ui/confirm-button";

const presets = [0.75, 1, 1.25, 1.5];

interface DeviceControlsProps {
  send: DeviceOutletContext["send"];
  status: ConnStatus;
  mode: DeviceMode;
  page: number;
  volume: number;
  speed: number;
}

function Tile({
  title,
  value,
  children,
}: {
  title: string;
  value?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-soft flex flex-col gap-3 rounded-xl p-4">
      <div className="flex items-center justify-between text-[13px] font-semibold">
        <span>{title}</span>
        {value && <span className="text-acc font-mono text-xs">{value}</span>}
      </div>
      {children}
    </div>
  );
}

export function DeviceControls({
  send,
  status,
  mode,
  page,
  volume,
  speed,
}: DeviceControlsProps) {
  const { t } = useTranslation();
  const patchState = useDeviceStore((s) => s.patchState);
  const [vol, setVol] = useState(volume);
  const [spd, setSpd] = useState(speed);
  const lastVol = useRef(volume || 75);

  // Follow the device when it reports a new value.
  useEffect(() => setVol(volume), [volume]);
  useEffect(() => setSpd(speed), [speed]);

  const offline = status !== "open";
  const busy = mode === "off" || mode === "restarting";
  const locked = offline || busy;
  const restarting = mode === "restarting";
  const paused = mode === "paused";
  const muted = vol === 0;

  const commitVolume = (v: number) => {
    if (v > 0) lastVol.current = v;
    patchState({ volume: v });
    send({ type: "volume", value: v });
  };
  const toggleMute = () => {
    const next = muted ? lastVol.current : 0;
    setVol(next);
    patchState({ volume: next });
    send({ type: "volume", value: next });
  };
  const setSpeed = (v: number) => {
    setSpd(v);
    patchState({ speed: v });
    send({ type: "tts_speed", value: v });
  };

  return (
    <Card>
      <CardHeader
        title={t("dashboardControls.title")}
        description={t("dashboardControls.subtitle")}
      />

      <div className="grid gap-4 md:grid-cols-3">
        <Tile title={t("dashboardControls.volume")} value={`${vol}%`}>
          <Slider
            value={vol}
            min={0}
            max={100}
            disabled={restarting}
            onValueChange={(v) => {
              setVol(v);
              patchState({ volume: v });
            }}
            onValueCommit={commitVolume}
          />
          <Button
            size="sm"
            disabled={restarting}
            onClick={toggleMute}
            className="self-start"
          >
            {muted ? (
              <Volume2 className="size-4" />
            ) : (
              <VolumeX className="size-4" />
            )}
            {muted
              ? t("dashboardControls.unmute")
              : t("dashboardControls.mute")}
          </Button>
        </Tile>

        <Tile
          title={t("dashboardControls.speed")}
          value={`${spd.toFixed(2).replace(/0$/, "").replace(/\.$/, "")}x`}
        >
          <Slider
            value={spd}
            min={0.5}
            max={1.5}
            step={0.05}
            disabled={restarting}
            onValueChange={(v) => {
              setSpd(v);
              patchState({ speed: v });
            }}
            onValueCommit={(v) => {
              patchState({ speed: v });
              send({ type: "tts_speed", value: v });
            }}
          />
          <div className="flex flex-wrap gap-2">
            {presets.map((p) => (
              <Button
                key={p}
                size="sm"
                variant={Math.abs(spd - p) < 0.03 ? "accent" : "ghost"}
                disabled={restarting}
                onClick={() => setSpeed(p)}
              >
                {p}x
              </Button>
            ))}
          </div>
        </Tile>

        <Tile
          title={t("dashboardControls.pageFlipper")}
          value={page > 0 ? t("dashboardCards.page", { page }) : undefined}
        >
          <Button
            size="sm"
            variant="accent"
            disabled={locked}
            onClick={() => send({ type: "flip", step: 1 })}
          >
            {t("dashboardControls.next")}
            <ArrowRight className="size-4" />
          </Button>
          <Button
            variant="primary"
            size="sm"
            disabled={locked}
            onClick={() =>
              send({ type: "speech", action: paused ? "resume" : "pause" })
            }
          >
            {paused ? (
              <Play className="size-4" />
            ) : (
              <Pause className="size-4" />
            )}
            {paused
              ? t("dashboardControls.resume")
              : t("dashboardControls.pause")}
          </Button>
        </Tile>
      </div>

      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <ConfirmButton
          label={
            <>
              <RotateCcw className="size-4" />
              {t("dashboardControls.restart")}
            </>
          }
          confirmLabel={t("dashboardControls.confirm")}
          disabled={offline || busy}
          onConfirm={() => send({ type: "power", mode: "restart" })}
        />
        {mode === "off" ? (
          <Button
            variant="accent"
            disabled={offline}
            onClick={() => send({ type: "power", mode: "on" })}
          >
            <Power className="size-4" />
            {t("dashboardControls.powerOn")}
          </Button>
        ) : (
          <ConfirmButton
            variant="danger"
            label={
              <>
                <Power className="size-4" />
                {t("dashboardControls.powerOff")}
              </>
            }
            confirmLabel={t("dashboardControls.confirm")}
            disabled={offline || mode === "restarting"}
            onConfirm={() => send({ type: "power", mode: "off" })}
          />
        )}
      </div>
    </Card>
  );
}
