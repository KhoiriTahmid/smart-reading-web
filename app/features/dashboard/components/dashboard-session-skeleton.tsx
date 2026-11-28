import { Sliders } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "~/components/ui/button";
import { Card } from "~/components/ui/card";

interface DashboardSessionSkeletonProps {
  pairedSerial: string;
  onStartSession: () => void;
}

export function DashboardSessionSkeleton({
  pairedSerial,
  onStartSession,
}: DashboardSessionSkeletonProps) {
  const { t } = useTranslation();

  return (
    <div className="relative flex flex-col gap-5">
      {/* Subtle Callout Bar */}
      <div className="border-line bg-soft/70 flex flex-col items-start justify-between gap-3 rounded-2xl border border-dashed px-5 py-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-semibold">
            {pairedSerial
              ? t("dashboardSkeleton.pairedTitle")
              : t("dashboardSkeleton.unpairedTitle")}
          </p>
          <p className="text-mute mt-0.5 text-xs">
            {pairedSerial
              ? t("dashboardSkeleton.pairedDesc")
              : t("dashboardSkeleton.unpairedDesc")}
          </p>
        </div>

        <Button
          size="sm"
          variant="primary"
          onClick={onStartSession}
          className="shrink-0"
        >
          <Sliders className="size-3.5" aria-hidden="true" />
          {pairedSerial
            ? t("dashboard.station.configureSession", {
                defaultValue: "Atur / Mulai Sesi Membaca",
              })
            : t("dashboard.station.connectQr", {
                defaultValue: "+ Hubungkan Alat & Mulai Sesi",
              })}
        </Button>
      </div>

      {/* Skeleton Wireframe of Below-KPI Sections */}
      <div
        aria-hidden="true"
        className="pointer-events-none flex flex-col gap-5 opacity-60 select-none"
      >
        {/* Row 1: Now Reading + Recent Books */}
        <div className="grid gap-5 lg:grid-cols-[1.45fr_1fr]">
          {/* Now Reading Skeleton */}
          <Card className="flex flex-col gap-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 space-y-2">
                <div className="bg-line/70 h-4 w-44 rounded-md" />
                <div className="bg-soft h-3 w-72 max-w-full rounded-md" />
              </div>
              <div className="bg-soft h-6 w-20 rounded-full" />
            </div>

            <div className="bg-soft/80 flex flex-col gap-3 rounded-xl p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="bg-line/60 h-3.5 w-32 rounded-md" />
                <div className="bg-line/60 h-7 w-28 rounded-lg" />
              </div>
              <div className="bg-line/50 h-9 w-full rounded-full" />
            </div>

            <div className="bg-soft/60 border-line/60 flex items-center justify-between rounded-xl border px-3.5 py-2.5">
              <div className="bg-line/60 h-3 w-28 rounded-md" />
              <div className="flex items-center gap-2">
                <div className="bg-line/60 size-7 rounded-lg" />
                <div className="bg-line/60 h-3 w-10 rounded-md" />
                <div className="bg-line/60 size-7 rounded-lg" />
              </div>
            </div>

            <div className="border-line/70 bg-bg/60 space-y-2.5 rounded-xl border p-4">
              <div className="bg-line/50 h-3 w-11/12 rounded-md" />
              <div className="bg-line/50 h-3 w-full rounded-md" />
              <div className="bg-line/50 h-3 w-10/12 rounded-md" />
              <div className="bg-line/50 h-3 w-8/12 rounded-md" />
            </div>
          </Card>

          {/* Recent Books Skeleton */}
          <Card className="flex flex-col justify-between gap-4">
            <div className="flex flex-col gap-3 backdrop-blur-md">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 space-y-2">
                  <div className="bg-line/70 h-4 w-40 rounded-md" />
                  <div className="bg-soft h-3 w-56 max-w-full rounded-md" />
                </div>
                <div className="bg-soft h-4 w-16 rounded-md" />
              </div>

              <div className="mt-1 flex flex-col gap-2.5">
                {Array.from({ length: 4 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="border-line/70 bg-soft/50 flex items-center justify-between gap-3 rounded-xl border p-3"
                  >
                    <div className="flex-1 space-y-2">
                      <div className="bg-line/60 h-3.5 w-36 rounded-md" />
                      <div className="bg-line/40 h-2.5 w-48 max-w-full rounded-md" />
                    </div>
                    <div className="bg-line/50 h-6 w-14 rounded-full" />
                  </div>
                ))}
              </div>
            </div>

            <div className="border-line/70 flex items-center justify-between border-t pt-3">
              <div className="bg-soft h-3 w-44 rounded-md" />
              <div className="bg-soft h-3 w-24 rounded-md" />
            </div>
          </Card>
        </div>

      </div>
    </div>
  );
}
