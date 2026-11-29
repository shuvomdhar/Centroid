import type { ReactNode } from "react";

/** Dashboard navigations wait on the client session check in the (app) layout. */
export const instant = false;

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return children;
}
