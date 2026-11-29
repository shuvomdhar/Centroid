import { DashboardContent } from "./dashboard-content";

/** Auth-gated page; waits on the client session check in the (app) layout. */
export const instant = false;

export default function DashboardPage() {
  return <DashboardContent />;
}
