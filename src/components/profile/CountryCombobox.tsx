import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  getCountryLabel,
  resolveCountryFromInput,
  searchCountries,
  type CountryOption,
} from '@/data/countries';

type CountryComboboxProps = {
  countryCode: string;
  onChange: (countryCode: string) => void;
  disabled?: boolean;
  required?: boolean;
  placeholder?: string;
};

export default function CountryCombobox({
  countryCode,
  onChange,
  disabled,
  required = false,
  placeholder = '輸入國家，例如：台灣、日本、美國',
}: CountryComboboxProps) {
  const listboxId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const isFocusedRef = useRef(false);
  const [query, setQuery] = useState(getCountryLabel(countryCode) ?? '');
  const [open, setOpen] = useState(false);
  const [highlightIndex, setHighlightIndex] = useState(0);

  useEffect(() => {
    if (!isFocusedRef.current) {
      setQuery(getCountryLabel(countryCode) ?? '');
    }
  }, [countryCode]);

  const options = useMemo(() => {
    if (!open) return [];
    return searchCountries(query, 14);
  }, [open, query]);

  useEffect(() => {
    setHighlightIndex(0);
  }, [query, options.length]);

  useEffect(() => {
    const handlePointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, []);

  const selectOption = (option: CountryOption) => {
    onChange(option.code);
    setQuery(option.label);
    setOpen(false);
  };

  const handleInputChange = (value: string) => {
    setQuery(value);
    setOpen(true);
    if (!value.trim()) {
      onChange('');
    }
  };

  const handleFocus = () => {
    isFocusedRef.current = true;
    setOpen(true);
  };

  const handleBlur = () => {
    isFocusedRef.current = false;
    window.setTimeout(() => {
      if (!containerRef.current?.contains(document.activeElement)) {
        setOpen(false);
        const trimmed = query.trim();
        if (!trimmed) {
          onChange('');
          setQuery('');
          return;
        }
        const resolved = resolveCountryFromInput(trimmed);
        if (resolved) {
          onChange(resolved.code);
          setQuery(resolved.label);
          return;
        }
        // 必須從清單選擇，無法辨識則清空
        onChange('');
        setQuery('');
      }
    }, 120);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open && (event.key === 'ArrowDown' || event.key === 'Enter')) {
      setOpen(true);
      return;
    }
    if (!open) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setHighlightIndex((prev) =>
        Math.min(prev + 1, Math.max(options.length - 1, 0)),
      );
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setHighlightIndex((prev) => Math.max(prev - 1, 0));
    } else if (event.key === 'Enter' && options[highlightIndex]) {
      event.preventDefault();
      selectOption(options[highlightIndex]);
    } else if (event.key === 'Escape') {
      setOpen(false);
    }
  };

  const showDropdown = open && options.length > 0;

  return (
    <div ref={containerRef} className="relative">
      <input
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-autocomplete="list"
        aria-required={required}
        required={required}
        disabled={disabled}
        value={query}
        placeholder={placeholder}
        onChange={(e) => handleInputChange(e.target.value)}
        onFocus={handleFocus}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-orange-500 disabled:opacity-50"
      />

      {showDropdown && (
        <ul
          id={listboxId}
          role="listbox"
          className="absolute z-20 mt-1 max-h-56 w-full overflow-y-auto rounded-xl border border-orange-100 bg-white py-1 shadow-lg"
        >
          {options.map((option, index) => (
            <li
              key={option.code}
              role="option"
              aria-selected={countryCode === option.code}
            >
              <button
                type="button"
                className={`flex w-full items-center justify-between px-3 py-2 text-left text-sm ${
                  index === highlightIndex
                    ? 'bg-orange-50 text-orange-800'
                    : 'text-gray-800 hover:bg-orange-50/60'
                }`}
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => setHighlightIndex(index)}
                onClick={() => selectOption(option)}
              >
                <span>{option.label}</span>
                <span className="ml-2 shrink-0 text-[10px] text-gray-400">
                  {option.code}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {open && query.trim() && options.length === 0 && (
        <p className="mt-1 text-[10px] text-amber-700">
          找不到符合國家，請輸入部分名稱後從清單選擇
        </p>
      )}

      {!open && countryCode && (
        <p className="mt-1 text-[10px] text-gray-400">
          已選：{getCountryLabel(countryCode)}
        </p>
      )}
    </div>
  );
}
