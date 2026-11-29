import type { Metadata } from "next";
import { FeaturesSection } from "@/components/landing/features-section";
import { LandingHeader } from "@/components/landing/landing-header";

export const metadata: Metadata = {
  title: "Features — Centroid",
  description: "What Centroid offers today and what is planned next.",
};

export default function FeaturesPage() {
  return (
    <main className="mx-auto w-full max-w-6xl px-6">
      <LandingHeader active="features" />
      <FeaturesSection standalone />
    </main>
  );
}
