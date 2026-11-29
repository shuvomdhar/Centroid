"use client";

import { useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { ApiError } from "@/lib/api/client";
import { deleteNote } from "@/lib/api/notes";
import type { NoteDTO } from "@/lib/api/types";

interface DeleteNoteDialogProps {
  note: NoteDTO;
  onClose: () => void;
  onDeleted: () => void;
}

export function DeleteNoteDialog({
  note,
  onClose,
  onDeleted,
}: DeleteNoteDialogProps) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDelete = async () => {
    setError(null);
    setDeleting(true);

    try {
      await deleteNote(note.id);
      onDeleted();
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : "Unable to delete the note. Try again."
      );
      setDeleting(false);
    }
  };

  return (
    <AlertDialog
      open
      onOpenChange={(next) => {
        if (!next && !deleting) onClose();
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this note?</AlertDialogTitle>
          <AlertDialogDescription>
            “{note.title}” will be removed from your notes.
          </AlertDialogDescription>
        </AlertDialogHeader>

        {error && (
          <p className="type-body-sm text-destructive" role="alert">
            {error}
          </p>
        )}

        <AlertDialogFooter>
          <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={deleting}
            onClick={(event) => {
              event.preventDefault();
              void handleDelete();
            }}
          >
            {deleting ? "Deleting…" : "Delete note"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
