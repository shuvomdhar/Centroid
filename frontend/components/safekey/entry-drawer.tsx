"use client";

import { useState } from "react";
import { Copy, Eye, EyeOff, Trash2 } from "lucide-react";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ApiError } from "@/lib/api/client";
import {
  createItem,
  deleteItem,
  revealValue,
  updateItem,
} from "@/lib/api/safekey";
import type { SafekeyColumnDTO, SafekeyItemDTO } from "@/lib/api/types";
import { COLUMN_LABELS, inputTypeFor } from "@/lib/safekey";

interface EntryDrawerProps {
  folderId: number;
  columns: SafekeyColumnDTO[];
  item: SafekeyItemDTO | null;
  onClose: () => void;
  onSaved: (item: SafekeyItemDTO, created: boolean) => void;
  onDeleted: (itemId: number) => void;
}

export function EntryDrawer({
  folderId,
  columns,
  item,
  onClose,
  onSaved,
  onDeleted,
}: EntryDrawerProps) {
  const [title, setTitle] = useState(item?.title ?? "");
  const [notes, setNotes] = useState(item?.notes ?? "");
  const [values, setValues] = useState<Record<string, string>>({});
  const [revealed, setRevealed] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  const message = (caught: unknown) =>
    caught instanceof ApiError
      ? caught.message
      : "Unable to save this entry. Try again.";

  const save = async () => {
    if (!title.trim()) {
      setError("Give this entry a title.");
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const payload = { title: title.trim(), notes, values };
      const saved =
        item === null
          ? await createItem(folderId, payload)
          : await updateItem(item.id, payload);
      onSaved(saved, item === null);
    } catch (caught) {
      setError(message(caught));
    } finally {
      setBusy(false);
    }
  };

  const reveal = async (column: SafekeyColumnDTO) => {
    if (!item) return;
    try {
      const result = await revealValue(item.id, column.id);
      setRevealed((current) => ({ ...current, [column.id]: result.value }));
    } catch (caught) {
      setError(message(caught));
    }
  };

  const copy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      setError("Copy is unavailable in this browser. Select the text instead.");
    }
  };

  const remove = async () => {
    if (!item) return;
    setBusy(true);
    setError(null);
    try {
      await deleteItem(item.id);
      setConfirming(false);
      onDeleted(item.id);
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
          <DialogTitle>{item ? "Edit entry" : "New entry"}</DialogTitle>
          <DialogDescription>
            Secret fields are stored encrypted and never returned in the entry
            list. Leave a secret blank while editing to keep its current value.
          </DialogDescription>
        </DialogHeader>

        {error && (
          <p className="type-body-sm text-destructive" role="alert">
            {error}
          </p>
        )}

        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <Label htmlFor="safekey-entry-title">Title</Label>
            <Input
              id="safekey-entry-title"
              value={title}
              maxLength={120}
              onChange={(event) => setTitle(event.target.value)}
            />
          </div>

          {columns.map((column) => {
            const current = item?.values.find((v) => v.columnId === column.id);
            const shown = revealed[column.id];
            return (
              <div key={column.id} className="flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor={`safekey-field-${column.id}`}>
                    {column.name}
                    <span className="type-body-sm ml-2 text-muted-foreground">
                      {COLUMN_LABELS[column.type]}
                      {column.isRequired ? " · Required" : ""}
                    </span>
                  </Label>
                  {column.isSecret && item && current?.hasValue && (
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`${shown === undefined ? "Reveal" : "Hide"} ${column.name}`}
                        onClick={() =>
                          shown === undefined
                            ? void reveal(column)
                            : setRevealed((previous) => {
                                const next = { ...previous };
                                delete next[column.id];
                                return next;
                              })
                        }
                      >
                        {shown === undefined ? (
                          <Eye aria-hidden="true" />
                        ) : (
                          <EyeOff aria-hidden="true" />
                        )}
                      </Button>
                      {shown !== undefined && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Copy ${column.name}`}
                          onClick={() => void copy(shown)}
                        >
                          <Copy aria-hidden="true" />
                        </Button>
                      )}
                    </div>
                  )}
                </div>
                <Input
                  id={`safekey-field-${column.id}`}
                  type={column.isSecret ? "password" : inputTypeFor(column.type)}
                  value={
                    shown ??
                    values[String(column.id)] ??
                    (column.isSecret ? "" : (current?.value ?? ""))
                  }
                  placeholder={
                    column.isSecret && item && current?.hasValue
                      ? "Leave blank to keep the saved secret"
                      : ""
                  }
                  onChange={(event) =>
                    setValues((previous) => ({
                      ...previous,
                      [String(column.id)]: event.target.value,
                    }))
                  }
                />
              </div>
            );
          })}

          <div className="flex flex-col gap-1">
            <Label htmlFor="safekey-entry-notes">Notes</Label>
            <Textarea
              id="safekey-entry-notes"
              value={notes}
              maxLength={5000}
              rows={4}
              onChange={(event) => setNotes(event.target.value)}
            />
          </div>
        </div>

        <DialogFooter>
          {item && (
            <Button
              type="button"
              variant="ghost"
              className="text-destructive"
              onClick={() => setConfirming(true)}
            >
              <Trash2 aria-hidden="true" />
              Delete entry
            </Button>
          )}
          <Button type="button" disabled={busy} onClick={() => void save()}>
            {busy ? "Saving…" : item ? "Save changes" : "Create entry"}
          </Button>
        </DialogFooter>
      </DialogContent>

      {confirming && item && (
        <AlertDialog open onOpenChange={(next) => !next && setConfirming(false)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete this entry?</AlertDialogTitle>
              <AlertDialogDescription>
                “{item.title}” will be removed from this vault.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                disabled={busy}
                onClick={(event) => {
                  event.preventDefault();
                  void remove();
                }}
              >
                {busy ? "Deleting…" : "Delete entry"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </Dialog>
  );
}
