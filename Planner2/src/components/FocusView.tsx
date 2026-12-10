import { useEffect, useMemo, useState } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { AppState, FocusSession } from "@/lib/types";
import { fmtDuration, todayISO } from "@/lib/automation";

interface FocusViewProps {
  state: AppState;
  update: (fn: (s: AppState) => AppState) => void;
  initialTaskId?: string | null;
  onConsumeInitialTask?: () => void;
}

const PRESETS = [25, 50, 90];

export function FocusView({
  state,
  update,
  initialTaskId,
  onConsumeInitialTask,
}: FocusViewProps) {
  const today = todayISO();
  const [minutes, setMinutes] = useState(25);
  const [taskId, setTaskId] = useState<string>("");
  const [remaining, setRemaining] = useState(25 * 60);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (initialTaskId) {
      setTaskId(initialTaskId);
      onConsumeInitialTask?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTaskId]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setRemaining((r) => {
        if (r <= 1) {
          window.clearInterval(id);
          setRunning(false);
          return 0;
        }
        return r - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const openTasks = useMemo(
    () => state.tasks.filter((t) => t.status !== "done" && !t.parked),
    [state.tasks]
  );

  const todayFocus = useMemo(
    () =>
      state.focusSessions
        .filter((f) => f.date === today)
        .reduce((sum, f) => sum + f.minutes, 0),
    [state.focusSessions, today]
  );

  const weekFocus = useMemo(() => {
    const start = new Date();
    start.setDate(start.getDate() - 6);
    const startISO = start.toISOString().slice(0, 10);
    return state.focusSessions
      .filter((f) => f.date >= startISO)
      .reduce((sum, f) => sum + f.minutes, 0);
  }, [state.focusSessions]);

  const byLane = useMemo(() => {
    const map = new Map<string, number>();
    for (const f of state.focusSessions) {
      if (f.date !== today) continue;
      const task = state.tasks.find((t) => t.id === f.taskId);
      const laneId = task?.laneId ?? "unknown";
      map.set(laneId, (map.get(laneId) ?? 0) + f.minutes);
    }
    return map;
  }, [state.focusSessions, state.tasks, today]);

  const pickPreset = (m: number) => {
    setMinutes(m);
    setRemaining(m * 60);
    setRunning(false);
  };

  const logSession = () => {
    const elapsed = minutes * 60 - remaining;
    const logged = Math.max(1, Math.round(elapsed / 60));
    const session: FocusSession = {
      id: crypto.randomUUID(),
      taskId: taskId || undefined,
      minutes: logged,
      startedAt: Date.now(),
      date: today,
    };
    update((s) => ({ ...s, focusSessions: [...s.focusSessions, session] }));
    setRemaining(minutes * 60);
    setRunning(false);
  };

  const mm = String(Math.floor(remaining / 60)).padStart(2, "0");
  const ss = String(remaining % 60).padStart(2, "0");
  const progress = 1 - remaining / (minutes * 60);
  const circumference = 2 * Math.PI * 70;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-bold sm:text-3xl">Focus</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          One task, one timer, no switching.
        </p>
      </div>

      <Card className="shadow-sm">
        <CardContent className="flex flex-col items-center gap-5 p-6">
          <div className="relative h-44 w-44">
            <svg viewBox="0 0 160 160" className="h-full w-full -rotate-90">
              <circle
                cx="80"
                cy="80"
                r="70"
                fill="none"
                strokeWidth="10"
                className="stroke-slate-200 dark:stroke-slate-800"
              />
              <circle
                cx="80"
                cy="80"
                r="70"
                fill="none"
                strokeWidth="10"
                strokeLinecap="round"
                className="stroke-teal-600 transition-all"
                strokeDasharray={circumference}
                strokeDashoffset={circumference * (1 - progress)}
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="font-serif text-3xl font-bold tabular-nums">
                {mm}:{ss}
              </span>
            </div>
          </div>

          <div className="flex gap-2">
            {PRESETS.map((p) => (
              <Button
                key={p}
                variant={minutes === p ? "default" : "outline"}
                size="sm"
                onClick={() => pickPreset(p)}
              >
                {p} min
              </Button>
            ))}
          </div>

          <div className="w-full max-w-sm space-y-1.5">
            <label className="text-sm font-medium">Attach to task</label>
            <Select value={taskId} onValueChange={setTaskId}>
              <SelectTrigger>
                <SelectValue placeholder="No task" />
              </SelectTrigger>
              <SelectContent>
                {openTasks.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex gap-2">
            <Button onClick={() => setRunning((r) => !r)}>
              {running ? "Pause" : "Start"}
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                setRunning(false);
                setRemaining(minutes * 60);
              }}
            >
              Reset
            </Button>
            <Button variant="secondary" onClick={logSession}>
              Log session
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">Today</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-serif text-3xl font-bold text-teal-700 dark:text-teal-400">
              {fmtDuration(todayFocus)}
            </p>
            <p className="text-xs text-muted-foreground">focused today</p>
          </CardContent>
        </Card>
        <Card className="shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">This week</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-serif text-3xl font-bold text-teal-700 dark:text-teal-400">
              {fmtDuration(weekFocus)}
            </p>
            <p className="text-xs text-muted-foreground">last 7 days</p>
          </CardContent>
        </Card>
      </div>

      <Card className="shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Focus by lane (today)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {byLane.size === 0 ? (
            <p className="py-4 text-center text-sm text-muted-foreground">
              No sessions logged yet today.
            </p>
          ) : (
            state.lanes.map((lane) => {
              const m = byLane.get(lane.id) ?? 0;
              if (m === 0) return null;
              return (
                <div
                  key={lane.id}
                  className={cn("flex items-center gap-3 text-sm")}
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: lane.color }}
                  />
                  <span className="flex-1 font-medium">{lane.name}</span>
                  <span className="text-muted-foreground">
                    {fmtDuration(m)}
                  </span>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default FocusView;