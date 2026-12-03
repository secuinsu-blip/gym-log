import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useStore } from '../App.jsx';
import * as C from '../lib/core.js';
import { EX, S } from '../lib/core.js';
import { Button, Icon, Stepper, cn } from './ui.jsx';

/* 집중 모드: 세트 화면 ↔ 휴식 화면.
   휴식 시간·알림은 core의 타이머가 관리하고, 여기선 같은 마감 시각을 보여 줄 뿐입니다. */
export default function FocusMode() {
  const s = useStore(), cur = s.cur;
  const live = cur ? cur.exercises.map((x, i) => ({x, i})).filter(o => !o.x.skipped) : [];
  const nx = C.nextSet(), defIdx = nx ? cur.exercises.indexOf(nx.x) : (live[live.length - 1]?.i ?? 0);
  const [pin, setPin] = useState(null), [last, setLast] = useState(null), [resting, setResting] = useState(false);
  useEffect(() => { if (!s.focus) { setPin(null); setLast(null); setResting(false); } }, [s.focus]);
  if (!cur || !s.focus) return null;
  const leave = () => { S.focus = false; C.emit(); };
  const i = pin ?? defIdx, x = cur.exercises[i], e = EX[x.id];
  const j = x.sets.findIndex(t => !t.done), t = j >= 0 ? x.sets[j] : null, pos = live.findIndex(o => o.i === i);
  const prev = t ? C.prevSet(x.id, x.unit, x.sets.filter((q, k) => k < j && !q.type).length, cur.startedAt) : null;
  const go = d => { const o = live[pos + d]; if (o) { setPin(o.i); setResting(false); } };
  const log = () => { C.toggleSet(i, j); setLast({i, j}); setPin(null); setResting(true); };
  const lx = last && cur.exercises[last.i], lt = lx && lx.sets[last.j];
  const showRest = resting && lt?.done;

  return <motion.div key="focus" role="dialog" aria-modal="true" aria-label="집중 모드" initial={{opacity:0, scale:.98}} animate={{opacity:1, scale:1}} className="fixed inset-0 z-[25] bg-card flex flex-col">
    <div className="flex items-center justify-between px-4 pt-3 pb-1 max-w-[560px] w-full mx-auto">
      <span className="text-[14px] text-mute font-medium">{showRest ? '휴식' : `${pos + 1}/${live.length}종목`}</span>
      <Button size="sm" variant="soft" onClick={leave}>운동 전체 보기</Button></div>
    {showRest ? <Rest key="rest" lx={lx} lt={lt} last={last} nx={nx} onGo={() => { C.stopTimer(); setResting(false); }} onFinish={() => C.finishSession()} />
        : <motion.div key={'set' + i + '-' + j} initial={C.reduceMotion ? false : {opacity:0, x:24}} animate={{opacity:1, x:0}} transition={{duration:.18}} className="flex-1 flex flex-col min-h-0">
          <div className="flex-1 overflow-y-auto px-5 pb-6 max-w-[560px] w-full mx-auto">
            <div className="flex gap-1 mt-2 mb-4" role="progressbar" aria-label="이 종목 완료 세트" aria-valuenow={x.sets.filter(q => q.done).length} aria-valuemax={x.sets.length}>
              {x.sets.map((q, k) => <motion.span key={k} initial={false} animate={{backgroundColor:q.done ? 'var(--blue)' : '#e5e8eb'}} className="flex-1 h-[5px] rounded-full" />)}</div>
            <button className="text-left" onClick={() => C.openSheet({mode:'guide', id:x.id})}><div className="text-[14px] text-mute">{e.gear} · 사용법 ›</div>
              <h1 className="text-[30px] font-bold leading-tight tracking-[-.04em]">{e.name}</h1></button>
            {s.settings.notes?.[x.id] && <div className="inline-block mt-1.5 text-[13px] font-semibold text-blueInk bg-blueSoft rounded-lg px-2 py-0.5">메모 · {s.settings.notes[x.id]}</div>}
            {t ? <>
              <div className="mt-5 text-[15px]"><b className="font-semibold">{j + 1}세트{t.type === 'w' ? ' · 워밍업' : t.type === 'd' ? ' · 드롭' : ''}</b><span className="text-mute"> / {x.sets.length} · 목표 {x.lo === x.hi ? x.hi : x.lo + '~' + x.hi}회 · 여유 {C.rirTarget(x.id)}개</span></div>
              <div className="text-[14px] text-mute">{prev ? `지난번 ${C.wTxt(x.id, x.unit, prev.w)} × ${prev.r}회` : x.target.why}</div>
              <div className="grid grid-cols-2 gap-3 mt-4">
                <Stepper size="lg" value={t.w} unit={e.assist ? '보조' : C.uL(x.id, x.unit)} label="무게" onStep={d => C.adjust(i, j, 'w', d)} onSet={v => C.setValue(i, j, 'w', v)} onCommit={C.commit} />
                <Stepper size="lg" value={t.r} unit="회" label="횟수" onStep={d => C.adjust(i, j, 'r', d)} onSet={v => C.setValue(i, j, 'r', v)} onCommit={C.commit} /></div>
              <motion.button whileTap={{scale:.97}} onClick={log} className="mt-4 w-full h-[64px] rounded-[18px] bg-blue text-white text-[19px] font-bold flex items-center justify-center gap-2"><Icon name="check" className="w-7 h-7" />{j + 1}세트 기록하기</motion.button>
              {!x.sets.some(q => q.done) && <button className="mt-3 text-[14px] text-mute underline underline-offset-4 min-h-[40px]" onClick={() => { leave(); C.exAction(i, 'alts'); }}>기구가 사용 중이에요</button>}
            </> : <div className="mt-10 text-center"><div className="mx-auto w-16 h-16 rounded-full bg-blue text-white grid place-items-center"><Icon name="check" className="w-9 h-9" /></div>
              <p className="mt-3 text-[18px] font-semibold">{nx ? '이 종목을 마쳤어요' : '오늘 계획한 세트를 다 했어요'}</p>
              {!nx && <Button variant="primary" size="lg" className="w-full mt-5" onClick={() => C.finishSession()}>운동 완료하고 요약 보기</Button>}</div>}
          </div>
          <div className="px-4 pb-[calc(12px+env(safe-area-inset-bottom))] pt-2 border-t border-line flex gap-2 max-w-[560px] w-full mx-auto">
            <Button variant="soft" className="flex-1" disabled={pos <= 0} onClick={() => go(-1)}><Icon name="left" className="w-4 h-4" />이전 종목</Button>
            <Button variant="soft" className="flex-1" disabled={pos >= live.length - 1} onClick={() => go(1)}>다음 종목<Icon name="chev" className="w-4 h-4" /></Button></div>
        </motion.div>}
  </motion.div>;
}

function Rest({lx, lt, last, nx, onGo, onFinish}) {
  const s = useStore(), T = s.timer, [now, setNow] = useState(Date.now());
  useEffect(() => { if (!T.running || T.done) return; const id = setInterval(() => setNow(Date.now()), 200); return () => clearInterval(id); }, [T.running, T.done]);
  const left = T.running && !T.done ? Math.max(0, Math.ceil((T.end - now) / 1000)) : 0, over = !left;
  const exDone = lx.sets.every(q => q.done), le = EX[lx.id];
  const R = 112, CIRC = 2 * Math.PI * R, frac = over ? 0 : Math.min(1, (T.end - now) / 1000 / T.total);
  return <motion.div initial={C.reduceMotion ? false : {opacity:0}} animate={{opacity:1}} className="flex-1 flex flex-col min-h-0">
    <div className="flex-1 overflow-y-auto px-5 pb-6 max-w-[560px] w-full mx-auto">
      <p className="text-[14px] font-semibold text-blue mt-2" role="status">✓ {le.name} {last.j + 1}세트 · {C.wTxt(lx.id, lx.unit, lt.w)} × {lt.r}회 기록했어요</p>
      {!nx ? <div className="mt-10 text-center"><div className="mx-auto w-16 h-16 rounded-full bg-blue text-white grid place-items-center"><Icon name="check" className="w-9 h-9" /></div><p className="mt-3 text-[20px] font-bold">오늘 계획한 세트를 다 했어요</p><p className="text-mute text-[14px] mt-1">수고하셨어요. 아래 버튼으로 마무리해요.</p></div> : <>
      <div className="relative w-[248px] h-[248px] mx-auto mt-4">
        <svg viewBox="0 0 248 248" className="w-full h-full -rotate-90" aria-hidden="true"><circle cx="124" cy="124" r={R} fill="none" stroke="#eef1f4" strokeWidth="12" />
          <circle cx="124" cy="124" r={R} fill="none" stroke="var(--blue)" strokeWidth="12" strokeLinecap="round" strokeDasharray={CIRC} strokeDashoffset={CIRC * (1 - frac)} style={{transition:'stroke-dashoffset .2s linear'}} /></svg>
        <div className="absolute inset-0 grid place-content-center text-center" role="timer" aria-label="남은 휴식 시간">
          <span className="text-[14px] text-mute">{over ? '휴식 끝' : '남은 휴식'}</span>
          <motion.span animate={over && !C.reduceMotion ? {scale:[1, 1.06, 1]} : {scale:1}} transition={over ? {repeat:Infinity, duration:1} : {}} className={cn('num text-[64px] leading-none', over && 'text-blue')}>{over ? 'GO' : `${Math.floor(left / 60)}:${C.pad(left % 60)}`}</motion.span>
        </div>
      </div>
      {!over && <div className="flex justify-center mt-2"><Button size="sm" variant="blue" onClick={C.addTimer}>+30초 더 쉬기</Button></div>}</>}
      <div className="mt-5"><div className="text-[14px] text-mute mb-1.5">방금 세트, 몇 개 더 할 수 있었어요?</div>
        <div className="grid grid-cols-4 gap-2">{[0, 1, 2, 3].map(v => <motion.button key={v} whileTap={{scale:.92}} aria-pressed={lt.rir === v} onClick={() => C.setRir(last.i, last.j, v)} className={cn('h-12 rounded-[14px] text-[18px] num', lt.rir === v ? 'bg-blue text-white' : 'bg-card2')}>{v === 3 ? '3+' : v}</motion.button>)}</div></div>
      {exDone && <div className="mt-4"><div className="text-[14px] text-mute mb-1.5">{le.name} 펌핑감은요?</div>
        <div className="grid grid-cols-3 gap-2">{['약', '중', '강'].map((l, k) => <button key={l} aria-pressed={lx.pump === k + 1} onClick={() => C.exAction(last.i, 'pump', k + 1)} className={cn('h-12 rounded-[14px] font-semibold', lx.pump === k + 1 ? 'bg-ink text-white' : 'bg-card2')}>{l}</button>)}</div></div>}
      {nx && <div className="mt-5 rounded-[16px] bg-card2 px-4 py-3.5"><div className="text-[13px] text-mute">다음{nx.x !== lx ? ' 운동' : ' 세트'}</div>
        <div className="font-semibold mt-0.5">{EX[nx.x.id].name} {nx.j + 1}세트 · {C.wTxt(nx.x.id, nx.x.unit, nx.t.w)} × {nx.t.r}회</div></div>}
    </div>
    <div className="px-4 pb-[calc(12px+env(safe-area-inset-bottom))] pt-2 max-w-[560px] w-full mx-auto">
      {nx ? <Button variant="primary" size="lg" className="w-full" onClick={onGo}>{over ? '다음 세트 시작하기' : '바로 다음 세트 하기'}</Button>
        : <Button variant="primary" size="lg" className="w-full" onClick={onFinish}>운동 완료하고 요약 보기</Button>}
    </div>
  </motion.div>;
}
