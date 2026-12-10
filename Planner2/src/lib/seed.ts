import type {
  AppState,
  Lane,
  MessageTemplate,
  RecurringRule,
  Settings,
} from "@/lib/types";
import { defaultAvailability } from "@/lib/automation";

export const SEED_VERSION = 4;

export const DEFAULT_SETTINGS: Settings = {
  dayStartMin: 6 * 60,
  dayEndMin: 22 * 60,
  lunchStartMin: 12 * 60,
  lunchEndMin: 13 * 60,
  dailyCapMin: 8 * 60,
  weeklyBudgetByLane: {},
  theme: "light",
  availability: defaultAvailability(),
};

export const DEFAULT_LANES: Lane[] = [
  { id: "consulting", name: "Consulting", color: "#0d9488", weight: 1, weeklyBudgetMin: 300 },
  { id: "ecosense", name: "EcoSense", color: "#2563eb", weight: 2, weeklyBudgetMin: 150 },
  { id: "dev-gis", name: "Dev & GIS", color: "#7c3aed", weight: 3, weeklyBudgetMin: 180 },
  { id: "agribusiness", name: "Agribusiness & land", color: "#16a34a", weight: 4, weeklyBudgetMin: 240 },
  { id: "car-home", name: "Car & home", color: "#ea580c", weight: 5, weeklyBudgetMin: 120 },
  { id: "family", name: "Family & household", color: "#db2777", weight: 1, weeklyBudgetMin: 1440 },
  { id: "creative", name: "Creative & leisure", color: "#ca8a04", weight: 6, weeklyBudgetMin: 180 },
  { id: "admin", name: "Admin", color: "#475569", weight: 3, weeklyBudgetMin: 60 },
  { id: "career", name: "Career pipeline", color: "#0891b2", weight: 7, weeklyBudgetMin: 60, optional: true },
];

export const DEFAULT_RULES: RecurringRule[] = [
  { id: "rule-outreach", title: "Outreach — 5 messages", laneId: "consulting", weekdays: [1, 3], estimateMin: 45, priority: "P1", energy: "light", enabled: true },
  { id: "rule-creative-mon", title: "Creative block", laneId: "creative", weekdays: [1], estimateMin: 30, priority: "P3", energy: "light", enabled: true },
  { id: "rule-ecosense-core", title: "EcoSense core stabilisation", laneId: "ecosense", weekdays: [2, 4], estimateMin: 60, priority: "P1", energy: "deep", enabled: true },
  { id: "rule-dev-tue-thu", title: "Dev & GIS practice", laneId: "dev-gis", weekdays: [2, 4], estimateMin: 45, priority: "P2", energy: "deep", enabled: true },
  { id: "rule-weekly-review", title: "Weekly review", laneId: "admin", weekdays: [5], estimateMin: 30, priority: "P2", energy: "light", enabled: true },
  { id: "rule-deep-report", title: "Deep report block", laneId: "consulting", weekdays: [6], estimateMin: 180, priority: "P1", energy: "deep", enabled: true },
  { id: "rule-ecosense-validation", title: "EcoSense validation action", laneId: "ecosense", weekdays: [6], estimateMin: 30, priority: "P2", energy: "light", enabled: true, needsBusinessHours: true },
  { id: "rule-plot-planning", title: "Plot planning & agri work", laneId: "agribusiness", weekdays: [6], estimateMin: 120, priority: "P2", energy: "light", enabled: true },
  { id: "rule-car-home", title: "Car & home maintenance", laneId: "car-home", weekdays: [6], estimateMin: 90, priority: "P3", energy: "light", enabled: true },
  { id: "rule-meal-planning", title: "Meal planning", laneId: "family", weekdays: [0], estimateMin: 60, priority: "P2", energy: "light", enabled: true },
  { id: "rule-dev-sun", title: "Dev & GIS practice", laneId: "dev-gis", weekdays: [0], estimateMin: 90, priority: "P2", energy: "deep", enabled: true },
  { id: "rule-creative-sun", title: "Creative block", laneId: "creative", weekdays: [0], estimateMin: 60, priority: "P3", energy: "light", enabled: true },
  { id: "rule-plan-next-week", title: "Plan next week", laneId: "admin", weekdays: [0], estimateMin: 30, priority: "P2", energy: "light", enabled: true },
];

export const DEFAULT_TEMPLATES: MessageTemplate[] = [
  {
    id: "tpl-lead-expert",
    label: "Lead Expert intro",
    body: "Hi [Name], I'm an environmental consultant based in [Area]. I support lead experts with EIA/ESIA drafting and audit reports on tight turnarounds. Would you be open to a short call to see if I can help on your current pipeline?",
  },
  {
    id: "tpl-architect",
    label: "Architect outreach",
    body: "Hi [Name], I work with architects in [Area] on NEMA-compliant EIA/ESIA documentation. If you have projects needing environmental approvals, I can handle the report drafting end-to-end. Happy to share a sample — interested?",
  },
  {
    id: "tpl-driller",
    label: "Driller partnership",
    body: "Hi [Name], I'm reaching out to borehole drillers in [Area]. I handle the environmental documentation side for drilling projects so your clients stay compliant. Could we explore a referral arrangement?",
  },
  {
    id: "tpl-followup",
    label: "Follow-up",
    body: "Hi [Name], just following up on my earlier note about environmental consultancy support in [Area]. No pressure at all — happy to send a one-page overview if useful.",
  },
];

export function createInitialState(): AppState {
  const weeklyBudgetByLane: Record<string, number> = {};
  for (const lane of DEFAULT_LANES) {
    weeklyBudgetByLane[lane.id] = lane.weeklyBudgetMin;
  }
  return {
    lanes: DEFAULT_LANES,
    tasks: [],
    rules: DEFAULT_RULES,
    focusSessions: [],
    dailyLogs: [],
    reviews: [],
    settings: { ...DEFAULT_SETTINGS, weeklyBudgetByLane },
    contacts: [],
    templates: DEFAULT_TEMPLATES,
    reports: [],
    outreach: {
      messagesSent: 0,
      replies: 0,
      meetingsBooked: 0,
      counterDate: "",
    },
    lastGeneratedDate: undefined,
    seedVersion: SEED_VERSION,
  };
}