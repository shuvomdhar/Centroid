"use client";

import { useState } from "react";
import { BoardWorkspace } from "@/components/notes/board-workspace";
import { IdeasWorkspace } from "@/components/notes/ideas-workspace";
import { NotesWorkspace } from "@/components/notes/notes-workspace";
import { Button } from "@/components/ui/button";

const TABS = [
  { id: "notes", label: "Notes" },
  { id: "ideas", label: "Ideas" },
  { id: "board", label: "Board" },
] as const;

type Tab = (typeof TABS)[number]["id"];

/** The Notes feature area hosts notes, ideas and their shared board. */
export function NotesTabs() {
  const [tab, setTab] = useState<Tab>("notes");

  return (
    <div className="flex flex-col gap-6">
      <div
        role="tablist"
        aria-label="Notes workspace sections"
        className="inline-flex self-start rounded-lg border border-outline-variant bg-surface-container-lowest p-1"
      >
        {TABS.map((item) => (
          <Button
            key={item.id}
            type="button"
            role="tab"
            id={`notes-tab-${item.id}`}
            aria-controls={`notes-panel-${item.id}`}
            aria-selected={tab === item.id}
            size="sm"
            variant={tab === item.id ? "default" : "ghost"}
            className="h-7 px-3"
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </Button>
        ))}
      </div>

      <div
        role="tabpanel"
        id={`notes-panel-${tab}`}
        aria-labelledby={`notes-tab-${tab}`}
      >
        {tab === "notes" ? (
          <NotesWorkspace />
        ) : tab === "ideas" ? (
          <IdeasWorkspace />
        ) : (
          <BoardWorkspace onManageIdeas={() => setTab("ideas")} />
        )}
      </div>
    </div>
  );
}
