# Life OS — Phase 1

A personal life-operating-system for a Kenya-based environmental consultant, software developer and small-scale agribusiness planner. Local-first, offline-capable, single user.

## What's in Phase 1

- **Today view** — Top 3 priorities, auto-planned time-blocked schedule, task list with lane / priority (P1–P3) / estimate / energy, quick-add with keyboard support.
- **Automation engine** — recurring rules by weekday, toggleable, generating tasks on first open. Unfinished tasks roll over; stale recurring tasks (>7 days) are dropped.
- **Auto-scheduler** — deep work first, protected lunch and family blocks never overwritten, 10-minute buffers, lower-priority lanes fill remaining time, daily cap with overload warning.
- **Focus timer** — 25 / 50 / 90 minute presets tied to a task, logging focus minutes per lane.
- **Weekly review** — tasks done and focus minutes per lane vs weekly budget, streak counter, four guided reflection prompts.
- **EcoSense scope guard** — when adding an EcoSense task, prompts whether it stabilises the core or validates with a user, with a "Park it" option.

## Life areas (lanes)

Consulting · EcoSense · Dev & GIS · Agribusiness & land · Car & home · Family & household · Creative & leisure · Optional (off by default).

## Data model

`Lane`, `Task`, `RecurringRule`, `FocusSession`, `DailyLog`, `Settings` — see `src/lib/types.ts`.

## Running locally
