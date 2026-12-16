/* 方塊摺學：課堂即時紀錄的資料存取
 * 正式：Firestore（專案 giftedmath-island，和一線數光同一個）。學生不登入，知道場次碼才寫得進去；只記組名。
 *       老師用 Google 帳號登入才能開場次（安全性規則判斷是不是老師帳號）。
 * 網址加 ?demo：範例模式，不連網路，資料只存在這台電腦的瀏覽器（同一台電腦開兩個分頁會互相同步），用來試用。
 */
const FB_CFG = { apiKey: 'AIzaSyADSoa44HY5q0mM42Ezuomw5FmnFRA5JRM', authDomain: 'giftedmath-island.firebaseapp.com', projectId: 'giftedmath-island', appId: '1:12080862626:web:67b6a3d714ba46bfc20efb' };
const FBV = 'https://www.gstatic.com/firebasejs/11.0.2/';
export const DEMO = new URLSearchParams(location.search).has('demo');

export const MODELS = [
  { id: 'cube', name: '正方體' },
  { id: 'col', name: '哥倫布方塊' },
  { id: 'cubo', name: '截半立方體' },
  { id: 'other', name: '其他（自己寫名字）' },
];
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // 不用 I、O、0、1，比較不會看錯
export const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), x => ABC[x % ABC.length]).join('');
export const cleanCode = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);

/* ---------- 範例模式 ---------- */
function demoApi() {
  const K = 'origami-demo', bc = 'BroadcastChannel' in window ? new BroadcastChannel(K) : null, subs = new Set();
  const load = () => { try { return JSON.parse(localStorage.getItem(K) || '{"rooms":{},"subs":{}}'); } catch (e) { return { rooms: {}, subs: {} }; } };
  const save = d => { localStorage.setItem(K, JSON.stringify(d)); bc && bc.postMessage(1); subs.forEach(f => f()); };
  bc && (bc.onmessage = () => subs.forEach(f => f()));
  addEventListener('storage', e => { if (e.key === K) subs.forEach(f => f()); });
  const on = f => { subs.add(f); f(); return () => subs.delete(f); };
  return {
    demo: true,
    async whoami() { return { email: '範例模式' }; },
    async signIn() { return { email: '範例模式' }; },
    async signOut() { },
    async createRoom(code, room) { const d = load(); d.rooms[code] = { ...room, created: Date.now(), updated: Date.now() }; save(d); },
    async updateRoom(code, patch) { const d = load(); Object.assign(d.rooms[code], patch, { updated: Date.now() }); save(d); },
    async listRooms() { const d = load(); return Object.entries(d.rooms).map(([id, r]) => ({ id, ...r })).sort((a, b) => b.created - a.created); },
    watchRoom(code, cb) { return on(() => cb(load().rooms[code] || null)); },
    watchSubs(code, cb) { return on(() => { const s = load().subs[code] || {}; cb(Object.entries(s).map(([id, x]) => ({ id, ...x }))); }); },
    async submit(code, id, data) {
      const d = load(), r = d.rooms[code];
      if (!r) throw new Error('找不到這個場次');
      if (!r.open) throw new Error('老師已經截止收件了');
      (d.subs[code] = d.subs[code] || {})[id] = { ...data, t: Date.now() }; save(d);
    },
    async removeSub(code, id) { const d = load(); if (d.subs[code]) delete d.subs[code][id]; save(d); },
  };
}

/* ---------- Firestore ---------- */
function fbApi() {
  let P = null;
  const fb = () => P || (P = Promise.all([import(FBV + 'firebase-app.js'), import(FBV + 'firebase-auth.js'), import(FBV + 'firebase-firestore.js')])
    .then(([A, U, F]) => { const app = A.initializeApp(FB_CFG, 'origami'); return { U, F, auth: U.getAuth(app), db: F.getFirestore(app) }; }));
  const ms = v => v && v.toMillis ? v.toMillis() : (v || 0);
  const msg = e => {
    const c = String(e && (e.code || e.message) || e);
    if (/permission/.test(c)) return '沒有權限（場次碼不對、已截止，或這個帳號不是老師帳號）';
    if (/unavailable|network/.test(c)) return '連不上網路，等一下再試';
    if (/popup-blocked/.test(c)) return '瀏覽器擋了登入視窗，請允許彈出視窗';
    if (/popup-closed|cancelled/.test(c)) return '登入視窗被關掉了';
    return c;
  };
  const wrap = p => p.catch(e => { throw new Error(msg(e)); });
  return {
    demo: false,
    whoami: () => fb().then(({ U, auth }) => new Promise(res => { const off = U.onAuthStateChanged(auth, u => { off(); res(u ? { email: u.email } : null); }); })),
    signIn: () => wrap(fb().then(({ U, auth }) => { const p = new U.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' }); return U.signInWithPopup(auth, p); }).then(r => ({ email: r.user.email }))),
    signOut: () => fb().then(({ U, auth }) => U.signOut(auth)),
    createRoom: (code, room) => wrap(fb().then(({ F, db }) => F.setDoc(F.doc(db, 'origami', code), { ...room, created: F.serverTimestamp(), updated: F.serverTimestamp() }))),
    updateRoom: (code, patch) => wrap(fb().then(({ F, db }) => F.updateDoc(F.doc(db, 'origami', code), { ...patch, updated: F.serverTimestamp() }))),
    listRooms: () => wrap(fb().then(({ F, db }) => F.getDocs(F.query(F.collection(db, 'origami'), F.orderBy('created', 'desc'), F.limit(30))))
      .then(s => s.docs.map(d => ({ id: d.id, ...d.data(), created: ms(d.data().created) })))),
    watchRoom(code, cb, err) {
      let off = () => { }, dead = false;
      fb().then(({ F, db }) => { if (!dead) off = F.onSnapshot(F.doc(db, 'origami', code), s => cb(s.exists() ? s.data() : null), e => err && err(msg(e))); });
      return () => { dead = true; off(); };
    },
    watchSubs(code, cb, err) {
      let off = () => { }, dead = false;
      fb().then(({ F, db }) => { if (!dead) off = F.onSnapshot(F.collection(db, 'origami', code, 'subs'), s => cb(s.docs.map(d => ({ id: d.id, ...d.data(), t: ms(d.data().t) }))), e => err && err(msg(e))); });
      return () => { dead = true; off(); };
    },
    submit: (code, id, data) => wrap(fb().then(({ F, db }) => F.setDoc(F.doc(db, 'origami', code, 'subs', id), { ...data, t: F.serverTimestamp() }))),
    removeSub: (code, id) => wrap(fb().then(({ F, db }) => F.deleteDoc(F.doc(db, 'origami', code, 'subs', id)))),
  };
}

export const api = DEMO ? demoApi() : fbApi();
export const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
