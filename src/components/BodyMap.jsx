import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useStore } from '../App.jsx';
import * as C from '../lib/core.js';
import { cn } from './ui.jsx';

const col = p => p >= 80 ? '#12b886' : p >= 50 ? '#f59f00' : '#f04452';
/* 단순화한 인체 실루엣: 부위별로 색칠 */
const FRONT = {
  어깨:['M30 48a10 10 0 0 1 14-8l2 12-14 6z', 'M90 48a10 10 0 0 0-14-8l-2 12 14 6z'],
  가슴:['M46 44h13v20c-6 2-11 1-15-2z', 'M74 44H61v20c6 2 11 1 15-2z'],
  팔:['M28 58l12-4 2 30-10 2z', 'M92 58l-12-4-2 30 10 2z', 'M31 90l9-2 1 26-8 1z', 'M89 90l-9-2-1 26 8 1z'],
  코어:['M47 66c8 3 18 3 26 0l-2 34H49z'],
  하체:['M48 104h11l-1 52H46z', 'M72 104H61l1 52h12z', 'M47 160h10l-1 40h-8z', 'M73 160H63l1 40h8z']
};
const BACK = {
  어깨:['M30 48a10 10 0 0 1 14-8l2 12-14 6z', 'M90 48a10 10 0 0 0-14-8l-2 12 14 6z'],
  등:['M46 42h28l2 22-6 30H50l-6-30z'],
  팔:['M28 58l12-4 2 30-10 2z', 'M92 58l-12-4-2 30 10 2z', 'M31 90l9-2 1 26-8 1z', 'M89 90l-9-2-1 26 8 1z'],
  코어:['M50 96h20l1 8H49z'],
  하체:['M48 106h11l-1 50H46z', 'M72 106H61l1 50h12z', 'M47 160h10l-1 40h-8z', 'M73 160H63l1 40h8z']
};

function Figure({map, rec, sel, onPick, label}) {
  return <figure className="flex-1 flex flex-col items-center m-0">
    <svg viewBox="20 6 80 200" className="w-full max-w-[130px] h-auto" role="img" aria-label={label}>
      <circle cx="60" cy="22" r="11" fill="var(--card2)" stroke="var(--line)" />
      <path d="M44 40h32l4 6-4 58H44l-4-58z" fill="var(--card2)" />
      {Object.entries(map).map(([part, paths]) => paths.map((d, i) =>
        <motion.path key={part + i} d={d} initial={false} animate={{fill:col(rec[part].pct), fillOpacity:sel && sel !== part ? .28 : .9}} stroke="var(--bg)" strokeWidth="1.2"
          style={{cursor:'pointer'}} onClick={() => onPick(part)} />))}
    </svg>
    <figcaption className="text-[12px] text-mute">{label}</figcaption>
  </figure>;
}

export default function BodyMap({compact}) {
  useStore();
  const rec = C.recovery(), [sel, setSel] = useState(null);
  const order = C.REC_PARTS.slice().sort((a, b) => rec[a].pct - rec[b].pct);
  if (compact) return <div className="flex gap-1.5 scroll-x -mx-1 px-1 pb-1" aria-label="부위별 회복">
    {order.map(p => <span key={p} className="flex-none flex items-center gap-1.5 text-[12.5px] rounded-full bg-card2 px-2.5 py-1"><i className="w-2 h-2 rounded-full" style={{background:col(rec[p].pct)}} />{p} <b className="num text-[15px]">{rec[p].pct}%</b></span>)}</div>;
  const s = sel && rec[sel];
  return <section className="card mb-3">
    <div className="flex items-center justify-between mb-1"><h2 className="text-[17px] font-bold">회복 상태</h2><span className="text-[12px] text-mute">72시간 회복 모델 · 부위를 눌러 보세요</span></div>
    <div className="flex gap-2 items-start"><Figure map={FRONT} rec={rec} sel={sel} onPick={p => setSel(sel === p ? null : p)} label="앞" /><Figure map={BACK} rec={rec} sel={sel} onPick={p => setSel(sel === p ? null : p)} label="뒤" /></div>
    <p className="text-[13px] mt-2 min-h-[20px]">{s ? <><b>{sel}</b> 회복 {s.pct}% · {s.hoursAgo == null ? '최근 4일 운동 없음' : `${Math.round(s.hoursAgo)}시간 전 운동`} · {s.pct >= 80 ? '오늘 강하게 해도 좋아요' : s.pct >= 50 ? '가볍게 또는 세트 줄이기' : '쉬거나 다른 부위 먼저'}</> : <span className="text-mute">초록 80% 이상 · 주황 50~79% · 빨강 50% 미만</span>}</p>
    <div className="grid grid-cols-6 gap-1 mt-2 text-center">{C.REC_PARTS.map(p => <button key={p} onClick={() => setSel(sel === p ? null : p)} className={cn('rounded-lg py-1', sel === p && 'bg-card2')}><div className="text-[11.5px] font-semibold">{p}</div><div className="num text-[16px]" style={{color:col(rec[p].pct)}}>{rec[p].pct}%</div></button>)}</div>
  </section>;
}
