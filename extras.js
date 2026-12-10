/* Миний Од — нэмэлт функцүүд:
 * 1) Наалтын ном: сурсан үг, зөв хариулт бүр од цуглуулж, 5 од тутамд шинэ наалт нээгдэнэ
 * 2) Зураг зурах: том өнгө, бийр, баллуур, тамга бүхий хуруугаар зурах самбар
 * 3) Хос олох: 3 хос картын санах ойн тоглоом
 * 4) Дэлгэцийн цаг: эцэг эх өдрийн хязгаар тогтоож, хэтрэхэд "Амрах цаг" дэлгэц гарна
 * app.js-ийн глобал функцүүд (speak, celebrate, playNotes, saveProgress, words, cartoonEmoji,
 * readJson, writeJson, todayKey, renderParentCenter, state) дээр тулгуурлана.
 */
(function () {
  "use strict";
  const mn = () => state.lang === "mn";
  const T = (m, e) => (mn() ? m : e);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ---------------- 1. Наалтын ном ---------------- */
  const STICKERS = ["🐻", "🦊", "🐰", "🐼", "🦁", "🐯", "🐸", "🐵", "🦄", "🐳", "🐙", "🦋", "🐞", "🐢", "🦒", "🐘",
    "🍓", "🍉", "🍌", "🍒", "🌈", "⭐", "🌙", "☀️", "🌸", "🌻", "🚀", "🚒", "🚂", "🎈", "🧸", "🎂"];
  const STARS_PER_STICKER = 5;
  const getSt = () => readJson("miniiOdStickers", { stars: 0, owned: [] });
  const saveSt = (s) => writeJson("miniiOdStickers", s);

  function stickerButton() {
    const s = getSt();
    const b = document.getElementById("stickerBtn");
    if (!b) return;
    const left = STARS_PER_STICKER - (s.stars % STARS_PER_STICKER);
    b.innerHTML = `<span class="sb-emoji">${s.owned.length ? esc(s.owned[s.owned.length - 1]) : "📒"}</span><span><strong>${s.owned.length}/${STICKERS.length}</strong><small>${T("наалт", "stickers")} · ${"★".repeat(STARS_PER_STICKER - left)}${"☆".repeat(left)}</small></span>`;
  }

  function addStar() {
    const s = getSt();
    s.stars += 1;
    let won = null;
    if (s.stars % STARS_PER_STICKER === 0 && s.owned.length < STICKERS.length) {
      const free = STICKERS.filter((x) => !s.owned.includes(x));
      won = free[Math.floor(Math.random() * free.length)];
      s.owned.push(won);
    }
    saveSt(s);
    stickerButton();
    if (won) setTimeout(() => showReward(won), 900);
  }

  function showReward(sticker) {
    const o = document.createElement("div");
    o.className = "x-overlay x-reward";
    o.innerHTML = `<div class="x-burst" aria-hidden="true">${"✨".repeat(8).split("").map((c, i) => `<i style="--a:${i * 45}deg">${c}</i>`).join("")}</div>
      <div class="x-big">${esc(sticker)}</div>
      <p>${T("Шинэ наалт авлаа!", "New sticker!")}</p>
      <button class="primary-btn" type="button">${T("Наалтын ном руу", "Open sticker book")}</button>`;
    document.body.appendChild(o);
    try { playNotes(["G5", "C6", "E6", "G6"], 0.12); } catch (_) {}
    speak(T("Шинэ наалт авлаа!", "You got a new sticker!"), state.lang);
    o.addEventListener("click", (e) => {
      o.remove();
      if (e.target.closest("button")) openBook();
    });
  }

  function openBook() {
    const s = getSt();
    const o = document.createElement("div");
    o.className = "x-overlay";
    o.innerHTML = `<div class="x-sheet">
      <header><h2>📒 ${T("Миний наалтын ном", "My sticker book")}</h2><button class="x-close" type="button" aria-label="Close">×</button></header>
      <p class="x-sub">${T(`Үг сурч, тоглоом тоглоод од цуглуул. ${STARS_PER_STICKER} од = 1 наалт.`, `Learn words and play to earn stars. ${STARS_PER_STICKER} stars = 1 sticker.`)}</p>
      <div class="x-book">${STICKERS.map((x) => s.owned.includes(x)
        ? `<button class="x-stk" data-say="${esc(x)}" type="button">${esc(x)}</button>`
        : `<span class="x-stk locked">?</span>`).join("")}</div>
    </div>`;
    document.body.appendChild(o);
    o.addEventListener("click", (e) => {
      if (e.target === o || e.target.closest(".x-close")) { o.remove(); return; }
      const st = e.target.closest(".x-stk:not(.locked)");
      if (st) { st.classList.remove("pop"); void st.offsetWidth; st.classList.add("pop"); try { playNotes(["E5", "G5"], 0.1); } catch (_) {} }
    });
  }

  // Үг сурах, зөв хариулт бүр saveProgress-ээр дамждаг тул түүнийг ороож од нэмнэ
  const baseSave = window.saveProgress;
  window.saveProgress = function () { baseSave.apply(this, arguments); addStar(); };

  /* ---------------- 2. Зураг зурах ---------------- */
  const COLORS = ["#ef4444", "#f97316", "#facc15", "#22c55e", "#3b82f6", "#a855f7", "#ec4899", "#7c4a1e", "#111827"];
  const STAMPS = ["⭐", "❤️", "🌸", "🐱", "🚗", "☀️"];
  const draw = { color: COLORS[4], size: 14, tool: "pen", stamp: STAMPS[0], last: null, ctx: null, canvas: null, dirty: false };

  function drawScreen() {
    const sec = document.createElement("section");
    sec.id = "screen-draw";
    sec.className = "screen";
    sec.dataset.screen = "draw";
    sec.innerHTML = `
      <div class="section-head"><h2 data-x-t="Зураг зурах|Drawing">Зураг зурах</h2><p data-x-t="Хуруугаараа зур, тамга дар.|Draw with your finger, tap stamps.">Хуруугаараа зур, тамга дар.</p></div>
      <div class="x-draw">
        <div class="x-tools">
          <div class="x-colors">${COLORS.map((c, i) => `<button class="x-color ${i === 4 ? "on" : ""}" data-color="${c}" style="--c:${c}" type="button" aria-label="${c}"></button>`).join("")}</div>
          <div class="x-row">
            ${[8, 14, 28].map((s) => `<button class="x-size ${s === 14 ? "on" : ""}" data-size="${s}" type="button" aria-label="size ${s}"><i style="width:${s}px;height:${s}px"></i></button>`).join("")}
            <button class="x-tool" data-tool="eraser" type="button">🧽</button>
            <button class="x-tool" data-tool="stamp" type="button">${STAMPS[0]}</button>
            <button class="x-tool" data-act="clear" type="button">🗑️</button>
            <button class="x-tool" data-act="save" type="button">💾</button>
          </div>
          <div class="x-stamps" hidden>${STAMPS.map((s) => `<button class="x-stamp" data-stamp="${s}" type="button">${s}</button>`).join("")}</div>
        </div>
        <canvas id="drawCanvas" aria-label="Зураг зурах самбар"></canvas>
        <div class="x-gallery" id="drawGallery"></div>
      </div>`;
    const footer = document.querySelector(".asset-credit") || document.querySelector(".bottom-nav");
    footer.parentNode.insertBefore(sec, footer);

    const nav = document.querySelector(".bottom-nav");
    const btn = document.createElement("button");
    btn.className = "nav-btn";
    btn.dataset.target = "draw";
    btn.type = "button";
    btn.innerHTML = `<span>✎</span><b data-x-t="Зурах|Draw">Зурах</b>`;
    nav.insertBefore(btn, nav.querySelector('[data-target="alphabet"]'));
    nav.classList.add("x-five");

    draw.canvas = sec.querySelector("canvas");
    draw.ctx = draw.canvas.getContext("2d");
    sizeCanvas();
    window.addEventListener("resize", sizeCanvas);
    renderGallery();

    const pos = (e) => { const r = draw.canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    draw.canvas.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      draw.canvas.setPointerCapture(e.pointerId);
      const p = pos(e);
      if (draw.tool === "stamp") { stampAt(p); return; }
      draw.last = p; line(p, p);
    });
    draw.canvas.addEventListener("pointermove", (e) => { if (!draw.last) return; const p = pos(e); line(draw.last, p); draw.last = p; });
    const end = () => { draw.last = null; };
    draw.canvas.addEventListener("pointerup", end);
    draw.canvas.addEventListener("pointercancel", end);

    sec.addEventListener("click", (e) => {
      const c = e.target.closest(".x-color");
      if (c) { draw.color = c.dataset.color; draw.tool = "pen"; mark(sec, ".x-color", c); mark(sec, ".x-tool[data-tool]", null); hideStamps(sec); return; }
      const s = e.target.closest(".x-size");
      if (s) { draw.size = Number(s.dataset.size); mark(sec, ".x-size", s); if (draw.tool === "stamp") draw.tool = "pen"; return; }
      const st = e.target.closest(".x-stamp");
      if (st) { draw.stamp = st.dataset.stamp; draw.tool = "stamp"; sec.querySelector('[data-tool="stamp"]').textContent = st.dataset.stamp; hideStamps(sec); return; }
      const t = e.target.closest("[data-tool]");
      if (t) {
        draw.tool = t.dataset.tool;
        mark(sec, ".x-tool[data-tool]", t);
        const box = sec.querySelector(".x-stamps");
        box.hidden = draw.tool !== "stamp" ? true : !box.hidden;
        return;
      }
      const a = e.target.closest("[data-act]");
      if (a && a.dataset.act === "clear") { clearCanvas(); try { playNotes(["C5", "G4"], 0.1); } catch (_) {} return; }
      if (a && a.dataset.act === "save") { saveDrawing(); return; }
      const g = e.target.closest("[data-gal]");
      if (g) { const img = new Image(); img.onload = () => { clearCanvas(); draw.ctx.drawImage(img, 0, 0, draw.canvas.clientWidth, draw.canvas.clientHeight); }; img.src = g.dataset.gal; }
    });
  }
  const mark = (root, sel, on) => root.querySelectorAll(sel).forEach((x) => x.classList.toggle("on", x === on));
  const hideStamps = (root) => { root.querySelector(".x-stamps").hidden = true; };

  function sizeCanvas() {
    const c = draw.canvas; if (!c) return;
    const w = c.clientWidth, h = c.clientHeight; if (!w || !h) return;
    const ratio = window.devicePixelRatio || 1;
    const snapshot = draw.dirty ? c.toDataURL() : null;
    c.width = Math.round(w * ratio); c.height = Math.round(h * ratio);
    draw.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    draw.ctx.fillStyle = "#ffffff"; draw.ctx.fillRect(0, 0, w, h);
    if (snapshot) { const img = new Image(); img.onload = () => draw.ctx.drawImage(img, 0, 0, w, h); img.src = snapshot; }
  }
  function clearCanvas() { const c = draw.canvas; draw.ctx.fillStyle = "#ffffff"; draw.ctx.fillRect(0, 0, c.clientWidth, c.clientHeight); draw.dirty = false; }
  function line(a, b) {
    const x = draw.ctx;
    x.strokeStyle = draw.tool === "eraser" ? "#ffffff" : draw.color;
    x.lineWidth = draw.tool === "eraser" ? draw.size * 2.2 : draw.size;
    x.lineCap = "round"; x.lineJoin = "round";
    x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0] + 0.01, b[1]); x.stroke();
    draw.dirty = true;
  }
  function stampAt(p) {
    const x = draw.ctx; const size = 24 + draw.size * 1.6;
    x.font = `${size}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
    x.textAlign = "center"; x.textBaseline = "middle";
    x.fillText(draw.stamp, p[0], p[1]);
    draw.dirty = true;
    try { playNotes(["A5"], 0.06); } catch (_) {}
  }
  function saveDrawing() {
    if (!draw.dirty) return;
    const c = draw.canvas;
    const t = document.createElement("canvas"); const w = 360; const h = Math.round(w * c.clientHeight / c.clientWidth);
    t.width = w; t.height = h; t.getContext("2d").drawImage(c, 0, 0, w, h);
    const list = readJson("miniiOdDrawings", []);
    list.unshift(t.toDataURL("image/jpeg", 0.7));
    try { writeJson("miniiOdDrawings", list.slice(0, 6)); } catch (_) { try { writeJson("miniiOdDrawings", list.slice(0, 2)); } catch (__) {} }
    renderGallery();
    addStar();
    celebrate();
  }
  function renderGallery() {
    const g = document.getElementById("drawGallery"); if (!g) return;
    const list = readJson("miniiOdDrawings", []);
    g.innerHTML = list.length ? list.map((src) => `<button data-gal="${src}" type="button"><img alt="" src="${src}"></button>`).join("") : "";
  }

  /* ---------------- 3. Хос олох ---------------- */
  const mem = { cards: [], open: [], done: 0, lock: false };

  function gameModes() {
    const sec = document.getElementById("screen-games");
    const panel = sec.querySelector(".game-panel");
    const modes = document.createElement("div");
    modes.className = "x-modes";
    modes.innerHTML = `<button class="x-mode on" data-mode="listen" type="button">🔊 <span data-x-t="Зураг таах|Guess">Зураг таах</span></button>
      <button class="x-mode" data-mode="memory" type="button">🃏 <span data-x-t="Хос олох|Pairs">Хос олох</span></button>`;
    panel.parentNode.insertBefore(modes, panel);
    const box = document.createElement("div");
    box.className = "game-panel x-memory";
    box.hidden = true;
    box.innerHTML = `<p class="x-mem-hint" data-x-t="Ижил хоёр зургийг ол!|Find the matching pairs!">Ижил хоёр зургийг ол!</p><div class="x-mem-grid" id="memGrid"></div>`;
    panel.parentNode.insertBefore(box, panel.nextSibling);
    modes.addEventListener("click", (e) => {
      const m = e.target.closest(".x-mode"); if (!m) return;
      modes.querySelectorAll(".x-mode").forEach((x) => x.classList.toggle("on", x === m));
      const memory = m.dataset.mode === "memory";
      panel.hidden = memory; box.hidden = !memory;
      if (memory) newMemory();
    });
    box.addEventListener("click", (e) => {
      const c = e.target.closest(".x-card");
      if (!c || mem.lock || c.classList.contains("up")) return;
      flip(Number(c.dataset.i));
    });
  }

  function newMemory() {
    const pool = [...(words.animals || []), ...(words.fruits || [])].filter((w) => w && w[2]);
    const picks = pool.sort(() => Math.random() - 0.5).slice(0, 3);
    mem.cards = [...picks, ...picks].sort(() => Math.random() - 0.5).map((w) => ({ w, emoji: cartoonEmoji(w[2]) || "⭐", matched: false }));
    mem.open = []; mem.done = 0; mem.lock = false;
    document.getElementById("memGrid").innerHTML = mem.cards.map((c, i) =>
      `<button class="x-card" data-i="${i}" type="button"><span class="back">?</span><span class="front">${esc(c.emoji)}</span></button>`).join("");
  }

  function flip(i) {
    const el = document.querySelector(`.x-card[data-i="${i}"]`);
    el.classList.add("up");
    try { playNotes(["E5"], 0.06); } catch (_) {}
    mem.open.push(i);
    if (mem.open.length < 2) return;
    const [a, b] = mem.open; mem.open = []; mem.lock = true;
    const same = mem.cards[a].w[1] === mem.cards[b].w[1];
    setTimeout(() => {
      const ea = document.querySelector(`.x-card[data-i="${a}"]`), eb = document.querySelector(`.x-card[data-i="${b}"]`);
      if (same) {
        ea.classList.add("ok"); eb.classList.add("ok");
        speak(label(mem.cards[a].w), state.lang);
        mem.done += 1;
        if (mem.done === mem.cards.length / 2) {
          trackStat("correct", 1);
          setTimeout(() => { celebrate(); saveProgress(); }, 700);
          setTimeout(newMemory, 2600);
        }
      } else {
        ea.classList.remove("up"); eb.classList.remove("up");
      }
      mem.lock = false;
    }, same ? 350 : 900);
  }

  /* ---------------- 4. Дэлгэцийн цагийн хязгаар ---------------- */
  const LIMITS = [0, 10, 15, 20, 30, 45];
  const getLimit = () => Number(localStorage.getItem("miniiOdLimit") || 0);
  const play = () => { const p = readJson("miniiOdPlay", { day: "", sec: 0 }); if (p.day !== todayKey()) return { day: todayKey(), sec: 0 }; return p; };
  let restShown = false;

  function tick() {
    if (document.hidden || !document.body.classList.contains("child-mode")) return;
    const p = play(); p.sec += 15; writeJson("miniiOdPlay", p);
    const lim = getLimit();
    if (lim && p.sec >= lim * 60 && !restShown) showRest();
  }

  function showRest() {
    restShown = true;
    const o = document.createElement("div");
    o.className = "x-overlay x-rest";
    o.innerHTML = `<div class="x-moon" aria-hidden="true">🌙</div><div class="x-zz" aria-hidden="true">💤</div>
      <h2>${T("Амрах цаг боллоо", "Time to rest")}</h2>
      <p>${T("Өнөөдөр сайн сурлаа, миний од! Нүдээ амраагаад маргааш уулзъя.", "Great learning today, my star! Rest your eyes and see you tomorrow.")}</p>
      <button class="x-hold" type="button"><span></span>${T("Эцэг эх: 3 секунд дарж байгаарай", "Parent: press and hold 3 seconds")}</button>`;
    document.body.appendChild(o);
    speak(T("Амрах цаг боллоо", "Time to rest"), state.lang);
    const hold = o.querySelector(".x-hold"); let timer = null;
    const start = (e) => { e.preventDefault(); hold.classList.add("holding"); timer = setTimeout(() => { o.remove(); restShown = false; localStorage.setItem("miniiOdLimitBypass", todayKey()); }, 3000); };
    const stop = () => { hold.classList.remove("holding"); clearTimeout(timer); };
    hold.addEventListener("pointerdown", start);
    ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => hold.addEventListener(ev, stop));
  }

  function tickGuarded() { if (localStorage.getItem("miniiOdLimitBypass") === todayKey()) return; tick(); }

  // Parent Center → Тохиргоо табд хязгаарын сонголт нэмнэ
  const baseRenderParent = window.renderParentCenter;
  window.renderParentCenter = function () {
    baseRenderParent.apply(this, arguments);
    const panel = document.getElementById("parentPanel");
    if (!panel) return;
    if (state.parentTab === "settings") {
      const lim = getLimit(); const used = Math.max(0, Math.floor(play().sec / 60));
      const box = document.createElement("div");
      box.className = "x-limit";
      box.innerHTML = `<label>⏱️ Өдрийн дэлгэцийн цаг</label>
        <p class="parent-help">Хүүхдийн горимд энэ хугацаа хэтэрвэл "Амрах цаг боллоо" дэлгэц гарна. Өнөөдөр: ${used} мин.</p>
        <div class="x-limits">${LIMITS.map((m) => `<button data-limit="${m}" class="${m === lim ? "active" : ""}" type="button">${m ? m + " мин" : "Хязгааргүй"}</button>`).join("")}</div>`;
      (panel.querySelector(".settings-panel") || panel).appendChild(box);
    }
    if (state.parentTab === "report") {
      const s = getSt(); const d = readJson("miniiOdDrawings", []);
      const box = document.createElement("div");
      box.className = "x-report";
      box.innerHTML = `<article><span>Цуглуулсан наалт</span><strong>${s.owned.length}/${STICKERS.length} <small>${s.owned.slice(-6).map(esc).join("")}</small></strong></article>
        ${d.length ? `<p class="parent-help">Сүүлийн зургууд</p><div class="x-gallery">${d.map((src) => `<img alt="" src="${src}">`).join("")}</div>` : ""}`;
      panel.appendChild(box);
    }
  };
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-limit]");
    if (!b) return;
    localStorage.setItem("miniiOdLimit", b.dataset.limit);
    localStorage.removeItem("miniiOdLimitBypass");
    restShown = false;
    window.renderParentCenter();
  });

  /* ---------------- 5. Хүүхдэд тохирох "Зураг таах" ----------------
   * Судалгаа: хүүхдийн гүйцэтгэлд хүндрэлийг тааруулах, тодорхой (юу буруу болсныг хэлсэн) хариу өгөх нь
   * зүгээр "сайн байна"-аас илүү үр дүнтэй. 2 сонголтоос эхэлж, сүүлийн 8 хариултын нарийвчлалаар 3–4 болно.
   * Алдсан үгс дахин илүү олон гарна. Нийт зөв хариултаар шинэ ангилал нээгдэнэ. */
  const getAd = () => readJson("miniiOdAdaptive", { hist: [], miss: {}, total: 0 });
  const saveAd = (a) => writeJson("miniiOdAdaptive", a);
  function adLevel(a) {
    const h = a.hist.slice(-8); if (h.length < 4) return 2;
    const acc = h.reduce((s, x) => s + x, 0) / h.length;
    return acc >= 0.85 ? 4 : acc >= 0.6 ? 3 : 2;
  }
  function adPool(a) {
    const cats = ["fruits", "animals"];
    if (a.total >= 10) cats.push("food", "vehicles");
    if (a.total >= 25) cats.push("body", "colors", "shapes");
    return cats.flatMap((c) => (words[c] || []).slice(0, 15));
  }
  function weightedPick(pool, miss) {
    const w = pool.map((x) => 1 + 3 * (miss[x[1]] || 0)); const sum = w.reduce((s, x) => s + x, 0);
    let r = Math.random() * sum; for (let i = 0; i < pool.length; i++) { r -= w[i]; if (r <= 0) return pool[i]; }
    return pool[0];
  }
  window.newGame = function () {
    const a = getAd(); const n = adLevel(a); const pool = adPool(a);
    const answer = weightedPick(pool, a.miss);
    const others = pool.filter((x) => x[1] !== answer[1]).sort(() => Math.random() - 0.5).slice(0, n - 1);
    const choices = [answer, ...others].sort(() => Math.random() - 0.5);
    state.gameAnswer = answer;
    $("#gamePrompt").textContent = T("Дууг сонсоод зөв зургийг дар.", "Listen and tap the right picture.") + "  " + "●".repeat(n - 1) + "○".repeat(4 - n);
    const grid = $("#gameChoices");
    grid.dataset.n = n;
    grid.innerHTML = choices.map((item, index) => `
      <button class="choice" data-choice="${esc(item[1])}" type="button">
        <img alt="${esc(label(item))}" src="${imageUrl(item[2], index + 50)}" onerror="this.onerror=null;this.src='${fallbackImage(index + 50)}';" />
        <span>${esc(label(item))}</span>
      </button>`).join("");
  };
  // app.js-ийн дарах үйлдлээс өмнө (capture) хариултыг бүртгэж, буруу бол тодорхой хариу өгнө
  document.addEventListener("click", (e) => {
    const c = e.target.closest(".choice");
    if (!c || !state.gameAnswer || c.classList.contains("correct") || c.classList.contains("wrong")) return;
    const ans = state.gameAnswer; const ok = c.dataset.choice === ans[1];
    const a = getAd(); a.hist = [...a.hist, ok ? 1 : 0].slice(-20);
    if (ok) { a.total += 1; if (a.miss[ans[1]]) a.miss[ans[1]] -= 1; }
    else {
      a.miss[ans[1]] = Math.min(5, (a.miss[ans[1]] || 0) + 1);
      const tapped = [...Object.values(words)].flat().find((w) => w[1] === c.dataset.choice);
      setTimeout(() => { if (tapped) speak(label(tapped), state.lang); }, 1300);
      setTimeout(() => {
        if (state.gameAnswer !== ans) return;
        const right = document.querySelector(`.choice[data-choice="${CSS.escape(ans[1])}"]`);
        if (right) right.classList.add("x-hint");
        speak(label(ans), state.lang);
      }, 2500);
    }
    saveAd(a);
  }, true);

  /* ---------------- 6. Гэрээс ол (бодит ертөнцтэй холбох, эцэг эхтэй хамт) ----------------
   * Судалгаа: 2–3 настай хүүхэд дэлгэцээс сурсан зүйлээ бодит амьдралд шилжүүлэхэд хүндрэлтэй байдаг;
   * эцэг эхтэй хамт, бодит эд зүйлтэй холбох нь үүнийг багасгана. */
  // Монгол хэлний нөхцөл залгаварыг алдахгүйн тулд үгийг томоор, үйлдлийг тусад нь бичнэ
  const HUNT = [
    { cat: "body", n: 10, mn: "👉 Өөрийнхөө биен дээр заагаарай!", en: "👉 Point to it on yourself!" },
    { cat: "colors", n: 8, mn: "🔎 Ийм өнгөтэй юм олоорой!", en: "🔎 Find something this colour!" },
    { cat: "fruits", n: 10, mn: "🔎 Гэрээс олоорой!", en: "🔎 Find it at home!" },
    { cat: "food", n: 12, mn: "🍳 Гал тогооноос олоорой!", en: "🍳 Find it in the kitchen!" },
    { cat: "family", n: 7, mn: "🤗 Хаана байна? Очоод тэврээрэй!", en: "🤗 Where are they? Give a hug!" },
  ];
  const hunt = { item: null, kind: null };
  function huntPanel() {
    const sec = document.getElementById("screen-games");
    const modes = sec.querySelector(".x-modes");
    const b = document.createElement("button");
    b.className = "x-mode"; b.dataset.mode = "hunt"; b.type = "button";
    b.innerHTML = `🏠 <span data-x-t="Гэрээс ол|Find it">Гэрээс ол</span>`;
    modes.appendChild(b); modes.classList.add("x-three");
    const box = document.createElement("div");
    box.className = "game-panel x-hunt"; box.hidden = true;
    box.innerHTML = `<div class="x-hunt-card"><div class="x-hunt-pic" id="huntPic"></div><h3 id="huntWord"></h3><p id="huntText" class="x-hunt-do"></p>
      <p class="x-hunt-tip" data-x-t="Аав ээж хамт тоглоорой: хүүхэд олсны дараа ✅ дарна.|Play together: tap ✅ when your child finds it.">Аав ээж хамт тоглоорой: хүүхэд олсны дараа ✅ дарна.</p></div>
      <div class="x-hunt-btns"><button class="x-hb" data-h="say" type="button">🔊</button><button class="x-hb ok" data-h="found" type="button">✅ <span data-x-t="Оллоо!|Found it!">Оллоо!</span></button><button class="x-hb" data-h="next" type="button">⏭️</button></div>`;
    sec.querySelector(".x-memory").after(box);
    modes.addEventListener("click", (e) => {
      const m = e.target.closest(".x-mode"); if (!m) return;
      const isHunt = m.dataset.mode === "hunt";
      box.hidden = !isHunt;
      if (isHunt) {
        modes.querySelectorAll(".x-mode").forEach((x) => x.classList.toggle("on", x === m));
        sec.querySelector(".game-panel:not(.x-memory):not(.x-hunt)").hidden = true;
        sec.querySelector(".x-memory").hidden = true;
        nextHunt();
      }
    });
    box.addEventListener("click", (e) => {
      const h = e.target.closest("[data-h]"); if (!h) return;
      if (h.dataset.h === "say") speak(label(hunt.item), state.lang);
      if (h.dataset.h === "next") nextHunt();
      if (h.dataset.h === "found") {
        celebrate(); saveProgress(); trackStat("correct", 1);
        const pic = document.getElementById("huntPic"); pic.classList.remove("pop"); void pic.offsetWidth; pic.classList.add("pop");
        setTimeout(nextHunt, 1800);
      }
    });
  }
  // "grandmother" дотор "mother" орсон тул ерөнхий emoji-гоос өмнө нарийн тааруулна
  const FAM = [["grandmother", "👵"], ["grandfather", "👴"], ["grandma", "👵"], ["grandpa", "👴"], ["mother", "👩"], ["father", "👨"],
    ["sister", "👧"], ["brother", "👦"], ["baby", "👶"], ["child", "👶"], ["aunt", "👩‍🦰"], ["uncle", "🧔"], ["cousin", "🧒"], ["family", "👨‍👩‍👧"]];
  const familyEmoji = (q) => { if (!/family/.test(q)) return null; const f = FAM.find(([k]) => q.includes(k)); return f ? f[1] : null; };
  function nextHunt() {
    const kind = HUNT[Math.floor(Math.random() * HUNT.length)];
    const list = (words[kind.cat] || []).slice(0, kind.n); if (!list.length) return;
    let item; do { item = list[Math.floor(Math.random() * list.length)]; } while (list.length > 1 && hunt.item && item[1] === hunt.item[1]);
    hunt.item = item; hunt.kind = kind;
    const name = label(item);
    document.getElementById("huntWord").textContent = name;
    document.getElementById("huntText").textContent = mn() ? kind.mn : kind.en;
    const pic = document.getElementById("huntPic");
    const hex = (item[2].match(/#[0-9a-f]{6}/i) || [])[0];
    if (kind.cat === "colors" && hex) pic.innerHTML = `<span class="x-swatch" style="background:${hex}"></span>`;
    else if (photoOf(item)) pic.innerHTML = `<img class="x-hunt-photo" alt="${esc(name)}" src="${esc(photoOf(item))}">`;
    else pic.innerHTML = `<span class="x-hunt-emoji">${esc(familyEmoji(item[2]) || cartoonEmoji(item[2]) || "⭐")}</span>`;
    speak(name, state.lang);
  }

  /* ---------------- 7. Хамтдаа ярилцъя (эцэг эхэд) ---------------- */
  const TALK = {
    animals: (w) => `"${w}" ямар дуугардаг вэ? Хамтдаа дуурайгаарай.`,
    fruits: (w) => `Дэлгүүр орохдоо "${w}"-ийг хамтдаа хайгаарай.`,
    food: (w) => `Хоол идэхдээ "${w}" гэж нэрлээд заагаарай.`,
    vehicles: (w) => `Гадаа явахдаа "${w}" харвал хамтдаа нэрлээрэй.`,
    body: (w) => `Толины өмнө "${w}"-ээ хамтдаа заагаарай.`,
    colors: (w) => `Гэрээс "${w}" өнгөтэй 3 юм хамтдаа олоорой.`,
    shapes: (w) => `Гэрээс "${w}" хэлбэртэй юм хайгаарай.`,
    numbers: (w) => `Хуруугаараа "${w}" хүртэл хамт тоолоорой.`,
    family: (w) => `"${w}"-ийн зургийг үзээд нэрийг нь хэлүүлээрэй.`,
    countries: (w) => `Газрын зургаас "${w}"-ийг хамтдаа олоорой.`,
  };
  const seenKey = () => "miniiOdSeen";
  function recordSeen(cat, word) {
    const s = readJson(seenKey(), {}); const d = todayKey();
    Object.keys(s).forEach((k) => { if (k < todayKey(-7)) delete s[k]; });
    const list = s[d] || []; if (!list.some((x) => x[1] === word)) list.push([cat, word]);
    s[d] = list.slice(-40); writeJson(seenKey(), s);
  }
  document.addEventListener("click", (e) => {
    const c = e.target.closest(".word-card[data-word-index]"); if (!c) return;
    const w = (words[state.category] || [])[Number(c.dataset.wordIndex)]; if (w) recordSeen(state.category, w[0]);
  }, true);
  function talkBox() {
    const today = readJson(seenKey(), {})[todayKey()] || [];
    if (!today.length) return `<div class="x-talk"><h4>💬 Хамтдаа ярилцъя</h4><p class="parent-help">Өнөөдөр хүүхэд үг үзээгүй байна. Үг үзсэний дараа энд ярилцах санаа гарна.</p></div>`;
    const recent = today.slice(-12).reverse();
    const byCat = recent.filter((x, i, a) => a.findIndex((y) => y[0] === x[0]) === i);
    const ideas = [...byCat, ...recent.filter((x) => !byCat.includes(x))].slice(0, 3);
    return `<div class="x-talk"><h4>💬 Хамтдаа ярилцъя</h4>
      <p class="parent-help">Өнөөдөр үзсэн ${today.length} үг: ${today.map((x) => esc(x[1])).join(", ")}</p>
      <ul>${ideas.map(([c, w]) => `<li>${esc((TALK[c] || TALK.animals)(w))}</li>`).join("")}</ul>
      <p class="parent-help">Дэлгэцээс сурсан үгийг бодит амьдралд давтах нь хүүхдэд хамгийн сайн тогтдог.</p></div>`;
  }
  const baseRenderParent2 = window.renderParentCenter;
  window.renderParentCenter = function () {
    baseRenderParent2.apply(this, arguments);
    if (state.parentTab !== "report") return;
    const panel = document.getElementById("parentPanel"); if (!panel) return;
    const a = getAd(); const h = a.hist.slice(-8);
    const box = document.createElement("div");
    box.innerHTML = talkBox() + `<div class="x-report"><article><span>Тоглоомын түвшин (сүүлийн ${h.length} хариулт)</span><strong>${adLevel(a)} сонголт · ${h.length ? Math.round(h.reduce((s, x) => s + x, 0) / h.length * 100) : 0}% зөв</strong></article></div>`;
    panel.appendChild(box);
  };

  /* ---------------- 8. Бодит зургууд ----------------
   * photos.js (window.MINII_PHOTOS) дахь шалгагдсан 185 зургийг хайлтын түлхүүрээр нь сольж харуулна.
   * Зураггүй үгс (тоо, өнгө, дүрс, далбаа болон шалгалтад тэнцээгүй 4 үг) хуучин дүрслэлээ хэвээр ашиглана. */
  const PHOTOS = window.MINII_PHOTOS || {};
  const baseImageUrl = window.imageUrl;
  window.imageUrl = function (query, index) { return PHOTOS[query] || baseImageUrl(query, index); };
  const photoOf = (item) => PHOTOS[item[2]] || null;

  /* ---------------- хэл солих, эхлүүлэх ---------------- */
  function relabel() {
    document.querySelectorAll("[data-x-t]").forEach((el) => { const [m, e] = el.dataset.xT.split("|"); el.textContent = T(m, e); });
    stickerButton();
  }
  const baseRefresh = window.refreshLanguage;
  window.refreshLanguage = function () { baseRefresh.apply(this, arguments); relabel(); };

  function boot() {
    const hero = document.querySelector(".hero-actions");
    if (hero) {
      const b = document.createElement("button");
      b.id = "stickerBtn"; b.className = "x-sticker-btn"; b.type = "button";
      b.setAttribute("aria-label", "Наалтын ном");
      b.addEventListener("click", openBook);
      hero.insertBefore(b, hero.firstChild);
    }
    drawScreen();
    gameModes();
    huntPanel();
    // app.js эхлэхдээ хуучин зургаар зурсан тул бодит зургаар дахин зурна
    try { renderWords(); } catch (_) {}
    if (state.gameAnswer) newGame();
    const credit = document.querySelector(".asset-credit");
    if (credit && !credit.querySelector('[href="credits.html"]')) {
      const a = document.createElement("a"); a.href = "credits.html"; a.textContent = "Зургийн эх сурвалж";
      credit.append(" · ", a);
    }
    relabel();
    // Зурах дэлгэц нээгдэхэд canvas-ийн хэмжээг тааруулна (далд үед 0 өргөнтэй байдаг)
    document.addEventListener("click", (e) => { if (e.target.closest('.nav-btn[data-target="draw"]')) setTimeout(sizeCanvas, 30); });
    setInterval(tickGuarded, 15000);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
