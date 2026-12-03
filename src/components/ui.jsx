import React, { useEffect, useRef, useState, useId } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import * as L from 'lucide-react';
import NumberFlow from '@number-flow/react';
import * as SW from '@radix-ui/react-switch';
import * as TG from '@radix-ui/react-toggle-group';
import * as CL from '@radix-ui/react-collapsible';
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
const Z = { lg:'min-h-[56px] rounded-[16px] text-[17px] px-5', md:'min-h-[48px] rounded-[14px] text-[16px] px-4', sm:'min-h-[36px] rounded-[10px] text-[14px] px-3', icon:'h-10 w-10 rounded-[10px]' };
export const Button = React.forwardRef(({variant = 'outline', size = 'md', className, ...p}, ref) =>
  <button ref={ref} className={cn('inline-flex items-center justify-center gap-2 font-medium transition-[transform,background] select-none', V[variant], Z[size], className)} {...p} />);

/* 아이콘 */
/* 아이콘: Lucide (ISC). 기존 이름 → Lucide 아이콘 */
const ICONS = {copy:L.Copy, share:L.Share2, sparkle:L.Sparkles, clock:L.Clock3, today:L.Dumbbell, report:L.FileText, progress:L.ChartNoAxesColumn, settings:L.SlidersHorizontal,
  check:L.Check, chev:L.ChevronRight, left:L.ChevronLeft, up:L.ArrowUp, down:L.ArrowDown, x:L.X, trophy:L.Trophy, swap:L.ArrowLeftRight, play:L.Play,
  minus:L.Minus, plus:L.Plus, timer:L.Timer, flame:L.Flame, calendar:L.CalendarDays, info:L.Info, warn:L.TriangleAlert, book:L.BookOpen, edit:L.Pencil, trash:L.Trash2,
  download:L.Download, upload:L.Upload, phone:L.Smartphone, shield:L.ShieldCheck, scale:L.Scale, egg:L.Egg, list:L.ListChecks, refresh:L.RotateCcw, open:L.ExternalLink, fold:L.ChevronDown, zoom:L.Maximize2};
export const Icon = ({name, className = 'w-6 h-6', stroke}) => { const C = ICONS[name] || L.Circle; return <C className={className} strokeWidth={stroke ?? (name === 'check' ? 2.6 : 2)} aria-hidden="true" />; };

/* 스위치: Radix Switch */
export function Switch({checked, onChange, label}) {
  return <SW.Root checked={checked} onCheckedChange={onChange} aria-label={label}
    className="relative flex-none w-[50px] h-[30px] rounded-full bg-[#e5e8eb] data-[state=checked]:bg-blue transition-colors">
    <SW.Thumb className="block w-[26px] h-[26px] rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,.2)] translate-x-[2px] data-[state=checked]:translate-x-[22px] transition-transform" />
  </SW.Root>;
}

/* 숫자 애니메이션: NumberFlow (MIT) — 자릿수별로 굴러가는 숫자 */
export function Rolling({value, className, suffix}) {
  const n = typeof value === 'number' ? value : parseFloat(value);
  if (isNaN(n)) return <span className={className}>{value}</span>;
  return <NumberFlow value={n} suffix={suffix} className={className} animated={!reduceMotion} format={{maximumFractionDigits:2, useGrouping:true}} willChange />;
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

/* 스테퍼: 숫자 애니메이션 + 탭하면 직접 입력 */
export function Stepper({value, unit, onStep, onSet, onCommit, label, done, size}) {
  const lg = size === 'lg';
  const [editing, setEditing] = useState(false); const [txt, setTxt] = useState('');
  const minus = useRepeat(() => onStep(-1), onCommit), plus = useRepeat(() => onStep(1), onCommit);
  const btn = cn('grid place-items-center text-[#8b95a1] active:bg-[#e5e8eb] active:text-ink transition-colors');
  return <div className={cn('grid bg-card2 overflow-hidden', lg ? 'grid-cols-[52px_minmax(0,1fr)_52px] h-[88px] rounded-[20px]' : 'grid-cols-[30px_minmax(0,1fr)_30px] h-[50px] rounded-[14px]', done && 'opacity-50')}>
    <button className={btn} aria-label={label + ' 줄이기'} {...minus}><Icon name="minus" className={lg ? 'w-6 h-6' : 'w-[18px] h-[18px]'} /></button>
    {editing
      ? <input autoFocus inputMode="decimal" className={cn('w-full bg-transparent text-center num outline-none', lg ? 'text-[36px]' : 'text-[21px]')} value={txt} aria-label={label}
          onChange={e => setTxt(e.target.value)} onBlur={() => { const v = parseFloat(txt); if (!isNaN(v)) onSet(v); setEditing(false); }} onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()} />
      : <button className="flex items-center justify-center min-w-0" aria-label={`${label} ${value}${unit}, 눌러서 직접 입력`} onClick={() => { setTxt(String(value)); setEditing(true); }}>
          <span className="inline-flex items-baseline gap-[2px]"><Rolling value={value} className={cn('num', lg ? 'text-[38px]' : 'text-[20px]')} /><small className={cn('text-[#8b95a1] font-medium flex-none', lg ? 'text-[15px]' : 'text-[11px]')}>{unit}</small></span></button>}
    <button className={btn} aria-label={label + ' 늘리기'} {...plus}><Icon name="plus" className={lg ? 'w-6 h-6' : 'w-[18px] h-[18px]'} /></button>
  </div>;
}

/* 세그먼트 선택 막대: Radix ToggleGroup (화살표 키 이동·접근성) + 움직이는 흰 칸 */
export function Seg({options, value, onChange, hiFrom, label, disabledFn}) {
  const id = useId();
  return <TG.Root type="single" value={String(value)} onValueChange={v => { if (v !== '') { const o = options.find(x => String(x.v) === v); onChange(o.v); } }} aria-label={label} className="seg">
    {options.map((o, i) => { const on = String(o.v) === String(value);
      return <TG.Item key={String(o.v)} value={String(o.v)} disabled={disabledFn?.(o.v)} aria-pressed={on} className={cn('relative', hiFrom != null && i >= hiFrom && 'hi')}>
        {on && <motion.span layoutId={'seg' + id} className="absolute inset-0 rounded-[9px] bg-white shadow-[0_1px_3px_rgba(25,31,40,.12)]" transition={{type:'spring', stiffness:520, damping:40}} />}
        <span className="relative">{o.l}</span></TG.Item>; })}
  </TG.Root>;
}

/* 접는 카드: Radix Collapsible + 높이 애니메이션 */
export function Fold({title, right, children, defaultOpen = false, className}) {
  const [open, setOpen] = useState(defaultOpen);
  return <CL.Root open={open} onOpenChange={setOpen} className={cn('card !p-0 mb-3', className)}>
    <CL.Trigger className="w-full flex items-center gap-3 min-h-[58px] px-5 text-left">
      <span className="t-b1 flex-1">{title}</span>{right && <span className="t-b2 truncate">{right}</span>}
      <motion.span animate={{rotate:open ? 180 : 0}} className="flex-none text-sub"><Icon name="fold" className="w-5 h-5" /></motion.span></CL.Trigger>
    <AnimatePresence initial={false}>{open && <CL.Content forceMount asChild>
      <motion.div initial={{height:0, opacity:0}} animate={{height:'auto', opacity:1}} exit={{height:0, opacity:0}} transition={{duration:reduceMotion ? 0 : .22, ease:[.2, .8, .2, 1]}} className="overflow-hidden">
        <div className="px-5 pb-5">{children}</div></motion.div></CL.Content>}</AnimatePresence>
  </CL.Root>;
}

export const Chips = ({options, value, onChange, red, hiFrom}) => <div className="flex gap-1.5 flex-wrap my-1">
  {options.map((o, i) => <button key={o.v} aria-pressed={value === o.v} className={cn('chip', red && 'red', hiFrom != null && i >= hiFrom && 'hi')} onClick={() => onChange(o.v)}>{o.l}</button>)}
</div>;

export const Pn = ({title, sub, className}) => <span className={cn('flex flex-col text-left min-w-0', className)}><b className="t-b1">{title}</b>{sub != null && <small className="t-cap mt-0.5">{sub}</small>}</span>;
export const Warn = ({children}) => <div className="text-[14px] leading-snug font-medium text-warn bg-warnSoft rounded-[12px] px-3 py-2.5 my-2">{children}</div>;
export const Hint = ({children}) => <div className="text-[14px] leading-snug font-medium text-blueInk bg-blueSoft rounded-[12px] px-3 py-2.5 my-2">{children}</div>;
export const Note = ({tone = 'info', children}) => <div className={cn('text-[14px] leading-snug font-medium rounded-[12px] px-3 py-2.5', tone === 'warn' ? 'bg-warnSoft text-warn' : tone === 'good' ? 'bg-goodSoft text-good' : 'bg-blueSoft text-blueInk')}>{children}</div>;
export const Coach = ({who, children, className}) => <div className={cn('bg-blueSoft rounded-[14px] px-3.5 py-3 mt-3 whitespace-pre-line text-[16px]', className)}><span className="block text-[13px] font-bold text-blue mb-0.5">{who}</span>{children}</div>;
export const Empty = ({icon, title, desc}) => <div className="text-center py-9 px-4"><div className="w-14 h-14 mx-auto mb-2.5 rounded-full bg-card2 text-mute grid place-items-center"><Icon name={icon} className="w-7 h-7" /></div><h2 className="t-h2">{title}</h2><p className="text-mute mt-1">{desc}</p></div>;
export function MemoField({id, compact}) {
  const [edit, setEdit] = useState(false); const [txt, setTxt] = useState('');
  const C = CORE, note = C.S.settings.notes?.[id] || '';
  if (edit) return <div className="flex gap-1.5 mt-2"><input autoFocus className="field !min-h-[40px] !py-1.5 !text-[15px]" maxLength={80} value={txt} placeholder="예: 의자 3번 · 핀 7칸 · 손잡이 가운데" onChange={e => setTxt(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { C.setNote(id, txt.trim()); setEdit(false); } }} aria-label="기구 메모" />
    <Button size="sm" variant="blue" onClick={() => { C.setNote(id, txt.trim()); setEdit(false); }}>저장</Button></div>;
  return note ? <button onClick={() => { setTxt(note); setEdit(true); }} className="mt-2 inline-flex items-center gap-1 text-[13px] font-semibold text-blueInk bg-blueSoft rounded-lg px-2 py-1 text-left">메모 · {note}</button>
    : <button onClick={() => { setTxt(''); setEdit(true); }} className={cn('t-b2 underline underline-offset-4', compact ? 'min-h-[32px]' : 'min-h-[36px] mt-1')}>+ 기구 세팅 메모</button>;
}
export const H2 = ({children, className}) => <h2 className={cn('t-h2 leading-snug m-0', className)}>{children}</h2>;
