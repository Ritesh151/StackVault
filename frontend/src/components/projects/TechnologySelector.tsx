'use client';

import { useState } from 'react';
import { Check, Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { TECHNOLOGY_PRESETS } from '@/config/projects';
import { cn } from '@/lib/utils';
import type { TechnologyStack } from '@/types/project';

type TechCategory = keyof TechnologyStack;

const CATEGORY_META: Array<{
  key: TechCategory;
  label: string;
  presets: readonly string[];
  placeholder: string;
}> = [
  {
    key: 'frontend',
    label: 'Frontend Stack',
    presets: TECHNOLOGY_PRESETS.frontend,
    placeholder: 'Custom frontend (e.g. Astro)',
  },
  {
    key: 'backend',
    label: 'Backend Stack',
    presets: TECHNOLOGY_PRESETS.backend,
    placeholder: 'Custom backend (e.g. Go)',
  },
  {
    key: 'database',
    label: 'Database Layer',
    presets: TECHNOLOGY_PRESETS.database,
    placeholder: 'Custom database (e.g. DynamoDB)',
  },
  {
    key: 'additional',
    label: 'Additional Tooling',
    presets: TECHNOLOGY_PRESETS.additional,
    placeholder: 'Custom tool (e.g. Terraform)',
  },
];

interface TechnologySelectorProps {
  value: TechnologyStack;
  onChange: (next: TechnologyStack) => void;
}

export function TechnologySelector({ value, onChange }: TechnologySelectorProps) {
  const [customInputs, setCustomInputs] = useState<Record<TechCategory, string>>({
    frontend: '',
    backend: '',
    database: '',
    additional: '',
  });

  function toggleTech(category: TechCategory, tech: string) {
    const current = value[category];
    const exists = current.some(
      (item) => item.toLowerCase() === tech.toLowerCase()
    );
    const updated = exists
      ? current.filter((item) => item.toLowerCase() !== tech.toLowerCase())
      : [...current, tech];
    onChange({ ...value, [category]: updated });
  }

  function addCustomTech(category: TechCategory) {
    const raw = customInputs[category].trim();
    if (!raw) return;
    const current = value[category];
    if (!current.some((item) => item.toLowerCase() === raw.toLowerCase())) {
      onChange({ ...value, [category]: [...current, raw] });
    }
    setCustomInputs((prev) => ({ ...prev, [category]: '' }));
  }

  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
      {CATEGORY_META.map((cat) => {
        const selected = value[cat.key];
        const customSelected = selected.filter(
          (item) =>
            !cat.presets.some(
              (preset) => preset.toLowerCase() === item.toLowerCase()
            )
        );

        return (
          <div
            key={cat.key}
            className="flex flex-col justify-between rounded-xl border border-hairline bg-elevated/65 p-3.5"
          >
            <div>
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <h4 className="text-xs font-semibold tracking-wide text-ink uppercase">
                  {cat.label}
                </h4>
                <span className="rounded-full bg-surface px-2 py-0.5 text-[10.5px] font-medium text-ink-muted tabular-nums border border-hairline">
                  {selected.length} selected
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {cat.presets.map((tech) => {
                  const active = selected.some(
                    (item) => item.toLowerCase() === tech.toLowerCase()
                  );
                  return (
                    <button
                      key={tech}
                      type="button"
                      onClick={() => toggleTech(cat.key, tech)}
                      aria-pressed={active}
                      className={cn(
                        'inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1 text-[11.5px] font-medium transition-all duration-150 active:scale-[0.97]',
                        active
                          ? 'border-accent bg-accent text-white shadow-[0_2px_6px_-2px_rgba(30,52,75,0.4)]'
                          : 'border-hairline bg-surface text-ink-secondary hover:border-hairline-strong hover:text-ink'
                      )}
                    >
                      {active ? (
                        <Check className="h-3 w-3 text-white" aria-hidden="true" />
                      ) : null}
                      <span>{tech}</span>
                    </button>
                  );
                })}

                {customSelected.map((custom) => (
                  <button
                    key={custom}
                    type="button"
                    onClick={() => toggleTech(cat.key, custom)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-accent bg-accent px-2.5 py-1 text-[11.5px] font-medium text-white shadow-xs transition-opacity hover:opacity-90"
                  >
                    <span>{custom}</span>
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-3 flex items-center gap-1.5 border-t border-hairline/70 pt-2.5">
              <input
                type="text"
                value={customInputs[cat.key]}
                onChange={(e) =>
                  setCustomInputs((prev) => ({
                    ...prev,
                    [cat.key]: e.target.value,
                  }))
                }
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addCustomTech(cat.key);
                  }
                }}
                placeholder={cat.placeholder}
                className="h-8.5 flex-1 rounded-lg border border-hairline bg-surface px-3 text-xs text-ink placeholder:text-ink-muted transition-all duration-150 hover:border-hairline-strong focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15"
              />
              <Button
                type="button"
                variant="secondary"
                size="sm"
                leftIcon={<Plus className="h-3 w-3" />}
                onClick={() => addCustomTech(cat.key)}
              >
                Add
              </Button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
