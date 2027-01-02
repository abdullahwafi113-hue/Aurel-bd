/* Contact form with simple spam protection: hidden field, sum question, minimum time and cooldown. */
(() => {
  const form = document.getElementById("contactForm"), out = document.getElementById("fOut"), btn = document.getElementById("fSend");
  const a = 2 + Math.floor(Math.random() * 7), b = 1 + Math.floor(Math.random() * 8), opened = Date.now();
  document.getElementById("fHumanLabel").textContent = `Spam check: what is ${a} + ${b}?`;
  const v = id => document.getElementById(id).value.trim();
  const fail = m => { out.className = "msg err"; out.textContent = m; };
  form.addEventListener("submit", async e => {
    e.preventDefault();
    if (v("fCompany")) return;
    const name = v("fName"), reply = v("fReply"), msg = v("fMsg");
    if (!name || !reply || msg.length < 5) return fail("Please fill in your name, phone or email, and a message.");
    if (Number(v("fHuman")) !== a + b) return fail("The spam check answer is not right.");
    let last = 0; try { last = Number(localStorage.getItem("aurel_last_contact")) || 0; } catch (_) {}
    if (Date.now() - opened < 3000 || Date.now() - last < 60000) return fail("Please wait a moment before sending.");
    btn.disabled = true; out.className = "msg"; out.textContent = "Sending…";
    let ok = false;
    try {
      const res = await fetch("https://api.web3forms.com/submit", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ access_key: CONFIG.web3FormsKey, subject: `Website message from ${name}`, from_name: "Aurel BD Contact", message: `Name: ${name}\nReply to: ${reply}\n\n${msg}`, botcheck: "" })
      });
      ok = Boolean((await res.json()).success);
    } catch (_) {}
    btn.disabled = false;
    if (!ok) return fail("Your message could not be sent. Please try again or use Messenger.");
    try { localStorage.setItem("aurel_last_contact", Date.now()); sessionStorage.setItem("aurel_thanks", JSON.stringify({ type: "contact" })); } catch (_) {}
    window.track?.("generate_lead");
    location.href = "thank-you.html";
  });
})();
