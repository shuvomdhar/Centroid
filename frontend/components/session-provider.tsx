"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { getCurrentUser } from "@/lib/api/auth";
import type { PublicUser } from "@/lib/api/types";

export interface SessionState {
  status: "loading" | "authenticated" | "unauthenticated";
  user: PublicUser | null;
  /** Re-reads the session so header details reflect profile edits. */
  refresh: () => Promise<void>;
}

type SessionSnapshot = Omit<SessionState, "refresh">;

const initialState: SessionSnapshot = {
  status: "loading",
  user: null,
};

const SessionContext = createContext<SessionState>({
  ...initialState,
  refresh: async () => {},
});

async function loadSession(): Promise<SessionSnapshot> {
  try {
    const user = await getCurrentUser();
    return { status: "authenticated", user };
  } catch {
    return { status: "unauthenticated", user: null };
  }
}

/** Resolves session state from the backend; never from localStorage. */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<SessionSnapshot>(initialState);

  const refresh = useCallback(async () => {
    setState(await loadSession());
  }, []);

  useEffect(() => {
    let active = true;

    loadSession().then((next) => {
      if (active) setState(next);
    });

    return () => {
      active = false;
    };
  }, []);

  const value = useMemo(() => ({ ...state, refresh }), [state, refresh]);

  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  );
}

export function useSession(): SessionState {
  return useContext(SessionContext);
}
