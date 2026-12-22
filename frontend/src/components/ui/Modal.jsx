import React, { useEffect } from 'react';
import { X, AlertTriangle } from 'lucide-react';
import { cn } from '../../utils/format';
import { Button } from './Button';

export function Modal({
  open,
  onClose,
  title,
  description,
  icon: Icon,
  iconClassName,
  size = 'md',
  children,
}) {
  useEffect(() => {
    if (!open) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    document.addEventListener('keydown', handleKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  const maxWidths = {
    sm: 'sm:max-w-sm',
    md: 'sm:max-w-md',
    lg: 'sm:max-w-lg',
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={typeof title === 'string' ? title : 'Dialog'}
    >
      <div
        className="absolute inset-0 bg-slate-950/55 backdrop-blur-sm animate-fade-in"
        onClick={onClose}
      />
      <div
        className={cn(
          'relative w-full bg-white dark:bg-surface-dark border-t sm:border border-slate-200/80 dark:border-slate-800',
          'rounded-t-[28px] sm:rounded-2xl shadow-elevated px-5 pt-3 sm:p-6 space-y-4 max-h-[92dvh] overflow-y-auto',
          'pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:pb-6',
          'animate-slide-up sm:animate-pop-in',
          maxWidths[size] || maxWidths.md
        )}
      >
        {/* Native Mobile Bottom-Sheet Drag Handle */}
        <div className="sm:hidden flex justify-center pb-1" aria-hidden="true">
          <span className="w-10 h-1 rounded-full bg-slate-300/90 dark:bg-slate-700" />
        </div>

        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2 tracking-tight">
              {Icon && (
                <Icon className={cn('w-5 h-5 shrink-0 text-blue-600 dark:text-blue-400', iconClassName)} />
              )}
              <span className="truncate">{title}</span>
            </h3>
            {description && (
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-9 w-9 -mr-1.5 -mt-1 inline-flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 bg-slate-100/80 sm:bg-transparent dark:bg-slate-800/80 sm:dark:bg-transparent hover:bg-slate-200 dark:hover:bg-slate-800 rounded-full sm:rounded-lg transition-colors shrink-0"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {children}
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title = 'Confirm action',
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  loading = false,
}) {
  return (
    <Modal
      open={open}
      onClose={loading ? undefined : onClose}
      title={title}
      description={description}
      icon={AlertTriangle}
      iconClassName={variant === 'danger' ? 'text-rose-600 dark:text-rose-400' : 'text-amber-500'}
      size="sm"
    >
      <div className="grid grid-cols-2 sm:flex sm:items-center sm:justify-end gap-2.5 pt-2">
        <Button variant="subtle" size="lg" onClick={onClose} disabled={loading} className="sm:h-9 sm:px-3.5 sm:text-xs">
          {cancelLabel}
        </Button>
        <Button variant={variant} size="lg" onClick={onConfirm} loading={loading} className="sm:h-9 sm:px-3.5 sm:text-xs">
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
