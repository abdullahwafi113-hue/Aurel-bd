/* Aurel BD assistant — answers shop questions, finds products and helps place an order.
   Runs in the browser. Open questions go to /api/chat only if an AI key is set up on Vercel. */
(() => {
  const MESSENGER = `https://m.me/${CONFIG.fbUsername}`;
  const link = (href, text) => `<a class="chat-btn" href="${href}" target="_blank" rel="noopener noreferrer">${text}</a>`;
  const human = link(MESSENGER, "Message us on Messenger");
  const act = (cmd, text) => `<button class="chat-btn" data-say="${esc(cmd)}">${text}</button>`;

  document.body.insertAdjacentHTML("beforeend", `
  <div class="help-dock">
    <a class="help-link" href="${MESSENGER}" target="_blank" rel="noopener noreferrer">Need help? <b>Click here</b></a>
    <button class="chat-fab" id="chatFab" aria-label="Open the shopping assistant" aria-expanded="false">💬</button>
  </div>
  <section class="chat" id="chat" role="dialog" aria-label="Aurel shopping assistant" hidden>
    <header><div><b>Aurel Assistant</b><small>Automated help • orders, sizes, delivery</small></div><button id="chatClose" aria-label="Close chat">×</button></header>
    <div class="chat-log" id="chatLog" aria-live="polite"></div>
    <div class="chat-quick">${["Order now","Browse products","Delivery","Payment","Track my order","Talk to a person"].map(t => act(t, t)).join("")}</div>
    <form id="chatForm" autocomplete="off"><input id="chatInput" placeholder="Type your question…" maxlength="300" aria-label="Your message"><button>Send</button></form>
  </section>`);

  const box = document.getElementById("chat"), log = document.getElementById("chatLog"), input = document.getElementById("chatInput");
  let flow = null, aiOff = false, history = [], greeted = false;

  function bubble(who, content, isHtml) {
    const d = document.createElement("div");
    d.className = "msg-" + who;
    if (isHtml) d.innerHTML = content; else d.textContent = content;
    log.appendChild(d); log.scrollTop = log.scrollHeight;
    return d;
  }
  const say = html => bubble("bot", html, true);
  function toggle(on) {
    box.hidden = !on;
    document.getElementById("chatFab").setAttribute("aria-expanded", on);
    if (on && !greeted) { greeted = true; say("Hello! I can find products, explain sizes and delivery, and help you order. What are you looking for?"); }
    if (on && matchMedia("(min-width: 700px)").matches) input.focus();
  }

  /* ---------- product search ---------- */
  const KINDS = [
    [/\bt[\s-]?shirts?\b|\btees?\b/, p => p.type === "tshirt"], [/\bshirts?\b/, p => p.type === "shirt"],
    [/\bp[au]njabis?\b/, p => p.type === "panjabi"], [/\bsar(ee|i)s?\b/, p => p.type === "saree"],
    [/\bsalwar\b|\bkameez\b/, p => p.type === "salwar"], [/\btops?\b/, p => p.type === "top"],
    [/\bback\s?packs?\b/, p => p.id === "bag-pack"], [/\btotes?\b/, p => p.id === "bag-tote"], [/\bbags?\b/, p => p.cat === "bags"],
    [/\bneck(lace|laces)\b/, p => p.kind === "Necklace"], [/\bear\s?rings?\b|\bjhumkas?\b/, p => p.kind === "Earrings"],
    [/\bjewel(le)?ry\b/, p => p.cat === "jewellery"], [/\bheadphones?\b/, p => p.id === "headphones"], [/\bchargers?\b/, p => p.id === "charger"],
    [/\belectronics?\b|\bgadgets?\b/, p => p.cat === "electronics"], [/\blamps?\b/, p => p.id === "lamp"], [/\bvases?\b/, p => p.id === "vase"],
    [/\bcushions?\b|\bpillows?\b/, p => p.id === "cushion"], [/\bblankets?\b|\bthrows?\b/, p => p.id === "throw"],
    [/\bhome\b|\bdecor\b/, p => p.cat === "home-living"],
    [/\bwomen'?s?\b|\bladies\b|\bgirls?\b/, p => TYPES[p.type]?.group === "women"], [/\bmen'?s?\b|\bgents\b|\bboys?\b/, p => TYPES[p.type]?.group === "men"],
    [/\bcloth(es|ing)?\b|\bdress(es)?\b|\bfashion\b/, p => p.cat === "clothing"]
  ];
  function search(q) {
    const kind = KINDS.find(([re]) => re.test(q));
    const colour = PRODUCTS.map(p => (p.color || "").toLowerCase()).find(c => c && new RegExp(`\\b${c}\\b`).test(q));
    const price = q.match(/(?:under|below|less than|within|max|up to)\s*(?:৳|tk\.?|taka|bdt)?\s*([\d,]+)/);
    if (!kind && !colour && !price) return null;
    const max = price ? Number(price[1].replace(/,/g, "")) : Infinity;
    return PRODUCTS.filter(p => (!kind || kind[1](p)) && (!colour || (p.color || "").toLowerCase() === colour) && p.price <= max);
  }
  function products(found) {
    const items = found.slice(0, 4).map(p => `<div class="chat-item"><img src="${p.img}" alt="${esc(label(p))}"><div><b>${esc(label(p))}</b><span>${tk(p.price)}${p.sample ? " • sample" : ""}</span>
      <div><button class="chat-btn" data-open="${p.id}">${p.sizes.length > 1 ? "Choose size" : "View"}</button>${p.sizes.length > 1 ? "" : `<button class="chat-btn" data-add="${p.id}">Add</button>`}${p.tryon ? `<button class="chat-btn" data-try="${p.id}">✦ Try-On</button>` : ""}</div></div></div>`).join("");
    say(`${found.length > 4 ? `I found ${found.length}. Here are four:` : "Here you go:"}${items}`);
  }

  /* ---------- guided order: details stay on this device and only fill the checkout form ---------- */
  function startOrder() {
    if (!cart.length) return say(`Your cart is empty. Tell me what you want, for example “men shirts under 2000”.<br>${act("Browse products", "Browse products")}`);
    flow = { step: "name", data: {} };
    say(`Let's place your order (items: ${cart.reduce((s, c) => s + c.qty, 0)}, ${tk(summary().subtotal)}). What is your full name? Type “cancel” to stop.`);
  }
  function orderStep(text) {
    const d = flow.data;
    if (flow.step === "name") {
      if (text.length < 2) return say("Please type your full name.");
      d.name = text; flow.step = "phone"; return say("Your phone number? (01XXXXXXXXX)");
    }
    if (flow.step === "phone") {
      if (!/^(\+?88)?01[3-9]\d{8}$/.test(text.replace(/[\s-]/g, ""))) return say("That number does not look right. Please use 01XXXXXXXXX.");
      d.phone = text; flow.step = "address"; return say("Your full delivery address?");
    }
    if (flow.step === "address") {
      if (text.length < 8) return say("Please give a fuller address: house, road, area and city.");
      d.address = text; flow.step = "area"; return say(`Is it inside or outside Dhaka?<br>${act("Inside Dhaka", "Inside Dhaka")}${act("Outside Dhaka", "Outside Dhaka")}`);
    }
    if (!/inside|outside/i.test(text)) return say("Please answer “inside” or “outside”.");
    $("cName").value = d.name; $("cPhone").value = d.phone; $("cAddr").value = d.address;
    $("cArea").value = /outside/i.test(text) ? "120" : "60";
    flow = null; renderCart(); toggle(false); open("cartBox");
    toast("Details filled in. Choose payment and submit.");
    say(`I filled in the checkout form. Choose how to pay and press Submit.${cart.some(c => byId(c.id).sample) && CONFIG.blockSampleOrders ? " These are demo products, so please choose “bKash via FB Messenger”." : ""}`);
  }

  /* ---------- answers ---------- */
  function local(q) {
    if (/^(hi|hello|hey|salam|assalamu)\b/.test(q)) return say("Hello! What can I help you with?"), true;
    if (/\bthank(s| you)\b/.test(q)) return say("You are welcome. Happy shopping!"), true;
    if (/\bprivacy\b|\bmy data\b|\bcookies?\b/.test(q)) return say(`Here is how we handle your information.<br><a class="chat-btn" href="privacy.html">Privacy Policy</a>`), true;
    if (/\bfaq\b|\bquestions\b/.test(q)) return say(`<a class="chat-btn" href="faq.html">Read the FAQ</a>`), true;
    if (/\b(person|human|agent|owner|complain|complaint|refund|broken|damaged|wrong item|messenger|contact)\b/.test(q)) return say(`Our team will help you on Messenger.<br>${human}`), true;
    if (/\b(track|status|where is|my orders?)\b/.test(q)) {
      return say(orders.length
        ? "Orders placed from this device:<br>" + orders.slice(0, 5).map(o => `<b>${esc(o.id)}</b> • ${tk(o.total)}<br><small>${esc(o.date || "")} • ${esc(o.status || "")}</small>`).join("<br>") + `<br>For delivery updates:<br>${human}`
        : `I see no orders from this device. If you ordered another way, ask us here:<br>${human}`), true;
    }
    if (/\bdeliver|\bshipping\b|\bcourier\b/.test(q)) return say("Delivery is free on orders over ৳1,000. Otherwise it is ৳60 inside Dhaka and ৳120 outside Dhaka."), true;
    if (/\bpay|\bbkash\b|\bcod\b|\bcash on\b|\bnagad\b|\bcard\b/.test(q)) return say(`We accept bKash Send Money (${esc(CONFIG.bkashNumber)}, Ref: ${esc(CONFIG.bkashRef)}) and Cash on Delivery. We never ask for your PIN or OTP.${CONFIG.blockSampleOrders ? "<br><b>Do not send money for sample products.</b>" : ""}`), true;
    if (/\breturn|\bexchange\b/.test(q)) return say(`You have 7 days to return a product if something is wrong.<br>${human}`), true;
    if (/\bcoupon\b|\bdiscount\b|\boffer\b|\bpromo\b/.test(q)) return say("Use the code <b>AUREL10</b> at checkout for 10% off."), true;
    if (/\b(check ?out|place (an )?order|order now|how (do|can) i (order|buy)|i want to order|confirm order)\b|^order$|^buy$/.test(q)) return startOrder(), true;
    if (/\bcart\b/.test(q)) { toggle(false); open("cartBox"); return true; }
    if (/\btry[\s-]?on\b|\bcamera\b|\bvirtual\b/.test(q)) return say(`Open the camera try-on and switch between garments:<br><button class="chat-btn" data-try="cream">✦ Start Try-On</button>`), true;
    const size = q.match(/\b(?:chest|bust)\D{0,8}(\d{2})\b/);
    if (size || /\bsize\b|\bmeasure/.test(q)) {
      const type = /panjabi|punjabi/.test(q) ? "panjabi" : /t[\s-]?shirt|\btee/.test(q) ? "tshirt" : /salwar|kameez/.test(q) ? "salwar" : /\btop\b/.test(q) ? "top" : "shirt";
      if (!size) return say("Tell me the item and your chest or bust in inches, for example “shirt chest 40”."), true;
      const best = Object.entries(CHARTS[type].rows).sort((a, b) => Math.abs(a[1][0] - size[1]) - Math.abs(b[1][0] - size[1]))[0];
      return say(`For a ${esc(TYPES[type].label)} the closest size is <b>${esc(best[0])}</b> (${esc(best[1][0])} in). This is a sample chart, so compare it with a garment that fits you well.`), true;
    }
    if (/\bbrowse\b|\bproducts?\b|\bshow\b.*\beverything\b|\bcategor/.test(q) && !search(q)) {
      return say(["Men clothing","Women clothing","Bags","Jewellery","Electronics","Home decor"].map(t => act(t, t)).join("")), true;
    }
    const found = search(q);
    if (found) {
      if (found.length) products(found);
      else say(`I could not find that. Try another colour or budget, or ask us:<br>${human}`);
      return true;
    }
    if (/\bwhere\b|\blocation\b|\baddress\b|\bshop\b/.test(q)) return say(`Aurel BD is based in Bashabo, Dhaka.<br>${link(CONFIG.fbPageUrl, "Our Facebook Page")}`), true;
    return false;
  }
  async function askAI(text) {
    const wait = bubble("bot", "…");
    let reply = "";
    if (!aiOff) {
      const safe = text.replace(/\d[\d\s-]{5,}\d/g, "[number]"); // never send phone or account numbers
      try {
        const res = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: safe, history }) });
        if (res.ok) {
          reply = String((await res.json()).reply || "");
          if (reply) history = [...history, { role: "user", content: safe }, { role: "assistant", content: reply }].slice(-6);
        } else if (res.status === 503 || res.status === 404) aiOff = true;
      } catch (_) {}
    }
    if (reply) wait.textContent = reply;
    else wait.innerHTML = `I am not sure about that one. Our team can answer you on Messenger.<br>${human}`;
    log.scrollTop = log.scrollHeight;
  }
  function handle(raw) {
    const text = raw.trim(); if (!text) return;
    bubble("user", text);
    const q = text.toLowerCase();
    if (flow) {
      if (/^(cancel|stop|exit)$/.test(q)) { flow = null; return say("Okay, I stopped the order."); }
      return orderStep(text);
    }
    if (!local(q)) askAI(text);
  }

  document.getElementById("chatFab").onclick = () => toggle(box.hidden);
  document.getElementById("chatClose").onclick = () => toggle(false);
  document.getElementById("chatForm").onsubmit = e => { e.preventDefault(); const v = input.value; input.value = ""; handle(v); };
  box.addEventListener("click", e => {
    const s = e.target.closest("[data-say]");
    if (s) return handle(s.dataset.say);
    if (e.target.closest("[data-open],[data-try]") && matchMedia("(max-width: 700px)").matches) toggle(false);
  });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !box.hidden && !document.querySelector(".overlay.open")) toggle(false); });
})();
