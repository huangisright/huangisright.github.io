/* IsRight 的教室：老師登入後，從一線數光的 Firebase 讀教師內容（room/{代號}-{第幾包}）。
   真正的權限在 Firestore 規則：只有管理者與「老師」層級讀得到，藏按鈕只是畫面。 */
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import { getFirestore, doc, getDoc, getDocs, collection, writeBatch } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";
const app = initializeApp(window.ISLAND_FIREBASE), auth = getAuth(app), db = getFirestore(app);
const OWNER = "kb5936@cnc.km.edu.tw";
let cache = new Map();   // 這次開頁期間，看過的包不重抓
const packOf = id => {
  if (!cache.has(id)) {
    const p = getDoc(doc(db, "room", id)).then(s => s.exists()
      ? { last: s.data().last, from: s.data().from, urls: s.data().p.map(b => URL.createObjectURL(new Blob([b.toUint8Array()], { type: "image/webp" }))) } : null);
    p.then(x => { if (!x) cache.delete(id); }, () => cache.delete(id));
    cache.set(id, p);
  }
  return cache.get(id);
};
const wipe = () => { const old = cache; cache = new Map(); old.forEach(p => p.then(x => x && x.urls.forEach(u => URL.revokeObjectURL(u)), () => {})); };
async function load(key, put, alive = () => true) {
  for (let j = 0; alive(); j++) {
    const x = await packOf(key + "-" + j);
    if (!x) throw new Error("empty");
    x.urls.forEach((u, i) => put(x.from + i, u));
    if (x.last) return;
  }
}
/* 上課筆跡：ink/{自己的 uid}/lessons/{這堂課} 是摘要，parts/{這堂課-0、1…} 是線條。規則只讓本人讀寫 */
const CH = 700000;
const inkStore = uid => {
  const les = id => doc(db, "ink", uid, "lessons", id), part = (id, j) => doc(db, "ink", uid, "parts", id + "-" + j), had = {};
  return { uid,
    async save({ id, meta, body }) {
      const n = Math.ceil(body.length / CH), b = writeBatch(db);
      for (let j = 0; j < n; j++) b.set(part(id, j), { d: body.slice(j * CH, (j + 1) * CH) });
      for (let j = n; j < (had[id] || 0); j++) b.delete(part(id, j));
      b.set(les(id), { ...meta, parts: n });
      await Promise.race([b.commit(), new Promise((_, no) => setTimeout(() => no(new Error("timeout")), 20000))]); had[id] = n;
    },
    async list() { const r = []; (await getDocs(collection(db, "ink", uid, "lessons"))).forEach(d => r.push({ id: d.id, ...d.data() })); return r.sort((a, b) => b.start - a.start); },
    async body(l) { let s = ""; for (let j = 0; j < l.parts; j++) s += (await getDoc(part(l.id, j))).data().d; return s; },
    async del(l) { const b = writeBatch(db); for (let j = 0; j < l.parts; j++) b.delete(part(l.id, j)); b.delete(les(l.id)); await b.commit(); }
  };
};
const go = async () => {
  const p = new GoogleAuthProvider(); p.setCustomParameters({ prompt: "select_account" });
  try { await signInWithPopup(auth, p); }
  catch (e) { if (!/closed-by-user|cancelled/.test(e.code || "")) window.ROOM.signedOut(go, "登入沒有完成：" + (e.code || e.message)); }
};
onAuthStateChanged(auth, async u => {
  wipe();
  if (!u) return window.ROOM.signedOut(go);
  const mail = (u.email || "").toLowerCase();
  let role = mail === OWNER ? "admin" : "", err = "";
  if (!role) try { const r = await getDoc(doc(db, "staff", mail)); role = r.exists() ? r.data().role : ""; } catch (e) { err = e.code; }
  if (auth.currentUser !== u) return;
  if (role === "admin" || role === "teacher") return window.ROOM.signedIn(mail, () => signOut(auth), load, inkStore(u.uid));
  window.ROOM.signedOut(go, err === "unavailable" ? "查不到帳號權限，請檢查網路。" : "");  // 學生帳號（在一線數光登入過）：照一般畫面顯示
});
