'use client';

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/utils';

interface DropdownProps {
  trigger: (props: {
    isOpen: boolean;
    toggle: () => void;
    close: () => void;
  }) => ReactNode;
  children: (close: () => void) => ReactNode;
  align?: 'left' | 'right';
  menuLabel?: string;
  className?: string;
  menuClassName?: string;
  resetKey?: string;
}

const VIEWPORT_MARGIN = 12;
const TRIGGER_GAP = 8;

export function Dropdown({
  trigger,
  children,
  align = 'right',
  menuLabel,
  className,
  menuClassName,
  resetKey,
}: DropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  // Reset transient menu state if Activity hides or resetKey changes.
  useLayoutEffect(() => {
    return () => setIsOpen(false);
  }, [resetKey]);

  const updatePosition = useCallback(() => {
    const anchorEl = containerRef.current;
    const menuEl = menuRef.current;
    if (!anchorEl || !menuEl || typeof window === 'undefined') return;

    const rect = anchorEl.getBoundingClientRect();
    const menuWidth = menuEl.offsetWidth;
    const menuHeight = menuEl.offsetHeight;
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    let top = rect.bottom + TRIGGER_GAP;
    let originY: 'top' | 'bottom' = 'top';

    if (
      menuHeight > 0 &&
      top + menuHeight > viewportHeight - VIEWPORT_MARGIN &&
      rect.top - TRIGGER_GAP - menuHeight >= VIEWPORT_MARGIN
    ) {
      top = rect.top - TRIGGER_GAP - menuHeight;
      originY = 'bottom';
    } else if (menuHeight > 0) {
      top = Math.max(
        VIEWPORT_MARGIN,
        Math.min(top, viewportHeight - menuHeight - VIEWPORT_MARGIN)
      );
    }

    let left = align === 'right' ? rect.right - menuWidth : rect.left;
    left = Math.max(
      VIEWPORT_MARGIN,
      Math.min(left, Math.max(VIEWPORT_MARGIN, viewportWidth - menuWidth - VIEWPORT_MARGIN))
    );

    menuEl.style.top = `${top}px`;
    menuEl.style.left = `${left}px`;
    menuEl.style.transformOrigin = `${originY} ${align}`;
  }, [align]);

  useLayoutEffect(() => {
    if (!isOpen) return;
    updatePosition();
  }, [isOpen, updatePosition]);

  useEffect(() => {
    if (!isOpen) return;

    function handleOutside(event: MouseEvent) {
      const target = event.target as Node;
      const clickedInsideTrigger = containerRef.current?.contains(target) ?? false;
      const clickedInsideMenu = menuRef.current?.contains(target) ?? false;
      if (!clickedInsideTrigger && !clickedInsideMenu) {
        setIsOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    }

    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEscape);
    window.addEventListener('scroll', updatePosition, true);
    window.addEventListener('resize', updatePosition);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEscape);
      window.removeEventListener('scroll', updatePosition, true);
      window.removeEventListener('resize', updatePosition);
    };
  }, [isOpen, updatePosition]);

  const portalTarget = typeof document !== 'undefined' ? document.body : null;

  return (
    <div
      ref={containerRef}
      className={cn('relative inline-flex', className)}
      onClick={(e) => e.stopPropagation()}
    >
      {trigger({
        isOpen,
        toggle: () => setIsOpen((prev) => !prev),
        close: () => setIsOpen(false),
      })}

      {isOpen && portalTarget
        ? createPortal(
            <div
              ref={menuRef}
              role="menu"
              aria-label={menuLabel}
              onClick={(e) => e.stopPropagation()}
              className={cn(
                'animate-dropdown-enter fixed z-[90] rounded-2xl border border-hairline/95 bg-surface/96 p-1.5 backdrop-blur-xl',
                'shadow-[0_20px_44px_-12px_rgba(24,34,47,0.22),0_4px_12px_-4px_rgba(24,34,47,0.08)]',
                menuClassName
              )}
            >
              {children(() => setIsOpen(false))}
            </div>,
            portalTarget
          )
        : null}
    </div>
  );
}
