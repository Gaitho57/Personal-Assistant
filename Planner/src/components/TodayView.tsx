import { useMemo, useState } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { AppState, Energy, Priority, Task } from "@/lib/types";
import {
  fmtClock,
  fmtDuration,
  scheduleDay,
  todayISO,
} from "@/lib/automation";

interface TodayViewProps {
  state: AppState;
  update: (fn: (s: AppState) => AppState) => void;
  onFocusTask: (taskId: string) => void;
}

const PRIORITIES: Priority[] = ["P1", "P2", "P3"];
const ENERGY: Energy[] = ["deep", "light"];

export function TodayView({ state, update, onFocusTask }: TodayViewProps) {
  const today = todayISO();

  const [title, setTitle] = useState("");
  const [laneId, setLaneId] = useState(state.lanes[0]?.id ?? "consulting");
  const [priority, setPriority] = useState<Priority>("P2");
  const [energy, setEnergy] = useState<Energy>("deep");
  const [estimateMin, setEstimateMin] = useState("30");
  const [dueDate, setDueDate] = useState(today);
  const [needsHours, setNeedsHours] = useState(false);

  const todaysTasks = useMemo(
    () =>
      state.tasks.filter(
        (t) => t.dueDate === today && t.status !== "done" && !t.parked
      ),
    [state.tasks, today]
  );

  const top3 = useMemo(() => {
    const order: Record<Priority, number> = { P1: 0, P2: 1, P3: 2 };
    return [...todaysTasks]
      .sort((a, b) => order[a.priority] - order[b.priority])
      .slice(0, 3);
  }, [todaysTasks]);

  const plan = useMemo(
    () => scheduleDay(state, today),
    [state, today]
  );

  const laneById = useMemo(() => {
    const map = new Map(state.lanes.map((l) => [l.id, l]));
    return map;
  }, [state.lanes]);

  const laneLoad = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of todaysTasks) {
      map.set(t.laneId, (map.get(t.laneId) ?? 0) + t.estimateMin);
    }
    return map;
  }, [todaysTasks]);

  const addTask = () => {
    const trimmed = title.trim();
    if (!trimmed) return;
    const task: Task = {
      id: crypto.randomUUID(),
      title: trimmed,
      laneId,
      priority,
      estimateMin: Number(estimateMin) || 30,
      energy,
      dueDate,
      status: "todo",
      createdAt: Date.now(),
      needsBusinessHours: needsHours,
      source: "manual",
    };
    update((s) => ({ ...s, tasks: [...s.tasks, task] }));
    setTitle("");
    setEstimateMin("30");
    setNeedsHours(false);
  };

  const completeTask = (id: string) => {
    update((s) => ({
      ...s,
      tasks: s.tasks.map((t) =>
        t.id === id
          ? { ...t, status: "done", completedAt: Date.now() }
          : t
      ),
    }));
  };

  const dayWindow = `${fmtClock(state.settings.dayStartMin)} – ${fmtClock(
    state.settings.dayEndMin
  )}`;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-gradient-to-br from-teal-700 to-teal-500 p-6 text-white shadow-md">
        <p className="text-sm text-teal-50">{today}</p>
        <h1 className="mt-1 font-serif text-2xl font-bold sm:text-3xl">
          Do these three things
        </h1>
        <p className="mt-1 text-sm text-teal-50">
          Day window {dayWindow} · {fmtDuration(state.settings.dailyCapMin)} cap
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {top3.length === 0 ? (
          <Card className="border-dashed sm:col-span-3">
            <CardContent className="py-8 text-center text-sm text-muted-foreground">
              Nothing queued yet. Add a task below to start your day.
            </CardContent>
          </Card>
        ) : (
          top3.map((t) => {
            const lane = laneById.get(t.laneId);
            return (
              <Card key={t.id} className="shadow-sm">
                <CardContent className="space-y-3 p-4">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: lane?.color }}
                    />
                    <span className="text-xs font-medium text-muted-foreground">
                      {lane?.name}
                    </span>
                    <Badge variant="secondary" className="ml-auto">
                      {t.priority}
                    </Badge>
                  </div>
                  <p className="font-medium leading-snug">{t.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {fmtDuration(t.estimateMin)} · {t.energy}
                  </p>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      className="flex-1"
                      onClick={() => completeTask(t.id)}
                    >
                      Done
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1"
                      onClick={() => onFocusTask(t.id)}
                    >
                      Focus
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      <Card className="shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Quick add</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="q-title">Task</Label>
            <Input
              id="q-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") addTask();
              }}
              placeholder="What needs doing?"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1.5">
              <Label>Lane</Label>
              <Select value={laneId} onValueChange={setLaneId}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {state.lanes.map((l) => (
                    <SelectItem key={l.id} value={l.id}>
                      {l.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Priority</Label>
              <Select
                value={priority}
                onValueChange={(v) => setPriority(v as Priority)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PRIORITIES.map((p) => (
                    <SelectItem key={p} value={p}>
                      {p}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Energy</Label>
              <Select
                value={energy}
                onValueChange={(v) => setEnergy(v as Energy)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ENERGY.map((e) => (
                    <SelectItem key={e} value={e}>
                      {e}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="q-min">Minutes</Label>
              <Input
                id="q-min"
                type="number"
                value={estimateMin}
                onChange={(e) => setEstimateMin(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="q-date">Date</Label>
              <Input
                id="q-date"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>
            <div className="flex items-center gap-2 pt-6">
              <input
                id="q-hours"
                type="checkbox"
                checked={needsHours}
                onChange={(e) => setNeedsHours(e.target.checked)}
                className="h-4 w-4"
              />
              <Label htmlFor="q-hours">Needs business hours</Label>
            </div>
          </div>
          <Button onClick={addTask} disabled={!title.trim()}>
            Add task
          </Button>
        </CardContent>
      </Card>

      <Card className="shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Today's plan</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {plan.blocks.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              Your plan is clear. Add a task to fill the day.
            </p>
          ) : (
            plan.blocks.map((b, i) => {
              if (b.kind === "protected" || b.kind === "lunch") {
                return (
                  <div
                    key={`p-${i}`}
                    className="flex items-center gap-3 rounded-lg bg-slate-100 px-3 py-2 dark:bg-slate-800"
                  >
                    <span className="w-28 shrink-0 text-xs font-medium text-muted-foreground">
                      {fmtClock(b.startMin)} – {fmtClock(b.endMin)}
                    </span>
                    <span className="text-sm font-medium">{b.label}</span>
                  </div>
                );
              }
              const task = b.task;
              const lane = laneById.get(task.laneId);
              return (
                <div
                  key={task.id}
                  className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-800"
                >
                  <span className="w-28 shrink-0 text-xs font-medium text-muted-foreground">
                    {fmtClock(b.startMin)} – {fmtClock(b.endMin)}
                  </span>
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: lane?.color }}
                  />
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">
                    {task.title}
                  </span>
                  <Badge variant="secondary">{task.priority}</Badge>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      onClick={() => completeTask(task.id)}
                    >
                      Done
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onFocusTask(task.id)}
                    >
                      Focus
                    </Button>
                  </div>
                </div>
              );
            })
          )}
          {plan.overloaded && (
            <p className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200">
              Overloaded: {fmtDuration(plan.plannedMin)} planned against a{" "}
              {fmtDuration(plan.capMin)} cap. Move something to tomorrow.
            </p>
          )}
        </CardContent>
      </Card>

      <Card className="shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Protected blocks</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {plan.protectedBlocks.map((b) => (
            <div key={b.id} className="flex items-center gap-3 text-sm">
              <span className="w-28 shrink-0 text-xs text-muted-foreground">
                {fmtClock(b.startMin)} – {fmtClock(b.endMin)}
              </span>
              <span className="font-medium">{b.label}</span>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card className="shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Lane load</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {state.lanes.map((lane) => {
            const used = laneLoad.get(lane.id) ?? 0;
            const budget = state.settings.weeklyBudgetByLane[lane.id] ?? 0;
            const pct = budget > 0 ? Math.min(100, (used / budget) * 100) : 0;
            return (
              <div key={lane.id} className="space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium">{lane.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {fmtDuration(used)} today
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${pct}%`, backgroundColor: lane.color }}
                  />
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}

export default TodayView;