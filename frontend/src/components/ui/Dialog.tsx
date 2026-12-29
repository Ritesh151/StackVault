'use client';

import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/utils';

interface DialogProps {
  isOpen: boolean;
  onClose: () => void;
  titleId?: string;
  disableClose?: boolean;
  maxWidthClass?: string;
  children: ReactNode;
}

export function Dialog({
  isOpen,
  onClose,
  titleId,
  disableClose = false,
  maxWidthClass = 'max-w-md',
  children,
}: DialogProps) {
  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !disableClose) {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, disableClose, onClose]);

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div
        className="fixed inset-0 bg-[#18222F]/35 backdrop-blur-xs transition-opacity duration-200"
        onClick={() => {
          if (!disableClose) onClose();
        }}
        aria-hidden="true"
      />
      <div
        className={cn(
          'animate-modal-enter relative z-10 w-full max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl border border-hairline/90 bg-surface/96 p-5 backdrop-blur-xl sm:p-6',
          'shadow-[0_28px_68px_-16px_rgba(24,34,47,0.28),0_4px_16px_-4px_rgba(24,34,47,0.08),inset_0_1px_0_rgba(255,255,255,0.9)]',
          maxWidthClass
        )}
      >
        {children}
      </div>
    </div>,
    document.body
  );
}
