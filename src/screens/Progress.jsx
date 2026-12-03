import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ResponsiveContainer, LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell } from 'recharts';
import { useStore } from '../App.jsx';
import * as C from '../lib/core.js';
import { EX, S } from '../lib/core.js';
import { Button, Icon, Pn, Empty, cn } from '../components/ui.jsx';
import { LogRow } from './Reports.jsx';
import { VolumeCard, ProteinCard } from '../components/Cards.jsx';
import BodyMap from '../components/BodyMap.jsx';

const axis = {stroke:'var(--mute)', fontSize:12, tickLine:false, axisLine:false};
const tip = {contentStyle:{background:'var(--ink)', color:'var(--bg)', border:'none', borderRadius:10, fontSize:13}, itemStyle:{color:'var(--bg)'}, labelStyle:{color:'var(--bg)'}, cursor:{fill:'var(--card2)'}};

function Calendar() {
  const s = useStore(), ds = C.doneSessions(), today = C.ymd(new Date()), [y, m] = (s.calMonth || today.slice(0, 7)).split('-').map(Number);
  const startIdx = (new Date(y, m - 1, 1).getDay() + 6) % 7, nd = new Date(y, m, 0).getDate(), by = {};
  ds.forEach(x => (by[x.date] = by[x.date] || []).push(x));
  const prefix = `${y}-${C.pad(m)}`, cnt = ds.filter(x => x.date.startsWith(prefix)).length, st = C.streak();
  const move = d => { const dt = new Date(y, m - 1 + d, 1); S.calMonth = `${dt.getFullYear()}-${C.pad(dt.getMonth() + 1)}`; C.emit(); };
  return <section className="card mb-3">
    <div className="flex items-center justify-between gap-2 mb-2"><Button variant="soft" size="icon" aria-label="이전 달" onClick={() => move(-1)}><Icon name="left" className="w-5 h-5" /></Button>
      <h2 className="text-[17px] font-bold">{y}년 {m}월 <span className="text-[13px] text-mute font-normal">{cnt}회</span></h2>
      <Button variant="soft" size="icon" aria-label="다음 달" disabled={prefix >= today.slice(0, 7)} onClick={() => move(1)}><Icon name="chev" className="w-5 h-5" /></Button></div>
    <div className="grid grid-cols-7 gap-1 text-center">
      {['월', '화', '수', '목', '금', '토', '일'].map(w => <span key={w} className="text-xs text-mute pb-1">{w}</span>)}
      {Array.from({length:startIdx}, (_, i) => <span key={'e' + i} />)}
      {Array.from({length:nd}, (_, i) => { const d = i + 1, k = `${prefix}-${C.pad(d)}`, list = by[k] || [];
        return <button key={k} disabled={!list.length} onClick={() => C.openSheet({mode:'session', sid:list[list.length - 1].id})} aria-label={`${m}월 ${d}일${list.length ? ' 운동함' : ''}`}
          className={cn('relative aspect-square rounded-[10px] text-sm grid place-items-center disabled:opacity-100', list.length ? 'bg-card2 font-bold text-ink' : 'text-mute', k === today && 'shadow-[inset_0_0_0_2px_var(--ink)]')}>
          {d}{list.length > 0 && <motion.i initial={{scale:0}} animate={{scale:1}} className="absolute bottom-[5px] w-1.5 h-1.5 rounded-full" style={{background:C.dayColor(list[0].day)}} />}</button>; })}
    </div>
    <div className="flex flex-wrap gap-3 mt-2.5 text-xs">{C.days().map(d => <span key={d.key} className="flex items-center gap-1.5"><i className="w-2 h-2 rounded-full" style={{background:C.dayColor(d.key)}} />{d.name}</span>)}
      <span className="text-mute">{st ? `주 ${s.settings.weeklyGoal}회 ${st}주 연속 달성` : `주 ${s.settings.weeklyGoal}회 목표`}</span></div>
  </section>;
}

function BodyCard() {
  const s = useStore(), lb = C.latestBody(); const [v, setV] = useState('');
  return <section className="card mb-3">
    <div className="flex items-center justify-between gap-2.5"><h2 className="text-[17px] font-bold">체중</h2>{lb && <span className="text-[13px] text-mute">시작 72kg → {lb.kg}kg <b className={lb.kg - 72 >= 0 ? 'text-good' : 'text-warn'}>{lb.kg - 72 >= 0 ? '+' : ''}{(lb.kg - 72).toFixed(1)}</b></span>}</div>
    <div className="flex gap-2 items-center mt-2">
      <label className="flex-1 flex items-baseline gap-1 h-[46px] rounded-xl bg-card2 border border-line px-3"><input value={v} onChange={e => setV(e.target.value)} inputMode="decimal" placeholder={String(lb ? lb.kg : 72)} aria-label="오늘 체중" className="w-full h-full bg-transparent num text-[22px] outline-none" /><small className="text-xs text-mute">kg</small></label>
      <Button variant="blue" onClick={() => { if (C.saveBody(parseFloat(v))) setV(''); }}>오늘 체중 기록</Button></div>
    {s.body.length > 1 ? <div className="h-[160px] mt-2.5"><ResponsiveContainer><LineChart data={s.body.map(b => ({d:C.md(b.date), kg:b.kg}))} margin={{top:8, right:8, left:-14, bottom:0}}>
      <CartesianGrid stroke="var(--line)" vertical={false} /><XAxis dataKey="d" {...axis} /><YAxis {...axis} domain={['dataMin - 1', 'dataMax + 1']} tickCount={4} unit="kg" />
      <Tooltip {...tip} formatter={v => [v + 'kg', '체중']} /><Line type="monotone" dataKey="kg" stroke="var(--blue)" strokeWidth={2.5} dot={{r:3}} isAnimationActive={!C.reduceMotion} /></LineChart></ResponsiveContainer></div>
      : <p className="text-[13px] text-mute mt-2">{lb ? `${C.md(lb.date)}에 ${lb.kg}kg 기록했어요. 두 번 이상 기록하면 그래프가 생겨요.` : '아침 공복에 재면 변화를 보기 좋아요.'}</p>}
  </section>;
}

export default function Progress() {
  const s = useStore(), ds = C.doneSessions(), cw = C.progWeek(C.ymd(new Date()));
  if (!ds.length) return <><h1 className="text-[30px] font-bold mb-3">기록</h1><Calendar /><BodyCard /><ProteinCard chart /><Empty icon="progress" title="아직 운동 기록이 없어요" desc="첫 운동을 마치면 그래프와 신기록이 생겨요. 빠뜨린 날은 직접 추가할 수 있어요." /><Button className="w-full" onClick={C.newManual}>+ 지난 운동 직접 추가</Button></>;
  const avgDur = C.mean(ds.filter(x => x.durationSec).map(x => x.durationSec)), month = C.ymd(new Date()).slice(0, 7);
  const withData = Object.keys(EX).filter(id => ds.some(x => x.exercises.some(e => e.id === id && e.unit === C.unitOf(id))));
  const sel = withData.includes(s.selEx) ? s.selEx : withData[0], u = C.unitOf(sel), e = EX[sel];
  const pts = ds.flatMap(x => x.exercises.filter(y => y.id === sel && y.unit === u).map(y => ({d:C.md(x.date), w:e.assist ? Math.min(...y.sets.map(t => t.w)) : Math.max(...y.sets.map(t => t.w)), r:y.sets.map(t => t.r).join('/')})));
  const pr = {}; ds.forEach(x => x.exercises.forEach(y => { if (y.pain != null) (pr[y.id] = pr[y.id] || []).push(y.pain); }));
  const rank = Object.entries(pr).map(([id, a]) => ({id, v:C.mean(a), n:a.length})).filter(o => o.v > 0).sort((a, b) => b.v - a.v);
  const prs = C.prRows(), recent = C.addDays(C.ymd(new Date()), -7), last = ds.slice(-12);
  const weeks = [...new Set(ds.map(x => x.week))].sort((a, b) => a - b).slice(-6);
  const kpi = [[ds.filter(x => x.date.startsWith(month)).length, '이번 달 운동'], [C.streak() + '주', '연속 목표 달성'], [avgDur ? Math.round(avgDur / 60) + '분' : '-', '평균 운동 시간']];
  return <>
    <h1 className="text-[30px] font-bold mb-3">기록</h1>
    <div className="grid grid-cols-3 gap-2 mb-3">{kpi.map(([v, l]) => <div key={l} className="card !p-3"><span className="num text-[26px] leading-tight block whitespace-nowrap">{v}</span><span className="text-xs text-mute">{l}</span></div>)}</div>
    <BodyMap />
    <Calendar />
    <VolumeCard />
    <section className="card mb-3"><h2 className="text-[17px] font-bold">운동별 무게 변화</h2>
      <div className="flex gap-1.5 scroll-x my-2 -mx-1 px-1 pb-1">{withData.map(id => <button key={id} aria-pressed={id === sel} className="chip red" onClick={() => { S.selEx = id; C.emit(); }}>{EX[id].name}{EX[id].base ? ' · ' + EX[id].gear.split(' ')[0] : ''}</button>)}</div>
      <div className="h-[220px]"><ResponsiveContainer><LineChart data={pts} margin={{top:8, right:8, left:-14, bottom:0}}>
        <CartesianGrid stroke="var(--line)" vertical={false} /><XAxis dataKey="d" {...axis} /><YAxis {...axis} tickCount={5} domain={['auto', 'auto']} unit={C.uL(sel, u)} />
        <Tooltip {...tip} formatter={(v, n, p) => [`${C.wTxt(sel, u, v)} · ${p.payload.r}회`, '최고']} /><Line type="monotone" dataKey="w" stroke="#1f6feb" strokeWidth={3} dot={{r:4, fill:'#1f6feb'}} isAnimationActive={!C.reduceMotion} /></LineChart></ResponsiveContainer></div>
      <p className="text-[13px] text-mute">{pts.length > 1 ? `${pts[0].d} ${C.wTxt(sel, u, pts[0].w)} → ${pts[pts.length - 1].d} ${C.wTxt(sel, u, pts[pts.length - 1].w)}${e.assist ? ' · 보조 무게는 낮을수록 좋아요' : ''}` : '두 번 이상 기록하면 변화가 보여요.'}</p></section>
    <section className="card mb-3"><h2 className="text-[17px] font-bold mb-1">개인 최고 기록</h2><div className="row-sep">{prs.map(p => <div key={p.id} className="flex justify-between items-center gap-3 py-2.5">
      <Pn title={<>{EX[p.id].name}{p.date >= recent && <span className="ml-1.5 text-[11px] font-bold text-gold bg-goldSoft rounded-md px-1.5 py-0.5">NEW</span>}</>} sub={`${EX[p.id].gear} · ${C.md(p.date)}`} />
      <span className="num text-[19px] whitespace-nowrap">{C.wTxt(p.id, p.u, p.w)} × {p.r}</span></div>)}</div></section>
    <BodyCard />
    <ProteinCard chart />
    <section className="card mb-3"><h2 className="text-[17px] font-bold">운동 시간</h2><p className="text-[13px] text-mute mb-1">최근 {Math.min(12, ds.length)}회 · 평균 {avgDur ? Math.round(avgDur / 60) : '-'}분</p>
      <div className="h-[170px]"><ResponsiveContainer><BarChart data={last.map(x => ({d:C.md(x.date), m:Math.round((x.durationSec || 0) / 60), day:x.day}))} margin={{top:8, right:8, left:-14, bottom:0}}>
        <CartesianGrid stroke="var(--line)" vertical={false} /><XAxis dataKey="d" {...axis} /><YAxis {...axis} tickCount={4} unit="분" /><Tooltip {...tip} formatter={v => [v + '분', '운동 시간']} />
        <Bar dataKey="m" radius={[6, 6, 0, 0]} isAnimationActive={!C.reduceMotion}>{last.map((x, i) => <Cell key={i} fill={C.dayColor(x.day)} />)}</Bar></BarChart></ResponsiveContainer></div></section>
    <section className="card mb-3"><h2 className="text-[17px] font-bold mb-1">주차별 가슴 세트 수</h2>
      <div className="h-[160px]"><ResponsiveContainer><BarChart data={weeks.map(w => ({w:w + '주차', n:ds.filter(x => x.week === w).reduce((a, x) => a + C.stats(x).chestSets, 0), cur:w === cw}))} margin={{top:8, right:8, left:-14, bottom:0}}>
        <CartesianGrid stroke="var(--line)" vertical={false} /><XAxis dataKey="w" {...axis} /><YAxis {...axis} tickCount={4} allowDecimals={false} domain={[0, dm => Math.max(12, dm)]} /><Tooltip {...tip} formatter={v => [v + '세트', '가슴']} />
        <Bar dataKey="n" radius={[6, 6, 0, 0]} isAnimationActive={!C.reduceMotion}>{weeks.map((w, i) => <Cell key={i} fill={w === cw ? '#1f6feb' : 'var(--blue)'} />)}</Bar></BarChart></ResponsiveContainer></div></section>
    <section className="card mb-3"><h2 className="text-[17px] font-bold">어깨 통증이 있었던 동작</h2><p className="text-[13px] text-mute mb-1">평균 통증 (0 없음 ~ 3 아픔)</p>
      {rank.length ? <div className="row-sep">{rank.map(o => <div key={o.id} className="grid grid-cols-[minmax(0,1fr)_80px_34px] gap-2 items-center text-sm py-2"><span>{EX[o.id].name} <span className="text-[13px] text-mute">{o.n}회</span></span>
        <div className="h-2 rounded bg-card2 overflow-hidden"><motion.i initial={{width:0}} animate={{width:o.v / 3 * 100 + '%'}} className="block h-full bg-warn" /></div><span className="num text-right text-lg">{o.v.toFixed(1)}</span></div>)}</div>
        : <p className="text-mute">통증 기록이 없어요. 좋아요.</p>}</section>
    <section className="card mb-3"><div className="flex items-center justify-between mb-1"><h2 className="text-[17px] font-bold">전체 기록</h2><Button size="sm" onClick={C.newManual}>+ 직접 추가</Button></div>
      <div className="row-sep">{ds.slice().reverse().map(x => <LogRow key={x.id} s={x} />)}</div></section>
  </>;
}
