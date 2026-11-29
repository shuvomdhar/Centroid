import { NotesTabs } from "@/components/notes/notes-tabs";

/** Workspace screens wait on the client session check in the (app) layout. */
export const instant = false;

export default function NotesPage() {
  return <NotesTabs />;
}
