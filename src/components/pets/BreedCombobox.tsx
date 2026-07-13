import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { searchBreeds, type BreedOption } from '@/data/breedOptions';

type BreedComboboxProps = {
  breedId: string;
  breedLabel: string;
  onChange: (breedId: string, breedLabel: string) => void;
  disabled?: boolean;
  placeholder?: string;
};

export default function BreedCombobox({
  breedId,
  breedLabel,
  onChange,
  disabled,
  placeholder = '輸入品種名稱，例如：柴犬、柯基、拉布拉多',
}: BreedComboboxProps) {
  const listboxId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const isFocusedRef = useRef(false);
  const [query, setQuery] = useState(breedLabel);
  const [open, setOpen] = useState(false);
  const [highlightIndex, setHighlightIndex] = useState(0);

  // 僅在外部更新（載入檔案、選取完成）且未聚焦時同步
  useEffect(() => {
    if (!isFocusedRef.current) {
      setQuery(breedLabel === '未設定' ? '' : breedLabel);
    }
  }, [breedLabel]);

  const options = useMemo(() => {
    if (!open) return [];
    return searchBreeds(query, 14);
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

  const selectOption = (option: BreedOption) => {
    onChange(option.id, option.label);
    setQuery(option.label);
    setOpen(false);
  };

  const handleInputChange = (value: string) => {
    setQuery(value);
    setOpen(true);
    if (!value.trim()) {
      onChange('', '');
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
          onChange('', '');
          return;
        }
        const matches = searchBreeds(trimmed, 1);
        if (matches.length > 0 && matches[0].label === trimmed) {
          onChange(matches[0].id, matches[0].label);
          setQuery(matches[0].label);
          return;
        }
        if (breedId && breedLabel === trimmed) return;
        onChange('other', trimmed.slice(0, 50));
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
      setHighlightIndex((prev) => Math.min(prev + 1, Math.max(options.length - 1, 0)));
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

  const trimmedQuery = query.trim();
  const hasExactMatch = options.some((o) => o.label === trimmedQuery);
  const showCustomHint =
    open && trimmedQuery.length > 0 && !hasExactMatch;
  const showDropdown = open && (options.length > 0 || showCustomHint);

  return (
    <div ref={containerRef} className="relative">
      <input
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-autocomplete="list"
        disabled={disabled}
        value={query}
        placeholder={placeholder}
        onChange={(e) => handleInputChange(e.target.value)}
        onFocus={handleFocus}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-orange-500"
      />

      {showDropdown && (
        <ul
          id={listboxId}
          role="listbox"
          className="absolute z-20 mt-1 max-h-56 w-full overflow-y-auto rounded-xl border border-orange-100 bg-white py-1 shadow-lg"
        >
          {options.length === 0 && showCustomHint && (
            <li className="px-3 py-2 text-xs text-gray-500">找不到符合品種，可離開欄位儲存為自訂</li>
          )}
          {options.map((option, index) => (
            <li key={option.id} role="option" aria-selected={breedId === option.id}>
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
                {option.group && (
                  <span className="ml-2 shrink-0 text-[10px] text-gray-400">{option.group}</span>
                )}
              </button>
            </li>
          ))}
          {showCustomHint && options.length > 0 && (
            <li className="border-t border-gray-100 px-3 py-2 text-[10px] text-gray-500">
              也可使用「{trimmedQuery.slice(0, 20)}」作為自訂品種
            </li>
          )}
        </ul>
      )}

      {!open && breedId && breedLabel && breedLabel !== '未設定' && (
        <p className="mt-1 text-[10px] text-gray-400">
          已選：{breedLabel}
          {breedId === 'other' ? '（自訂）' : ''}
        </p>
      )}
    </div>
  );
}
