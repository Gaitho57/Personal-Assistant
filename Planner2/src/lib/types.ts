export type Priority = "P1" | "P2" | "P3";
export type Energy = "deep" | "light";
export type TaskStatus = "todo" | "done";

export interface Lane {
  id: string;
  name: string;
  color: string;
  weight: number;
  weeklyBudgetMin: number;
  optional?: boolean;
}

export interface Task {
  id: string;
  title: string;
  laneId: string;
  priority: Priority;
  estimateMin: number;
  energy: Energy;
  dueDate: string;
  status: TaskStatus;
  recurringRuleId?: string;
  parked?: boolean;
  needsBusinessHours?: boolean;
  scheduledStartMin?: number;
  scheduledEndMin?: number;
  notFitReason?: string;
  createdAt: number;
  source?: string;
}

export interface RecurringRule {
  id: string;
  title: string;
  laneId: string;
  weekdays: number[];
  estimateMin: number;
  priority: Priority;
  energy: Energy;
  enabled: boolean;
  needsBusinessHours?: boolean;
}

export interface FocusSession {
  id: string;
  taskId?: string;
  laneId: string;
  minutes: number;
  startedAt: string;
}

export interface DailyLog {
  date: string;
  tasksDone: number;
  focusMinutes: number;
}

export interface Review {
  weekStart: string;
  answers: string[];
  savedAt: number;
}

export interface ProtectedBlock {
  id: string;
  label: string;
  startMin: number;
  endMin: number;
}

export interface DayAvailability {
  weekday: number;
  startMin: number;
  endMin: number;
  capMin: number;
  protectedBlocks: ProtectedBlock[];
}

export interface Settings {
  dayStartMin: number;
  dayEndMin: number;
  lunchStartMin: number;
  lunchEndMin: number;
  dailyCapMin: number;
  weeklyBudgetByLane: Record<string, number>;
  theme: "light" | "dark";
  availability: DayAvailability[];
}

export type ContactType =
  | "Lead Expert"
  | "Architect"
  | "Driller"
  | "Other";
export type ContactArea = "Nairobi" | "Machakos" | "Kitengela" | "Other";
export type ContactChannel = "Email" | "WhatsApp";
export type ContactStage =
  | "To contact"
  | "Messaged"
  | "Replied"
  | "Meeting"
  | "Proposal"
  | "Won"
  | "Dormant";

export interface Contact {
  id: string;
  name: string;
  type: ContactType;
  area: ContactArea;
  channel: ContactChannel;
  stage: ContactStage;
  lastContact?: string;
  nextFollowUp?: string;
  notes?: string;
}

export interface MessageTemplate {
  id: string;
  label: string;
  body: string;
}

export type ReportType = "EIA" | "ESIA" | "Audit";
export type ReportStage =
  | "Scoping"
  | "Site visit"
  | "Drafting"
  | "Review"
  | "Submitted"
  | "Revisions"
  | "Closed";

export interface Report {
  id: string;
  client: string;
  type: ReportType;
  stage: ReportStage;
  startDate: string;
  deadline: string;
  notes?: string;
  fee?: number;
}

export interface OutreachStats {
  messagesSent: number;
  replies: number;
  meetingsBooked: number;
  counterDate: string;
}

export interface AppState {
  lanes: Lane[];
  tasks: Task[];
  rules: RecurringRule[];
  focusSessions: FocusSession[];
  dailyLogs: DailyLog[];
  reviews: Review[];
  settings: Settings;
  contacts: Contact[];
  templates: MessageTemplate[];
  reports: Report[];
  outreach: OutreachStats;
  lastGeneratedDate?: string;
  seedVersion: number;
}