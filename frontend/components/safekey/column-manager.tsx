"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError } from "@/lib/api/client";
import {
  createColumn,
  deleteColumn,
  getFolder,
  listColumns,
  reorderColumns,
  updateColumn,
} from "@/lib/api/safekey";
import type { SafekeyColumnDTO, SafekeyColumnType } from "@/lib/api/types";
import {
  COLUMN_LABELS,
  SAFEKEY_COLUMN_TYPES,
} from "@/lib/safekey";

interface ColumnManagerProps {
  folderId: number;
  columns: SafekeyColumnDTO[];
  onClose: () => void;
  onChanged: (columns: SafekeyColumnDTO[]) => void;
}

const initialForm = {
  name: "",
  type: "text" as SafekeyColumnType,
  isSecret: false,
  isRequired: false,
};

export function ColumnManager({
  folderId,
  columns,
  onClose,
  onChanged,
}: ColumnManagerProps) {
  const [form, setForm] = useState(initialForm);
  const [editing, setEditing] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showDeleted, setShowDeleted] = useState(false);
  const [deletedColumns, setDeletedColumns] = useState<SafekeyColumnDTO[]>([]);

  const toggleDeleted = () => {
    const next = !showDeleted;
    setShowDeleted(next);
    if (next) {
      listColumns(folderId, "archived")
        .then(setDeletedColumns)
        .catch(() => setDeletedColumns([]));
    }
  };

  const message = (caught: unknown) =>
    caught instanceof ApiError
      ? caught.message
      : "Unable to update fields. Try again.";

  const save = async () => {
    if (!form.name.trim()) {
      setError("Give the field a name.");
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const payload = {
        name: form.name.trim(),
        type: form.type,
        isSecret: form.isSecret,
        isRequired: form.isRequired,
      };
      if (editing !== null) {
        await updateColumn(editing, payload);
      } else {
        await createColumn(folderId, payload);
      }
      onChanged((await getFolder(folderId)).columns);
      setForm(initialForm);
      setEditing(null);
    } catch (caught) {
      setError(message(caught));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (column: SafekeyColumnDTO) => {
    setBusy(true);
    setError(null);
    try {
      await deleteColumn(column.id);
      onChanged((await getFolder(folderId)).columns);
      if (showDeleted) {
        setDeletedColumns(await listColumns(folderId, "archived"));
      }
    } catch (caught) {
      setError(message(caught));
    } finally {
      setBusy(false);
    }
  };

  const move = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= columns.length) return;

    const ids = columns.map((column) => column.id);
    [ids[index], ids[target]] = [ids[target], ids[index]];

    setBusy(true);
    setError(null);
    try {
      onChanged(await reorderColumns(folderId, ids));
    } catch (caught) {
      setError(message(caught));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Manage fields</DialogTitle>
          <DialogDescription>
            Add custom fields to this vault. Password fields are always stored
            encrypted; changing secrecy re-encrypts existing values.
          </DialogDescription>
        </DialogHeader>

        {error && (
          <p className="type-body-sm text-destructive" role="alert">
            {error}
          </p>
        )}

        <div className="flex flex-col gap-2">
          {columns.length === 0 && (
            <p className="type-body-sm text-muted-foreground">
              No fields yet. Add one below.
            </p>
          )}
          {columns.map((column, index) => (
            <div
              key={column.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-outline-variant p-3"
            >
              <div className="min-w-0">
                <p className="type-title-md flex flex-wrap items-center gap-2 break-words">
                  {column.name}
                  {column.status === "archived" && (
                    <Badge variant="secondary">Deleted</Badge>
                  )}
                </p>
                <p className="type-body-sm text-muted-foreground">
                  {COLUMN_LABELS[column.type]}
                  {column.isSecret ? " · Secret" : ""}
                  {column.isRequired ? " · Required" : ""}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Move ${column.name} up`}
                  disabled={busy || index === 0}
                  onClick={() => void move(index, -1)}
                >
                  <ArrowUp aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Move ${column.name} down`}
                  disabled={busy || index === columns.length - 1}
                  onClick={() => void move(index, 1)}
                >
                  <ArrowDown aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={busy}
                  onClick={() => {
                    setEditing(column.id);
                    setForm({
                      name: column.name,
                      type: column.type,
                      isSecret: column.isSecret,
                      isRequired: column.isRequired,
                    });
                  }}
                >
                  Edit
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  className="text-destructive"
                  aria-label={`Delete field ${column.name}`}
                  disabled={busy}
                  onClick={() => void remove(column)}
                >
                  <Trash2 aria-hidden="true" />
                </Button>
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={toggleDeleted}>
            {showDeleted ? "Hide deleted fields" : "Show deleted fields"}
          </Button>
          {showDeleted &&
            (deletedColumns.length === 0 ? (
              <p className="type-body-sm text-muted-foreground">
                No deleted fields.
              </p>
            ) : (
              <ul className="flex flex-col gap-1">
                {deletedColumns.map((column) => (
                  <li
                    key={column.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-outline-variant px-3 py-2"
                  >
                    <span className="type-body-md">{column.name}</span>
                    <Badge variant="secondary">Deleted</Badge>
                  </li>
                ))}
              </ul>
            ))}
        </div>

        <div className="flex flex-col gap-3 rounded-lg border border-outline-variant bg-surface-container-low p-3">
          <p className="type-label-md">
            {editing !== null ? "Edit field" : "New field"}
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1">
              <Label htmlFor="safekey-column-name">Name</Label>
              <Input
                id="safekey-column-name"
                value={form.name}
                maxLength={40}
                onChange={(event) =>
                  setForm({ ...form, name: event.target.value })
                }
              />
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor="safekey-column-type">Type</Label>
              <select
                id="safekey-column-type"
                value={form.type}
                onChange={(event) =>
                  setForm({
                    ...form,
                    type: event.target.value as SafekeyColumnType,
                  })
                }
                className="flex h-9 w-full rounded-lg border border-input bg-background px-3 text-sm"
              >
                {SAFEKEY_COLUMN_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {COLUMN_LABELS[type]}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex flex-wrap gap-4">
            <label className="type-body-sm flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.isSecret}
                disabled={form.type === "password"}
                onChange={(event) =>
                  setForm({ ...form, isSecret: event.target.checked })
                }
              />
              Store as secret (encrypted)
            </label>
            <label className="type-body-sm flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.isRequired}
                onChange={(event) =>
                  setForm({ ...form, isRequired: event.target.checked })
                }
              />
              Required
            </label>
          </div>
        </div>

        <DialogFooter>
          {editing !== null && (
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setEditing(null);
                setForm(initialForm);
              }}
            >
              Cancel edit
            </Button>
          )}
          <Button type="button" disabled={busy} onClick={() => void save()}>
            <Plus aria-hidden="true" />
            {busy ? "Saving…" : editing !== null ? "Save field" : "Add field"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
