import { useEffect, useId, useRef, type ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Info, Loader2, X } from 'lucide-react';
import type { ApiError } from '../../lib/api';
import { Button } from '../common/Button';

export const inputClass =
  'w-full min-h-[44px] rounded-xl border border-[#CBD8E0] bg-white px-3.5 py-2.5 text-[15px] text-[#0F273B] placeholder:text-[#6B7F8F] transition-colors hover:border-[#9EB5C4] focus:outline-none focus:ring-2 focus:ring-[#04798C]/25 focus:border-[#04798C] disabled:bg-[#F4F8FA]';

interface FieldProps {
  label: string;
  hint?: string;
  error?: string;
  className?: string;
  children: (props: { id: string; 'aria-invalid': boolean; 'aria-describedby': string | undefined }) => ReactNode;
}

export function Field({ label, hint, error, className = '', children }: FieldProps) {
  const id = useId();
  const noteId = `${id}-note`;
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-sm font-semibold text-[#0F273B] mb-1.5">
        {label}
      </label>
      {children({ id, 'aria-invalid': Boolean(error), 'aria-describedby': error || hint ? noteId : undefined })}
      {(error || hint) && (
        <p id={noteId} className={`mt-1.5 text-xs ${error ? 'font-semibold text-[#B42318]' : 'text-[#526270]'}`}>
          {error || hint}
        </p>
      )}
    </div>
  );
}

type TextFieldProps = Omit<FieldProps, 'children'> &
  Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'className'> & {
    value: string | number;
    onChange: (value: string) => void;
  };

export function TextField({ label, hint, error, className, onChange, ...input }: TextFieldProps) {
  return (
    <Field label={label} hint={hint} error={error} className={className}>
      {(props) => <input {...props} {...input} onChange={(e) => onChange(e.target.value)} className={inputClass} />}
    </Field>
  );
}

type TextAreaProps = Omit<FieldProps, 'children'> & {
  value: string;
  onChange: (value: string) => void;
  rows?: number;
  placeholder?: string;
};

export function TextArea({ label, hint, error, className, onChange, rows = 3, ...input }: TextAreaProps) {
  return (
    <Field label={label} hint={hint} error={error} className={className}>
      {(props) => (
        <textarea
          {...props}
          {...input}
          rows={rows}
          onChange={(e) => onChange(e.target.value)}
          className={`${inputClass} resize-y`}
        />
      )}
    </Field>
  );
}

type SelectFieldProps = Omit<FieldProps, 'children'> & {
  value: string;
  onChange: (value: string) => void;
  options: readonly { value: string; label: string }[];
};

export function SelectField({ label, hint, error, className, value, onChange, options }: SelectFieldProps) {
  return (
    <Field label={label} hint={hint} error={error} className={className}>
      {(props) => (
        <select {...props} value={value} onChange={(e) => onChange(e.target.value)} className={inputClass}>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      )}
    </Field>
  );
}

export function CheckField({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="flex items-start gap-2.5 cursor-pointer">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 w-5 h-5 accent-[#04798C] shrink-0"
      />
      <span className="text-sm font-semibold text-[#0F273B]">
        {label}
        {hint && <span className="block mt-0.5 text-xs font-normal text-[#526270]">{hint}</span>}
      </span>
    </label>
  );
}

const noticeStyles = {
  info: { box: 'bg-[#EAF6F8] border-[#BFE3EA] text-[#0F273B]', Icon: Info, icon: 'text-[#04798C]' },
  success: { box: 'bg-[#EAF8EE] border-[#BDE8CA] text-[#0F273B]', Icon: CheckCircle2, icon: 'text-[#13753F]' },
  warning: { box: 'bg-[#FFF7E6] border-[#F2D9A0] text-[#0F273B]', Icon: AlertCircle, icon: 'text-[#8A5A00]' },
  error: { box: 'bg-[#FEF4F4] border-[#F0C4C4] text-[#8F2424]', Icon: AlertCircle, icon: 'text-[#B42318]' },
} as const;

export function Notice({
  tone = 'info',
  children,
  className = '',
}: {
  tone?: keyof typeof noticeStyles;
  children: ReactNode;
  className?: string;
}) {
  const { box, Icon, icon } = noticeStyles[tone];
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-sm leading-relaxed ${box} ${className}`}
    >
      <Icon className={`w-4.5 h-4.5 shrink-0 mt-0.5 ${icon}`} aria-hidden="true" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

const badgeStyles = {
  green: 'bg-[#6BD38B] text-[#0F273B]',
  teal: 'bg-[#DDF1F5] text-[#035A68]',
  grey: 'bg-[#E8EFF3] text-[#334756]',
  amber: 'bg-[#FFE9B8] text-[#5C3D00]',
  red: 'bg-[#FBDCDC] text-[#8F2424]',
} as const;

export function Badge({ tone = 'grey', children }: { tone?: keyof typeof badgeStyles; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold leading-none whitespace-nowrap ${badgeStyles[tone]}`}
    >
      {children}
    </span>
  );
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`rounded-[24px] bg-white border border-[#E2EBEF] shadow-[0_12px_32px_-20px_rgba(15,39,59,0.22)] ${className}`}
    >
      {children}
    </div>
  );
}

/** A card around a wide table. On small screens it scrolls sideways, also with the arrow keys. */
export function TableCard({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div
      role="region"
      aria-label={label}
      tabIndex={0}
      className="overflow-x-auto rounded-[24px] bg-white border border-[#E2EBEF] shadow-[0_12px_32px_-20px_rgba(15,39,59,0.22)]"
    >
      {children}
    </div>
  );
}

export function PageLoader({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2.5 py-20 text-sm text-[#526270]" role="status">
      <Loader2 className="w-5 h-5 animate-spin text-[#04798C]" aria-hidden="true" />
      {label}…
    </div>
  );
}

export function LoadError({ error, onRetry }: { error: ApiError; onRetry: () => void }) {
  return (
    <div className="py-14 text-center">
      <p className="text-[15px] font-semibold text-[#0F273B]">{error.message}</p>
      <Button variant="outline" size="sm" className="mt-4" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}

export function EmptyState({
  title,
  children,
  action,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-[24px] border border-dashed border-[#C6D6DF] bg-[#F9FCFD] px-6 py-12 text-center">
      <p className="font-display text-lg font-bold text-[#0F273B]">{title}</p>
      {children && <p className="mt-2 text-sm text-[#526270] max-w-md mx-auto leading-relaxed">{children}</p>}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}

export function BusyButton({ busy, children, ...props }: { busy: boolean } & React.ComponentProps<typeof Button>) {
  return (
    <Button {...(props as React.ButtonHTMLAttributes<HTMLButtonElement>)} disabled={busy || ('disabled' in props && props.disabled)}>
      {busy && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
      {children}
    </Button>
  );
}

/** Open pop-ups, newest last. Only the newest one listens to the keyboard. */
const openDialogs: symbol[] = [];

/**
 * A pop-up window. Closes with X, Esc or a click outside, and keeps keyboard focus inside.
 * If something was typed in it, it asks before closing.
 */
export function Dialog({
  title,
  onClose,
  children,
  wide = false,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const typed = useRef(false);
  const close = () => {
    if (!typed.current || window.confirm('Close without saving?')) onClose();
  };
  const closeRef = useRef(close);
  closeRef.current = close;
  const titleId = useId();

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panelRef.current?.focus();
    const me = Symbol('dialog');
    openDialogs.push(me);
    const onKey = (event: KeyboardEvent) => {
      if (openDialogs.at(-1) !== me) return;
      if (event.key === 'Escape') closeRef.current();
      if (event.key !== 'Tab' || !panelRef.current) return;
      const items = panelRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select, textarea'
      );
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === panelRef.current)) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      openDialogs.splice(openDialogs.indexOf(me), 1);
      document.body.style.overflow = overflow;
      before?.focus();
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6">
      <div className="fixed inset-0 bg-[#0F273B]/60 backdrop-blur-[3px]" onClick={close} aria-hidden="true" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onInput={(event) => {
          // A pop-up opened from this one has its own memory of what was typed.
          event.stopPropagation();
          typed.current = true;
        }}
        className={`relative z-10 w-full ${wide ? 'max-w-4xl' : 'max-w-lg'} max-h-[92vh] flex flex-col rounded-[24px] bg-white shadow-2xl focus:outline-none`}
      >
        <div className="flex items-center justify-between gap-4 pl-6 pr-4 py-4 border-b border-[#E4EDF2]">
          <h2 id={titleId} className="font-display text-lg font-extrabold text-[#0F273B]">
            {title}
          </h2>
          <button
            type="button"
            onClick={close}
            aria-label="Close"
            className="w-10 h-10 shrink-0 rounded-full text-[#526270] hover:bg-[#F4F8FA] hover:text-[#0F273B] flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

export const tableClass = {
  wrap: 'overflow-x-auto',
  table: 'w-full text-sm text-left',
  head: 'text-xs font-semibold text-[#526270] border-b border-[#E4EDF2]',
  headCell: 'px-4 py-3 whitespace-nowrap',
  row: 'border-b border-[#EDF2F5] last:border-0',
  cell: 'px-4 py-3 align-top text-[#202020]',
};
