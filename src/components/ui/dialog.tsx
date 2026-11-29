'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';
import { X } from 'lucide-react';

interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
}

export function Dialog({ open, onOpenChange, children }: DialogProps) {
  const handleKeyDown = React.useCallback(
    (event: React.KeyboardEvent) => {
      if (event.key === 'Escape') onOpenChange(false);
    },
    [onOpenChange]
  );

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-6"
      onKeyDown={handleKeyDown}
    >
      <div className="absolute inset-0 bg-slate-900/30 backdrop-blur-sm" onClick={() => onOpenChange(false)} />
      <div
        className={cn(
          'relative w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl transition-all',
          open ? '' : 'opacity-0 translate-y-4'
        )}
        onClick={(event) => event.stopPropagation()}
      >
          <button
            className="absolute right-3 top-3"
            aria-label="Close dialog"
            onClick={() => onOpenChange(false)}
          >
          <X className="h-5 w-5 text-slate-500 hover:text-slate-900" />
        </button>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}
