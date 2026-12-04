import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence, LayoutGroup } from 'motion/react';
import { useStore } from '../App.jsx';
import * as C from '../lib/core.js';
import { EX, COURSES, S } from '../lib/core.js';
import { Button, Icon, Chips, Seg, Fold, Pn, Warn, Hint, Stepper, MemoField, cn } from '../components/ui.jsx';
import BodyMap from '../components/BodyMap.jsx';
import { VolumeCard, ProteinCard } from '../components/Cards.jsx';
import { RestPill } from '../components/FocusMode.jsx';

export default function Today() { const s = useStore(); return s.cur ? <Active /> : <Idle />; }

function Idle() {
  const s = useStore();
  if (!s.loaded) return <div className="space-y-3"><div className="skel h-[180px]" /><div className="skel h-[64px]" /><div className="skel h-[300px]" /></div>;
  const today = C.ymd(new Date()), week = C.progWeek(today), day = s.pickDay || C.nextDay(), D = C.dayOf(day), course = C.curCourse(week);
  const items = C.applyAdj(C.itemsFor(day, course), week), est = C.estMin(items, week);
  const first = items[0];
  const st = C.streak(), n = C.thisWeekCount(), g = s.settings.weeklyGoal || 3, d = s.draft;
  const lastW = week - 1, showWeek = lastW >= 1 && C.doneSessions().some(x => x.week === lastW) && s.settings.seenSummary !== lastW;
  const sore = sorePartsList(), adj = Object.entries(s.settings.volAdj || {}).filter(([, v]) => v);
  const Banner = ({icon, tone, title, sub, cta, onClick}) => <button onClick={onClick} className="card w-full !py-4 mb-3 flex items-center gap-3 text-left">
    <span className={cn('flex-none w-10 h-10 rounded-full grid place-items-center', tone)}><Icon name={icon} className="w-5 h-5" /></span>
    <span className="flex-1 min-w-0"><b className="t-b1 block">{title}</b><span className="t-cap block line-clamp-1">{sub}</span></span>
    {cta ? <span className="t-b1 !text-[15px] text-blue flex-none">{cta}</span> : <Icon name="chev" className="w-5 h-5 text-sub flex-none" />}</button>;
  return <>
    <div className="flex items-center justify-between px-1 mb-3"><span className="t-b1 text-[#4e5968]">인수의 운동 기록</span><span className="t-b2 num !font-medium">{today.slice(5).replace('-', '.')} {C.dow(today)}</span></div>

    <section className="card mb-3">
      <div className="t-cap">{week}주차 · 오늘 할 운동</div>
      <h1 className="text-[20px] leading-tight font-bold tracking-[-.04em] mt-1">{D.name}</h1>
      <div className="t-b2 mt-1">{items.length}종목 · 약 {est}분 · {course}분 코스</div>
      {first && <div className="mt-4 pt-4 border-t border-line">
        <div className="t-cap">첫 운동</div>
        <div className="t-b1 mt-1">{EX[first.id].name}</div>
        <div className="t-b2">{C.wTxt(first.id, C.unitOf(first.id), C.targetFor(first.id, week).w)} · {first._p.lo === first._p.hi ? first._p.hi : first._p.lo + '~' + first._p.hi}회</div>
      </div>}
    </section>

    {(() => { const rs = C.doneSessions().filter(x => x.report?.createdAt && x.report.createdAt > (s.settings.seenReport || '')); const lr = rs[rs.length - 1]; const wr = Object.values(s.reports || {}).filter(r => r?.createdAt && r.createdAt > (s.settings.seenReport || '') && String(r.id || '').startsWith('w')).pop();
      return lr ? <Banner icon="sparkle" tone="bg-blueSoft text-blue" title="코치 리포트가 도착했어요" sub={`${C.md(lr.date)} ${C.dayName(lr.day, lr)} · ${lr.report.headline || '다음 운동 처방 포함'}`} onClick={() => C.openSheet({mode:'session', sid:lr.id})} />
        : wr ? <Banner icon="sparkle" tone="bg-blueSoft text-blue" title={`${String(wr.id).slice(1)}주차 코치 리포트가 도착했어요`} sub={wr.headline || '이번 주 평가와 다음 주 계획'} onClick={() => C.openSheet({mode:'period', week:+String(wr.id).slice(1)})} /> : null; })()}
    {C.backupDue() && <Banner icon="share" tone="bg-warnSoft text-warn" title="기록 백업할 때예요" sub={C.backupAgeDays() == null ? '아직 백업한 적이 없어요' : `마지막 백업 ${C.backupAgeDays()}일 전`} cta="백업" onClick={() => C.exportBackup(true)} />}
    {showWeek && <Banner icon="report" tone="bg-blueSoft text-blue" title={`${lastW}주차 요약이 나왔어요`} sub="부위별 세트와 다음 주 할 일" onClick={() => { C.setSetting('seenSummary', lastW); C.openSheet({mode:'period', week:lastW}); }} />}

    <Fold title="시작 전 설정" right={`${D.name} · ${course}분`}>
        <div className="t-cap mb-2">루틴</div>
        <Seg label="루틴" value={day} onChange={C.pickDayFn} options={C.days().map(x => ({v:x.key, l:<>{x.name}{x.key === C.nextDay() && <span className="text-blue text-[12px] font-semibold ml-1">차례</span>}</>}))} />
        <div className="t-cap mt-4 mb-2">코스</div>
        <Seg label="코스" value={course} onChange={C.pickCourse} disabledFn={v => !C.courseOk(v, week)} options={COURSES.map(c => ({v:c.min, l:`${c.min}분`}))} />
        <p className="t-cap mt-2">{COURSES.map(c => C.courseOk(c.min, week) ? `${c.min}분 ${C.itemsFor(day, c.min).length}종목` : `${c.min}분은 2주차부터`).join(' · ')}</p>
        {week <= 2 && <p className="t-cap mt-1">{week === 1 ? '1주차는 2세트라 실제 시간이 더 짧아요.' : '2주차는 일부 종목만 3세트예요.'}</p>}

      <div className="t-cap mt-4 mb-2">컨디션</div>
      <Seg label="컨디션" value={d.condition} onChange={v => C.setDraft({condition:v})} options={['좋음', '보통', '피곤'].map(v => ({v, l:v}))} />
      <div className="t-cap mt-4 mb-2">오른쪽 어깨</div>
      <Seg label="오른쪽 어깨" hiFrom={2} value={d.shoulder} onChange={v => C.setDraft({shoulder:v})} options={['없음', '약간', '불편', '아픔'].map((l, v) => ({v, l}))} />
      {sore.length > 0 && <><div className="t-cap mt-4 mb-2">근육통 · 심하면 그 부위 세트를 하나 줄여요</div>
        <div className="space-y-2">{sore.map(p => <div key={p} className="grid grid-cols-[44px_minmax(0,1fr)] items-center gap-2"><span className="t-b2 !text-ink !font-medium">{p}</span>
          <Seg label={`${p} 근육통`} hiFrom={2} value={d.soreness?.[p] ?? 0} onChange={v => { S.draft.soreness = {...(S.draft.soreness || {}), [p]:v}; C.emit(); }} options={['없음', '약간', '심함'].map((l, v) => ({v, l}))} /></div>)}</div></>}
      <input className="field mt-4" maxLength={120} placeholder="메모 (선택)" value={d.memo} onChange={e => { S.draft.memo = e.target.value; C.emit(); }} aria-label="메모" />
      {d.shoulder >= 2 && <Warn>어깨가 불편한 날이에요. 프레스 무게를 낮추고, 아프면 그 동작은 건너뛰세요.</Warn>}
      <button onClick={() => C.copyForClaude('today')} className="mt-3 w-full flex items-center gap-3 min-h-[56px] px-4 rounded-[14px] bg-blueSoft text-left">
        <Icon name="sparkle" className="w-5 h-5 flex-none text-blue" /><span className="flex-1 min-w-0"><b className="t-b1 block !text-[15px] text-blueInk">Claude에게 브리핑 받기</b><span className="t-cap block !text-blueInk opacity-75">오늘 계획을 복사해 채팅에 붙여 넣어요</span></span><Icon name="copy" className="w-[18px] h-[18px] flex-none text-blue" /></button>
    </Fold>

    <Fold title="운동 순서 보기">
      <LayoutGroup><div className="row-sep">
        <AnimatePresence initial={false}>{items.map((it, k) => { const p = it._p, t = C.targetFor(it.id, week);
          return <motion.button layout key={it.id + it.tier} initial={{opacity:0, height:0}} animate={{opacity:1, height:'auto'}} exit={{opacity:0, height:0}} transition={{duration:.2}}
            onClick={() => C.openSheet({mode:'guide', id:it.id})} className="w-full grid grid-cols-[22px_minmax(0,1fr)_auto] items-center gap-3 py-3.5 text-left overflow-hidden">
            <span className="t-cap num !text-[15px]">{k + 1}</span>
            <span className="min-w-0"><b className="t-b1 block truncate">{EX[it.id].name}</b><span className="t-cap block">{p.sets}세트 × {p.lo === p.hi ? p.hi : p.lo + '~' + p.hi}회{it._adj ? ` · 세트 ${it._adj > 0 ? '+' : ''}${it._adj}` : ''}</span></span>
            <span className="t-b1 num text-right whitespace-nowrap">{C.wTxt(it.id, C.unitOf(it.id), t.w)}</span></motion.button>; })}</AnimatePresence>
      </div></LayoutGroup>
      {adj.length > 0 && <p className="t-cap !text-blue mt-2">펌핑·근육통 자동 조정: {adj.map(([p, v]) => `${p} ${v > 0 ? '+' : ''}${v}세트`).join(', ')}</p>}
      <p className="t-cap mt-3 pt-3 border-t border-line">준비운동 · 싸이클 5분 → 케이블 페이스풀 2×15</p>
    </Fold>

    <Fold title="이번 주 기록">
      <div className="flex items-center justify-between mt-4 pt-4 border-t border-line" aria-label={`이번 주 ${n}회, 목표 ${g}회`}>
        <span className="t-b2">이번 주 <b className="text-ink font-semibold ml-1">{n}/{g}회</b>{st > 0 && <span className="text-blue font-semibold ml-2">{st}주 연속</span>}</span>
        <span className="flex gap-1">{Array.from({length:Math.max(g, n)}, (_, i) => <motion.i key={i} initial={false} animate={{backgroundColor:i < n ? 'var(--blue)' : '#e5e8eb'}} className="w-5 h-[5px] rounded-full" />)}</span>
      </div>
      <div className="space-y-4"><VolumeCard compact flat /><ProteinCard flat /><div><div className="t-cap mb-2">부위별 회복</div><BodyMap compact /></div></div></Fold>
    <div className="fixed inset-x-0 z-10 px-4 pt-6 pb-2.5" style={{bottom:'calc(64px + env(safe-area-inset-bottom))', background:'linear-gradient(transparent, var(--bg) 40%)'}}>
      <Button variant="primary" size="lg" className="w-full max-w-[528px] mx-auto flex" disabled={!first} onClick={() => { C.startSession(); S.focus = true; C.emit(); }}>운동 시작하기</Button>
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
    <div className="sticky top-0 z-[5] -mx-4 -mt-4 mb-3 px-5 pt-3 pb-3 bg-card shadow-[0_1px_0_var(--line)]">
      <div className="flex items-end">
        <div><div className="t-cap">{C.dayName(cur.day, cur)} · {C.hm(cur.startedAt)} 시작</div><div className="num text-[28px] leading-none mt-1">{C.clock(Math.max(0, Math.floor((now - new Date(cur.startedAt)) / 1000)))}</div></div>
        <div className="ml-auto text-right"><div className="t-cap">완료한 종목</div><div className="num text-[28px] leading-none mt-1">{exDone}<span className="text-sub text-[18px] font-semibold">/{live.length}</span></div></div>
      </div>
      <div className="h-1.5 rounded-full bg-card2 overflow-hidden mt-3"><motion.i className="block h-full bg-blue rounded-full" animate={{width:(st.total ? st.sets / st.total * 100 : 0) + '%'}} transition={{type:'spring', stiffness:200, damping:30}} /></div>
    </div>
    <div className="flex items-center justify-between gap-3 mb-3 px-1"><span className="t-b2">{rem ? `약 ${Math.max(1, Math.round(rem / 60))}분 남음 · ${C.pad(endAt.getHours())}:${C.pad(endAt.getMinutes())} 종료 예상` : '모든 세트 완료'}</span>
      <span className="flex gap-2 flex-none"><RestPill onClick={() => { if (!S.timer.running) C.restNow(); }} /><Button size="sm" variant="blue" onClick={() => { S.focus = true; C.emit(); }}>한 세트씩 보기</Button></span></div>
    <LayoutGroup>
      {cur.exercises.map((x, i) => <ExCard key={i + x.id} x={x} i={i} isCur={nx?.x === x} prs={prs} />)}
      <motion.div layout>
        <Button variant="soft" className="w-full" onClick={() => { S.pickSave = false; C.openSheet({mode:'pick'}); }}>+ 하고 싶은 종목 추가</Button>
        <Button variant="primary" size="lg" className="w-full mt-3" onClick={C.finishSession}>{s.finishArmed ? '남은 세트는 빼고 완료할게요' : '운동 완료'}</Button>
        {s.finishArmed && <p className="t-cap text-center mt-2">완료하지 않은 세트는 기록에서 빠져요. 한 번 더 누르면 완료돼요.</p>}
        <div className="text-center"><Button variant="link" onClick={C.cancelSession}>{s.cancelArmed ? '한 번 더 누르면 이번 운동이 삭제돼요' : '이번 운동 취소'}</Button></div>
      </motion.div>
    </LayoutGroup>
  </>;
}

const Label = ({children}) => <div className="t-cap mb-1.5">{children}</div>;
export const PumpRow = ({x, i}) => <div className="mt-3"><Label>펌핑감</Label>
  <Seg label="펌핑감" value={x.pump ?? 0} onChange={v => C.exAction(i, 'pump', v)} options={[{v:1, l:'약'}, {v:2, l:'중'}, {v:3, l:'강'}]} /></div>;
function sorePartsList() { const ds = C.doneSessions(), last = ds[ds.length - 1]; if (!last) return []; const h = (Date.now() - new Date(last.endedAt || last.startedAt)) / 36e5; if (h > 96) return [];
  return [...new Set(last.exercises.filter(x => x.sets.some(C.isWork)).map(x => EX[x.id].part))].filter(p => C.VOL_PARTS.includes(p)); }
const TextBtn = ({children, onClick, tone, ...r}) => <button onClick={onClick} className={cn('t-b2 !text-[14px] min-h-[40px] px-1', tone === 'blue' ? '!text-blue font-semibold' : '')} {...r}>{children}</button>;

function ExCard({x, i, isCur, prs}) {
  const s = useStore(), e = EX[x.id], allOk = x.sets.every(t => t.done), anyOk = x.sets.some(t => t.done), u = C.uL(x.id, x.unit);
  const collapsed = allOk && !s.expanded.has(i), hit = allOk && x.sets.every(t => t.r >= x.hi), step = C.stepOf(x.id, x.unit);
  const spring = {type:'spring', stiffness:420, damping:36};
  if (x.skipped) return <motion.div layout transition={spring} className="card mb-3 !bg-card2 border border-dashed border-line">
    <div className="flex items-center gap-3"><Pn className="flex-1 opacity-70" title={e.name} sub={anyOk ? `${x.sets.filter(t => t.done).length}세트까지 하고 건너뜀` : '건너뜀'} />
      <Button size="sm" onClick={() => C.exAction(i, 'unskip')}>되돌리기</Button></div>
    <div className="mt-3"><Label>건너뛴 이유</Label><Seg label="건너뛴 이유" value={x.skipReason || ''} onChange={v => C.exAction(i, 'reason', v)} options={['기구가 별로', '어깨 불편', '시간 부족'].map(v => ({v, l:v}))} /></div>
    {!x.dropped ? <TextBtn onClick={() => C.exAction(i, 'drop')}>앞으로 루틴에서 빼기</TextBtn> : <p className="t-cap mt-2">다음부터 이 루틴에서 빠져요.</p>}
  </motion.div>;
  if (collapsed) {
    const pr = x.sets.some(t => prs.has(t));
    return <motion.div layout transition={spring} className="card mb-3 !py-4">
      <button className="w-full flex items-center gap-3 text-left" onClick={() => C.exAction(i, 'expand')} aria-label={`${e.name} 펼치기`}>
        <motion.span initial={{scale:.4}} animate={{scale:1}} transition={{type:'spring', stiffness:600, damping:18}} className="flex-none w-8 h-8 rounded-full bg-blue text-white grid place-items-center"><Icon name="check" className="w-[18px] h-[18px]" /></motion.span>
        <Pn className="flex-1" title={e.name} sub={`${C.wTxt(x.id, x.unit, x.sets[0].w)} × ${x.sets.map(t => t.r).join(', ')}회${x.pain ? ` · 어깨 ${x.pain}` : ''}`} />
        {pr && <span className="flex-none t-cap !text-gold !font-bold bg-goldSoft rounded-md px-2 py-0.5">신기록</span>}
      </button>
      {!x.pump && <PumpRow x={x} i={i} />}
    </motion.div>;
  }
  return <motion.div layout transition={spring} data-cur={isCur ? '1' : undefined} style={{scrollMarginTop:100}} className={cn('card mb-3', isCur && 'ring-2 ring-[var(--blue)]')}>
    <div className="flex justify-between gap-3 items-start">
      <button className="text-left min-w-0" onClick={() => C.openSheet({mode:'guide', id:x.id})}><h2 className="t-h2">{e.name}</h2><div className="t-cap mt-0.5">{e.gear} · 사용법 ›</div></button>
      <Button variant="soft" size="sm" className="min-w-[52px] flex-none" disabled={anyOk} onClick={() => C.exAction(i, 'unit')} aria-label={`단위 바꾸기, 지금 ${x.unit === 'pin' ? '칸' : 'kg'}`}>{x.unit === 'pin' ? '칸' : 'kg'}</Button>
    </div>
    {x.slot && x.slot !== x.id && <div className="t-cap !text-warn !font-semibold mt-1">대체 기구 · 원래 {EX[x.slot].name}</div>}
    <div className="mt-3 rounded-[14px] bg-card2 px-4 py-3">
      <div className="flex items-baseline justify-between gap-2"><span className="t-cap">오늘 목표</span><span className="t-cap">{C.rirTarget(x.id)}개 남기고 멈추기</span></div>
      <div className="t-b1 num !text-[18px] mt-0.5">{C.wTxt(x.id, x.unit, x.target.w)} × {x.lo === x.hi ? x.hi : x.lo + '~' + x.hi}회</div>
      <div className="t-cap mt-0.5">{x.target.why} · {C.prevTxt(x.id, x.unit, S.cur.startedAt)}</div>
    </div>
    <MemoField id={x.id} compact />
    {x.pain >= 2 ? <Warn>어깨 통증 {x.pain}점 · 남은 세트는 무게를 낮추거나 건너뛰세요</Warn> : hit ? <Hint>목표 달성! 다음엔 {C.wTxt(x.id, x.unit, e.assist ? Math.max(0, x.sets[0].w - step) : x.sets[0].w + step)}</Hint> : null}
    {!anyOk && <div className="flex flex-wrap gap-x-4">
      {C.COMPOUND_IDS(x.id) && !x.sets.some(t => t.type === 'w') && <TextBtn tone="blue" onClick={() => C.exAction(i, 'warmup')}>+ 워밍업 세트</TextBtn>}
      <TextBtn aria-expanded={s.openAlt.has(i)} onClick={() => C.exAction(i, 'alts')}>{s.openAlt.has(i) ? '대체 기구 닫기' : '기구가 사용 중이에요'}</TextBtn></div>}
    <AnimatePresence initial={false}>{s.openAlt.has(i) && !anyOk && <motion.div initial={{height:0, opacity:0}} animate={{height:'auto', opacity:1}} exit={{height:0, opacity:0}} className="overflow-hidden">
      <div className="row-sep mb-1">{C.altList(x.slot || x.id).filter(a => a !== x.id).map(a =>
        <button key={a} onClick={() => C.switchTo(i, a)} className="w-full flex items-center gap-3 py-2.5 text-left">
          <img src={`img/${EX[a].mov}-1.jpg`} alt="" className="flex-none w-12 h-9 rounded-lg object-cover bg-line" loading="lazy" />
          <Pn className="flex-1" title={EX[a].name} sub={EX[a].gear} /><span className="flex-none t-cap !text-blue !font-semibold">{a === (x.slot || x.id) ? '원래 기구' : '바꾸기'}</span></button>)}</div>
    </motion.div>}</AnimatePresence>
    <div className="grid grid-cols-[22px_minmax(0,1fr)_minmax(0,1fr)_50px] gap-2 mt-3 mb-1 t-cap"><span /><span className="pl-1">무게</span><span className="pl-1">횟수</span><span /></div>
    {x.sets.map((t, j) => <div key={j} className="grid grid-cols-[22px_minmax(0,1fr)_minmax(0,1fr)_50px] gap-2 items-center mb-2">
      <button onClick={() => C.exAction(i, 'type', j)} aria-label={`${j + 1}세트 종류: ${t.type === 'w' ? '워밍업' : t.type === 'd' ? '드롭' : '일반'}, 눌러서 바꾸기`} className={cn('h-[50px] num text-[15px]', t.type === 'w' ? 'text-gold' : t.type === 'd' ? 'text-blue' : 'text-sub')}>{t.type === 'w' ? 'W' : t.type === 'd' ? 'D' : x.sets.slice(0, j + 1).filter(q => !q.type).length}</button>
      <Stepper value={t.w} unit={e.assist ? '보조' : u} label={`${j + 1}세트 무게`} done={t.done} onStep={d => C.adjust(i, j, 'w', d)} onSet={v => C.setValue(i, j, 'w', v)} onCommit={C.commit} />
      <Stepper value={t.r} unit="회" label={`${j + 1}세트 횟수`} done={t.done} onStep={d => C.adjust(i, j, 'r', d)} onSet={v => C.setValue(i, j, 'r', v)} onCommit={C.commit} />
      <motion.button whileTap={{scale:.88}} aria-label={`${j + 1}세트 완료`} aria-pressed={t.done} onClick={() => C.toggleSet(i, j)}
        className={cn('h-[50px] rounded-[14px] grid place-items-center transition-colors', t.done ? 'bg-blue text-white' : 'bg-card2 text-[#b0b8c1]')}>
        <motion.span key={String(t.done)} initial={t.done && !C.reduceMotion ? {scale:.3, rotate:-20} : false} animate={{scale:1, rotate:0}} transition={{type:'spring', stiffness:700, damping:15}}><Icon name="check" /></motion.span>
      </motion.button>
      {!t.done && !t.type && (() => { const pv = C.prevSet(x.id, x.unit, x.sets.slice(0, j).filter(q => !q.type).length, S.cur.startedAt); return pv ? <span className="col-start-2 col-span-3 t-cap -mt-1">지난번 {C.wTxt(x.id, x.unit, pv.w)} × {pv.r}회{pv.rir != null ? ` · ${pv.rir >= 3 ? '3개 넘게' : pv.rir + '개'} 남김` : ''}</span> : null; })()}
      {t.done && <div className="col-start-2 col-span-3"><div className="t-cap mb-1">{prs.has(t) ? <b className="text-gold">신기록! </b> : null}몇 개 더 할 수 있었어요?</div>
        <Seg label={`${j + 1}세트 남긴 횟수`} value={t.rir ?? -1} onChange={v => C.setRir(i, j, v)} options={[0, 1, 2, 3].map(v => ({v, l:v === 3 ? '3+' : String(v)}))} /></div>}
    </div>)}
    <div className="flex items-center gap-4 mt-1">
      <TextBtn onClick={() => C.exAction(i, 'add')}>+ 세트</TextBtn>
      {x.sets.length > 1 && !x.sets[x.sets.length - 1].done && <TextBtn onClick={() => C.exAction(i, 'del')}>− 세트</TextBtn>}
      {!allOk && <TextBtn onClick={() => C.exAction(i, 'skip')}>{anyOk ? '남은 세트 건너뛰기' : '건너뛰기'}</TextBtn>}
    </div>
    <div className="mt-2"><Label>오른쪽 어깨 통증</Label><Seg label="어깨 통증" hiFrom={2} value={x.pain ?? -1} onChange={v => C.exAction(i, 'pain', v)} options={['0 없음', '1', '2', '3 아픔'].map((l, v) => ({v, l}))} /></div>
    {allOk && <PumpRow x={x} i={i} />}
    {allOk && <div className="text-center mt-2"><TextBtn onClick={() => C.exAction(i, 'collapse')}>접기</TextBtn></div>}
  </motion.div>;
}
