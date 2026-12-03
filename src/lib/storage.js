/* 폰 안 저장소.
   IndexedDB 하나(gym-log / docs)에 문서마다 경로를 키로 저장합니다. 예: 'sessions/s20261203-1905'.
   예전 Claude 버전과 같은 모양(doc(path).get/set/delete, collection(name).get)이라 core.js는 그대로 씁니다.
   IndexedDB가 막힌 환경에선 localStorage로 내려갑니다. */
const DB_NAME = 'gym-log', STORE = 'docs', LS = 'gym-log/';
const snap = v => ({exists:v !== undefined && v !== null, data:() => v ?? undefined});

function openIdb() {
  return new Promise((res, rej) => {
    if (!('indexedDB' in window)) return rej(new Error('no idb'));
    const r = indexedDB.open(DB_NAME, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
    r.onblocked = () => rej(new Error('blocked'));
  });
}
const req = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });

function idbAdapter(db) {
  const tx = mode => db.transaction(STORE, mode).objectStore(STORE);
  const quota = e => { const err = new Error(e?.message || 'write failed'); if (e?.name === 'QuotaExceededError') err.code = 'quota_exceeded'; throw err; };
  return {
    kind:'idb',
    doc:path => ({
      get:async () => snap(await req(tx('readonly').get(path))),
      set:data => req(tx('readwrite').put(data, path)).catch(quota),
      delete:() => req(tx('readwrite').delete(path))
    }),
    collection:name => ({get:async () => {
      const range = IDBKeyRange.bound(name + '/', name + '/￿');
      const vals = await req(tx('readonly').getAll(range));
      return {docs:vals.map(snap)};
    }}),
    clear:() => req(tx('readwrite').clear())
  };
}

function lsAdapter() {
  localStorage.setItem(LS + '_probe', '1'); localStorage.removeItem(LS + '_probe');
  return {
    kind:'ls',
    doc:path => ({
      get:async () => { const v = localStorage.getItem(LS + path); return snap(v == null ? null : JSON.parse(v)); },
      set:async data => { try { localStorage.setItem(LS + path, JSON.stringify(data)); } catch (e) { const err = new Error('quota'); err.code = 'quota_exceeded'; throw err; } },
      delete:async () => localStorage.removeItem(LS + path)
    }),
    collection:name => ({get:async () => {
      const docs = [];
      for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k?.startsWith(LS + name + '/')) docs.push(snap(JSON.parse(localStorage.getItem(k)))); }
      return {docs};
    }}),
    clear:async () => { Object.keys(localStorage).filter(k => k.startsWith(LS)).forEach(k => localStorage.removeItem(k)); }
  };
}

export async function openStorage() {
  try { return idbAdapter(await openIdb()); }
  catch (e) { try { return lsAdapter(); } catch (e2) { return null; } }
}

/* 브라우저가 공간이 부족해도 이 앱 데이터를 지우지 않도록 요청 (설치한 앱은 대부분 허용됨) */
export async function askPersist() {
  try {
    if (!navigator.storage?.persist) return null;
    if (await navigator.storage.persisted()) return true;
    return await navigator.storage.persist();
  } catch (e) { return null; }
}

/* 파일 저장: 폰에선 공유 시트(카톡 나에게·드라이브), 안 되면 다운로드 */
export async function saveFile(filename, data, type, preferShare) {
  const blob = data instanceof Blob ? data : new Blob([data], {type});
  if (preferShare) {
    try {
      const file = new File([blob], filename, {type:blob.type || type});
      if (navigator.canShare?.({files:[file]})) { await navigator.share({files:[file], title:filename}); return 'shared'; }
    } catch (e) { if (e?.name === 'AbortError') return 'cancelled'; }
  }
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  return 'downloaded';
}

export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; }
  catch (e) {
    try { const t = document.createElement('textarea'); t.value = text; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); const ok = document.execCommand('copy'); t.remove(); return ok; }
    catch (e2) { return false; }
  }
}
