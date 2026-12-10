import { useEffect, useMemo, useState } from "react";
import { useAppState } from "@/lib/store";
import { cn } from "@/lib/utils";
import { TodayView } from "@/components/TodayView";
import { FocusView } from "@/components/FocusView";
import { RulesView } from "@/components/RulesView";
import { OutreachView } from "@/components/OutreachView";
import { ReportsView } from "@/components/ReportsView";
import { ReviewView } from "@/components/ReviewView";
import { SettingsView } from "@/components/SettingsView";
import { generateForDate } from "@/lib/automation";
import { todayISO } from "@/lib/automation";

type Tab = "today" | "focus" | "rules" | "outreach" | "reports" | "review" | "settings";

const TABS: { id: Tab; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "focus", label: "Focus" },
  { id: "rules", label: "Rules" },
  { id: "outreach", label: "Outreach" },
  { id: "reports", label: "Reports" },
  { id: "review", label: "Review" },
  { id: "settings", label: "Settings" },
];

export default function App() {
  const { state, update, replace } = useAppState();
  const [tab, setTab] = useState<Tab>("today");
  const [focusTaskId, setFocusTaskId] = useState<string | null>(null);

  const today = todayISO();

  useEffect(() => {
    update((s) => generateForDate(s, today));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [today]);

  useEffect(() => {
    const root = document.documentElement;
    if (state.settings.theme === "dark") root.classList.add("dark");
    else root.classList.remove("dark");
  }, [state.settings.theme]);

  const openFocusForTask = (taskId: string) => {
    setFocusTaskId(taskId);
    setTab("focus");
  };

  const body = useMemo(() => {
    switch (tab) {
      case "today":
        return (
          <TodayView
            state={state}
            update={update}
            onFocusTask={openFocusForTask}
          />
        );
      case "focus":
        return (
          <FocusView
            state={state}
            update={update}
            initialTaskId={focusTaskId}
            onConsumeInitialTask={() => setFocusTaskId(null)}
          />
        );
      case "rules":
        return <RulesView state={state} update={update} />;
      case "outreach":
        return <OutreachView state={state} update={update} />;
      case "reports":
        return <ReportsView state={state} update={update} />;
      case "review":
        return <ReviewView state={state} update={update} />;
      case "settings":
        return <SettingsView state={state} update={update} replace={replace} />;
      default:
        return null;
    }
  }, [tab, state, update, replace, focusTaskId]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-950/90">
        <div className="mx-auto flex max-w-5xl items-center gap-2 overflow-x-auto px-4 py-3">
          <span className="mr-2 shrink-0 font-serif text-lg font-bold text-teal-700 dark:text-teal-400">
            Life OS
          </span>
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                "shrink-0 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                tab === t.id
                  ? "bg-teal-600 text-white"
                  : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 pb-24">{body}</main>

      <nav className="fixed bottom-0 left-0 right-0 z-20 border-t border-slate-200 bg-white/95 backdrop-blur sm:hidden dark:border-slate-800 dark:bg-slate-950/95">
        <div className="flex justify-around">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                "flex-1 py-3 text-xs font-medium transition-colors",
                tab === t.id
                  ? "text-teal-700 dark:text-teal-400"
                  : "text-slate-500 dark:text-slate-400"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}