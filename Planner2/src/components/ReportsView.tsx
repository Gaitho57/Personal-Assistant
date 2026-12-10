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
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type {
  AppState,
  Report,
  ReportStage,
  ReportType,
  Task,
} from "@/lib/types";
import {
  daysUntil,
  reportAtRisk,
  reportTurnaroundDays,
  todayISO,
} from "@/lib/automation";

interface ReportsViewProps {
  state: AppState;
  update: (fn: (s: AppState) => AppState) => void;
}

const TYPES: ReportType[] = ["EIA", "ESIA", "Audit"];
const STAGES: ReportStage[] = [
  "Scoping",
  "Site visit",
  "Drafting",
  "Review",
  "Submitted",
  "Revisions",
  "Closed",
];

const STAGE_TONE: Record<ReportStage, string> = {
  Scoping: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200",
  "Site visit": "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-200",
  Drafting: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200",
  Review: "bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-200",
  Submitted: "bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-200",
  Revisions: "bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-200",
  Closed: "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400",
};

export function ReportsView({ state, update }: ReportsViewProps) {
  const today = todayISO();

  const [client, setClient] = useState("");
  const [type, setType] = useState<ReportType>("EIA");
  const [stage, setStage] = useState<ReportStage>("Scoping");
  const [startDate, setStartDate] = useState(today);
  const [deadline, setDeadline] = useState("");
  const [fee, setFee] = useState("");
  const [notes, setNotes] = useState("");

  const active = useMemo(
    () => state.reports.filter((r) => r.stage !== "Closed"),
    [state.reports]
  );

  const atRiskCount = useMemo(
    () => active.filter((r) => reportAtRisk(r)).length,
    [active]
  );

  const addReport = () => {
    const trimmed = client.trim();
    if (!trimmed || !deadline) return;
    const report: Report = {
      id: crypto.randomUUID(),
      client: trimmed,
      type,
      stage,
      startDate,
      deadline,
      notes: notes.trim() || undefined,
      fee: fee ? Number(fee) : undefined,
    };
    update((s) => ({ ...s, reports: [...s.reports, report] }));
    setClient("");
    setDeadline("");
    setFee("");
    setNotes("");
    setStage("Scoping");
    setStartDate(today);
  };

  const setReportStage = (report: Report, next: ReportStage) => {
    update((s) => {
      let tasks = s.tasks;
      if (next === "Drafting") {
        const title = `Draft ${report.type} — ${report.client}`;
        const exists = tasks.some(
          (t) => t.title === title && t.status !== "done"
        );
        if (!exists) {
          const draftingTask: Task = {
            id: crypto.randomUUID(),
            title,
            laneId: "consulting",
            priority: "P1",
            estimateMin: 180,
            energy: "deep",
            dueDate: today,
            status: "todo",
            createdAt: Date.now(),
            source: "report",
          };
          tasks = [...tasks, draftingTask];
        }
      }
      return {
        ...s,
        reports: s.reports.map((r) =>
          r.id === report.id ? { ...r, stage: next } : r
        ),
        tasks,
      };
    });
  };

  const removeReport = (id: string) => {
    update((s) => ({ ...s, reports: s.reports.filter((r) => r.id !== id) }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-bold sm:text-3xl">Reports</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            EIA, ESIA and audit jobs on a 5–7 day turnaround.
          </p>
        </div>
        <div className="flex gap-3">
          <div className="rounded-2xl bg-teal-600 px-5 py-3 text-white shadow-sm">
            <p className="text-2xl font-bold leading-none">{active.length}</p>
            <p className="text-xs text-teal-50">active jobs</p>
          </div>
          <div
            className={cn(
              "rounded-2xl px-5 py-3 shadow-sm",
              atRiskCount > 0
                ? "bg-rose-600 text-white"
                : "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-200"
            )}
          >
            <p className="text-2xl font-bold leading-none">{atRiskCount}</p>
            <p
              className={cn(
                "text-xs",
                atRiskCount > 0 ? "text-rose-50" : "text-muted-foreground"
              )}
            >
              at risk
            </p>
          </div>
        </div>
      </div>

      <Card className="shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">New job</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="r-client">Client</Label>
              <Input
                id="r-client"
                value={client}
                onChange={(e) => setClient(e.target.value)}
                placeholder="Client name"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Select value={type} onValueChange={(v) => setType(v as ReportType)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Stage</Label>
              <Select
                value={stage}
                onValueChange={(v) => setStage(v as ReportStage)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STAGES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="r-start">Start date</Label>
              <Input
                id="r-start"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="r-deadline">Deadline</Label>
              <Input
                id="r-deadline"
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="r-fee">Fee (optional)</Label>
              <Input
                id="r-fee"
                type="number"
                value={fee}
                onChange={(e) => setFee(e.target.value)}
                placeholder="KES"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="r-notes">Notes</Label>
            <Textarea
              id="r-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              placeholder="Scope, contacts, site details…"
            />
          </div>
          <Button onClick={addReport} disabled={!client.trim() || !deadline}>
            Add job
          </Button>
        </CardContent>
      </Card>

      {state.reports.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            No jobs yet. Add your first EIA, ESIA or audit job above.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {state.reports.map((r) => {
            const remaining = daysUntil(r.deadline);
            const turnaround = reportTurnaroundDays(r);
            const risk = reportAtRisk(r);
            return (
              <Card key={r.id} className="shadow-sm">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <CardTitle className="truncate text-base">
                        {r.client}
                      </CardTitle>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {r.type} · started {r.startDate}
                      </p>
                    </div>
                    <Badge
                      className={cn("shrink-0 border-0", STAGE_TONE[r.stage])}
                    >
                      {r.stage}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex flex-wrap gap-2">
                    <span
                      className={cn(
                        "rounded-lg px-2.5 py-1 text-xs font-medium",
                        remaining < 0
                          ? "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-200"
                          : remaining <= 2
                            ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200"
                            : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      )}
                    >
                      {remaining < 0
                        ? `${Math.abs(remaining)}d overdue`
                        : remaining === 0
                          ? "Due today"
                          : `${remaining}d left`}
                    </span>
                    <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                      {turnaround}d turnaround
                    </span>
                    {r.fee ? (
                      <span className="rounded-lg bg-teal-50 px-2.5 py-1 text-xs font-medium text-teal-800 dark:bg-teal-950 dark:text-teal-200">
                        KES {r.fee.toLocaleString()}
                      </span>
                    ) : null}
                  </div>

                  {risk && (
                    <p className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-800 dark:border-rose-800 dark:bg-rose-950 dark:text-rose-200">
                      Risks the 5–7 day turnaround. Prioritise drafting.
                    </p>
                  )}

                  {r.notes && (
                    <p className="text-sm text-muted-foreground">{r.notes}</p>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Select
                      value={r.stage}
                      onValueChange={(v) => setReportStage(r, v as ReportStage)}
                    >
                      <SelectTrigger className="h-9 w-36 text-sm">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {STAGES.map((s) => (
                          <SelectItem key={s} value={s}>
                            {s}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => removeReport(r.id)}
                    >
                      Delete
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default ReportsView;