import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { AppState, DayAvailability } from "@/lib/types";
import {
  availableThisWeekMin,
  availabilityForWeekday,
  fmtDuration,
  parseClock24,
} from "@/lib/automation";

const WEEKDAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

function minToClock(min: number): string {
  const total = ((Math.round(min) % 1440) + 1440) % 1440;
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

interface SettingsViewProps {
  state: AppState;
  setState: (updater: (prev: AppState) => AppState) => void;
  onExportJson: () => void;
  onExportCsv: () => void;
  onImportJson: (file: File) => void;
  onReset: () => void;
}

export function SettingsView({
  state,
  setState,
  onExportJson,
  onExportCsv,
  onImportJson,
  onReset,
}: SettingsViewProps) {
  const days = useMemo<DayAvailability[]>(() => {
    const out: DayAvailability[] = [];
    for (let wd = 0; wd < 7; wd++) {
      out.push(availabilityForWeekday(state, wd));
    }
    return out;
  }, [state]);

  const availableWeek = useMemo(() => availableThisWeekMin(state), [state]);

  const updateDay = (weekday: number, patch: Partial<DayAvailability>) => {
    setState((prev) => {
      const next = days.map((d) =>
        d.weekday === weekday ? { ...d, ...patch } : d
      );
      return {
        ...prev,
        settings: { ...prev.settings, availability: next },
      };
    });
  };

  const updateBudget = (laneId: string, minutes: number) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        weeklyBudgetByLane: {
          ...prev.settings.weeklyBudgetByLane,
          [laneId]: minutes,
        },
      },
    }));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-bold tracking-tight">
          Settings
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Tune your week, budgets and data.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Daily rhythm</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="day-start">Day starts</Label>
            <Input
              id="day-start"
              type="time"
              value={minToClock(state.settings.dayStartMin)}
              onChange={(e) =>
                setState((prev) => ({
                  ...prev,
                  settings: {
                    ...prev.settings,
                    dayStartMin: parseClock24(e.target.value),
                  },
                }))
              }
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="day-end">Day ends</Label>
            <Input
              id="day-end"
              type="time"
              value={minToClock(state.settings.dayEndMin)}
              onChange={(e) =>
                setState((prev) => ({
                  ...prev,
                  settings: {
                    ...prev.settings,
                    dayEndMin: parseClock24(e.target.value),
                  },
                }))
              }
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="lunch-start">Lunch starts</Label>
            <Input
              id="lunch-start"
              type="time"
              value={minToClock(state.settings.lunchStartMin)}
              onChange={(e) =>
                setState((prev) => ({
                  ...prev,
                  settings: {
                    ...prev.settings,
                    lunchStartMin: parseClock24(e.target.value),
                  },
                }))
              }
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="lunch-end">Lunch ends</Label>
            <Input
              id="lunch-end"
              type="time"
              value={minToClock(state.settings.lunchEndMin)}
              onChange={(e) =>
                setState((prev) => ({
                  ...prev,
                  settings: {
                    ...prev.settings,
                    lunchEndMin: parseClock24(e.target.value),
                  },
                }))
              }
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Availability by day</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Available this week:{" "}
            <span className="font-semibold text-foreground">
              {fmtDuration(availableWeek)}
            </span>
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            {days.map((day) => (
              <div
                key={day.weekday}
                className="rounded-xl border bg-muted/30 p-4"
              >
                <p className="mb-3 text-sm font-semibold">
                  {WEEKDAY_NAMES[day.weekday]}
                </p>
                <div className="grid grid-cols-3 gap-2">
                  <div className="space-y-1">
                    <Label className="text-xs">Start</Label>
                    <Input
                      type="time"
                      value={minToClock(day.startMin)}
                      onChange={(e) =>
                        updateDay(day.weekday, {
                          startMin: parseClock24(e.target.value),
                        })
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">End</Label>
                    <Input
                      type="time"
                      value={minToClock(day.endMin)}
                      onChange={(e) =>
                        updateDay(day.weekday, {
                          endMin: parseClock24(e.target.value),
                        })
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Cap (min)</Label>
                    <Input
                      type="number"
                      min={0}
                      value={day.capMin}
                      onChange={(e) =>
                        updateDay(day.weekday, {
                          capMin: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Weekly budget by lane</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {state.lanes.map((lane) => (
            <div
              key={lane.id}
              className="flex items-center justify-between gap-4 rounded-lg border bg-muted/20 px-4 py-3"
            >
              <div className="flex items-center gap-3">
                <span
                  className="h-3 w-3 rounded-full"
                  style={{ backgroundColor: lane.color }}
                />
                <span className="text-sm font-medium">{lane.name}</span>
              </div>
              <div className="flex items-center gap-2">
                <Input
                  type="number"
                  min={0}
                  className="w-24"
                  value={state.settings.weeklyBudgetByLane[lane.id] ?? 0}
                  onChange={(e) =>
                    updateBudget(lane.id, Math.max(0, Number(e.target.value) || 0))
                  }
                />
                <span className="text-xs text-muted-foreground">min/wk</span>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Appearance</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between rounded-lg border bg-muted/20 px-4 py-3">
            <div>
              <p className="text-sm font-medium">Dark mode</p>
              <p className="text-xs text-muted-foreground">
                Easier on the eyes at night.
              </p>
            </div>
            <Switch
              checked={state.settings.theme === "dark"}
              onCheckedChange={(checked) =>
                setState((prev) => ({
                  ...prev,
                  settings: {
                    ...prev.settings,
                    theme: checked ? "dark" : "light",
                  },
                }))
              }
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Data</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button variant="outline" onClick={onExportJson}>
            Export JSON
          </Button>
          <Button variant="outline" onClick={onExportCsv}>
            Export CSV
          </Button>
          <label className="inline-flex">
            <input
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onImportJson(file);
                e.target.value = "";
              }}
            />
            <span className="inline-flex h-9 cursor-pointer items-center rounded-md border border-input bg-background px-4 text-sm font-medium shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground">
              Import JSON
            </span>
          </label>
          <Button variant="destructive" onClick={onReset}>
            Reset all data
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}