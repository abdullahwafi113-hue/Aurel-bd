/* Jewellery page: magazine style (cream + maroon), swinging earrings, product view */
const J = PRODUCTS.filter(p => p.cat === "jewellery");

/* sections fade in on scroll */
const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); seen.unobserve(e.target); } }), { threshold: .12 });
const reveal = root => root.querySelectorAll(".rv:not(.in)").forEach(el => seen.observe(el));

function jCard(p) {
  return `<article class="j-card rv">
    <div class="j-plate" data-jopen="${p.id}">
      <span class="j-tag">${esc(p.kind)}</span>
      <img src="${p.img}" alt="${esc(p.name)}" loading="lazy">
      <button class="j-heart" data-wishbtn="${p.id}" aria-label="Wishlist"><span data-wish="${p.id}">${wish.includes(p.id) ? "♥" : "♡"}</span></button>
    </div>
    <h3 data-jopen="${p.id}">${esc(p.name)}</h3>
    <div class="j-price">${tk(p.price)}${p.sample ? " <small>sample</small>" : ""}</div>
  </article>`;
}
function renderJ(kind) {
  const g = $("jGrid");
  g.innerHTML = J.filter(p => kind === "all" || p.kind === kind).map(jCard).join("");
  document.querySelectorAll("[data-jkind]").forEach(b => b.classList.toggle("active", b.dataset.jkind === kind));
  reveal(g);
}

/* ---------- product view ---------- */
document.body.insertAdjacentHTML("beforeend", `<div class="overlay center" id="jView"><div class="modal j-modal"><button class="x" data-close aria-label="Close">×</button><div id="jBody"></div></div></div>`);
let qty = 1;
function openJ(id) {
  const p = byId(id); if (!p) return;
  qty = 1;
  const more = J.filter(x => x.id !== id).slice(0, 3);
  $("jBody").innerHTML = `
    <div class="j-detail">
      <div class="j-zoom" id="jZoom"><img src="${p.img}" alt="${esc(p.name)}"></div>
      <div class="j-text">
        <div class="j-kicker">${esc(p.kind)}${p.sample ? " • sample, demo photo" : ""}</div>
        <h2>${esc(p.name)}</h2>
        <div class="j-price big">${tk(p.price)}</div>
        <p>${esc(p.desc)} <br><span class="note">${esc(p.fabric)}</span></p>
        <div class="j-buy">
          <div class="j-qty"><button data-q="-1" aria-label="Decrease">−</button><b id="jQty">1</b><button data-q="1" aria-label="Increase">+</button></div>
          <button class="j-heart static" data-wishbtn="${p.id}" aria-label="Wishlist"><span data-wish="${p.id}">${wish.includes(p.id) ? "♥" : "♡"}</span></button>
        </div>
        <button class="j-btn block" data-jadd="${p.id}">Add to Cart • <span id="jSum">${tk(p.price)}</span></button>
        <div class="j-trust"><div>🚚<span>৳1,000+ free delivery</span></div><div>↺<span>7-day return</span></div><div>💬<span>Messenger support</span></div></div>
        <div class="paybox"><b>Payment</b>bKash Send Money: ${CONFIG.bkashNumber} (Ref: ${esc(CONFIG.bkashRef)}) • Cash on Delivery</div>
      </div>
    </div>
    <div class="j-more"><h3>You may also like</h3><div class="j-grid">${more.map(jCard).join("")}</div></div>`;
  open("jView");
  $("jBody").parentElement.scrollTop = 0;
  reveal($("jBody"));
  const z = $("jZoom"), img = z.querySelector("img");
  z.onpointermove = e => { const r = z.getBoundingClientRect(); img.style.transformOrigin = `${(e.clientX - r.left) / r.width * 100}% ${(e.clientY - r.top) / r.height * 100}%`; z.classList.add("zoom"); };
  z.onpointerleave = z.onpointerup = () => z.classList.remove("zoom");
}
document.addEventListener("click", e => {
  const t = s => e.target.closest(s);
  let el;
  if (t("[data-wishbtn]")) return;
  if ((el = t("[data-jopen]"))) return openJ(el.dataset.jopen);
  if ((el = t("[data-jkind]"))) return renderJ(el.dataset.jkind);
  if ((el = t("[data-jsee]"))) { renderJ(el.dataset.jsee); return $("jShop").scrollIntoView(); }
  if ((el = t("[data-q]"))) {
    qty = Math.max(1, Math.min(10, qty + +el.dataset.q));
    const p = byId(document.querySelector("[data-jadd]").dataset.jadd);
    $("jQty").textContent = qty; $("jSum").textContent = tk(p.price * qty); return;
  }
  if ((el = t("[data-jadd]"))) { for (let i = 0; i < qty; i++) addToCart(el.dataset.jadd); close($("jView")); return open("cartBox"); }
});

/* ---------- hero: earrings swing with scroll and mouse ---------- */
(() => {
  const ears = [...document.querySelectorAll(".j-swing")];
  if (!ears.length || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const s = ears.map((_, i) => ({ a: i ? -.12 : .14, v: 0 }));
  let last = performance.now(), px = null, sy = scrollY;
  addEventListener("pointermove", e => { if (px !== null) s.forEach(o => o.v += (e.clientX - px) * .0022); px = e.clientX; });
  addEventListener("scroll", () => { s.forEach((o, i) => o.v += (scrollY - sy) * .0016 * (i ? -1 : 1)); sy = scrollY; }, { passive: true });
  const step = now => {
    const dt = Math.min(.033, (now - last) / 1000); last = now;
    s.forEach((o, i) => {
      o.v += (-14 * o.a - .9 * o.v + Math.sin(now / 900 + i * 2) * .25) * dt;
      o.v = Math.max(-1.6, Math.min(1.6, o.v));
      o.a = Math.max(-.3, Math.min(.3, o.a + o.v * dt));
      ears[i].style.transform = `rotate(${o.a}rad)`;
    });
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
})();

renderJ("all");
reveal(document);
