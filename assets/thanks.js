/* Shows what was just sent. */
(() => {
  let t = null; try { t = JSON.parse(sessionStorage.getItem("aurel_thanks")); } catch (_) {}
  if (!t) return;
  const title = document.getElementById("tyTitle"), text = document.getElementById("tyText");
  if (t.type === "order") { title.textContent = "Thank you for your order!"; text.textContent = `Order ${t.id} • ${tk(t.total)} • ${t.status}. Keep this order number.`; }
  else { title.textContent = "Message sent!"; text.textContent = "Thank you. We will get back to you soon."; }
})();
