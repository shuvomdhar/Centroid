import { ProfileForm } from "./profile-form";

/** Auth-gated page; waits on the client session check in the (app) layout. */
export const instant = false;

export default function ProfileSettingsPage() {
  return <ProfileForm />;
}
