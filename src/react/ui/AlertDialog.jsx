import React from 'react';
import { cn } from '../lib/utils';
import { Button } from './Button';
import { AlertTriangle, Info, HelpCircle } from 'lucide-react';

export function AlertDialog({
  isOpen,
  title = 'Are you sure?',
  description = 'This action cannot be undone.',
  confirmText = 'Continue',
  cancelText = 'Cancel',
  variant = 'destructive', // destructive, default, warning
  onConfirm,
  onCancel
}) {
  if (!isOpen) return null;

  const icons = {
    destructive: <AlertTriangle className="h-6 w-6 text-destructive" />,
    warning: <AlertTriangle className="h-6 w-6 text-amber-500" />,
    default: <HelpCircle className="h-6 w-6 text-primary" />
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop with blur */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity animate-in fade-in"
        onClick={onCancel}
      />

      {/* Modal Dialog Card */}
      <div className="relative z-50 w-full max-w-md overflow-hidden rounded-xl border border-border bg-card p-6 shadow-xl animate-in zoom-in-95 duration-200">
        <div className="flex items-start gap-4">
          <div className="rounded-full bg-muted p-2.5 shrink-0">
            {icons[variant] || icons.default}
          </div>
          <div className="flex-1 space-y-2">
            <h3 className="text-base font-semibold leading-none tracking-tight text-foreground">
              {title}
            </h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {description}
            </p>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <Button variant="outline" size="sm" onClick={onCancel}>
            {cancelText}
          </Button>
          <Button
            variant={variant === 'destructive' ? 'destructive' : 'default'}
            size="sm"
            onClick={onConfirm}
          >
            {confirmText}
          </Button>
        </div>
      </div>
    </div>
  );
}
