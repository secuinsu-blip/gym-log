import React from 'react';
import { motion } from 'framer-motion';
import { useStore } from '../App.jsx';
import * as C from '../lib/core.js';
import { Icon, Pn, Empty } from '../components/ui.jsx';

export const LogRow = ({s}) => { const st = s.stats || C.stats(s), pr = C.prsIn(s).size;
  return <button onClick={() => C.openSheet({mode:'session', sid:s.id})} className="w-full flex items-center gap-3 py-3 min-h-[60px] text-left">
    <span className="flex-none w-2 h-2 rounded-full" style={{background:C.dayColor(s.day)}} />
    <Pn className="flex-1" title={`${C.dayName(s.day, s)} · ${st.sets}세트 · ${C.mins(s.durationSec)}`} sub={`${st.volume.toLocaleString()}kg${pr ? ` · 신기록 ${pr}개` : ''}${s.manual ? ' · 직접 추가' : ''}`} />
    <span className="text-[13px] text-mute whitespace-nowrap">{C.md(s.date)} {C.dow(s.date)}</span></button>; };

export default function Reports() {
  useStore();
  const ds = C.doneSessions(), cw = C.progWeek(C.ymd(new Date()));
  const weeks = [...new Set(ds.map(x => x.week))].sort((a, b) => b - a);
  return <>
    <h1 className="text-[28px] font-bold tracking-[-.04em] mb-1 mx-1">요약</h1>
    <p className="text-[14px] text-mute mb-3 mx-1">기록으로 자동 계산해요. 코칭이 필요하면 요약 안의 "Claude에게 코칭 받기"를 눌러요.</p>
    {!ds.length ? <div className="card"><Empty icon="report" title="아직 요약이 없어요" desc="첫 운동을 마치면 운동별·주간 요약이 여기에 쌓여요." /></div> : <>
      <section className="card mb-3"><h2 className="text-[17px] font-bold mb-1">주간 요약</h2><div className="row-sep">
        {weeks.map(w => { const sm = C.weekSummary(w), warn = sm.notes.filter(n => n.tone === 'warn').length;
          return <motion.button whileTap={{scale:.99}} key={w} onClick={() => C.openSheet({mode:'period', week:w})} className="w-full flex items-center gap-3 py-3 min-h-[60px] text-left">
            <Pn className="flex-1" title={`${w}주차${w === cw ? ' · 진행 중' : ''}`} sub={`${sm.count}회 · ${sm.minutes}분 · ${sm.sets}세트${sm.prs.length ? ` · 신기록 ${sm.prs.length}` : ''}${warn ? ` · 확인할 점 ${warn}` : ''}`} />
            <Icon name="chev" className="w-5 h-5 text-mute" /></motion.button>; })}
      </div></section>
      <section className="card mb-3"><h2 className="text-[17px] font-bold mb-1">운동별</h2><div className="row-sep">{ds.slice().reverse().map(x => <LogRow key={x.id} s={x} />)}</div></section>
    </>}
  </>;
}
