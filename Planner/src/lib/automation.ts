import type {
  AppState,
  DayAvailability,
  Energy,
  Lane,
  Priority,
  ProtectedBlock,
  RecurringRule,
  ReportJob,
  Task,
} from "@/lib/types";

export function todayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function addDaysISO(dateISO: string, days: number): string {
  const base =
    typeof dateISO === "string" && dateISO.length > 0
      ? new Date(`${dateISO}T00:00:00`)
      : new Date();
  base.setDate(base.getDate() + days);
  const y = base.getFullYear();
  const m = String(base.getMonth() + 1).padStart(2, "0");
  const d = String(base.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function daysUntil(dateISO: string | undefined | null): number {
  if (typeof dateISO !== "string" || dateISO.length === 0) return 0;
  const target = new Date(`${dateISO}T00:00:00`).getTime();
  const today = new Date(`${todayISO()}T00:00:00`).getTime();
  return Math.round((target - today) / (24 * 60 * 60 * 1000));
}

export function weekStartISO(dateISO?: string): string {
  const base =
    typeof dateISO === "string" && dateISO.length > 0
      ? new Date(`${dateISO}T00:00:00`)
      : new Date();
  const day = base.getDay();
  const diff = day === 0 ? -6 : 1 - day; // Monday start
  base.setDate(base.getDate() + diff);
  const y = base.getFullYear();
  const m = String(base.getMonth() + 1).padStart(2, "0");
  const d = String(base.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseClock24(value: string | undefined | null): number {
  if (typeof value !== "string") return 0;
  const parts = value.split(":");
  const h = Number(parts[0]);
  const m = Number(parts[1]);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

export function fmtClock(min: number): string {
  const total = ((Math.round(min) % 1440) + 1440) % 1440;
  const h24 = Math.floor(total / 60);
  const m = total % 60;
  const ampm = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${ampm}`;
}

export function fmtDuration(min: number): string {
  const total = Math.max(0, Math.round(min));
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function weekdayOf(dateISO: string | undefined | null): number {
  if (typeof dateISO !== "string" || dateISO.length === 0) {
    return new Date().getDay();
  }
  const parts = dateISO.split("-");
  if (parts.length !== 3) return new Date().getDay();
  const y = Number(parts[0]);
  const m = Number(parts[1]);
  const d = Number(parts[2]);
  if (Number.isNaN(y) || Number.isNaN(m) || Number.isNaN(d)) {
    return new Date().getDay();
  }
  return new Date(y, m - 1, d).getDay();
}

export function defaultAvailability(weekday: number): DayAvailability {
  const weekend = weekday === 0 || weekday === 6;
  if (weekend) {
    return {
      weekday,
      startMin: 6 * 60,
      endMin: 22 * 60,
      capMin: 480,
      protectedBlocks: [
        {
          id: `pb-${weekday}-family`,
          label: "Family time",
          startMin: 14 * 60,
          endMin: 20 * 60,
        },
      ],
    };
  }
  return {
    weekday,
    startMin: 6 * 60,
    endMin: 22 * 60,
    capMin: 120,
    protectedBlocks: [
      {
        id: `pb-${weekday}-commute-am`,
        label: "Commute",
        startMin: 6 * 60,
        endMin: 8 * 60,
      },
      {
        id: `pb-${weekday}-external`,
        label: "External work",
        startMin: 8 * 60,
        endMin: 17 * 60,
      },
      {
        id: `pb-${weekday}-commute-pm`,
        label: "Commute",
        startMin: 17 * 60,
        endMin: 18 * 60,
      },
      {
        id: `pb-${weekday}-family`,
        label: "Family time",
        startMin: 18 * 60,
        endMin: 20 * 60,
      },
    ],
  };
}

/**
 * Coerces any value into an array. Handles arrays, object-keyed maps
 * (e.g. {"0": {...}}), and null/undefined/malformed values.
 */
function asArray<T>(value: unknown): T[] {
  if (Array.isArray(value)) return value as T[];
  if (value && typeof value === "object") {
    return Object.values(value as Record<string, T>);
  }
  return [];
}

/**
 * Coerces a value into an array of weekday numbers (0-6), dropping
 * anything that isn't a valid integer in range.
 */
function asWeekdays(value: unknown): number[] {
  const arr = asArray<unknown>(value);
  const out: number[] = [];
  for (const v of arr) {
    const n = typeof v === "number" ? v : Number(v);
    if (Number.isInteger(n) && n >= 0 && n <= 6 && !out.includes(n)) {
      out.push(n);
    }
  }
  return out;
}

/**
 * Normalises a possibly-malformed persisted state into a safe AppState.
 * Every collection is coerced to an array; missing settings get defaults.
 */
export function normalizeState(input: unknown): AppState {
  const raw = (input && typeof input === "object" ? input : {}) as Partial<
    AppState
  >;

  const settings = (raw.settings && typeof raw.settings === "object"
    ? raw.settings
    : {}) as Partial<AppState["settings"]>;

  const rules = asArray<RecurringRule>(raw.recurringRules).map((rule) => ({
    ...rule,
    weekdays: asWeekdays(rule?.weekdays),
  }));

  return {
    lanes: asArray<Lane>(raw.lanes),
    tasks: asArray<Task>(raw.tasks),
    recurringRules: rules,
    focusSessions: asArray<AppState["focusSessions"][number]>(
      raw.focusSessions
    ),
    dailyLogs: asArray<AppState["dailyLogs"][number]>(raw.dailyLogs),
    contacts: asArray<AppState["contacts"][number]>(raw.contacts),
    reportJobs: asArray<AppState["reportJobs"][number]>(raw.reportJobs),
    reviews: asArray<AppState["reviews"][number]>(raw.reviews),
    settings: {
      dayStartMin:
        typeof settings.dayStartMin === "number" ? settings.dayStartMin : 6 * 60,
      dayEndMin:
        typeof settings.dayEndMin === "number" ? settings.dayEndMin : 22 * 60,
      lunchStartMin:
        typeof settings.lunchStartMin === "number"
          ? settings.lunchStartMin
          : 12 * 60,
      lunchEndMin:
        typeof settings.lunchEndMin === "number"
          ? settings.lunchEndMin
          : 13 * 60,
      dailyCapMin:
        typeof settings.dailyCapMin === "number" ? settings.dailyCapMin : 120,
      theme: settings.theme === "dark" ? "dark" : "light",
      availability: asArray<DayAvailability>(settings.availability),
      weeklyBudgetByLane:
        settings.weeklyBudgetByLane &&
        typeof settings.weeklyBudgetByLane === "object"
          ? settings.weeklyBudgetByLane
          : {},
    },
  };
}

/**
 * Reads the availability entry for a weekday from settings, tolerating both
 * array and object-keyed shapes (and missing/malformed values).
 */
function readAvailability(
  state: AppState,
  weekday: number
): DayAvailability {
  const raw = state.settings?.availability as unknown;
  let entry: DayAvailability | undefined;

  if (Array.isArray(raw)) {
    entry = raw.find((a) => a && a.weekday === weekday);
  } else if (raw && typeof raw === "object") {
    const obj = raw as Record<string, DayAvailability>;
    entry = obj[String(weekday)] ?? obj[weekday as unknown as string];
  }

  if (!entry || typeof entry !== "object") {
    return defaultAvailability(weekday);
  }

  return {
    weekday,
    startMin:
      typeof entry.startMin === "number" ? entry.startMin : 6 * 60,
    endMin: typeof entry.endMin === "number" ? entry.endMin : 22 * 60,
    capMin: typeof entry.capMin === "number" ? entry.capMin : 120,
    protectedBlocks: Array.isArray(entry.protectedBlocks)
      ? entry.protectedBlocks
      : defaultAvailability(weekday).protectedBlocks,
  };
}

/**
 * Public, safe accessor for a single weekday's availability. Always returns
 * a valid DayAvailability, regardless of the persisted shape.
 */
export function availabilityForWeekday(
  state: AppState,
  weekday: number
): DayAvailability {
  return readAvailability(state, weekday);
}

export function availabilityFor(
  state: AppState,
  dateISO: string
): DayAvailability {
  const weekday = weekdayOf(dateISO);
  return readAvailability(state, weekday);
}

export function availableThisWeekMin(state: AppState): number {
  let total = 0;
  for (let wd = 0; wd < 7; wd++) {
    const day = readAvailability(state, wd);
    const span = Math.max(0, day.endMin - day.startMin);
    const blocked = day.protectedBlocks.reduce(
      (sum, b) => sum + Math.max(0, b.endMin - b.startMin),
      0
    );
    const free = Math.max(0, span - blocked);
    total += Math.min(day.capMin, free);
  }
  return total;
}

export function ruleWeeklyMinutes(rule: RecurringRule | undefined | null): number {
  if (!rule) return 0;
  const days = asWeekdays(rule.weekdays);
  const estimate =
    typeof rule.estimateMin === "number" && rule.estimateMin > 0
      ? rule.estimateMin
      : 0;
  return days.length * estimate;
}

export function protectedFamilyMinutes(state: AppState): number {
  let total = 0;
  for (let wd = 0; wd < 7; wd++) {
    const day = readAvailability(state, wd);
    for (const b of day.protectedBlocks) {
      if (/family/i.test(b.label)) {
        total += Math.max(0, b.endMin - b.startMin);
      }
    }
  }
  return total;
}

export function reportTurnaroundDays(job: ReportJob): number {
  if (!job.startedAt) return 0;
  const start = new Date(job.startedAt).getTime();
  const end = job.completedAt ? new Date(job.completedAt).getTime() : Date.now();
  return Math.max(0, Math.round((end - start) / (24 * 60 * 60 * 1000)));
}

export function reportAtRisk(job: ReportJob): boolean {
  if (job.status === "done") return false;
  const remaining = daysUntil(job.deadline);
  return remaining <= 2;
}

const PRIORITY_ORDER: Record<Priority, number> = { P1: 0, P2: 1, P3: 2 };

export function generateForDate(state: AppState, dateISO: string): AppState {
  const weekday = weekdayOf(dateISO);
  const rules = asArray<RecurringRule>(state.recurringRules);
  const tasks = asArray<Task>(state.tasks);

  const existing = new Set(
    tasks
      .filter((t) => t.dueDate === dateISO && t.recurringRuleId)
      .map((t) => t.recurringRuleId as string)
  );

  const generated: Task[] = [];
  for (const rule of rules) {
    if (!rule || !rule.enabled) continue;
    const days = asWeekdays(rule.weekdays);
    if (!days.includes(weekday)) continue;
    if (existing.has(rule.id)) continue;
    generated.push({
      id: crypto.randomUUID(),
      title: rule.title,
      laneId: rule.laneId,
      priority: rule.priority,
      estimateMin: rule.estimateMin,
      energy: rule.energy,
      dueDate: dateISO,
      status: "todo",
      createdAt: Date.now(),
      recurringRuleId: rule.id,
      source: "recurring",
    });
  }

  const rolled: Task[] = [];
  const cutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
  for (const t of tasks) {
    if (!t) continue;
    if (t.status === "done" || t.parked) continue;
    if (t.dueDate >= dateISO) continue;
    if (t.recurringRuleId) continue;
    if (t.createdAt < cutoff) continue;
    rolled.push({ ...t, dueDate: dateISO });
  }

  if (generated.length === 0 && rolled.length === 0) return state;

  const rolledIds = new Set(rolled.map((t) => t.id));
  const kept = tasks.filter((t) => !rolledIds.has(t.id));

  return {
    ...state,
    tasks: [...kept, ...rolled, ...generated],
  };
}

export interface ScheduleBlock {
  kind: "task" | "protected" | "lunch" | "buffer";
  startMin: number;
  endMin: number;
  label: string;
  task?: Task;
}

export interface DayPlan {
  blocks: ScheduleBlock[];
  protectedBlocks: ProtectedBlock[];
  plannedMin: number;
  capMin: number;
  overloaded: boolean;
}

export function scheduleDay(state: AppState, dateISO: string): DayPlan {
  const day = availabilityFor(state, dateISO);
  const protectedBlocks = day.protectedBlocks;

  const lunch: ProtectedBlock = {
    id: "lunch",
    label: "Lunch",
    startMin: state.settings.lunchStartMin,
    endMin: state.settings.lunchEndMin,
  };

  const busy: { startMin: number; endMin: number }[] = [
    ...protectedBlocks.map((b) => ({ startMin: b.startMin, endMin: b.endMin })),
    { startMin: lunch.startMin, endMin: lunch.endMin },
  ].sort((a, b) => a.startMin - b.startMin);

  const tasks = asArray<Task>(state.tasks).filter(
    (t) => t && t.dueDate === dateISO && t.status !== "done" && !t.parked
  );

  const laneWeight = new Map<string, number>();
  for (const lane of asArray<Lane>(state.lanes)) {
    if (lane) laneWeight.set(lane.id, lane.weight);
  }

  const sorted = [...tasks].sort((a, b) => {
    const p = PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
    if (p !== 0) return p;
    if (a.energy !== b.energy) return a.energy === "deep" ? -1 : 1;
    const wa = laneWeight.get(a.laneId) ?? 0;
    const wb = laneWeight.get(b.laneId) ?? 0;
    return wb - wa;
  });

  const blocks: ScheduleBlock[] = [];
  let cursor = day.startMin;
  let plannedMin = 0;

  const isBusy = (start: number, end: number) =>
    busy.some((b) => start < b.endMin && end > b.startMin);

  const pushBusy = (from: number, to: number) => {
    for (const b of busy) {
      if (b.startMin >= from && b.endMin <= to) {
        const label =
          b.id === "lunch"
            ? "Lunch"
            : protectedBlocks.find((p) => p.id === b.id)?.label ?? "Protected";
        blocks.push({
          kind: b.id === "lunch" ? "lunch" : "protected",
          startMin: b.startMin,
          endMin: b.endMin,
          label,
        });
      }
    }
  };

  for (const task of sorted) {
    let placed = false;
    let probe = cursor;
    while (probe + task.estimateMin <= day.endMin) {
      const end = probe + task.estimateMin;
      if (!isBusy(probe, end)) {
        pushBusy(cursor, probe);
        blocks.push({
          kind: "task",
          startMin: probe,
          endMin: end,
          label: task.title,
          task,
        });
        plannedMin += task.estimateMin;
        cursor = end + 10;
        placed = true;
        break;
      }
      probe += 10;
    }
    if (!placed) {
      // couldn't fit; skip
    }
  }

  pushBusy(cursor, day.endMin);

  blocks.sort((a, b) => a.startMin - b.startMin);

  return {
    blocks,
    protectedBlocks,
    plannedMin,
    capMin: day.capMin,
    overloaded: plannedMin > day.capMin,
  };
}