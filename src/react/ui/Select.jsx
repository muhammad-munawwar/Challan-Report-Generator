import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check, X } from 'lucide-react';

export function Select({
  multiple = false,
  value,
  onChange,
  options = [],
  placeholder = 'Select option...',
  disabled = false,
  className = '',
  id,
  name
}) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  // Normalize options to { value, label }
  const normalizedOptions = options.map(opt => {
    if (typeof opt === 'object' && opt !== null) {
      return { value: opt.value, label: opt.label || opt.value };
    }
    return { value: String(opt), label: String(opt) };
  });

  // Close on outside click
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [isOpen]);

  // Handle single select change
  const handleSingleSelect = (val) => {
    if (onChange) onChange(val);
    setIsOpen(false);
  };

  // Handle multiple select toggle
  const handleMultipleToggle = (val) => {
    const currentValues = Array.isArray(value) ? [...value] : (value ? [value] : []);
    const index = currentValues.indexOf(val);
    let newValues;
    if (index > -1) {
      newValues = currentValues.filter(v => v !== val);
    } else {
      newValues = [...currentValues, val];
    }
    if (onChange) onChange(newValues);
  };

  // Display text for trigger button
  const getDisplayText = () => {
    if (multiple) {
      const selected = Array.isArray(value) ? value : (value ? [value] : []);
      if (selected.length === 0) {
        return <span style={{ color: '#94a3b8' }}>{placeholder}</span>;
      }
      return (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', alignItems: 'center' }}>
          {selected.map((val) => {
            const opt = normalizedOptions.find(o => o.value === val);
            const label = opt ? opt.label : val;
            return (
              <span key={val} className="custom-select-tag">
                <span>{label}</span>
                <span
                  role="button"
                  tabIndex={0}
                  className="custom-select-tag-close"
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
      const opt = normalizedOptions.find(o => o.value === value);
      if (!opt || opt.value === '') {
        return <span style={{ color: '#94a3b8' }}>{placeholder}</span>;
      }
      return <span style={{ color: '#0f172a', fontWeight: 500 }}>{opt.label}</span>;
    }
  };

  return (
    <div
      ref={containerRef}
      className={`custom-select-wrapper ${className}`}
      style={{ position: 'relative' }}
    >
      {/* Trigger Box - Click to open/close */}
      <div
        id={id}
        tabIndex={disabled ? -1 : 0}
        onClick={() => !disabled && setIsOpen(!isOpen)}
        className={`custom-select-trigger ${isOpen ? 'active' : ''}`}
        style={disabled ? { opacity: 0.6, cursor: 'not-allowed', background: '#f8fafc' } : {}}
      >
        <div style={{ flex: 1, overflow: 'hidden', paddingRight: '6px' }}>
          {getDisplayText()}
        </div>
        <ChevronDown
          size={15}
          style={{
            color: '#64748b',
            transition: 'transform 0.15s ease',
            transform: isOpen ? 'rotate(180deg)' : 'none',
            flexShrink: 0
          }}
        />
      </div>

      {/* Floating Absolute Dropdown Menu */}
      {isOpen && (
        <div
          className="custom-select-dropdown"
          style={{
            position: 'absolute',
            top: 'calc(100% + 4px)',
            left: 0,
            right: 0,
            zIndex: 99999,
            background: '#ffffff',
            boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.15), 0 8px 10px -6px rgba(0, 0, 0, 0.1)'
          }}
        >
          {normalizedOptions.length === 0 ? (
            <div style={{ padding: '12px', fontSize: '12px', color: '#94a3b8', textAlign: 'center' }}>
              No options available
            </div>
          ) : (
            normalizedOptions.map((opt) => {
              const isSelected = multiple
                ? (Array.isArray(value) && value.includes(opt.value))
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
                  className={`custom-select-option ${isSelected ? 'selected' : ''}`}
                >
                  <div style={{ display: 'flex', alignItems: 'center' }}>
                    {multiple && (
                      <div className={`custom-select-checkbox ${isSelected ? 'checked' : ''}`}>
                        {isSelected && <Check size={12} strokeWidth={3} />}
                      </div>
                    )}
                    <span>{opt.label}</span>
                  </div>

                  {!multiple && isSelected && (
                    <Check size={14} style={{ color: 'var(--primary)' }} />
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

export default Select;
