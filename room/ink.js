/* IsRight 的教室：上課用的筆。老師登入後才會出現。
   一堂課＝從寫第一筆到按「下課存檔」。筆跡存成線條（不是圖），座標以頁寬 10000 為單位，換螢幕大小也對得準。
   寫的時候每 2 秒存一次在這台裝置，每 30 秒存一次到雲端 ink/{自己}/…；只有自己讀得到。
   頁的代號：822/d12＝八下2 簡報第 12 頁（投影版和教師版共用），k＝教師版學習單，s＝學習單，f＝摺紙步驟，h＝衝刺講義；b1、b2＝白板，from 記從哪一頁岔出去。 */
window.INK = (() => {
  const $ = s => document.querySelector(s), COLORS = ["#e0301e", "#1f5fd0", "#111111", "#f5c400", "#ffffff"], NAMES = ["紅", "藍", "黑", "黃", "白"], W = [24, 42, 80];
  let api, store = null, L = null, on = false, tool = "pen", color = 0, wid = 1, undo = [], pre = [], seen = "", penSeen = false, tLocal, tCloud, dirty = false, busy = null;
  const LK = () => "class:lesson:" + store.uid, esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const pad = n => String(n).padStart(2, "0"), day = ms => { const d = new Date(ms); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }, hm = ms => { const d = new Date(ms); return pad(d.getHours()) + ":" + pad(d.getMinutes()); };

  /* ---- 畫 ---- */
  function path(g, s, k, from = 0) {           // s=[工具,色,粗,開始時間,[x,y,…]]；k＝每單位幾像素
    const p = s[4], n = p.length / 2, X = i => p[2 * i] * k, Y = i => p[2 * i + 1] * k;
    g.lineCap = g.lineJoin = "round"; g.lineWidth = Math.max(1, s[2] * k); g.strokeStyle = g.fillStyle = COLORS[s[1]];
    g.globalAlpha = s[0] ? .38 : 1;
    if (n === 1) { g.beginPath(); g.arc(X(0), Y(0), g.lineWidth / 2, 0, 7); g.fill(); g.globalAlpha = 1; return; }
    g.beginPath();
    const a = Math.max(0, from - 1);
    if (a === 0) g.moveTo(X(0), Y(0)); else g.moveTo((X(a - 1) + X(a)) / 2, (Y(a - 1) + Y(a)) / 2);
    for (let i = Math.max(1, a); i < n - 1; i++) g.quadraticCurveTo(X(i), Y(i), (X(i) + X(i + 1)) / 2, (Y(i) + Y(i + 1)) / 2);
    g.lineTo(X(n - 1), Y(n - 1)); g.stroke(); g.globalAlpha = 1;
  }
  const strokes = k => L?.pages[k]?.s || [];
  function paint(cv) { const g = cv.getContext("2d"); g.clearRect(0, 0, cv.width, cv.height); for (const s of strokes(cv.dataset.k)) path(g, s, cv.width / 10000); }
  const repaint = k => document.querySelectorAll("#pg canvas").forEach(c => { if (!k || c.dataset.k === k) paint(c); });
  function fit(cv) { const r = cv.parentElement.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2400 / Math.max(1, r.width)); const w = Math.round(r.width * d), h = Math.round(r.height * d); if (w && (cv.width !== w || cv.height !== h)) { cv.width = w; cv.height = h; } paint(cv); }

  /* 只有看得到的前後頁放畫布，免得大屏記憶體不夠 */
  let io, ro;
  function mount() {
    io?.disconnect(); ro?.disconnect(); if (!store) return;
    ro = new ResizeObserver(es => es.forEach(e => { const c = e.target.querySelector("canvas"); if (c) fit(c); }));
    io = new IntersectionObserver(es => es.forEach(e => {
      const sh = e.target, c = sh.querySelector("canvas");
      if (e.isIntersecting && !c) { const n = document.createElement("canvas"); n.dataset.k = sh.parentElement.dataset.k; sh.append(n); bind(n); fit(n); ro.observe(sh); }
      else if (!e.isIntersecting && c) { ro.unobserve(sh); c.width = 0; c.remove(); }
    }), { root: $("#pg"), rootMargin: "0px 100% 0px 100%" });
    document.querySelectorAll("#pg .sh").forEach(s => io.observe(s));
  }

  /* ---- 寫 ---- */
  function bind(cv) {
    let cur = null, id = null, base = null, two = new Map(), er = null;
    const at = (e, r) => [Math.round((e.clientX - r.left) / r.width * 10000), Math.round((e.clientY - r.top) / r.width * 10000)];
    const drop = () => { if (cur) { cur = null; paint(cv); } if (er) { if (er.length) push({ k: cv.dataset.k, del: er }); er = null; } id = null; };
    cv.addEventListener("pointerdown", e => {
      if (!on || e.button > 0) return;
      e.preventDefault(); if (e.pointerType === "pen") penSeen = true;
      two.set(e.pointerId, e.clientY);
      if (two.size === 2 || (e.pointerType === "touch" && penSeen)) { drop(); return; }   // 兩指＝捲動；用過觸控筆之後，手掌不會畫線
      if (two.size > 2) return;
      try { cv.setPointerCapture(e.pointerId); } catch {}
      id = e.pointerId; const p = at(e, cv.getBoundingClientRect());
      if (tool === "erase") { er = []; rub(cv, p, er); return; }
      const hi = tool === "hi" ? 1 : 0;
      cur = [hi, color, W[wid] * (hi ? 6 : 1), 0, p];
      if (hi) { base = document.createElement("canvas"); base.width = cv.width; base.height = cv.height; base.getContext("2d").drawImage(cv, 0, 0); }
      path(cv.getContext("2d"), cur, cv.width / 10000);
    });
    cv.addEventListener("pointermove", e => {
      if (!two.has(e.pointerId)) return;
      if (id === null) { const dy = e.clientY - two.get(e.pointerId); two.set(e.pointerId, e.clientY); cv.closest("#pg>div").scrollTop -= dy / two.size; return; }
      if (e.pointerId !== id) return;
      const r = cv.getBoundingClientRect(), g = cv.getContext("2d");
      for (const c of (e.getCoalescedEvents?.() || []).concat(e.getCoalescedEvents?.().length ? [] : [e])) {
        const p = at(c, r);
        if (er) { rub(cv, p, er); continue; }
        const q = cur[4], n = q.length;
        if (Math.hypot(p[0] - q[n - 2], p[1] - q[n - 1]) < 9) continue;
        q.push(...p);
        if (!cur[0]) path(g, cur, cv.width / 10000, q.length / 2 - 2);
      }
      if (cur?.[0]) { g.clearRect(0, 0, cv.width, cv.height); g.drawImage(base, 0, 0); path(g, cur, cv.width / 10000); }
    });
    const up = e => {
      two.delete(e.pointerId); if (e.pointerId !== id) return;
      if (cur && e.type === "pointerup") { const s = cur; cur = null; id = null; begin(); s[3] = Math.round((Date.now() - L.start) / 1000); add(cv.dataset.k, s); paint(cv); push({ k: cv.dataset.k, add: s }); }
      else drop();
    };
    cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
  }
  function rub(cv, p, out) {
    const P = L?.pages[cv.dataset.k]; if (!P) return;
    const R = 110, hit = s => { const q = s[4], w = R + s[2] / 2; for (let i = 0; i < q.length; i += 2) { const ax = q[i], ay = q[i + 1], bx = q[i + 2] ?? ax, by = q[i + 3] ?? ay, dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((p[0] - ax) * dx + (p[1] - ay) * dy) / l)) : 0; if (Math.hypot(p[0] - ax - t * dx, p[1] - ay - t * dy) < w) return true; } return false; };
    const gone = P.s.filter(hit); if (gone.length) { P.s = P.s.filter(s => !gone.includes(s)); out.push(...gone); paint(cv); }
  }
  const add = (k, s) => (L.pages[k] ||= { s: [] }).s.push(s);
  function push(op) { undo.push(op); if (undo.length > 200) undo.shift(); touch(); bar(); }
  function back() { const o = undo.pop(); if (!o) return; const P = L.pages[o.k] ||= { s: [] }; if (o.add) P.s = P.s.filter(s => s !== o.add); if (o.del) { P.s.push(...o.del); P.s.sort((a, b) => a[3] - b[3]); } touch(); bar(); goTo(o.k); repaint(o.k); }

  /* ---- 一堂課 ---- */
  function begin() {
    if (L && day(L.start) !== day(Date.now())) end("", "", true);      // 前一天忘了按下課：先收好，再開新的一堂
    if (L) return;
    const t = Date.now(); L = { id: day(t).replaceAll("-", "") + "-" + pad(new Date(t).getHours()) + pad(new Date(t).getMinutes()) + pad(new Date(t).getSeconds()), start: t, end: 0, cls: "", note: "", pages: {}, log: [] };
    if (seen) L.log.push([0, seen]);
  }
  function touch() { dirty = true; clearTimeout(tLocal); tLocal = setTimeout(local, 2000); if (!tCloud) tCloud = setTimeout(cloud, 30000); }
  function local() { if (L && store) try { localStorage.setItem(LK(), JSON.stringify(L)); } catch { cloud(); } }
  function pack(l) {
    const sum = Object.entries(l.pages).filter(([, p]) => p.s.length).map(([k, p]) => ({ k, from: p.from || "", n: p.s.length, t: p.s[0][3] })).sort((a, b) => a.t - b.t);
    return { id: l.id, meta: { start: l.start, end: l.end, cls: l.cls, note: l.note, sum, updated: new Date().toISOString() }, body: JSON.stringify({ pages: l.pages, log: l.log }) };
  }
  async function cloud() {
    clearTimeout(tCloud); tCloud = null; if (!L || !store || !dirty) return true;
    if (busy) { await busy; return cloud(); }
    const s = store, p = pack(L); dirty = false;
    busy = s.save(p).then(() => { say(""); return true; }, e => { console.error(e); dirty = true; say("還沒存到雲端（這台裝置上有留一份），會自動再試。"); if (!tCloud) tCloud = setTimeout(cloud, 30000); return false; });
    const r = await busy; busy = null; return r;
  }
  const say = t => { const m = $("#inkmsg"); m.textContent = t; m.hidden = !t; };
  const QK = () => "class:unsent:" + store.uid;
  const unsent = v => { try { if (v) localStorage.setItem(QK(), JSON.stringify(v)); return JSON.parse(localStorage.getItem(QK())) || []; } catch { return v || []; } };
  async function flush() { const s = store; for (const l of unsent()) { try { await s.save(pack(l)); if (store === s) unsent(unsent().filter(x => x.id !== l.id)); } catch (e) { console.error(e); return false; } } return true; }
  function end(cls, note, stale) {
    if (!L) return Promise.resolve(true);
    L.end = stale ? L.start + 1000 * Math.max(0, ...Object.values(L.pages).flatMap(p => p.s.map(x => x[3]))) : Date.now(); L.cls = cls; L.note = note; const l = L; L = null; undo = []; dirty = false; clearTimeout(tLocal); clearTimeout(tCloud); tCloud = null;
    if (Object.values(l.pages).some(p => p.s.length)) unsent([...unsent().filter(x => x.id !== l.id), l]);
    try { localStorage.removeItem(LK()); } catch {}
    return (busy || Promise.resolve()).then(flush);
  }

  /* ---- 白板：插在現在這一頁後面，並記住是從哪一頁岔出去的 ---- */
  const boardDiv = k => { const d = document.createElement("div"); d.dataset.k = k; d.className = "bd"; d.innerHTML = '<div class="sh" style="--r:1.7778"></div>'; return d; };
  function decorate() {
    if (!store || !L) return;
    for (const [k, p] of Object.entries(L.pages)) if (p.from) { let a = document.querySelector(`#pg>div[data-k="${p.from}"]`); if (!a) continue; while (a.nextElementSibling?.classList.contains("bd")) a = a.nextElementSibling; a.after(boardDiv(k)); }
  }
  function board() {
    begin(); const cur = api.current(), from = L.pages[cur.dataset.k]?.from || cur.dataset.k;
    const k = "b" + (1 + Math.max(0, ...Object.keys(L.pages).filter(x => /^b\d+$/.test(x)).map(x => +x.slice(1))));
    L.pages[k] = { s: [], from }; const d = boardDiv(k); cur.after(d); io.observe(d.firstElementChild); api.scrollTo(d); touch(); if (!on) toggle(true);
  }
  const goTo = k => { const d = document.querySelector(`#pg>div[data-k="${k}"]`); if (d && d !== api.current()) api.scrollTo(d); };

  /* ---- 工具列 ---- */
  const I = { pen: '<path d="M4 20l1-5L16 4l4 4L9 19z"/>', hi: '<path d="M8 14l7-10 5 4-8 9-4 1zM4 21h9"/>', erase: '<path d="M8 20h12M4 15L14 5l6 6-9 9H8z"/>' };
  const ic = n => `<svg viewBox="0 0 24 24">${I[n]}</svg>`;
  function bar() {
    const b = $("#ink"); b.hidden = !store || !on; $("#pen").hidden = !store; $("#pen").setAttribute("aria-pressed", on); $("#pg").classList.toggle("inking", on);
    if (b.hidden) return;
    b.innerHTML = [["pen", "筆"], ["hi", "螢光筆"], ["erase", "擦掉"]].map(([k, n]) => `<button data-i="${k}" aria-pressed="${tool === k}">${ic(k)}${n}</button>`).join("")
      + '<i></i>' + COLORS.map((c, j) => `<button class="c" data-i="c${j}" aria-label="${NAMES[j]}色" aria-pressed="${color === j}"><span style="background:${c}"></span></button>`).join("")
      + '<i></i>' + W.map((w, j) => `<button class="c" data-i="w${j}" aria-label="${["細", "中", "粗"][j]}" aria-pressed="${wid === j}"><span class="w" style="--w:${6 + j * 5}px"></span></button>`).join("")
      + `<i></i><button data-i="undo" ${undo.length ? "" : "disabled"}>復原</button><button data-i="clear">清這頁</button><button data-i="board">加白板</button><button data-i="end" class="end">下課存檔</button>`;
  }
  function toggle(v) { on = v ?? !on; bar(); }
  function act(k) {
    if (I[k]) tool = k; else if (k[0] === "c" && k.length === 2) { color = +k[1]; if (tool === "erase") tool = "pen"; } else if (k[0] === "w" && k.length === 2) wid = +k[1];
    else if (k === "undo") return back(); else if (k === "board") return board(); else if (k === "end") return ask();
    else if (k === "clear") { const key = api.current().dataset.k, P = L?.pages[key]; if (P?.s.length) { push({ k: key, del: P.s }); P.s = []; repaint(key); } return; }
    bar();
  }

  /* ---- 下課 ---- */
  let cls = "";
  function ask() {
    const p = L ? Object.entries(L.pages).filter(([, x]) => x.s.length) : [], d = $("#end"); cls = "";
    if (!p.length) { say("這堂課還沒有寫東西。"); setTimeout(() => say(""), 2500); return; }
    d.innerHTML = `<form><h2>下課存檔</h2><p>${hm(L.start)} 到 ${hm(Date.now())}，寫了 ${p.length} 頁${p.filter(([, x]) => x.from).length ? `（其中白板 ${p.filter(([, x]) => x.from).length} 張）` : ""}。</p>
      <p>班級（可不選）</p><div class="row">${["七年級", "八年級", "九年級"].map(c => `<button type="button" data-l="${c}" aria-pressed="false">${c}</button>`).join("")}</div>
      <label for="nt">這堂課聯想到什麼？（可不填）</label><input id="nt" autocomplete="off" maxlength="200" placeholder="例如：講函數時岔到 QR Code">
      <div class="row"><button class="go" type="submit">存檔</button><button type="button" data-l="">繼續上課</button></div></form>`;
    d.showModal();
  }

  /* ---- 上課紀錄 ---- */
  let list = [];
  async function records() {
    const d = $("#rec"), B = $("#recb"); if (!d.open) d.showModal(); B.innerHTML = "<p>載入中…</p>";
    try { await flush(); if (L) { dirty = true; await cloud(); } list = await store.list(); } catch (e) { console.error(e); B.innerHTML = `<p>讀不到紀錄（${esc(e.code || e.message)}）。</p>`; return; }
    if (!list.length) { B.innerHTML = "<p>還沒有紀錄。打開簡報或學習單，按上方的「筆」寫字，下課時按「下課存檔」。</p>"; return; }
    const U = {}; for (const l of list) { const s = new Set(); for (const p of l.sum) { const c = (p.from || p.k).split("/")[0], u = U[c] ||= { les: 0, n: 0, b: 0 }; p.from ? u.b++ : u.n++; s.add(c); } s.forEach(c => U[c].les++); }
    B.innerHTML = `<h3>各單元累計</h3><table><thead><tr><th>單元</th><th>幾堂課</th><th>寫過的頁</th><th>岔出去的白板</th></tr></thead><tbody>${Object.entries(U).sort((a, b) => b[1].b - a[1].b || b[1].n - a[1].n).map(([c, u]) => `<tr><td>${esc(api.unit(c))}</td><td>${u.les}</td><td>${u.n}</td><td>${u.b}</td></tr>`).join("")}</tbody></table>
      <h3>每一堂課</h3>${list.map(l => `<button class="les" data-o="${esc(l.id)}"><b>${day(l.start)} ${hm(l.start)}${l.end ? "–" + hm(l.end) : "　還沒按下課"}</b><span>${esc([l.cls, [...new Set(l.sum.map(p => api.unit((p.from || p.k).split("/")[0])))].join("、"), l.sum.length + " 頁"].filter(Boolean).join("　"))}</span>${l.note ? `<span>聯想：${esc(l.note)}</span>` : ""}</button>`).join("")}`;
    d.scrollTop = 0;
  }
  async function lesson(id) {
    const l = list.find(x => x.id === id), B = $("#recb"); B.innerHTML = "<p>載入中…</p>"; let b;
    try { b = JSON.parse(await store.body(l)); } catch (e) { console.error(e); B.innerHTML = '<p>這堂課沒有載入成功。</p><button data-o="">回列表</button>'; return; }
    B.innerHTML = `<div class="row"><button data-o="">回列表</button><button data-del="${esc(id)}">刪除這堂課</button></div><h3>${day(l.start)} ${hm(l.start)}${l.end ? "–" + hm(l.end) : ""}　${esc(l.cls)}</h3>${l.note ? `<p>聯想：${esc(l.note)}</p>` : ""}
      ${l.sum.map(p => `<figure data-f="${esc(p.k)}"><figcaption><b>${hm(l.start + p.t * 1000)}</b>　${p.from ? "白板，從" + esc(api.label(p.from)) + "岔出去" : esc(api.label(p.k))}</figcaption><div></div></figure>`).join("")}`;
    $("#rec").scrollTop = 0;
    for (const p of l.sum) {
      const box = B.querySelector(`[data-f="${p.k}"] div`); if (!box) return;
      let im = null; if (!p.from) try { im = new Image(); im.src = await api.pic(p.k); await im.decode(); } catch (e) { console.error(e); im = null; }
      if (!box.isConnected) return;
      const c = document.createElement("canvas"); c.width = 1400; c.height = Math.round(1400 * (im ? im.naturalHeight / im.naturalWidth : p.from ? .5625 : 1.414)); const g = c.getContext("2d");
      g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); if (im) g.drawImage(im, 0, 0, c.width, c.height); for (const s of b.pages[p.k].s) path(g, s, .14); box.replaceWith(c);
    }
  }

  function init(a) {
    api = a;
    $("#pen").onclick = () => toggle(); $("#ink").addEventListener("click", e => { const b = e.target.closest("[data-i]"); if (b) act(b.dataset.i); });
    $("#end").addEventListener("click", e => { const b = e.target.closest("[data-l]"); if (!b) return; if (!b.dataset.l) return $("#end").close(); cls = cls === b.dataset.l ? "" : b.dataset.l; document.querySelectorAll("#end [data-l]").forEach(x => x.dataset.l && x.setAttribute("aria-pressed", x.dataset.l === cls)); });
    $("#end").addEventListener("submit", async e => { e.preventDefault(); const n = $("#nt").value.trim(); $("#end").close(); toggle(false); say("存檔中…"); const ok = await end(cls, n); document.querySelectorAll("#pg>.bd").forEach(b => b.remove()); repaint(); api.turned(); say(ok ? "已存檔，在首頁「上課紀錄」看得到。" : "網路不通，先存在這台裝置，下次打開會自動補傳。"); setTimeout(() => say(""), 5000); });
    $("#rec").addEventListener("click", async e => {
      const b = e.target.closest("button"); if (!b) return;
      if ("x" in b.dataset) return $("#rec").close();
      if ("o" in b.dataset) return b.dataset.o ? lesson(b.dataset.o) : records();
      if (b.dataset.del) { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = "刪掉就找不回來，再按一次確定"; return; } try { await store.del(list.find(l => l.id === b.dataset.del)); if (L?.id === b.dataset.del) { L = null; undo = []; localStorage.removeItem(LK()); } records(); } catch (x) { b.textContent = "沒有刪成功：" + (x.code || x.message); } }
    });
    document.addEventListener("visibilitychange", () => { if (document.hidden && store) { local(); cloud(); } });
    addEventListener("pagehide", () => { if (store) local(); });
    bar();
  }
  return {
    init, mount: () => { decorate(); mount(); bar(); }, records,
    turned(k) { if (!k || k === seen) return; seen = k; if (L && store && L.log.length < 3000) { L.log.push([Math.round((Date.now() - L.start) / 1000), k]); } },
    login(s) { store = s; let l = null; try { l = JSON.parse(localStorage.getItem(LK())); } catch {} L = l; undo = []; if (L && day(L.start) !== day(Date.now())) end("", "", true); else flush(); bar(); if ($("#rd").open) mount(); },
    async logout() { if (store) { local(); await cloud(); } },
    signedOut() { store = null; L = null; undo = []; on = false; clearTimeout(tCloud); tCloud = null; io?.disconnect(); document.querySelectorAll("#pg canvas,#pg>.bd").forEach(c => c.remove()); $("#end").close(); $("#rec").close(); $("#recb").innerHTML = ""; bar(); }
  };
})();
