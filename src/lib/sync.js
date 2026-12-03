/* GitHub 동기화 (로컬 우선)
   - 기록은 언제나 폰(IndexedDB)에 먼저 저장되고, 인터넷이 될 때 비공개 저장소로 올라갑니다.
   - 저장소 구조: settings/main.json, sessions/<id>.json, reports/<id>.json, body/<날짜>.json, nutrition/<날짜>.json
     (앱의 저장 경로 + .json). 사람이나 Claude가 저장소 파일을 고치면 다음 동기화 때 폰으로 내려옵니다.
   - 올릴 때는 Git Data API로 바뀐 파일을 한 커밋에 묶고, 내려받을 때는 파일 해시(sha)가 달라진 것만 받습니다.
   - 같은 파일을 양쪽에서 고쳤으면 더 나중에 고친 쪽(_u 시각)을 남깁니다. 운동 중인 기록은 내려받아 덮어쓰지 않습니다.
   - 설정(토큰·저장소)과 동기화 색인은 '_sync/' 경로에 폰에만 저장하고, 저장소로 올리지 않습니다. */
const SYNCED = /^(settings\/main|sessions\/[^/]+|reports\/[^/]+|body\/[^/]+|nutrition\/[^/]+)$/;
const COLLECTIONS = ['sessions', 'reports', 'body', 'nutrition'];
const API = 'https://api.github.com';

let raw = null, cfg = null, idx = {files:{}}, busy = false, again = false, timer = null;
let hooks = {onRemote:() => {}, onStatus:() => {}, isActive:() => null};
export const syncState = {connected:false, repo:'', lastSync:null, busy:false, error:'', pending:0};

const report = () => { syncState.connected = !!cfg?.token; syncState.repo = cfg?.repo || ''; syncState.lastSync = idx.lastSync || null; syncState.busy = busy;
  syncState.pending = Object.values(idx.files).filter(f => f.dirty).length; hooks.onStatus({...syncState}); };
const saveIdx = () => raw.doc('_sync/index').set(idx).catch(() => {});

/* 저장소 어댑터를 감싸서, 기록 문서를 저장·삭제할 때 '올릴 것'으로 표시 */
export function wrapForSync(adapter) {
  return {...adapter, doc:path => {
    const d = adapter.doc(path);
    if (!SYNCED.test(path)) return d;
    return {get:d.get, set:async data => { await d.set(data); mark(path, false); }, delete:async () => { await d.delete(); mark(path, true); }};
  }};
}
function mark(path, del) {
  const f = idx.files[path] || {};
  idx.files[path] = {...f, dirty:true, del, u:Date.now()};
  saveIdx(); report(); schedule();
}

export async function initSync(rawAdapter, h) {
  raw = rawAdapter; hooks = {...hooks, ...h};
  try { cfg = (await raw.doc('_sync/config').get()).data() || null; } catch (e) { cfg = null; }
  try { idx = (await raw.doc('_sync/index').get()).data() || {files:{}}; } catch (e) { idx = {files:{}}; }
  if (!idx.files) idx.files = {};
  report();
  if (typeof window !== 'undefined') {
    window.addEventListener('online', () => schedule(500));
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') schedule(300); });
  }
  if (cfg?.token) schedule(800);
}

export function schedule(ms) {
  if (!cfg?.token) return;
  clearTimeout(timer);
  timer = setTimeout(() => syncNow().catch(() => {}), ms ?? (hooks.isActive() ? 30000 : 4000));
}

/* ───────── GitHub API ───────── */
async function gh(method, path, body) {
  const r = await fetch(API + path, {method, cache:'no-store', headers:{Authorization:'Bearer ' + cfg.token, Accept:'application/vnd.github+json', 'X-GitHub-Api-Version':'2022-11-28', ...(body ? {'Content-Type':'application/json'} : {})}, body:body ? JSON.stringify(body) : undefined});
  if (!r.ok) { const e = new Error('GitHub ' + r.status); e.status = r.status; try { e.detail = (await r.json()).message; } catch (x) {} throw e; }
  return r.status === 204 ? null : r.json();
}
const repoPath = p => `/repos/${cfg.repo}${p}`;
const enc = new TextEncoder(), dec = new TextDecoder();
const b64encode = s => { const b = enc.encode(s); let out = ''; for (let i = 0; i < b.length; i += 0x8000) out += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(out); };
const b64decode = s => dec.decode(Uint8Array.from(atob(s.replace(/\s/g, '')), c => c.charCodeAt(0)));
async function blobSha(text) { // git이 계산하는 것과 같은 blob 해시
  const body = enc.encode(text), head = enc.encode(`blob ${body.length}\0`), all = new Uint8Array(head.length + body.length);
  all.set(head); all.set(body, head.length);
  return [...new Uint8Array(await crypto.subtle.digest('SHA-1', all))].map(x => x.toString(16).padStart(2, '0')).join('');
}
const README = `# 운동 기록 데이터 (자동 동기화)

인수의 운동 기록 앱(https://secuinsu-blip.github.io/gym-log/)이 자동으로 저장하는 비공개 저장소예요.

- sessions/<id>.json : 운동 1회 (exercises[].sets[] = {w 무게, r 횟수, done, rir 남긴 횟수})
- settings/main.json : 루틴·단위·메모 등 설정
- body/<날짜>.json : 체중, nutrition/<날짜>.json : 단백질
- _u : 마지막으로 고친 시각(ms). 파일을 고치면 이 값을 현재 시각으로 바꿔 주세요.

운동 ID와 이름은 앱 저장소의 src/lib/data.js(EX)를 참고하세요. 파일 이름(경로)과 필드 이름은 바꾸지 마세요.
`;

async function getHead() {
  try { const ref = await gh('GET', repoPath(`/git/ref/heads/${cfg.branch}`)); return ref.object.sha; }
  catch (e) {
    if (e.status !== 404 && e.status !== 409) throw e;
    // 빈 저장소: 첫 커밋(README)을 만들어 둠
    await gh('PUT', repoPath('/contents/README.md'), {message:'운동 기록 저장소 시작', content:b64encode(README), branch:cfg.branch});
    const ref = await gh('GET', repoPath(`/git/ref/heads/${cfg.branch}`)); return ref.object.sha;
  }
}

/* ───────── 동기화 ───────── */
export async function syncNow() {
  if (!cfg?.token || !raw) return;
  if (busy) { again = true; return; }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) { syncState.error = '오프라인이에요. 인터넷이 되면 자동으로 올라가요.'; report(); return; }
  busy = true; syncState.error = ''; report();
  let changed = false;
  try {
    for (let attempt = 0; attempt < 3; attempt++) {
      const head = await getHead();
      const commit = await gh('GET', repoPath(`/git/commits/${head}`));
      const tree = await gh('GET', repoPath(`/git/trees/${commit.tree.sha}?recursive=1`));
      const remote = {};
      (tree.tree || []).forEach(t => { if (t.type === 'blob' && t.path.endsWith('.json')) { const p = t.path.slice(0, -5); if (SYNCED.test(p)) remote[p] = t.sha; } });
      const active = hooks.isActive(), locked = p => active && p === 'sessions/' + active;

      // 1) 내려받기: 저장소에서 바뀐 파일
      for (const [p, sha] of Object.entries(remote)) {
        const f = idx.files[p];
        if (f?.sha === sha || locked(p)) continue;
        const blob = await gh('GET', repoPath(`/git/blobs/${sha}`));
        let data; try { data = JSON.parse(b64decode(blob.content)); } catch (e) { continue; }
        if (f?.dirty && (f.u || 0) >= (data._u || 1)) { idx.files[p] = {...f, sha}; continue; } // 폰 쪽이 더 최근 → 나중에 올림
        await raw.doc(p).set(data); idx.files[p] = {sha}; changed = true;
      }
      // 저장소에서 지워진 파일
      for (const [p, f] of Object.entries(idx.files)) {
        if (f.sha && !(p in remote) && !f.dirty && !locked(p)) { await raw.doc(p).delete(); delete idx.files[p]; changed = true; }
      }

      // 2) 올리기: 폰에서 바뀐 파일을 한 커밋으로
      const dirty = Object.entries(idx.files).filter(([, f]) => f.dirty);
      if (!dirty.length) break;
      const entries = [], after = [];
      for (const [p, f] of dirty) {
        if (f.del) { if (p in remote) entries.push({path:p + '.json', mode:'100644', type:'blob', sha:null}); after.push([p, f.u, null]); continue; }
        const snap = await raw.doc(p).get(); if (!snap.exists) { after.push([p, f.u, null]); continue; }
        const text = JSON.stringify({...snap.data(), _u:f.u || Date.now()}, null, 1) + '\n';
        const sha = await blobSha(text);
        if (remote[p] !== sha) entries.push({path:p + '.json', mode:'100644', type:'blob', content:text});
        after.push([p, f.u, sha]);
      }
      if (entries.length) {
        const nt = await gh('POST', repoPath('/git/trees'), {base_tree:commit.tree.sha, tree:entries});
        const nc = await gh('POST', repoPath('/git/commits'), {message:`운동 기록 동기화 (${entries.length}개)`, tree:nt.sha, parents:[head]});
        try { await gh('PATCH', repoPath(`/git/refs/heads/${cfg.branch}`), {sha:nc.sha}); }
        catch (e) { if (e.status === 422 || e.status === 409) continue; throw e; } // 그 사이 저장소가 바뀜 → 다시
      }
      for (const [p, u, sha] of after) {
        const cur = idx.files[p];
        if (cur && cur.u !== u) { idx.files[p] = {...cur, sha:sha ?? cur.sha}; continue; } // 올리는 중에 또 바뀜 → 다음에 다시
        if (sha) idx.files[p] = {sha}; else delete idx.files[p];
      }
      break;
    }
    idx.lastSync = new Date().toISOString(); await saveIdx();
  } catch (e) {
    syncState.error = e.status === 401 ? '토큰이 만료됐거나 잘못됐어요. 설정에서 다시 연결해 주세요.'
      : e.status === 403 ? '저장소에 쓸 권한이 없어요. 토큰 권한(Contents: Read and write)을 확인해 주세요.'
      : e.status === 404 ? '저장소를 찾을 수 없어요. 이름과 토큰의 저장소 선택을 확인해 주세요.'
      : '동기화하지 못했어요. 잠시 뒤 자동으로 다시 해요.';
    if (!e.status) setTimeout(() => schedule(), 60000);
  } finally {
    busy = false; report();
    if (changed) hooks.onRemote();
    if (again) { again = false; schedule(1000); }
  }
}

/* ───────── 연결·해제 ───────── */
export async function connect(token, repo) {
  token = token.trim(); repo = repo.trim().replace(/^https?:\/\/github\.com\//, '').replace(/\.git$/, '').replace(/\/$/, '');
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) throw new Error('저장소는 "아이디/저장소이름" 형식으로 적어 주세요.');
  const prev = cfg; cfg = {token, repo, branch:'main'};
  let info;
  try { info = await gh('GET', `/repos/${repo}`); }
  catch (e) { cfg = prev; throw new Error(e.status === 401 ? '토큰이 올바르지 않아요.' : e.status === 404 ? '저장소를 찾을 수 없어요. 토큰에서 이 저장소를 선택했는지 확인해 주세요.' : '연결하지 못했어요. 인터넷 연결을 확인해 주세요.'); }
  if (!info.private) { cfg = prev; throw new Error('공개 저장소예요. 기록이 모두에게 보이니 비공개(Private) 저장소로 연결해 주세요.'); }
  if (info.permissions && info.permissions.push === false) { cfg = prev; throw new Error('이 토큰으로는 저장소에 쓸 수 없어요. Contents: Read and write 권한을 줘 주세요.'); }
  cfg.branch = info.default_branch || 'main';
  await raw.doc('_sync/config').set(cfg);
  // 폰에 이미 있는 기록을 처음 한 번 모두 올림(저장소에 같은 파일이 있으면 저장소 쪽이 우선: u=0)
  if (prev?.repo !== repo) idx = {files:{}};
  const paths = ['settings/main'];
  for (const c of COLLECTIONS) { const snap = await raw.collection(c).get(); snap.docs.forEach(d => { const v = d.data(); const id = c === 'body' || c === 'nutrition' ? v?.date : v?.id; if (id) paths.push(`${c}/${id}`); }); }
  for (const p of paths) if (!idx.files[p]) idx.files[p] = {dirty:true, del:false, u:0};
  await saveIdx(); report();
  await syncNow();
  if (syncState.error) throw new Error(syncState.error);
}
export async function disconnect() {
  cfg = null; idx = {files:{}};
  await raw.doc('_sync/config').delete().catch(() => {}); await raw.doc('_sync/index').delete().catch(() => {});
  report();
}
