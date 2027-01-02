/* Customer reviews. Add ONLY real reviews from real customers, with their permission, for example:
   { name: "Customer name", rating: 5, text: "What they actually wrote.", date: "2027-01-10" },
   The list is empty until you have real ones. */
const REVIEWS = [
];
(() => {
  const g = document.getElementById("reviewGrid"); if (!g) return;
  g.innerHTML = REVIEWS.length ? REVIEWS.map(r => {
    const stars = Math.max(1, Math.min(5, Math.round(Number(r.rating) || 5)));
    return `<figure class="review"><div class="stars" aria-label="${stars} out of 5">${"★".repeat(stars)}${"☆".repeat(5 - stars)}</div><blockquote>${esc(r.text)}</blockquote><figcaption>${esc(r.name)}${r.date ? ` • ${esc(r.date)}` : ""}</figcaption></figure>`;
  }).join("") : `<div class="review empty"><p><b>No reviews yet.</b> Bought from us? Tell us how it went and we may share it here with your permission.</p><a class="btn" href="https://m.me/${CONFIG.fbUsername}" target="_blank" rel="noopener noreferrer">Send your review</a></div>`;
})();
