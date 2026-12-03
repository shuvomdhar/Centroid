"use client";

import { useEffect } from "react";
import { API_BASE_URL } from "@/lib/api/config";

/**
 * Wakes the API while the visitor is still typing their credentials.
 *
 * Render can put an idle instance to sleep and the first request then pays the
 * startup cost. Firing a tiny health request on mount overlaps that cost with
 * the form instead of adding it to the sign-in/sign-up request.
 */
export function BackendWarmup() {
  useEffect(() => {
    const controller = new AbortController();

    void fetch(`${API_BASE_URL}/api/health`, {
      cache: "no-store",
      signal: controller.signal,
    }).catch(() => {
      // Warm-up is best effort; the real request below reports its own errors.
    });

    return () => controller.abort();
  }, []);

  return null;
}
