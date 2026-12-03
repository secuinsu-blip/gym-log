import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { useStore } from '../App.jsx';
import * as C from '../lib/core.js';
import { EX, S } from '../lib/core.js';
import { Button, Icon, Stepper, Fold, cn } from './ui.jsx';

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
  const showRest = resting && (!last || lt?.done);
  const latest = () => { let b = null; cur.exercises.forEach((e, ei) => e.sets.forEach((q, qj) => { if (q.done && q.doneAt && (!b || q.doneAt > b.at)) b = {i:ei, j:qj, at:q.doneAt}; })); return b ? {i:b.i, j:b.j} : null; };
  const openRest = () => { if (!s.timer.running) C.restNow(); setLast(latest()); setResting(true); };

  return <motion.div key="focus" role="dialog" aria-modal="true" aria-label="집중 모드" initial={C.reduceMotion ? false : {opacity:0}} animate={{opacity:1, scale:1}} className="fixed inset-0 z-[25] bg-card flex flex-col">
    <div className="flex items-center justify-between px-4 pt-3 pb-1 max-w-[560px] w-full mx-auto">
      <span className="t-b2 font-medium">{showRest ? '휴식' : `${pos + 1}/${live.length}종목`}</span>
      <div className="flex items-center gap-2">{!showRest && <RestPill onClick={openRest} />}<Button size="sm" variant="soft" onClick={leave}>운동 전체 보기</Button></div></div>
    {showRest ? <Rest key="rest" lx={lx} lt={lt} last={last} nx={nx} onGo={() => { C.stopTimer(); setResting(false); }} onFinish={() => C.finishSession()} />
        : <motion.div key={'set' + i + '-' + j} initial={C.reduceMotion ? false : {opacity:0, y:4}} animate={{opacity:1, x:0}} transition={{duration:.18}} className="flex-1 flex flex-col min-h-0">
          <div className="flex-1 overflow-y-auto px-5 pb-6 max-w-[560px] w-full mx-auto">
            <div className="flex gap-1 mt-2 mb-4" role="progressbar" aria-label="이 종목 완료 세트" aria-valuenow={x.sets.filter(q => q.done).length} aria-valuemax={x.sets.length}>
              {x.sets.map((q, k) => <motion.span key={k} initial={false} animate={{backgroundColor:q.done ? 'var(--blue)' : '#e5e8eb'}} className="flex-1 h-[5px] rounded-full" />)}</div>
            <button className="text-left" onClick={() => C.openSheet({mode:'guide', id:x.id})}><div className="t-b2">{e.gear} · 사용법 ›</div>
              <h1 className="text-[20px] font-bold leading-tight tracking-[-.04em] mt-0.5">{e.name}</h1></button>
            {t && C.altList(x.slot || x.id).filter(a => a !== x.id).length > 0 && <button onClick={() => C.openSheet({mode:'alt', i})} className="mt-2 inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-full bg-card2 t-b2 !text-[14px] !text-ink font-medium"><Icon name="swap" className="w-4 h-4" />대체 기구로 하기</button>}
            {s.settings.notes?.[x.id] && <div className="inline-block mt-2 t-cap !text-blueInk !font-semibold bg-blueSoft rounded-lg px-2 py-1">메모 · {s.settings.notes[x.id]}</div>}
            {t ? <>
              <div className="mt-6 flex items-baseline justify-between"><span className="t-b1 !text-[15px]">{j + 1}세트{t.type === 'w' ? ' · 워밍업' : t.type === 'd' ? ' · 드롭' : ''} <span className="text-sub font-medium">/ {x.sets.length}</span></span><span className="t-cap">{x.lo === x.hi ? x.hi : x.lo + '~' + x.hi}회 · {C.rirTarget(x.id)}개 남기고 멈추기</span></div>
              <div className="t-cap mt-1">{prev ? `지난번 ${C.wTxt(x.id, x.unit, prev.w)} × ${prev.r}회` : x.target.why}</div>
              <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-1 rounded-2xl bg-card2 px-4 py-2 mt-4">
                <span className="t-b2">무게</span><Stepper size="lg" value={t.w} unit={e.assist ? '보조' : C.uL(x.id, x.unit)} label="무게" onStep={d => C.adjust(i, j, 'w', d)} onSet={v => C.setValue(i, j, 'w', v)} onCommit={C.commit} />
                <span className="t-b2">횟수</span><Stepper size="lg" value={t.r} unit="회" label="횟수" onStep={d => C.adjust(i, j, 'r', d)} onSet={v => C.setValue(i, j, 'r', v)} onCommit={C.commit} /></div>


            </> : <div className="mt-10 text-center"><div className="mx-auto w-16 h-16 rounded-full bg-blue text-white grid place-items-center"><Icon name="check" className="w-9 h-9" /></div>
              <p className="mt-3 t-h2">{nx ? '이 종목을 마쳤어요' : '오늘 계획한 세트를 다 했어요'}</p>
              {!nx && <Button variant="primary" size="lg" className="w-full mt-5" onClick={() => C.finishSession()}>운동 완료하고 요약 보기</Button>}</div>}
            <details className="mt-4">
              <summary className="t-b2 min-h-[44px] py-3 cursor-pointer">다른 종목 하기</summary>

              <div className="mt-4 flex gap-2 max-w-[560px] w-full mx-auto">
            <Button variant="soft" className="flex-1" disabled={pos <= 0} onClick={() => go(-1)}><Icon name="left" className="w-4 h-4" />이전 종목</Button>
            <Button variant="soft" className="flex-1" disabled={pos >= live.length - 1} onClick={() => go(1)}>다음 종목<Icon name="chev" className="w-4 h-4" /></Button></div>
            </details>
          </div>
          {t && <div className="px-4 pt-2 pb-[calc(12px+env(safe-area-inset-bottom))] w-full max-w-[560px] mx-auto">
            <motion.button whileTap={C.reduceMotion ? undefined : {scale:.98}} onClick={log} className="w-full min-h-[50px] rounded-[16px] bg-blue text-white text-[15px] font-bold tracking-[-.02em] flex items-center justify-center gap-2"><Icon name="check" className="w-5 h-5" />{j + 1}세트 기록하기</motion.button>
          </div>}
        </motion.div>}
  </motion.div>;
}

function Rest({lx, lt, last, nx, onGo, onFinish}) {
  const s = useStore(), T = s.timer, [now, setNow] = useState(Date.now());
  useEffect(() => { if (!T.running || T.done) return; const id = setInterval(() => setNow(Date.now()), 200); return () => clearInterval(id); }, [T.running, T.done]);
  const left = T.running && !T.done ? Math.max(0, Math.ceil((T.end - now) / 1000)) : 0, over = !left;
  const exDone = lx ? lx.sets.every(q => q.done) : false, le = lx ? EX[lx.id] : null;
  return <motion.div initial={C.reduceMotion ? false : {opacity:0}} animate={{opacity:1}} className="flex-1 flex flex-col min-h-0">
    <div className="flex-1 overflow-y-auto px-5 pb-6 max-w-[560px] w-full mx-auto">
      {lx && <p className="t-b1 !text-[15px] text-blue mt-2" role="status"><motion.span aria-hidden="true" initial={C.reduceMotion ? false : {opacity:0, scale:.78}} animate={{opacity:1,scale:1}} transition={{duration:.16}} className="inline-block">✓</motion.span> {le.name} {last.j + 1}세트 · {C.wTxt(lx.id, lx.unit, lt.w)} × {lt.r}회 기록했어요</p>}
      {!nx ? <div className="mt-10 text-center"><div className="mx-auto w-16 h-16 rounded-full bg-blue text-white grid place-items-center"><Icon name="check" className="w-9 h-9" /></div><p className="mt-3 text-[20px] font-bold">오늘 계획한 세트를 다 했어요</p><p className="t-b2 mt-1">수고하셨어요. 아래 버튼으로 마무리해요.</p></div> : <>
      <div className={cn('mt-6 t-b2', T.warned && !over && '!text-warn font-semibold')}>{over ? '휴식 끝! 다음 세트 시작하세요' : T.warned ? '곧 끝나요 · 준비하세요' : '남은 휴식'}</div>
      <div className="grid grid-cols-[64px_minmax(0,1fr)_64px] items-center gap-2 mt-2">
        <Button variant="soft" className="!min-h-[48px] !px-0" disabled={over} aria-label="휴식 10초 줄이기" onClick={() => C.addTimer(-10)}>−10초</Button>
        <span role="timer" aria-label="남은 휴식 시간" className={cn('num text-[44px] text-center leading-none', over && 'text-blue')}>{Math.floor(left / 60)}:{C.pad(left % 60)}</span>
        <Button variant="soft" className="!min-h-[48px] !px-0" aria-label="휴식 10초 늘리기" onClick={() => C.addTimer(10)}>+10초</Button>
      </div></>}
      {nx && <div className="mt-5 rounded-[16px] bg-card2 px-4 py-3.5"><div className="t-b2">다음{nx.x !== lx ? ' 운동' : ' 세트'}</div>
        <div className="t-b1 mt-0.5">{EX[nx.x.id].name} {nx.j + 1}세트 · {C.wTxt(nx.x.id, nx.x.unit, nx.t.w)} × {nx.t.r}회</div></div>}
      {lx && <Fold title="세트 느낌 남기기" className="mt-4">
        <div className="mt-5"><div className="t-b2 mb-1.5">방금 세트, 몇 개 더 할 수 있었어요?</div>
        <div className="grid grid-cols-4 gap-2">{[0, 1, 2, 3].map(v => <motion.button key={v} whileTap={C.reduceMotion ? undefined : {scale:.96}} aria-pressed={lt.rir === v} onClick={() => C.setRir(last.i, last.j, v)} className={cn('h-12 rounded-[14px] text-[17px] num', lt.rir === v ? 'bg-blue text-white' : 'bg-card2 text-mute')}>{v === 3 ? '3+' : v}</motion.button>)}</div></div>
      {exDone && <div className="mt-4"><div className="t-b2 mb-1.5">{le.name} 펌핑감은요?</div>
        <div className="grid grid-cols-3 gap-2">{['약', '중', '강'].map((l, k) => <button key={l} aria-pressed={lx.pump === k + 1} onClick={() => C.exAction(last.i, 'pump', k + 1)} className={cn('h-12 rounded-[14px] text-[16px] font-semibold', lx.pump === k + 1 ? 'bg-blue text-white' : 'bg-card2 text-mute')}>{l}</button>)}</div></div>}
      </Fold>}
    </div>
    <div className="px-4 pb-[calc(12px+env(safe-area-inset-bottom))] pt-2 max-w-[560px] w-full mx-auto">
      {nx ? <Button variant="primary" size="lg" className="w-full" onClick={onGo}>{over ? '다음 세트 시작하기' : '바로 다음 세트 하기'}</Button>
        : <Button variant="primary" size="lg" className="w-full" onClick={onFinish}>운동 완료하고 요약 보기</Button>}
    </div>
  </motion.div>;
}

/* 상단 휴식 버튼: 쉬는 중이면 남은 시간, 아니면 직접 휴식 시작 */
export function RestPill({onClick}) {
  const s = useStore(), T = s.timer, [now, setNow] = useState(Date.now());
  useEffect(() => { if (!T.running || T.done) return; const id = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(id); }, [T.running, T.done]);
  const on = T.running && !T.done, left = on ? Math.max(0, Math.ceil((T.end - now) / 1000)) : 0;
  return <button onClick={onClick} className={cn('inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-[10px] text-[14px] font-semibold', on ? (T.warned ? 'bg-warnSoft text-warn' : 'bg-blueSoft text-blueInk') : 'bg-card2 text-ink')}>
    <Icon name="timer" className="w-4 h-4" />{on ? <span className="num">{Math.floor(left / 60)}:{C.pad(left % 60)}</span> : '휴식'}</button>;
}
