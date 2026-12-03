import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useStore } from '../App.jsx';
import * as C from '../lib/core.js';
import { Button, cn } from './ui.jsx';

import { PART_COLOR } from '../lib/colors.js';
function Split({label, v}) {
  const total = C.VOL_PARTS.reduce((a, p) => a + v[p], 0);
  return <div className="mt-3">
    <div className="flex justify-between text-[12.5px] mb-1"><span className="font-semibold">{label}</span><span className="text-mute">총 {total}세트</span></div>
    {total ? <div className="flex h-7 rounded-lg overflow-hidden bg-card2" role="img" aria-label={`${label} 부위 비율: ` + C.VOL_PARTS.filter(p => v[p]).map(p => `${p} ${Math.round(v[p] / total * 100)}%`).join(', ')}>
      {C.VOL_PARTS.filter(p => v[p]).map(p => { const pct = v[p] / total * 100; return <motion.div key={p} initial={{width:0}} animate={{width:pct + '%'}} transition={{type:'spring', stiffness:140, damping:22}} style={{background:PART_COLOR[p]}} className="h-full grid place-items-center text-[11.5px] font-bold text-white overflow-hidden whitespace-nowrap">{pct >= 12 ? `${Math.round(pct)}%` : ''}</motion.div>; })}
    </div> : <div className="h-7 rounded-lg bg-card2 grid place-items-center text-[12px] text-mute">기록 없음</div>}
  </div>;
}

/* 부위별 주간 세트 (적극적 목표) */
export function VolumeCard({compact, flat}) {
  useStore();
  const today = C.ymd(new Date()), week = C.progWeek(today), v = C.weekVolume(today);
  const lack = C.VOL_PARTS.map(p => ({p, d:C.volTarget(p, week) - v[p]})).filter(o => o.d > 0).sort((a, b) => b.d - a.d);
  return <section className={flat ? '' : 'card mb-3'}>
    <div className="flex items-center justify-between gap-2 mb-1.5"><h2 className="text-[17px] font-bold">이번 주 부위별 세트</h2><span className="text-[12px] text-mute">{week}주차 목표 · 월~일</span></div>
    <div className="space-y-1.5">{C.VOL_PARTS.map(p => { const t = C.volTarget(p, week), n = v[p], pct = Math.min(100, n / t * 100);
      return <div key={p} className="grid grid-cols-[34px_minmax(0,1fr)_58px] items-center gap-2 text-[13px]">
        <span className="font-semibold">{p}</span>
        <div className="h-2.5 rounded-full bg-card2 overflow-hidden"><motion.i initial={false} animate={{width:pct + '%'}} transition={{type:'spring', stiffness:160, damping:24}} className={cn('block h-full rounded-full', n >= t ? 'bg-good' : 'bg-blue')} /></div>
        <span className="num text-[16px] text-right whitespace-nowrap">{n}<span className="text-mute">/{t}</span></span></div>; })}</div>
    {!compact && <p className="text-[12.5px] text-mute mt-2">{lack.length ? `부족: ${lack.slice(0, 2).map(o => `${o.p} ${o.d}세트`).join(', ')} · 80분 코스나 종목 추가로 채울 수 있어요.` : '이번 주 목표를 모두 채웠어요.'} 근거: 주간 세트가 많을수록 근비대가 커져요(체감 수익).</p>}
    {compact && lack.length > 0 && <p className="text-[12.5px] text-mute mt-2">부족: {lack.slice(0, 2).map(o => `${o.p} ${o.d}세트`).join(', ')}</p>}
    {!compact && <>
      {(() => { const a = Object.entries(C.S.settings.volAdj || {}).filter(([, n]) => n), log = (C.S.settings.volAdjLog || []).slice(-3).reverse();
        return <div className="mt-3 rounded-xl bg-card2 px-3 py-2.5"><div className="flex items-center justify-between"><b className="text-[13px]">펌핑·근육통 자동 조정</b>{a.length > 0 && <button className="text-[12px] text-mute underline" onClick={C.resetAdj}>초기화</button>}</div>
          <p className="text-[13px] mt-0.5">{a.length ? a.map(([p, n]) => `${p} ${n > 0 ? '+' : ''}${n}세트`).join(' · ') : '아직 조정 없음 (2주차부터 작동)'}</p>
          {log.length > 0 && <p className="text-[11.5px] text-mute mt-0.5">{log.map(l => `${C.md(l.date)} ${l.part} ${l.delta > 0 ? '+' : ''}${l.delta} (${l.why})`).join(' · ')}</p>}</div>; })()}
      <h3 className="text-sm font-semibold text-mute mt-4">부위별 비율</h3>
      <Split label="이번 주" v={v} /><Split label="지난주" v={C.weekVolume(C.addDays(today, -7))} />
      <div className="grid grid-cols-5 gap-1 mt-3 text-center">{C.VOL_PARTS.map(p => { const tot = C.VOL_PARTS.reduce((a, q) => a + v[q], 0); return <div key={p}>
        <i className="block w-2.5 h-2.5 rounded-full mx-auto mb-1" style={{background:PART_COLOR[p]}} /><div className="text-[12px] font-semibold">{p}</div>
        <div className="num text-[17px] leading-tight">{tot ? Math.round(v[p] / tot * 100) : 0}%</div><div className="text-[11px] text-mute">{v[p]}세트</div></div>; })}</div>
    </>}
  </section>;
}

/* 단백질 */
export function ProteinCard({chart, flat}) {
  const s = useStore(), today = C.ymd(new Date()), cur = C.proteinOf(today), goal = C.proteinTarget(), [v, setV] = useState('');
  const pct = Math.min(100, cur / goal * 100), last = s.nutrition.slice(-7);
  return <section className={flat ? 'pt-3 border-t border-line' : 'card mb-3'}>
    <div className="flex items-center justify-between gap-2"><h2 className="text-[17px] font-bold">오늘 단백질</h2><span className="text-[12px] text-mute">목표 {goal}g · 체중×1.6g</span></div>
    <div className="flex items-baseline gap-1 mt-1"><span className="num text-[34px] leading-none">{cur}</span><span className="text-mute text-sm">/ {goal}g</span>{cur >= goal && <span className="ml-2 text-[12px] font-bold text-good">달성</span>}</div>
    <div className="h-2.5 rounded-full bg-card2 overflow-hidden mt-2"><motion.i initial={false} animate={{width:pct + '%'}} className={cn('block h-full rounded-full', cur >= goal ? 'bg-good' : 'bg-blue')} /></div>
    <div className="flex gap-1.5 mt-3 flex-wrap">{[20, 30].map(n => <Button key={n} size="sm" variant="soft" onClick={() => C.saveProtein(n, true)}>+{n}g</Button>)}
      <label className="flex items-baseline gap-1 h-9 rounded-[10px] bg-card2 px-2.5 flex-1 min-w-[110px]"><input value={v} onChange={e => setV(e.target.value)} inputMode="numeric" placeholder="직접 입력" aria-label="단백질 그램 더하기" className="w-full h-full bg-transparent text-[15px] outline-none" /><small className="text-xs text-mute">g</small></label>
      <Button size="sm" variant="blue" onClick={() => { const n = parseFloat(v); if (n > 0 && C.saveProtein(n, true)) setV(''); }}>더하기</Button>
      {cur > 0 && <Button size="sm" variant="ghost" onClick={() => C.saveProtein(0, false)}>초기화</Button>}</div>
    {chart && last.length > 0 && <div className="flex items-end gap-1.5 h-[70px] mt-3" aria-label="최근 7일 단백질">{last.map(n => <div key={n.date} className="flex-1 flex flex-col items-center gap-1">
      <motion.i initial={{height:0}} animate={{height:Math.max(3, Math.min(1, n.protein / goal) * 52)}} className={cn('w-full rounded-t-md block', n.protein >= goal ? 'bg-good' : 'bg-blue')} /><span className="text-[10.5px] text-mute">{C.md(n.date)}</span></div>)}</div>}
  </section>;
}
