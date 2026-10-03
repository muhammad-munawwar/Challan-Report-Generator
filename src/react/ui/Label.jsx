import React from 'react';
import { cn } from '../lib/utils';

export function Label({ className, required, children, ...props }) {
  return (
    <label
      className={cn(
        'text-xs font-semibold leading-none text-foreground/80 peer-disabled:cursor-not-allowed peer-disabled:opacity-70 flex items-center gap-1 mb-1.5',
        className
      )}
      {...props}
    >
      {children}
      {required && <span className="text-destructive font-bold">*</span>}
    </label>
  );
}
