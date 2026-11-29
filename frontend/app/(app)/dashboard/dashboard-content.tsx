"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { listApplications } from "@/lib/api/applications";
import type { ApplicationDTO } from "@/lib/api/types";

const PLACEHOLDER_APPLICATIONS: ApplicationDTO[] = [
  {
    key: "notes",
    label: "Notes",
    description: "Capture and organise personal notes.",
    route: "/workspace/notes",
    iconKey: "notebook",
    status: "available",
    displayOrder: 10,
  },
  {
    key: "tasks",
    label: "Tasks",
    description: "Track to-dos and completion state.",
    route: "/workspace/tasks",
    iconKey: "check-square",
    status: "coming_soon",
    displayOrder: 20,
  },
];

/**
 * Reads the developer registry through the frozen API contract and falls back
 * to placeholder labels when the API is offline.
 */
export function DashboardContent() {
  const [applications, setApplications] = useState<ApplicationDTO[]>(
    PLACEHOLDER_APPLICATIONS
  );
  const [usingFallback, setUsingFallback] = useState(false);

  useEffect(() => {
    let active = true;

    listApplications({ page: 1, pageSize: 50 })
      .then((result) => {
        if (!active) return;
        if (result.items.length > 0) {
          setApplications(result.items);
          setUsingFallback(false);
        }
      })
      .catch(() => {
        if (active) setUsingFallback(true);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="type-headline-lg">Dashboard</h1>
        <p className="type-body-md text-muted-foreground">
          Choose a built-in feature area. All navigation stays inside Centroid.
        </p>
        {usingFallback && (
          <p className="type-body-sm text-muted-foreground">
            Showing placeholder entries — the API is currently unreachable.
          </p>
        )}
      </header>

      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {applications.map((application) => (
          <li key={application.key}>
            <Link
              href={application.route}
              className="flex h-full flex-col gap-3 rounded-xl border border-outline-variant bg-surface-container-lowest p-5 transition-all duration-100 hover:border-outline focus-visible:ring-3 focus-visible:ring-focus"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="type-title-md">{application.label}</span>
                <Badge
                  variant={
                    application.status === "available" ? "default" : "secondary"
                  }
                >
                  {application.status === "available"
                    ? "Available"
                    : "Coming soon"}
                </Badge>
              </div>
              <p className="type-body-sm text-muted-foreground">
                {application.description}
              </p>
              <span className="type-mono-sm mt-auto text-muted-foreground">
                {application.route}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
