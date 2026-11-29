"use client";

import { motion, useReducedMotion } from "framer-motion";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useHydrated } from "@/lib/use-hydrated";

const TRANSITION = { duration: 0.2, ease: "easeOut" } as const;

/**
 * A single restrained enter transition per route. Reduced-motion users get the
 * page with no animation wrapper at all.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const hydrated = useHydrated();
  const reduceMotion = useReducedMotion();

  // Keep the first client render identical to the server, then mount the
  // animated wrapper only for users who have not asked for reduced motion.
  if (!hydrated || reduceMotion) return <>{children}</>;

  return (
    <motion.div
      key={pathname}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={TRANSITION}
    >
      {children}
    </motion.div>
  );
}
