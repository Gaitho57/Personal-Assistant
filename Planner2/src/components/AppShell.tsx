import type { ReactNode } from "react";
import { CalendarCheck, Timer, Repeat, ClipboardList, Settings } from "lucide-react";
import type { Tab } from "@/App";
import { cn } from "@/lib/utils";

const TABS: { id: Tab; label: string; icon: typeof CalendarCheck }[] = [
  { id: "today", label: "Today", icon: CalendarCheck },
  { id: "focus", label: "Focus", icon: Timer },
  { id: "rules", label: "Rules", icon: Repeat },
  { id: "review", label: "Review", icon: ClipboardList },
  { id: "settings", label: "Settings", icon: Settings },
];

export function AppShell({
  tab,
  onTab,
  children,
}: {
  tab: Tab;
  onTab: (t: Tab) => void;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-stone-50 text-stone-900 dark:bg-stone-950 dark:text-stone-100">
      <header className="sticky top-0 z-20 border-b border-stone-200 bg-stone-50/90 backdrop-blur dark:border-stone-800 dark:bg-stone-950/90">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-700 text-sm font-bold text-white">
              L
            </span>
            <span className="font-serif text-lg font-bold tracking-tight">Life OS</span>
          </div>
          <nav className="hidden gap-1 sm:flex" aria-label="Primary">
            {TABS.map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  onClick={() => onTab(t.id)}
                  aria-current={tab === t.id ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition",
                    tab === t.id
                      ? "bg-teal-700 text-white"
                      : "text-stone-600 hover:bg-stone-200/60 dark:text-stone-400 dark:hover:bg-stone-800"
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {t.label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 pb-24 sm:px-6 sm:pb-10">{children}</main>

      <nav
        className="fixed inset-x-0 bottom-0 z-20 border-t border-stone-200 bg-stone-50/95 backdrop-blur sm:hidden dark:border-stone-800 dark:bg-stone-950/95"
        aria-label="Primary mobile"
      >
        <div className="grid grid-cols-5">
          {TABS.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => onTab(t.id)}
                aria-current={tab === t.id ? "page" : undefined}
                className={cn(
                  "flex flex-col items-center gap-1 py-2.5 text-xs font-medium transition",
                  tab === t.id ? "text-teal-700 dark:text-teal-400" : "text-stone-500"
                )}
              >
                <Icon className="h-5 w-5" />
                {t.label}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}