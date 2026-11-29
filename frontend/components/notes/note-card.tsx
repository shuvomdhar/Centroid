"use client";

import { Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { htmlToText } from "@/lib/html-text";
import type { NoteDTO } from "@/lib/api/types";

interface NoteCardProps {
  note: NoteDTO;
  onEdit: () => void;
  onDelete: () => void;
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function NoteCard({ note, onEdit, onDelete }: NoteCardProps) {
  return (
    <article className="flex h-full flex-col gap-3 rounded-xl border border-outline-variant bg-surface-container-lowest p-5">
      <div className="flex items-start justify-between gap-3">
        <h2 className="type-title-lg break-words">{note.title}</h2>
      </div>

      <p
        className={`type-body-md break-words whitespace-pre-line ${
          note.content ? "line-clamp-4 text-muted-foreground" : "italic text-muted-foreground"
        }`}
      >
        {htmlToText(note.content) || "No content"}
      </p>

      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
        <span className="type-mono-sm text-muted-foreground">
          UPDATED {formatDate(note.updatedAt).toUpperCase()}
        </span>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Edit ${note.title}`}
            title="Edit note"
            onClick={onEdit}
          >
            <Pencil aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="text-destructive hover:text-destructive"
            aria-label={`Delete ${note.title}`}
            title="Delete note"
            onClick={onDelete}
          >
            <Trash2 aria-hidden="true" />
          </Button>
        </div>
      </div>
    </article>
  );
}
