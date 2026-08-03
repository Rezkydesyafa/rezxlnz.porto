'use client';

import { useEffect, useRef, useState } from 'react';

const labelCls =
  'text-[10px] font-mono uppercase tracking-widest text-gray-500 dark:text-gray-400';
const inputCls =
  'w-full rounded-md border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#111] px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-1 focus:ring-gray-400 dark:focus:ring-gray-600';

export function TextInput({
  label,
  name,
  defaultValue,
  placeholder,
  required,
  type = 'text',
  hint,
  min,
  max,
  step,
  onChange,
  value,
}: {
  label: string;
  name: string;
  defaultValue?: string;
  placeholder?: string;
  required?: boolean;
  type?: string;
  hint?: string;
  min?: number;
  max?: number;
  step?: number;
  onChange?: (v: string) => void;
  value?: string;
}) {
  return (
    <div className='flex flex-col gap-1.5'>
      <label htmlFor={name} className={labelCls}>
        {label}
        {required && <span className='text-red-400'> *</span>}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        defaultValue={value === undefined ? defaultValue : undefined}
        value={value}
        placeholder={placeholder}
        required={required}
        min={min}
        max={max}
        step={step}
        onChange={onChange ? (e) => onChange(e.target.value) : undefined}
        className={inputCls}
      />
      {hint && (
        <p className='text-[11px] text-gray-400 dark:text-gray-500'>{hint}</p>
      )}
    </div>
  );
}

export function Textarea({
  label,
  name,
  defaultValue,
  placeholder,
  rows = 4,
  required,
}: {
  label: string;
  name: string;
  defaultValue?: string;
  placeholder?: string;
  rows?: number;
  required?: boolean;
}) {
  return (
    <div className='flex flex-col gap-1.5'>
      <label htmlFor={name} className={labelCls}>
        {label}
        {required && <span className='text-red-400'> *</span>}
      </label>
      <textarea
        id={name}
        name={name}
        rows={rows}
        defaultValue={defaultValue}
        placeholder={placeholder}
        required={required}
        className={`${inputCls} resize-y leading-relaxed`}
      />
    </div>
  );
}

export function PublishToggle({
  name,
  label = 'Published',
  defaultChecked = true,
}: {
  name: string;
  label?: string;
  defaultChecked?: boolean;
}) {
  const [checked, setChecked] = useState(defaultChecked);
  return (
    <label className='inline-flex items-center gap-3 cursor-pointer select-none'>
      <input
        type='checkbox'
        name={name}
        checked={checked}
        onChange={(e) => setChecked(e.target.checked)}
        className='sr-only peer'
      />
      <span className='relative h-5 w-9 rounded-full bg-gray-300 dark:bg-gray-700 transition-colors peer-checked:bg-green-500 after:absolute after:left-0.5 after:top-0.5 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-4' />
      <span className='text-sm text-gray-700 dark:text-gray-300'>{label}</span>
    </label>
  );
}

/**
 * Combo box: choose from existing options OR type a new value.
 * The selected/typed value is submitted directly via the input's `name`.
 */
export function ComboBox({
  label,
  name,
  defaultValue = '',
  options = [],
  placeholder,
  hint,
  required,
}: {
  label: string;
  name: string;
  defaultValue?: string;
  options?: string[];
  placeholder?: string;
  hint?: string;
  required?: boolean;
}) {
  const [value, setValue] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const query = value.trim().toLowerCase();
  const filtered = options.filter(
    (o) => o !== value && o.toLowerCase().includes(query),
  );

  return (
    <div className='flex flex-col gap-1.5' ref={ref}>
      <label htmlFor={name} className={labelCls}>
        {label}
        {required && <span className='text-red-400'> *</span>}
      </label>
      <div className='relative'>
        <input
          id={name}
          name={name}
          value={value}
          placeholder={placeholder}
          required={required}
          autoComplete='off'
          onChange={(e) => {
            setValue(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          className={`${inputCls} pr-8`}
        />
        <span className='pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400'>
          ▾
        </span>
        {open && filtered.length > 0 && (
          <ul className='absolute z-20 mt-1 max-h-48 w-full overflow-auto rounded-md border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#111] py-1 shadow-lg'>
            {filtered.map((opt) => (
              <li key={opt}>
                <button
                  type='button'
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    setValue(opt);
                    setOpen(false);
                  }}
                  className='block w-full px-3 py-1.5 text-left text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                >
                  {opt}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {hint && (
        <p className='text-[11px] text-gray-400 dark:text-gray-500'>{hint}</p>
      )}
    </div>
  );
}

/**
 * Tag input that serialises selected tags into a hidden field as JSON.
 * Optionally shows a dropdown of existing tag `suggestions` you can pick from
 * or add new ones directly.
 */
export function TagInput({
  name,
  label,
  defaultTags = [],
  suggestions = [],
}: {
  name: string;
  label: string;
  defaultTags?: string[];
  suggestions?: string[];
}) {
  const [tags, setTags] = useState<string[]>(defaultTags);
  const [input, setInput] = useState('');
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const addTag = (val?: string) => {
    const v = (val ?? input).trim();
    if (v && !tags.includes(v)) setTags([...tags, v]);
    setInput('');
  };

  const query = input.trim().toLowerCase();
  const filtered = suggestions.filter(
    (s) => !tags.includes(s) && s.toLowerCase().includes(query),
  );

  return (
    <div className='flex flex-col gap-1.5' ref={ref}>
      <label className={labelCls}>{label}</label>
      <input type='hidden' name={name} value={JSON.stringify(tags)} />
      <div className='relative'>
        <div className='flex flex-wrap gap-2 rounded-md border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#111] p-2'>
          {tags.map((tag) => (
            <span
              key={tag}
              className='inline-flex items-center gap-1 rounded bg-gray-100 dark:bg-gray-800 px-2 py-0.5 text-xs text-gray-700 dark:text-gray-300'
            >
              {tag}
              <button
                type='button'
                onClick={() => setTags(tags.filter((t) => t !== tag))}
                className='text-gray-400 hover:text-red-500'
              >
                ×
              </button>
            </span>
          ))}
          <input
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ',') {
                e.preventDefault();
                addTag();
              }
            }}
            onBlur={() => addTag()}
            placeholder={
              suggestions.length > 0 ? 'Pick or add tag' : 'Add tag + Enter'
            }
            className='flex-1 min-w-[120px] bg-transparent text-sm focus:outline-none text-gray-900 dark:text-gray-100'
          />
        </div>
        {open && filtered.length > 0 && (
          <ul className='absolute z-20 mt-1 max-h-48 w-full overflow-auto rounded-md border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#111] py-1 shadow-lg'>
            {filtered.map((opt) => (
              <li key={opt}>
                <button
                  type='button'
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    addTag(opt);
                    setOpen(false);
                  }}
                  className='block w-full px-3 py-1.5 text-left text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                >
                  {opt}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
