import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { reduceMotion } from '../lib/core.js';
import * as CORE from '../lib/core.js';

export const cn = (...a) => twMerge(clsx(a));

/* shadcn 스타일 버튼 */
const V = {
  primary:'bg-brand text-white font-bold active:scale-[.99] active:brightness-95',
  outline:'bg-card border border-line text-ink font-semibold',
  blue:'bg-blueSoft text-blueInk font-semibold',
  soft:'bg-card2 text-[#4e5968] font-semibold',
  ghost:'text-mute',
  link:'text-mute underline underline-offset-4'
};
const Z = { lg:'min-h-[56px] rounded-[16px] text-[17px] px-5', md:'min-h-[44px] rounded-xl text-sm px-4', sm:'min-h-[36px] rounded-[10px] text-[13px] px-3', icon:'h-10 w-10 rounded-[10px]' };
export const Button = React.forwardRef(({variant = 'outline', size = 'md', className, ...p}, ref) =>
  <button ref={ref} className={cn('inline-flex items-center justify-center gap-2 font-medium transition-[transform,background] select-none', V[variant], Z[size], className)} {...p} />);

/* 아이콘 */
const P = {
  copy:<><rect x="8" y="8" width="12" height="12" rx="2.5" strokeWidth="2" /><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8" strokeWidth="2" /></>,
  share:<path d="M12 15V4M8 8l4-4 4 4M5 13v6h14v-6" strokeWidth="2" strokeLinejoin="round" />,
  sparkle:<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z" strokeWidth="1.6" strokeLinejoin="round" />,
  clock:<><circle cx="12" cy="12" r="8.5" strokeWidth="2" /><path d="M12 7.5V12l3 2" strokeWidth="2" /></>,
  today:<path d="M2.5 9.5v5M5.5 7v10M18.5 7v10M21.5 9.5v5M5.5 12h13" strokeWidth="2.2" />,
  report:<path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h4" strokeWidth="2" strokeLinejoin="round" />,
  progress:<path d="M4 20V13M10 20V5M16 20V10M21 20H3" strokeWidth="2.2" />,
  settings:<><path d="M4 7h9M17 7h3M4 17h3M11 17h9" strokeWidth="2" /><circle cx="15" cy="7" r="2.2" strokeWidth="2" /><circle cx="9" cy="17" r="2.2" strokeWidth="2" /></>,
  check:<path d="M5 12.5l4.5 4.5L19 7.5" strokeWidth="2.6" strokeLinejoin="round" />,
  chev:<path d="M9 5l7 7-7 7" strokeWidth="2.2" strokeLinejoin="round" />,
  left:<path d="M15 5l-7 7 7 7" strokeWidth="2.2" strokeLinejoin="round" />,
  up:<path d="M12 19V5M6 11l6-6 6 6" strokeWidth="2.2" strokeLinejoin="round" />,
  down:<path d="M12 5v14M6 13l6 6 6-6" strokeWidth="2.2" strokeLinejoin="round" />,
  x:<path d="M6 6l12 12M18 6L6 18" strokeWidth="2.2" />,
  trophy:<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8" strokeWidth="2" strokeLinejoin="round" />,
  swap:<path d="M7 7h11l-3-3M17 17H6l3 3" strokeWidth="2" strokeLinejoin="round" />,
  play:<path d="M8 5v14l11-7z" strokeWidth="2" strokeLinejoin="round" />
};
export const Icon = ({name, className = 'w-6 h-6'}) => <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeLinecap="round" aria-hidden="true">{P[name]}</svg>;

export function Switch({checked, onChange, label}) {
  return <button role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}
    className={cn('relative flex-none w-[52px] h-8 rounded-full transition-colors', checked ? 'bg-brand' : 'bg-line')}>
    <motion.span layout transition={{type:'spring', stiffness:500, damping:32}} className="absolute top-[3px] w-[26px] h-[26px] rounded-full bg-white shadow" style={{left: checked ? 23 : 3}} />
  </button>;
}

/* 숫자 롤링 */
export function Rolling({value, className}) {
  const prev = useRef(value); const dir = value >= prev.current ? 1 : -1;
  useEffect(() => { prev.current = value; }, [value]);
  if (reduceMotion) return <span className={className} style={{lineHeight:'1.1em'}}>{value}</span>;
  return <span className={cn('relative inline-flex overflow-hidden', className)} style={{height:'1.1em', lineHeight:'1.1em'}}>
    <AnimatePresence initial={false} mode="popLayout" custom={dir}>
      <motion.span key={value} custom={dir} initial={{y: dir * 18, opacity:0}} animate={{y:0, opacity:1}} exit={{y: -dir * 18, opacity:0}} transition={{type:'spring', stiffness:600, damping:38}}>{value}</motion.span>
    </AnimatePresence>
  </span>;
}

/* 길게 누르면 반복 */
export function useRepeat(fn, onEnd) {
  const t = useRef(null), iv = useRef(null), fired = useRef(false);
  const stop = () => { clearTimeout(t.current); clearInterval(iv.current); if (fired.current) onEnd?.(); fired.current = false; };
  useEffect(() => stop, []);
  return {
    onPointerDown:e => { e.preventDefault(); fired.current = true; fn(); t.current = setTimeout(() => { iv.current = setInterval(fn, 110); }, 400); },
    onPointerUp:stop, onPointerLeave:stop, onPointerCancel:stop, onContextMenu:e => e.preventDefault(),
    onKeyDown:e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); onEnd?.(); } }
  };
}

/* 스테퍼: 숫자 롤링 + 탭하면 직접 입력 */
export function Stepper({value, unit, onStep, onSet, onCommit, label, done, size}) {
  const lg = size === 'lg';
  const [editing, setEditing] = useState(false); const [txt, setTxt] = useState('');
  const minus = useRepeat(() => onStep(-1), onCommit), plus = useRepeat(() => onStep(1), onCommit);
  return <div className={cn('grid rounded-[14px] bg-card2 overflow-hidden', lg ? 'grid-cols-[48px_minmax(0,1fr)_48px] h-[84px] rounded-[20px]' : 'grid-cols-[34px_minmax(0,1fr)_34px] h-[50px]', done && 'opacity-60')}>
    <button className={cn('text-mute active:bg-line', lg ? 'text-3xl' : 'text-xl')} aria-label={label + ' 줄이기'} {...minus}>−</button>
    {editing
      ? <input autoFocus inputMode="decimal" className="w-full bg-transparent text-center num text-[23px] outline-none" value={txt} aria-label={label}
          onChange={e => setTxt(e.target.value)} onBlur={() => { const v = parseFloat(txt); if (!isNaN(v)) onSet(v); setEditing(false); }} onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()} />
      : <button className="flex items-center justify-center gap-[3px]" aria-label={`${label} ${value}${unit}, 눌러서 직접 입력`} onClick={() => { setTxt(String(value)); setEditing(true); }}>
          <span className="inline-flex items-end"><Rolling value={value} className={cn('num', lg ? 'text-[40px]' : 'text-[23px]')} /><small className={cn('leading-none text-mute ml-[2px]', lg ? 'text-[14px] mb-[8px]' : 'text-[11px] mb-[4px]')}>{unit}</small></span></button>}
    <button className={cn('text-mute active:bg-line', lg ? 'text-3xl' : 'text-xl')} aria-label={label + ' 늘리기'} {...plus}>+</button>
  </div>;
}

export const Chips = ({options, value, onChange, red, hiFrom}) => <div className="flex gap-1.5 flex-wrap my-1">
  {options.map((o, i) => <button key={o.v} aria-pressed={value === o.v} className={cn('chip', red && 'red', hiFrom != null && i >= hiFrom && 'hi')} onClick={() => onChange(o.v)}>{o.l}</button>)}
</div>;

export const Pn = ({title, sub, className}) => <span className={cn('flex flex-col text-left min-w-0', className)}><b className="font-semibold">{title}</b>{sub != null && <small className="text-[12.5px] text-mute leading-snug">{sub}</small>}</span>;
export const Warn = ({children}) => <div className="text-[13px] font-semibold text-warn bg-warnSoft rounded-[10px] px-2.5 py-2 my-2">{children}</div>;
export const Hint = ({children}) => <div className="text-[13px] font-semibold text-blue bg-blueSoft rounded-[10px] px-2.5 py-2 my-2">{children}</div>;
export const Note = ({tone = 'info', children}) => <div className={cn('text-[14px] leading-snug rounded-[12px] px-3 py-2.5', tone === 'warn' ? 'bg-warnSoft text-warn' : tone === 'good' ? 'bg-goodSoft text-good' : 'bg-blueSoft text-blueInk')}>{children}</div>;
export const Coach = ({who, children, className}) => <div className={cn('bg-blueSoft rounded-[14px] px-3.5 py-3 mt-3 whitespace-pre-line text-[15px]', className)}><span className="block text-xs font-bold text-blue mb-0.5">{who}</span>{children}</div>;
export const Empty = ({icon, title, desc}) => <div className="text-center py-9 px-4"><div className="w-14 h-14 mx-auto mb-2.5 rounded-full bg-card2 text-mute grid place-items-center"><Icon name={icon} className="w-7 h-7" /></div><h2 className="text-[17px] font-bold">{title}</h2><p className="text-mute mt-1">{desc}</p></div>;
export function MemoField({id, compact}) {
  const [edit, setEdit] = useState(false); const [txt, setTxt] = useState('');
  const C = CORE, note = C.S.settings.notes?.[id] || '';
  if (edit) return <div className="flex gap-1.5 mt-2"><input autoFocus className="field !min-h-[40px] !py-1.5 text-[15px]" maxLength={80} value={txt} placeholder="예: 의자 3번 · 핀 7칸 · 손잡이 가운데" onChange={e => setTxt(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { C.setNote(id, txt.trim()); setEdit(false); } }} aria-label="기구 메모" />
    <Button size="sm" variant="blue" onClick={() => { C.setNote(id, txt.trim()); setEdit(false); }}>저장</Button></div>;
  return note ? <button onClick={() => { setTxt(note); setEdit(true); }} className="mt-1.5 inline-flex items-center gap-1 text-[13px] font-semibold text-blue bg-blueSoft rounded-lg px-2 py-1 text-left">메모 · {note}</button>
    : <button onClick={() => { setTxt(''); setEdit(true); }} className={cn('text-[13px] text-mute underline underline-offset-4', compact ? 'min-h-[32px]' : 'min-h-[36px] mt-1')}>+ 기구 세팅 메모</button>;
}
export const H2 = ({children, className}) => <h2 className={cn('text-[17px] font-bold leading-snug m-0', className)}>{children}</h2>;
