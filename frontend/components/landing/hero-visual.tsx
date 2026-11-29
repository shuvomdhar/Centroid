"use client";

import dynamic from "next/dynamic";
import { useReducedMotion } from "framer-motion";
import { useHydrated } from "@/lib/use-hydrated";
import { useMediaQuery } from "@/lib/use-media-query";

const HeroScene = dynamic(() => import("./hero-scene"), {
  ssr: false,
  loading: () => <HeroVisualFallback />,
});

/** Static wireframe used on mobile, for reduced motion, and before the 3D chunk loads. */
function HeroVisualFallback() {
  return (
    <svg
      viewBox="0 0 240 200"
      role="presentation"
      focusable="false"
      className="h-40 w-auto text-primary"
    >
      <g
        fill="none"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinejoin="round"
      >
        <polygon
          points="120,16 206,66 206,134 120,184 34,134 34,66"
          opacity="0.5"
        />
        <path
          d="M120 16 L120 100 L120 184 M34 66 L120 100 L206 66 M34 134 L120 100 L206 134"
          opacity="0.3"
        />
        <polygon points="120,16 206,66 120,100 34,66" opacity="0.8" />
        <polygon points="120,100 206,66 206,134 120,184 34,134 34,66" opacity="0.45" />
        <path d="M34 66 L206 134 M206 66 L34 134" opacity="0.2" />
      </g>
      <g fill="currentColor">
        {[
          [120, 16],
          [206, 66],
          [206, 134],
          [120, 184],
          [34, 134],
          [34, 66],
          [120, 100],
        ].map(([cx, cy]) => (
          <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="2" />
        ))}
      </g>
      <circle cx="206" cy="66" r="3.5" className="text-tertiary" fill="currentColor" />
    </svg>
  );
}

/**
 * Optional decorative hero visual. The WebGL scene only mounts on wide screens
 * after hydration and is skipped entirely when reduced motion is requested.
 */
export function HeroVisual() {
  const hydrated = useHydrated();
  const wideViewport = useMediaQuery("(min-width: 1024px)");
  const reduceMotion = useReducedMotion();
  const showScene = hydrated && wideViewport && reduceMotion === false;

  return (
    <div
      aria-hidden="true"
      className="relative isolate flex h-52 items-center justify-center overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest sm:h-60"
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          background:
            "radial-gradient(circle at center, var(--primary), transparent 70%)",
        }}
      />
      {showScene ? (
        <div className="absolute inset-0">
          <HeroScene />
        </div>
      ) : (
        <HeroVisualFallback />
      )}
    </div>
  );
}
