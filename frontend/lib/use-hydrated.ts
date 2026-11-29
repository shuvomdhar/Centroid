"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * True after the client has hydrated. Uses a store snapshot rather than an
 * effect so components can avoid rendering client-only values on the server
 * without a synchronous setState inside an effect.
 */
export function useHydrated() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );
}
