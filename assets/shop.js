/* Aurel BD — header, footer, cart, wishlist, checkout, order, product details */
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const tk = n => "৳" + Number(n).toLocaleString("en-IN");
const byId = id => PRODUCTS.find(p => p.id === id);
function read(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch (_) { return fallback; } }
function write(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (_) {} }

/* saved data can be edited by anyone on their own device, so check its shape */
const list = key => { const v = read(key, []); return Array.isArray(v) ? v : []; };
let cart = list("aurel_cart").filter(c => c && byId(c.id) && typeof c.variant === "string" && Number.isInteger(c.qty) && c.qty > 0 && c.qty <= 99);
let wish = list("aurel_wish").filter(byId);
let orders = list("aurel_orders").filter(o => o && typeof o.id === "string");
let coupon = read("aurel_coupon", "") === "AUREL10" ? "AUREL10" : "";
const picked = {};
const sizeOf = p => picked[p.id] || p.sizes[Math.min(1, p.sizes.length - 1)];

/* ---------- layout ---------- */
function buildChrome() {
  const page = document.body.dataset.page;
  const nav = [["clothing","Clothing"],["bags","Bags"],["jewellery","Jewellery"],["electronics","Electronics"],["home-living","Home Living"]]
    .map(([k, n]) => `<a href="${k}.html" class="${page === k ? "active" : ""}">${n}</a>`).join("");
  document.body.insertAdjacentHTML("afterbegin", `
  <div class="fb-bar"><span>New arrivals and offers:</span><a href="${CONFIG.fbPageUrl}" target="_blank" rel="noopener noreferrer">Our Facebook Page →</a></div>
  <header class="site-head"><div class="head-row">
    <a class="brand" href="index.html" id="brandLink"><i>AB</i><b>AUREL BD</b></a>
    <nav class="nav">${nav}</nav>
    <div class="head-actions">
      <button class="promo" data-act="promo">AUREL10 • 10% off</button>
      <button data-act="wish">♡ (<span id="wishCount">0</span>)</button>
      <button data-act="cart">Cart (<span id="cartCount">0</span>)</button>
      <button data-act="account" id="accountBtn">Account</button>
    </div>
  </div></header>`);
  document.body.insertAdjacentHTML("beforeend", `
  <footer>
    <div><h4>Aurel BD</h4><p>Bashabo, Dhaka • Shop Smart. Live Better.</p></div>
    <div><h4>Delivery & return</h4><p>Free delivery over ৳1,000. Otherwise ৳60 in Dhaka, ৳120 outside.<br>7-day return policy.</p></div>
    <div><h4>Payment</h4><p>bKash: <strong>${CONFIG.bkashNumber}</strong> (Ref: ${esc(CONFIG.bkashRef)})<br>Cash on Delivery</p></div>
    <div><h4>Shop</h4><a href="clothing.html">Clothing</a><a href="bags.html">Bags</a><a href="jewellery.html">Jewellery</a><a href="electronics.html">Electronics</a><a href="home-living.html">Home Living</a></div>
    <div><h4>Information</h4><a href="faq.html">FAQ</a><a href="contact.html">Contact us</a><a href="privacy.html">Privacy Policy</a><a href="index.html#reviews">Customer reviews</a></div>
    <div><h4>Contact</h4>
      <a href="${CONFIG.fbPageUrl}" target="_blank" rel="noopener noreferrer">Our Facebook Page</a>
      <a href="https://m.me/${CONFIG.fbUsername}" target="_blank" rel="noopener noreferrer">Messenger</a>
      <a href="https://m.me/${CONFIG.fbUsername}" target="_blank" rel="noopener noreferrer">Need help? Click here</a>
      <a href="#" data-act="orders">My Orders</a></div>
  </footer>
  <div class="strip">Curated essentials • All in one place • Dhaka, BD</div>

  <div class="overlay center" id="detail"><div class="modal"><button class="x" data-close aria-label="Close">×</button><div class="detail" id="detailBody"></div></div></div>

  <div class="overlay drawer-wrap" id="wishBox"><div class="drawer"><div class="drawer-head"><h3>Wishlist</h3><button class="x" data-close>×</button></div><div id="wishList"></div></div></div>
  <div class="overlay drawer-wrap" id="ordersBox"><div class="drawer"><div class="drawer-head"><h3>Order History</h3><button class="x" data-close>×</button></div><div id="ordersList"></div></div></div>

  <div class="overlay drawer-wrap" id="cartBox"><div class="drawer">
    <div class="drawer-head"><h3>Shopping Cart</h3><button class="x" data-close>×</button></div>
    <div id="cartList"></div>
    <div class="form">
      <div class="coupon"><input id="couponInput" placeholder="Coupon code (AUREL10)" maxlength="20"><button class="btn dark" data-act="coupon" style="margin-bottom:7px">Apply</button></div>
      <div id="couponStatus" class="msg"></div>
      <input id="cName" placeholder="Full Name *" autocomplete="name" maxlength="60">
      <input id="cPhone" placeholder="Phone (01XXXXXXXXX) *" inputmode="tel" autocomplete="tel" maxlength="17">
      <textarea id="cAddr" rows="2" placeholder="Full Delivery Address *" maxlength="300"></textarea>
      <input id="cCompany" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true">
      <select id="cArea"><option value="60">Inside Dhaka (৳60)</option><option value="120">Outside Dhaka (৳120)</option></select>
      <label class="choice"><input type="radio" name="pay" value="bkash" checked> bKash Send Money (TrxID)</label>
      <label class="choice"><input type="radio" name="pay" value="messenger"> bKash via FB Messenger</label>
      <label class="choice"><input type="radio" name="pay" value="cod"> Cash on Delivery</label>
      <div class="bkash-panel" id="bkashFields">
        <p style="margin-bottom:6px">Send Money: <strong>${CONFIG.bkashNumber}</strong> (Ref: ${esc(CONFIG.bkashRef)})
        <button class="btn bkash" data-act="copy" style="padding:3px 10px">Copy</button></p>
        <input id="cSender" placeholder="Sender bKash Number *" inputmode="tel" maxlength="17">
        <input id="cTrx" placeholder="Transaction ID (TrxID) *" maxlength="20" autocomplete="off">
      </div>
      <div class="sum">
        <div><span>Subtotal</span><span id="sumSub"></span></div>
        <div style="color:var(--success)"><span>Discount</span><span id="sumDisc"></span></div>
        <div><span>Delivery</span><span id="sumDel"></span></div>
        <div class="total"><span>Total Payable</span><span id="sumTotal"></span></div>
      </div>
      <button class="btn bkash block" id="placeBtn" data-act="place">Submit Order</button>
      <div id="checkoutMsg" class="msg"></div>
    </div>
  </div></div>

  <div class="overlay center" id="accountBox"><div class="modal small"><button class="x" data-close>×</button>
    <h2>Aurel BD Account</h2><p class="note">Your name is saved on this device to make checkout faster.</p>
    <div class="form" style="margin-top:12px"><input id="aName" placeholder="Full Name *" maxlength="60"><input id="aEmail" type="email" placeholder="Email *" maxlength="80">
    <button class="btn dark block" data-act="saveAccount">Save</button></div>
  </div></div>
  <div id="toast" role="status"></div>`);
}

function toast(msg) {
  const t = $("toast"); t.textContent = msg; t.classList.add("show");
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("show"), 2300);
}
const open = id => { $(id).classList.add("open"); document.body.style.overflow = "hidden"; };
const blocking = () => document.querySelector(".overlay.open:not(.mini)"); // the minimised try-on does not lock the page
function close(el) {
  el.classList.remove("open");
  if (!blocking()) document.body.style.overflow = "";
}

/* ---------- cart & wishlist ---------- */
function addToCart(id, size) {
  const p = byId(id); if (!p) return;
  const variant = size || sizeOf(p);
  const found = cart.find(c => c.id === id && c.variant === variant);
  if (found) found.qty = Math.min(99, found.qty + 1); else cart.push({ id, variant, qty: 1 });
  write("aurel_cart", cart); renderCart();
  window.track?.("add_to_cart", { currency: "BDT", value: p.price, items: [{ item_id: p.id }] });
  toast(`${p.name} added to cart`);
}
function toggleWish(id) {
  wish = wish.includes(id) ? wish.filter(x => x !== id) : [...wish, id];
  write("aurel_wish", wish); renderWish();
  document.querySelectorAll(`[data-wish="${id}"]`).forEach(b => b.textContent = wish.includes(id) ? "♥" : "♡");
  toast(wish.includes(id) ? "Saved to wishlist" : "Removed from wishlist");
}
const label = p => p.color ? `${p.name} (${p.color})` : p.name;
function summary() {
  const subtotal = cart.reduce((s, c) => s + byId(c.id).price * c.qty, 0);
  const discount = coupon === "AUREL10" ? Math.round(subtotal * .1) : 0;
  const after = subtotal - discount;
  const delivery = !cart.length || after >= 1000 ? 0 : Number($("cArea").value);
  return { subtotal, discount, delivery, total: after + delivery };
}
function renderCart() {
  $("cartCount").textContent = cart.reduce((s, c) => s + c.qty, 0);
  $("cartList").innerHTML = cart.length ? cart.map((c, i) => {
    const p = byId(c.id);
    return `<div class="item"><img src="${p.img}" alt="${esc(label(p))}"><div class="grow"><strong>${esc(label(p))}</strong><div class="note">${esc(c.variant)} • ${tk(p.price)}${p.sample ? " • sample" : ""}</div></div>
      <button class="qty" data-qty="${i}" data-d="-1">−</button><strong>${c.qty}</strong><button class="qty" data-qty="${i}" data-d="1">+</button></div>`;
  }).join("") : `<p class="note" style="margin:12px 0">Your cart is empty.</p>`;
  const s = summary();
  $("sumSub").textContent = tk(s.subtotal); $("sumDisc").textContent = "-" + tk(s.discount);
  $("sumDel").textContent = tk(s.delivery); $("sumTotal").textContent = tk(s.total);
}
function renderWish() {
  $("wishCount").textContent = wish.length;
  $("wishList").innerHTML = wish.length ? wish.map(id => {
    const p = byId(id);
    return `<div class="item"><img src="${p.img}" alt="${esc(label(p))}"><div class="grow"><strong>${esc(label(p))}</strong><div>${tk(p.price)}</div></div>
      <button class="btn ghost" data-open="${id}">View</button></div>`;
  }).join("") : `<p class="note">Nothing saved yet.</p>`;
}
function renderOrders() {
  $("ordersList").innerHTML = orders.length ? orders.map(o =>
    `<div class="item"><div class="grow"><strong>${esc(o.id)}</strong> • ${tk(o.total)}<div class="note">${esc(o.date || "")} • ${esc(o.status)}</div></div></div>`).join("")
    : `<p class="note">No orders yet.</p>`;
}
function applyCoupon() {
  const code = $("couponInput").value.trim().toUpperCase();
  coupon = code === "AUREL10" ? code : "";
  write("aurel_coupon", coupon);
  $("couponStatus").textContent = coupon ? "AUREL10 applied: 10% off." : code ? "That coupon code is not valid." : "";
  renderCart();
}

/* ---------- order ---------- */
const itemsText = () => cart.map(c => `${label(byId(c.id))} [${c.variant}] × ${c.qty} (৳${byId(c.id).price * c.qty})`).join(", ");
function messenger() {
  const msg = `Hello ${CONFIG.fbPageName}, ` + (cart.length
    ? `I would like to order:\n${itemsText()}\nTotal: ৳${summary().total}\n`
    : "I have a question.\n") + `bKash: ${CONFIG.bkashNumber} (Ref: ${CONFIG.bkashRef})`;
  navigator.clipboard?.writeText(msg).catch(() => {});
  window.open(`https://m.me/${CONFIG.fbUsername}?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
}
let sending = false;
async function placeOrder() {
  const method = document.querySelector('input[name="pay"]:checked').value;
  const out = $("checkoutMsg"), fail = m => { out.className = "msg err"; out.textContent = m; };
  if (method === "messenger") return messenger();
  if (sending) return;
  if ($("cCompany").value) return; // hidden field that only bots fill in
  const wait = 30 - Math.floor((Date.now() - read("aurel_last_order", 0)) / 1000);
  if (wait > 0 && wait <= 30) return fail(`Please wait ${wait} seconds before sending another order.`);
  if (!cart.length) return fail("Your cart is empty.");
  if (CONFIG.blockSampleOrders && cart.some(c => byId(c.id).sample))
    return fail("These are demo products, so payment is switched off. Please use the Messenger option to ask us.");
  const v = id => $(id).value.trim();
  const name = v("cName"), phone = v("cPhone"), addr = v("cAddr"), sender = v("cSender"), trx = v("cTrx");
  if (!name || !phone || !addr) return fail("Please enter your name, phone number and address.");
  if (!/^(\+?88)?01[3-9]\d{8}$/.test(phone.replace(/[\s-]/g, ""))) return fail("Please enter a valid phone number (01XXXXXXXXX).");
  if (method === "bkash" && (!sender || !trx)) return fail("Please enter the sender bKash number and TrxID.");
  if (method === "bkash" && !/^(\+?88)?01[3-9]\d{8}$/.test(sender.replace(/[\s-]/g, ""))) return fail("Please enter a valid sender bKash number.");
  if (method === "bkash" && !/^[A-Za-z0-9]{6,20}$/.test(trx)) return fail("A TrxID has only letters and numbers. Please check it.");
  const s = summary(), id = "AB-" + Math.floor(100000 + Math.random() * 900000);
  const status = method === "cod" ? "Cash on Delivery — awaiting confirmation" : "bKash payment awaiting verification";
  const body = `Order ${id} (${CONFIG.fbPageName}) — ${status}\nCustomer: ${name} (${phone})\nAddress: ${addr}\n` +
    `Method: ${method} | Sender: ${sender || "N/A"} | TrxID: ${trx || "N/A"}\nCoupon: ${coupon || "None"} (-৳${s.discount})\n` +
    `Items: ${itemsText()}\nSubtotal: ৳${s.subtotal} | Delivery: ৳${s.delivery} | Total: ৳${s.total}`;
  sending = true; $("placeBtn").disabled = true; out.className = "msg"; out.textContent = "Sending your order…";
  let ok = false;
  try {
    const res = await fetch("https://api.web3forms.com/submit", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ access_key: CONFIG.web3FormsKey, subject: `Order ${id}: ${name} (৳${s.total})`, from_name: "Aurel BD Checkout", email: CONFIG.ownerEmail, message: body })
    });
    ok = Boolean((await res.json()).success);
  } catch (_) {}
  sending = false; $("placeBtn").disabled = false;
  if (!ok) return fail("The order could not be sent. Check your connection and try again, or order on Messenger.");
  write("aurel_last_order", Date.now());
  orders.unshift({ id, date: new Date().toLocaleString(), total: s.total, status });
  write("aurel_orders", orders);
  cart = []; coupon = ""; write("aurel_cart", cart); write("aurel_coupon", ""); $("couponInput").value = ""; $("couponStatus").textContent = "";
  renderCart(); renderOrders();
  window.track?.("order_submitted", { currency: "BDT", value: s.total });
  try { sessionStorage.setItem("aurel_thanks", JSON.stringify({ type: "order", id, total: s.total, status })); } catch (_) {}
  location.href = "thank-you.html";
}

/* ---------- product details + 360° ---------- */
function openDetail(id) {
  const p = byId(id); if (!p) return;
  const chart = CHARTS[p.type], size = sizeOf(p), cloth = p.cat === "clothing";
  const swatches = p.family ? `<div class="row">${p.family.map(f => `<button class="sw ${f === id ? "active" : ""}" style="background:${byId(f).hex}" data-open="${f}" aria-label="${esc(byId(f).color)}"></button>`).join("")}</div>` : "";
  $("detailBody").innerHTML = `
    <div class="viewer ${p.spin ? "spin" : ""}" id="viewer">
      <img src="${p.img}" alt="${esc(label(p))}" id="viewImg" class="${cloth ? "cut" : ""}">
      ${p.spin ? `<div class="spin-bar">360° <input type="range" id="spinRange" min="0" max="${p.spin.length - 1}" value="0" aria-label="Rotate"><span>Drag to turn</span></div>` : ""}
    </div>
    <div class="body">
      ${p.sample ? `<div><span class="tag">Sample product • demo photo</span></div>` : ""}
      <h2>${esc(p.name)}</h2>
      <div class="note">${p.color ? esc(p.color) + " • " : ""}${esc(p.fabric)}</div>
      <div style="font-weight:800;font-size:1.35rem">${tk(p.price)}</div>
      <p style="font-size:.86rem;color:var(--muted)">${esc(p.desc)}</p>
      ${swatches}
      ${p.sizes.length > 1 || cloth ? `<div class="row">${p.sizes.map(s => `<button class="size ${s === size ? "active" : ""}" data-size="${s}" data-for="${id}">${s}</button>`).join("")}</div>` : ""}
      ${chart ? `<table><tr>${chart.cols.map(c => `<th>${c}</th>`).join("")}</tr>${Object.entries(chart.rows).map(([k, r]) => `<tr data-row="${k}" class="${k === size ? "on" : ""}"><td>${k}</td>${r.map(x => `<td>${x}</td>`).join("")}</tr>`).join("")}</table><div class="note">Measurements in inches (sample chart).</div>` : ""}
      <button class="btn block" data-add="${id}">Add to Cart</button>
      <button class="btn ghost block" data-buy="${id}">Order Now</button>
      ${p.tryon ? `<button class="btn dark block" data-try="${id}">✦ Virtual Try-On</button>` : ""}
      <button class="btn ghost block" data-wishbtn="${id}">Wishlist <span data-wish="${id}">${wish.includes(id) ? "♥" : "♡"}</span></button>
      <div class="paybox"><b>Payment</b>bKash Send Money: ${CONFIG.bkashNumber} (Ref: ${esc(CONFIG.bkashRef)})<br>Cash on Delivery • Messenger order<br>Delivery: Dhaka ৳60, outside ৳120 (free over ৳1,000)</div>
    </div>`;
  close($("wishBox"));
  open("detail");
  $("detailBody").parentElement.scrollTop = 0;
  if (p.spin) bindSpin(p);
}
function bindSpin(p) {
  p.spin.forEach(s => { new Image().src = s; });
  const v = $("viewer"), img = $("viewImg"), range = $("spinRange"), n = p.spin.length;
  let frame = 0, start = null, touched = false;
  const show = f => { frame = ((f % n) + n) % n; img.src = p.spin[frame]; range.value = frame; };
  range.oninput = () => { touched = true; show(+range.value); };
  v.onpointerdown = e => { if (e.target === range) return; touched = true; start = { x: e.clientX, f: frame }; try { v.setPointerCapture(e.pointerId); } catch (_) {} };
  v.onpointermove = e => { if (start) show(start.f - Math.round((e.clientX - start.x) / 34)); };
  v.onpointerup = v.onpointercancel = () => { start = null; };
  // turn once on its own at first
  let k = 0;
  const auto = setInterval(() => { if (touched || !img.isConnected || k++ >= n) return clearInterval(auto); show(frame + 1); }, 230);
}

/* ---------- product grid pages ---------- */
function card(p) {
  return `<article class="card">
    <div class="pic" data-open="${p.id}"><img src="${p.img}" alt="${esc(label(p))}" loading="lazy">
      ${p.spin ? `<span class="badge360">⟳ 360°</span>` : ""}
      <button class="heart" data-wishbtn="${p.id}" aria-label="Wishlist"><span data-wish="${p.id}">${wish.includes(p.id) ? "♥" : "♡"}</span></button></div>
    <h3 data-open="${p.id}">${esc(p.name)}</h3>
    ${p.sample ? `<div><span class="tag">Sample</span></div>` : ""}
    <div class="price">${tk(p.price)}</div>
    <button class="btn" data-add="${p.id}">Add to Cart</button>
  </article>`;
}
function renderGrid() {
  const g = $("grid"); if (!g) return;
  const cat = document.body.dataset.page, q = $("search").value.trim().toLowerCase(), sort = $("sort").value;
  let list = PRODUCTS.filter(p => p.cat === cat && (!q || p.name.toLowerCase().includes(q)));
  if (sort === "low") list.sort((a, b) => a.price - b.price);
  if (sort === "high") list.sort((a, b) => b.price - a.price);
  g.innerHTML = list.map(card).join("") || `<p class="note">Nothing found.</p>`;
}

/* ---------- events ---------- */
function bindShop() {
  const acts = {
    wish: () => open("wishBox"), cart: () => open("cartBox"), orders: () => open("ordersBox"), account: () => open("accountBox"),
    promo: () => { $("couponInput").value = "AUREL10"; applyCoupon(); open("cartBox"); },
    coupon: applyCoupon, place: placeOrder,
    copy: () => { navigator.clipboard?.writeText(CONFIG.bkashNumber).catch(() => {}); toast("bKash number copied"); },
    saveAccount: () => {
      const name = $("aName").value.trim(), email = $("aEmail").value.trim();
      if (!name || !email) return toast("Please enter your name and email.");
      write("aurel_user", { name, email }); $("accountBtn").textContent = name.split(" ")[0]; $("cName").value = name;
      close($("accountBox")); toast("Account saved");
    }
  };
  document.addEventListener("click", e => {
    const t = s => e.target.closest(s);
    let el;
    if (e.target.classList.contains("overlay")) return close(e.target);
    if (t("[data-close]")) return close(t(".overlay"));
    if ((el = t("[data-wishbtn]"))) return toggleWish(el.dataset.wishbtn);
    if ((el = t("[data-add]"))) return addToCart(el.dataset.add);
    if ((el = t("[data-buy]"))) { addToCart(el.dataset.buy); close($("detail")); return open("cartBox"); }
    if ((el = t("[data-try]"))) return openTryOn(byId(el.dataset.try));
    if ((el = t("[data-open]"))) { openDetail(el.dataset.open); document.dispatchEvent(new CustomEvent("aurel:pick", { detail: el.dataset.open })); return; }
    if ((el = t("[data-size]"))) {
      picked[el.dataset.for] = el.dataset.size;
      el.parentElement.querySelectorAll("[data-size]").forEach(b => b.classList.toggle("active", b === el));
      el.closest("#detailBody")?.querySelectorAll("[data-row]").forEach(r => r.classList.toggle("on", r.dataset.row === el.dataset.size));
      document.dispatchEvent(new CustomEvent("aurel:size"));
      return;
    }
    if ((el = t("[data-qty]"))) {
      const c = cart[+el.dataset.qty]; c.qty += +el.dataset.d;
      if (c.qty <= 0) cart.splice(+el.dataset.qty, 1);
      write("aurel_cart", cart); return renderCart();
    }
    if ((el = t("[data-act]"))) { e.preventDefault(); acts[el.dataset.act]?.(); }
  });
  document.addEventListener("keydown", e => {
    if (e.key !== "Escape") return;
    const top = [...document.querySelectorAll(".overlay.open:not(.mini)")].pop() || document.querySelector(".overlay.open");
    if (top) top.id === "tryBox" ? closeTryOn() : close(top);
  });
  $("cArea").onchange = renderCart;
  document.querySelectorAll('input[name="pay"]').forEach(r => r.onchange = () => {
    $("bkashFields").style.display = r.value === "bkash" ? "block" : "none";
    $("placeBtn").textContent = r.value === "messenger" ? "Order on Messenger" : "Submit Order";
  });
}

buildChrome();
bindShop();
const user = read("aurel_user", null);
if (user && typeof user.name === "string") { $("accountBtn").textContent = user.name.split(" ")[0]; $("cName").value = user.name; }
if (coupon) { $("couponInput").value = coupon; }
renderCart(); renderWish(); renderOrders();
if ($("grid")) { $("search").oninput = renderGrid; $("sort").onchange = renderGrid; renderGrid(); }
