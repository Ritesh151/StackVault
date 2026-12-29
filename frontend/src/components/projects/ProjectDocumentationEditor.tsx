'use client';

import { useState } from 'react';
import { TECHNICAL_NOTE_TABS } from '@/config/projects';
import { cn } from '@/lib/utils';
import type { TechnicalNotes } from '@/types/project';

interface ProjectDocumentationEditorProps {
  value: TechnicalNotes;
  onChange: (next: TechnicalNotes) => void;
  rows?: number;
}

export function ProjectDocumentationEditor({
  value,
  onChange,
  rows = 6,
}: ProjectDocumentationEditorProps) {
  const [activeTab, setActiveTab] =
    useState<keyof TechnicalNotes>('additional_notes');

  const activeNote =
    TECHNICAL_NOTE_TABS.find((t) => t.key === activeTab) ??
    TECHNICAL_NOTE_TABS[0];

  return (
    <div className="space-y-3">
      <div
        role="tablist"
        aria-label="Project documentation sections"
        className="flex flex-wrap gap-1 rounded-xl border border-hairline bg-canvas-secondary/55 p-1"
      >
        {TECHNICAL_NOTE_TABS.map((tab) => {
          const isCurrent = activeTab === tab.key;
          const hasContent = Boolean(value[tab.key]?.trim());
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isCurrent}
              onClick={() => setActiveTab(tab.key)}
              className={cn(
                'inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all duration-150',
                isCurrent
                  ? 'bg-accent text-white shadow-xs'
                  : 'text-ink-secondary hover:bg-surface/80 hover:text-ink'
              )}
            >
              <span className="truncate">{tab.shortLabel}</span>
              {hasContent ? (
                <span
                  className={cn(
                    'h-1.5 w-1.5 rounded-full',
                    isCurrent ? 'bg-white' : 'bg-status-success'
                  )}
                  aria-hidden="true"
                />
              ) : null}
            </button>
          );
        })}
      </div>

      <div key={activeNote.key} className="animate-card-enter space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label className="block text-xs font-semibold tracking-wide text-ink-secondary uppercase">
            {activeNote.label}
          </label>
          <span className="text-[11px] text-ink-muted">Optional</span>
        </div>
        <textarea
          rows={rows}
          value={value[activeNote.key]}
          onChange={(e) =>
            onChange({
              ...value,
              [activeNote.key]: e.target.value,
            })
          }
          placeholder={activeNote.placeholder}
          className="w-full rounded-xl border border-hairline bg-surface px-3.5 py-2.5 font-mono text-xs leading-relaxed text-ink placeholder:font-sans placeholder:text-ink-muted transition-all duration-150 hover:border-hairline-strong focus:border-accent focus:outline-none focus:ring-3 focus:ring-accent/15"
        />
      </div>
    </div>
  );
}
