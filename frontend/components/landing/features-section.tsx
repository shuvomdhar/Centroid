import { CheckCircle2, Clock3 } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const AVAILABLE = [
  {
    title: "Notes, Ideas & Board",
    body: "Rich-text notes, an ideas editor with status filters, and a drag-and-drop board over the same ideas.",
  },
  {
    title: "Safekey",
    body: "Encrypted vaults with custom fields, masked secrets, one-at-a-time reveal, and cross-vault search.",
  },
  {
    title: "Expense Tracker",
    body: "Income and expense ledgers, cash-flow charts, year and month reports, CSV export and PDF statements.",
  },
  {
    title: "One secure workspace",
    body: "A single email/password account, HTTP-only cookie sessions, dark and light themes and internal routes.",
  },
];

const PLANNED = [
  {
    title: "More built-in areas",
    body: "Additional first-party feature areas added to the same dashboard — never separate sites or user-created projects.",
  },
  {
    title: "Workspace-wide search",
    body: "Search across notes, ideas, vault entries and ledger records from one place, with consistent filters.",
  },
  {
    title: "Richer reports and exports",
    body: "More ways to slice and export your data while keeping every record owned by one account.",
  },
  {
    title: "Offline-friendly access",
    body: "Keep working with your records when the connection drops, then sync safely when it returns.",
  },
];

/** Public feature overview shown on the landing page and its own route. */
export function FeaturesSection({ standalone = false }: { standalone?: boolean }) {
  const Heading = standalone ? "h1" : "h2";

  return (
    <section
      id="features"
      className="flex min-h-[calc(100svh-5rem)] scroll-mt-20 flex-col justify-center py-16"
    >
      <div className="max-w-3xl">
        <span className="type-label-md text-primary">Features</span>
        <Heading className="type-display-lg mt-4">
          What works today, and what comes next.
        </Heading>
        <p className="type-body-lg mt-6 text-muted-foreground">
          Centroid is built one internal feature area at a time. Everything
          listed as available is live now; nothing is advertised before it is
          ready.
        </p>
      </div>

      <div className="mt-10 grid gap-4 md:grid-cols-2">
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="size-5 text-primary" aria-hidden="true" />
            <h3 className="type-title-lg">Available now</h3>
            <Badge variant="secondary">Live</Badge>
          </div>
          {AVAILABLE.map((feature) => (
            <article
              key={feature.title}
              className="rounded-xl border border-outline-variant bg-surface-container-lowest p-5"
            >
              <h4 className="type-title-md">{feature.title}</h4>
              <p className="type-body-sm mt-1 text-muted-foreground">
                {feature.body}
              </p>
            </article>
          ))}
        </div>

        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <Clock3 className="size-5 text-tertiary" aria-hidden="true" />
            <h3 className="type-title-lg">Planned next</h3>
            <Badge variant="secondary">Coming soon</Badge>
          </div>
          {PLANNED.map((feature) => (
            <article
              key={feature.title}
              className="rounded-xl border border-dashed border-outline-variant bg-surface-container-low p-5"
            >
              <h4 className="type-title-md">{feature.title}</h4>
              <p className="type-body-sm mt-1 text-muted-foreground">
                {feature.body}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
