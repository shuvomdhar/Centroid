"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Copy,
  Eye,
  Plus,
  Search,
  Settings2,
  Trash2,
} from "lucide-react";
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
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ColumnManager } from "@/components/safekey/column-manager";
import { EntryDrawer } from "@/components/safekey/entry-drawer";
import { ApiError } from "@/lib/api/client";
import {
  deleteFolder,
  getFolder,
  listItems,
  revealValue,
} from "@/lib/api/safekey";
import type {
  SafekeyColumnDTO,
  SafekeyFolderDTO,
  SafekeyItemDTO,
} from "@/lib/api/types";
import { COLOR_CLASSES } from "@/lib/safekey";

interface VaultDetailProps {
  folder: SafekeyFolderDTO;
  onBack: () => void;
  onFolderDeleted: (folderId: number) => void;
  onItemDeleted: (itemId: number) => void;
  onEditFolder: (folder: SafekeyFolderDTO) => void;
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function VaultDetail({
  folder,
  onBack,
  onFolderDeleted,
  onItemDeleted,
  onEditFolder,
}: VaultDetailProps) {
  const [detail, setDetail] = useState<SafekeyFolderDTO>(folder);
  const [items, setItems] = useState<SafekeyItemDTO[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [editingItem, setEditingItem] = useState<SafekeyItemDTO | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [columnsOpen, setColumnsOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [revealed, setRevealed] = useState<Record<string, string>>({});

  const reload = useCallback(() => {
    void Promise.all([
      getFolder(folder.id).then(setDetail),
      listItems(folder.id, { status: "active", pageSize: 100 }).then((data) =>
        setItems(data.items.filter((item) => item.status === "active"))
      ),
    ])
      .catch((caught) =>
        setError(
          caught instanceof ApiError
            ? caught.message
            : "Unable to load this vault."
        )
      )
      .finally(() => setLoading(false));
  }, [folder.id]);

  useEffect(() => {
    reload();
  }, [reload]);

  const visible = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return items;
    return items.filter(
      (item) =>
        item.title.toLowerCase().includes(query) ||
        item.notes.toLowerCase().includes(query) ||
        item.values.some((value) =>
          (value.value ?? "").toLowerCase().includes(query)
        )
    );
  }, [items, search]);

  const openNew = () => {
    setEditingItem(null);
    setDrawerOpen(true);
  };

  const openItem = (item: SafekeyItemDTO) => {
    setEditingItem(item);
    setDrawerOpen(true);
  };

  const reveal = async (itemId: number, columnId: number) => {
    const key = `${itemId}:${columnId}`;
    if (revealed[key] !== undefined) {
      setRevealed((current) => {
        const next = { ...current };
        delete next[key];
        return next;
      });
      return;
    }
    try {
      const result = await revealValue(itemId, columnId);
      setRevealed((current) => ({ ...current, [key]: result.value }));
      window.setTimeout(() => {
        setRevealed((current) => {
          const next = { ...current };
          delete next[key];
          return next;
        });
      }, 20_000);
    } catch (caught) {
      setError(
        caught instanceof ApiError ? caught.message : "Unable to reveal secret."
      );
    }
  };

  const copy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      setError("Copy is unavailable in this browser.");
    }
  };

  const removeFolder = async () => {
    setBusy(true);
    try {
      await deleteFolder(folder.id);
      setConfirming(false);
      onFolderDeleted(folder.id);
    } catch (caught) {
      setError(
        caught instanceof ApiError ? caught.message : "Unable to delete vault."
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="flex flex-col gap-5">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="self-start"
            onClick={onBack}
          >
            <ArrowLeft aria-hidden="true" />
            All vaults
          </Button>
          <div className="flex items-center gap-3">
            <span
              className={`size-10 rounded-lg ${COLOR_CLASSES[detail.color] ?? COLOR_CLASSES.olive}`}
              aria-hidden="true"
            />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="type-headline-lg">{detail.name}</h1>
              </div>
              {detail.description && (
                <p className="type-body-md text-muted-foreground">
                  {detail.description}
                </p>
              )}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => setColumnsOpen(true)}
          >
            <Settings2 aria-hidden="true" />
            Manage fields
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => onEditFolder(detail)}
          >
            Edit vault
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="text-destructive"
            onClick={() => setConfirming(true)}
          >
            <Trash2 aria-hidden="true" />
            Delete vault
          </Button>
        </div>
      </header>

      {error && (
        <p className="type-body-sm rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-destructive" role="alert">
          {error}
        </p>
      )}
      {status && (
        <p className="type-body-sm text-success" role="status">
          {status}
        </p>
      )}

      <div className="flex flex-col gap-3 rounded-xl border border-outline-variant bg-surface-container-lowest p-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={search}
            aria-label="Search entries"
            placeholder="Search entries…"
            className="pl-9"
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <Button type="button" onClick={openNew}>
          <Plus aria-hidden="true" />
          Add entry
        </Button>
      </div>

      {loading ? (
        <Skeleton className="h-64 w-full rounded-xl" />
      ) : visible.length === 0 ? (
        <div className="rounded-xl border border-dashed border-outline-variant px-6 py-14 text-center">
          <p className="type-title-md">
            No entries yet
          </p>
          <p className="type-body-sm mt-1 text-muted-foreground">
            Add an entry to store its fields in this vault.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-outline-variant bg-surface-container-lowest">
          <table className="w-full min-w-[640px] text-left">
            <thead className="border-b border-border bg-surface-container-low">
              <tr>
                <th className="type-label-md px-4 py-3">Title</th>
                {detail.columns.map((column) => (
                  <th key={column.id} className="type-label-md px-4 py-3">
                    {column.name}
                  </th>
                ))}
                <th className="type-label-md px-4 py-3">Updated</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((item) => (
                <tr
                  key={item.id}
                  className="border-b border-border last:border-0 hover:bg-muted/50"
                >
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      className="type-title-md text-left hover:underline disabled:no-underline"
                      onClick={() => openItem(item)}
                    >
                      {item.title}
                    </button>
                  </td>
                  {detail.columns.map((column) => {
                    const value = item.values.find(
                      (entry) => entry.columnId === column.id
                    );
                    const key = `${item.id}:${column.id}`;
                    const shown = revealed[key];
                    return (
                      <td key={column.id} className="px-4 py-3">
                        {column.isSecret ? (
                          value?.hasValue ? (
                            <div className="flex items-center gap-1">
                              <span className="type-mono-sm">
                                {shown === undefined ? "••••••" : shown}
                              </span>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                aria-label={`${shown === undefined ? "Reveal" : "Hide"} ${column.name} for ${item.title}`}
                                onClick={() => void reveal(item.id, column.id)}
                              >
                                <Eye aria-hidden="true" />
                              </Button>
                              {shown !== undefined && (
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon-sm"
                                  aria-label={`Copy ${column.name} for ${item.title}`}
                                  onClick={() => void copy(shown)}
                                >
                                  <Copy aria-hidden="true" />
                                </Button>
                              )}
                            </div>
                          ) : (
                            <span className="type-body-sm text-muted-foreground">
                              —
                            </span>
                          )
                        ) : (
                          <span className="type-body-sm break-all">
                            {value?.value || "—"}
                          </span>
                        )}
                      </td>
                    );
                  })}
                  <td className="type-mono-sm px-4 py-3 text-muted-foreground">
                    {formatDate(item.updatedAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {columnsOpen && (
        <ColumnManager
          folderId={folder.id}
          columns={detail.columns}
          onClose={() => setColumnsOpen(false)}
          onChanged={(columns: SafekeyColumnDTO[]) => {
            setDetail((current) => ({ ...current, columns }));
            setStatus("Fields updated.");
            setLoading(true);
            reload();
          }}
        />
      )}

      {drawerOpen && (
        <EntryDrawer
          folderId={folder.id}
          columns={detail.columns}
          item={editingItem}
          onClose={() => setDrawerOpen(false)}
          onSaved={(saved, created) => {
            setDrawerOpen(false);
            setStatus(created ? "Entry created." : "Entry updated.");
            setLoading(true);
            reload();
          }}
          onDeleted={(itemId) => {
            setDrawerOpen(false);
            setStatus("Entry deleted.");
            onItemDeleted(itemId);
            setLoading(true);
            reload();
          }}
        />
      )}

      {confirming && (
        <AlertDialog open onOpenChange={(next) => !next && setConfirming(false)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete this vault?</AlertDialogTitle>
              <AlertDialogDescription>
                “{detail.name}” and its entries will be removed from your vaults.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                disabled={busy}
                onClick={(event) => {
                  event.preventDefault();
                  void removeFolder();
                }}
              >
                {busy ? "Deleting…" : "Delete vault"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </section>
  );
}
