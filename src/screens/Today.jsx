import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence, LayoutGroup } from 'framer-motion';
import { useStore } from '../App.jsx';
import * as C from '../lib/core.js';
import { EX, COURSES, S } from '../lib/core.js';
import { Button, Icon, Chips, Pn, Warn, Hint, Stepper, MemoField, cn } from '../components/ui.jsx';
import BodyMap from '../components/BodyMap.jsx';
import { VolumeCard, ProteinCard } from '../components/Cards.jsx';

export default function Today() { const s = useStore(); return s.cur ? <Active /> : <Idle />; }

function Idle() {
  const s = useStore();
  if (!s.loaded) return <div className="space-y-3"><div className="skel h-[180px]" /><div className="skel h-[64px]" /><div className="skel h-[300px]" /></div>;
  const today = C.ymd(new Date()), week = C.progWeek(today), day = s.pickDay || C.nextDay(), D = C.dayOf(day), course = C.curCourse(week);
  const items = C.applyAdj(C.itemsFor(day, course), week), est = C.estMin(items, week);
  const st = C.streak(), n = C.thisWeekCount(), g = s.settings.weeklyGoal || 3, d = s.draft;
  const lastW = week - 1, showWeek = lastW >= 1 && C.doneSessions().some(x => x.week === lastW) && s.settings.seenSummary !== lastW;
  const sore = sorePartsList(), adj = Object.entries(s.settings.volAdj || {}).filter(([, v]) => v);
  return <>
    <div className="flex items-center justify-between text-[14px] text-mute mx-1 mb-3"><b className="text-[15px] font-semibold text-[#4e5968]">인수의 운동 기록</b><span className="num font-medium tracking-normal">{today.slice(5).replace('-', '.')} {C.dow(today)}요일</span></div>

    <section className="card !p-[22px] mb-3">
      <div className="text-[14px] text-mute font-medium">{week}주차 · 오늘 할 운동</div>
      <h1 className="text-[32px] font-bold leading-tight tracking-[-.04em] mt-0.5">{D.name}</h1>
      <p className="text-[15px] text-mute mt-0.5">{items.length}종목 · 약 {est}분 · {course}분 코스</p>
      <div className="flex items-center justify-between gap-3 mt-4 pt-3.5 border-t border-line text-[14px]" aria-label={`이번 주 ${n}회, 목표 ${g}회`}>
        <span className="text-mute">이번 주 <b className="text-ink font-semibold ml-1">{n} / {g}회</b>{st > 0 && <span className="text-blue font-semibold ml-2">{st}주 연속</span>}</span>
        <span className="flex gap-1">{Array.from({length:Math.max(g, n)}, (_, i) => <motion.i key={i} initial={false} animate={{backgroundColor:i < n ? 'var(--blue)' : '#e5e8eb'}} className="w-5 h-[5px] rounded-full" />)}</span>
      </div>
    </section>

    {C.backupDue() && <button onClick={() => C.exportBackup(true)} className="card w-full !py-3.5 mb-3 flex items-center gap-3 text-left">
      <span className="flex-none w-9 h-9 rounded-full bg-warnSoft text-warn grid place-items-center"><Icon name="share" className="w-[18px] h-[18px]" /></span>
      <Pn className="flex-1" title="기록 백업할 때예요" sub={C.backupAgeDays() == null ? '아직 한 번도 백업하지 않았어요 · 카톡 나에게 보내기 추천' : `마지막 백업 ${C.backupAgeDays()}일 전`} />
      <span className="text-[14px] font-semibold text-blue flex-none">백업</span></button>}

    {showWeek && <button onClick={() => { C.setSetting('seenSummary', lastW); C.openSheet({mode:'period', week:lastW}); }} className="card w-full !py-3.5 mb-3 flex items-center gap-3 text-left">
      <span className="flex-none w-9 h-9 rounded-full bg-blueSoft text-blue grid place-items-center"><Icon name="report" className="w-[18px] h-[18px]" /></span>
      <Pn className="flex-1" title={`${lastW}주차 요약이 나왔어요`} sub="부위별 세트, 늘어난 운동, 다음 주 할 일" /><Icon name="chev" className="w-5 h-5 text-mute" /></button>}

    <details className="fold card !p-0 mb-3">
      <summary>루틴·코스 바꾸기<span className="ml-auto text-[14px] font-medium text-mute">{D.name} · {course}분</span></summary>
      <div className="fold-body">
        <div className="relative grid gap-1 p-1 mb-2.5 rounded-[14px] bg-card2" style={{gridTemplateColumns:`repeat(${C.days().length},minmax(0,1fr))`}} role="tablist">
          {C.days().map(x => <button key={x.key} role="tab" aria-selected={x.key === day} onClick={() => C.pickDayFn(x.key)} className="relative min-h-[44px] rounded-[11px] font-semibold text-[15px] flex items-center justify-center gap-1.5">
            {x.key === day && <motion.span layoutId="daypill" className="absolute inset-0 rounded-[11px] bg-card shadow-sm" transition={{type:'spring', stiffness:500, damping:38}} />}
            <span className="relative">{x.name}</span>{x.key === C.nextDay() && <small className="relative text-[11px] font-semibold text-blue">차례</small>}</button>)}
        </div>
        <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="코스">
          {COURSES.map(c => { const ok = C.courseOk(c.min, week), its = C.itemsFor(day, c.min), sel = c.min === course;
            return <motion.button key={c.min} whileTap={{scale:.97}} role="radio" aria-checked={sel} disabled={!ok} onClick={() => C.pickCourse(c.min)}
              className={cn('flex flex-col items-start text-left px-3 py-2.5 rounded-[14px] border min-h-[76px] transition-colors', sel ? 'border-blue bg-blueSoft' : 'border-line bg-card')}>
              <b className={cn('num text-[20px] leading-tight', sel && 'text-blueInk')}>{c.min}분</b><span className="text-[13px] font-semibold">{c.name}</span>
              <small className="text-[11.5px] text-mute leading-tight mt-0.5">{ok ? `${its.length}종목 · ${C.estMin(its, week)}분` : '2주차부터'}</small></motion.button>; })}
        </div>
        {week <= 2 && <p className="text-[13px] text-mute mt-2">{week === 1 ? '1주차는 2세트라 실제 시간이 코스보다 짧아요.' : '2주차는 일부 종목만 3세트예요.'} 3주차부터 코스 시간에 맞춰져요.</p>}
      </div>
    </details>

    <section className="card mb-3">
      <h2 className="text-[17px] font-bold">시작 전 체크</h2>
      <div className="text-[13px] text-mute mt-3">컨디션</div>
      <Chips value={d.condition} onChange={v => C.setDraft({condition:v})} options={['좋음', '보통', '피곤'].map(v => ({v, l:v}))} />
      <div className="text-[13px] text-mute mt-2">오늘 오른쪽 어깨</div>
      <Chips hiFrom={2} value={d.shoulder} onChange={v => C.setDraft({shoulder:v})} options={['0 없음', '1 약간', '2 불편', '3 아픔'].map((l, v) => ({v, l}))} />
      {sore.length > 0 && <><div className="text-[13px] text-mute mt-2">지난 운동 부위 근육통 <span className="text-[12px]">· 심하면 그 부위 세트를 하나 줄여요</span></div>
        <div className="space-y-1.5 mt-1.5">{sore.map(p => <div key={p} className="flex items-center gap-1.5"><span className="w-10 text-[14px] font-semibold">{p}</span>
          {['없음', '약간', '심함'].map((l, v) => <button key={l} aria-pressed={(d.soreness?.[p] ?? 0) === v} onClick={() => { S.draft.soreness = {...(S.draft.soreness || {}), [p]:v}; C.emit(); }} className={cn('chip !min-h-[36px] !text-[14px]', v === 2 && 'hi')}>{l}</button>)}</div>)}</div></>}
      <input className="field mt-3" maxLength={120} placeholder="메모 (선택) · 예: 잠을 못 잤어요" value={d.memo} onChange={e => { S.draft.memo = e.target.value; C.emit(); }} aria-label="메모" />
      {d.shoulder >= 2 && <Warn>어깨가 불편한 날이에요. 프레스 무게를 낮추고, 통증이 생기면 그 동작은 건너뛰세요.</Warn>}
      <button onClick={() => C.copyForClaude('today')} className="mt-3 w-full flex items-center gap-2.5 min-h-[48px] px-3.5 rounded-[12px] bg-blueSoft text-blueInk text-left">
        <Icon name="sparkle" className="w-5 h-5 flex-none" /><span className="flex-1 text-[14px] font-semibold">Claude에게 브리핑 받기<small className="block text-[12px] font-normal opacity-80">오늘 계획과 최근 기록을 복사해요 → 채팅에 붙여 넣기</small></span><Icon name="copy" className="w-[18px] h-[18px] flex-none" /></button>
    </section>

    <section className="card mb-3">
      <div className="flex items-center justify-between gap-2.5 mb-1"><h2 className="text-[17px] font-bold">운동 순서</h2><span className="text-[13px] text-mute">탭하면 사용법</span></div>
      <LayoutGroup><div className="row-sep">
        <AnimatePresence initial={false}>{items.map((it, k) => { const p = it._p, t = C.targetFor(it.id, week);
          return <motion.button layout key={it.id + it.tier} initial={{opacity:0, height:0}} animate={{opacity:1, height:'auto'}} exit={{opacity:0, height:0}} transition={{duration:.2}}
            onClick={() => C.openSheet({mode:'guide', id:it.id})} className="w-full flex items-center gap-3 py-3 min-h-[60px] overflow-hidden">
            <span className="flex-none w-6 text-[14px] font-semibold text-mute num">{k + 1}</span>
            <Pn className="flex-1" title={EX[it.id].name} sub={`${p.sets}세트 × ${p.lo === p.hi ? p.hi : p.lo + '~' + p.hi}회${it._adj ? ` · 세트 ${it._adj > 0 ? '+' : ''}${it._adj}` : ''}`} />
            <span className="flex-none num text-[19px] whitespace-nowrap">{C.wTxt(it.id, C.unitOf(it.id), t.w)}</span></motion.button>; })}</AnimatePresence>
      </div></LayoutGroup>
      {adj.length > 0 && <p className="text-[12.5px] mt-2 text-blue font-semibold">펌핑·근육통 자동 조정: {adj.map(([p, v]) => `${p} ${v > 0 ? '+' : ''}${v}세트`).join(', ')}</p>}
    </section>

    <details className="fold card !p-0 mb-3">
      <summary>이번 주 운동량 · 단백질 · 회복</summary>
      <div className="fold-body space-y-3"><VolumeCard compact flat /><ProteinCard flat /><div><div className="text-[13px] text-mute mb-1.5">부위별 회복</div><BodyMap compact /></div></div>
    </details>
    <p className="text-[13px] text-mute text-center">준비운동 · 싸이클 5분 → 케이블 페이스풀 2×15</p>
    <div className="fixed inset-x-0 z-10 px-4 pt-6 pb-2.5" style={{bottom:'calc(64px + env(safe-area-inset-bottom))', background:'linear-gradient(transparent, var(--bg) 40%)'}}>
      <Button variant="primary" size="lg" className="w-full max-w-[528px] mx-auto flex" onClick={() => { C.startSession(); S.focus = true; C.emit(); }}>운동 시작하기</Button>
    </div>
  </>;
}

function Active() {
  const s = useStore(), cur = s.cur;
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, []);
  useEffect(() => { if (!s.scrollTick) return; const t = setTimeout(() => document.querySelector('[data-cur="1"]')?.scrollIntoView({behavior:C.reduceMotion ? 'auto' : 'smooth', block:'start'}), 380); return () => clearTimeout(t); }, [s.scrollTick]);
  const live = cur.exercises.filter(x => !x.skipped), st = C.stats(cur), exDone = live.filter(x => x.sets.every(t => t.done)).length, nx = C.nextSet(), prs = C.prsIn(cur);
  const rem = live.reduce((a, x) => a + x.sets.filter(t => !t.done).length * (EX[x.id].rest + 45), 0), endAt = new Date(now + rem * 1000);
  return <>
    <div className="sticky top-0 z-[5] -mx-4 -mt-4 mb-2 px-4 pt-3 pb-3 bg-card shadow-[0_1px_0_var(--line)]">
      <div className="flex items-end gap-3">
        <div><span className="text-[12.5px] text-mute">{C.dayName(cur.day, cur)} · {C.hm(cur.startedAt)} 시작</span><div className="num text-[28px] leading-none mt-0.5">{C.clock(Math.max(0, Math.floor((now - new Date(cur.startedAt)) / 1000)))}</div></div>
        <div className="ml-auto text-right"><span className="text-[12.5px] text-mute">진행</span><div className="num text-[28px] leading-none mt-0.5">{exDone}<span className="text-mute text-[20px]">/{live.length}종목</span></div></div>
      </div>
      <div className="h-1.5 rounded-full bg-card2 overflow-hidden mt-2.5"><motion.i className="block h-full bg-blue rounded-full" animate={{width:(st.total ? st.sets / st.total * 100 : 0) + '%'}} transition={{type:'spring', stiffness:200, damping:30}} /></div>
    </div>
    <div className="flex items-center justify-between gap-2 mb-3"><p className="text-[13px] text-mute">{rem ? `남은 약 ${Math.max(1, Math.round(rem / 60))}분 · ${C.pad(endAt.getHours())}:${C.pad(endAt.getMinutes())} 종료 예상` : '모든 세트 완료'}</p>
      <Button size="sm" variant="blue" className="flex-none" onClick={() => { S.focus = true; C.emit(); }}>한 세트씩 보기</Button></div>
    <LayoutGroup>
      {cur.exercises.map((x, i) => <ExCard key={i + x.id} x={x} i={i} isCur={nx?.x === x} prs={prs} />)}
      <motion.div layout>
        <Button variant="soft" className="w-full mb-1" onClick={() => { S.pickSave = false; C.openSheet({mode:'pick'}); }}>+ 하고 싶은 종목 추가</Button>
        <Button variant="primary" size="lg" className="w-full mt-2" onClick={C.finishSession}>{s.finishArmed ? '남은 세트는 빼고 완료할게요' : '운동 완료'}</Button>
        {s.finishArmed && <p className="text-[13px] text-mute text-center mt-2">완료하지 않은 세트는 기록에서 빠져요. 한 번 더 누르면 완료돼요.</p>}
        <div className="text-center"><Button variant="link" onClick={C.cancelSession}>{s.cancelArmed ? '한 번 더 누르면 이번 운동 기록이 삭제돼요' : '이번 운동 취소'}</Button></div>
      </motion.div>
    </LayoutGroup>
  </>;
}

export const PumpRow = ({x, i}) => <div className="flex items-center gap-1.5 mt-1" role="group" aria-label="펌핑감">
  <span className="text-[12.5px] text-mute mr-0.5">{x.pump ? '펌핑' : '펌핑감은요?'}</span>
  {['약', '중', '강'].map((l, k) => <button key={l} aria-pressed={x.pump === k + 1} onClick={() => C.exAction(i, 'pump', k + 1)}
    className={cn('h-8 min-w-[44px] px-2 rounded-full text-[13px] font-semibold', x.pump === k + 1 ? 'bg-blue text-white' : x.pump ? 'bg-card2 text-mute' : 'bg-blueSoft text-blueInk')}>{l}</button>)}</div>;
function sorePartsList() { const ds = C.doneSessions(), last = ds[ds.length - 1]; if (!last) return []; const h = (Date.now() - new Date(last.endedAt || last.startedAt)) / 36e5; if (h > 96) return [];
  return [...new Set(last.exercises.filter(x => x.sets.some(C.isWork)).map(x => EX[x.id].part))].filter(p => C.VOL_PARTS.includes(p)); }

function ExCard({x, i, isCur, prs}) {
  const s = useStore(), e = EX[x.id], allOk = x.sets.every(t => t.done), anyOk = x.sets.some(t => t.done), u = C.uL(x.id, x.unit);
  const collapsed = allOk && !s.expanded.has(i), hit = allOk && x.sets.every(t => t.r >= x.hi), step = C.stepOf(x.id, x.unit);
  const spring = {type:'spring', stiffness:420, damping:36};
  if (x.skipped) return <motion.div layout transition={spring} className="mb-3 rounded-[20px] bg-card2 border border-dashed border-line p-4">
    <div className="flex items-center gap-3"><span className="flex-none text-[12px] font-bold text-mute bg-card rounded-md px-2 py-0.5">건너뜀</span><Pn className="flex-1 opacity-70" title={e.name} sub={anyOk ? `${x.sets.filter(t => t.done).length}세트까지 하고 멈춤` : e.gear} />
      <Button size="sm" onClick={() => C.exAction(i, 'unskip')}>되돌리기</Button></div>
    <div className="flex gap-1.5 flex-wrap mt-2.5" role="group" aria-label="건너뛴 이유">{['기구가 별로', '어깨 불편', '시간 부족'].map(r => <button key={r} aria-pressed={x.skipReason === r} className="chip !min-h-[36px] !text-[13px] !bg-card" onClick={() => C.exAction(i, 'reason', r)}>{r}</button>)}</div>
    {!x.dropped ? <button className="text-[13px] text-mute underline underline-offset-4 min-h-[36px] mt-1" onClick={() => C.exAction(i, 'drop')}>앞으로 루틴에서 빼기</button> : <p className="text-[13px] text-mute mt-2">다음부터 이 루틴에서 빠져요.</p>}
  </motion.div>;
  if (collapsed) {
    const pr = x.sets.some(t => prs.has(t));
    return <motion.div layout transition={spring} className="mb-3 rounded-[20px] bg-card">
      <button className="w-full flex items-center gap-3 px-4 py-3 min-h-[62px] text-left" onClick={() => C.exAction(i, 'expand')} aria-label={`${e.name} 펼치기`}>
        <motion.span initial={{scale:.4}} animate={{scale:1}} transition={{type:'spring', stiffness:600, damping:18}} className="flex-none w-[30px] h-[30px] rounded-full bg-blue text-white grid place-items-center"><Icon name="check" className="w-[18px] h-[18px]" /></motion.span>
        <Pn className="flex-1" title={e.name} sub={`${C.wTxt(x.id, x.unit, x.sets[0].w)} × ${x.sets.map(t => t.r).join(', ')}회${x.pain ? ` · 어깨 ${x.pain}` : ''}`} />
        {pr && <span className="flex-none text-[11px] font-bold text-gold bg-goldSoft rounded-md px-2 py-0.5">신기록</span>}
      </button>
      <div className="px-4 pb-3 -mt-1"><PumpRow x={x} i={i} /></div>
    </motion.div>;
  }
  return <motion.div layout transition={spring} data-cur={isCur ? '1' : undefined} style={{scrollMarginTop:96}}
    className={cn('mb-3 rounded-[20px] bg-card p-4', isCur && 'ring-2 ring-[var(--blue)]')}>
    <motion.div layout="position" className="flex justify-between gap-2.5 items-start">
      <button className="text-left min-h-[44px]" onClick={() => C.openSheet({mode:'guide', id:x.id})}><h2 className="text-[17px] font-bold">{e.name}</h2><span className="text-[13px] text-mute">{e.gear} · 사용법 ›</span></button>
      <Button variant="soft" size="sm" className="min-w-[48px]" disabled={anyOk} onClick={() => C.exAction(i, 'unit')} aria-label={`단위 바꾸기, 지금 ${x.unit === 'pin' ? '칸' : 'kg'}`}>{x.unit === 'pin' ? '칸' : 'kg'}</Button>
    </motion.div>
    <MemoField id={x.id} compact />
    {x.slot && x.slot !== x.id && <div className="text-xs font-semibold text-warn mt-1">대체 기구 · 원래 {EX[x.slot].name} ({EX[x.slot].gear})</div>}
    <div className="text-[15px] mt-2"><b className="num text-[19px] mr-1">{C.wTxt(x.id, x.unit, x.target.w)} × {x.lo === x.hi ? x.hi : x.lo + '~' + x.hi}회</b> <span className="text-[13px] text-mute">여유 {C.rirTarget(x.id)}개 · {x.target.why}</span></div>
    <div className="text-[13px] text-mute">{C.prevTxt(x.id, x.unit, S.cur.startedAt)}</div>
    {x.pain >= 2 ? <Warn>어깨 통증 {x.pain}점 · 남은 세트는 무게를 낮추거나 건너뛰세요</Warn> : hit ? <Hint>목표 달성! 다음엔 {C.wTxt(x.id, x.unit, e.assist ? Math.max(0, x.sets[0].w - step) : x.sets[0].w + step)}</Hint> : null}
    <div className="flex flex-wrap gap-x-3">
      {!anyOk && C.COMPOUND_IDS(x.id) && !x.sets.some(t => t.type === 'w') && <button className="text-[13px] text-blue font-semibold min-h-[36px]" onClick={() => C.exAction(i, 'warmup')}>+ 워밍업 세트</button>}
      {!anyOk && <button className="text-[13px] text-mute min-h-[36px] underline underline-offset-4" aria-expanded={s.openAlt.has(i)} onClick={() => C.exAction(i, 'alts')}>{s.openAlt.has(i) ? '대체 기구 닫기' : '기구가 사용 중이에요'}</button>}
    </div>
    <AnimatePresence initial={false}>{s.openAlt.has(i) && !anyOk && <motion.div initial={{height:0, opacity:0}} animate={{height:'auto', opacity:1}} exit={{height:0, opacity:0}} className="overflow-hidden">
      <div className="flex flex-col gap-1.5 my-1.5">{C.altList(x.slot || x.id).filter(a => a !== x.id).map(a =>
        <button key={a} onClick={() => C.exAction(i, 'swap', a)} className="flex items-center gap-3 min-h-[56px] px-2.5 py-2 rounded-xl bg-card2 text-sm text-left">
          <img src={`img/${EX[a].mov}-1.jpg`} alt="" className="flex-none w-12 h-9 rounded-md object-cover bg-line" loading="lazy" />
          <Pn className="flex-1" title={EX[a].name} sub={EX[a].gear} /><small className="flex-none text-blue font-semibold">{a === (x.slot || x.id) ? '원래 기구' : '바꾸기'}</small></button>)}</div>
    </motion.div>}</AnimatePresence>
    {x.sets.map((t, j) => <div key={j} className="grid grid-cols-[20px_minmax(0,1fr)_minmax(0,1fr)_52px] gap-1.5 items-center mt-2">
      <button onClick={() => C.exAction(i, 'type', j)} aria-label={`${j + 1}세트 종류: ${t.type === 'w' ? '워밍업' : t.type === 'd' ? '드롭' : '일반'}, 눌러서 바꾸기`} className={cn('h-[50px] text-[13px] font-semibold rounded-md', t.type === 'w' ? 'text-gold' : t.type === 'd' ? 'text-blue' : 'text-mute')}>{t.type === 'w' ? 'W' : t.type === 'd' ? 'D' : x.sets.slice(0, j + 1).filter(q => !q.type).length}</button>
      <Stepper value={t.w} unit={e.assist ? '보조' : u} label={`${j + 1}세트 무게`} done={t.done} onStep={d => C.adjust(i, j, 'w', d)} onSet={v => C.setValue(i, j, 'w', v)} onCommit={C.commit} />
      <Stepper value={t.r} unit="회" label={`${j + 1}세트 횟수`} done={t.done} onStep={d => C.adjust(i, j, 'r', d)} onSet={v => C.setValue(i, j, 'r', v)} onCommit={C.commit} />
      <motion.button whileTap={{scale:.88}} aria-label={`${j + 1}세트 완료`} aria-pressed={t.done} onClick={() => C.toggleSet(i, j)}
        className={cn('h-[50px] rounded-[14px] grid place-items-center transition-colors', t.done ? 'bg-blue text-white' : 'bg-card2 text-[#b0b8c1]')}>
        <motion.span key={String(t.done)} initial={t.done && !C.reduceMotion ? {scale:.3, rotate:-20} : false} animate={{scale:1, rotate:0}} transition={{type:'spring', stiffness:700, damping:15}}><Icon name="check" /></motion.span>
      </motion.button>
      {!t.done && !t.type && (() => { const pv = C.prevSet(x.id, x.unit, x.sets.slice(0, j).filter(q => !q.type).length, S.cur.startedAt); return pv ? <span className="col-start-2 col-span-3 text-[12px] text-mute -mt-1">지난번 {C.wTxt(x.id, x.unit, pv.w)} × {pv.r}회{pv.rir != null ? ` · 여유 ${pv.rir >= 3 ? '3+' : pv.rir}` : ''}</span> : null; })()}
      {t.done && <div className="col-start-2 col-span-3 flex items-center gap-1" role="group" aria-label={`${j + 1}세트 여유 횟수`}>
        <span className="text-[12.5px] text-mute mr-0.5">{t.rir == null ? '몇 개 더 할 수 있었어요?' : '여유'}</span>
        {[0, 1, 2, 3].map(v => <motion.button key={v} whileTap={{scale:.9}} aria-pressed={t.rir === v} onClick={() => C.setRir(i, j, v)}
          className={cn('h-8 min-w-[40px] px-2 rounded-full text-[13px] font-semibold', t.rir === v ? 'bg-blue text-white' : t.rir == null ? 'bg-blueSoft text-blueInk' : 'bg-card2 text-mute')}>{v === 3 ? '3+' : v}</motion.button>)}</div>}
      {prs.has(t) && <motion.span initial={{opacity:0, y:-4}} animate={{opacity:1, y:0}} className="col-start-2 col-span-3 text-[13px] leading-snug text-gold font-bold">신기록!</motion.span>}
    </div>)}
    <div className="flex items-center gap-1 mt-2.5 flex-wrap">
      <button className="text-[13px] text-mute min-h-[36px] px-2" onClick={() => C.exAction(i, 'add')}>+ 세트</button>
      {x.sets.length > 1 && !x.sets[x.sets.length - 1].done && <button className="text-[13px] text-mute min-h-[36px] px-2" onClick={() => C.exAction(i, 'del')}>− 세트</button>}
      {!allOk && <button className="text-[13px] text-mute min-h-[36px] px-2" onClick={() => C.exAction(i, 'skip')}>{anyOk ? '남은 세트 건너뛰기' : '건너뛰기'}</button>}
      <span className="flex items-center gap-1 ml-auto" role="group" aria-label="어깨 통증"><span className="text-xs text-mute mr-0.5">어깨</span>
        {[0, 1, 2, 3].map(p => <button key={p} aria-pressed={x.pain === p} aria-label={`어깨 통증 ${p}`} onClick={() => C.exAction(i, 'pain', p)}
          className={cn('w-9 h-9 rounded-full text-[13px] font-semibold', x.pain === p ? (p >= 2 ? 'bg-warn text-white' : 'bg-ink text-white') : 'bg-card2')}>{p}</button>)}</span>
    </div>
    {allOk && <PumpRow x={x} i={i} />}
    {allOk && <button className="text-[13px] text-mute min-h-[36px] px-2" onClick={() => C.exAction(i, 'collapse')}>접기</button>}
  </motion.div>;
}
