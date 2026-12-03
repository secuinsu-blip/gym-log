import React, { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { useStore } from '../App.jsx';
import * as C from '../lib/core.js';
import { S } from '../lib/core.js';
import { Button, Icon, Pn, Switch, Warn, Seg, cn } from '../components/ui.jsx';

const Row = ({title, sub, children}) => <div className="flex justify-between items-center gap-3 py-3.5"><span className="flex flex-col"><span className="font-medium">{title}</span><small className="t-b2">{sub}</small></span>{children}</div>;
const Pill = ({ok, children}) => <span className={cn('flex-none text-[12px] font-bold rounded-full px-2.5 py-1', ok ? 'text-good bg-goodSoft' : 'text-warn bg-warnSoft')}>{children}</span>;

/* 설치 버튼: Chrome·삼성 인터넷이 주는 beforeinstallprompt 이벤트를 잡아 둠 */
let deferred = null; const subs = new Set();
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; subs.forEach(f => f()); });
  window.addEventListener('appinstalled', () => { deferred = null; subs.forEach(f => f()); toast.success('홈 화면에 설치했어요'); });
}
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;

export default function Settings() {
  const s = useStore(), st = s.settings, file = useRef(null);
  const [, force] = useState(0); useEffect(() => { const f = () => force(n => n + 1); subs.add(f); return () => subs.delete(f); }, []);
  const [busy, setBusy] = useState(false);
  const age = C.backupAgeDays();
  const restore = async f => {
    if (!f) return; setBusy(true);
    try { const r = await C.importBackup(await f.text()); toast.success(r.merged ? `오늘 기록에 ${r.merged}종목을 합쳤어요` : `복원했어요 · 운동 ${r.sessions}회`); }
    catch (e) { toast.error(e.message || '복원하지 못했어요'); }
    setBusy(false); if (file.current) file.current.value = '';
  };
  const copy = async () => { if (await C.copyText(C.backupData())) toast('백업 내용을 클립보드에 복사했어요'); else toast('복사가 막혀 있어요'); };
  return <>
    <h1 className="t-h1 mb-3 mx-1">설정</h1>
    <button onClick={C.openRoutine} className="card w-full flex items-center justify-between gap-3 text-left mb-3 min-h-[64px]">
      <Pn title="루틴 편집" sub={`${C.days().map(d => `${d.name} ${C.itemsFor(d.key, 40).length}·${C.itemsFor(d.key, 60).length}·${C.itemsFor(d.key, 80).length}종목`).join(' · ')} (40·60·80분)`} /><Icon name="chev" className="w-5 h-5 text-mute" /></button>

    <section className="card mb-3">
      <div className="flex items-center justify-between gap-2"><h2 className="t-h2">백업</h2><Pill ok={age != null && age < 7}>{age == null ? '백업 안 함' : age === 0 ? '오늘 백업' : `${age}일 전`}</Pill></div>
      <p className="t-b2 mt-1">기록은 이 폰에만 있어요. 폰을 바꾸거나 브라우저 데이터를 지우기 전에 꼭 백업해 두세요.</p>
      <Button variant="primary" className="w-full mt-3" onClick={() => C.exportBackup(true)}><Icon name="share" className="w-5 h-5" />백업 파일 보내기 (카톡·드라이브)</Button>
      <div className="grid grid-cols-2 gap-2 mt-2">
        <Button variant="soft" onClick={() => C.exportBackup(false)}>파일로 저장</Button>
        <Button variant="soft" disabled={busy || !!s.cur} onClick={() => file.current?.click()}>{busy ? '복원 중…' : '백업에서 복원'}</Button>
      </div>
      <input ref={file} type="file" accept="application/json,.json" className="hidden" onChange={e => restore(e.target.files?.[0])} />
      <p className="t-cap mt-2">복원은 백업 파일의 기록을 지금 기록에 합쳐요. 같은 운동은 백업 쪽으로 덮어써요. 예전 Claude 버전에서 받은 백업도 돼요.</p>
      <div className="flex gap-3 mt-1"><Button variant="link" className="!px-0" onClick={C.exportCsv}>CSV 내보내기 (엑셀)</Button><Button variant="link" className="!px-0" onClick={copy}>백업 내용 복사</Button></div>
    </section>

    <section className="card mb-3 !py-1 row-sep">
      <Row title="휴식 알림음" sub="끝나기 10초 전, 끝날 때 소리와 진동"><Switch checked={st.sound} label="휴식 끝 알림음" onChange={v => { C.setSetting('sound', v); if (v) C.beep(); }} /></Row>
      <Row title="상태창에 휴식 시간" sub={typeof Notification === 'undefined' ? '이 브라우저는 지원하지 않아요' : '휴식 중 남은 시간·끝 알림을 폰 상단에 표시'}><Switch checked={C.notifyOk()} label="상태창에 휴식 시간 표시" onChange={v => { if (v) C.askNotify(); else C.setSetting('restNotify', false); }} /></Row>
      <Row title="주간 목표" sub="연속 달성 기준"><div className="w-[150px] flex-none"><Seg label="주간 목표" value={st.weeklyGoal || 3} onChange={v => C.setSetting('weeklyGoal', v)} options={[3, 4].map(n => ({v:n, l:`주 ${n}회`}))} /></div></Row>
      <Row title="프로그램 시작일" sub="주차 계산 기준"><input type="date" className="field !w-[160px]" value={st.startDate || ''} onChange={e => { if (e.target.value) { C.setSetting('startDate', e.target.value); toast('시작일을 바꿨어요'); } }} aria-label="프로그램 시작일" /></Row>
    </section>

    <section className="card mb-3"><div className="flex items-center justify-between gap-2"><h2 className="t-h2">앱으로 설치</h2>{standalone() && <Pill ok>설치됨</Pill>}</div>
      {standalone() ? <p className="t-b2 mt-1">홈 화면 아이콘으로 실행 중이에요. 인터넷이 없어도 열려요.</p>
        : deferred ? <><p className="t-b2 mt-1">홈 화면에 아이콘을 만들고, 주소창 없이 앱처럼 열어요. 인터넷이 없어도 돼요.</p>
          <Button variant="primary" className="w-full mt-3" onClick={async () => { deferred.prompt(); await deferred.userChoice.catch(() => {}); deferred = null; force(n => n + 1); }}>홈 화면에 설치하기</Button></>
        : <ol className="list-decimal pl-5 t-b2 space-y-1 mt-2"><li>Chrome이나 삼성 인터넷에서 이 주소를 열어요.</li><li>메뉴(⋮ 또는 ≡)에서 <b>앱 설치</b> 또는 <b>홈 화면에 추가</b>를 눌러요.</li><li>앞으로는 홈 화면 아이콘으로 열어요. 기록은 같은 브라우저 안에 저장돼요.</li></ol>}
    </section>

    <section className="card mb-3"><h2 className="t-h2 mb-1">저장 상태</h2><div className="row-sep">
      <div className="flex justify-between items-center gap-3 py-2.5"><Pn title="이 폰 저장소" sub={s.db?.kind === 'idb' ? 'IndexedDB · 업데이트해도 기록 유지' : s.db ? '간이 저장소(localStorage)' : '열리지 않음'} /><Pill ok={!!s.db}>{s.db ? '정상' : '오류'}</Pill></div>
      <div className="flex justify-between items-center gap-3 py-2.5"><Pn title="자동 삭제 방지" sub={s.persisted ? '폰 공간이 부족해도 브라우저가 지우지 않아요' : '앱으로 설치하면 대부분 켜져요'} /><Pill ok={!!s.persisted}>{s.persisted ? '켜짐' : '꺼짐'}</Pill></div></div>
      {s.db?.kind === 'ls' && <Warn>간이 저장소를 쓰고 있어요. 백업을 자주 해 주세요.</Warn>}
    </section>

    <div className="text-center"><Button variant="link" onClick={() => { S.onbStep = 0; C.openSheet({mode:'onb'}); }}>사용 안내 다시 보기</Button></div>
    <p className="t-b2 text-center">앱 v4.6 · 기록 형식 v{C.SCHEMA} · 운동 {C.doneSessions().length}회 · 체중 {s.body.length}회</p>
  </>;
}
