import { Suspense } from "react";
import { ComingSoon } from "@/components/coming-soon";

/** Workspace screens wait on the client session check in the (app) layout. */
export const instant = false;

async function FeaturePlaceholder({
  paramsPromise,
}: {
  paramsPromise: Promise<{ feature: string }>;
}) {
  const { feature } = await paramsPromise;
  const label = feature.replace(/-/g, " ");

  return (
    <ComingSoon
      title={label.charAt(0).toUpperCase() + label.slice(1)}
      description="This built-in feature area is listed in Centroid but is not implemented yet."
    />
  );
}

/** Deliberate state for unknown or unimplemented internal feature routes. */
export default function FeaturePlaceholderPage({
  params,
}: {
  params: Promise<{ feature: string }>;
}) {
  return (
    <Suspense
      fallback={
        <ComingSoon
          title="Loading feature"
          description="Checking the requested Centroid feature area."
        />
      }
    >
      <FeaturePlaceholder paramsPromise={params} />
    </Suspense>
  );
}
