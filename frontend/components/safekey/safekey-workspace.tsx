"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Camera,
  Cloud,
  Code2,
  Folder as FolderIcon,
  Gamepad2,
  Globe2,
  KeyRound,
  Landmark,
  Lock,
  Mail,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserRound,
  Briefcase,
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
import { Skeleton } from "@/components/ui/skeleton";
import { VaultDetail } from "@/components/safekey/vault-detail";
import { ApiError } from "@/lib/api/client";
import {
  createFolder,
  deleteFolder,
  listFolders,
  searchSafekey,
  updateFolder,
} from "@/lib/api/safekey";
import type {
  SafekeyFolderDTO,
  SafekeySearchHit,
} from "@/lib/api/types";
import {
  COLOR_CLASSES,
  COLOR_SWATCHES,
  ICON_LABELS,
  TEMPLATE_OPTIONS,
} from "@/lib/safekey";

const ICONS: Record<string, typeof FolderIcon> = {
  folder: FolderIcon,
  key: KeyRound,
  globe: Globe2,
  bank: Landmark,
  briefcase: Briefcase,
  user: UserRound,
  cloud: Cloud,
  gamepad: Gamepad2,
  mail: Mail,
  lock: Lock,
  code: Code2,
  camera: Camera,
};

const blankFolder = {
  name: "",
  description: "",
  color: "olive",
  icon: "folder",
  template: "blank",
};

type FolderForm = typeof blankFolder;

function FolderDialog({
  folder,
  onClose,
  onSaved,
}: {
  folder: SafekeyFolderDTO | null;
  onClose: () => void;
  onSaved: (folder: SafekeyFolderDTO) => void;
}) {
  const [form, setForm] = useState<FolderForm>(
    folder
      ? {
          name: folder.name,
          description: folder.description,
          color: folder.color,
          icon: folder.icon,
          template: "blank",
        }
      : blankFolder
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    if (!form.name.trim()) {
      setError("Give the vault a name.");
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const saved = folder
        ? await updateFolder(folder.id, {
            name: form.name.trim(),
            description: form.description,
            color: form.color,
            icon: form.icon,
          })
        : await createFolder({
            name: form.name.trim(),
            description: form.description,
            color: form.color,
            icon: form.icon,
            template: form.template,
          });
      onSaved(saved);
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : "Unable to save the vault. Try again."
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{folder ? "Edit vault" : "New vault"}</DialogTitle>
          <DialogDescription>
            Vaults keep related accounts together. Choose a template to start
            with the right fields.
          </DialogDescription>
        </DialogHeader>

        {error && (
          <p className="type-body-sm text-destructive" role="alert">
            {error}
          </p>
        )}

        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <Label htmlFor="safekey-folder-name">Name</Label>
            <Input
              id="safekey-folder-name"
              value={form.name}
              maxLength={60}
              onChange={(event) =>
                setForm({ ...form, name: event.target.value })
              }
            />
          </div>
          <div className="flex flex-col gap-1">
            <Label htmlFor="safekey-folder-description">
              Description (optional)
            </Label>
            <Input
              id="safekey-folder-description"
              value={form.description}
              maxLength={240}
              onChange={(event) =>
                setForm({ ...form, description: event.target.value })
              }
            />
          </div>

          {!folder && (
            <div className="flex flex-col gap-2">
              <span className="type-label-md">Template</span>
              <div className="grid gap-2 sm:grid-cols-3">
                {TEMPLATE_OPTIONS.map((option) => (
                  <button
                    key={option.key}
                    type="button"
                    aria-pressed={form.template === option.key}
                    className={`rounded-lg border p-3 text-left transition ${
                      form.template === option.key
                        ? "border-primary bg-primary/5"
                        : "border-outline-variant hover:bg-muted"
                    }`}
                    onClick={() =>
                      setForm({ ...form, template: option.key })
                    }
                  >
                    <span className="type-title-md block">{option.label}</span>
                    <span className="type-body-sm text-muted-foreground">
                      {option.description}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-col gap-2">
            <span className="type-label-md">Colour</span>
            <div className="flex flex-wrap gap-2">
              {Object.entries(COLOR_SWATCHES).map(([name, className]) => (
                <button
                  key={name}
                  type="button"
                  aria-label={`Colour ${name}`}
                  aria-pressed={form.color === name}
                  className={`size-8 rounded-full border-2 ${className} ${
                    form.color === name
                      ? "border-primary ring-2 ring-primary/30"
                      : "border-transparent"
                  }`}
                  onClick={() => setForm({ ...form, color: name })}
                />
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <span className="type-label-md">Icon</span>
            <div className="flex flex-wrap gap-2">
              {Object.entries(ICONS).map(([name, Icon]) => (
                <button
                  key={name}
                  type="button"
                  aria-label={`Icon ${ICON_LABELS[name] ?? name}`}
                  aria-pressed={form.icon === name}
                  className={`size-9 rounded-lg border ${
                    form.icon === name
                      ? "border-primary bg-primary/10"
                      : "border-outline-variant hover:bg-muted"
                  }`}
                  onClick={() => setForm({ ...form, icon: name })}
                >
                  <Icon
                    className="mx-auto size-4"
                    aria-hidden="true"
                  />
                </button>
              ))}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" disabled={busy} onClick={() => void save()}>
            {busy ? "Saving…" : folder ? "Save vault" : "Create vault"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function SafekeyWorkspace() {
  const [folders, setFolders] = useState<SafekeyFolderDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [results, setResults] = useState<SafekeySearchHit[]>([]);
  const [folderForm, setFolderForm] = useState<{
    folder: SafekeyFolderDTO | null;
    open: boolean;
  }>({ folder: null, open: false });
  const [openFolder, setOpenFolder] = useState<SafekeyFolderDTO | null>(null);
  const [deleting, setDeleting] = useState<SafekeyFolderDTO | null>(null);
  const [busy, setBusy] = useState(false);

  const reload = useCallback(() => {
    listFolders({ status: "active", pageSize: 100 })
      .then((data) =>
        setFolders(data.items.filter((folder) => folder.status === "active"))
      )
      .catch((caught) =>
        setError(
          caught instanceof ApiError
            ? caught.message
            : "Unable to load your vaults."
        )
      )
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  useEffect(() => {
    const query = search.trim();
    if (query.length < 2) return;
    let active = true;
    const handle = setTimeout(() => {
      searchSafekey(query)
        .then((hits) => {
          if (active) setResults(hits);
        })
        .catch(() => {
          if (active) setResults([]);
        });
    }, 250);
    return () => {
      active = false;
      clearTimeout(handle);
    };
  }, [search]);

  const remove = async () => {
    if (!deleting) return;
    setBusy(true);
    setError(null);
    try {
      await deleteFolder(deleting.id);
      setDeleting(null);
      setStatus("Vault deleted.");
      setResults((current) =>
        current.filter((hit) => hit.folderId !== deleting.id)
      );
      if (openFolder?.id === deleting.id) setOpenFolder(null);
      setLoading(true);
      reload();
    } catch (caught) {
      setError(
        caught instanceof ApiError ? caught.message : "Unable to delete vault."
      );
    } finally {
      setBusy(false);
    }
  };

  if (openFolder && openFolder.status === "active") {
    return (
      <VaultDetail
        folder={openFolder}
        onBack={() => setOpenFolder(null)}
        onFolderDeleted={(folderId) => {
          setOpenFolder(null);
          setStatus("Vault deleted.");
          setResults((current) =>
            current.filter((hit) => hit.folderId !== folderId)
          );
          setLoading(true);
          reload();
        }}
        onItemDeleted={(itemId) =>
          setResults((current) => current.filter((hit) => hit.id !== itemId))
        }
        onEditFolder={(folder) =>
          setFolderForm({ folder, open: true })
        }
      />
    );
  }

  return (
    <section className="flex flex-col gap-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="type-headline-lg">Safekey</h1>
          <p className="type-body-md text-muted-foreground">
            Encrypted vaults for passwords, keys and sensitive notes. Only you
            can see them.
          </p>
        </div>
        <Button type="button" onClick={() => setFolderForm({ folder: null, open: true })}>
          <Plus aria-hidden="true" />
          New vault
        </Button>
      </header>

      <div className="relative">
        <Search
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          type="search"
          value={search}
          aria-label="Search all entries"
          placeholder="Search across all vaults…"
          className="pl-9"
          onChange={(event) => {
            setSearch(event.target.value);
            if (event.target.value.trim().length < 2) setResults([]);
          }}
        />
      </div>

      {search.trim().length >= 2 && (
        <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-3">
          <p className="type-label-md mb-2">Search results</p>
          {results.length === 0 ? (
            <p className="type-body-sm text-muted-foreground">
              No matching entries.
            </p>
          ) : (
            <ul className="flex flex-col gap-1">
              {results.map((hit) => (
                <li key={hit.id}>
                  <button
                    type="button"
                    className="flex w-full flex-col gap-1 rounded-lg px-3 py-2 text-left hover:bg-muted"
                    onClick={() => {
                      const folder = folders.find(
                        (candidate) => candidate.id === hit.folderId
                      );
                      if (folder) setOpenFolder(folder);
                    }}
                  >
                    <span className="type-title-md">{hit.title}</span>
                    <span className="type-body-sm text-muted-foreground">
                      {hit.folderName} · {hit.matchedField}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {status && (
        <p className="type-body-sm text-success" role="status">
          {status}
        </p>
      )}
      {error && (
        <p className="type-body-sm rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-destructive" role="alert">
          {error}
        </p>
      )}

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((item) => (
            <Skeleton key={item} className="h-40 rounded-xl" />
          ))}
        </div>
      ) : folders.length === 0 ? (
        <div className="rounded-xl border border-dashed border-outline-variant px-6 py-14 text-center">
          <p className="type-title-md">
            No vaults yet
          </p>
          <p className="type-body-sm mt-1 text-muted-foreground">
            Create a vault to start storing entries securely.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {folders.map((folder) => {
            const Icon = ICONS[folder.icon] ?? FolderIcon;
            return (
              <article
                key={folder.id}
                className="flex flex-col gap-3 rounded-xl border border-outline-variant bg-surface-container-lowest p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    className="flex min-w-0 items-center gap-3 text-left"
                    onClick={() =>
                      folder.status === "active" && setOpenFolder(folder)
                    }
                  >
                    <span
                      className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${COLOR_CLASSES[folder.color] ?? COLOR_CLASSES.olive}`}
                    >
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <span className="min-w-0">
                      <span className="type-title-lg block break-words">
                        {folder.name}
                      </span>
                    </span>
                  </button>
                </div>

                {folder.description && (
                  <p className="type-body-sm line-clamp-2 text-muted-foreground">
                    {folder.description}
                  </p>
                )}

                <p className="type-mono-sm text-muted-foreground">
                  {folder.itemCount} ENTRIES · {folder.columns.length} FIELDS
                </p>

                <div className="mt-auto flex flex-wrap justify-end gap-1 border-t border-border pt-3">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Edit ${folder.name}`}
                    onClick={() => setFolderForm({ folder, open: true })}
                  >
                    <Pencil aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    className="text-destructive"
                    aria-label={`Delete ${folder.name}`}
                    onClick={() => setDeleting(folder)}
                  >
                    <Trash2 aria-hidden="true" />
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {folderForm.open && (
        <FolderDialog
          folder={folderForm.folder}
          onClose={() => setFolderForm({ folder: null, open: false })}
          onSaved={(saved) => {
            setFolderForm({ folder: null, open: false });
            setStatus("Vault saved.");
            if (openFolder?.id === saved.id) setOpenFolder(saved);
            setLoading(true);
            reload();
          }}
        />
      )}

      {deleting && (
        <AlertDialog open onOpenChange={(next) => !next && setDeleting(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete this vault?</AlertDialogTitle>
              <AlertDialogDescription>
                “{deleting.name}” and its entries will be removed from your vaults.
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
                {busy ? "Deleting…" : "Delete vault"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </section>
  );
}
