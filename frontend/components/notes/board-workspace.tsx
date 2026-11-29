"use client";

import { useEffect, useMemo, useState } from "react";
import { GripVertical, Kanban, Plus, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api/client";
import {
  createIdea,
  listIdeas,
  moveIdea,
} from "@/lib/api/ideas";
import type { IdeaDTO, IdeaStatus } from "@/lib/api/types";
import {
  IDEA_STATUSES,
  STATUS_BADGES,
  STATUS_DOTS,
  STATUS_LABELS,
} from "@/lib/idea-status";

/** Board view over the same ideas as the Ideas tab, with drag-and-drop moves. */
export function BoardWorkspace({ onManageIdeas }: { onManageIdeas: () => void }) {
  const [ideas, setIdeas] = useState<IdeaDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<number | null>(null);
  const [dragOver, setDragOver] = useState<IdeaStatus | null>(null);
  const [addingTo, setAddingTo] = useState<IdeaStatus | null>(null);
  const [newTitle, setNewTitle] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    let active = true;

    listIdeas({ pageSize: 100, status: "active" })
      .then((data) => {
        if (!active) return;
        setIdeas(data.items);
        setError(null);
      })
      .catch((caught) => {
        if (active) {
          setError(
            caught instanceof ApiError
              ? caught.message
              : "Unable to load the board."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const grouped = useMemo(() => {
    const result: Record<IdeaStatus, IdeaDTO[]> = {
      planned: [],
      in_progress: [],
      feature_request: [],
      completed: [],
    };
    for (const idea of ideas) {
      if (idea.status === "active") result[idea.boardStatus].push(idea);
    }
    for (const status of IDEA_STATUSES) {
      result[status].sort((a, b) => a.position - b.position);
    }
    return result;
  }, [ideas]);

  const handleMove = async (id: number, nextStatus: IdeaStatus) => {
    const existing = ideas.find((idea) => idea.id === id);
    if (!existing || existing.boardStatus === nextStatus) return;

    setIdeas((previous) =>
      previous.map((idea) =>
        idea.id === id ? { ...idea, boardStatus: nextStatus } : idea
      )
    );
    setError(null);

    try {
      const updated = await moveIdea(id, nextStatus);
      setIdeas((previous) =>
        previous.map((idea) => (idea.id === id ? updated : idea))
      );
    } catch (caught) {
      setIdeas((previous) =>
        previous.map((idea) => (idea.id === id ? existing : idea))
      );
      setError(
        caught instanceof ApiError ? caught.message : "Unable to move the idea."
      );
    }
  };

  const handleQuickAdd = async (status: IdeaStatus) => {
    const trimmed = newTitle.trim();
    if (!trimmed) return;

    setCreating(true);
    setError(null);
    try {
      const created = await createIdea({ title: trimmed, boardStatus: status });
      setIdeas((previous) => [...previous, created]);
      setNewTitle("");
      setAddingTo(null);
    } catch (caught) {
      setError(
        caught instanceof ApiError ? caught.message : "Unable to add the idea."
      );
    } finally {
      setCreating(false);
    }
  };

  return (
    <section className="flex flex-col gap-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="type-headline-lg">Board</h1>
          <p className="type-body-md text-muted-foreground">
            Drag idea cards between columns, or use the status menu on a card.
          </p>
        </div>
        <Button type="button" variant="outline" onClick={onManageIdeas}>
          Manage ideas
        </Button>
      </header>

      {error && (
        <p className="type-body-sm rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-destructive" role="alert">
          {error}
        </p>
      )}

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {IDEA_STATUSES.map((status) => (
            <Skeleton key={status} className="h-96 rounded-xl" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {IDEA_STATUSES.map((status) => {
            const columnIdeas = grouped[status];
            const isOver = dragOver === status;

            return (
              <section
                key={status}
                aria-label={`${STATUS_LABELS[status]} ideas`}
                onDragOver={(event) => {
                  event.preventDefault();
                  event.dataTransfer.dropEffect = "move";
                  setDragOver(status);
                }}
                onDragLeave={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget as Node)) {
                    setDragOver((current) => (current === status ? null : current));
                  }
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  const raw =
                    event.dataTransfer.getData("text/plain") ||
                    String(draggingId ?? "");
                  const id = Number(raw);
                  setDragOver(null);
                  setDraggingId(null);
                  if (Number.isInteger(id) && id > 0) void handleMove(id, status);
                }}
                className={`flex min-h-96 flex-col rounded-xl border border-outline-variant bg-surface-container-low p-3 transition ${
                  isOver ? "ring-2 ring-primary/50" : ""
                }`}
              >
                <div className="flex items-center justify-between gap-2 px-1">
                  <div className="flex items-center gap-2">
                    <span className={`size-2 rounded-full ${STATUS_DOTS[status]}`} />
                    <h2 className="type-title-md">{STATUS_LABELS[status]}</h2>
                    <Badge variant="secondary">{columnIdeas.length}</Badge>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Add an idea to ${STATUS_LABELS[status]}`}
                    onClick={() => {
                      setAddingTo(addingTo === status ? null : status);
                      setNewTitle("");
                    }}
                  >
                    {addingTo === status ? (
                      <X aria-hidden="true" />
                    ) : (
                      <Plus aria-hidden="true" />
                    )}
                  </Button>
                </div>

                {addingTo === status && (
                  <div className="mt-3 rounded-lg border border-outline-variant bg-surface-container-lowest p-2">
                    <Input
                      autoFocus
                      type="text"
                      value={newTitle}
                      aria-label={`New idea title for ${STATUS_LABELS[status]}`}
                      maxLength={200}
                      placeholder="Idea title, then Enter"
                      onChange={(event) => setNewTitle(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") {
                          event.preventDefault();
                          void handleQuickAdd(status);
                        }
                        if (event.key === "Escape") {
                          setAddingTo(null);
                          setNewTitle("");
                        }
                      }}
                    />
                    <div className="mt-2 flex justify-end gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setAddingTo(null);
                          setNewTitle("");
                        }}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        disabled={creating || !newTitle.trim()}
                        onClick={() => void handleQuickAdd(status)}
                      >
                        {creating ? "Adding…" : "Add"}
                      </Button>
                    </div>
                  </div>
                )}

                <div className="mt-3 flex flex-1 flex-col gap-2">
                  {columnIdeas.length === 0 && addingTo !== status && (
                    <div className="flex h-28 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-outline-variant text-center">
                      <Kanban className="size-5 text-muted-foreground" aria-hidden="true" />
                      <p className="type-body-sm text-muted-foreground">
                        Drop an idea here or add one.
                      </p>
                    </div>
                  )}

                  {columnIdeas.map((idea) => (
                    <article
                      key={idea.id}
                      draggable
                      onDragStart={(event) => {
                        setDraggingId(idea.id);
                        event.dataTransfer.effectAllowed = "move";
                        event.dataTransfer.setData("text/plain", String(idea.id));
                      }}
                      onDragEnd={() => {
                        setDraggingId(null);
                        setDragOver(null);
                      }}
                      className={`rounded-lg border border-outline-variant bg-surface-container-lowest p-3 ${
                        draggingId === idea.id ? "opacity-40" : ""
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        <GripVertical
                          className="mt-0.5 size-3.5 shrink-0 text-muted-foreground"
                          aria-hidden="true"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="type-title-md break-words">{idea.title}</p>
                          {idea.descriptionText && (
                            <p className="type-body-sm mt-1 line-clamp-2 text-muted-foreground">
                              {idea.descriptionText}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="mt-3 flex items-center justify-between gap-2 border-t border-border pt-2">
                        <Badge className={STATUS_BADGES[idea.boardStatus]}>
                          {STATUS_LABELS[idea.boardStatus]}
                        </Badge>
                      </div>
                      <label className="mt-2 block">
                        <span className="sr-only">
                          Move “{idea.title}” to another column
                        </span>
                        <select
                          value={idea.boardStatus}
                          onChange={(event) =>
                            void handleMove(idea.id, event.target.value as IdeaStatus)
                          }
                          className="h-8 w-full rounded-lg border border-input bg-background px-2 text-xs"
                        >
                          {IDEA_STATUSES.map((value) => (
                            <option key={value} value={value}>
                              Move to {STATUS_LABELS[value]}
                            </option>
                          ))}
                        </select>
                      </label>
                    </article>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </section>
  );
}
