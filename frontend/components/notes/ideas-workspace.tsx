"use client";

import { useEffect, useMemo, useState } from "react";
import { Lightbulb, Plus, Save, Search, Trash2 } from "lucide-react";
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
import { Badge } from "@/components/ui/badge";
import { RichTextEditor } from "@/components/rich-text-editor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api/client";
import {
  createIdea,
  deleteIdea,
  listIdeas,
  updateIdea,
} from "@/lib/api/ideas";
import type { IdeaDTO, IdeaStatus } from "@/lib/api/types";
import {
  IDEA_STATUSES,
  STATUS_BADGES,
  STATUS_LABELS,
} from "@/lib/idea-status";

function message(error: unknown) {
  return error instanceof ApiError
    ? error.message
    : "Unable to complete the request. Try again.";
}

function relativeDate(value: string) {
  return new Date(value).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

/** Mindspace-style ideas editor, hosted inside the Centroid Notes area. */
export function IdeasWorkspace() {
  const [ideas, setIdeas] = useState<IdeaDTO[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [descriptionText, setDescriptionText] = useState("");
  const [status, setStatus] = useState<IdeaStatus>("planned");
  const [dirty, setDirty] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<IdeaDTO | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<IdeaStatus | "all">("all");
  const [search, setSearch] = useState("");

  useEffect(() => {
    let active = true;

    listIdeas({ pageSize: 100, status: "active" })
      .then((data) => {
        if (!active) return;
        setIdeas(data.items);
        setError(null);
      })
      .catch((caught) => {
        if (active) setError(message(caught));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const clearSelection = () => {
    setSelectedId(null);
    setIsNew(false);
    setTitle("");
    setDescription("");
    setDescriptionText("");
    setStatus("planned");
    setDirty(false);
  };

  const openIdea = (idea: IdeaDTO) => {
    setSelectedId(idea.id);
    setIsNew(false);
    setTitle(idea.title);
    setDescription(idea.description);
    setDescriptionText(idea.descriptionText);
    setStatus(idea.boardStatus);
    setDirty(false);
    setError(null);
  };

  const handleNew = () => {
    setSelectedId(null);
    setIsNew(true);
    setTitle("");
    setDescription("");
    setDescriptionText("");
    setStatus(filter === "all" ? "planned" : filter);
    setDirty(false);
    setError(null);
  };

  const handleSave = async () => {
    const trimmed = title.trim();
    if (!trimmed) {
      setError("Give your idea a title before saving.");
      return;
    }

    const payload = {
      title: trimmed,
      description,
      descriptionText,
      boardStatus: status,
    };

    setSaving(true);
    setError(null);
    try {
      if (isNew) {
        const created = await createIdea(payload);
        setIdeas((previous) => [...previous, created]);
        openIdea(created);
      } else if (selectedId !== null) {
        const updated = await updateIdea(selectedId, payload);
        setIdeas((previous) =>
          previous.map((item) => (item.id === updated.id ? updated : item))
        );
        setDirty(false);
      }
    } catch (caught) {
      setError(message(caught));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;

    setSaving(true);
    try {
      await deleteIdea(deleting.id);
      const remaining = ideas.filter((item) => item.id !== deleting.id);
      setIdeas(remaining);
      setDeleting(null);

      if (remaining[0]) {
        openIdea(remaining[0]);
      } else {
        clearSelection();
      }
    } catch (caught) {
      setError(message(caught));
    } finally {
      setSaving(false);
    }
  };

  const visibleIdeas = useMemo(() => {
    const query = search.trim().toLowerCase();
    return ideas.filter((idea) => {
      if (filter !== "all" && idea.boardStatus !== filter) return false;
      if (!query) return true;
      return (
        idea.title.toLowerCase().includes(query) ||
        idea.descriptionText.toLowerCase().includes(query)
      );
    });
  }, [ideas, filter, search]);

  const counts = useMemo(() => {
    const result: Record<IdeaStatus | "all", number> = {
      all: ideas.length,
      planned: 0,
      in_progress: 0,
      feature_request: 0,
      completed: 0,
    };
    for (const idea of ideas) result[idea.boardStatus] += 1;
    return result;
  }, [ideas]);

  const hasSelection = isNew || selectedId !== null;

  return (
    <section className="flex flex-col gap-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="type-headline-lg">Ideas</h1>
          <p className="type-body-md text-muted-foreground">
            Capture an idea and give it the detail it deserves.
          </p>
        </div>
        <Button type="button" onClick={handleNew}>
          <Plus aria-hidden="true" />
          New idea
        </Button>
      </header>

      {error && (
        <p className="type-body-sm rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-destructive" role="alert">
          {error}
        </p>
      )}

      <div className="grid items-start gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
        <div className="flex flex-col gap-3 rounded-xl border border-outline-variant bg-surface-container-lowest p-3">
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={search}
              aria-label="Search ideas"
              placeholder="Search ideas…"
              className="pl-9"
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <div role="group" aria-label="Board status filter" className="flex flex-wrap gap-1.5">
            {(["all", ...IDEA_STATUSES] as const).map((value) => (
              <Button
                key={value}
                type="button"
                size="sm"
                variant={filter === value ? "default" : "outline"}
                aria-pressed={filter === value}
                className="h-7 rounded-full px-2.5"
                onClick={() => setFilter(value)}
              >
                {value === "all" ? "All" : STATUS_LABELS[value]} · {counts[value]}
              </Button>
            ))}
          </div>

          <div className="flex flex-col gap-1">
            {loading && [0, 1, 2].map((item) => (
              <Skeleton key={item} className="h-16 w-full rounded-lg" />
            ))}

            {!loading && ideas.length === 0 && (
              <div className="flex flex-col items-center gap-3 px-3 py-10 text-center">
                <Lightbulb className="size-7 text-muted-foreground" aria-hidden="true" />
                <p className="type-title-md">
                  No ideas yet
                </p>
                <Button type="button" onClick={handleNew}>
                  <Plus aria-hidden="true" />
                  New idea
                </Button>
              </div>
            )}

            {!loading && ideas.length > 0 && visibleIdeas.length === 0 && (
              <p className="type-body-sm px-3 py-8 text-center text-muted-foreground">
                No ideas match this filter.
              </p>
            )}

            {!loading &&
              visibleIdeas.map((idea) => (
                <button
                  key={idea.id}
                  type="button"
                  aria-current={idea.id === selectedId && !isNew ? "true" : undefined}
                  onClick={() => openIdea(idea)}
                  className={`flex flex-col gap-1 rounded-lg px-3 py-2.5 text-left transition-colors ${
                    idea.id === selectedId && !isNew
                      ? "bg-primary/10 ring-1 ring-primary/30"
                      : "hover:bg-muted"
                  }`}
                >
                  <span className="flex items-start justify-between gap-2">
                    <span className="type-title-md min-w-0 flex-1 break-words">
                      {idea.title}
                    </span>
                    <span className="flex shrink-0 flex-wrap justify-end gap-1">
                      <Badge className={STATUS_BADGES[idea.boardStatus]}>
                        {STATUS_LABELS[idea.boardStatus]}
                      </Badge>
                    </span>
                  </span>
                  {idea.descriptionText && (
                    <span className="type-body-sm line-clamp-2 text-muted-foreground">
                      {idea.descriptionText}
                    </span>
                  )}
                  <span className="type-mono-sm text-muted-foreground">
                    UPDATED {relativeDate(idea.updatedAt).toUpperCase()}
                  </span>
                </button>
              ))}
          </div>
        </div>

        <div className="min-w-0">
          {!hasSelection ? (
            <div className="flex min-h-80 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-outline-variant bg-surface-container-lowest px-6 text-center">
              <Lightbulb className="size-8 text-muted-foreground" aria-hidden="true" />
              <p className="type-title-md">Select an idea</p>
              <p className="type-body-sm max-w-sm text-muted-foreground">
                Choose one from the list or create a new idea to start writing.
              </p>
              <Button type="button" onClick={handleNew}>
                <Plus aria-hidden="true" />
                New idea
              </Button>
            </div>
          ) : (
            <div className="flex flex-col gap-5 rounded-xl border border-outline-variant bg-surface-container-lowest p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
                <p className="type-title-lg">
                  {isNew ? "New idea" : "Idea details"}
                </p>
                {!isNew && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Delete ${title}`}
                    onClick={() =>
                      setDeleting(
                        ideas.find((item) => item.id === selectedId) ?? null
                      )
                    }
                  >
                    <Trash2 className="text-destructive" aria-hidden="true" />
                  </Button>
                )}
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="idea-title">Idea title</Label>
                <Input
                  id="idea-title"
                  value={title}
                  maxLength={200}
                  placeholder="What is your idea?"
                  onChange={(event) => {
                    setTitle(event.target.value);
                    setDirty(true);
                  }}
                />
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="idea-status">Board status</Label>
                <select
                  id="idea-status"
                  value={status}
                  onChange={(event) => {
                    setStatus(event.target.value as IdeaStatus);
                    setDirty(true);
                  }}
                  className="flex h-9 w-full max-w-xs rounded-lg border border-input bg-background px-3 text-sm disabled:opacity-60"
                >
                  {IDEA_STATUSES.map((value) => (
                    <option key={value} value={value}>
                      {STATUS_LABELS[value]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-2">
                <span className="type-label-md">Description</span>
                <RichTextEditor
                  html={description}
                  contentKey={isNew ? "new" : selectedId ?? "none"}
                  label="Description"
                  editable
                  placeholder="Add context, checklists, links — anything useful…"
                  minHeightClass="min-h-56"
                  onChange={(html, text) => {
                    setDescription(html);
                    setDescriptionText(text);
                    setDirty(true);
                  }}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                <p className={`type-body-sm ${dirty ? "text-warning" : "text-muted-foreground"}`}>
                  {dirty ? "Unsaved changes" : "All changes saved"}
                </p>
                <Button type="button" disabled={saving} onClick={() => void handleSave()}>
                  <Save aria-hidden="true" />
                  {saving ? "Saving…" : "Save idea"}
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      {deleting && (
        <AlertDialog open onOpenChange={(next) => { if (!next && !saving) setDeleting(null); }}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete this idea?</AlertDialogTitle>
              <AlertDialogDescription>
                “{deleting.title}” will be removed from your ideas and the Board.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={saving}>Cancel</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                disabled={saving}
                onClick={(event) => {
                  event.preventDefault();
                  void handleDelete();
                }}
              >
                {saving ? "Deleting…" : "Delete idea"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </section>
  );
}
