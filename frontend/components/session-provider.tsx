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
import { getBootstrap } from "@/lib/api/bootstrap";
import { getCurrentUser } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";
import { getAppearance } from "@/lib/api/theme";
import type { AppearanceDTO, PublicUser } from "@/lib/api/types";
import {
  clearSeededSessionUser,
  peekSeededSessionUser,
} from "@/lib/session-seed";

export interface SessionState {
  status: "loading" | "authenticated" | "unauthenticated";
  user: PublicUser | null;
  /** Account theme preference; null until the first bootstrap resolves. */
  appearance: AppearanceDTO | null;
  /** Re-reads the session so header details reflect profile edits. */
  refresh: () => Promise<void>;
}

type SessionSnapshot = Omit<SessionState, "refresh">;

const initialState: SessionSnapshot = {
  status: "loading",
  user: null,
  appearance: null,
};

const SessionContext = createContext<SessionState>({
  ...initialState,
  refresh: async () => {},
});

function unauthenticated(): SessionSnapshot {
  return { status: "unauthenticated", user: null, appearance: null };
}

async function loadSession(): Promise<SessionSnapshot> {
  try {
    // One request for the user and the theme preference. This is the hot path
    // for every authenticated page load, so it avoids a second round trip.
    const data = await getBootstrap();
    return {
      status: "authenticated",
      user: data.user,
      appearance: data.appearance,
    };
  } catch (caught) {
    if (caught instanceof ApiError && caught.status === 401) {
      return unauthenticated();
    }

    // Rolling deploy fallback: an older backend may not have /api/me/bootstrap
    // yet. Keep working until the new one is live.
    if (caught instanceof ApiError && caught.status === 404) {
      try {
        const [user, appearance] = await Promise.all([
          getCurrentUser(),
          getAppearance(),
        ]);
        return { status: "authenticated", user, appearance };
      } catch {
        return unauthenticated();
      }
    }

    // Network or server failure: keep a just-signed-in user signed in rather
    // than bouncing them back to the form. API calls still enforce the cookie.
    const seeded = peekSeededSessionUser();
    if (seeded) {
      return { status: "authenticated", user: seeded, appearance: null };
    }

    return unauthenticated();
  }
}

/** Resolves session state from the backend; never from localStorage. */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<SessionSnapshot>(() => {
    // A successful sign-in/sign-up already returned this user, so the first
    // authenticated render does not need to wait for the network.
    const seeded = peekSeededSessionUser();
    return seeded
      ? { status: "authenticated", user: seeded, appearance: null }
      : initialState;
  });

  const refresh = useCallback(async () => {
    setState(await loadSession());
  }, []);

  useEffect(() => {
    let active = true;

    loadSession().then((next) => {
      clearSeededSessionUser();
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
