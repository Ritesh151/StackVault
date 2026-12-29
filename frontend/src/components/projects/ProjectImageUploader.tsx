'use client';

/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { ImageIcon, RefreshCw, Trash2, Upload } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { buildMediaUrl } from '@/lib/api-client';
import { cn } from '@/lib/utils';

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);
const ALLOWED_EXT_RE = /\.(jpe?g|png|webp)$/i;

interface ProjectImageUploaderProps {
  existingImageUrl: string | null;
  selectedFile: File | null;
  removeExisting: boolean;
  onSelectFile: (file: File | null) => void;
  onRemoveImage: () => void;
}

export function ProjectImageUploader({
  existingImageUrl,
  selectedFile,
  removeExisting,
  onSelectFile,
  onRemoveImage,
}: ProjectImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [objectPreviewUrl, setObjectPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (objectPreviewUrl) {
        URL.revokeObjectURL(objectPreviewUrl);
      }
    };
  }, [objectPreviewUrl]);

  const activePreviewUrl =
    (selectedFile ? objectPreviewUrl : null) ??
    (!removeExisting ? buildMediaUrl(existingImageUrl) : null);

  function validateAndPick(file: File | undefined) {
    setError(null);
    if (!file) return;

    if (!ALLOWED_EXT_RE.test(file.name) || (file.type && !ALLOWED_MIME.has(file.type))) {
      setError('Unsupported image format. Please choose a JPG, JPEG, PNG, or WEBP image.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setError('Image must be 5 MB or smaller.');
      return;
    }

    const nextUrl = URL.createObjectURL(file);
    setObjectPreviewUrl(nextUrl);
    onSelectFile(file);
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    validateAndPick(event.target.files?.[0]);
    event.target.value = '';
  }

  return (
    <div className="space-y-1.5">
      <label className="block text-[13px] font-medium text-ink">
        Project Thumbnail
      </label>

      <input
        ref={inputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        onChange={handleFileChange}
        className="sr-only"
        aria-label="Upload project image"
      />

      {activePreviewUrl ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-hairline bg-elevated/75 p-2.5">
          <div className="flex min-w-0 items-center gap-3">
            <div className="h-14 w-24 shrink-0 overflow-hidden rounded-lg border border-hairline bg-canvas-secondary/60">
              <img
                src={activePreviewUrl}
                alt="Project thumbnail preview"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-ink">
                {selectedFile ? selectedFile.name : 'Current uploaded image'}
              </p>
              <p className="text-[11px] text-ink-secondary">
                {selectedFile
                  ? `${(selectedFile.size / 1024).toFixed(1)} KB · Ready to save`
                  : 'Stored on disk'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
              onClick={() => inputRef.current?.click()}
            >
              Replace
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-status-danger hover:bg-status-danger-soft hover:text-status-danger"
              leftIcon={<Trash2 className="h-3.5 w-3.5" />}
              onClick={() => {
                setError(null);
                setObjectPreviewUrl(null);
                onRemoveImage();
              }}
            >
              Remove
            </Button>
          </div>
        </div>
      ) : (
        <div
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            validateAndPick(e.dataTransfer.files?.[0]);
          }}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          className={cn(
            'group flex cursor-pointer flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-hairline-strong bg-elevated/70 px-4 py-3 transition-all duration-150',
            'hover:border-accent/55 hover:bg-accent-soft/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40'
          )}
        >
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9.5 w-9.5 shrink-0 items-center justify-center rounded-xl border border-hairline bg-surface text-ink-secondary shadow-xs transition-transform duration-150 group-hover:scale-105 group-hover:text-accent">
              <ImageIcon className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-ink">
                Click or drag & drop project image
              </p>
              <p className="truncate text-[11px] text-ink-secondary">
                JPG, JPEG, PNG, WEBP up to 5 MB
              </p>
            </div>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-hairline bg-surface px-3 py-1.5 text-xs font-medium text-ink shadow-[0_1px_2px_rgba(24,34,47,0.03)] transition-colors group-hover:border-hairline-strong">
            <Upload className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
            <span>Choose Image</span>
          </span>
        </div>
      )}

      {error ? (
        <p role="alert" className="text-xs font-medium text-status-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
