"use client";

import { useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
  StickyNote,
  X,
} from "lucide-react";
import { DeleteNoteDialog } from "@/components/notes/delete-note-dialog";
import { NoteCard } from "@/components/notes/note-card";
import { NoteEditorDialog } from "@/components/notes/note-editor-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api/client";
import { listNotes } from "@/lib/api/notes";
import type { NoteDTO, PaginatedData } from "@/lib/api/types";

const PAGE_SIZE = 9;
const SEARCH_DEBOUNCE_MS = 300;

interface EditorState {
  note: NoteDTO | null;
}

function NotesSkeleton() {
  return (
    <div aria-busy="true">
      <p className="sr-only" role="status">
        Loading notes…
      </p>
      <ul aria-hidden="true" className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((item) => (
          <li
            key={item}
            className="rounded-xl border border-outline-variant bg-surface-container-lowest p-5"
          >
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="mt-4 h-4 w-full" />
            <Skeleton className="mt-2 h-4 w-5/6" />
            <Skeleton className="mt-6 h-4 w-1/3" />
          </li>
        ))}
      </ul>
    </div>
  );
}

function EmptyNotes({
  search,
  onCreate,
}: {
  search: string;
  onCreate: () => void;
}) {
  const title = search
    ? `No notes match “${search}”`
    : "No notes yet";
  const description = search
    ? "Try a different search term, or clear the search to see everything."
    : "Create your first note to start capturing ideas.";

  return (
    <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed border-outline-variant bg-surface-container-lowest px-6 py-14 text-center">
      <StickyNote className="size-8 text-muted-foreground" aria-hidden="true" />
      <div>
        <p className="type-title-md">{title}</p>
        <p className="type-body-sm mt-1 max-w-md text-muted-foreground">
          {description}
        </p>
      </div>
      {!search && (
        <Button type="button" onClick={onCreate}>
          <Plus aria-hidden="true" />
          Create your first note
        </Button>
      )}
    </div>
  );
}

/**
 * Applies an autosave to the visible page without another list request.
 * New notes are inserted at the top (the backend orders by `createdAt desc`);
 * edits replace the row in place.
 */
function mergeSavedNote(
  previous: PaginatedData<NoteDTO>,
  saved: NoteDTO,
  created: boolean,
  page: number
): PaginatedData<NoteDTO> {
  const exists = previous.items.some((note) => note.id === saved.id);
  const items = exists
    ? previous.items.map((note) => (note.id === saved.id ? saved : note))
    : [saved, ...previous.items];

  const { pageSize } = previous.pagination;
  const total = exists ? previous.pagination.total : previous.pagination.total + 1;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return {
    items: items.slice(0, pageSize),
    pagination: {
      ...previous.pagination,
      page,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    },
  };
}

export function NotesWorkspace() {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const searchRef = useRef("");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<PaginatedData<NoteDTO> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [editor, setEditor] = useState<EditorState | null>(null);
  const [deleting, setDeleting] = useState<NoteDTO | null>(null);

  useEffect(() => {
    const handle = setTimeout(() => {
      const next = searchInput.trim();
      if (next === searchRef.current) return;

      searchRef.current = next;
      setSearch(next);
      setPage(1);
      setLoading(true);
    }, SEARCH_DEBOUNCE_MS);

    return () => clearTimeout(handle);
  }, [searchInput]);

  useEffect(() => {
    let active = true;

    listNotes({
      page,
      pageSize: PAGE_SIZE,
      status: "active",
      search,
    })
      .then((data) => {
        if (!active) return;
        setResult(data);
        setError(null);
      })
      .catch((caught) => {
        if (!active) return;
        setError(
          caught instanceof ApiError
            ? caught.message
            : "Unable to load your notes."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [search, page, reloadKey]);

  const reload = (options?: { silent?: boolean }) => {
    if (!options?.silent) setLoading(true);
    setReloadKey((key) => key + 1);
  };

  const goToPage = (next: number) => {
    setPage(next);
    setStatus(null);
    setLoading(true);
  };

  const handleAutosaved = (saved: NoteDTO, created: boolean) => {
    setStatus(created ? `“${saved.title}” saved.` : "Note saved.");

    if (created && page !== 1) {
      setPage(1);
    }

    // Search and pagination decide which rows belong on screen, so those cases
    // reconcile with the backend. The common case updates the visible page
    // locally, which removes a full round trip after every autosave.
    if (!result || search || (created && page !== 1)) {
      reload({ silent: true });
      return;
    }

    setResult(mergeSavedNote(result, saved, created, page));
  };

  const handleDeleted = () => {
    setDeleting(null);
    setStatus("Note deleted.");

    if (result && result.items.length === 1 && page > 1) {
      setPage(page - 1);
    }

    setResult(null);
    reload();
  };

  const total = result?.pagination.total ?? 0;
  const items = result?.items ?? [];

  return (
    <section className="flex flex-col gap-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-3">
            <h1 className="type-headline-lg">Notes</h1>
            {result && (
              <Badge
                variant="secondary"
                className="type-mono-sm"
                aria-label={`${total} notes`}
              >
                {total}
              </Badge>
            )}
          </div>
          <p className="type-body-md text-muted-foreground">
            Capture and organise personal notes. Only you can see them.
          </p>
        </div>
        <Button type="button" onClick={() => setEditor({ note: null })}>
          <Plus aria-hidden="true" />
          New note
        </Button>
      </header>

      <div className="flex flex-col gap-3 rounded-xl border border-outline-variant bg-surface-container-lowest p-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="text"
            value={searchInput}
            aria-label="Search notes"
            placeholder="Search notes…"
            className="pr-9 pl-9"
            onChange={(event) => {
              setSearchInput(event.target.value);
              setStatus(null);
            }}
          />
          {searchInput && (
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              className="absolute top-1/2 right-1.5 -translate-y-1/2"
              aria-label="Clear search"
              onClick={() => setSearchInput("")}
            >
              <X aria-hidden="true" />
            </Button>
          )}
        </div>

      </div>

      {status && (
        <p className="type-body-sm text-success" role="status">
          {status}
        </p>
      )}

      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/40 bg-destructive/5 p-4">
          <p className="type-body-md text-destructive" role="alert">
            {error}
          </p>
          <Button type="button" variant="outline" onClick={() => reload()}>
            Try again
          </Button>
        </div>
      )}

      {loading && !result ? (
        <NotesSkeleton />
      ) : result && items.length === 0 ? (
        <EmptyNotes
          search={search}
          onCreate={() => setEditor({ note: null })}
        />
      ) : (
        <ul
          aria-busy={loading}
          className={`grid gap-4 md:grid-cols-2 2xl:grid-cols-3 ${
            loading ? "opacity-60 transition-opacity" : ""
          }`}
        >
          {items.map((note) => (
            <li key={note.id}>
              <NoteCard
                note={note}
                onEdit={() => setEditor({ note })}
                onDelete={() => setDeleting(note)}
              />
            </li>
          ))}
        </ul>
      )}

      {result && total > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <p className="type-mono-sm text-muted-foreground">
            PAGE {result.pagination.page} / {result.pagination.totalPages} ·{" "}
            {total} {total === 1 ? "NOTE" : "NOTES"}
          </p>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!result.pagination.hasPreviousPage || loading}
              onClick={() => goToPage(page - 1)}
            >
              <ChevronLeft aria-hidden="true" />
              Previous
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!result.pagination.hasNextPage || loading}
              onClick={() => goToPage(page + 1)}
            >
              Next
              <ChevronRight aria-hidden="true" />
            </Button>
          </div>
        </div>
      )}

      {editor && (
        <NoteEditorDialog
          key={editor.note?.id ?? "new"}
          note={editor.note}
          onClose={() => setEditor(null)}
          onAutosaved={handleAutosaved}
        />
      )}

      {deleting && (
        <DeleteNoteDialog
          key={deleting.id}
          note={deleting}
          onClose={() => setDeleting(null)}
          onDeleted={handleDeleted}
        />
      )}
    </section>
  );
}
