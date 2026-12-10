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
  Contact,
  ContactArea,
  ContactChannel,
  ContactStage,
  ContactType,
  Task,
} from "@/lib/types";
import { addDaysISO, todayISO } from "@/lib/automation";

interface OutreachViewProps {
  state: AppState;
  update: (fn: (s: AppState) => AppState) => void;
}

const TYPES: ContactType[] = ["Lead Expert", "Architect", "Driller", "Other"];
const AREAS: ContactArea[] = ["Nairobi", "Machakos", "Kitengela", "Other"];
const CHANNELS: ContactChannel[] = ["Email", "WhatsApp"];
const STAGES: ContactStage[] = [
  "To contact",
  "Messaged",
  "Replied",
  "Meeting",
  "Proposal",
  "Won",
  "Dormant",
];

const TARGET = 5;

export function OutreachView({ state, update }: OutreachViewProps) {
  const today = todayISO();
  const [view, setView] = useState<"board" | "list">("board");
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState<string>("all");
  const [filterArea, setFilterArea] = useState<string>("all");
  const [copied, setCopied] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [type, setType] = useState<ContactType>("Lead Expert");
  const [area, setArea] = useState<ContactArea>("Nairobi");
  const [channel, setChannel] = useState<ContactChannel>("Email");
  const [stage, setStage] = useState<ContactStage>("To contact");
  const [notes, setNotes] = useState("");

  const counterToday =
    state.outreach.counterDate === today ? state.outreach.messagesSent : 0;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.contacts.filter((c) => {
      if (filterType !== "all" && c.type !== filterType) return false;
      if (filterArea !== "all" && c.area !== filterArea) return false;
      if (q && !c.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [state.contacts, search, filterType, filterArea]);

  const addContact = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const contact: Contact = {
      id: crypto.randomUUID(),
      name: trimmed,
      type,
      area,
      channel,
      stage,
      notes: notes.trim() || undefined,
    };
    update((s) => ({ ...s, contacts: [...s.contacts, contact] }));
    setName("");
    setNotes("");
  };

  const markMessaged = (contact: Contact) => {
    const nextFollowUp = addDaysISO(today, 5);
    update((s) => {
      const isNewDay = s.outreach.counterDate !== today;
      const messagesSent = isNewDay ? 1 : s.outreach.messagesSent + 1;
      const followUpTask: Task = {
        id: crypto.randomUUID(),
        title: `Follow up with ${contact.name}`,
        laneId: "consulting",
        priority: "P2",
        estimateMin: 15,
        energy: "light",
        dueDate: nextFollowUp,
        status: "todo",
        createdAt: Date.now(),
        source: "outreach",
      };
      return {
        ...s,
        contacts: s.contacts.map((c) =>
          c.id === contact.id
            ? { ...c, stage: "Messaged", lastContact: today, nextFollowUp }
            : c
        ),
        outreach: {
          ...s.outreach,
          messagesSent,
          counterDate: today,
        },
        tasks: [...s.tasks, followUpTask],
      };
    });
  };

  const setContactStage = (contact: Contact, next: ContactStage) => {
    update((s) => {
      let tasks = s.tasks;
      if (next === "Meeting") {
        tasks = [
          ...tasks,
          {
            id: crypto.randomUUID(),
            title: `Meeting with ${contact.name}`,
            laneId: "consulting",
            priority: "P1",
            estimateMin: 60,
            energy: "light",
            dueDate: today,
            status: "todo",
            needsBusinessHours: true,
            createdAt: Date.now(),
            source: "outreach",
          },
        ];
      }
      return {
        ...s,
        contacts: s.contacts.map((c) =>
          c.id === contact.id ? { ...c, stage: next } : c
        ),
        tasks,
      };
    });
  };

  const copyTemplate = async (id: string, body: string) => {
    const text = body
      .replace(/\[Name\]/g, "there")
      .replace(/\[Area\]/g, "Nairobi");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(id);
      window.setTimeout(() => setCopied(null), 1500);
    } catch {
      setCopied(null);
    }
  };

  const updateTemplate = (id: string, body: string) => {
    update((s) => ({
      ...s,
      templates: s.templates.map((t) => (t.id === id ? { ...t, body } : t)),
    }));
  };

  const dueFollowUps = useMemo(
    () =>
      state.contacts.filter(
        (c) => c.nextFollowUp && c.nextFollowUp <= today && c.stage !== "Won"
      ),
    [state.contacts, today]
  );

  const generateFollowUpTasks = () => {
    update((s) => {
      const existing = new Set(
        s.tasks
          .filter((t) => t.source === "outreach" && t.dueDate === today)
          .map((t) => t.title)
      );
      const newTasks: Task[] = [];
      for (const c of dueFollowUps) {
        const title = `Follow up with ${c.name}`;
        if (existing.has(title)) continue;
        newTasks.push({
          id: crypto.randomUUID(),
          title,
          laneId: "consulting",
          priority: "P2",
          estimateMin: 15,
          energy: "light",
          dueDate: today,
          status: "todo",
          createdAt: Date.now(),
          source: "outreach",
        });
      }
      return { ...s, tasks: [...s.tasks, ...newTasks] };
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-bold sm:text-3xl">
            Outreach
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Build the pipeline — 5 messages a day.
          </p>
        </div>
        <div className="rounded-2xl bg-teal-600 px-5 py-3 text-white shadow-sm">
          <p className="text-2xl font-bold leading-none">
            {counterToday}/{TARGET}
          </p>
          <p className="text-xs text-teal-50">messages today</p>
        </div>
      </div>

      {dueFollowUps.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-teal-300 bg-teal-50 p-4 dark:border-teal-700 dark:bg-teal-950">
          <p className="text-sm text-teal-900 dark:text-teal-100">
            {dueFollowUps.length} follow-up
            {dueFollowUps.length > 1 ? "s" : ""} due today.
          </p>
          <Button size="sm" onClick={generateFollowUpTasks}>
            Add follow-up tasks
          </Button>
        </div>
      )}

      <Card className="shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Add contact</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="c-name">Name</Label>
              <Input
                id="c-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full name"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Select value={type} onValueChange={(v) => setType(v as ContactType)}>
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
              <Label>Area</Label>
              <Select value={area} onValueChange={(v) => setArea(v as ContactArea)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {AREAS.map((a) => (
                    <SelectItem key={a} value={a}>
                      {a}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Channel</Label>
              <Select
                value={channel}
                onValueChange={(v) => setChannel(v as ContactChannel)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CHANNELS.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Stage</Label>
              <Select
                value={stage}
                onValueChange={(v) => setStage(v as ContactStage)}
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
              <Label htmlFor="c-notes">Notes</Label>
              <Input
                id="c-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional"
              />
            </div>
          </div>
          <Button onClick={addContact} disabled={!name.trim()}>
            Add contact
          </Button>
        </CardContent>
      </Card>

      <Card className="shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Templates</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {state.templates.map((tpl) => (
            <div key={tpl.id} className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-medium">{tpl.label}</Label>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => copyTemplate(tpl.id, tpl.body)}
                >
                  {copied === tpl.id ? "Copied" : "Copy"}
                </Button>
              </div>
              <Textarea
                value={tpl.body}
                onChange={(e) => updateTemplate(tpl.id, e.target.value)}
                rows={3}
              />
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex gap-1 rounded-lg border p-1">
          <button
            onClick={() => setView("board")}
            className={cn(
              "rounded-md px-3 py-1 text-sm font-medium transition",
              view === "board" ? "bg-teal-600 text-white" : "hover:bg-muted"
            )}
          >
            Board
          </button>
          <button
            onClick={() => setView("list")}
            className={cn(
              "rounded-md px-3 py-1 text-sm font-medium transition",
              view === "list" ? "bg-teal-600 text-white" : "hover:bg-muted"
            )}
          >
            List
          </button>
        </div>
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search names…"
          className="max-w-xs"
        />
        <Select value={filterType} onValueChange={setFilterType}>
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All types</SelectItem>
            {TYPES.map((t) => (
              <SelectItem key={t} value={t}>
                {t}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={filterArea} onValueChange={setFilterArea}>
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All areas</SelectItem>
            {AREAS.map((a) => (
              <SelectItem key={a} value={a}>
                {a}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {state.contacts.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            No contacts yet. Add your first lead expert, architect or driller
            above.
          </CardContent>
        </Card>
      ) : view === "board" ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {STAGES.map((s) => {
            const items = filtered.filter((c) => c.stage === s);
            return (
              <div key={s} className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold">{s}</h3>
                  <Badge variant="secondary" className="text-xs">
                    {items.length}
                  </Badge>
                </div>
                {items.length === 0 ? (
                  <p className="rounded-lg border border-dashed p-3 text-xs text-muted-foreground">
                    Empty
                  </p>
                ) : (
                  items.map((c) => (
                    <Card key={c.id} className="shadow-sm">
                      <CardContent className="space-y-2 p-3">
                        <p className="font-medium leading-snug">{c.name}</p>
                        <div className="flex flex-wrap gap-1">
                          <Badge variant="outline" className="text-xs">
                            {c.type}
                          </Badge>
                          <Badge variant="outline" className="text-xs">
                            {c.area}
                          </Badge>
                          <Badge variant="outline" className="text-xs">
                            {c.channel}
                          </Badge>
                        </div>
                        {c.nextFollowUp && (
                          <p className="text-xs text-muted-foreground">
                            Follow up {c.nextFollowUp}
                          </p>
                        )}
                        <div className="flex flex-wrap gap-1 pt-1">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => markMessaged(c)}
                          >
                            Messaged
                          </Button>
                          <Select
                            value={c.stage}
                            onValueChange={(v) =>
                              setContactStage(c, v as ContactStage)
                            }
                          >
                            <SelectTrigger className="h-8 w-28 text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {STAGES.map((st) => (
                                <SelectItem key={st} value={st}>
                                  {st}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <Card className="shadow-sm">
          <CardContent className="p-0">
            <div className="divide-y">
              {filtered.length === 0 ? (
                <p className="p-6 text-center text-sm text-muted-foreground">
                  No contacts match your filters.
                </p>
              ) : (
                filtered.map((c) => (
                  <div
                    key={c.id}
                    className="flex flex-wrap items-center gap-3 p-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-medium leading-snug">{c.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {c.type} · {c.area} · {c.channel}
                        {c.nextFollowUp ? ` · follow up ${c.nextFollowUp}` : ""}
                      </p>
                    </div>
                    <Badge variant="secondary" className="text-xs">
                      {c.stage}
                    </Badge>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => markMessaged(c)}
                    >
                      Messaged
                    </Button>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default OutreachView;