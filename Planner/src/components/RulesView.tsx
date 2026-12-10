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
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { AppState, Energy, Priority, RecurringRule } from "@/lib/types";
import {
  fmtDuration,
  protectedFamilyMinutes,
  ruleWeeklyMinutes,
} from "@/lib/automation";

interface RulesViewProps {
  state: AppState;
  update: (fn: (s: AppState) => AppState) => void;
}

const WEEKDAYS = [
  { value: 1, label: "Mon" },
  { value: 2, label: "Tue" },
  { value: 3, label: "Wed" },
  { value: 4, label: "Thu" },
  { value: 5, label: "Fri" },
  { value: 6, label: "Sat" },
  { value: 0, label: "Sun" },
];

const PRIORITIES: Priority[] = ["P1", "P2", "P3"];

function weekdayLabel(days: number[]): string {
  const set = new Set(days);
  return WEEKDAYS.filter((d) => set.has(d.value))
    .map((d) => d.label)
    .join(", ");
}

export function RulesView({ state, update }: RulesViewProps) {
  const [title, setTitle] = useState("");
  const [laneId, setLaneId] = useState(state.lanes[0]?.id ?? "consulting");
  const [priority, setPriority] = useState<Priority>("P2");
  const [energy, setEnergy] = useState<Energy>("deep");
  const [estimate, setEstimate] = useState(30);
  const [weekdays, setWeekdays] = useState<number[]>([1]);
  const [needsBusinessHours, setNeedsBusinessHours] = useState(false);

  const laneById = useMemo(() => {
    const map = new Map<string, { name: string; color: string }>();
    for (const l of state.lanes) map.set(l.id, { name: l.name, color: l.color });
    return map;
  }, [state.lanes]);

  const scheduledByLane = useMemo(() => ruleWeeklyMinutes(state), [state]);
  const familyProtected = useMemo(() => protectedFamilyMinutes(state), [state]);

  const toggleWeekday = (day: number) => {
    setWeekdays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const addRule = () => {
    const trimmed = title.trim();
    if (!trimmed || weekdays.length === 0) return;
    const rule: RecurringRule = {
      id: crypto.randomUUID(),
      title: trimmed,
      laneId,
      weekdays: [...weekdays].sort((a, b) => a - b),
      estimateMin: estimate,
      priority,
      energy,
      enabled: true,
      needsBusinessHours,
    };
    update((s) => ({ ...s, rules: [...s.rules, rule] }));
    setTitle("");
    setNeedsBusinessHours(false);
  };

  const toggleEnabled = (rule: RecurringRule) => {
    update((s) => ({
      ...s,
      rules: s.rules.map((r) =>
        r.id === rule.id ? { ...r, enabled: !r.enabled } : r
      ),
    }));
  };

  const removeRule = (id: string) => {
    update((s) => ({ ...s, rules: s.rules.filter((r) => r.id !== id) }));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-bold sm:text-3xl">
          Recurring rules
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Rules generate today's tasks on first open. Toggle any rule off to
          pause it.
        </p>
      </div>

      <Card className="shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Scheduled vs weekly budget</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {state.lanes.map((lane) => {
            const scheduled =
              lane.id === "family"
                ? familyProtected
                : scheduledByLane[lane.id] ?? 0;
            const budget =
              state.settings.weeklyBudgetByLane[lane.id] ?? lane.weeklyBudgetMin;
            const over = scheduled > budget;
            const pct = budget > 0 ? Math.min(100, (scheduled / budget) * 100) : 0;
            return (
              <div key={lane.id} className="space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium">{lane.name}</span>
                  <span
                    className={cn(
                      "tabular-nums",
                      over
                        ? "font-semibold text-rose-600 dark:text-rose-400"
                        : "text-muted-foreground"
                    )}
                  >
                    {fmtDuration(scheduled)} / {fmtDuration(budget)}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: over ? "#e11d48" : lane.color,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      <Card className="shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Add a rule</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="rule-title">Title</Label>
            <Input
              id="rule-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Outreach — 5 messages"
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
              <Select value={energy} onValueChange={(v) => setEnergy(v as Energy)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="deep">Deep</SelectItem>
                  <SelectItem value="light">Light</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rule-min">Minutes</Label>
              <Input
                id="rule-min"
                type="number"
                min={5}
                step={5}
                value={estimate}
                onChange={(e) =>
                  setEstimate(Math.max(5, Number(e.target.value) || 5))
                }
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Days</Label>
            <div className="flex flex-wrap gap-2">
              {WEEKDAYS.map((d) => (
                <button
                  key={d.value}
                  type="button"
                  onClick={() => toggleWeekday(d.value)}
                  className={cn(
                    "rounded-lg border px-3 py-1.5 text-sm font-medium transition",
                    weekdays.includes(d.value)
                      ? "border-teal-600 bg-teal-600 text-white"
                      : "border-input bg-background hover:bg-muted"
                  )}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm">
            <Checkbox
              checked={needsBusinessHours}
              onCheckedChange={(v) => setNeedsBusinessHours(v === true)}
            />
            Needs business hours
          </label>

          <Button onClick={addRule} disabled={!title.trim() || weekdays.length === 0}>
            Add rule
          </Button>
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2">
        {state.rules.length === 0 ? (
          <Card className="border-dashed sm:col-span-2">
            <CardContent className="py-10 text-center text-sm text-muted-foreground">
              No rules yet. Add one above to start auto-planning your week.
            </CardContent>
          </Card>
        ) : (
          state.rules.map((rule) => {
            const lane = laneById.get(rule.laneId);
            return (
              <Card
                key={rule.id}
                className={cn(
                  "border-l-4 shadow-sm transition hover:shadow-md",
                  !rule.enabled && "opacity-60"
                )}
                style={{ borderLeftColor: lane?.color ?? "#0d9488" }}
              >
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-base leading-snug">
                      {rule.title}
                    </CardTitle>
                    <Switch
                      checked={rule.enabled}
                      onCheckedChange={() => toggleEnabled(rule)}
                      aria-label={`Toggle ${rule.title}`}
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Badge
                      variant="secondary"
                      className="text-xs"
                      style={{
                        backgroundColor: lane ? `${lane.color}1a` : undefined,
                        color: lane?.color,
                      }}
                    >
                      {lane?.name ?? rule.laneId}
                    </Badge>
                    <Badge variant="outline" className="text-xs">
                      {rule.priority}
                    </Badge>
                    <Badge variant="outline" className="text-xs">
                      {rule.energy === "deep" ? "Deep" : "Light"}
                    </Badge>
                    {rule.needsBusinessHours && (
                      <Badge variant="outline" className="text-xs">
                        Business hours
                      </Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="flex items-center justify-between pt-0">
                  <div className="text-xs text-muted-foreground">
                    <p>{weekdayLabel(rule.weekdays)}</p>
                    <p>{fmtDuration(rule.estimateMin)}</p>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => removeRule(rule.id)}
                  >
                    Delete
                  </Button>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}

export default RulesView;