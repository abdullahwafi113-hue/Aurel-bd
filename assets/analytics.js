/* Google Analytics, only if CONFIG.gaId is set AND the visitor accepts cookies. */
(() => {
  const id = CONFIG.gaId, KEY = "aurel_consent";
  if (!/^G-[A-Z0-9]{4,20}$/.test(id || "")) return;
  const get = () => { try { return localStorage.getItem(KEY); } catch (_) { return null; } };
  const set = v => { try { v ? localStorage.setItem(KEY, v) : localStorage.removeItem(KEY); } catch (_) {} };
  function start() {
    window.dataLayer = window.dataLayer || [];
    const gtag = function () { window.dataLayer.push(arguments); };
    gtag("js", new Date());
    gtag("config", id);
    window.track = (name, params) => gtag("event", name, params);
    const s = document.createElement("script");
    s.async = true; s.src = "https://www.googletagmanager.com/gtag/js?id=" + id;
    document.head.appendChild(s);
  }
  function ask() {
    document.body.insertAdjacentHTML("beforeend", `<div class="cookie" role="dialog" aria-label="Cookie choice"><p>We use cookies to count visits with Google Analytics. <a href="privacy.html">Privacy Policy</a></p><button class="btn ghost" data-c="no">Decline</button><button class="btn" data-c="yes">Accept</button></div>`);
    const bar = document.querySelector(".cookie");
    bar.addEventListener("click", e => {
      const b = e.target.closest("[data-c]"); if (!b) return;
      set(b.dataset.c); bar.remove();
      if (b.dataset.c === "yes") start();
    });
  }
  const reset = document.getElementById("cookieReset");
  if (reset) {
    reset.innerHTML = '<button class="btn ghost">Change my cookie choice</button>';
    reset.firstChild.onclick = () => { set(null); location.reload(); };
  }
  if (get() === "yes") start(); else if (get() !== "no") ask();
})();
