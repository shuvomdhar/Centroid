import type { Metadata } from "next";
import { AboutSection } from "@/components/landing/about-section";
import { LandingHeader } from "@/components/landing/landing-header";

export const metadata: Metadata = {
  title: "About — Centroid",
  description: "Why Centroid brings your personal tools into one workspace.",
};

/** About content remains available at its existing URL. */
export default function AboutPage() {
  return (
    <main className="mx-auto w-full max-w-6xl px-6">
      <LandingHeader active="about" />
      <AboutSection standalone />
    </main>
  );
}
