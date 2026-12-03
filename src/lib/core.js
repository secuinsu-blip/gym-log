import { toast } from 'sonner';
import { openStorage, askPersist, saveFile, copyText } from './storage.js';
import { wrapForSync, initSync, syncNow, connect as syncConnect, disconnect as syncDisconnect, syncState } from './sync.js';
import { SCHEMA, PROFILE, PROGRAM, EX, MOV, DEFAULT_ROUTINE, COURSES, tierOf, plan } from './data.js';
export { SCHEMA, EX, MOV, COURSES, DEFAULT_ROUTINE, plan, copyText };

/* ───────── 도우미 ───────── */
export const pad = n => String(n).padStart(2, '0');
export const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const hm = iso => { if (!iso) return '-'; const d = new Date(iso); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
export const md = s => { const [, m, d] = s.split('-'); return `${+m}/${+d}`; };
const WK = ['일', '월', '화', '수', '목', '금', '토'];
export const dow = s => WK[new Date(s + 'T12:00').getDay()];
export const fmtDur = s => { if (s == null) return '-'; s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return h ? `${h}시간 ${m}분` : `${m}분 ${s % 60}초`; };
export const mins = s => s != null ? Math.round(s / 60) + '분' : '-';
export const clock = s => `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s % 3600 / 60))}:${pad(s % 60)}`;
export const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
export const num = v => { const n = Number(v); return Number.isFinite(n) ? n : null; };
export const reduceMotion = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
export const buzz = ms => { try { navigator.vibrate?.(ms); } catch (e) {} };
export const weekKey = ds => { const d = new Date(ds + 'T12:00'); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return ymd(d); };
export const addDays = (ds, n) => { const d = new Date(ds + 'T12:00'); d.setDate(d.getDate() + n); return ymd(d); };

/* ───────── 스토어 ───────── */
export const S = {
  loaded:false, db:null, persisted:null, sync:{connected:false, repo:'', lastSync:null, busy:false, error:'', pending:0}, reloadAfter:false,
  settings:{schema:SCHEMA, startDate:null, units:{}, setTips:true, sound:true, weeklyGoal:3, onboarded:false, lastBackupAt:null, routine:null, course:60, notes:{}, steps:{}, volAdj:{}, volAdjLog:[]},
  sessions:[], reports:{}, body:[], nutrition:[], cur:null, pickDay:null, pickSave:false,
  draft:{condition:'보통', shoulder:0, memo:'', course:null, soreness:{}},
  openAlt:new Set(), expanded:new Set(), finishArmed:false, cancelArmed:false, delArmed:'',
  sheet:null, edit:null, rbuf:null, onbStep:0,
  timer:{end:0, total:90, running:false, done:false, tip:''},
  status:{text:'기록을 불러오는 중…', warn:false},
  view:'today', calMonth:null, selEx:null, celebrate:0, scrollTick:0, focus:false
};
export const isWork = t => t.done && t.type !== 'w';
export const isMain = t => t.done && !t.type;
export const mainSets = sets => { const m = sets.filter(isMain); return m.length ? m : sets.filter(isWork); };
let version = 0; const subs = new Set();
export const emit = () => { version++; subs.forEach(f => f()); };
export const subscribe = f => { subs.add(f); return () => subs.delete(f); };
export const getVersion = () => version;

/* ───────── 파생 ───────── */
export const unitOf = id => S.settings.units[id] || 'kg';
export const uL = (id, unit) => unit === 'pin' ? '칸' : 'kg';
export const wTxt = (id, unit, w) => (EX[id].assist ? '보조 ' : '') + w + uL(id, unit);
export const stepOf = (id, unit) => unit === 'pin' ? 1 : (S.settings.steps?.[id] || EX[id].step);
export const doneSessions = () => S.sessions.filter(s => s.status === 'done');
export const days = () => S.settings.routine?.days?.length ? S.settings.routine.days : DEFAULT_ROUTINE.days;
export const dayOf = k => days().find(d => d.key === k);
export const dayName = (k, s) => s?.dayName || dayOf(k)?.name || ('루틴 ' + k);
export const dayColor = k => ['#1b64da', '#00a3a3', '#f59e0b', '#8b5cf6'][Math.max(0, days().findIndex(d => d.key === k))] || '#8c94a4';
export const nextDay = () => { const ds = doneSessions(), D = days(); if (!ds.length) return D[0].key; const i = D.findIndex(d => d.key === ds[ds.length - 1].day); return D[(i + 1) % D.length].key; };
export const planFor = (it, week) => { const p = plan(it.id, Math.min(week, 4)); return it.sets ? {...p, sets:it.sets} : p; };
export const itemsFor = (day, course) => (dayOf(day) || days()[0]).items.filter(it => (it.tier || 1) <= tierOf(course));
export const estMin = (items, week) => Math.round(items.reduce((a, it) => a + planFor(it, week).sets * (EX[it.id].rest + 45), 0) / 60) + 10;
export const courseOk = (c, week) => c !== 80 || week >= 2;
export const curCourse = week => { const c = S.draft.course || S.settings.course || 60; return courseOk(c, week) ? c : 60; };
export const altList = slot => { const main = EX[slot].base || slot; return [main, ...(EX[main].alts || [])]; };
export function progWeek(ds) { const st = S.settings.startDate || ds; return Math.max(1, Math.floor((new Date(ds + 'T12:00') - new Date(st + 'T12:00')) / 864e5 / 7) + 1); }
export const latestBody = () => S.body.length ? S.body[S.body.length - 1] : null;
export const proteinTarget = () => Math.round(1.6 * (latestBody()?.kg || 72) / 5) * 5;
export const proteinOf = date => S.nutrition.find(n => n.date === date)?.protein || 0;
export const rirTarget = id => ['cp', 'inc'].includes(EX[id].base || id) || ['sp'].includes(id) ? '2~3' : '1~2';
export const VOL_PARTS = ['가슴', '어깨', '등', '하체', '팔'];
export const volTarget = (part, week) => (part === '팔' ? [4, 6, 8, 10] : [6, 9, 12, 14])[Math.min(Math.max(week, 1), 4) - 1];
export function weekVolume(refDate = ymd(new Date())) {
  const k = weekKey(refDate), out = Object.fromEntries(VOL_PARTS.map(p => [p, 0]));
  S.sessions.filter(s => weekKey(s.date) === k && (s.status === 'done' || s === S.cur)).forEach(s => s.exercises.forEach(x => { const p = EX[x.id]?.part; if (p in out) out[p] += x.sets.filter(isWork).length; }));
  return out;
}
export const REC_PARTS = ['가슴', '어깨', '등', '하체', '팔', '코어'];
export function recovery(now = Date.now()) {
  const f = Object.fromEntries(REC_PARTS.map(p => [p, 0])), last = {};
  S.sessions.filter(s => s.status === 'done').forEach(s => { const t = new Date(s.endedAt || s.startedAt).getTime(), h = (now - t) / 36e5; if (h < 0 || h > 96) return;
    s.exercises.forEach(x => { const p = EX[x.id]?.part; if (!(p in f)) return; const n = x.sets.filter(isWork).length; f[p] += n * 9 * Math.max(0, 1 - h / 72); if (n) last[p] = Math.min(last[p] ?? 1e9, h); }); });
  return Object.fromEntries(REC_PARTS.map(p => [p, {pct:Math.round(Math.max(0, Math.min(100, 100 - f[p]))), hoursAgo:last[p] ?? null}]));
}
const recText = () => { const r = recovery(); return REC_PARTS.map(p => `${p} ${r[p].pct}%`).join(', '); };
const adjText = () => { const a = S.settings.volAdj || {}; const e = Object.entries(a).filter(([, v]) => v); return e.length ? e.map(([p, v]) => `${p} ${v > 0 ? '+' : ''}${v}세트`).join(', ') : '조정 없음'; };
const volText = () => { const w = progWeek(ymd(new Date())), v = weekVolume(); return VOL_PARTS.map(p => `${p} ${v[p]}/${volTarget(p, w)}세트`).join(', '); };
const proteinText = () => { const last = S.nutrition.slice(-7); return last.length ? `최근 단백질(목표 ${proteinTarget()}g/일): ` + last.map(n => `${md(n.date)} ${n.protein}g`).join(', ') : '단백질 기록 없음'; };
export const profileText = () => { const b = latestBody(); return b ? PROFILE.replace('180cm 72kg', `180cm ${b.kg}kg(${b.date} 측정, 시작 72kg)`) : PROFILE; };
export const thisWeekCount = () => { const k = weekKey(ymd(new Date())); return doneSessions().filter(s => weekKey(s.date) === k).length; };
export function streak() {
  const goal = S.settings.weeklyGoal || 3, cnt = {};
  doneSessions().forEach(s => { const k = weekKey(s.date); cnt[k] = (cnt[k] || 0) + 1; });
  let k = weekKey(ymd(new Date())), n = 0;
  if ((cnt[k] || 0) < goal) k = addDays(k, -7);
  while ((cnt[k] || 0) >= goal) { n++; k = addDays(k, -7); }
  return n;
}

/* ───────── 저장 ───────── */
const timers = {}, queues = {};
export function setStatus(text, warn) { S.status = {text, warn:!!warn}; emit(); }
export function saveDoc(path, getData, delay = 500) {
  if (!S.db) return Promise.resolve();
  clearTimeout(timers[path]);
  return new Promise(res => { timers[path] = setTimeout(() => {
    queues[path] = (queues[path] || Promise.resolve()).then(() => S.db.doc(path).set(JSON.parse(JSON.stringify(getData()))))
      .then(() => { if (S.status.warn) setStatus(''); })
      .catch(e => setStatus(e?.code === 'quota_exceeded' ? '저장 공간이 가득 찼어요. 설정에서 백업 후 정리해 주세요.' : '저장에 실패했어요. 앱을 다시 열어 주세요.', true))
      .finally(res);
  }, delay); });
}
export const cleanS = s => { const c = {...s}; delete c._err; return c; };
export const saveSession = (s, delay) => saveDoc('sessions/' + s.id, () => cleanS(s), delay);
export const saveSettings = () => saveDoc('settings/main', () => S.settings, 300);
async function delDoc(path) { clearTimeout(timers[path]); if (!S.db) return; try { await (queues[path] || Promise.resolve()); await S.db.doc(path).delete(); } catch (e) { setStatus('삭제에 실패했어요.', true); } }
const sortSessions = () => S.sessions.sort((a, b) => String(a.startedAt).localeCompare(String(b.startedAt)));

/* ───────── 목표·PR ───────── */
export function lastRecs(id, unit, n = 1, before) {
  const out = [];
  for (let i = S.sessions.length - 1; i >= 0 && out.length < n; i--) {
    const s = S.sessions[i]; if (s.status !== 'done' || (before && s.startedAt >= before)) continue;
    const x = s.exercises.find(e => e.id === id && e.unit === unit && e.sets.some(isWork));
    if (x) out.push({s, x});
  }
  return out;
}
export function targetFor(id, week) {
  const unit = unitOf(id), p = plan(id, Math.min(week, 4)), e = EX[id], st = stepOf(id, unit);
  const L = lastRecs(id, unit)[0];
  if (L && L.s.report?.next && !(L.s.editedAt && L.s.editedAt > L.s.report.createdAt)) { const n = L.s.report.next.find(o => o.id === id); if (n && num(n.w) != null) return {w:num(n.w), reps:num(n.reps) || p.hi, why:'지난 리포트 처방' + (n.note ? ' · ' + n.note : '')}; }
  if (!L) return {w: unit === 'pin' ? 3 : e.start, reps:p.hi, why:'첫 기록 · 가볍게 시작'};
  const done = mainSets(L.x.sets), w0 = done[0].w, up = +(e.assist ? Math.max(0, w0 - st) : w0 + st).toFixed(2), down = +(e.assist ? w0 + st : Math.max(0, w0 - st)).toFixed(2);
  const rirs = done.map(t => t.rir).filter(v => v != null), avgRir = rirs.length ? mean(rirs) : null, lastT = done[done.length - 1];
  const hit = done.length >= L.x.sets.filter(t => !t.type).length && done.every(t => t.r >= L.x.hi);
  if (L.x.pain >= 2) return {w:down, reps:p.hi, why:'지난번 어깨 통증 → 한 칸 낮춤'};
  if (hit) return {w:up, reps:p.hi, why:`목표 횟수 달성 → 한 칸 ${e.assist ? '낮춤' : '올림'}`};
  if (avgRir != null && avgRir >= 3 && done.every(t => t.r >= L.x.lo)) return {w:up, reps:p.hi, why:'지난번 3개 넘게 남음 → 한 칸 올림'};
  if (lastT?.rir === 0 && lastT.r < L.x.lo) return {w:down, reps:p.hi, why:'목표 횟수에 못 미침 → 한 칸 낮춤'};
  return {w:w0, reps:p.hi, why:'지난번 무게 유지 · 횟수 늘리기'};
}
const prefillR = (id, unit, j, p) => { const L = lastRecs(id, unit)[0]; const d = L ? mainSets(L.x.sets) : []; const r = d.length ? (d[j] || d[d.length - 1]).r : p.lo; return Math.min(Math.max(r, 1), p.hi); };
export const prevSet = (id, unit, j, before) => { const L = lastRecs(id, unit, 1, before)[0]; if (!L) return null; const d = mainSets(L.x.sets); return d[j] || null; };
export const prevTxt = (id, unit, before) => { const L = lastRecs(id, unit, 1, before)[0]; if (!L) return '첫 기록'; const d = mainSets(L.x.sets); return `지난번(${md(L.s.date)}) ${wTxt(id, unit, d[0].w)} × ${d.map(t => t.r).join(', ')}회`; };
export const better = (id, a, b) => EX[id].assist ? (a.w < b.w || (a.w === b.w && a.r > b.r)) : (a.w > b.w || (a.w === b.w && a.r > b.r));
function prevBest(id, unit, before) {
  let b = null;
  for (const s of S.sessions) { if (s.status !== 'done' || s.startedAt >= before) continue;
    for (const x of s.exercises) if (x.id === id && x.unit === unit) for (const t of x.sets) if (isWork(t) && (!b || better(id, t, b))) b = {w:t.w, r:t.r}; }
  return b;
}
export function prsIn(s) {
  const out = new Set();
  for (const x of s.exercises) { let run = prevBest(x.id, x.unit, s.startedAt);
    for (const t of x.sets) { if (!isWork(t)) continue; if (run && better(x.id, t, run)) out.add(t); if (!run || better(x.id, t, run)) run = {w:t.w, r:t.r}; } }
  return out;
}
export function prRows() {
  const out = [];
  Object.keys(EX).forEach(id => { const u = unitOf(id); let b = null;
    doneSessions().forEach(s => s.exercises.forEach(x => { if (x.id === id && x.unit === u) x.sets.forEach(t => { if (isWork(t) && (!b || better(id, t, b))) b = {w:t.w, r:t.r, date:s.date}; }); }));
    if (b) out.push({id, u, ...b}); });
  return out;
}

/* ───────── 통계 ───────── */
export function stats(s) {
  const done = s.exercises.flatMap(x => x.sets.filter(isWork).map(t => ({x, t})));
  const rests = done.filter(o => o.t.gapSec != null).map(o => ({rest:Math.max(0, o.t.gapSec - o.t.r * 3), plan:EX[o.x.id].rest}));
  const vol = done.reduce((a, {x, t}) => a + (x.unit === 'kg' && !EX[x.id].assist ? t.w * t.r : 0), 0);
  return {sets:done.length, total:s.exercises.reduce((a, x) => a + (x.skipped ? x.sets.filter(t => t.done).length : x.sets.length), 0), volume:Math.round(vol),
    avgRest: rests.length ? Math.round(mean(rests.map(r => r.rest))) : null, overRest: rests.filter(r => r.rest > r.plan + 60).length,
    chestSets: done.filter(o => EX[o.x.id].part === '가슴').length};
}
export function sessText(s) {
  const st = s.stats || stats(s), prs = prsIn(s);
  const head = `${s.date}(${dow(s.date)}) ${dayName(s.day, s)}, ${s.week}주차${s.course ? `, ${s.course}분 코스` : ''}, 시작 ${hm(s.startedAt)} 종료 ${hm(s.endedAt)} 총 ${fmtDur(s.durationSec)}, 완료 ${st.sets}세트, 세트 간 평균 휴식(추정) ${st.avgRest ?? '-'}초, 권장보다 60초 넘게 쉰 횟수 ${st.overRest}, 시작 전 컨디션 ${s.briefing?.condition || '-'} / 어깨 ${s.briefing?.shoulder ?? '-'}점${s.briefing?.memo ? ' / 메모: ' + s.briefing.memo : ''}`;
  const lines = s.exercises.filter(x => x.sets.some(t => t.done)).map(x => `- [${x.id}] ${EX[x.id].name}(${EX[x.id].gear}): ${x.sets.filter(t => t.done).map(t => `${t.type === 'w' ? '[워밍업]' : t.type === 'd' ? '[드롭]' : ''}${t.w}${uL(x.id, x.unit)}×${t.r}${t.rir != null ? `(여유${t.rir >= 3 ? '3+' : t.rir})` : ''}${prs.has(t) ? '(신기록)' : ''}`).join(', ')} (목표 ${x.lo}~${x.hi}회, 단위 ${x.unit === 'pin' ? '핀 칸수' : 'kg'}${EX[x.id].assist ? ', 보조 무게라 낮을수록 강해진 것' : ''}) 어깨 통증 ${x.pain ?? '기록 없음'}${x.pump ? `, 펌핑 ${['', '약', '중', '강'][x.pump]}` : ''}`);
  const sk = (s.skipped || []).map(o => `${EX[o.id]?.name || o.id}${o.reason ? '(' + o.reason + ')' : ''}`);
  const so = s.briefing?.soreness ? Object.entries(s.briefing.soreness).filter(([, v]) => v).map(([p, v]) => `${p} ${v === 2 ? '심함' : '약간'}`) : [];
  return head + '\n' + lines.join('\n') + (so.length ? `\n- 시작 전 근육통: ${so.join(', ')}` : '') + (sk.length ? `\n- 건너뛴 종목: ${sk.join(', ')}` : '');
}

/* ───────── 코칭 대체: 규칙 기반 요약 + Claude에게 보낼 글 ───────── */
const histFor = (ids, before) => ids.map(id => { const u = unitOf(id), r = lastRecs(id, u, 3, before); return r.length ? `- [${id}] ${EX[id].name}: ` + r.reverse().map(({s, x}) => `${md(s.date)} ${x.sets.filter(t => t.done).map(t => t.w + uL(id, u) + '×' + t.r + (t.rir != null ? `(여유${t.rir >= 3 ? '3+' : t.rir})` : '')).join(',')}${x.pain ? ' 통증' + x.pain : ''}`).join(' → ') : `- [${id}] ${EX[id].name}: 기록 없음`; }).join('\n');
const weekRange = week => { const st = S.settings.startDate || ymd(new Date()); return [addDays(st, (week - 1) * 7), addDays(st, week * 7 - 1)]; };
const topSet = x => { const m = mainSets(x.sets); if (!m.length) return null; return m.reduce((b, t) => (!b || better(x.id, t, b) ? t : b), null); };

export function weekSummary(week) {
  const list = doneSessions().filter(s => s.week === week);
  if (!list.length) return null;
  const goal = S.settings.weeklyGoal || 3, [from, to] = weekRange(week);
  const parts = Object.fromEntries(VOL_PARTS.map(p => [p, 0])); let sets = 0, volume = 0, sec = 0; const rirs = [], pains = [];
  list.forEach(s => { const st = s.stats || stats(s); sets += st.sets; volume += st.volume; sec += s.durationSec || 0;
    s.exercises.forEach(x => { const p = EX[x.id].part; if (p in parts) parts[p] += x.sets.filter(isWork).length; x.sets.forEach(t => { if (isWork(t) && t.rir != null) rirs.push(t.rir); }); if (x.pain >= 2) pains.push({id:x.id, pain:x.pain, date:s.date}); }); });
  const prs = []; list.forEach(s => { const set = prsIn(s); s.exercises.forEach(x => x.sets.forEach(t => { if (set.has(t)) prs.push({id:x.id, unit:x.unit, w:t.w, r:t.r}); })); });
  const prBest = Object.values(prs.reduce((o, p) => { if (!o[p.id] || better(p.id, p, o[p.id])) o[p.id] = p; return o; }, {}));
  const ids = [...new Set(list.flatMap(s => s.exercises.map(x => x.id)))], progress = [];
  ids.forEach(id => { const lastS = [...list].reverse().find(s => s.exercises.some(x => x.id === id)), x = lastS.exercises.find(e => e.id === id), now = topSet(x); if (!now) return;
    const P = lastRecs(id, x.unit, 1, list[0].startedAt)[0], was = P ? topSet(P.x) : null;
    progress.push({id, unit:x.unit, now, was, verdict:!was ? 'new' : better(id, now, was) ? 'up' : better(id, was, now) ? 'down' : 'flat'}); });
  const prot = S.nutrition.filter(n => n.date >= from && n.date <= to), protAvg = prot.length ? Math.round(mean(prot.map(n => n.protein))) : null;
  const avgRir = rirs.length ? Math.round(mean(rirs) * 10) / 10 : null, notes = [];
  if (list.length < goal) notes.push({tone:'warn', text:`목표 ${goal}회 중 ${list.length}회 했어요. 다음 주는 운동할 요일을 먼저 정해 두세요.`});
  else notes.push({tone:'good', text:`주 ${goal}회 목표를 채웠어요.`});
  VOL_PARTS.forEach(p => { const t = volTarget(p, week), n = parts[p]; if (n < t - 2) notes.push({tone:'warn', text:`${p} ${n}/${t}세트로 부족해요. ${p === '가슴' || p === '어깨' ? '목표 부위라 ' : ''}종목 추가나 세트 +1을 고려하세요.`}); });
  if (pains.length) notes.push({tone:'warn', text:`어깨 통증 2점 이상이 ${pains.length}번 있었어요 (${[...new Set(pains.map(o => EX[o.id].name))].join(', ')}). 무게를 낮추거나 대체 기구로 바꾸세요. 계속되면 진료를 받아 보세요.`});
  if (avgRir != null && avgRir >= 2.8) notes.push({tone:'info', text:`세트마다 평균 ${avgRir}개를 남겼어요. 1~2개만 남기고 멈추면 근성장에 더 유리해요.`});
  if (avgRir != null && avgRir < 0.8) notes.push({tone:'info', text:`평균 ${avgRir}개만 남겨서 거의 매번 한계까지 갔어요. 1~2개 남겨도 효과는 비슷하고 회복이 빨라요.`});
  const stuck = progress.filter(o => o.verdict === 'flat' || o.verdict === 'down');
  if (stuck.length >= 3) notes.push({tone:'info', text:`${stuck.slice(0, 3).map(o => EX[o.id].name).join(', ')} 등이 제자리예요. 횟수를 먼저 늘리고, 상단 횟수를 채우면 무게를 올리세요.`});
  if (protAvg != null && protAvg < proteinTarget() * .8) notes.push({tone:'info', text:`단백질 평균 ${protAvg}g으로 목표 ${proteinTarget()}g보다 적어요.`});
  return {week, from, to, count:list.length, goal, sets, volume:Math.round(volume), minutes:Math.round(sec / 60), parts, prs:prBest, progress, avgRir, pains, protAvg, protDays:prot.length, notes, list};
}

const COACH_ASK = '당신은 제 전담 헬스 트레이너입니다. 항상 존댓말로, 아래 기록의 숫자를 근거로 짧고 구체적으로 코칭해 주세요. 오른쪽 어깨 안전이 최우선이에요(진단은 하지 말고, 통증이 반복되면 진료를 권해 주세요). 근비대 연구 근거(주간 볼륨, 실패 근접도 RIR 1~2, 60초 이상 휴식, 늘어난 구간 활용, 단백질 체중×1.6g)에 기대어 말하고, 어떤 근거인지 짧게 밝혀 주세요.';
const baseCtx = () => `${COACH_ASK}\n\n[회원]\n${profileText()}\n\n[프로그램]\n${PROGRAM}\n\n[이번 주 부위별 세트(목표)]\n${volText()}\n\n[부위별 회복(72시간 모델)]\n${recText()}\n\n[펌핑·근육통 기반 세트 자동 조정]\n${adjText()}\n\n[영양]\n${proteinText()}`;

export function claudeText(kind, arg) {
  if (kind === 'today') {
    const today = ymd(new Date()), week = progWeek(today), day = S.pickDay || nextDay(), course = curCourse(week), items = applyAdj(itemsFor(day, course), week), ids = [...new Set(items.map(i => i.id))];
    const plan = items.map(it => { const p = it._p, t = targetFor(it.id, week); return `- [${it.id}] ${EX[it.id].name} (${EX[it.id].gear}) ${p.sets}세트 ${p.lo}~${p.hi}회, 앱 추천 ${wTxt(it.id, unitOf(it.id), t.w)} (${t.why}), 무게 간격 ${stepOf(it.id, unitOf(it.id))}`; }).join('\n');
    const d = S.draft, so = Object.entries(d.soreness || {}).filter(([, v]) => v).map(([p, v]) => `${p} ${v === 2 ? '심함' : '약간'}`);
    return `${baseCtx()}\n\n[오늘] ${today}(${dow(today)}) ${week}주차 ${dayName(day)}, ${course}분 코스(예상 ${estMin(items, week)}분)\n컨디션 ${d.condition}, 오른쪽 어깨 ${d.shoulder}점(0~3)${so.length ? ', 근육통 ' + so.join(', ') : ''}${d.memo ? ', 메모: ' + d.memo : ''}\n\n[오늘 운동과 앱 추천 무게]\n${plan}\n\n[운동별 최근 기록]\n${histFor(ids)}\n\n요청: 운동 시작 전 브리핑을 3~4문장으로 해 주시고, 앱 추천 무게를 바꿀 종목이 있으면 종목별로 무게·횟수를 알려 주세요.`;
  }
  if (kind === 'session') {
    const s = S.sessions.find(o => o.id === arg); if (!s) return '';
    const ids = [...new Set(s.exercises.map(x => x.id))];
    return `${baseCtx()}\n\n[오늘 운동 기록]\n${sessText(s)}\n\n[같은 운동의 이전 기록(오래된 → 최근)]\n${histFor(ids, s.startedAt)}\n\n요청: 1) 한 줄 총평 2) 운동별로 지난번보다 늘었는지·정체인지 3) 다음 운동의 종목별 무게·횟수 처방 4) 어깨·휴식 관련 조언. 짧게 정리해 주세요.`;
  }
  if (kind === 'week') {
    const w = weekSummary(arg); if (!w) return '';
    const prog = w.progress.map(o => `- ${EX[o.id].name}: ${o.was ? `${wTxt(o.id, o.unit, o.was.w)}×${o.was.r}` : '첫 기록'} → ${wTxt(o.id, o.unit, o.now.w)}×${o.now.r}`).join('\n');
    const body = S.body.length ? S.body.slice(-8).map(b => `${b.date} ${b.kg}kg`).join(', ') : '기록 없음';
    return `${baseCtx()}\n\n[${arg}주차 요약] ${w.from}~${w.to}, ${w.count}회(목표 ${w.goal}회), ${w.minutes}분, ${w.sets}세트, 부위별 ${VOL_PARTS.map(p => `${p} ${w.parts[p]}/${volTarget(p, arg)}`).join(', ')}, 평균 여유 ${w.avgRir ?? '-'}\n\n[운동별 변화(지난주 → 이번 주 최고 세트)]\n${prog}\n\n[체중]\n${body}\n\n[운동 기록 전체]\n${w.list.map(sessText).join('\n\n')}\n\n요청: 이번 주 평가(잘한 점·아쉬운 점), 다음 주 실천 항목 3가지${arg >= 4 ? ', 그리고 전신 루틴을 계속할지 분할 루틴으로 넘어갈지 판단' : ''}을 알려 주세요.`;
  }
  return '';
}
export async function copyForClaude(kind, arg) {
  const t = claudeText(kind, arg);
  if (!t) return toast('보낼 기록이 없어요');
  if (await copyText(t)) toast.success('복사했어요. Claude 채팅에 붙여 넣으세요', {action:{label:'Claude 열기', onClick:() => window.open('https://claude.ai/new', '_blank')}});
  else { S.sheet = {mode:'text', text:t}; emit(); }
}

/* ───────── 운동 흐름 ───────── */
export function setDraft(patch) { Object.assign(S.draft, patch); emit(); }
export function pickDayFn(k) { S.pickDay = k; emit(); }
export function pickCourse(c) { S.draft.course = c; S.settings.course = c; saveSettings(); emit(); }
export function startSession() {
  const now = new Date(), today = ymd(now), week = progWeek(today), day = S.pickDay || nextDay(), D = dayOf(day), course = curCourse(week);
  if (!S.settings.startDate) { S.settings.startDate = today; saveSettings(); }
  const id = 's' + today.replace(/-/g, '') + '-' + pad(now.getHours()) + pad(now.getMinutes()) + pad(now.getSeconds());
  const so = S.draft.soreness || {}, adj = S.settings.volAdj = {...(S.settings.volAdj || {})};
  Object.entries(so).forEach(([p, v]) => { if (v === 2 && (adj[p] || 0) > -2) { adj[p] = (adj[p] || 0) - 1; logAdj(p, -1, '근육통 심함'); } });
  saveSettings();
  S.cur = {schema:SCHEMA, id, date:today, day, dayName:D.name, week, course, status:'active', startedAt:now.toISOString(), endedAt:null, durationSec:null,
    briefing:{condition:S.draft.condition, shoulder:S.draft.shoulder, memo:S.draft.memo, soreness:{...so}},
    exercises:applyAdj(itemsFor(day, course), week).map(it => { const p = it._p, t = targetFor(it.id, week), unit = unitOf(it.id);
      return {id:it.id, slot:it.id, unit, lo:p.lo, hi:p.hi, target:{w:t.w, reps:t.reps, why:it._adj ? `${t.why} · 세트 ${it._adj > 0 ? '+' : ''}${it._adj}(펌핑·근육통 조정)` : t.why}, pain:null,
        sets:Array.from({length:p.sets}, (_, j) => ({w:t.w, r:prefillR(it.id, unit, j, p), done:false, doneAt:null, gapSec:null, tip:null}))}; }),
    report:null};
  S.sessions.push(S.cur); saveSession(S.cur, 0);
  S.draft = {condition:'보통', shoulder:0, memo:'', course:null, soreness:{}}; S.pickDay = null; S.finishArmed = false; S.openAlt.clear(); S.expanded.clear();
  keepAwake(true); buzz(30); emit(); scrollTo(0, 0);
}
function logAdj(part, delta, why) { S.settings.volAdjLog = [...(S.settings.volAdjLog || []), {date:ymd(new Date()), part, delta, why}].slice(-30); }
export function applyAdj(items, week) {
  const adj = S.settings.volAdj || {}, used = new Set();
  return items.map(it => { const p = planFor(it, week), part = EX[it.id].part, a = adj[part] || 0;
    if (a && !used.has(part)) { used.add(part); const sets = Math.max(1, Math.min(6, p.sets + a)); return {...it, _p:{...p, sets}, _adj:sets - p.sets}; }
    return {...it, _p:p, _adj:0}; });
}
export const COMPOUND_IDS = id => ['lp', 'cp', 'pd', 'hack', 'inc', 'chin', 'row', 'sp'].includes(EX[id].base || id);
export const nextSet = () => { for (const x of S.cur?.exercises || []) { if (x.skipped) continue; const j = x.sets.findIndex(t => !t.done); if (j >= 0) return {x, j, t:x.sets[j]}; } return null; };
const touch = () => { S.finishArmed = false; saveSession(S.cur); emit(); };
export function adjust(i, j, field, delta) { const x = S.cur.exercises[i], t = x.sets[j]; if (field === 'w') t.w = Math.max(0, +(t.w + delta * stepOf(x.id, x.unit)).toFixed(2)); else t.r = Math.max(0, t.r + delta); S.finishArmed = false; emit(); }
export function setValue(i, j, field, v) { const t = S.cur.exercises[i].sets[j]; if (v != null && v >= 0) t[field] = field === 'r' ? Math.round(v) : v; touch(); }
export const commit = () => { if (S.cur) saveSession(S.cur); };
export function setRir(i, j, v) { const t = S.cur.exercises[i].sets[j]; t.rir = t.rir === v ? null : v; buzz(15); touch(); }
export function addExercise(id, toRoutine) {
  const week = S.cur.week, p = plan(id, Math.min(week, 4)), t = targetFor(id, week), unit = unitOf(id);
  S.cur.exercises.push({id, slot:id, unit, lo:p.lo, hi:p.hi, target:{w:t.w, reps:t.reps, why:t.why}, pain:null, added:true,
    sets:Array.from({length:p.sets}, (_, j) => ({w:t.w, r:prefillR(id, unit, j, p), done:false, doneAt:null, gapSec:null, tip:null}))});
  if (toRoutine) { const base = S.settings.routine?.days?.length ? S.settings.routine : JSON.parse(JSON.stringify({days:days()})), d = base.days.find(o => o.key === S.cur.day);
    if (d && !d.items.some(it => it.id === id)) { d.items.push({id, sets:null, tier:tierOf(S.cur.course || 60)}); S.settings.routine = base; saveSettings(); } }
  S.sheet = null; S.scrollTick++; toast(`${EX[id].name} 추가했어요${toRoutine ? ' · 루틴에도 저장' : ''}`); touch();
}
export function saveProtein(v, add) {
  const date = ymd(new Date()), cur = proteinOf(date), val = Math.max(0, Math.round(add ? cur + v : v));
  if (!(val >= 0 && val < 600)) { toast('단백질을 g으로 입력해 주세요'); return false; }
  const e = {schema:SCHEMA, date, protein:val};
  S.nutrition = S.nutrition.filter(o => o.date !== date).concat(e).sort((a, c) => a.date.localeCompare(c.date));
  saveDoc('nutrition/' + date, () => e, 400); emit(); return true;
}
export function toggleSet(i, j) {
  const x = S.cur.exercises[i], t = x.sets[j];
  t.done = !t.done;
  if (!t.done) { t.doneAt = null; t.gapSec = null; t.tip = null; t.rir = null; return touch(); }
  const now = new Date(); t.doneAt = now.toISOString();
  const prev = S.cur.exercises.flatMap(y => y.sets).filter(s => s !== t && s.done && s.doneAt).map(s => new Date(s.doneAt)).sort((p, q) => q - p)[0];
  t.gapSec = prev ? Math.round((now - prev) / 1000) : null;
  for (let k = j + 1; k < x.sets.length; k++) if (!x.sets[k].done) { x.sets[k].w = t.w; break; }
  buzz(25);
  if (prsIn(S.cur).has(t)) { toast.success(`신기록! ${EX[x.id].name} ${wTxt(x.id, x.unit, t.w)} × ${t.r}회`); buzz([40, 60, 40]); S.celebrate++; }
  const finishedEx = x.sets.every(s => s.done);
  if (nextSet()) startTimer(EX[x.id].rest); else stopTimer();
  if (finishedEx) { S.expanded.delete(i); S.scrollTick++; if (!nextSet() && !S.focus) toast('모든 세트 완료! 아래에서 운동 완료를 눌러 주세요'); }
  touch();
}
/* 대체 기구로 바꾸기: 아직 시작 전이면 그대로 교체, 이미 몇 세트 했으면 남은 세트만 새 기구로 이어서 */
export function switchTo(i, nid) {
  const x = S.cur.exercises[i]; if (!EX[nid] || nid === x.id) return;
  const done = x.sets.filter(t => t.done);
  if (!done.length) { exAction(i, 'swap', nid); toast(`${EX[nid].name}(으)로 바꿨어요`); return; }
  const left = x.sets.length - done.length; if (!left) return;
  x.sets = done;
  const p = plan(nid, Math.min(S.cur.week, 4)), t = targetFor(nid, S.cur.week), unit = unitOf(nid);
  S.cur.exercises.splice(i + 1, 0, {id:nid, slot:x.slot || x.id, unit, lo:p.lo, hi:p.hi, target:{w:t.w, reps:t.reps, why:t.why}, pain:null, added:true,
    sets:Array.from({length:left}, (_, j) => ({w:t.w, r:prefillR(nid, unit, j, p), done:false, doneAt:null, gapSec:null, tip:null}))});
  S.expanded = new Set(); S.openAlt = new Set();
  toast(`남은 ${left}세트는 ${EX[nid].name}(으)로 이어서 해요`); touch();
}
export function exAction(i, a, arg) {
  const x = S.cur.exercises[i];
  if (a === 'expand') { S.expanded.add(i); return emit(); }
  if (a === 'collapse') { S.expanded.delete(i); return emit(); }
  if (a === 'alts') { S.openAlt.has(i) ? S.openAlt.delete(i) : S.openAlt.add(i); return emit(); }
  if (a === 'swap') { const nid = arg; if (!EX[nid] || x.sets.some(t => t.done)) return; x.slot = x.slot || x.id; x.id = nid; x.unit = unitOf(nid); const p = plan(nid, Math.min(S.cur.week, 4)); x.lo = p.lo; x.hi = p.hi; const t = targetFor(nid, S.cur.week); x.target = {w:t.w, reps:t.reps, why:t.why}; x.sets.forEach((s, j) => { s.w = t.w; s.r = prefillR(nid, x.unit, j, p); }); S.openAlt.delete(i); toast(`${EX[nid].name}(으)로 바꿨어요`); }
  if (a === 'pain') x.pain = x.pain === arg ? null : arg;
  if (a === 'unit') { x.unit = x.unit === 'pin' ? 'kg' : 'pin'; S.settings.units[x.id] = x.unit; saveSettings(); const t = targetFor(x.id, S.cur.week); x.target = {w:t.w, reps:t.reps, why:t.why}; x.sets.forEach(s => s.w = t.w); toast(x.unit === 'pin' ? '이 기구는 핀 칸수로 기록해요' : '이 기구는 kg으로 기록해요'); }
  if (a === 'pump') { x.pump = x.pump === arg ? null : arg; }
  if (a === 'type') { const t = x.sets[arg]; t.type = !t.type ? 'w' : t.type === 'w' ? 'd' : undefined; if (!t.type) delete t.type; }
  if (a === 'warmup') { const st = stepOf(x.id, x.unit), base = x.target.w || x.sets[0].w, rnd = v => Math.max(0, Math.round(v / st) * st);
    x.sets.unshift({w:rnd(base * .5), r:10, type:'w', done:false, doneAt:null, gapSec:null, tip:null}, {w:rnd(base * .7), r:5, type:'w', done:false, doneAt:null, gapSec:null, tip:null}); toast('워밍업 2세트를 추가했어요'); }
  if (a === 'skip') { x.skipped = true; S.openAlt.delete(i); S.scrollTick++; if (!nextSet()) stopTimer(); toast(`${EX[x.id].name} 건너뛰었어요`); }
  if (a === 'unskip') { x.skipped = false; x.skipReason = null; }
  if (a === 'reason') x.skipReason = x.skipReason === arg ? null : arg;
  if (a === 'drop') {
    const id = x.slot || x.id, base = S.settings.routine?.days?.length ? S.settings.routine : JSON.parse(JSON.stringify({days:days()}));
    const d = base.days.find(o => o.key === S.cur.day);
    if (d && d.items.length > 1) { d.items = d.items.filter(it => it.id !== id); S.settings.routine = base; saveSettings(); x.dropped = true; toast(`다음부터 ${d.name}에서 뺐어요. 설정 > 루틴 편집에서 되돌릴 수 있어요`); }
    else toast('루틴에 종목이 하나뿐이라 뺄 수 없어요');
  }
  if (a === 'add') { const l = x.sets[x.sets.length - 1]; x.sets.push({w:l.w, r:l.r, done:false, doneAt:null, gapSec:null, tip:null}); }
  if (a === 'del') x.sets.pop();
  touch();
}
export function finishSession() {
  const cur = S.cur;
  if (!cur.exercises.some(x => x.sets.some(t => t.done))) { toast('완료한 세트가 없어요. 그만두려면 운동 취소를 눌러 주세요'); return; }
  const undone = cur.exercises.reduce((a, x) => a + (x.skipped ? 0 : x.sets.filter(t => !t.done).length), 0);
  if (undone && !S.finishArmed) { S.finishArmed = true; return emit(); }
  S.cur = null; S.finishArmed = false; stopTimer(); keepAwake(false);
  cur.skipped = cur.exercises.filter(x => x.skipped).map(x => ({id:x.id, reason:x.skipReason || null, dropped:!!x.dropped}));
  cur.exercises.forEach(x => x.sets = x.sets.filter(t => t.done));
  cur.exercises = cur.exercises.filter(x => x.sets.length);
  cur.endedAt = new Date().toISOString(); cur.durationSec = Math.round((new Date(cur.endedAt) - new Date(cur.startedAt)) / 1000);
  cur.status = 'done'; cur.stats = stats(cur);
  if (cur.week >= 2) { const by = {}; cur.exercises.forEach(x => { if (x.pump) (by[EX[x.id].part] = by[EX[x.id].part] || []).push(x.pump); });
    const adj = S.settings.volAdj = {...(S.settings.volAdj || {})}, so = cur.briefing?.soreness || {};
    Object.entries(by).forEach(([p, a]) => { const m = mean(a); if (m <= 1.5 && !so[p] && (adj[p] || 0) < 3) { adj[p] = (adj[p] || 0) + 1; logAdj(p, 1, '펌핑 약·근육통 없음'); } });
    saveSettings(); }
  saveSession(cur, 0); buzz([30, 50, 30]);
  if (S.reloadAfter) { S.reloadAfter = false; setTimeout(() => { if (!S.cur) loadAll().then(emit); }, 1500); }
  S.sheet = {mode:'session', sid:cur.id, fresh:true}; S.focus = false; emit();
}
export async function cancelSession() {
  if (!S.cancelArmed) { S.cancelArmed = true; emit(); setTimeout(() => { S.cancelArmed = false; emit(); }, 4000); return; }
  const s = S.cur; S.cur = null; S.cancelArmed = false; stopTimer(); keepAwake(false);
  S.sessions = S.sessions.filter(o => o !== s); emit();
  await delDoc('sessions/' + s.id); toast('이번 운동을 취소했어요');
}

/* ───────── 화면 켜짐·소리·타이머 ───────── */
let wl = null;
export async function keepAwake(on) { try { if (on && !wl && navigator.wakeLock) { wl = await navigator.wakeLock.request('screen'); wl.addEventListener('release', () => { wl = null; }); } if (!on && wl) { await wl.release(); wl = null; } } catch (e) { wl = null; } }
let actx = null;
if (typeof document !== 'undefined') document.addEventListener('click', () => { try { if (!actx) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) actx = new AC(); } if (actx?.state === 'suspended') actx.resume(); } catch (e) {} }, true);
export function beep(kind = 'end') { if (!actx || !S.settings.sound) return; try { const seq = kind === 'warn' ? [[0, 660]] : [[0, 880], [.28, 880], [.56, 1175]]; seq.forEach(([d, f]) => { const o = actx.createOscillator(), g = actx.createGain(), t0 = actx.currentTime + d; o.frequency.value = f; g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(kind === 'warn' ? .22 : .3, t0 + .02); g.gain.exponentialRampToValueAtTime(.0001, t0 + (kind === 'warn' ? .15 : .2)); o.connect(g).connect(actx.destination); o.start(t0); o.stop(t0 + .25); }); } catch (e) {} }

/* ───────── 휴식 타이머 ─────────
   마감 시각(end)만 저장하고 0.25초마다 확인합니다. 화면(집중 모드·하단 바)이 없어도 여기서 알림이 울립니다.
   10초 전: 짧은 소리 + 진동 / 끝: 소리 3번 + 긴 진동 / 폰 상태창: 남은 시간 알림(설정에서 켜기) */
let tick = null, lastNote = 0;
const nextTxt = () => { const n = S.cur ? nextSet() : null; return n ? `다음 · ${EX[n.x.id].name} ${n.j + 1}세트 ${wTxt(n.x.id, n.x.unit, n.t.w)} × ${n.t.r}회` : ''; };
const swReg = () => ('serviceWorker' in navigator) ? navigator.serviceWorker.getRegistration().catch(() => null) : Promise.resolve(null);
export const notifyOk = () => typeof Notification !== 'undefined' && Notification.permission === 'granted' && S.settings.restNotify !== false;
async function restNote(kind) {
  if (!notifyOk()) return;
  const reg = await swReg(); if (!reg?.showNotification) return;
  const T = S.timer, left = Math.max(0, Math.ceil((T.end - Date.now()) / 1000)), endAt = new Date(T.end);
  const title = kind === 'done' ? '휴식 끝! 다음 세트 시작하세요' : kind === 'warn' ? `10초 남았어요 · ${pad(endAt.getHours())}:${pad(endAt.getMinutes())}:${pad(endAt.getSeconds())}` : `휴식 중 · ${Math.floor(left / 60)}:${pad(left % 60)} 남음`;
  try {
    await reg.showNotification(title, {tag:'rest', body:nextTxt() || (kind === 'done' ? '운동을 이어가요' : `${pad(endAt.getHours())}:${pad(endAt.getMinutes())}:${pad(endAt.getSeconds())}에 끝나요`),
      icon:'icon-192.png', badge:'favicon.png', timestamp:T.end, renotify:kind !== 'tick', silent:kind === 'tick', requireInteraction:kind !== 'done',
      vibrate:kind === 'done' ? [200, 100, 200] : kind === 'warn' ? [80] : undefined, data:{url:location.href}});
  } catch (e) {}
}
async function closeNote() { const reg = await swReg(); try { (await reg?.getNotifications({tag:'rest'}))?.forEach(n => n.close()); } catch (e) {} }
function loop() {
  const T = S.timer; if (!T.running) { clearInterval(tick); tick = null; return; }
  if (T.done) return;
  const left = (T.end - Date.now()) / 1000;
  if (left <= 0) return timerDone();
  if (left <= 10 && !T.warned) { T.warned = true; beep('warn'); buzz(80); restNote('warn'); emit(); }
  else if (Date.now() - lastNote > 5000 && left > 10) { lastNote = Date.now(); restNote('tick'); }
}
export async function askNotify() {
  if (typeof Notification === 'undefined') { toast('이 브라우저는 알림을 지원하지 않아요'); return false; }
  let p = Notification.permission; if (p === 'default') { try { p = await Notification.requestPermission(); } catch (e) {} }
  if (p === 'granted') { S.settings.restNotify = true; saveSettings(); emit(); return true; }
  toast('알림이 꺼져 있어요. 폰 설정 → 앱 → 알림에서 켜 주세요'); S.settings.restNotify = false; saveSettings(); emit(); return false;
}
export function startTimer(sec) {
  S.timer = {...S.timer, end:Date.now() + sec * 1000, total:sec, running:true, done:false, warned:sec <= 10};
  lastNote = 0; if (!tick) tick = setInterval(loop, 250);
  if (S.settings.restNotify == null && typeof Notification !== 'undefined' && Notification.permission === 'default' && !S.askedNotify) { S.askedNotify = true; askNotify(); }
  emit(); loop();
}
export function stopTimer() { S.timer = {...S.timer, running:false, done:false}; closeNote(); emit(); }
export function addTimer(sec = 10) {
  const T = S.timer;
  if (T.running && !T.done) {
    const left = (T.end - Date.now()) / 1000, nl = Math.max(5, left + sec);
    T.end = Date.now() + nl * 1000; T.total = Math.max(T.total + sec, nl); if (nl > 10) T.warned = false; lastNote = 0; emit(); loop();
  } else if (sec > 0) startTimer(sec);
}
/* 직접 휴식 시작: 방금 한(또는 다음) 종목의 권장 휴식으로 */
export function restNow() { const n = nextSet(), x = n?.x || S.cur?.exercises.filter(e => e.sets.some(t => t.done)).pop(); startTimer(x ? EX[x.id].rest : 90); }
export function timerDone() { if (!S.timer.running || S.timer.done) return; S.timer.done = true; beep('end'); buzz([300, 120, 300, 120, 300]); restNote('done'); emit(); setTimeout(() => { if (S.timer.done) { S.timer = {...S.timer, running:false, done:false}; emit(); } }, 12000); }

/* ───────── 시트·기록 관리 ───────── */
export function openSheet(sheet) { S.sheet = sheet; S.delArmed = ''; emit(); }
export function closeSheet() { S.sheet = null; S.edit = null; S.rbuf = null; emit(); }
export async function deleteSession(s) {
  if (S.delArmed !== s.id) { S.delArmed = s.id; emit(); setTimeout(() => { if (S.delArmed === s.id) { S.delArmed = ''; emit(); } }, 4000); return; }
  S.delArmed = ''; S.sessions = S.sessions.filter(o => o !== s); S.sheet = null; emit(); toast('기록을 삭제했어요'); await delDoc('sessions/' + s.id);
}
export function newManual() {
  const date = ymd(new Date()), day = nextDay(), D = dayOf(day), week = progWeek(date);
  const s = {schema:SCHEMA, id:'', date, day, dayName:D.name, week, course:60, status:'done', startedAt:new Date(date + 'T19:00').toISOString(), endedAt:new Date(date + 'T20:00').toISOString(), durationSec:3600, briefing:null, report:null, manual:true,
    exercises:itemsFor(day, 60).map(it => { const p = planFor(it, week), t = targetFor(it.id, week); return {id:it.id, slot:it.id, unit:unitOf(it.id), lo:p.lo, hi:p.hi, target:{w:t.w, reps:t.reps, why:t.why}, pain:null, sets:Array.from({length:p.sets}, () => ({w:t.w, r:t.reps || p.hi, done:true, doneAt:null, gapSec:null, tip:null}))}; })};
  S.edit = {buf:s, isNew:true, err:'', form:{date, day, start:'19:00', end:'20:00'}}; S.sheet = {mode:'edit'}; emit();
}
export function openEdit(s) { const b = JSON.parse(JSON.stringify(cleanS(s))); S.edit = {buf:b, isNew:false, err:'', form:{date:b.date, day:b.day, start:hm(b.startedAt), end:hm(b.endedAt)}}; S.sheet = {mode:'edit'}; emit(); }
export function editAddExercise(id) { const f = S.edit.form, wk = progWeek(f.date || S.edit.buf.date), p = plan(id, Math.min(wk, 4)), tg = targetFor(id, wk); S.edit.buf.exercises.push({id, slot:id, unit:unitOf(id), lo:p.lo, hi:p.hi, target:{w:tg.w, reps:tg.reps, why:tg.why}, pain:null, sets:Array.from({length:p.sets}, () => ({w:tg.w, r:tg.reps || p.hi, done:true, doneAt:null, gapSec:null, tip:null}))}); emit(); }
export async function saveEdit() {
  const E = S.edit, b = E.buf, f = E.form;
  const fail = m => { E.err = m; emit(); };
  if (!f.date || !f.start || !f.end) return fail('날짜와 시작·종료 시각을 입력해 주세요.');
  if (f.date > ymd(new Date())) return fail('미래 날짜는 기록할 수 없어요.');
  const st = new Date(`${f.date}T${f.start}`), en = new Date(`${f.date}T${f.end}`);
  if (en < st) return fail('종료 시각이 시작보다 빨라요.');
  b.exercises.forEach(x => { x.sets = x.sets.filter(t => num(t.w) != null && t.w >= 0 && num(t.r) != null && t.r > 0).map(t => ({...t, w:+t.w, r:Math.round(+t.r), done:true})); });
  b.exercises = b.exercises.filter(x => x.sets.length);
  if (!b.exercises.length) return fail('세트가 하나 이상 있어야 해요.');
  if (b.date !== f.date) b.exercises.forEach(x => x.sets.forEach(t => { t.doneAt = null; t.gapSec = null; }));
  b.date = f.date; b.day = f.day; b.dayName = dayOf(f.day) ? dayOf(f.day).name : b.dayName; b.startedAt = st.toISOString(); b.endedAt = en.toISOString();
  b.durationSec = Math.round((en - st) / 1000); b.week = progWeek(f.date); b.status = 'done'; b.stats = stats(b);
  if (E.isNew) { b.id = 's' + f.date.replace(/-/g, '') + '-' + f.start.replace(':', '') + 'm' + Math.random().toString(36).slice(2, 5); S.sessions.push(b); if (!S.settings.startDate || f.date < S.settings.startDate) { S.settings.startDate = f.date; saveSettings(); } }
  else { b.editedAt = new Date().toISOString(); const k = S.sessions.findIndex(o => o.id === b.id); if (k >= 0) S.sessions[k] = b; }
  sortSessions(); await saveSession(b, 0);
  toast(E.isNew ? '지난 운동을 추가했어요' : '기록을 수정했어요');
  S.edit = null; S.sheet = {mode:'session', sid:b.id}; emit();
}
export function openRoutine() { S.rbuf = JSON.parse(JSON.stringify({days:days()})); S.rbuf.err = ''; S.sheet = {mode:'routine'}; emit(); }
export function saveRoutine() {
  if (S.rbuf.days.some(d => !d.items.length)) { S.rbuf.err = '루틴마다 운동이 하나 이상 있어야 해요.'; return emit(); }
  S.settings.routine = {days:S.rbuf.days.map(d => ({key:d.key, name:d.name.trim() || d.key, items:d.items.map(it => ({id:it.id, sets:it.sets || null, tier:it.tier || 1}))}))};
  saveSettings(); S.rbuf = null; S.sheet = null; toast('루틴을 저장했어요'); emit();
}
export function saveBody(v) {
  if (!(v > 30 && v < 200)) { toast('체중을 kg으로 입력해 주세요'); return false; }
  const date = ymd(new Date()), e = {schema:SCHEMA, date, kg:Math.round(v * 10) / 10};
  S.body = S.body.filter(o => o.date !== date).concat(e).sort((a, c) => a.date.localeCompare(c.date));
  saveDoc('body/' + date, () => e, 0); toast(`${e.kg}kg 기록했어요`); emit(); return true;
}
export function setSetting(k, v) { S.settings[k] = v; saveSettings(); emit(); }
export function setNote(id, text) { S.settings.notes = {...(S.settings.notes || {}), [id]:text.slice(0, 80)}; if (!text) delete S.settings.notes[id]; saveSettings(); emit(); }
export function setStep(id, step) { S.settings.steps = {...(S.settings.steps || {}), [id]:step}; if (step === EX[id].step) delete S.settings.steps[id]; saveSettings(); emit(); }
export function resetAdj() { S.settings.volAdj = {}; logAdj('전체', 0, '초기화'); saveSettings(); emit(); }
export const csvData = () => { const rows = [['날짜', '루틴', '종목', '기구', '세트', '종류', '무게', '단위', '횟수', '여유(RIR)', '어깨통증', '펌핑']];
  doneSessions().forEach(s => s.exercises.forEach(x => x.sets.forEach((t, j) => rows.push([s.date, dayName(s.day, s), EX[x.id].name, EX[x.id].gear, j + 1, t.type === 'w' ? '워밍업' : t.type === 'd' ? '드롭' : '일반', t.w, x.unit === 'pin' ? '칸' : 'kg', t.r, t.rir ?? '', x.pain ?? '', x.pump ?? '']))));
  return '\uFEFF' + rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n'); };
/* 같은 날 기록 합치기: 종목을 뒤에 붙이고(무게·횟수가 똑같은 종목은 건너뜀) 끝난 시각을 늘려요 */
const setsKey = x => x.id + ':' + x.sets.filter(t => t.done).map(t => t.w + 'x' + t.r).join(',');
function appendExercises(host, other) {
  const have = new Set(host.exercises.map(setsKey)); let n = 0;
  other.exercises.filter(x => EX[x.id]).forEach(x => { if (!have.has(setsKey(x))) { host.exercises.push(JSON.parse(JSON.stringify(x))); n++; } });
  const st = [host.startedAt, other.startedAt].filter(Boolean).sort()[0], en = [host.endedAt, other.endedAt].filter(Boolean).sort().pop();
  if (!host.manual && other.manual) { /* 직접 적은 쪽 시간은 추정이라 앱 기록 시간을 우선 */ } else { host.startedAt = st; }
  if (en > host.endedAt) host.endedAt = en;
  host.durationSec = Math.max(host.durationSec || 0, Math.round((new Date(host.endedAt) - new Date(host.startedAt)) / 1000));
  host.stats = stats(host); host.editedAt = new Date().toISOString();
  return n;
}
export const sameDayOthers = s => S.sessions.filter(o => o.status === 'done' && o.date === s.date && o.id !== s.id);
export async function mergeInto(hostId, otherId) {
  const host = S.sessions.find(o => o.id === hostId), other = S.sessions.find(o => o.id === otherId); if (!host || !other) return;
  const n = appendExercises(host, other);
  S.sessions = S.sessions.filter(o => o.id !== otherId); saveSession(host, 0); await delDoc('sessions/' + otherId);
  toast.success(n ? `${n}종목을 합쳤어요` : '겹치는 종목만 있어서 하나로 정리했어요'); emit();
}
export const backupData = () => JSON.stringify({app:'gym-log', schema:SCHEMA, exportedAt:new Date().toISOString(), settings:S.settings, sessions:S.sessions.map(cleanS), reports:Object.fromEntries(Object.entries(S.reports).filter(([k]) => !k.startsWith('_'))), body:S.body, nutrition:S.nutrition}, null, 2);

/* ───────── 백업·복원 ───────── */
export const backupAgeDays = () => S.settings.lastBackupAt ? Math.floor((Date.now() - new Date(S.settings.lastBackupAt)) / 864e5) : null;
export const backupDue = () => doneSessions().length > 0 && (backupAgeDays() == null || backupAgeDays() >= 7);
export async function exportBackup(share = true) {
  const r = await saveFile(`gym-backup-${ymd(new Date())}.json`, backupData(), 'application/json', share);
  if (r === 'cancelled') return toast('백업을 취소했어요');
  S.settings.lastBackupAt = new Date().toISOString(); saveSettings(); emit();
  toast.success(r === 'shared' ? '백업 파일을 보냈어요' : '백업 파일을 다운로드 폴더에 저장했어요');
}
export async function exportCsv() { const r = await saveFile(`gym-log-${ymd(new Date())}.csv`, csvData(), 'text/csv;charset=utf-8', true); if (r !== 'cancelled') toast('CSV를 내보냈어요'); }
export { saveFile };
export async function importBackup(text) {
  let d; try { d = JSON.parse(text); } catch (e) { throw new Error('JSON 백업 파일이 아니에요.'); }
  if (d?.app !== 'gym-log' || !Array.isArray(d.sessions)) throw new Error('이 앱에서 만든 백업 파일이 아니에요.');
  if (!S.db) throw new Error('저장소를 열지 못했어요.');
  if (S.cur) throw new Error('운동 중에는 복원할 수 없어요. 운동을 마친 뒤 해 주세요.');
  const W = (path, v) => S.db.doc(path).set(JSON.parse(JSON.stringify(v)));
  const sess = d.sessions.filter(s => s && s.id && Array.isArray(s.exercises) && s.status === 'done');
  const keepBackupAt = S.settings.lastBackupAt;
  if (d.settings && typeof d.settings === 'object') await W('settings/main', {...S.settings, ...d.settings, lastBackupAt:keepBackupAt, onboarded:true});
  let merged = 0;
  for (const s of sess) {
    // 추가분 파일(mergeSameDay): 같은 날 앱에 남긴 기록이 있으면 새로 만들지 않고 그 기록에 종목을 붙여요
    const host = s.mergeSameDay ? S.sessions.filter(o => o.status === 'done' && o.date === s.date && o.id !== s.id).sort((a, b) => String(b.startedAt).localeCompare(String(a.startedAt)))[0] : null;
    if (host) { const n = appendExercises(host, s); await W('sessions/' + host.id, cleanS(host)); await S.db.doc('sessions/' + s.id).delete().catch(() => {}); merged += n; continue; }
    const c = {...s}; delete c.mergeSameDay; await W('sessions/' + s.id, c);
  }
  for (const [k, r] of Object.entries(d.reports || {})) if (r && r.id && !k.startsWith('_')) await W('reports/' + r.id, r);
  for (const b of d.body || []) if (b?.date && num(b.kg)) await W('body/' + b.date, b);
  for (const n of d.nutrition || []) if (n?.date && num(n.protein) != null) await W('nutrition/' + n.date, n);
  await loadAll();
  emit();
  return {sessions:sess.length, merged, body:(d.body || []).length};
}

/* ───────── 불러오기 ───────── */
async function loadAll() {
  const [st, ss, rs, bs, ns] = await Promise.all([S.db.doc('settings/main').get(), S.db.collection('sessions').get(), S.db.collection('reports').get(), S.db.collection('body').get(), S.db.collection('nutrition').get()]);
  if (st.exists) { const d = st.data(); S.settings = {...S.settings, ...d, units:{...(d.units || {})}}; if (S.settings.routine?.days) S.settings.routine.days = S.settings.routine.days.map(dd => ({...dd, items:(dd.items || []).filter(it => EX[it.id])})).filter(dd => dd.items.length); }
  S.sessions = ss.docs.map(d => d.data()).filter(s => s && s.id && Array.isArray(s.exercises)).map(s => ({...s, exercises:s.exercises.filter(x => EX[x.id]).map(x => ({...x, sets:(x.sets || []).map(t => ({...t}))}))}));
  sortSessions();
  S.reports = {}; rs.docs.forEach(d => { const r = d.data(); if (r && r.id) S.reports[r.id] = r; });
  S.body = bs.docs.map(d => d.data()).filter(b => b && b.date && num(b.kg)).sort((a, b) => a.date.localeCompare(b.date));
  S.nutrition = ns.docs.map(d => d.data()).filter(n => n && n.date && num(n.protein) != null).sort((a, b) => a.date.localeCompare(b.date));
}
export async function boot() {
  const raw = await openStorage();
  S.db = raw ? wrapForSync(raw) : null;
  if (!S.db) { S.loaded = true; setStatus('이 브라우저에선 기록을 저장할 수 없어요. Chrome이나 삼성 인터넷으로 열어 주세요.', true); return; }
  try {
    await loadAll();
    const active = S.sessions.filter(s => s.status === 'active');
    if (active.length) { S.cur = active[active.length - 1]; keepAwake(true); }
    S.status = {text:'', warn:false};
  } catch (e) { S.status = {text:'기록을 불러오지 못했어요. 앱을 닫았다가 다시 열어 주세요.', warn:true}; }
  S.loaded = true;
  if (!S.settings.onboarded && !S.sessions.length) { S.onbStep = 0; S.sheet = {mode:'onb'}; }
  emit();
  askPersist().then(v => { S.persisted = v; emit(); });
  initSync(raw, {
    isActive:() => S.cur?.id || null,
    onStatus:st => { S.sync = st; emit(); },
    onRemote:async () => { if (S.cur) { S.reloadAfter = true; return; } await loadAll(); emit(); }
  });
}
/* ───────── GitHub 동기화 (설정 화면에서 사용) ───────── */
export async function connectSync(token, repo) { await syncConnect(token, repo); toast.success('연결했어요. 기록이 저장소에 올라갔어요'); }
export async function disconnectSync() { await syncDisconnect(); toast('동기화 연결을 끊었어요. 기록은 폰에 그대로 있어요'); }
export const syncNowFn = () => syncNow();
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { if (S.cur) keepAwake(true); emit(); } });
