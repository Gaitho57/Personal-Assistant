import { useEffect, useMemo, useState } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import type { AppState } from "@/lib/types";
import { fmtDuration, todayISO, weekStartISO } from "@/lib/automation";

interface ReviewViewProps {
  state: AppState;
  update: (fn: (s: AppState) => AppState) => void;
}

const PROMPTS = [
  "What moved the income-generating work forward this week?",
  "Where did time leak into low-weight lanes?",
  "What will you protect next week, no matter what?",
  "One thing to park or drop entirely?",
];

function computeStreak(state: AppState): number {
  const doneDays = new Set(
    state.dailyLogs.filter((d) => d.tasksDone > 0).map((d) => d.date)
  );
  let streak = 0;
  const cursor = new Date();
  for (let i = 0; i < 365; i++) {
    const iso = cursor.toISOString().slice(0, 10);
    if (doneDays.has(iso)) {
      streak += 1;
    } else if (i > 0) {
      break;
    }
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function ReviewView({ state, update }: ReviewViewProps) {
  const weekStart = weekStartISO(todayISO());
  const existing = useMemo(
    () => state.reviews.find((r) => r.weekStart === weekStart),
    [state.reviews, weekStart]
  );

  const [answers, setAnswers] = useState<string[]>(
    existing?.answers ?? PROMPTS.map(() => "")
  );

  useEffect(() => {
    setAnswers(existing?.answers ?? PROMPTS.map(() => ""));
  }, [existing]);

  const laneById = useMemo(() => {
    const map = new Map<string, { name: string; color: string }>();
    for (const l of state.lanes) map.set(l.id, { name: l.name, color: l.color });
    return map;
  }, [state.lanes]);

  const weekSessions = useMemo(
    () => state.focusSessions.filter((s) => s.startedAt.slice(0, 10) >= weekStart),
    [state.focusSessions, weekStart]
  );

  const focusByLane = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of weekSessions) {
      map.set(s.laneId, (map.get(s.laneId) ?? 0) + s.minutes);
    }
    return map;
  }, [weekSessions]);

  const doneByLane = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of state.tasks) {
      if (t.status !== "done") continue;
      map.set(t.laneId, (map.get(t.laneId) ?? 0) + 1);
    }
    return map;
  }, [state.tasks]);

  const streak = computeStreak(state);

  const save = () => {
    update((s) => {
      const others = s.reviews.filter((r) => r.weekStart !== weekStart);
      return {
        ...s,
        reviews: [
          ...others,
          { weekStart, answers, savedAt: Date.now() },
        ],
      };
    });
  };

  const outreach = state.outreach ?? {
    messagesSent: 0,
    replies: 0,
    meetingsBooked: 0,
  };
  const activeReports = (state.reports ?? []).filter(
    (r) => r.status !== "done"
  ).length;
  const contactStages = Object.entries(state.contactsByStage ?? {});

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-bold sm:text-3xl">
            Weekly review
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Week of {weekStart}
          </p>
        </div>
        <div className="rounded-2xl bg-teal-600 px-5 py-3 text-white shadow-sm">
          <p className="text-2xl font-bold leading-none">{streak}</p>
          <p className="text-xs text-teal-50">day streak</p>
        </div>
      </div>

      <Card className="shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Focus minutes vs budget</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {state.lanes.map((lane) => {
            const used = focusByLane.get(lane.id) ?? 0;
            const budget =
              state.settings.weeklyBudgetByLane[lane.id] ?? lane.weeklyBudgetMin;
            const pct = budget > 0 ? Math.min(100, (used / budget) * 100) : 0;
            return (
              <div key={lane.id} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium">{lane.name}</span>
                  <span className="text-muted-foreground">
                    {fmtDuration(used)} / {fmtDuration(budget)} ·{" "}
                    {doneByLane.get(lane.id) ?? 0} done
                  </span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: lane.color,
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
          <CardTitle className="text-lg">Pipeline &amp; outreach</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl bg-teal-50 p-3">
              <p className="text-xl font-bold text-teal-800">
                {outreach.messagesSent}
              </p>
              <p className="text-xs text-teal-700">messages sent</p>
            </div>
            <div className="rounded-xl bg-teal-50 p-3">
              <p className="text-xl font-bold text-teal-800">
                {outreach.replies}
              </p>
              <p className="text-xs text-teal-700">replies</p>
            </div>
            <div className="rounded-xl bg-teal-50 p-3">
              <p className="text-xl font-bold text-teal-800">
                {outreach.meetingsBooked}
              </p>
              <p className="text-xs text-teal-700">meetings booked</p>
            </div>
            <div className="rounded-xl bg-teal-50 p-3">
              <p className="text-xl font-bold text-teal-800">
                {activeReports}
              </p>
              <p className="text-xs text-teal-700">active reports</p>
            </div>
          </div>

          <div>
            <p className="mb-2 text-sm font-medium">Contacts by stage</p>
            {contactStages.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No contacts tracked yet.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {contactStages.map(([stage, count]) => (
                  <span
                    key={stage}
                    className="rounded-full bg-muted px-3 py-1 text-xs font-medium"
                  >
                    {stage}: {count}
                  </span>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Reflection</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          {PROMPTS.map((prompt, i) => (
            <div key={prompt} className="space-y-1.5">
              <Label htmlFor={`prompt-${i}`} className="text-sm font-medium">
                {prompt}
              </Label>
              <Textarea
                id={`prompt-${i}`}
                value={answers[i] ?? ""}
                onChange={(e) =>
                  setAnswers((prev) => {
                    const next = [...prev];
                    next[i] = e.target.value;
                    return next;
                  })
                }
                rows={3}
                placeholder="Write freely…"
              />
            </div>
          ))}
          <Button onClick={save}>Save reflection</Button>
        </CardContent>
      </Card>
    </div>
  );
}

export default ReviewView;