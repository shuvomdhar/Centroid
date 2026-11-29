import { SecuritySettings } from "./security-settings";

/** Auth-gated page; waits on the client session check in the (app) layout. */
export const instant = false;

export default function SecuritySettingsPage() {
  return <SecuritySettings />;
}
