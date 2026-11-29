import { SafekeyWorkspace } from "@/components/safekey/safekey-workspace";

/** Safekey workspace waits on the client session check in the (app) layout. */
export const instant = false;

export default function SafekeyPage() {
  return <SafekeyWorkspace />;
}
