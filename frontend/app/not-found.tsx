import { ComingSoon } from "@/components/coming-soon";

export default function NotFound() {
  return (
    <main className="p-6">
      <ComingSoon
        title="Page not available"
        description="This route is not part of Centroid. Return to the dashboard."
      />
    </main>
  );
}
