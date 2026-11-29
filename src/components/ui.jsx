import React, { useEffect, useId } from 'react';
import { X, Check } from 'lucide-react';

export const cx = (...a) => a.filter(Boolean).join(' ');

export function Card({ title, icon: Icon, right, children, className, sub }) {
  return (
    <section className={cx('bg-white border border-line rounded-xl shadow-[0_1px_0_rgba(20,24,31,.04)]', className)}>
      {title && (
        <header className="flex items-start gap-2 px-4 pt-4 pb-2">
          {Icon && <Icon className="w-5 h-5 text-acc mt-0.5 shrink-0" />}
          <div className="flex-1">
            <h3 className="font-semibold text-[15px] leading-tight">{title}</h3>
            {sub && <p className="text-xs text-slate-500 mt-0.5">{sub}</p>}
          </div>
          {right}
        </header>
      )}
      <div className="px-4 pb-4 pt-1">{children}</div>
    </section>
  );
}

export function Field({ label, hint, children, className, preview }) {
  const id = useId();
  return (
    <div className={cx('flex flex-col gap-1', className)}>
      <label htmlFor={id} className="text-[12.5px] font-medium text-slate-600">{label}</label>
      {React.isValidElement(children) ? React.cloneElement(children, { id }) : children}
      {preview && <span className="text-[12px] text-acc tabnum">{preview}</span>}
      {hint && <span className="text-[11.5px] text-slate-500">{hint}</span>}
    </div>
  );
}

const inputCls = 'w-full h-11 px-3 rounded-lg border border-line bg-white text-[16px] outline-none focus:border-acc focus:ring-2 focus:ring-acc/20 placeholder:text-slate-400';

export function Input({ value, onChange, numeric, className, ...rest }) {
  return (
    <input
      {...rest}
      className={cx(inputCls, numeric && 'tabnum', className)}
      value={value ?? ''}
      inputMode={numeric ? 'decimal' : rest.inputMode}
      autoComplete={rest.autoComplete || "off"}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

export function TextArea({ value, onChange, rows = 3, ...rest }) {
  return (
    <textarea
      {...rest}
      rows={rows}
      className="w-full px-3 py-2 rounded-lg border border-line bg-white text-[16px] outline-none focus:border-acc focus:ring-2 focus:ring-acc/20"
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

export function Select({ value, onChange, options, placeholder, ...rest }) {
  return (
    <select {...rest} className={cx(inputCls, 'appearance-none bg-[length:16px] pr-8')} value={value ?? ''} onChange={(e) => onChange(e.target.value)}
      style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2364748b' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")", backgroundRepeat: 'no-repeat', backgroundPosition: 'right 10px center' }}>
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map((o) => {
        const v = typeof o === 'object' ? o.id : o;
        const l = typeof o === 'object' ? o.label : o;
        return <option key={v} value={v}>{l}</option>;
      })}
    </select>
  );
}

export function Segmented({ value, onChange, options, small }) {
  return (
    <div className="flex flex-wrap gap-1.5" role="radiogroup">
      {options.map((o) => {
        const v = typeof o === 'object' ? o.id : o;
        const l = typeof o === 'object' ? o.label : o;
        const on = String(value) === String(v);
        return (
          <button key={v} type="button" role="radio" aria-checked={on} onClick={() => onChange(v)}
            className={cx('rounded-lg border text-left transition-colors', small ? 'px-3 h-10 text-[13.5px]' : 'px-3 py-2.5 min-h-[44px] text-[14px]',
              on ? 'bg-ink text-white border-ink' : 'bg-white border-line text-slate-700 active:bg-slate-100')}>
            {l}
          </button>
        );
      })}
    </div>
  );
}

export function Toggle({ on, onChange, label, desc }) {
  return (
    <button type="button" role="switch" aria-checked={!!on} onClick={() => onChange(!on)}
      className={cx('w-full flex items-center gap-3 text-left rounded-lg border px-3 py-2.5 min-h-[48px] transition-colors', on ? 'border-acc bg-acc-soft' : 'border-line bg-white')}>
      <span className={cx('w-6 h-6 rounded-md border-2 flex items-center justify-center shrink-0', on ? 'bg-acc border-acc' : 'border-slate-300 bg-white')}>
        {on && <Check className="w-4 h-4 text-white" strokeWidth={3} />}
      </span>
      <span className="flex-1">
        <span className="block text-[14px] leading-snug">{label}</span>
        {desc && <span className="block text-[12px] text-slate-500">{desc}</span>}
      </span>
    </button>
  );
}

export function Stepper({ value, onChange, min = 0, max = 99 }) {
  const n = parseInt(value, 10);
  const v = Number.isFinite(n) ? n : 0;
  return (
    <div className="flex items-center h-11 rounded-lg border border-line overflow-hidden bg-white">
      <button type="button" aria-label="Diminuir" className="w-11 h-full text-xl text-slate-600 active:bg-slate-100" onClick={() => onChange(String(Math.max(min, v - 1)))}>−</button>
      <input className="flex-1 w-full text-center text-[16px] tabnum outline-none h-full" inputMode="numeric" value={value ?? ''} onChange={(e) => onChange(e.target.value.replace(/[^\d]/g, ''))} />
      <button type="button" aria-label="Aumentar" className="w-11 h-full text-xl text-slate-600 active:bg-slate-100" onClick={() => onChange(String(Math.min(max, v + 1)))}>+</button>
    </div>
  );
}

const btnVar = {
  primary: 'bg-ink text-white border-ink active:bg-black',
  accent: 'bg-acc text-white border-acc active:brightness-95',
  ghost: 'bg-white text-slate-800 border-line active:bg-slate-100',
  danger: 'bg-white text-red-700 border-red-200 active:bg-red-50',
  success: 'bg-emerald-600 text-white border-emerald-600 active:bg-emerald-700',
  warn: 'bg-amber-400 text-ink border-amber-400',
};
export function Button({ variant = 'ghost', icon: Icon, children, className, small, ...rest }) {
  return (
    <button type="button" {...rest}
      className={cx('inline-flex items-center justify-center gap-2 rounded-lg border font-medium transition disabled:opacity-40 disabled:pointer-events-none',
        small ? 'h-9 px-3 text-[13px]' : 'h-11 px-4 text-[14.5px]', btnVar[variant], className)}>
      {Icon && <Icon className={small ? 'w-4 h-4' : 'w-[18px] h-[18px]'} />}
      {children}
    </button>
  );
}

const badgeVar = {
  amarelo: 'bg-amber-100 text-amber-900 border-amber-300',
  verde: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  vermelho: 'bg-red-100 text-red-800 border-red-300',
  cinza: 'bg-slate-100 text-slate-700 border-slate-300',
  azul: 'bg-acc-soft text-acc border-blue-200',
  laranja: 'bg-orange-100 text-orange-900 border-orange-300',
};
export function Badge({ cor = 'cinza', children, className }) {
  return <span className={cx('inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-semibold tracking-wide whitespace-nowrap', badgeVar[cor], className)}>{children}</span>;
}

export function Modal({ open, onClose, title, children, footer, wide }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center no-print" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-ink/50" onClick={onClose} />
      <div className={cx('relative bg-white w-full rounded-t-2xl sm:rounded-2xl max-h-[92vh] flex flex-col fade-in', wide ? 'sm:max-w-2xl' : 'sm:max-w-lg')}>
        <header className="flex items-center gap-2 px-4 py-3 border-b border-line">
          <h3 className="font-semibold flex-1 text-[15.5px]">{title}</h3>
          <button type="button" aria-label="Fechar" onClick={onClose} className="w-10 h-10 -mr-2 flex items-center justify-center rounded-lg active:bg-slate-100"><X className="w-5 h-5" /></button>
        </header>
        <div className="overflow-y-auto px-4 py-4 flex-1">{children}</div>
        {footer && <footer className="px-4 py-3 border-t border-line flex gap-2 justify-end safe-bottom">{footer}</footer>}
      </div>
    </div>
  );
}

export function Stat({ label, value, sub, tone }) {
  return (
    <div className={cx('rounded-lg border px-3 py-2.5', tone === 'dark' ? 'bg-ink text-white border-ink' : 'bg-white border-line')}>
      <div className={cx('text-[11.5px]', tone === 'dark' ? 'text-slate-300' : 'text-slate-500')}>{label}</div>
      <div className="text-[18px] font-semibold tabnum leading-tight mt-0.5 whitespace-nowrap">{value}</div>
      {sub && <div className={cx('text-[11.5px] mt-0.5', tone === 'dark' ? 'text-slate-300' : 'text-slate-500')}>{sub}</div>}
    </div>
  );
}
