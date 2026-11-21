/* Hero Calc — calculator engine + summoning, stones, showdowns, codex. */
(function () {
  const C = window.HC_CHARS, FAC = window.HC_FACTIONS, FX = window.HC_FX, portrait = window.HC_PORTRAIT;
  const byId = Object.fromEntries(C.map(c => [c.id, c]));
  const $ = id => document.getElementById(id);
  const pick = a => a[(Math.random() * a.length) | 0];
  const SIDE = { h: "HERO", v: "VILLAIN", a: "ANTI-HERO" };
  const SIDE_PL = { h: "Heroes", v: "Villains", a: "Anti-heroes" };
  const STAT_L = ["INT", "STR", "SPD", "DUR", "NRG", "FGT"];
  const OPS = ["+", "−", "×", "÷"];
  const isOp = x => OPS.includes(x);
  const STONES = [
    { key: "+", name: "Space", col: "#3b82f6" }, { key: "−", name: "Soul", col: "#f97316" },
    { key: "×", name: "Power", col: "#a855f7" }, { key: "÷", name: "Reality", col: "#ef4444" },
    { key: "sqrt", name: "Mind", col: "#facc15" }, { key: "sq", name: "Time", col: "#22c55e" }
  ];
  const store = {
    get(k, d) { try { const v = localStorage.getItem("herocalc." + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem("herocalc." + k, JSON.stringify(v)); } catch (e) {} }
  };

  const st = {
    tokens: [], cur: "", result: null, justEval: false, error: null, lastExpr: "",
    summoned: [], stones: new Set(), tug: 0, current: null,
    disc: new Set(store.get("disc", []).filter(id => byId[id])), lastFx: 0, typeTimer: null, typeFull: "",
    reveal: !!store.get("reveal", false)
  };

  /* ─────────── key layout ─────────── */
  const KEYS = [
    { k: "AC", cls: "fn ac", label: "AC", sub: "RESET" }, { k: "back", cls: "fn", label: "⌫", sub: "UNDO" },
    { k: "%", cls: "fn", label: "%", sub: "WILD" }, { k: "÷", cls: "op", label: "÷", sub: "RIFT" },
    { k: "sqrt", cls: "op", label: "√", sub: "GENIUS" }, { k: "sq", cls: "op", label: "x²", sub: "POWER" },
    { k: "neg", cls: "fn", label: "±", sub: "VARIANT" }, { k: "×", cls: "op", label: "×", sub: "CLONE" },
    { k: "7" }, { k: "8" }, { k: "9" }, { k: "−", cls: "op", label: "−", sub: "AMBUSH" },
    { k: "4" }, { k: "5" }, { k: "6" }, { k: "+", cls: "op", label: "+", sub: "ALLY" },
    { k: "1" }, { k: "2" }, { k: "3" }, { k: "=", cls: "eq", label: "=", sub: "SHOWDOWN" },
    { k: "0", cls: "zero" }, { k: ".", cls: "fn", label: "·", sub: "SPARK" }
  ];
  const keyEls = {};
  function buildKeys() {
    const wrap = $("keys");
    for (const d of KEYS) {
      const b = document.createElement("button");
      b.type = "button"; b.dataset.k = d.k;
      if (/^\d$/.test(d.k)) {
        const f = FAC[+d.k];
        b.className = "key digit " + (d.cls || ""); b.style.setProperty("--kc", f.col);
        b.innerHTML = `${d.k}<small>${f.short}</small>`; b.setAttribute("aria-label", `${d.k}, summons ${f.name}`);
      } else {
        b.className = "key " + d.cls;
        const stone = STONES.find(s => s.key === d.k);
        if (stone) b.style.setProperty("--kc", stone.col);
        b.innerHTML = `${d.label}<small>${d.sub}</small>`;
        b.setAttribute("aria-label", { AC: "All clear", back: "Backspace", "%": "Percent", "÷": "Divide", sqrt: "Square root", sq: "Square", neg: "Plus minus", "×": "Multiply", "−": "Subtract", "+": "Add", "=": "Equals", ".": "Decimal point" }[d.k]);
      }
      b.addEventListener("pointerdown", e => { const r = b.getBoundingClientRect(); b.style.setProperty("--rx", (e.clientX - r.left) + "px"); b.style.setProperty("--ry", (e.clientY - r.top) + "px"); });
      b.addEventListener("click", () => press(d.k, b));
      wrap.appendChild(b); keyEls[d.k] = b;
    }
  }

  /* ─────────── number helpers ─────────── */
  function fmt(n) {
    if (!isFinite(n)) return String(n);
    if (Object.is(n, -0)) n = 0;
    const a = Math.abs(n);
    if (a !== 0 && (a >= 1e15 || a < 1e-9)) return n.toExponential(8).replace(/\.?0+e/, "e");
    return String(parseFloat(n.toPrecision(12)));
  }
  function pretty(s) {
    if (s === "" ) return s;
    if (s === "-") return "−";
    if (/e/i.test(s)) return s.replace("-", "−");
    const neg = s[0] === "-"; let [i, d] = s.replace("-", "").split(".");
    i = i.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return (neg ? "−" : "") + i + (d !== undefined ? "." + d : "");
  }
  function evaluate(toks) {
    const vals = [parseFloat(toks[0])], ops = [];
    for (let i = 1; i < toks.length; i += 2) {
      const op = toks[i], v = parseFloat(toks[i + 1]);
      if (op === "×" || op === "÷") { const a = vals.pop(); if (op === "÷" && v === 0) return { err: "div0" }; vals.push(op === "×" ? a * v : a / v); }
      else { ops.push(op); vals.push(v); }
    }
    let r = vals[0]; ops.forEach((op, i) => { r = op === "+" ? r + vals[i + 1] : r - vals[i + 1]; });
    if (!isFinite(r) || Math.abs(r) >= 1e100) return { err: "overflow" };
    return { v: parseFloat(r.toPrecision(14)) };
  }

  /* ─────────── calculator state transitions ─────────── */
  function newBattle() { st.summoned = []; st.tug = 0; renderSquad(); renderTug(); }
  function continueFromResult() { if (st.justEval) { st.tokens = [fmt(st.result)]; st.cur = ""; st.justEval = false; st.lastExpr = ""; newBattle(); } }
  function inputDigit(d) {
    if (st.justEval) { st.tokens = []; st.cur = ""; st.justEval = false; st.lastExpr = ""; newBattle(); }
    if (st.cur.replace(/[-.]/g, "").length >= 15) return;
    if (st.cur === "0") st.cur = d; else if (st.cur === "-0") st.cur = "-" + d; else st.cur += d;
  }
  function inputDot() {
    if (st.justEval) { st.tokens = []; st.cur = ""; st.justEval = false; st.lastExpr = ""; newBattle(); }
    if (st.cur.includes(".")) return;
    st.cur = (st.cur === "" || st.cur === "-" ? st.cur + "0" : st.cur) + ".";
  }
  function inputOp(op) {
    continueFromResult();
    if (st.cur !== "" && st.cur !== "-") { st.tokens.push(st.cur.replace(/\.$/, "")); st.cur = ""; }
    else if (st.cur === "-") st.cur = "";
    if (!st.tokens.length) st.tokens.push("0");
    const last = st.tokens[st.tokens.length - 1];
    if (isOp(last)) st.tokens[st.tokens.length - 1] = op; else st.tokens.push(op);
  }
  function takeValue() {
    if (st.cur !== "" && st.cur !== "-") return parseFloat(st.cur);
    if (st.justEval) { const r = st.result; st.tokens = []; st.justEval = false; st.lastExpr = ""; newBattle(); st.cur = fmt(r); return r; }
    const last = st.tokens[st.tokens.length - 1];
    if (last !== undefined && !isOp(last)) { st.tokens.pop(); st.cur = last; return parseFloat(last); }
    st.cur = "0"; return 0;
  }
  function currentValue() {
    if (st.cur !== "" && st.cur !== "-") return parseFloat(st.cur);
    if (st.justEval) return st.result;
    const last = st.tokens[st.tokens.length - 1];
    if (last !== undefined && !isOp(last)) return parseFloat(last);
    return 0;
  }
  function setCurrent(n) {
    if (st.cur !== "" && st.cur !== "-") { st.cur = fmt(n); return; }
    if (st.justEval) { st.result = n; return; }
    const i = st.tokens.length - 1;
    if (i >= 0 && !isOp(st.tokens[i])) st.tokens[i] = fmt(n); else st.cur = fmt(n);
  }
  function clearAll() { st.tokens = []; st.cur = ""; st.result = null; st.justEval = false; st.error = null; st.lastExpr = ""; newBattle(); }
  function backspace() {
    if (st.justEval) { st.justEval = false; st.tokens = []; st.cur = fmt(st.result); st.lastExpr = ""; return; }
    if (st.cur !== "") { st.cur = st.cur.slice(0, -1); if (st.cur === "-") st.cur = ""; return; }
    const last = st.tokens.pop(); if (last !== undefined && !isOp(last)) st.cur = last.slice(0, -1);
  }

  /* ─────────── rendering ─────────── */
  function render() {
    const exprEl = $("expr"), valEl = $("val");
    let expr = st.justEval ? st.lastExpr : st.tokens.map(t => isOp(t) ? t : pretty(t)).join(" ");
    exprEl.innerHTML = `<bdi>${expr || "&nbsp;"}</bdi>`;
    valEl.classList.remove("err", "small");
    let v;
    if (st.error) { v = st.error; valEl.classList.add("err"); }
    else if (st.cur !== "") v = pretty(st.cur);
    else if (st.justEval) v = pretty(fmt(st.result));
    else { const last = st.tokens[st.tokens.length - 1]; v = last !== undefined && !isOp(last) ? pretty(last) : (st.tokens.length ? pretty(st.tokens[st.tokens.length - 2] || "0") : "0"); }
    if (!st.error && v.length > 11) valEl.classList.add("small");
    valEl.textContent = v;
  }
  function renderTug() {
    const pct = Math.max(5, Math.min(95, 50 + st.tug * 6));
    $("tugFill").style.width = pct + "%";
  }
  function renderSquad() {
    const el = $("squad"); el.innerHTML = "";
    st.summoned.slice(-10).forEach(id => {
      const ch = byId[id], b = document.createElement("button");
      b.className = "chip " + ch.s; b.title = ch.n; b.dataset.id = id; b.innerHTML = portrait(ch);
      b.addEventListener("click", () => view(ch, b));
      el.appendChild(b);
    });
  }
  function renderStones() {
    const el = $("stones");
    if (!el.children.length) STONES.forEach(s => { const d = document.createElement("div"); d.className = "stone"; d.style.setProperty("--sc", s.col); d.title = s.name + " Stone"; d.dataset.key = s.key; el.appendChild(d); });
    [...el.children].forEach(d => d.classList.toggle("on", st.stones.has(d.dataset.key)));
    $("snapBtn").disabled = st.stones.size < 6;
  }
  function renderFactions() {
    const el = $("factions"); el.innerHTML = "";
    FAC.forEach(f => {
      const all = C.filter(c => c.k === f.k), got = all.filter(c => st.disc.has(c.id)).length;
      const b = document.createElement("button"); b.className = "fac"; b.type = "button"; b.style.setProperty("--fc", f.col);
      b.innerHTML = `<b>${f.k}</b>${f.name}<em>${got}/${all.length}</em>`; b.title = `Summon from ${f.name}`;
      b.addEventListener("click", () => { const ch = pickFromKey(f.k); view(ch, b); });
      el.appendChild(b);
    });
  }
  function updateCount() { $("found").textContent = st.disc.size; $("total").textContent = C.length; $("cxFound").textContent = st.disc.size; $("cxTotal").textContent = C.length; }

  /* ─────────── character card ─────────── */
  function brighten(hex) {
    const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const L = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    if (L > .42) return hex;
    const k = .42 / Math.max(L, .05), mix = Math.min(.7, 1 - L / .42);
    const f = c => Math.round(c + (255 - c) * mix).toString(16).padStart(2, "0");
    return "#" + f(r) + f(g) + f(b);
  }
  const ENTRY = { smash: "slam", sonic: "slam", embiggen: "slam", stones: "slam", portal: "portal", time: "portal", hex: "portal", illusion: "portal", glitch: "glitch", cube: "glitch", phase: "phase", invisible: "phase", bamf: "phase", psychic: "phase", lightning: "drop", zap: "drop", fire: "drop", cosmic: "drop", beam: "drop" };
  function setCard(ch) {
    st.current = ch;
    const root = document.documentElement.style;
    root.setProperty("--p", ch.c[0]); root.setProperty("--s", ch.c[1]); root.setProperty("--a", brighten(ch.c[2]));
    const por = $("portrait"); por.className = "portrait"; por.innerHTML = portrait(ch); void por.offsetWidth; por.classList.add("in-" + (ENTRY[ch.fx] || "rise"));
    const badge = $("cSide"); badge.className = "side-badge " + ch.s; badge.textContent = SIDE[ch.s];
    const f = FAC[ch.k];
    $("cTeam").textContent = `${f.name} · key ${ch.k}`;
    $("cName").textContent = ch.n;
    $("cAlias").textContent = ch.r;
    const foe = ch.foe && byId[ch.foe];
    $("cMeta").innerHTML = `<span>Debut <b>${ch.d}</b></span>` + (foe ? `<span>Nemesis <button class="link" data-foe="${foe.id}">${foe.n}</button></span>` : `<span>Nemesis <b>—</b></span>`);
    const fb = $("cMeta").querySelector("[data-foe]"); if (fb) fb.addEventListener("click", () => view(byId[fb.dataset.foe], fb));
    $("cPowers").textContent = ch.pw;
    $("cStats").innerHTML = STAT_L.map((l, i) => `<div class="stat"><span>${l}</span><span class="bar"><i data-w="${(ch.st[i] / 7) * 100}"></i></span><em>${ch.st[i]}</em></div>`).join("");
    requestAnimationFrame(() => requestAnimationFrame(() => $("cStats").querySelectorAll("i").forEach(i => i.style.width = i.dataset.w + "%")));
    typeLore(ch.lore);
    $("cFact").textContent = ch.fact;
    const bub = $("cCry"); bub.textContent = ch.cry; bub.classList.remove("pop"); void bub.offsetWidth; bub.classList.add("pop");
  }
  function typeLore(text) {
    clearInterval(st.typeTimer); st.typeFull = text;
    const el = $("cLore");
    if (FX.REDUCE) { el.textContent = text; el.classList.remove("typing"); return; }
    el.textContent = ""; el.classList.add("typing"); let i = 0;
    st.typeTimer = setInterval(() => { i += 3; el.textContent = text.slice(0, i); if (i >= text.length) { clearInterval(st.typeTimer); el.classList.remove("typing"); } }, 16);
  }
  function skipType() { clearInterval(st.typeTimer); $("cLore").textContent = st.typeFull || $("cLore").textContent; $("cLore").classList.remove("typing"); }

  /* ─────────── summoning ─────────── */
  const centerOf = el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  const portraitCenter = () => centerOf($("portrait"));
  function prefer(pool) {
    const unseen = pool.filter(c => !st.disc.has(c.id) && c !== st.current);
    if (unseen.length && Math.random() < .6) return pick(unseen);
    const others = pool.filter(c => c !== st.current);
    return pick(others.length ? others : pool);
  }
  const pickFromKey = k => prefer(C.filter(c => c.k === k));
  function discover(ch) {
    if (st.disc.has(ch.id)) return;
    st.disc.add(ch.id); store.set("disc", [...st.disc]); updateCount(); renderFactions();
    if (st.disc.size === C.length) { toast("MULTIVERSE COMPLETE", `All ${C.length} characters discovered. You’re basically the Watcher now.`, "#facc15", 4500); FX.SND.play("fanfare"); }
    else if (st.disc.size > 1 && !sdOpen) toast("NEW!", `${ch.n} added to the codex (${st.disc.size}/${C.length})`, ch.s === "v" ? "#dc2626" : ch.s === "a" ? "#7c3aed" : "#1d4ed8", 1800);
  }
  function sfxPop(ch, t, word) {
    document.querySelectorAll(".sfxpop").forEach((e, i, all) => { if (all.length > 2 && i === 0) e.remove(); });
    const d = document.createElement("div"); d.className = "sfxpop"; d.textContent = word || ch.sfx;
    d.style.setProperty("--c", brighten(ch.c[2]));
    d.style.left = Math.max(90, Math.min(innerWidth - 90, t.x)) + "px"; d.style.top = Math.max(60, t.y - 46) + "px";
    document.body.appendChild(d); setTimeout(() => d.remove(), 1000);
  }
  function runFx(ch, t) {
    const now = performance.now(); if (now - st.lastFx < 110) return; st.lastFx = now;
    FX.run(ch.fx, ch, t, portraitCenter(), ch.fv);
    sfxPop(ch, t);
    if (ch.fx === "fourthwall") toast("DEADPOOL:", pick(QUIPS), "#b91c1c", 3200);
  }
  function summon(ch, t, how) {
    setCard(ch); discover(ch);
    st.summoned.push(ch.id); renderSquad();
    st.tug += ch.s === "h" ? 1 : ch.s === "v" ? -1 : 0; st.tug = Math.max(-8, Math.min(8, st.tug)); renderTug();
    runFx(ch, t);
    log(ch.s, ch.s === "v" ? "☠" : ch.s === "a" ? "✦" : "★", `<b>${ch.n}</b> ${how} — ${ch.sfx}`);
  }
  function view(ch, el) { setCard(ch); discover(ch); runFx(ch, el ? centerOf(el) : portraitCenter()); }

  /* ─────────── banners, toasts, log ─────────── */
  function banner(text, col) {
    document.querySelectorAll(".banner").forEach(e => e.remove());
    const d = document.createElement("div"); d.className = "banner"; d.textContent = text; d.style.setProperty("--bc", col || "#fff");
    document.body.appendChild(d); setTimeout(() => d.remove(), 1150);
  }
  let toastT = null;
  function toast(title, text, col, ms = 2600) {
    const el = $("toast"); el.innerHTML = `<b>${title}</b> ${text}`; el.style.setProperty("--tc", col || "#dc2626");
    el.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove("show"), ms);
  }
  function log(cls, icon, html) {
    const ol = $("log"), li = document.createElement("li"); li.className = cls; li.innerHTML = `<span>${icon}</span><span>${html}</span>`;
    ol.prepend(li); while (ol.children.length > 40) ol.lastChild.remove();
  }
  const QUIPS = [
    "Hey, you! Yeah, the one pressing buttons. Nice finger work.",
    "A calculator crossover? My lawyers will call your lawyers.",
    "Pro tip: divide by zero. Do it. DO IT.",
    "I was promised a solo calculator. This is a team-up. I feel used.",
    "I’m the only one here who knows we’re all made of JavaScript.",
    "Math? I thought this was a chimichanga ordering app.",
    "If you type 98 and hit equals, you get my origin. You’re welcome.",
    "Somewhere, a fourth wall is crying. It’s me. I broke it."
  ];

  /* ─────────── operators ─────────── */
  function collectStone(key, el) {
    const s = STONES.find(x => x.key === key); if (!s || st.stones.has(key)) return;
    st.stones.add(key);
    const gem = [...$("stones").children].find(g => g.dataset.key === key);
    FX.trail(centerOf(el), centerOf(gem), s.col); FX.SND.play("stone");
    setTimeout(renderStones, 550);
    if (st.stones.size === 6) {
      setTimeout(() => { banner("GAUNTLET READY", "#facc15"); toast("ALL SIX STONES!", "The gauntlet is complete. Press SNAP to halve whatever’s on screen.", "#ca8a04", 4000); FX.SND.play("fanfare"); }, 600);
      log("win", "💎", "All six <b>Infinity Stones</b> collected — SNAP is armed");
    } else toast(`${s.name.toUpperCase()} STONE`, `acquired (${st.stones.size}/6). Use every operator to fill the gauntlet.`, s.col, 1800);
  }
  const OP_EVENT = {
    "+": { word: "ALLY!", pool: () => C.filter(c => c.s === "h"), how: "joins as an ally (+)" },
    "−": { word: "AMBUSH!", pool: () => C.filter(c => c.s === "v"), how: "springs an ambush (−)" },
    "×": { word: "CLONE ×2!", pool: () => C, how: "multiplies in (×)" },
    "÷": { word: "RIFT!", pool: () => C.filter(c => c.s !== "h"), how: "slips through a rift (÷)" },
    sqrt: { word: "GENIUS!", pool: () => C.filter(c => c.st[0] >= 6), how: "brings the brains (√)" },
    sq: { word: "POWER²!", pool: () => C.filter(c => c.st[1] >= 6), how: "squares up (x²)" },
    "%": { word: "WILD CARD!", pool: () => C.filter(c => c.s === "a"), how: "plays the wild card (%)" }
  };
  function opEvent(key, el) {
    const ev = OP_EVENT[key]; if (!ev) return;
    const t = centerOf(el), s = STONES.find(x => x.key === key);
    banner(ev.word, s ? s.col : "#fff");
    collectStone(key, el);
    summon(prefer(ev.pool()), t, ev.how);
    if (key === "×") setTimeout(() => { const ch2 = prefer(C); st.lastFx = 0; summon(ch2, { x: t.x + 60, y: t.y - 60 }, "arrives as a multiverse double"); }, 420);
  }
  function variant(el) {
    const cur = st.current, t = centerOf(el);
    const want = cur ? (cur.s === "h" ? "v" : "h") : pick(["h", "v"]);
    let pool = C.filter(c => c.s === want && (!cur || c.k === cur.k)); if (!pool.length) pool = C.filter(c => c.s === want);
    banner("VARIANT!", "#a855f7");
    summon(prefer(pool), t, cur ? `is the variant of ${cur.n} (±)` : "appears as a variant (±)");
  }

  /* ─────────── errors ─────────── */
  const ERRORS = {
    div0: { id: "dormammu", text: "∞ · lost in the Dark Dimension", toast: "Dividing by zero opened a door to the Dark Dimension. Dormammu says thanks.", fx: "portal", fv: "dark" },
    sqrtneg: { id: "mephisto", text: "√−n · Mephisto offers a deal", toast: "Imaginary numbers? Mephisto can make them real… for a small fee. Your soul.", fx: "fire", fv: "red" },
    overflow: { id: "galactus", text: "Too big · devoured by Galactus", toast: "That number was so large Galactus ate it. It was delicious, apparently.", fx: "cosmic" }
  };
  function errorEvent(type) {
    const e = ERRORS[type], ch = byId[e.id];
    st.error = e.text; st.tokens = []; st.cur = ""; st.justEval = false;
    setCard(ch); discover(ch);
    const t = centerOf($("val"));
    st.lastFx = 0; FX.run(e.fx, ch, t, portraitCenter(), e.fv); sfxPop(ch, t, "ERROR!");
    banner("ERROR!", "#ef4444"); toast(ch.n.toUpperCase() + ":", e.toast, "#b91c1c", 4200); FX.SND.play("doom");
    log("v", "⚠", `<b>${ch.n}</b> — ${e.text}`);
    st.tug = -8; renderTug();
  }

  /* ─────────── easter eggs ─────────── */
  const EGGS = {
    "616": { t: "EARTH-616", d: "The main Marvel universe — where most of the comics take place." },
    "3000": { t: "LOVE YOU 3000", d: "A number with a lot of heart. Tony would approve.", id: "iron-man" },
    "1939": { t: "MARVEL COMICS #1", d: "1939: Timely’s first comic debuts the android Human Torch and Namor.", id: "namor" },
    "1941": { t: "CAPTAIN AMERICA COMICS #1", d: "March 1941: Steve Rogers punches his way onto newsstands.", id: "captain-america" },
    "1961": { t: "THE MARVEL AGE BEGINS", d: "Fantastic Four #1 lands in November 1961.", id: "mister-fantastic" },
    "1962": { t: "THE BIG BANG OF 1962", d: "Hulk, Thor, Ant-Man and Spider-Man all debut this year.", id: "spider-man" },
    "1963": { t: "ASSEMBLED & UNCANNY", d: "Avengers #1 and X-Men #1 both launch in September 1963.", id: "professor-x" },
    "14000605": { t: "ONE IN 14,000,605", d: "Of all the futures Doctor Strange viewed, this is the one where you typed this.", id: "doctor-strange" },
    "6": { t: "SIX STONES", d: "Space, Mind, Reality, Power, Time and Soul. Use all six operators to collect them.", id: "thanos" },
    "9": { t: "NINE REALMS", d: "The World Tree Yggdrasil holds Asgard, Midgard and seven more realms.", id: "thor" },
    "10": { t: "TEN RINGS", d: "Ten rings, ten powers — and one very bad temper.", id: "mandarin" },
    "50": { t: "HALF OF EVERYTHING", d: "Fifty percent. The Mad Titan’s favorite number.", id: "thanos" },
    "4": { t: "FANTASTIC FOUR", d: "Reed, Sue, Johnny and Ben — Marvel’s first family.", id: "mister-fantastic" },
    "5": { t: "THE ORIGINAL FIVE", d: "Cyclops, Marvel Girl, Beast, Iceman and Angel: the first X-Men class.", id: "cyclops" },
    "8": { t: "EIGHT LIMBS", d: "Four of flesh, four of metal. Doctor Octopus checks your work.", id: "doctor-octopus" },
    "15": { t: "AMAZING FANTASY #15", d: "August 1962: a radioactive spider changes everything.", id: "spider-man" },
    "39": { t: "TALES OF SUSPENSE #39", d: "Iron Man’s first appearance, in clunky grey armor.", id: "iron-man" },
    "48": { t: "FANTASTIC FOUR #48", d: "The Coming of Galactus — and his herald, the Silver Surfer.", id: "galactus" },
    "52": { t: "FANTASTIC FOUR #52", d: "Black Panther’s debut, July 1966.", id: "black-panther" },
    "83": { t: "JOURNEY INTO MYSTERY #83", d: "Dr. Donald Blake finds a walking stick that becomes Mjolnir.", id: "thor" },
    "98": { t: "NEW MUTANTS #98", d: "Deadpool’s first appearance. He hasn’t stopped talking since.", id: "deadpool" },
    "110": { t: "STRANGE TALES #110", d: "Doctor Strange and Wong both debut in July 1963.", id: "doctor-strange" },
    "129": { t: "AMAZING SPIDER-MAN #129", d: "The Punisher arrives — gunning for Spider-Man.", id: "punisher" },
    "181": { t: "INCREDIBLE HULK #181", d: "Wolverine’s first full appearance, brawling with Hulk and Wendigo.", id: "wolverine" },
    "300": { t: "AMAZING SPIDER-MAN #300", d: "Venom’s first full appearance, May 1988.", id: "venom" },
    "666": { t: "THE NUMBER OF THE DEAL", d: "Mephisto smiles. Always read the fine print.", id: "mephisto" },
    "1602": { t: "MARVEL 1602", d: "Neil Gaiman’s tale of heroes reborn in Elizabethan England." },
    "2099": { t: "2099", d: "The cyberpunk future of Spider-Man 2099 and friends.", id: "spider-man" },
    "42": { t: "THE ANSWER?", d: "Wrong franchise — but the Leader admits it’s a solid number.", id: "leader" }
  };

  /* ─────────── showdown ─────────── */
  const HERO_WIN = ["outsmarts", "outlasts", "overpowers", "outmaneuvers", "sends packing", "out-punches", "outwits", "flattens"];
  const VILLAIN_WIN = ["crushes", "outfoxes", "overwhelms", "humiliates", "ambushes", "outplays", "dominates", "steamrolls"];
  let sdTimer = null, sdOpen = false, sdWinner = null;
  function lastOf(side) { for (let i = st.summoned.length - 1; i >= 0; i--) { const c = byId[st.summoned[i]]; if (c.s === side) return c; } return null; }
  function equals(el) {
    let toks = [...st.tokens];
    if (st.cur !== "" && st.cur !== "-") toks.push(st.cur.replace(/\.$/, ""));
    if (!toks.length) toks = [st.justEval ? fmt(st.result) : "0"];
    if (isOp(toks[toks.length - 1])) toks.pop();
    const exprStr = toks.map(x => isOp(x) ? x : pretty(x)).join(" ");
    const r = evaluate(toks);
    if (r.err) { errorEvent(r.err); render(); return; }
    st.result = r.v; st.tokens = []; st.cur = ""; st.justEval = true; st.lastExpr = exprStr + " =";
    render(); showdown(r.v);
  }
  function showdown(v) {
    const egg = EGGS[fmt(v)];
    let hero = lastOf("h") || lastOf("a") || prefer(C.filter(c => c.s === "h"));
    let villain = lastOf("v") || prefer(C.filter(c => c.s === "v"));
    if (egg && egg.id) { const e = byId[egg.id]; if (e.s === "v") villain = e; else hero = e; }
    const outcome = v > 0 ? "hero" : v < 0 ? "villain" : "draw";
    const sd = $("showdown");
    sd.className = "showdown " + (outcome === "hero" ? "hero-wins" : outcome === "villain" ? "villain-wins" : "draw");
    sd.style.setProperty("--hc", hero.c[0]); sd.style.setProperty("--vc", villain.c[0]);
    $("sdHero").innerHTML = portrait(hero); $("sdVillain").innerHTML = portrait(villain);
    $("sdHeroName").textContent = hero.n; $("sdVillainName").textContent = villain.n;
    $("sdNum").textContent = pretty(fmt(v));
    const out = $("sdOut"), txt = $("sdText");
    if (outcome === "hero") { out.textContent = `${hero.n} wins!`; out.style.setProperty("--oc", "#1d4ed8"); txt.textContent = `${hero.n} ${pick(HERO_WIN)} ${villain.n}. “${hero.cry}”`; sdWinner = hero; }
    else if (outcome === "villain") { out.textContent = `${villain.n} wins!`; out.style.setProperty("--oc", "#b91c1c"); txt.textContent = `${villain.n} ${pick(VILLAIN_WIN)} ${hero.n}. “${villain.cry}”`; sdWinner = villain; }
    else { out.textContent = "Stalemate!"; out.style.setProperty("--oc", "#52525b"); txt.textContent = `Zero. ${hero.n} and ${villain.n} stare each other down — the multiverse holds its breath.`; sdWinner = null; }
    if (egg) { txt.innerHTML = `<b>Lore unlocked — ${egg.t}.</b> ${egg.d}`; }
    sd.hidden = false; sdOpen = true;
    [hero, villain].forEach(discover);
    FX.SND.play(outcome === "villain" ? "doom" : "fanfare");
    const cen = { x: innerWidth / 2, y: innerHeight * .4 };
    setTimeout(() => { if (!sdOpen) return; const w = sdWinner || hero; st.lastFx = 0; FX.run(w.fx, w, cen, outcome === "villain" ? { x: innerWidth * .8, y: innerHeight * .4 } : { x: innerWidth * .2, y: innerHeight * .4 }, w.fv); }, 650);
    if (egg) setTimeout(() => FX.burst(cen.x, cen.y, 60, { color: ["#facc15", "#fff", "#f97316"], max: 600 }), 900);
    const sum = outcome === "draw" ? `Stalemate between <b>${hero.n}</b> and <b>${villain.n}</b>` : `<b>${sdWinner.n}</b> beats <b>${(sdWinner === hero ? villain : hero).n}</b>`;
    log("win", outcome === "villain" ? "💀" : outcome === "hero" ? "🏆" : "⚖", `${sum} · ${pretty(fmt(v))}${egg ? ` · <b>${egg.t}</b>` : ""}`);
    clearTimeout(sdTimer); sdTimer = setTimeout(closeShowdown, egg ? 6500 : 4800);
  }
  function closeShowdown() {
    if (!sdOpen) return; sdOpen = false; clearTimeout(sdTimer);
    $("showdown").hidden = true;
    if (sdWinner) setCard(sdWinner);
  }

  /* ─────────── snap ─────────── */
  function snap() {
    if (st.stones.size < 6 || sdOpen) return;
    const v = currentValue(), half = v / 2, thanos = byId.thanos;
    st.error = null;
    FX.dust($("val")); $("val").classList.add("ghost");
    FX.SND.play("snap"); banner("SNAP!", "#facc15");
    const chips = [...$("squad").children], gone = new Set();
    chips.forEach(c => { if (Math.random() < .5) { c.classList.add("dusted"); gone.add(c.dataset.id); } });
    setTimeout(() => {
      setCurrent(half); st.summoned = st.summoned.filter(id => !gone.has(id)); renderSquad();
      $("val").classList.remove("ghost"); render();
    }, 950);
    setCard(thanos); discover(thanos);
    st.lastFx = 0; FX.run("stones", thanos, centerOf($("val")), portraitCenter());
    st.stones.clear(); renderStones();
    toast("THANOS:", `Half of ${pretty(fmt(v))} is ${pretty(fmt(half))}. The ledger is balanced.`, "#7c3aed", 3600);
    log("v", "🫰", `<b>Thanos</b> snapped ${pretty(fmt(v))} down to ${pretty(fmt(half))}${gone.size ? ` — ${gone.size} squad member${gone.size > 1 ? "s" : ""} turned to dust` : ""}`);
  }

  /* ─────────── input ─────────── */
  function animateKey(el) { if (!el) return; el.classList.remove("pressed"); void el.offsetWidth; el.classList.add("pressed"); setTimeout(() => el.classList.remove("pressed"), 160); }
  function press(k, el) {
    if (sdOpen) { closeShowdown(); return; }
    el = el || keyEls[k];
    animateKey(el); FX.SND.play("click");
    const t = centerOf(el);
    if (st.error && k !== "AC") { st.error = null; st.tokens = []; st.cur = ""; st.justEval = false; newBattle(); }
    if (/^\d$/.test(k)) { inputDigit(k); summon(pickFromKey(+k), t, `answers key ${k}`); }
    else if (k === ".") { inputDot(); FX.burst(t.x, t.y, 16, { color: ["#fde68a", "#fff"], max: 220 }); }
    else if (isOp(k)) { inputOp(k); opEvent(k, el); }
    else if (k === "sqrt") { if (currentValue() < 0) { errorEvent("sqrtneg"); } else { const v = takeValue(); st.cur = fmt(Math.sqrt(v)); opEvent("sqrt", el); } }
    else if (k === "sq") { const v = takeValue(), r = v * v; if (!isFinite(r) || Math.abs(r) >= 1e100) errorEvent("overflow"); else { st.cur = fmt(r); opEvent("sq", el); } }
    else if (k === "neg") {
      if (st.cur === "" && !st.justEval && isOp(st.tokens[st.tokens.length - 1])) st.cur = "-";
      else if (st.cur === "-") st.cur = "";
      else { const v = takeValue(); st.cur = fmt(-v); }
      variant(el);
    }
    else if (k === "%") {
      const v = takeValue(); const i = st.tokens.length - 1;
      if (i >= 1 && (st.tokens[i] === "+" || st.tokens[i] === "−")) { const base = evaluate(st.tokens.slice(0, -1)); st.cur = fmt((base.v || 0) * v / 100); }
      else st.cur = fmt(v / 100);
      opEvent("%", el);
    }
    else if (k === "back") { backspace(); FX.ring(t.x, t.y, "#94a3b8", 40, 6, .3, 3); }
    else if (k === "AC") {
      clearAll(); banner("TIMELINE RESET", "#38bdf8"); st.lastFx = 0;
      const kang = byId.kang; FX.run("time", kang, t, t, "blue"); log("", "⟲", "The timeline was <b>reset</b>");
    }
    else if (k === "=") { equals(el); }
    render();
  }

  const KEYMAP = { "+": "+", "-": "−", "*": "×", x: "×", X: "×", "/": "÷", "÷": "÷", "×": "×", Enter: "=", "=": "=", Backspace: "back", Escape: "AC", Delete: "AC", "%": "%", ".": ".", ",": ".", "^": "sq", s: "sq", v: "sqrt", n: "neg" };
  document.addEventListener("keydown", e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if ($("codex").open) return;
    if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
    if (sdOpen && (e.key === "Enter" || e.key === "Escape" || e.key === " ")) { e.preventDefault(); closeShowdown(); return; }
    let k = /^\d$/.test(e.key) ? e.key : KEYMAP[e.key];
    if (e.key === "r" || e.key === "R") { e.preventDefault(); randomSummon(); return; }
    if (e.key === "c" || e.key === "C") { e.preventDefault(); openCodex(); return; }
    if (e.key === "m" || e.key === "M") { e.preventDefault(); toggleSound(); return; }
    if (e.key === "g" || e.key === "G") { e.preventDefault(); snap(); return; }
    if (!k) return;
    e.preventDefault();
    if (e.key === "Enter" && document.activeElement && document.activeElement.classList.contains("key")) document.activeElement.blur();
    press(k, keyEls[k]);
  });

  /* ─────────── tools ─────────── */
  function randomSummon() { const ch = prefer(C); banner("RANDOM!", brighten(ch.c[2])); view(ch, $("portrait")); log(ch.s, "🎲", `<b>${ch.n}</b> dropped in at random`); }
  function toggleSound() { const on = FX.SND.toggle(); $("soundBtn").textContent = on ? "🔊" : "🔇"; $("soundBtn").classList.toggle("off", !on); toast("SOUND", on ? "on" : "off", "#0f172a", 1000); }

  /* ─────────── codex ─────────── */
  const cx = { side: "all", team: "all", q: "" };
  function buildCodexBars() {
    const sideEl = $("cxSide"); sideEl.innerHTML = "";
    [["all", "All"], ["h", "Heroes"], ["v", "Villains"], ["a", "Anti-heroes"]].forEach(([v, l]) => {
      const b = document.createElement("button"); b.type = "button"; b.textContent = l; b.setAttribute("aria-pressed", cx.side === v);
      b.addEventListener("click", () => { cx.side = v; buildCodexBars(); renderCodex(); }); sideEl.appendChild(b);
    });
    const teamEl = $("cxTeam"); teamEl.innerHTML = "";
    [["all", "All teams"], ...FAC.map(f => [String(f.k), f.short])].forEach(([v, l]) => {
      const b = document.createElement("button"); b.type = "button"; b.textContent = l; b.setAttribute("aria-pressed", cx.team === v);
      b.addEventListener("click", () => { cx.team = v; buildCodexBars(); renderCodex(); }); teamEl.appendChild(b);
    });
  }
  function renderCodex() {
    const g = $("cxGrid"); g.innerHTML = "";
    const q = cx.q.trim().toLowerCase();
    const list = C.filter(c => (cx.side === "all" || c.s === cx.side) && (cx.team === "all" || String(c.k) === cx.team))
      .filter(c => { if (!q) return true; const known = st.reveal || st.disc.has(c.id); return known && (c.n + " " + c.r + " " + c.pw + " " + FAC[c.k].name).toLowerCase().includes(q); });
    if (!list.length) { g.innerHTML = `<div class="cx-empty">Nobody matches that. ${q && !st.reveal ? "Locked characters are hidden from search — summon them first, or tick Reveal all." : ""}</div>`; return; }
    const frag = document.createDocumentFragment();
    list.forEach(c => {
      const known = st.reveal || st.disc.has(c.id);
      const b = document.createElement("button"); b.type = "button"; b.className = "cx-card " + c.s + (known ? "" : " locked");
      b.innerHTML = `<div class="pv">${portrait(c)}</div><div class="nm">${known ? c.n : "???"}</div><div class="sb">${known ? SIDE[c.s] + " · " + c.d : "Key " + c.k + " · " + FAC[c.k].short}</div>`;
      b.setAttribute("aria-label", known ? `${c.n}, ${SIDE[c.s]}` : `Locked character from key ${c.k}`);
      b.addEventListener("click", () => {
        if (!known) { toast("LOCKED", `Press key ${c.k} (${FAC[c.k].name}) until they show up — or tick Reveal all.`, "#475569", 2400); return; }
        $("codex").close(); view(c, $("portrait")); log(c.s, "📖", `<b>${c.n}</b> pulled from the codex`);
      });
      frag.appendChild(b);
    });
    g.appendChild(frag);
  }
  function openCodex() {
    const d = $("codex"); updateCount(); buildCodexBars(); renderCodex();
    if (typeof d.showModal === "function") d.showModal(); else d.setAttribute("open", "");
    setTimeout(() => $("cxSearch").focus({ preventScroll: true }), 30);
  }

  /* ─────────── wire up ─────────── */
  function init() {
    buildKeys(); renderStones(); renderFactions(); updateCount(); render(); renderTug();
    $("snapBtn").addEventListener("click", snap);
    $("codexBtn").addEventListener("click", openCodex);
    $("randomBtn").addEventListener("click", randomSummon);
    $("soundBtn").addEventListener("click", toggleSound);
    if (!FX.SND.on) { $("soundBtn").textContent = "🔇"; $("soundBtn").classList.add("off"); }
    $("skipType").addEventListener("click", skipType);
    $("cLore").addEventListener("click", skipType);
    $("showdown").addEventListener("click", closeShowdown);
    $("cxClose").addEventListener("click", () => $("codex").close());
    $("codex").addEventListener("click", e => { if (e.target === $("codex")) $("codex").close(); });
    $("cxSearch").addEventListener("input", e => { cx.q = e.target.value; renderCodex(); });
    $("cxReveal").checked = st.reveal;
    $("cxReveal").addEventListener("change", e => { st.reveal = e.target.checked; store.set("reveal", st.reveal); renderCodex(); });
    // teaser silhouette until the first summon
    const teaser = pick(C), por = $("portrait");
    por.innerHTML = portrait(teaser); por.classList.add("mystery");
    $("cSide").textContent = "???";
    log("", "✷", `Multiverse online — <b>${C.length}</b> characters across ${FAC.length} factions`);
  }
  init();
})();
