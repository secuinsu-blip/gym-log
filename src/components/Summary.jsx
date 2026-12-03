import React from 'react';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import * as C from '../lib/core.js';
import { EX, S } from '../lib/core.js';
import { Rolling, Button, Icon } from './ui.jsx';

import { PART_COLOR } from '../lib/colors.js';
const compare = kg => kg >= 1500 ? `자동차 ${(kg / 1500).toFixed(1)}대` : kg >= 300 ? `그랜드 피아노 ${(kg / 300).toFixed(1)}대` : `쌀 20kg ${Math.round(kg / 20)}포대`;
const parts = s => { const o = {}; s.exercises.forEach(x => { const p = EX[x.id].part, n = x.sets.filter(C.isWork).length; if (n) o[p] = (o[p] || 0) + n; }); const tot = Object.values(o).reduce((a, b) => a + b, 0) || 1; return Object.entries(o).sort((a, b) => b[1] - a[1]).map(([p, n]) => ({p, n, pct:Math.round(n / tot * 100)})); };

async function saveImage(s, st, prs, ps) {
  try {
    const W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
    try { await document.fonts.load('700 60px "Pretendard Variable"'); await document.fonts.load('500 40px "Pretendard Variable"'); } catch (e) {}
    g.fillStyle = '#f2f4f6'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(48, 48, W - 96, H - 96, 48); g.fill();
    const T = (t, x, y, size, color = '#191f28', w = 700, f = '"Pretendard Variable"') => { g.font = `${w} ${size}px ${f}, sans-serif`; g.fillStyle = color; g.fillText(t, x, y); };
    T(`${C.md(s.date)} ${C.dow(s.date)}요일 · ${s.week}주차`, 104, 150, 38, '#6b7684', 500);
    T(C.dayName(s.day, s), 104, 236, 76);
    T('오늘 들어 올린 무게', 104, 350, 36, '#6b7684', 500);
    T(`${st.volume.toLocaleString()}kg`, 98, 480, 130, '#1f6feb', 800);
    T(`= ${compare(st.volume)}`, 104, 550, 42, '#4e5968', 600);
    const box = (x, label, v) => { g.fillStyle = '#f4f5f7'; g.beginPath(); g.roundRect(x, 610, 276, 170, 28); g.fill(); T(v, x + 30, 712, 64, '#191f28', 800); T(label, x + 30, 754, 28, '#6b7684', 500); };
    box(104, '운동 시간', C.mins(s.durationSec)); box(402, '완료 세트', String(st.sets)); box(700, '신기록', String(prs.length));
    let x = 104; const bw = W - 208; ps.forEach(o => { const w = bw * o.pct / 100; g.fillStyle = PART_COLOR[o.p] || '#8c94a4'; g.fillRect(x, 850, w, 56); if (o.pct >= 10) T(`${o.p} ${o.pct}%`, x + 18, 890, 28, '#fff'); x += w; });
    prs.slice(0, 3).forEach((t, i) => T(`★ ${t}`, 104, 990 + i * 60, 34, '#a16207', 600));
    T('인수의 운동 기록', 104, H - 110, 30, '#8b95a1', 500);
    const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
    const r = await C.saveFile(`운동요약-${s.date}.png`, blob, 'image/png', true);
    if (r !== 'cancelled') toast(r === 'shared' ? '요약 이미지를 보냈어요' : '요약 이미지를 저장했어요');
  } catch (e) { toast('이미지를 만들지 못했어요'); }
}

export default function Summary({s}) {
  const st = C.stats(s), prsSet = C.prsIn(s), ps = parts(s);
  const prs = s.exercises.flatMap(x => x.sets.filter(t => prsSet.has(t)).map(t => `${EX[x.id].name} ${C.wTxt(x.id, x.unit, t.w)}×${t.r}`));
  return <section className="rounded-[20px] p-[18px] mb-3 bg-blue text-white relative overflow-hidden">
    <span className="text-[13px] font-medium opacity-75">오늘 들어 올린 무게</span>
    <motion.div initial={{opacity:0, y:10}} animate={{opacity:1, y:0}} className="num text-[44px] leading-none mt-1.5"><Rolling value={st.volume} /><span className="text-[22px] ml-1">kg</span></motion.div>
    <div className="text-[15px] font-semibold mt-1 opacity-90">= {compare(st.volume)}</div>
    <div className="grid grid-cols-3 gap-2 mt-5 pt-4 border-t border-white/20">{[[C.mins(s.durationSec), `${C.hm(s.startedAt)}~${C.hm(s.endedAt)}`], [st.sets + '세트', '완료'], [prs.length + '개', '신기록']].map(([v, l]) =>
      <div key={l}><div className="num text-[18px] leading-tight whitespace-nowrap">{v}</div><div className="text-[12px] font-medium opacity-75 mt-0.5">{l}</div></div>)}</div>
    {ps.length > 0 && <><div className="flex h-2.5 rounded-full overflow-hidden mt-4 bg-white/20 gap-[2px]">{ps.map(o => <motion.div key={o.p} initial={{width:0}} animate={{width:o.pct + '%'}} style={{background:o.p === '가슴' ? '#fff' : PART_COLOR[o.p]}} />)}</div>
      <div className="flex flex-wrap gap-x-3 gap-y-1 mt-2">{ps.map(o => <span key={o.p} className="flex items-center gap-1.5 text-[12px] font-medium opacity-90"><i className="w-2 h-2 rounded-full" style={{background:o.p === '가슴' ? '#fff' : PART_COLOR[o.p]}} />{o.p} {o.pct}%</span>)}</div></>}
    {prs.length > 0 && <div className="mt-3 text-[14px] font-medium flex items-start gap-1.5" style={{color:'#ffe58a'}}><Icon name="trophy" className="w-4 h-4 flex-none mt-0.5" /><span>{prs.join(' · ')}</span></div>}
    <Button size="sm" variant="soft" className="mt-3 !bg-white/15 !text-white" onClick={() => saveImage(s, st, prs, ps)}><Icon name="share" className="w-4 h-4" />이미지로 공유</Button>
  </section>;
}
