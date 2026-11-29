import Link from "next/link";
import { LandingHeader } from "@/components/landing/landing-header";
import { AboutSection } from "@/components/landing/about-section";
import { FeaturesSection } from "@/components/landing/features-section";
import { HeroVisual } from "@/components/landing/hero-visual";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

/** Landing page with Home, Features and About sections linked by anchors. */
export default function Home() {
  return (
    <main className="mx-auto w-full max-w-6xl px-6">
      <LandingHeader active="home" />

      <section
        id="home"
        className="grid min-h-[calc(100svh-5rem)] scroll-mt-20 items-center gap-12 py-12 lg:grid-cols-12"
      >
        <div className="lg:col-span-7">
          <Badge variant="secondary" className="type-label-md">
            One unified workspace
          </Badge>
          <h1 className="type-display-lg mt-5">
            Everything you build, in one place.
          </h1>
          <p className="type-body-lg mt-5 max-w-xl text-muted-foreground">
            Sign in once and open your built-in feature areas from a single
            dashboard. No separate sites, no scattered accounts.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link href="/signup">Create account</Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href="/signin">Sign in</Link>
            </Button>
          </div>
          <p className="type-mono-sm mt-8 text-muted-foreground">
            EMAIL / PASSWORD · COOKIE SESSIONS
          </p>
        </div>

        <div className="lg:col-span-5">
          <HeroVisual />
        </div>
      </section>

      <FeaturesSection />

      <AboutSection />
    </main>
  );
}
