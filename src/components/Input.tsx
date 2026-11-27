import {
  forwardRef,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type InputHTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
  type SelectHTMLAttributes,
} from 'react';

interface FieldWrapperProps {
  id: string;
  label: string;
  error?: string;
  hint?: ReactNode;
  required?: boolean;
  children: ReactNode;
}

function FieldWrapper({ id, label, error, hint, required, children }: FieldWrapperProps) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium text-slate-700">
        {label}
        {required && (
          <span className="text-red-600" aria-hidden="true">
            {' '}
            *
          </span>
        )}
      </label>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="text-xs text-slate-500">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-xs font-medium text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

const CONTROL =
  'min-h-11 w-full rounded-lg border bg-white px-3 py-2 text-base text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/30 disabled:bg-slate-100 read-only:cursor-not-allowed read-only:bg-slate-100 read-only:text-slate-700 read-only:focus:ring-0 sm:text-sm';

function describedBy(id: string, error?: string, hint?: ReactNode) {
  return error ? `${id}-error` : hint ? `${id}-hint` : undefined;
}

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, error, hint, id, required, type, disabled, readOnly, className = '', ...rest },
  ref,
) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const isPassword = type === 'password';
  const [visible, setVisible] = useState(false);

  if (isPassword) {
    return (
      <FieldWrapper id={inputId} label={label} error={error} hint={hint} required={required}>
        <div
          className={`flex min-h-11 w-full items-center rounded-lg border shadow-sm focus-within:border-brand-600 focus-within:ring-2 focus-within:ring-brand-600/30 ${
            disabled || readOnly ? 'bg-slate-100' : 'bg-white'
          } ${error ? 'border-red-500' : 'border-slate-300'}`}
        >
          <input
            ref={ref}
            id={inputId}
            type={visible ? 'text' : 'password'}
            disabled={disabled}
            readOnly={readOnly}
            aria-invalid={error ? true : undefined}
            aria-required={required || undefined}
            aria-describedby={describedBy(inputId, error, hint)}
            className={`min-w-0 flex-1 bg-transparent px-3 py-2 text-base text-slate-900 placeholder:text-slate-400 focus:outline-none sm:text-sm [&::-ms-clear]:hidden [&::-ms-reveal]:hidden ${className}`}
            {...rest}
          />
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            className="flex shrink-0 items-center justify-center px-3 text-slate-500 hover:text-slate-700 focus:outline-none"
          >
            {visible ? (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="size-5" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 0 0 1.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.451 10.451 0 0 1 12 4.5c4.756 0 8.773 3.162 10.065 7.498a10.522 10.522 0 0 1-4.293 5.774M6.228 6.228 3 3m3.228 3.228 3.65 3.65m7.894 7.894L21 21m-3.228-3.228-3.65-3.65m0 0a3 3 0 1 0-4.243-4.243m4.242 4.242L9.88 9.88" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="size-5" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
              </svg>
            )}
          </button>
        </div>
      </FieldWrapper>
    );
  }

  return (
    <FieldWrapper id={inputId} label={label} error={error} hint={hint} required={required}>
      <input
        ref={ref}
        id={inputId}
        type={type}
        disabled={disabled}
        readOnly={readOnly}
        aria-invalid={error ? true : undefined}
        aria-required={required || undefined}
        aria-describedby={describedBy(inputId, error, hint)}
        className={`${CONTROL} ${error ? 'border-red-500' : 'border-slate-300'} ${className}`}
        {...rest}
      />
    </FieldWrapper>
  );
});

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  error?: string;
  hint?: ReactNode;
  options: { value: string; label: string }[];
  placeholder?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { label, error, hint, id, required, options, placeholder = 'Selecciona…', className = '', ...rest },
  ref,
) {
  const autoId = useId();
  const selectId = id ?? autoId;
  return (
    <FieldWrapper id={selectId} label={label} error={error} hint={hint} required={required}>
      <select
        ref={ref}
        id={selectId}
        aria-invalid={error ? true : undefined}
        aria-required={required || undefined}
        aria-describedby={describedBy(selectId, error, hint)}
        className={`${CONTROL} ${error ? 'border-red-500' : 'border-slate-300'} ${className}`}
        {...rest}
      >
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </FieldWrapper>
  );
});

function normalizeSearch(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

interface ComboboxProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  options: string[];
  error?: string;
  hint?: ReactNode;
  required?: boolean;
  maxLength?: number;
  placeholder?: string;
  loading?: boolean;
  disabled?: boolean;
  name?: string;
}

/**
 * Campo con lista desplegable y búsqueda (tema claro y ancho contenido al control).
 * Permite elegir una opción de la lista o escribir manualmente si no aparece.
 */
export const Combobox = forwardRef<HTMLInputElement, ComboboxProps>(function Combobox(
  { label, value, onChange, onBlur, options, error, hint, required, maxLength, placeholder, loading, disabled, name },
  ref,
) {
  const inputId = useId();
  const listId = `${inputId}-listbox`;
  const containerRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [filtering, setFiltering] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const normalizedValue = normalizeSearch(value);
  const filtered = useMemo(() => {
    if (!filtering || !normalizedValue) return options;
    return options.filter((opt) => normalizeSearch(opt).includes(normalizedValue));
  }, [options, filtering, normalizedValue]);

  useEffect(() => {
    const onOutsideClick = (e: MouseEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) {
        setOpen(false);
        setFiltering(false);
      }
    };
    document.addEventListener('mousedown', onOutsideClick);
    return () => document.removeEventListener('mousedown', onOutsideClick);
  }, []);

  const choose = (opt: string) => {
    onChange(opt);
    setOpen(false);
    setFiltering(false);
    setActiveIndex(-1);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (options.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        setActiveIndex(0);
      } else {
        setActiveIndex((i) => (filtered.length === 0 ? -1 : (i + 1) % filtered.length));
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (open && filtered.length > 0) {
        setActiveIndex((i) => (i <= 0 ? filtered.length - 1 : i - 1));
      }
    } else if (e.key === 'Enter' && open && activeIndex >= 0 && activeIndex < filtered.length) {
      e.preventDefault();
      choose(filtered[activeIndex]);
    } else if (e.key === 'Escape' && open) {
      e.preventDefault();
      setOpen(false);
      setFiltering(false);
    }
  };

  const hasOptions = options.length > 0;

  return (
    <FieldWrapper id={inputId} label={label} error={error} hint={hint} required={required}>
      <div ref={containerRef} className="relative">
        <input
          ref={ref}
          id={inputId}
          name={name}
          type="text"
          role="combobox"
          autoComplete="off"
          aria-expanded={open && hasOptions}
          aria-controls={hasOptions ? listId : undefined}
          aria-autocomplete={hasOptions ? 'list' : 'none'}
          aria-invalid={error ? true : undefined}
          aria-required={required || undefined}
          aria-describedby={describedBy(inputId, error, hint)}
          value={value}
          maxLength={maxLength}
          placeholder={placeholder}
          disabled={disabled}
          onFocus={() => {
            if (hasOptions) {
              setFiltering(false);
              setOpen(true);
            }
          }}
          onChange={(e) => {
            onChange(e.target.value);
            if (hasOptions) {
              setFiltering(true);
              setOpen(true);
              setActiveIndex(-1);
            }
          }}
          onBlur={() => {
            onBlur?.();
          }}
          onKeyDown={onKeyDown}
          className={`${CONTROL} ${hasOptions || loading ? 'pr-9' : ''} ${error ? 'border-red-500' : 'border-slate-300'}`}
        />

        {loading ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-slate-400"
          >
            <span className="size-4 animate-spin rounded-full border-2 border-slate-300 border-t-brand-600" />
          </span>
        ) : hasOptions ? (
          <button
            type="button"
            tabIndex={-1}
            disabled={disabled}
            aria-label={`Mostrar opciones de ${label}`}
            onMouseDown={(e) => {
              e.preventDefault();
              setFiltering(false);
              setOpen((prev) => !prev);
            }}
            className="absolute inset-y-0 right-0 flex items-center px-2.5 text-slate-500 hover:text-slate-700"
          >
            <svg
              viewBox="0 0 20 20"
              fill="currentColor"
              className={`size-4 transition-transform ${open ? 'rotate-180' : ''}`}
              aria-hidden="true"
            >
              <path
                fillRule="evenodd"
                d="M5.22 8.22a.75.75 0 0 1 1.06 0L10 11.94l3.72-3.72a.75.75 0 1 1 1.06 1.06l-4.25 4.25a.75.75 0 0 1-1.06 0L5.22 9.28a.75.75 0 0 1 0-1.06Z"
                clipRule="evenodd"
              />
            </svg>
          </button>
        ) : null}

        {open && hasOptions && (
          <ul
            id={listId}
            role="listbox"
            className="absolute left-0 right-0 top-full z-30 mt-1 max-h-56 overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg ring-1 ring-slate-900/5"
          >
            {filtered.length > 0 ? (
              filtered.map((opt, idx) => {
                const isSelected = opt.toLowerCase() === value.trim().toLowerCase();
                const isActive = idx === activeIndex;
                return (
                  <li key={opt} role="option" aria-selected={isSelected}>
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        choose(opt);
                      }}
                      onMouseEnter={() => setActiveIndex(idx)}
                      className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm transition-colors ${
                        isSelected
                          ? 'bg-brand-50 font-medium text-brand-800'
                          : isActive
                            ? 'bg-slate-100 text-slate-900'
                            : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className="truncate">{opt}</span>
                      {isSelected && (
                        <svg viewBox="0 0 20 20" fill="currentColor" className="size-4 shrink-0 text-brand-600" aria-hidden="true">
                          <path
                            fillRule="evenodd"
                            d="M16.704 4.153a.75.75 0 0 1 .143 1.052l-8 10.5a.75.75 0 0 1-1.127.075l-4.5-4.5a.75.75 0 0 1 1.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 0 1 1.05-.143Z"
                            clipRule="evenodd"
                          />
                        </svg>
                      )}
                    </button>
                  </li>
                );
              })
            ) : (
              <li className="px-3 py-2 text-xs text-slate-500">Sin coincidencias en la lista; puedes escribirla manualmente.</li>
            )}
          </ul>
        )}
      </div>
    </FieldWrapper>
  );
});
