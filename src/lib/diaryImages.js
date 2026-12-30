// ──────────────────────────────────────────────────────────────────────────────
// lib/diaryImages.js
// 일기 사진 저장소. 사진은 localStorage(약 5MB)에 넣기엔 커서 IndexedDB에 두고,
// 동기화를 쓰면 사진 한 장당 Firestore 문서 하나(img-{id})로 올립니다.
// ──────────────────────────────────────────────────────────────────────────────
import { doc, getDoc, setDoc, deleteDoc } from 'firebase/firestore';
import { getDb } from '@/lib/firebaseClient';
import { getSyncCode } from '@/lib/sync';

const MAX_SIDE = 1280;
const MAX_CHARS = 700_000; // Firestore 문서 한도(1MB)보다 작게

const STORE = 'images';

function run(mode, fn) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('kang-deok-boo-diary', 1);
    open.onupgradeneeded = () => open.result.createObjectStore(STORE, { keyPath: 'id' });
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction(STORE, mode);
      const req = fn(tx.objectStore(STORE));
      tx.oncomplete = () => { db.close(); resolve(req.result); };
      tx.onerror = () => { db.close(); reject(tx.error); };
    };
  });
}

const remoteDoc = (db, code, id) => doc(db, 'syncs', code, 'keys', `img-${id}`);

// 긴 변 MAX_SIDE 이하의 JPEG data URL로 줄입니다.
export async function compressImage(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    let scale = Math.min(1, MAX_SIDE / Math.max(img.width, img.height));
    for (;;) {
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const data = canvas.toDataURL('image/jpeg', 0.8);
      if (data.length <= MAX_CHARS) return data;
      scale *= 0.75;
    }
  } finally {
    URL.revokeObjectURL(url);
  }
}

// 아직 지금의 동기화 코드로 올라가지 않은 사진이면 올립니다.
function upload(record) {
  const code = getSyncCode();
  const db = getDb();
  if (!code || !db || record.uploadedTo === code) return;
  // 오프라인이면 끝나지 않을 수 있으므로 기다리지 않습니다.
  setDoc(remoteDoc(db, code, record.id), { value: record.data, updatedAt: new Date().toISOString() })
    .then(() => run('readonly', (s) => s.get(record.id)))
    .then((current) => current && run('readwrite', (s) => s.put({ ...current, uploadedTo: code })))
    .catch((e) => console.warn('사진 업로드 실패:', e));
}

export async function addImage(data) {
  const record = { id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, data };
  await run('readwrite', (s) => s.put(record));
  upload(record);
  return record.id;
}

// 이 기기에 없으면 클라우드에서 받아 저장해 둡니다. 없으면 null.
export async function getImage(id) {
  const local = await run('readonly', (s) => s.get(id));
  if (local) return local.data;
  const code = getSyncCode();
  const db = getDb();
  if (!code || !db) return null;
  const snap = await getDoc(remoteDoc(db, code, id));
  if (!snap.exists()) return null;
  const data = snap.data().value;
  await run('readwrite', (s) => s.put({ id, data, uploadedTo: code }));
  return data;
}

export async function deleteImage(id) {
  await run('readwrite', (s) => s.delete(id));
  const code = getSyncCode();
  const db = getDb();
  if (code && db) deleteDoc(remoteDoc(db, code, id)).catch((e) => console.warn('사진 삭제 실패:', e));
}

export async function uploadPendingImages() {
  (await run('readonly', (s) => s.getAll())).forEach(upload);
}

// 전체 백업/복원용: { id: dataURL }
export async function exportImages(ids) {
  const out = {};
  for (const id of ids) {
    const data = await getImage(id).catch(() => null);
    if (data) out[id] = data;
  }
  return out;
}

export async function importImages(images) {
  for (const [id, data] of Object.entries(images)) {
    await run('readwrite', (s) => s.put({ id, data }));
  }
}
