import React from 'react';
import { Drawer } from 'vaul';
import { motion, AnimatePresence } from 'motion/react';
import { useStore } from '../App.jsx';
import * as C from '../lib/core.js';
import { EX, MOV, COURSES, S, DEFAULT_ROUTINE } from '../lib/core.js';
import { Button, Icon, Pn, Warn, Hint, Note, Switch, MemoField, Fold, cn } from '../components/ui.jsx';
import Summary from '../components/Summary.jsx';

const LOCKED = ['edit', 'routine', 'onb'];
export default function SheetHost() {
  const s = useStore(), sh = s.sheet, open = !!sh, locked = sh && LOCKED.includes(sh.mode);
  const body = !sh ? null : sh.mode === 'session' ? <SessionSheet /> : sh.mode === 'period' ? <PeriodSheet /> : sh.mode === 'guide' ? <GuideSheet /> : sh.mode === 'edit' ? <EditSheet /> : sh.mode === 'routine' ? <RoutineSheet /> : sh.mode === 'onb' ? <Onboarding /> : sh.mode === 'pick' ? <PickSheet /> : sh.mode === 'text' ? <TextSheet /> : sh.mode === 'alt' ? <AltSheet /> : null;
  return <Drawer.Root open={open} dismissible={!locked} onOpenChange={o => { if (!o) C.closeSheet(); }}>
    <Drawer.Portal>
      <Drawer.Overlay className="fixed inset-0 z-40 bg-black/55" />
      <Drawer.Content aria-describedby={undefined} className="fixed inset-x-0 bottom-0 z-50 mx-auto max-w-[560px] max-h-[92vh] flex flex-col rounded-t-[22px] bg-bg outline-none">
        <div className="mx-auto mt-2.5 mb-1 h-1 w-10 flex-none rounded-full bg-line" aria-hidden="true" />
        <div className="overflow-y-auto overscroll-contain px-4 pb-[calc(24px+env(safe-area-inset-bottom))]" data-vaul-no-drag={locked ? '' : undefined}>{body}</div>
      </Drawer.Content>
    </Drawer.Portal>
  </Drawer.Root>;
}

const Top = ({title, sub, btn = '닫기', onClick = C.closeSheet}) => <div className="flex justify-between items-start gap-3 mb-4 pt-1 px-1">
  <div className="min-w-0"><Drawer.Title className="t-h1">{title}</Drawer.Title>{sub && <div className="t-cap mt-1">{sub}</div>}</div><Button variant="soft" size="sm" className="flex-none mt-0.5" onClick={onClick}>{btn}</Button></div>;
const VL = {up:'늘고 있음', flat:'정체', down:'후퇴', new:'첫 기록'};
const VC = {up:'text-good bg-goodSoft', flat:'text-mute bg-card2', down:'text-warn bg-warnSoft', new:'text-blueInk bg-blueSoft'};
const H3 = ({children}) => <h3 className="t-cap mt-5 mb-1.5">{children}</h3>;

function SessionSheet() {
  const s = useStore(), x = s.sessions.find(o => o.id === s.sheet.sid);
  if (!x) return <Top title="기록이 없어요" />;
  const st = C.stats(x), r = x.report, prs = C.prsIn(x);
  const ups = x.exercises.map(e => { const P = C.lastRecs(e.id, e.unit, 1, x.startedAt)[0]; if (!P) return null; const now = C.mainSets(e.sets), was = C.mainSets(P.x.sets); if (!now.length || !was.length) return null;
    const bn = now.reduce((b, t) => !b || C.better(e.id, t, b) ? t : b, null), bw = was.reduce((b, t) => !b || C.better(e.id, t, b) ? t : b, null);
    return {e, v:C.better(e.id, bn, bw) ? 'up' : C.better(e.id, bw, bn) ? 'down' : 'flat', bn, bw}; }).filter(Boolean);
  return <>
    <Top title={s.sheet.fresh ? '수고하셨어요!' : C.dayName(x.day, x)} sub={`${C.md(x.date)} ${C.dow(x.date)}요일 · ${x.week}주차 · ${C.dayName(x.day, x)}${x.course ? ` · ${x.course}분 코스` : ''}`} />
    <Summary s={x} />
    {r && <ReportCard r={r} stale={!!(x.editedAt && r.createdAt && x.editedAt > r.createdAt)} />}
    {ups.length > 0 && <section className="card mb-3"><h2 className="t-h2 mb-1">지난번과 비교</h2><div className="row-sep">{ups.map(({e, v, bn, bw}) => <div key={e.id} className="flex items-center gap-3 py-2.5">
      <span className={cn('flex-none text-[12px] font-bold rounded-md px-2 py-0.5', VC[v])}>{VL[v]}</span><Pn className="flex-1" title={EX[e.id].name} sub={`${C.wTxt(e.id, e.unit, bw.w)}×${bw.r} → ${C.wTxt(e.id, e.unit, bn.w)}×${bn.r}`} /></div>)}</div></section>}
    <section className="card mb-3">
      <div className="t-b2">평균 휴식 {st.avgRest != null ? st.avgRest + '초' : '-'}{st.overRest > 0 ? ` · 권장보다 1분 넘게 쉰 세트 ${st.overRest}개` : ''}{x.skipped?.length ? ` · 건너뛴 종목 ${x.skipped.map(o => EX[o.id]?.name).join(', ')}` : ''}</div>
      <button onClick={() => C.copyForClaude('session', x.id)} className="mt-3 w-full flex items-center gap-2.5 min-h-[52px] px-3.5 rounded-[12px] bg-blueSoft text-blueInk text-left">
        <Icon name="sparkle" className="w-5 h-5 flex-none" /><span className="flex-1 t-b1 !text-[15px] text-blueInk">Claude에게 코칭 받기<small className="block t-cap !text-blueInk opacity-75 !font-normal">오늘 기록과 이전 기록을 복사해요 → 채팅에 붙여 넣기</small></span><Icon name="copy" className="w-[18px] h-[18px] flex-none" /></button>
    </section>
    {C.sameDayOthers(x).length > 0 && <section className="card mb-3"><h2 className="t-h2">같은 날 기록이 더 있어요</h2><p className="t-cap mt-1">합치면 이 기록 하나로 정리돼요. 무게·횟수가 똑같은 종목은 한 번만 남아요.</p>
      <div className="row-sep mt-2">{C.sameDayOthers(x).map(o => <div key={o.id} className="flex items-center gap-3 py-2.5"><Pn className="flex-1" title={`${C.hm(o.startedAt)} · ${o.exercises.map(e => EX[e.id]?.name).filter(Boolean).join(', ')}`} sub={`${o.exercises.length}종목${o.manual ? ' · 직접 추가' : ''}`} />
        <Button size="sm" variant="blue" onClick={() => C.mergeInto(x.id, o.id)}>합치기</Button></div>)}</div></section>}
    <section className="card mb-3"><div className="flex items-center justify-between mb-1"><h2 className="t-h2">세트 기록</h2><Button size="sm" variant="soft" onClick={() => C.openEdit(x)}>수정</Button></div>
      <div className="row-sep">{x.exercises.map((e, i) => <div key={i} className="flex justify-between items-center gap-3 py-2.5"><Pn title={EX[e.id].name} sub={`${EX[e.id].gear}${e.pain != null ? ` · 어깨 ${e.pain}` : ''}${e.pump ? ` · 펌핑 ${['', '약', '중', '강'][e.pump]}` : ''}`} />
        <span className="flex flex-col items-end num text-[15px] whitespace-nowrap">{e.sets.map((t, j) => <span key={j} className={prs.has(t) ? 'text-gold' : ''}>{t.type === 'w' ? <small className="text-mute mr-1">W</small> : null}{t.w}{C.uL(e.id, e.unit)}×{t.r}{t.rir != null ? <small className="text-mute ml-1">{t.rir >= 3 ? '3+' : t.rir}남김</small> : null}</span>)}</span></div>)}</div></section>
    <div className="text-center"><Button variant="link" onClick={() => C.deleteSession(x)}>{s.delArmed === x.id ? '한 번 더 누르면 삭제돼요' : '이 기록 삭제'}</Button></div>
  </>;
}

/* 코치 리포트 카드: 밤마다 Claude가 저장소에 써 넣은 리포트(session.report)를 보여 줌
   형식: {by, createdAt, headline, growth:[{id, verdict, detail}], next:[{id, w, reps, sets, rir, note}], week, shoulder:[], rest:[], questions:[], evidence} */
const arr = v => Array.isArray(v) ? v : v ? [v] : [];
function ReportCard({r, stale, title = '코치 리포트'}) {
  React.useEffect(() => { if (r.createdAt && (!C.S.settings.seenReport || C.S.settings.seenReport < r.createdAt)) C.setSetting('seenReport', r.createdAt); }, [r.createdAt]);
  const when = r.createdAt ? `${C.md(C.ymd(new Date(r.createdAt)))} ${C.hm(r.createdAt)}` : '';
  return <section className="card mb-3">
    <div className="flex items-center gap-2"><span className="w-7 h-7 rounded-full bg-blueSoft text-blue grid place-items-center flex-none"><Icon name="sparkle" className="w-4 h-4" /></span><h2 className="t-h2 flex-1">{title}</h2><span className="t-cap">{r.by === 'claude' ? 'Claude' : 'AI'}{when && ' · ' + when}</span></div>
    {r.headline && <p className="t-b1 mt-3">{r.headline}</p>}
    {stale && <p className="t-cap !text-warn mt-1">리포트 이후 기록을 고쳤어요. 처방은 다음 리포트에서 다시 계산돼요.</p>}
    {arr(r.growth).length > 0 && <div className="mt-3 space-y-1.5">{arr(r.growth).map((g, k) => <div key={k} className="flex items-start gap-2"><span className={cn('flex-none text-[12px] font-bold rounded-md px-2 py-0.5 mt-0.5', VC[g.verdict] || VC.flat)}>{VL[g.verdict] || '기록'}</span><span className="t-b2 !text-ink"><b className="font-semibold">{EX[g.id]?.name || g.id}</b> · {g.detail}</span></div>)}</div>}
    {arr(r.next).length > 0 && <><div className="t-cap mt-4 mb-1">다음 운동 처방</div><div className="row-sep">{arr(r.next).map((n, k) => <div key={k} className="py-2.5">
      <div className="flex items-baseline justify-between gap-3"><b className="t-b1 truncate">{EX[n.id]?.name || n.id}</b><span className="t-b1 num whitespace-nowrap">{n.w != null ? C.wTxt(n.id, C.unitOf(n.id), n.w) : '-'} × {n.reps}{n.sets ? ` × ${n.sets}세트` : ''}</span></div>
      <div className="t-cap mt-0.5">{n.rir != null ? `${n.rir}개 남기고 멈추기` : ''}{n.rir != null && n.note ? ' · ' : ''}{n.note || ''}</div></div>)}</div></>}
    {r.week && <><div className="t-cap mt-4 mb-1">이번 주에 채울 것</div><p className="t-b2 !text-ink">{r.week}</p></>}
    {(arr(r.shoulder).length > 0 || arr(r.rest).length > 0) && <><div className="t-cap mt-4 mb-1">어깨·휴식</div><ul className="space-y-1">{[...arr(r.shoulder), ...arr(r.rest)].map((t, k) => <li key={k} className="t-b2 !text-ink flex gap-2"><span className="text-sub">•</span><span>{t}</span></li>)}</ul></>}
    {r.coachNote && <p className="t-b2 mt-3">{r.coachNote}</p>}
    {arr(r.questions).length > 0 && <div className="mt-4 rounded-[12px] bg-warnSoft px-3 py-2.5"><div className="text-[13px] font-semibold text-warn mb-1">확인해 주세요</div>{arr(r.questions).map((q, k) => <p key={k} className="text-[14px] text-warn leading-snug">{q}</p>)}</div>}
    {r.evidence && <p className="t-cap mt-3">근거 · {r.evidence}</p>}
  </section>;
}

function PeriodSheet() {
  const s = useStore(), week = s.sheet.week, w = C.weekSummary(week);
  if (!w) return <Top title={`${week}주차 요약`} sub="아직 이 주의 운동 기록이 없어요" />;
  const K = ({v, l}) => <div className="rounded-[14px] bg-card px-3 py-2.5"><div className="num text-[22px] leading-tight">{v}</div><div className="t-cap">{l}</div></div>;
  return <>
    <Top title={`${week}주차 요약`} sub={`${C.md(w.from)} ~ ${C.md(w.to)} · 기록으로 자동 계산`} />
    <div className="grid grid-cols-4 gap-2 mb-3"><K v={`${w.count}/${w.goal}`} l="운동 횟수" /><K v={w.minutes} l="분" /><K v={w.sets} l="세트" /><K v={w.prs.length} l="신기록" /></div>
    {s.reports['w' + week] && <ReportCard r={s.reports['w' + week]} title={`${week}주차 코치 리포트`} />}
    <section className="card mb-3"><h2 className="t-h2 mb-2">이번 주 체크</h2><div className="space-y-2">{w.notes.map((n, i) => <Note key={i} tone={n.tone}>{n.text}</Note>)}</div></section>
    <section className="card mb-3"><h2 className="t-h2 mb-1.5">부위별 세트</h2><div className="space-y-1.5">{C.VOL_PARTS.map(p => { const t = C.volTarget(p, week), n = w.parts[p];
      return <div key={p} className="grid grid-cols-[34px_minmax(0,1fr)_58px] items-center gap-2 text-[14px] font-medium"><span className="font-semibold">{p}</span>
        <div className="h-2.5 rounded-full bg-card2 overflow-hidden"><motion.i initial={{width:0}} animate={{width:Math.min(100, n / t * 100) + '%'}} className={cn('block h-full rounded-full', n >= t ? 'bg-good' : 'bg-blue')} /></div>
        <span className="num text-[15px] text-right">{n}<span className="text-sub">/{t}</span></span></div>; })}</div></section>
    <section className="card mb-3"><h2 className="t-h2 mb-1">운동별 변화</h2><p className="t-cap">이번 주 최고 세트 vs 그 전 마지막 기록</p><div className="row-sep mt-1">{w.progress.map(o => <div key={o.id} className="flex items-center gap-3 py-2.5">
      <span className={cn('flex-none text-[12px] font-bold rounded-md px-2 py-0.5', VC[o.verdict])}>{VL[o.verdict]}</span>
      <Pn className="flex-1" title={EX[o.id].name} sub={`${o.was ? `${C.wTxt(o.id, o.unit, o.was.w)}×${o.was.r} → ` : ''}${C.wTxt(o.id, o.unit, o.now.w)}×${o.now.r}`} /></div>)}</div></section>
    <div className="grid grid-cols-2 gap-2 mb-3"><K v={w.avgRir != null ? w.avgRir + '개' : '-'} l="세트마다 평균 남긴 횟수" /><K v={w.protAvg != null ? w.protAvg + 'g' : '-'} l={`단백질 평균 (${w.protDays}일 기록)`} /></div>
    <button onClick={() => C.copyForClaude('week', week)} className="w-full flex items-center gap-2.5 min-h-[52px] px-3.5 rounded-[12px] bg-blueSoft text-blueInk text-left mb-3">
      <Icon name="sparkle" className="w-5 h-5 flex-none" /><span className="flex-1 t-b1 !text-[15px] text-blueInk">Claude에게 주간 코칭 받기<small className="block t-cap !text-blueInk opacity-75 !font-normal">{week >= 4 ? '분할 루틴 전환 판단까지 요청해요' : '이번 주 기록 전체를 복사해요'}</small></span><Icon name="copy" className="w-[18px] h-[18px] flex-none" /></button>
  </>;
}

function AltSheet() {
  const s = useStore(), i = s.sheet.i, x = s.cur?.exercises[i];
  if (!x) return <Top title="운동 중에만 바꿀 수 있어요" />;
  const done = x.sets.filter(t => t.done).length, left = x.sets.length - done;
  const list = C.altList(x.slot || x.id).filter(a => a !== x.id);
  return <>
    <Top title="대체 기구로 하기" sub={done ? `${EX[x.id].name} ${done}세트 완료 · 남은 ${left}세트를 고른 기구로 이어서 해요` : `${EX[x.id].name} 대신 할 기구를 골라요`} />
    <section className="card !py-1 mb-3"><div className="row-sep">{list.map(a => { const t = C.targetFor(a, s.cur.week);
      return <button key={a} onClick={() => { C.switchTo(i, a); C.closeSheet(); }} className="w-full flex items-center gap-3 py-3 text-left">
        <img src={`img/${EX[a].mov}-1.jpg`} alt="" className="flex-none w-14 h-10 rounded-lg object-cover bg-line" loading="lazy" />
        <Pn className="flex-1" title={EX[a].name} sub={`${EX[a].gear}${a === (x.slot || x.id) ? ' · 원래 기구' : ''}`} />
        <span className="flex-none t-b1 num !text-[15px]">{C.wTxt(a, C.unitOf(a), t.w)}</span></button>; })}</div></section>
    {!list.length && <p className="t-b2 text-center">이 종목은 등록된 대체 기구가 없어요.</p>}
  </>;
}

function TextSheet() {
  const s = useStore();
  return <><Top title="복사할 내용" sub="자동 복사가 막혀 있어요. 길게 눌러 전체 선택 후 복사해 주세요." />
    <textarea readOnly className="field !min-h-[50vh] text-[15px] font-mono" value={s.sheet.text} onFocus={e => e.target.select()} /></>;
}

function GuideSheet() {
  const [zoom, setZoom] = React.useState(false);
  const s = useStore(), id = s.sheet.id, e = EX[id], m = MOV[e.mov] || {steps:[], caution:''}, main = e.base || id, alts = C.altList(main).filter(a => a !== id);
  React.useEffect(() => setZoom(false), [id]);
  const q = encodeURIComponent(`${e.gear.replace(/\(.*?\)/g, '').trim()} ${e.name} 사용법`);
  return <>
    {s.sheet.from && EX[s.sheet.from] && <button onClick={() => C.openSheet({mode:'guide', id:s.sheet.from})} className="flex items-center gap-1 text-[14px] text-blue font-semibold min-h-[40px] -mb-1"><Icon name="left" className="w-4 h-4" />{EX[s.sheet.from].name}({EX[s.sheet.from].gear.split(' ')[0]})로 돌아가기</button>}
    <div className="flex items-start gap-3 mb-4 pt-1 px-1">
      <div className="min-w-0 flex-1"><Drawer.Title className="t-h1">{e.name}</Drawer.Title><div className="t-cap mt-1">{e.gear}</div></div>
      <button onClick={() => setZoom(true)} aria-label="동작 사진 크게 보기" className="relative flex-none w-[64px] h-[48px] rounded-[12px] overflow-hidden bg-line mt-0.5">
        <img src={`img/${e.mov}-1.jpg`} alt="" className="w-full h-full object-cover" />
        <span className="absolute right-1 bottom-1 w-[18px] h-[18px] rounded-full bg-black/55 text-white grid place-items-center"><Icon name="zoom" className="w-[11px] h-[11px]" stroke={2.6} /></span></button>
      <Button variant="soft" size="sm" className="flex-none mt-0.5" onClick={C.closeSheet}>닫기</Button>
    </div>
    <AnimatePresence>{zoom && <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onClick={() => setZoom(false)} role="dialog" aria-label={`${e.name} 동작 사진`}
      className="absolute inset-0 z-50 bg-black/90 rounded-t-[22px] flex flex-col items-center justify-center px-4">
      <motion.div initial={{scale:.85}} animate={{scale:1}} exit={{scale:.9}} transition={{type:'spring', stiffness:400, damping:32}} className="anim-img relative w-full aspect-[4/3] rounded-2xl overflow-hidden bg-black">
        <img className="absolute inset-0 w-full h-full object-cover" src={`img/${e.mov}-0.jpg`} alt={`${e.name} 시작 자세`} />
        <img className="b absolute inset-0 w-full h-full object-cover" src={`img/${e.mov}-1.jpg`} alt={`${e.name} 끝 자세`} />
        <span className="lab la absolute left-2.5 bottom-2.5 bg-black/65 text-white text-[13px] font-semibold rounded-lg px-2.5 py-0.5">시작 자세</span>
        <span className="lab lb absolute left-2.5 bottom-2.5 bg-black/65 text-white text-[13px] font-semibold rounded-lg px-2.5 py-0.5">끝 자세</span>
      </motion.div>
      <p className="text-white/70 text-[13px] mt-3 text-center">예시 사진이라 헬스장 기구와 조금 다를 수 있어요 · 아무 곳이나 누르면 닫혀요</p>
    </motion.div>}</AnimatePresence>
    <section className="card mb-3"><h2 className="t-h2">이렇게 하세요</h2><ol className="list-decimal pl-5 text-[15px] leading-relaxed space-y-1.5 mt-2">{m.steps.map((t, i) => <li key={i}>{t}</li>)}</ol>{m.caution && <Warn>{m.caution}</Warn>}
      {STRETCH_SAFE.has(e.mov) ? <Hint>늘어나는 구간(근육이 길어지는 쪽)은 2~3초 천천히, 가장 늘어난 지점에서 반동 없이 바로 올라와요. 긴 근육 길이에서의 훈련이 근비대에 유리하다는 연구(Wolf 2023)가 근거예요.</Hint> : STRETCH_NO.has(e.mov) ? <p className="t-b2">어깨 보호를 위해 이 동작은 깊게 늘리지 않아요. 편한 범위까지만.</p> : null}
      <p className="t-b2">{e.lo === e.hi ? e.hi : e.lo + '~' + e.hi}회 · {C.rirTarget(id)}개 남기고 멈추기</p><p className="t-b2"> · 휴식 {e.rest}초 · 무게 간격 {e.step}kg</p></section>
    <section className="card mb-3"><h2 className="t-h2">내 기구 세팅</h2><MemoField id={id} />
      <div className="t-b2 mt-3 mb-1">무게 간격 (이 기구 한 칸)</div>
      <div className="flex gap-1.5 flex-wrap">{[1.25, 2.5, 5, 10].map(v => <button key={v} aria-pressed={C.stepOf(id, 'kg') === v} className="chip red" onClick={() => C.setStep(id, v)}>{v}kg</button>)}</div>
      <p className="t-cap mt-1.5">추천 무게와 +/− 버튼이 이 간격을 따라요.</p></section>
    <a className="flex items-center justify-center gap-2 min-h-[48px] mb-3 rounded-xl border text-blue no-underline font-medium" style={{borderColor:'color-mix(in srgb, var(--blue) 45%, transparent)'}} href={`https://www.youtube.com/results?search_query=${q}`} target="_blank" rel="noopener"><Icon name="play" className="w-4 h-4" />유튜브에서 사용법 영상 보기</a>
    {alts.length > 0 && <section className="card mb-3"><h2 className="t-h2 mb-1">이 기구가 사용 중이면</h2><div className="row-sep">{alts.map(a => <button key={a} onClick={() => { C.openSheet({mode:'guide', id:a, from:id}); document.querySelector('[data-vaul-drawer] .overflow-y-auto')?.scrollTo(0, 0); }} className="w-full flex items-center gap-3 py-2.5 min-h-[60px] text-left">
      <img src={`img/${EX[a].mov}-1.jpg`} alt="" className="flex-none w-14 h-[42px] rounded-lg object-cover bg-card2" loading="lazy" />
      <Pn className="flex-1" title={EX[a].name} sub={`${EX[a].gear}${a === main ? ' · 원래 기구' : ''}`} /><Icon name="chev" className="w-5 h-5 text-mute flex-none" /></button>)}</div><p className="t-b2 mt-1">운동 중엔 카드의 "기구가 사용 중이에요"를 눌러 바로 바꿀 수 있어요.</p></section>}
    <p className="t-b2">사진 출처: free-exercise-db (퍼블릭 도메인 오픈소스)</p>
  </>;
}

const STRETCH_SAFE = new Set(['legpress', 'pulldown', 'highrow', 'legcurl', 'legext', 'hack', 'chin', 'row', 'seatedrow', 'tbar', 'curl', 'cablecurl', 'tri', 'pushdown', 'latcable', 'latdb', 'abcrunch', 'cablecrunch']);
const STRETCH_NO = new Set(['chestpress', 'incline', 'fly', 'crossover']);

const MOV_NAME = {shoulderpress:'숄더 프레스', chestpress:'체스트 프레스', incline:'인클라인 프레스', fly:'펙덱 플라이', crossover:'케이블 크로스오버', pulldown:'랫풀다운', highrow:'하이로우', chin:'어시스트 친업', row:'머신 로우', seatedrow:'시티드 로우', tbar:'티바로우', legpress:'레그프레스', hack:'핵·브이 스쿼트', legcurl:'레그컬', legext:'레그 익스텐션', latcable:'레터럴 레이즈 (케이블)', latdb:'레터럴 레이즈 (덤벨)', reardelt:'리어델트 (머신)', cablerear:'리어델트 (케이블)', facepull:'페이스풀', abcrunch:'업도미널 (머신)', cablecrunch:'케이블 크런치', curl:'바이셉 컬 (머신)', cablecurl:'케이블 컬', tri:'트라이셉스 (머신)', pushdown:'케이블 푸시다운'};
const PART_ORDER = ['가슴', '등', '어깨', '하체', '팔', '코어'];
function PickSheet() {
  const s = useStore(), [part, setPart] = React.useState(null), [mov, setMov] = React.useState(null);
  if (!s.cur) return <Top title="운동 중에만 추가할 수 있어요" />;
  const have = new Set(s.cur.exercises.map(x => x.id)), v = C.weekVolume(), week = C.progWeek(C.ymd(new Date()));
  const byPart = {}; Object.entries(EX).forEach(([id, e]) => { ((byPart[e.part] = byPart[e.part] || {})[e.mov] = byPart[e.part][e.mov] || []).push([id, e]); });
  const acc = {initial:{height:0, opacity:0}, animate:{height:'auto', opacity:1}, exit:{height:0, opacity:0}, transition:{type:'spring', stiffness:420, damping:38}};
  return <>
    <Top title="종목 추가" sub="부위 → 기구 종류 → 회사 순서로 골라요" />
    <div className="card mb-3 !py-2.5 flex items-center justify-between gap-3"><span className="flex flex-col"><b className="t-b1">루틴에도 저장</b><small className="t-cap">다음부터 {C.dayName(s.cur.day, s.cur)}에 계속 나와요</small></span><Switch checked={s.pickSave} label="루틴에도 저장" onChange={x => { S.pickSave = x; C.emit(); }} /></div>
    <div className="grid grid-cols-3 gap-2 mb-3">{PART_ORDER.filter(p => byPart[p]).map(p => { const on = part === p, t = C.VOL_PARTS.includes(p) ? C.volTarget(p, week) : null;
      return <motion.button key={p} whileTap={{scale:.96}} aria-expanded={on} onClick={() => { setPart(on ? null : p); setMov(null); }}
        className={cn('flex flex-col items-center justify-center gap-0.5 min-h-[72px] rounded-[14px] border bg-card transition-colors', on ? 'border-blue bg-blueSoft' : 'border-line')}>
        <b className={cn('t-b1', on && 'text-blueInk')}>{p}</b><small className={cn('text-[12px] font-medium', t != null && v[p] >= t ? 'text-good' : 'text-mute')}>{t != null ? `이번 주 ${v[p]}/${t}` : `${Object.keys(byPart[p]).length}종류`}</small></motion.button>; })}</div>
    <AnimatePresence initial={false} mode="wait">{part && <motion.section key={part} {...acc} className="overflow-hidden">
      <div className="card mb-3 !p-2">{Object.entries(byPart[part]).map(([m, list]) => { const on = mov === m, n = list.filter(([id]) => !have.has(id)).length;
        return <div key={m} className="border-b border-line last:border-0">
          <button aria-expanded={on} onClick={() => setMov(on ? null : m)} className="w-full flex items-center gap-3 p-2 min-h-[64px] text-left">
            <img src={`img/${m}-1.jpg`} alt="" className="flex-none w-14 h-[42px] rounded-lg object-cover bg-card2" loading="lazy" />
            <Pn className="flex-1" title={MOV_NAME[m] || list[0][1].name} sub={`${list.length}개 기구${n < list.length ? ` · 오늘 ${list.length - n}개 포함` : ''}`} />
            <motion.span animate={{rotate:on ? 90 : 0}} className="text-mute"><Icon name="chev" className="w-5 h-5" /></motion.span></button>
          <AnimatePresence initial={false}>{on && <motion.div {...acc} className="overflow-hidden">
            <div className="px-2 pb-2 flex flex-col gap-1.5">{list.map(([id, e]) => <motion.button key={id} whileTap={{scale:.98}} disabled={have.has(id)} onClick={() => C.addExercise(id, s.pickSave)}
              className="flex items-center justify-between gap-2 min-h-[52px] px-3 py-2 rounded-xl bg-card2 text-left">
              <Pn title={e.gear} sub={e.name} /><span className="flex-none text-[14px] font-semibold text-blue">{have.has(id) ? '오늘 포함' : '추가'}</span></motion.button>)}</div>
          </motion.div>}</AnimatePresence>
        </div>; })}</div>
    </motion.section>}</AnimatePresence>
    {!part && <p className="t-b2 text-center">부위를 누르면 기구가 펼쳐져요.</p>}
  </>;
}

const exGroups = () => { const g = {}; Object.entries(EX).forEach(([id, e]) => (g[e.part] = g[e.part] || []).push([id, e])); return g; };
const ExSelect = ({onPick, label}) => <select className="field" value="" aria-label={label} onChange={e => e.target.value && onPick(e.target.value)}>
  <option value="">{label}…</option>{Object.entries(exGroups()).map(([p, list]) => <optgroup key={p} label={p}>{list.map(([id, e]) => <option key={id} value={id}>{e.name} · {e.gear}</option>)}</optgroup>)}</select>;

function EditSheet() {
  const s = useStore(), E = s.edit; if (!E) return null;
  const b = E.buf, f = E.form, set = (k, v) => { f[k] = v; C.emit(); };
  const cancel = () => { if (E.isNew) return C.closeSheet(); S.edit = null; S.sheet = {mode:'session', sid:b.id}; C.emit(); };
  const In = ({x, t, k}) => <label className="flex items-baseline gap-1 h-[46px] rounded-xl bg-card2 border border-line px-3">
    <input defaultValue={t[k]} inputMode={k === 'w' ? 'decimal' : 'numeric'} aria-label={k === 'w' ? '무게' : '횟수'} className="w-full h-full bg-transparent num text-[22px] outline-none"
      onChange={ev => { const v = parseFloat(ev.target.value); t[k] = isNaN(v) ? t[k] : v; }} /><small className="t-cap">{k === 'w' ? C.uL(x.id, x.unit) : '회'}</small></label>;
  return <>
    <Top title={E.isNew ? '지난 운동 추가' : '기록 수정'} btn="취소" onClick={cancel} />
    <section className="card mb-3 grid grid-cols-2 gap-x-2.5">
      <label className="t-b2">날짜<input className="field mt-1" type="date" max={C.ymd(new Date())} value={f.date} onChange={e => set('date', e.target.value)} /></label>
      <label className="t-b2">루틴<select className="field mt-1" value={f.day} onChange={e => set('day', e.target.value)}>{C.days().map(d => <option key={d.key} value={d.key}>{d.name}</option>)}{!C.dayOf(b.day) && <option value={b.day}>{C.dayName(b.day, b)}</option>}</select></label>
      <label className="t-b2 mt-2">시작<input className="field mt-1" type="time" value={f.start} onChange={e => set('start', e.target.value)} /></label>
      <label className="t-b2 mt-2">종료<input className="field mt-1" type="time" value={f.end} onChange={e => set('end', e.target.value)} /></label>
    </section>
    <AnimatePresence initial={false}>{b.exercises.map((x, i) => <motion.section layout key={x.id + i} initial={{opacity:0, y:8}} animate={{opacity:1, y:0}} exit={{opacity:0, height:0}} className="card mb-3">
      <div className="flex items-center justify-between gap-2.5 mb-1"><Pn title={EX[x.id].name} sub={`${EX[x.id].gear} · ${x.unit === 'pin' ? '칸' : 'kg'}`} /><Button size="sm" onClick={() => { b.exercises.splice(i, 1); C.emit(); }}>종목 빼기</Button></div>
      {x.sets.map((t, j) => <div key={j + '-' + x.sets.length} className="grid grid-cols-[18px_minmax(0,1fr)_minmax(0,1fr)_40px] gap-1.5 items-center mt-2"><span className="t-b2 text-center">{j + 1}</span><In x={x} t={t} k="w" /><In x={x} t={t} k="r" />
        <Button size="icon" aria-label={`${j + 1}세트 지우기`} onClick={() => { x.sets.splice(j, 1); C.emit(); }}><Icon name="x" className="w-4 h-4" /></Button></div>)}
      <div className="flex items-center gap-1 mt-2.5 flex-wrap"><button className="t-b2 min-h-[36px] px-2" onClick={() => { const l = x.sets[x.sets.length - 1] || {w:EX[x.id].start, r:x.hi}; x.sets.push({w:l.w, r:l.r, done:true, doneAt:null, gapSec:null, tip:null}); C.emit(); }}>+ 세트</button>
        <span className="flex items-center gap-1 ml-auto"><span className="t-cap mr-0.5">어깨</span>{[0, 1, 2, 3].map(p => <button key={p} aria-pressed={x.pain === p} onClick={() => { x.pain = x.pain === p ? null : p; C.emit(); }} className={cn('w-9 h-9 rounded-full border text-[15px] font-semibold', x.pain === p ? (p >= 2 ? 'bg-warn border-warn text-white' : 'bg-ink border-ink text-white') : 'bg-card2 border-line')}>{p}</button>)}</span></div>
    </motion.section>)}</AnimatePresence>
    <section className="card mb-3"><ExSelect label="종목 추가" onPick={C.editAddExercise} /></section>
    {E.err && <Warn>{E.err}</Warn>}
    <Button variant="primary" size="lg" className="w-full" onClick={C.saveEdit}>저장</Button>
    
  </>;
}

function RoutineSheet() {
  const s = useStore(), R = s.rbuf; if (!R) return null;
  const mv = (d, i, k) => { const j = i + k; if (j < 0 || j >= d.items.length) return; [d.items[i], d.items[j]] = [d.items[j], d.items[i]]; C.emit(); };
  return <>
    <Top title="루틴 편집" btn="취소" />
    <p className="t-b2 mb-3">'모든 코스'는 40·60·80분 전부, '60분+'는 60·80분, '80분만'은 80분 코스에만 들어가요. 세트 수 '자동'은 주차별 진행표를 따라요.</p>
    {R.days.map(d => <section key={d.key} className="card mb-3">
      <label className="t-b2">루틴 이름<input className="field mt-1" maxLength={20} value={d.name} onChange={e => { d.name = e.target.value; C.emit(); }} /></label>
      <div className="row-sep mt-2"><AnimatePresence initial={false}>{d.items.map((it, i) => <motion.div layout key={it.id + '-' + i} initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0, height:0}} transition={{type:'spring', stiffness:500, damping:40}} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-2 gap-y-1.5 items-center py-2.5">
        <Pn className="col-span-2" title={EX[it.id].name} sub={EX[it.id].gear} />
        <span className="flex gap-1.5">
          <select className="field !w-[96px] !min-h-[40px] !py-1.5 !text-[15px]" aria-label={`${EX[it.id].name} 포함 코스`} value={it.tier || 1} onChange={e => { it.tier = +e.target.value; C.emit(); }}>{COURSES.map(c => <option key={c.tier} value={c.tier}>{['모든 코스', '60분+', '80분만'][c.tier - 1]}</option>)}</select>
          <select className="field !w-[84px] !min-h-[40px] !py-1.5 !text-[15px]" aria-label={`${EX[it.id].name} 세트 수`} value={it.sets || ''} onChange={e => { it.sets = e.target.value ? +e.target.value : null; C.emit(); }}><option value="">자동</option>{[1, 2, 3, 4, 5].map(n => <option key={n} value={n}>{n}세트</option>)}</select></span>
        <span className="flex gap-1.5 justify-end"><Button size="icon" aria-label="위로" disabled={i === 0} onClick={() => mv(d, i, -1)}><Icon name="up" className="w-4 h-4" /></Button><Button size="icon" aria-label="아래로" disabled={i === d.items.length - 1} onClick={() => mv(d, i, 1)}><Icon name="down" className="w-4 h-4" /></Button><Button size="icon" aria-label="빼기" onClick={() => { d.items.splice(i, 1); C.emit(); }}><Icon name="x" className="w-4 h-4" /></Button></span>
      </motion.div>)}</AnimatePresence></div>
      <ExSelect label="+ 운동 추가" onPick={id => { d.items.push({id, sets:null, tier:2}); C.emit(); }} />
    </section>)}
    {R.err && <Warn>{R.err}</Warn>}
    <Button variant="primary" size="lg" className="w-full" onClick={C.saveRoutine}>저장</Button>
    <div className="text-center"><Button variant="link" onClick={() => { S.rbuf = {...JSON.parse(JSON.stringify(DEFAULT_ROUTINE)), err:''}; C.emit(); }}>처음 루틴으로 되돌리기</Button></div>
  </>;
}

const ONB = [
  {i:'today', t:'4주 전신 루틴으로 시작해요', b:['주 3~4회, 하루씩 쉬며 전신 A·B를 번갈아 해요.', '그날 컨디션에 맞춰 40·60·80분 코스를 골라요.', '오른쪽 어깨를 위해 전부 머신·케이블로 짰어요.']},
  {i:'check', t:'한 세트씩, 크게 보여 드려요', b:['"운동 시작하기"를 누르면 지금 할 세트만 크게 나와요.', '기록하면 휴식 타이머가 돌고, 끝나면 소리·진동으로 알려요.', '+ 버튼을 길게 누르면 무게가 빠르게 올라가요.', '무게는 지난 기록을 보고 자동으로 올리거나 유지해요.']},
  {i:'share', t:'기록은 이 폰에만 저장돼요', b:['인터넷이 없어도 기록돼요. 서버로 보내지 않아요.', '일주일마다 백업 알림이 떠요. 카톡 나에게 보내 두면 안전해요.', '코칭이 필요하면 "Claude에게 코칭 받기"로 기록을 복사해 채팅에 붙여 넣으세요.']}];
function Onboarding() {
  const s = useStore(), k = s.onbStep, o = ONB[k], last = k === ONB.length - 1;
  const done = () => { C.setSetting('onboarded', true); C.closeSheet(); };
  return <div className="pt-2 px-1">
    <div className="flex gap-1.5 justify-center">{ONB.map((_, i) => <motion.i key={i} animate={{width:i === k ? 28 : 18}} className={cn('h-1 rounded-full', i === k ? 'bg-blue' : 'bg-line')} />)}</div>
    <AnimatePresence mode="wait"><motion.div key={k} initial={C.reduceMotion ? false : {opacity:0, x:30}} animate={{opacity:1, x:0}} exit={{opacity:0, x:-30}} transition={{duration:.2}}>
      <motion.div initial={{scale:.6, rotate:-8}} animate={{scale:1, rotate:0}} transition={{type:'spring', stiffness:400, damping:16}} className="w-16 h-16 rounded-[20px] bg-blue text-white grid place-items-center mt-6"><Icon name={o.i} className="w-[34px] h-[34px]" /></motion.div>
      <Drawer.Title className="text-[26px] font-bold mt-3.5 mb-2.5">{o.t}</Drawer.Title>
      <ul className="list-disc pl-5 text-[15px] leading-relaxed space-y-2">{o.b.map((v, i) => <li key={i}>{v}</li>)}</ul>
    </motion.div></AnimatePresence>
    <Button variant="primary" size="lg" className="w-full mt-5" onClick={() => { if (last) done(); else { S.onbStep++; C.emit(); } }}>{last ? '시작하기' : '다음'}</Button>
    {!last && <div className="text-center"><Button variant="link" onClick={done}>건너뛰기</Button></div>}
  </div>;
}
