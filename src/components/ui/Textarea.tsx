import React from 'react';

interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, error, className = '', id, ...props }, ref) => {
    const textareaId =
      id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);
    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={textareaId}
            className="block text-xs font-medium text-foreground mb-1.5"
          >
            {label}
            {props.required && <span className="text-status-critical ml-1">*</span>}
          </label>
        )}
        <textarea
          ref={ref}
          id={textareaId}
          className={`w-full min-h-[88px] rounded-xl border bg-surface p-3 text-sm text-foreground placeholder:text-muted-foreground/70 transition-colors focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary disabled:opacity-50 ${
            error
              ? 'border-status-critical focus:ring-status-critical/30'
              : 'border-border'
          } ${className}`}
          {...props}
        />
        {error && <p className="text-xs text-status-critical mt-1">{error}</p>}
      </div>
    );
  }
);
Textarea.displayName = 'Textarea';
