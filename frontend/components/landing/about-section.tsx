const PRINCIPLES = [
  {
    title: "One application",
    body: "Feature areas are internal pages, never separately hosted sites or user-created projects.",
  },
  {
    title: "One identity",
    body: "A single email/password account and secure cookie session unlock the whole workspace.",
  },
  {
    title: "One experience",
    body: "Shared navigation, settings and a persistent light/dark theme follow you across every route.",
  },
] as const;

export function AboutSection({ standalone = false }: { standalone?: boolean }) {
  const Heading = standalone ? "h1" : "h2";

  return (
    <section
      id="about"
      className="flex min-h-[calc(100svh-5rem)] scroll-mt-20 flex-col justify-center py-16"
    >
      <div className="max-w-3xl">
        <span className="type-label-md text-primary">About Centroid</span>
        <Heading className="type-display-lg mt-4">
          Everything you build, in one place.
        </Heading>
        <p className="type-body-lg mt-6 text-muted-foreground">
          Centroid is a single workspace for your personal tools. Notes is
          ready today; the remaining areas are built in deliberately, with the
          same navigation, account and appearance settings.
        </p>
        <p className="type-body-md mt-4 text-muted-foreground">
          No scattered logins, no separate mini-sites, and no create-project
          flow. Just one application that grows with the features you actually
          use.
        </p>

        <div className="mt-10 grid gap-4 sm:grid-cols-3">
          {PRINCIPLES.map((principle) => (
            <div
              key={principle.title}
              className="rounded-xl border border-outline-variant bg-surface-container-lowest p-5"
            >
              <h3 className="type-title-md">{principle.title}</h3>
              <p className="type-body-sm mt-2 text-muted-foreground">
                {principle.body}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
