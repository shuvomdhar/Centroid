"use client";

import { useState, type FormEvent } from "react";
import { RichTextEditor } from "@/components/rich-text-editor";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError } from "@/lib/api/client";
import { createNote, updateNote } from "@/lib/api/notes";
import type { NoteDTO } from "@/lib/api/types";

const MAX_TITLE = 200;
const MAX_CONTENT = 20_000;

interface NoteEditorDialogProps {
  note: NoteDTO | null;
  onClose: () => void;
  onSaved: (note: NoteDTO, created: boolean) => void;
}

/** Mounted only while open, so the form always starts from the right values. */
export function NoteEditorDialog({
  note,
  onClose,
  onSaved,
}: NoteEditorDialogProps) {
  const [title, setTitle] = useState(note?.title ?? "");
  const [content, setContent] = useState(note?.content ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError("Enter a title for the note.");
      return;
    }
    if (trimmedTitle.length > MAX_TITLE) {
      setError(`Title must be ${MAX_TITLE} characters or fewer.`);
      return;
    }
    if (content.length > MAX_CONTENT) {
      setError("Content is too long.");
      return;
    }

    setSaving(true);
    try {
      const saved = note
        ? await updateNote(note.id, { title: trimmedTitle, content })
        : await createNote({ title: trimmedTitle, content });

      onSaved(saved, !note);
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : "Unable to save the note. Try again."
      );
      setSaving(false);
    }
  };

  return (
    <Dialog
      open
      onOpenChange={(next) => {
        if (!next && !saving) onClose();
      }}
    >
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="type-headline-md">
            {note ? "Edit note" : "New note"}
          </DialogTitle>
          <DialogDescription className="type-body-md text-muted-foreground">
            {note
              ? "Update the title or body of this note."
              : "Add a note to your personal workspace. Only you can see it."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="note-title">Title</Label>
              <span className="type-mono-sm text-muted-foreground">
                {title.length}/{MAX_TITLE}
              </span>
            </div>
            <Input
              id="note-title"
              value={title}
              maxLength={MAX_TITLE}
              autoFocus
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Meeting notes"
            />
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="type-label-md">Content</span>
              <span className="type-mono-sm text-muted-foreground">
                {content.length.toLocaleString()}/{MAX_CONTENT.toLocaleString()}
              </span>
            </div>
            <RichTextEditor
              html={content}
              contentKey={note?.id ?? "new"}
              label="Content"
              placeholder="Write anything worth keeping…"
              onChange={(html) => setContent(html)}
            />
            <p className="type-body-sm text-muted-foreground">
              Optional. Use the toolbar for headings, lists and code.
            </p>
          </div>

          {error && (
            <p className="type-body-sm text-destructive" role="alert">
              {error}
            </p>
          )}

          <div className="mt-1 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving
                ? "Saving…"
                : note
                  ? "Save changes"
                  : "Create note"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
