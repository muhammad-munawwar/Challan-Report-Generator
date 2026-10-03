import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check, X, Search } from 'lucide-react';
import { cn } from '../lib/utils';

export function Select({
  multiple = false,
  value,
  onChange,
  options = [],
  placeholder = 'Select option...',
  disabled = false,
  className = '',
  id,
  name,
  searchable = true
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const containerRef = useRef(null);
  const searchInputRef = useRef(null);

  // Normalize options to { value, label }
  const normalizedOptions = options.map((opt) => {
    if (typeof opt === 'object' && opt !== null) {
      return { value: opt.value, label: opt.label || opt.value };
    }
    return { value: String(opt), label: String(opt) };
  });

  const filteredOptions = normalizedOptions.filter((opt) =>
    opt.label.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Close on outside click
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
        setSearchQuery('');
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
      if (searchable && normalizedOptions.length > 5) {
        setTimeout(() => searchInputRef.current?.focus(), 50);
      }
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [isOpen, searchable, normalizedOptions.length]);

  const handleSingleSelect = (val) => {
    if (onChange) onChange(val);
    setIsOpen(false);
    setSearchQuery('');
  };

  const handleMultipleToggle = (val) => {
    const currentValues = Array.isArray(value) ? [...value] : (value ? [value] : []);
    const index = currentValues.indexOf(val);
    let newValues;
    if (index > -1) {
      newValues = currentValues.filter((v) => v !== val);
    } else {
      newValues = [...currentValues, val];
    }
    if (onChange) onChange(newValues);
  };

  const getDisplayText = () => {
    if (multiple) {
      const selected = Array.isArray(value) ? value : (value ? [value] : []);
      if (selected.length === 0) {
        return <span className="text-muted-foreground">{placeholder}</span>;
      }
      return (
        <div className="flex flex-wrap gap-1 items-center py-0.5">
          {selected.map((val) => {
            const opt = normalizedOptions.find((o) => o.value === val);
            const label = opt ? opt.label : val;
            return (
              <span
                key={val}
                className="inline-flex items-center gap-1 rounded bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground border border-border"
              >
                <span>{label}</span>
                <span
                  role="button"
                  tabIndex={0}
                  className="cursor-pointer text-muted-foreground hover:text-destructive transition-colors"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleMultipleToggle(val);
                  }}
                  title="Remove"
                >
                  <X size={12} />
                </span>
              </span>
            );
          })}
        </div>
      );
    } else {
      const opt = normalizedOptions.find((o) => o.value === value);
      if (!opt || opt.value === '') {
        return <span className="text-muted-foreground">{placeholder}</span>;
      }
      return <span className="font-medium text-foreground">{opt.label}</span>;
    }
  };

  return (
    <div ref={containerRef} className={cn('relative w-full', className)}>
      {/* Trigger Button */}
      <div
        id={id}
        tabIndex={disabled ? -1 : 0}
        onClick={() => !disabled && setIsOpen(!isOpen)}
        className={cn(
          'flex min-h-9 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-1.5 text-sm shadow-xs transition-colors cursor-pointer select-none',
          'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring',
          isOpen && 'border-ring ring-1 ring-ring',
          disabled && 'cursor-not-allowed opacity-50 bg-muted'
        )}
      >
        <div className="flex-1 overflow-hidden pr-2">{getDisplayText()}</div>
        <ChevronDown
          size={15}
          className={cn(
            'text-muted-foreground transition-transform duration-200 shrink-0',
            isOpen && 'rotate-180'
          )}
        />
      </div>

      {/* Floating Popover Menu */}
      {isOpen && (
        <div className="absolute top-[calc(100%+4px)] left-0 right-0 z-50 overflow-hidden rounded-md border border-border bg-popover text-popover-foreground shadow-lg animate-in fade-in-0 zoom-in-95 duration-150">
          {searchable && normalizedOptions.length > 5 && (
            <div className="flex items-center border-b border-border px-3 py-2 bg-muted/40">
              <Search size={14} className="text-muted-foreground mr-2 shrink-0" />
              <input
                ref={searchInputRef}
                type="text"
                placeholder="Search..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-transparent text-xs outline-none placeholder:text-muted-foreground text-foreground"
                onClick={(e) => e.stopPropagation()}
              />
              {searchQuery && (
                <X
                  size={12}
                  className="cursor-pointer text-muted-foreground hover:text-foreground ml-1"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSearchQuery('');
                  }}
                />
              )}
            </div>
          )}

          <div className="max-h-60 overflow-y-auto p-1">
            {filteredOptions.length === 0 ? (
              <div className="py-6 text-center text-xs text-muted-foreground">
                No options found
              </div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = multiple
                  ? Array.isArray(value) && value.includes(opt.value)
                  : value === opt.value;

                return (
                  <div
                    key={opt.value}
                    onClick={() => {
                      if (multiple) {
                        handleMultipleToggle(opt.value);
                      } else {
                        handleSingleSelect(opt.value);
                      }
                    }}
                    className={cn(
                      'relative flex cursor-pointer select-none items-center justify-between rounded-sm px-2.5 py-1.5 text-xs outline-none transition-colors hover:bg-accent hover:text-accent-foreground',
                      isSelected && 'bg-accent/80 font-medium text-accent-foreground'
                    )}
                  >
                    <div className="flex items-center gap-2">
                      {multiple && (
                        <div
                          className={cn(
                            'flex h-3.5 w-3.5 items-center justify-center rounded-xs border border-primary transition-colors',
                            isSelected
                              ? 'bg-primary text-primary-foreground'
                              : 'bg-background'
                          )}
                        >
                          {isSelected && <Check size={10} strokeWidth={3} />}
                        </div>
                      )}
                      <span>{opt.label}</span>
                    </div>

                    {!multiple && isSelected && (
                      <Check size={14} className="text-primary shrink-0" />
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default Select;
