/* Welcome Overlay Logic (sessionStorage) — original, moved out of index.html */
function initWelcome() {
  const seen = sessionStorage.getItem("aurel_welcome_seen");
  const overlay = document.getElementById("welcomeOverlay");
  if (!seen) {
    overlay.classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }
}
function enterStore() {
  sessionStorage.setItem("aurel_welcome_seen", "true");
  document.getElementById("welcomeOverlay").classList.add("hidden");
  document.body.style.overflow = "";
}
function replayWelcome() {
  sessionStorage.removeItem("aurel_welcome_seen");
  document.getElementById("welcomeOverlay").classList.remove("hidden");
  document.body.style.overflow = "hidden";
}
const logo = document.getElementById("welcomeLogo");
const noLogo = () => { logo.style.display = "none"; logo.nextElementSibling.style.display = "flex"; };
logo.addEventListener("error", noLogo);
if (logo.complete && !logo.naturalWidth) noLogo();
document.getElementById("welcomeCta").addEventListener("click", enterStore);
document.getElementById("brandLink").onclick = e => { e.preventDefault(); replayWelcome(); };
initWelcome();
