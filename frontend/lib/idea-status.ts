import type { IdeaStatus } from "@/lib/api/types";

export const IDEA_STATUSES: IdeaStatus[] = [
  "planned",
  "in_progress",
  "feature_request",
  "completed",
];

export const STATUS_LABELS: Record<IdeaStatus, string> = {
  planned: "Planned",
  in_progress: "In Progress",
  feature_request: "Feature Request",
  completed: "Completed",
};

export const STATUS_BADGES: Record<IdeaStatus, string> = {
  planned: "bg-muted text-muted-foreground",
  in_progress: "bg-primary-container text-on-primary-container",
  feature_request: "bg-tertiary-container text-on-tertiary-container",
  completed: "bg-success/15 text-success",
};

export const STATUS_DOTS: Record<IdeaStatus, string> = {
  planned: "bg-muted-foreground",
  in_progress: "bg-primary",
  feature_request: "bg-tertiary",
  completed: "bg-success",
};
