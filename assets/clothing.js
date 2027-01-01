/* Clothing page: full screen rail (Men, Women) + "look" view (boro kore dekha, samne/pichon ghurano) */

/* jama onujayi piche-r rong: [background, boro lekhar rong, saadharon lekhar rong] */
const THEMES = {
  red: ["#a8443a", "#f3e7d6", "#fff8ee"], mustard: ["#e0a24b", "#231c14", "#231c14"], forest: ["#24433b", "#e9e4d6", "#f4f0e6"],
  ink: ["#232733", "#e6e2da", "#f4f1ea"], clay: ["#dc8a5f", "#2a1b12", "#24160e"], sage: ["#b7c8b8", "#f7f5ee", "#1d261f"],
  blush: ["#e9b4a6", "#fff3ee", "#33201b"], sand: ["#e8dcc4", "#8b6f3e", "#2a231a"], teal: ["#1f5a63", "#e4efec", "#f2f8f6"],
  plum: ["#4b2a45", "#eadfe8", "#faf2f8"]
};
const LOOKS = {
  cream: "red", olive: "mustard", terracotta: "forest", white: "ink", navy: "clay", charcoal: "sage", maroon: "sand", sky: "ink",
  panjabi: "sand", "pj-ivory": "forest", "pj-navy": "mustard", "pj-green": "clay",
  tshirt: "clay", "ts-white": "teal", "ts-black": "mustard", "ts-rust": "sage",
  sred: "sand", "s-emerald": "blush", "s-royal": "mustard", spink: "plum", "s-mint": "forest", "s-lilac": "ink",
  salwar: "blush", "sk-wine": "sand", "sk-navy": "clay", "sk-mustard": "teal",
  top: "teal", "tp-ivory": "red", "tp-teal": "sand", "tp-black": "blush"
};
const WORDS = {
  cream: "SELVEDGE", olive: "OLIVE", terracotta: "TERRA", white: "WHITE", navy: "OXFORD", charcoal: "CHARCOAL", maroon: "MAROON", sky: "SKY",
  panjabi: "NOKSHI", "pj-ivory": "IVORY", "pj-navy": "NAVY", "pj-green": "BOTTLE", tshirt: "EVERYDAY", "ts-white": "WHITE", "ts-black": "BLACK", "ts-rust": "RUST",
  sred: "KATAN", "s-emerald": "EMERALD", "s-royal": "ROYAL", spink: "BLUSH", "s-mint": "MINT", "s-lilac": "LILAC",
  salwar: "PANNA", "sk-wine": "WINE", "sk-navy": "NAVY", "sk-mustard": "SHORSHE", top: "PEPLUM", "tp-ivory": "IVORY", "tp-teal": "TEAL", "tp-black": "BLACK"
};
const themeOf = id => THEMES[LOOKS[id] || "sand"];
const paint = (el, id) => { const [bg, word, ink] = themeOf(id); el.style.setProperty("--bg-look", bg); el.style.setProperty("--word", word); el.style.setProperty("--ink-look", ink); };
const HAS_BACK = p => p.type === "shirt" || p.type === "panjabi" || p.type === "tshirt";
const rails = [];

/* ---------- rail sections ---------- */
document.querySelectorAll(".rack").forEach(sec => {
  const bar = sec.querySelector(".rack-bar"), word = sec.querySelector(".rack-word"), tabs = [...sec.querySelectorAll(".rack-tab")];
  let list = [], type, shown = "";
  /* boro lekha ta jotota jayga ache totota boro */
  const fit = () => {
    word.style.fontSize = "100px";
    const box = word.parentElement, w = word.offsetWidth || 1;
    const small = box.clientWidth < 700; // phone e lekha ta jamar upore thake, jate pora jay
    word.style.fontSize = Math.min(100 * box.clientWidth * (small ? .68 : .97) / w, box.clientHeight * (small ? .17 : .8)) + "px";
  };
  addEventListener("resize", fit); document.fonts?.ready.then(fit); document.fonts?.addEventListener("loadingdone", fit);
  const rail = new HangerRail(sec.querySelector("canvas"), {
    onOpen: p => openLook(p.id, rail),
    onMove: pos => { word.style.transform = `translate(calc(-50% - ${((pos - Math.round(pos)) * 26).toFixed(1)}vw), -50%)`; },
    onChange: (p, i) => {
      paint(sec, p.id);
      if (shown !== p.id) {
        shown = p.id;
        word.textContent = WORDS[p.id] || TYPES[p.type].word;
        fit();
        word.classList.remove("in"); void word.offsetWidth; word.classList.add("in");
      }
      sec.querySelector(".prev").disabled = i === 0;
      sec.querySelector(".next").disabled = i === list.length - 1;
      bar.innerHTML = `
        <div class="rb-name"><b>${esc(p.name)}</b><span>${esc(p.color)} • ${i + 1}/${list.length}${p.sample ? " • Sample" : ""}</span></div>
        <div class="rb-price">${tk(p.price)}</div>
        <div class="rb-actions">
          <button class="pill solid" data-look="${p.id}">Size bachun</button>
          ${HAS_BACK(p) ? `<button class="pill" data-look="${p.id}" data-back="1">Pichon dekhun</button>` : `<button class="pill" data-look="${p.id}">Boro kore dekhun</button>`}
          ${p.tryon ? `<button class="pill" data-try="${p.id}">📷 Try-on</button>` : ""}
        </div>`;
    }
  });
  function show(t, id) {
    type = t; list = PRODUCTS.filter(p => p.type === t);
    tabs.forEach(c => c.classList.toggle("active", c.dataset.type === t));
    const i = list.findIndex(p => p.id === id);
    rail.set(list, t, i >= 0 ? i : Math.min(1, list.length - 1))
      .catch(() => { bar.innerHTML = `<div class="rb-name"><b>Chobi load hoy ni</b><span>images folder ta upload hoyeche kina dekhun.</span></div>`; });
  }
  tabs.forEach(c => c.onclick = () => show(c.dataset.type));
  sec.querySelector(".prev").onclick = () => rail.go(rail.index - 1);
  sec.querySelector(".next").onclick = () => rail.go(rail.index + 1);
  bar.addEventListener("click", e => { const b = e.target.closest("[data-look]"); if (b) openLook(b.dataset.look, rail, Boolean(b.dataset.back)); });
  rails.push({ rail, sec, show, find: id => list.findIndex(p => p.id === id) });
  const wanted = location.hash.slice(1);
  show(TYPES[wanted] && TYPES[wanted].group === sec.dataset.group ? wanted : tabs[0].dataset.type);
});
if (TYPES[location.hash.slice(1)]) document.getElementById(TYPES[location.hash.slice(1)].group)?.scrollIntoView();

document.addEventListener("aurel:pick", e => rails.forEach(r => { const i = r.find(e.detail); if (i >= 0) r.rail.go(i); }));

/* ---------- look view ---------- */
document.body.insertAdjacentHTML("beforeend", `
<div class="overlay look" id="look" role="dialog" aria-modal="true">
  <button class="look-back" data-close>← Rail e fire jan</button>
  <div class="look-grid">
    <div class="look-stage"><canvas id="lookCanvas" aria-label="Kapor. Tene ghuran."></canvas></div>
    <div class="look-info" id="lookInfo"></div>
  </div>
</div>`);
const L = { p: null, angle: 0, goal: 0, vel: 0, front: null, back: null, raf: 0, drag: null };
const cv = $("lookCanvas"), cg = cv.getContext("2d");

async function openLook(id, rail, showBack) {
  const p = byId(id); if (!p) return;
  const from = rail && rail.rectOf(rail.index);
  L.p = p; L.angle = 0; L.goal = showBack && HAS_BACK(p) ? 180 : 0; L.vel = 0; L.front = L.back = null;
  paint($("look"), id);
  renderLookInfo();
  open("look");
  $("look").scrollTop = 0;
  cg.clearRect(0, 0, cv.width, cv.height);
  if (from) flyIn(p, from);
  try {
    const [f, b] = await Promise.all([loadImage(p.img), HAS_BACK(p) ? loadImage(`images/b-${p.id}.webp`).catch(() => null) : null]);
    if (L.p !== p) return;
    L.front = f; L.back = b; sizeCanvas(); loop();
  } catch (_) { toast("Chobi load hoy ni"); }
}
/* rail theke jama ta urey boro hoye ashe */
function flyIn(p, from) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const ghost = new Image(), stage = cv.getBoundingClientRect();
  ghost.onload = () => {
    const h = stage.height * .9, w = Math.min(stage.width * .9, h * ghost.width / ghost.height), hh = w * ghost.height / ghost.width;
    Object.assign(ghost.style, { position: "fixed", left: from.left + "px", top: from.top + "px", width: from.width + "px", height: from.height + "px", zIndex: 400, pointerEvents: "none" });
    document.body.appendChild(ghost); cv.style.opacity = 0;
    const done = () => { ghost.remove(); cv.style.opacity = 1; };
    ghost.animate([{ left: from.left + "px", top: from.top + "px", width: from.width + "px", height: from.height + "px" },
      { left: stage.left + (stage.width - w) / 2 + "px", top: stage.top + (stage.height - hh) / 2 + "px", width: w + "px", height: hh + "px" }],
      { duration: 520, easing: "cubic-bezier(.22,.9,.24,1)", fill: "forwards" }).onfinish = done;
    setTimeout(done, 900);
  };
  ghost.src = p.img;
}
function renderLookInfo() {
  const p = L.p, chart = CHARTS[p.type], size = sizeOf(p);
  $("lookInfo").innerHTML = `
    <h2>${esc(p.name)}</h2>
    <div class="look-sub">${esc(p.color)} • ${esc(p.fabric)}</div>
    <div class="look-price">${tk(p.price)}${p.sample ? ` <span>Sample • demo chobi</span>` : ""}</div>
    ${HAS_BACK(p) ? `<div class="sides"><button data-side="0" class="${L.goal ? "" : "active"}">Samne</button><button data-side="180" class="${L.goal ? "active" : ""}">Pichone</button><small>ba tene ghuran</small></div>` : ""}
    <p class="look-desc">${esc(p.desc)}</p>
    <div class="look-row">${p.family.map(f => `<button class="sw ${f === p.id ? "active" : ""}" style="background:${byId(f).hex}" data-swap="${f}" aria-label="${esc(byId(f).color)}"></button>`).join("")}</div>
    <div class="look-row">${p.sizes.map(s => `<button class="size ${s === size ? "active" : ""}" data-size="${s}" data-for="${p.id}">${s}</button>`).join("")}</div>
    <table><tr>${chart.cols.map(c => `<th>${c}</th>`).join("")}</tr>${Object.entries(chart.rows).map(([k, r]) => `<tr data-row="${k}" class="${k === size ? "on" : ""}"><td>${k}</td>${r.map(x => `<td>${x}</td>`).join("")}</tr>`).join("")}</table>
    <div class="look-note">Maap inch e (namuna chart).</div>
    <div class="look-row"><button class="pill solid grow" data-add="${p.id}">Add to Cart — ${tk(p.price)}</button><button class="pill" data-wishbtn="${p.id}" aria-label="Wishlist"><span data-wish="${p.id}">${wish.includes(p.id) ? "♥" : "♡"}</span></button></div>
    <div class="look-row"><button class="pill grow" data-buy="${p.id}">Ekhoni Order</button>${p.tryon ? `<button class="pill grow" data-try="${p.id}">📷 Virtual Try-On</button>` : ""}</div>
    <div class="look-pay"><b>Payment</b> bKash Send Money: ${CONFIG.bkashNumber} (Ref: ${esc(CONFIG.bkashRef)}) • Cash on Delivery • Messenger<br>Delivery: Dhaka ৳60, baire ৳120 (৳1,000+ free)</div>`;
}
function sizeCanvas() {
  const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
  cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d);
  L.W = r.width; L.H = r.height; L.d = d;
}
function drawLook(t) {
  const front = L.front; if (!front) return;
  const rad = L.angle * Math.PI / 180, c = Math.cos(rad), isBack = c < 0 && L.back;
  const im = isBack ? L.back : front;
  const k = Math.min(L.W * .86 / front.width, L.H * .9 / front.height);
  const w = front.width * k, h = front.height * k;
  const depth = Math.abs(c), sw = w * (.16 + .84 * depth); // pash theke dekhle shoru
  const sway = L.drag ? 0 : Math.sin(t * 1.1) * .006;
  const hx = L.p.hx || .5;
  cg.setTransform(L.d, 0, 0, L.d, 0, 0); cg.clearRect(0, 0, L.W, L.H);
  const x = L.W / 2, y = (L.H - h) / 2;
  cg.save(); cg.translate(x, y); cg.rotate(sway);
  cg.shadowColor = "rgba(0,0,0,.34)"; cg.shadowBlur = 34 * L.d; cg.shadowOffsetX = 30 * L.d; cg.shadowOffsetY = 24 * L.d;
  const bulge = Math.sin(rad) * w * .035;
  // ghorar shomoy niche-r dik ektu pichhiye thake
  const N = 30, iw = im.width, ih = im.height, hook = isBack ? 1 - hx : hx;
  const off = q => bulge * q * q;
  const flat = document.createElement("canvas"); flat.width = Math.ceil((sw + Math.abs(bulge) * 2) * L.d) + 4; flat.height = Math.ceil(h * L.d) + 4;
  const f = flat.getContext("2d"); f.scale(L.d, L.d);
  const pad = Math.abs(bulge);
  for (let s = 0; s < N; s++) {
    const a = s / N, b = (s + 1) / N, dh = h / N;
    f.save(); f.transform(1, 0, (off(b) - off(a)) / dh, 1, pad + off(a), a * h);
    f.drawImage(im, 0, a * ih, iw, ih / N + (s < N - 1 ? 1 : 0), 0, 0, sw, dh + (s < N - 1 ? .7 : 0));
    f.restore();
  }
  if (depth < .98) { // kat hole alo kome
    f.globalCompositeOperation = "source-atop"; f.fillStyle = `rgba(10,6,4,${.42 * (1 - depth)})`; f.fillRect(0, 0, flat.width, flat.height);
  }
  cg.drawImage(flat, -sw * hook - pad, 0, flat.width / L.d, flat.height / L.d);
  cg.restore();
}
function loop() {
  cancelAnimationFrame(L.raf);
  let last = performance.now();
  const step = now => {
    if (!$("look").classList.contains("open")) return;
    const dt = Math.max(.001, Math.min(.033, (now - last) / 1000)); last = now;
    if (!L.drag) { L.vel += ((L.goal - L.angle) * 34 - L.vel * 9.5) * dt; L.angle += L.vel * dt; }
    drawLook(now / 1000);
    L.raf = requestAnimationFrame(step);
  };
  L.raf = requestAnimationFrame(step);
}
function setSide(deg) {
  // shobcheye kache-r dik diye ghure
  const turns = Math.round((L.angle - deg) / 360);
  L.goal = deg + turns * 360;
  $("lookInfo").querySelectorAll("[data-side]").forEach(b => b.classList.toggle("active", +b.dataset.side === deg));
}
cv.onpointerdown = e => { L.drag = { x: e.clientX, a: L.angle }; try { cv.setPointerCapture(e.pointerId); } catch (_) {} };
cv.onpointermove = e => {
  if (!L.drag) return;
  const delta = (e.clientX - L.drag.x) * .7;
  L.angle = L.back ? L.drag.a + delta : L.drag.a + Math.max(-38, Math.min(38, delta * .4)); // pichoner chobi na thakle shudhu ektu kat
};
cv.onpointerup = cv.onpointercancel = () => {
  if (!L.drag) return;
  L.drag = null; L.vel = 0;
  if (!L.back) { L.goal = 0; return; }
  L.goal = Math.round(L.angle / 180) * 180;
  const side = Math.abs(L.goal / 180) % 2 ? 180 : 0;
  $("lookInfo").querySelectorAll("[data-side]").forEach(b => b.classList.toggle("active", +b.dataset.side === side));
};
$("lookInfo").addEventListener("click", e => {
  const side = e.target.closest("[data-side]"), swap = e.target.closest("[data-swap]");
  if (side) setSide(+side.dataset.side);
  if (swap) { e.stopPropagation(); document.dispatchEvent(new CustomEvent("aurel:pick", { detail: swap.dataset.swap })); openLook(swap.dataset.swap, null, L.goal % 360 !== 0); }
});
addEventListener("resize", () => { if ($("look").classList.contains("open") && L.front) sizeCanvas(); });
