import React, { useEffect, useSyncExternalStore, useRef, lazy, Suspense } from 'react';
import { motion } from 'motion/react';
import { Toaster } from 'sonner';
import confetti from 'canvas-confetti';
import { S, subscribe, getVersion, boot, emit, reduceMotion } from './lib/core.js';
import { Icon, cn } from './components/ui.jsx';
import Today from './screens/Today.jsx';
import Reports from './screens/Reports.jsx';
const Progress = lazy(() => import('./screens/Progress.jsx'));
import Settings from './screens/Settings.jsx';
import TimerBar from './components/TimerBar.jsx';
import SheetHost from './sheets/SheetHost.jsx';
import FocusMode from './components/FocusMode.jsx';


export const useStore = () => { useSyncExternalStore(subscribe, getVersion); return S; };
const VIEWS = [['today', '오늘'], ['report', '요약'], ['progress', '기록'], ['settings', '설정']];
const hashView = () => { const v = (location.hash || '#today').slice(1); return VIEWS.some(([k]) => k === v) ? v : 'today'; };

export default function App() {
  const s = useStore();
  const prevIdx = useRef(0);
  useEffect(() => {
    S.view = hashView(); boot();
    const on = () => { S.view = hashView(); emit(); scrollTo(0, 0); };
    addEventListener('hashchange', on); return () => removeEventListener('hashchange', on);
  }, []);
  useEffect(() => {
    if (!s.celebrate || reduceMotion) return;
    try { confetti({particleCount:90, spread:70, startVelocity:38, origin:{y:.75}, colors:['#ffd166', '#1f6feb', '#4d94ff', '#00b8a9'], disableForReducedMotion:true}); } catch (e) {}
  }, [s.celebrate]);
  const idx = VIEWS.findIndex(([k]) => k === s.view), dir = idx >= prevIdx.current ? 1 : -1;
  useEffect(() => { prevIdx.current = idx; }, [idx]);
  const Screen = {today:Today, report:Reports, progress:Progress, settings:Settings}[s.view];
  const ctaPad = s.view === 'today' && !s.cur && s.loaded;
  return <>
    <div className={cn('max-w-[560px] mx-auto px-4 pt-4', ctaPad ? 'pb-[190px]' : s.timer.running ? 'pb-[230px]' : 'pb-[120px]')}>
      {s.status.text && <div role="status" className={cn('text-[14px] rounded-xl px-3 py-2.5 mb-3', s.status.warn ? 'bg-warnSoft text-warn' : 'bg-card2 text-mute')}>{s.status.text}</div>}
      <motion.main key={s.view} initial={reduceMotion ? false : {opacity:0, x:dir * 18}} animate={{opacity:1, x:0}} transition={{duration:.18, ease:'easeOut'}}>
        <Suspense fallback={<div className="skel h-[300px]" />}><Screen /></Suspense>
      </motion.main>
    </div>
    <FocusMode />
    <TimerBar />
    <nav className="fixed inset-x-0 bottom-0 z-20 flex justify-center border-t border-line pb-[env(safe-area-inset-bottom)] bg-card">
      {VIEWS.map(([k, l]) => <a key={k} href={'#' + k} aria-current={s.view === k ? 'page' : undefined}
        className={cn('relative flex-1 max-w-[140px] flex flex-col items-center gap-0.5 pt-2 pb-2 min-h-[56px] text-[12px] font-semibold no-underline', s.view === k ? 'text-ink' : 'text-[#b0b8c1]')}>
        <Icon name={k} />{l}</a>)}
    </nav>
    <SheetHost />
    <Toaster position="bottom-center" offset={{bottom:"calc(150px + env(safe-area-inset-bottom))"}} mobileOffset={{bottom:"calc(150px + env(safe-area-inset-bottom))"}} theme="light" toastOptions={{style:{background:'var(--ink)', color:'var(--bg)', border:'none', fontWeight:600, fontFamily:'inherit'}, classNames:{success:'!bg-[var(--ink)] !text-white', actionButton:'!bg-[var(--blue)] !text-white !font-semibold'}}} />
  </>;
}
