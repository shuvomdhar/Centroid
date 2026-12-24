"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Check, CloudOff, Loader2, RotateCw } from "lucide-react";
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
import { cn } from "@/lib/utils";

const MAX_TITLE = 200;
const MAX_CONTENT = 20_000;
const AUTOSAVE_DELAY_MS = 800;

type SaveState = "idle" | "dirty" | "saving" | "saved" | "error";

interface Draft {
  title: string;
  content: string;
}

interface NoteEditorDialogProps {
  note: NoteDTO | null;
  onClose: () => void;
  /** Called after every successful autosave so the list can stay in sync. */
  onAutosaved: (note: NoteDTO, created: boolean) => void;
}

/** The exact values sent to the backend (title is trimmed by the API). */
function savedPayload(draft: Draft): Draft {
  return { title: draft.title.trim(), content: draft.content };
}

function needsSave(draft: Draft, lastSaved: Draft): boolean {
  const payload = savedPayload(draft);
  return (
    payload.title !== lastSaved.title || payload.content !== lastSaved.content
  );
}

/** Returns a user-facing reason when the draft cannot be persisted. */
function draftProblem(draft: Draft): string | null {
  if (!draft.title.trim()) {
    return "Add a title to save this note.";
  }
  if (draft.title.trim().length > MAX_TITLE) {
    return `Title must be ${MAX_TITLE} characters or fewer.`;
  }
  if (draft.content.length > MAX_CONTENT) {
    return "Content is too long to save. Shorten it and try again.";
  }
  return null;
}

/** Mounted only while open, so the form always starts from the right values. */
export function NoteEditorDialog({
  note,
  onClose,
  onAutosaved,
}: NoteEditorDialogProps) {
  const [title, setTitle] = useState(note?.title ?? "");
  const [content, setContent] = useState(note?.content ?? "");
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [closing, setClosing] = useState(false);

  const noteIdRef = useRef<number | null>(note?.id ?? null);
  const lastSavedRef = useRef<Draft>({
    title: note?.title ?? "",
    content: note?.content ?? "",
  });
  // Updated synchronously on every keystroke, so a save always sees the latest
  // draft even when a request is still in flight.
  const draftRef = useRef<Draft>({
    title: note?.title ?? "",
    content: note?.content ?? "",
  });
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const savePromiseRef = useRef<Promise<boolean> | null>(null);
  const mountedRef = useRef(true);
  const closingRef = useRef(false);
  const onAutosavedRef = useRef(onAutosaved);

  useEffect(() => {
    onAutosavedRef.current = onAutosaved;
  });

  const runSave = useCallback((): Promise<boolean> => {
    const inFlight = savePromiseRef.current;
    if (inFlight) return inFlight;

    const promise = (async (): Promise<boolean> => {
      // Loop because the user may keep typing while a request is in flight.
      for (;;) {
        const draft = draftRef.current;

        if (!needsSave(draft, lastSavedRef.current)) {
          if (mountedRef.current) setSaveState("saved");
          return true;
        }

        const problem = draftProblem(draft);
        if (problem) {
          if (mountedRef.current) {
            if (!draft.title.trim()) {
              setSaveState("dirty");
            } else {
              setSaveState("error");
              setError(problem);
            }
          }
          return false;
        }

        const payload = savedPayload(draft);
        const created = noteIdRef.current === null;

        if (mountedRef.current) {
          setSaveState("saving");
          setError(null);
        }

        let saved: NoteDTO;
        try {
          saved = created
            ? await createNote(payload)
            : await updateNote(noteIdRef.current as number, payload);
        } catch (caught) {
          if (mountedRef.current) {
            setSaveState("error");
            setError(
              caught instanceof ApiError
                ? caught.message
                : "Unable to save the note. Check your connection and try again."
            );
          }
          return false;
        }

        noteIdRef.current = saved.id;
        lastSavedRef.current = {
          title: saved.title,
          content: saved.content,
        };

        if (mountedRef.current) {
          onAutosavedRef.current(saved, created);
        }
      }
    })();

    const tracked = promise.finally(() => {
      savePromiseRef.current = null;
    });
    savePromiseRef.current = tracked;
    return tracked;
  }, []);

  const runSaveRef = useRef(runSave);
  useEffect(() => {
    runSaveRef.current = runSave;
  }, [runSave]);

  // Best-effort save if the dialog disappears without going through Done
  // (for example, the route changes while it is open).
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (debounceRef.current) clearTimeout(debounceRef.current);
      if (
        needsSave(draftRef.current, lastSavedRef.current) &&
        !draftProblem(draftRef.current)
      ) {
        void runSaveRef.current();
      }
    };
  }, []);

  const flush = useCallback(async (): Promise<boolean> => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }

    // Let a request that is already running finish and report its result, even
    // if the current draft can no longer be saved.
    if (savePromiseRef.current) {
      await savePromiseRef.current;
    }

    // A draft without a title cannot be persisted; let the user close it.
    if (draftProblem(draftRef.current)) return true;

    // Re-check after waiting: the in-flight request may have started before
    // the latest keystroke.
    for (let attempt = 0; attempt < 3; attempt += 1) {
      if (!needsSave(draftRef.current, lastSavedRef.current)) return true;

      const ok = await runSave();
      if (!ok) return false;
    }

    return !needsSave(draftRef.current, lastSavedRef.current);
  }, [runSave]);

  // Debounced autosave. The cleanup cancels the previous timer on each edit,
  // so a request only starts after the user pauses.
  useEffect(() => {
    const draft = draftRef.current;

    if (!needsSave(draft, lastSavedRef.current)) {
      setSaveState(noteIdRef.current === null ? "idle" : "saved");
      return;
    }

    const problem = draftProblem(draft);
    if (problem) {
      if (!draft.title.trim()) {
        setSaveState("dirty");
      } else {
        setSaveState("error");
        setError(problem);
      }
      return;
    }

    setSaveState("dirty");
    debounceRef.current = setTimeout(() => {
      debounceRef.current = null;
      void runSave();
    }, AUTOSAVE_DELAY_MS);

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
        debounceRef.current = null;
      }
    };
  }, [title, content, runSave]);

  const handleClose = async () => {
    if (closingRef.current) return;

    closingRef.current = true;
    setClosing(true);

    const saved = await flush();

    closingRef.current = false;
    if (mountedRef.current) setClosing(false);
    if (saved) onClose();
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void runSave();
  };

  const trimmedTitle = title.trim();
  const hasTitle = trimmedTitle.length > 0;
  const statusLabel =
    saveState === "saving"
      ? "Saving…"
      : saveState === "error"
        ? (error ?? "Couldn't save")
        : saveState === "saved"
          ? "All changes saved"
          : saveState === "dirty"
            ? hasTitle
              ? "Unsaved changes"
              : "Add a title to save"
            : "Add a title to save";

  return (
    <Dialog
      open
      onOpenChange={(next) => {
        if (!next) void handleClose();
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="type-headline-md">
            {note ? "Edit note" : "New note"}
          </DialogTitle>
          <DialogDescription className="type-body-md text-muted-foreground">
            {note
              ? "Changes to the title or body are saved automatically."
              : "Add a note to your personal workspace. Changes save automatically."}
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
              onChange={(event) => {
                draftRef.current = {
                  ...draftRef.current,
                  title: event.target.value,
                };
                setTitle(event.target.value);
                setError(null);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  void runSave();
                }
              }}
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
              onChange={(html) => {
                draftRef.current = { ...draftRef.current, content: html };
                setContent(html);
                setError(null);
              }}
            />
            <p className="type-body-sm text-muted-foreground">
              Optional. Use the toolbar for headings, lists and code.
            </p>
          </div>

          <div className="mt-1 flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p
              aria-live="polite"
              className={cn(
                "type-body-sm flex items-center gap-2",
                saveState === "error"
                  ? "text-destructive"
                  : "text-muted-foreground"
              )}
            >
              {saveState === "saving" && (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              )}
              {saveState === "saved" && (
                <Check className="size-4 text-success" aria-hidden="true" />
              )}
              {saveState === "error" && (
                <CloudOff className="size-4" aria-hidden="true" />
              )}
              {statusLabel}
            </p>

            <div className="flex items-center gap-2 self-end sm:self-auto">
              {saveState === "error" && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void runSave()}
                >
                  <RotateCw aria-hidden="true" />
                  Retry
                </Button>
              )}
              <Button
                type="button"
                disabled={closing}
                onClick={() => void handleClose()}
              >
                {closing ? "Saving…" : "Done"}
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
