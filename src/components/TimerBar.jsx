import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useStore } from '../App.jsx';
import { EX, nextSet, wTxt, addTimer, stopTimer, timerDone, pad, reduceMotion } from '../lib/core.js';
import { cn } from './ui.jsx';

export default function TimerBar() {
  const s = useStore(), T = s.timer;
  const [now, setNow] = useState(Date.now());
  useEffect(() => { if (!T.running) return; const id = setInterval(() => setNow(Date.now()), 200); return () => clearInterval(id); }, [T.running]);
  const left = Math.max(0, Math.ceil((T.end - now) / 1000));
  useEffect(() => { if (T.running && !T.done && left <= 0) timerDone(); }, [left, T.running, T.done]);
  const n = s.cur ? nextSet() : null, R = 26, C = 2 * Math.PI * R, frac = T.done ? 0 : Math.min(1, (T.end - now) / 1000 / T.total);
  return <AnimatePresence>{T.running && s.cur && !s.focus &&
    <motion.div role="status" aria-live="polite" initial={reduceMotion ? false : {y:40, opacity:0}} animate={{y:0, opacity:1}} exit={{y:40, opacity:0}} transition={{type:'spring', stiffness:420, damping:34}}
      className="fixed inset-x-0 z-30 px-2.5 pb-2" style={{bottom:'calc(64px + env(safe-area-inset-bottom))'}}>
      <motion.div animate={T.done && !reduceMotion ? {scale:[1, 1.025, 1]} : {scale:1}} transition={T.done ? {repeat:Infinity, duration:.9} : {}}
        className={cn('max-w-[540px] mx-auto rounded-[20px] p-3 flex items-center gap-3 shadow-[0_10px_30px_rgba(25,31,40,.25)]', T.done ? 'bg-blue text-white' : 'bg-ink text-white')}>
        <div className="relative flex-none w-[64px] h-[64px]">
          <svg viewBox="0 0 64 64" className="w-full h-full -rotate-90" aria-hidden="true">
            <circle cx="32" cy="32" r={R} fill="none" stroke="currentColor" strokeOpacity=".18" strokeWidth="6" />
            <circle cx="32" cy="32" r={R} fill="none" stroke={T.done ? '#fff' : '#4d94ff'} strokeWidth="6" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - frac)} style={{transition:'stroke-dashoffset .2s linear'}} />
          </svg>
          <span className="absolute inset-0 grid place-items-center num text-[17px]">{T.done ? 'GO' : `${Math.floor(left / 60)}:${pad(left % 60)}`}</span>
        </div>
        <div className="flex-1 min-w-0">
          <div className="t-b1 !text-[15px]">{T.done ? '휴식 끝! 다음 세트 시작' : '휴식 중'}</div>
          {n && <div className="text-[13px] opacity-75 truncate mt-0.5">다음 · {EX[n.x.id].name} {n.j + 1}세트 {wTxt(n.x.id, n.x.unit, n.t.w)} × {n.t.r}</div>}
        </div>
        <div className="flex flex-col gap-1">
          <button className="text-[14px] font-semibold min-h-[36px] px-2.5 rounded-lg" style={{background:'color-mix(in srgb, currentColor 14%, transparent)'}} onClick={addTimer}>+30초</button>
          <button className="text-[14px] font-semibold min-h-[36px] px-2 opacity-80" onClick={stopTimer}>닫기</button>
        </div>
      </motion.div>
    </motion.div>}
  </AnimatePresence>;
}
