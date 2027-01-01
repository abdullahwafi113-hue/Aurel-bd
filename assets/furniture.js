/* Home Living page: boro headline, filter, boro gol-kona card */
const F = PRODUCTS.filter(p => p.cat === "home-living");
const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); seen.unobserve(e.target); } }), { threshold: .1 });
const reveal = root => root.querySelectorAll(".rv:not(.in)").forEach(el => seen.observe(el));

function fCard(p) {
  return `<article class="f-card rv">
    <div class="f-pic ${p.tone}" data-open="${p.id}">
      <span class="f-badge">${esc(p.kind)}</span>
      <img src="${p.img}" alt="${esc(p.name)}" loading="lazy">
      <button class="f-heart" data-wishbtn="${p.id}" aria-label="Wishlist"><span data-wish="${p.id}">${wish.includes(p.id) ? "♥" : "♡"}</span></button>
    </div>
    <div class="f-meta">
      <div class="f-line"><h3 data-open="${p.id}">${esc(p.name)}</h3><b>${tk(p.price)}</b></div>
      <p>${esc(p.desc)}${p.sample ? " <small>(sample)</small>" : ""}</p>
      <button class="f-add" data-add="${p.id}">Add to Cart +</button>
    </div>
  </article>`;
}
function renderF(kind) {
  const g = $("fGrid");
  g.innerHTML = F.filter(p => kind === "All" || p.kind === kind).map(fCard).join("");
  document.querySelectorAll("[data-fkind]").forEach(b => b.classList.toggle("active", b.dataset.fkind === kind));
  reveal(g);
}
$("fFilter").innerHTML = ["All", ...new Set(F.map(p => p.kind))].map(k => `<button data-fkind="${esc(k)}">${k === "All" ? "All Products" : esc(k)}</button>`).join("");
document.addEventListener("click", e => {
  const f = e.target.closest("[data-fkind]"), see = e.target.closest("[data-fsee]");
  if (f) renderF(f.dataset.fkind);
  if (see) { renderF(see.dataset.fsee); $("fShop").scrollIntoView(); }
});
/* hero jinish gulo scroll e alada gotite nore */
(() => {
  const layers = [...document.querySelectorAll("[data-depth]")];
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  addEventListener("scroll", () => layers.forEach(l => l.style.transform = `translateY(${-scrollY * +l.dataset.depth}px)`), { passive: true });
})();
renderF("All");
reveal(document);
