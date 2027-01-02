/* Aurel BD Virtual Try-On (live preview)
   - MediaPipe Pose finds shoulders, elbows, wrists and hips (all on the device; nothing is uploaded)
   - the garment is split into torso and sleeves and mesh-warped, so sleeves follow the arms */
const MP_VERSION = "0.10.14";
const MP_BASE = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VERSION}`;
const MP_MODEL = "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";

/* points on each garment photo (0..1). sh = shoulders, hip = hips, arms = sleeves */
const RIGS = {
  cream: { sh: [[.24,.17],[.80,.17]], hip: [[.28,.90],[.73,.90]], arms: [
    { side: 0, poly: [[0,.2],[.23,.12],[.25,.45],[.18,.86],[.13,.98],[0,.97]], bone: [[.22,.19],[.12,.55],[.06,.91]] },
    { side: 1, poly: [[.80,.12],[1,.2],[1,.97],[.87,.98],[.82,.86],[.79,.45]], bone: [[.80,.19],[.89,.55],[.94,.91]] }] },
  navy: { sh: [[.20,.22],[.80,.20]], hip: [[.23,.88],[.75,.88]], arms: [
    { side: 0, poly: [[.18,.17],[.23,.22],[.20,.45],[.15,.70],[.145,.93],[0,.93],[0,.74],[.08,.30]], bone: [[.17,.23],[.10,.57],[.07,.90]] },
    { side: 1, poly: [[.83,.17],[.93,.32],[1,.90],[1,1],[.83,1],[.79,.90],[.77,.55],[.77,.24]], bone: [[.83,.23],[.89,.57],[.91,.94]] }] },
  panjabi: { sh: [[.22,.13],[.78,.13]], hip: [[.25,.55],[.75,.55]], arms: [
    { side: 0, poly: [[.21,.10],[.27,.20],[.23,.40],[.175,.72],[0,.71],[0,.65],[.13,.19]], bone: [[.20,.14],[.11,.42],[.065,.69]] },
    { side: 1, poly: [[.79,.10],[.86,.19],[1,.65],[1,.71],[.84,.72],[.78,.40],[.74,.22]], bone: [[.80,.14],[.89,.42],[.92,.69]] }] },
  tshirt: { sh: [[.17,.14],[.83,.14]], hip: [[.22,.92],[.79,.92]], arms: [
    { side: 0, short: true, poly: [[0,.37],[.13,.08],[.21,.14],[.19,.49],[.14,.49]], bone: [[.17,.16],[.07,.43]] },
    { side: 1, short: true, poly: [[.87,.08],[1,.37],[.86,.49],[.81,.49],[.79,.14]], bone: [[.83,.16],[.93,.43]] }] },
  salwar: { sh: [[.20,.06],[.66,.06]], hip: [[.21,.42],[.66,.42]], arms: [
    { side: 0, reach: 1.5, poly: [[.19,.03],[.23,.10],[.21,.30],[.16,.39],[0,.35],[.06,.18],[.12,.04]], bone: [[.17,.07],[.11,.21],[.07,.34]] }] },
  top: { sh: [[.15,.12],[.85,.12]], hip: [[.21,.88],[.79,.88]], arms: [] }
};

let TR = null, landmarker = null, landmarkerMode = "";

const V = { add: (a, b) => [a[0] + b[0], a[1] + b[1]], sub: (a, b) => [a[0] - b[0], a[1] - b[1]], mul: (a, k) => [a[0] * k, a[1] * k],
  len: a => Math.hypot(a[0], a[1]), unit: a => { const l = Math.hypot(a[0], a[1]) || 1; return [a[0] / l, a[1] / l]; },
  mid: (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], lerp: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] };

async function getLandmarker(mode) {
  if (!landmarker) {
    const vision = await import(`${MP_BASE}/vision_bundle.mjs`);
    const files = await vision.FilesetResolver.forVisionTasks(`${MP_BASE}/wasm`);
    const make = delegate => vision.PoseLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: MP_MODEL, delegate }, runningMode: mode, numPoses: 1 });
    try { landmarker = await make("GPU"); } catch (_) { landmarker = await make("CPU"); }
    landmarkerMode = mode;
  } else if (landmarkerMode !== mode) { await landmarker.setOptions({ runningMode: mode }); landmarkerMode = mode; }
  return landmarker;
}

/* ---------- WebGL mesh ---------- */
function makeGL() {
  const c = document.createElement("canvas");
  const gl = c.getContext("webgl", { premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: true });
  if (!gl) return null;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, "attribute vec2 p,uv;uniform vec2 res;varying vec2 v;void main(){v=uv;gl_Position=vec4(p.x/res.x*2.-1.,1.-p.y/res.y*2.,0,1);}"));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, "precision mediump float;varying vec2 v;uniform sampler2D t;uniform float light;void main(){vec4 c=texture2D(t,v);gl_FragColor=vec4(c.rgb*light,c.a);}"));
  gl.linkProgram(pr); gl.useProgram(pr);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  return { c, gl, res: gl.getUniformLocation(pr, "res"), light: gl.getUniformLocation(pr, "light"), p: gl.getAttribLocation(pr, "p"), uv: gl.getAttribLocation(pr, "uv"), pb: gl.createBuffer(), ub: gl.createBuffer() };
}
function makeTexture(G, src) {
  const gl = G.gl, t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  return t;
}
/* split the photo into torso and sleeves */
function splitParts(img, rig) {
  const W = img.width, H = img.height;
  const path = (g, poly) => { g.beginPath(); poly.forEach(([x, y], i) => g[i ? "lineTo" : "moveTo"](x * W, y * H)); g.closePath(); };
  const canvas = () => { const c = document.createElement("canvas"); c.width = W; c.height = H; return c; };
  const torso = canvas(), tg = torso.getContext("2d");
  tg.drawImage(img, 0, 0);
  tg.globalCompositeOperation = "destination-out";
  rig.arms.forEach(a => { path(tg, a.poly); tg.fill(); });
  const arms = rig.arms.map(a => {
    const c = canvas(), g = c.getContext("2d");
    path(g, a.poly); g.fill(); g.lineWidth = W * .028; g.lineJoin = "round"; g.stroke();
    g.globalCompositeOperation = "source-in"; g.drawImage(img, 0, 0);
    const xs = a.poly.map(q => q[0]), ys = a.poly.map(q => q[1]);
    return { c, a, box: [Math.max(0, Math.min(...xs) - .03), Math.max(0, Math.min(...ys) - .03), Math.min(1, Math.max(...xs) + .03), Math.min(1, Math.max(...ys) + .03)] };
  });
  return { torso, arms };
}
function drawMesh(G, tex, box, map, light) {
  const gl = G.gl, NX = 16, NY = 24, pos = [], uv = [];
  const pts = [];
  for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) {
    const u = box[0] + (box[2] - box[0]) * i / NX, v = box[1] + (box[3] - box[1]) * j / NY;
    pts.push({ p: map(u, v), u, v });
  }
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1;
    for (const k of [a, b, c, b, d, c]) { pos.push(...pts[k].p); uv.push(pts[k].u, pts[k].v); }
  }
  const attr = (buf, loc, data) => { gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0); };
  attr(G.pb, G.p, pos); attr(G.ub, G.uv, uv);
  gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1f(G.light, light);
  gl.drawArrays(gl.TRIANGLES, 0, pos.length / 2);
}

/* ---------- body -> garment ---------- */
function bodyFromLandmarks(lm, W, H, mirror) {
  const P = i => [(mirror ? 1 - lm[i].x : lm[i].x) * W, lm[i].y * H];
  const pair = (a, b) => P(a)[0] <= P(b)[0] ? [a, b] : [b, a]; // whichever is on the left of the screen
  const [sl, sr] = pair(11, 12);
  const same = (idx, ref) => ref === 11 ? idx : idx + 1;
  const sees = i => (lm[i].visibility ?? 1) > .35;
  const side = s => {
    const sh = P(s);
    let el = P(same(13, s)), wr = P(same(15, s));
    if (!sees(same(13, s))) el = [sh[0], sh[1] + H * .2];
    if (!sees(same(15, s))) wr = [el[0], el[1] + H * .17];
    return { sh, el, wr };
  };
  const L = side(sl), R = side(sr);
  const hips = sees(23) && sees(24);
  return { L, R, hip: hips ? V.mid(P(23), P(24)) : null, ok: sees(11) && sees(12) };
}
function manualBody(W, H) {
  const cx = W / 2, sy = H * .36, half = Math.min(W * .17, H * .13);
  const side = d => ({ sh: [cx + d * half, sy], el: [cx + d * half * 1.45, sy + half * 1.7], wr: [cx + d * half * 1.6, sy + half * 3.2] });
  return { L: side(-1), R: side(1), hip: null, ok: false };
}
function drawGarment(body) {
  const G = TR.G, rig = TR.rig, img = TR.img, W = TR.canvas.width, H = TR.canvas.height;
  if (G.c.width !== W || G.c.height !== H) { G.c.width = W; G.c.height = H; }
  const gl = G.gl; gl.viewport(0, 0, W, H); gl.uniform2f(G.res, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  const iw = img.width, ih = img.height;
  const iS = V.mid(rig.sh[0], rig.sh[1]), iH = V.mid(rig.hip[0], rig.hip[1]);
  const iShW = (rig.sh[1][0] - rig.sh[0][0]) * iw, iTorso = (iH[1] - iS[1]) * ih;
  const bS = V.mid(body.L.sh, body.R.sh), across = V.sub(body.R.sh, body.L.sh), shW = V.len(across);
  const ux = V.unit(across);
  let uy = [-ux[1], ux[0]], torso = null;
  if (body.hip) { const d = V.sub(body.hip, bS); torso = V.len(d); uy = V.unit(d); }
  const sx = shW * 1.24 / iShW * TR.fit.size * TR.sizeScale * TR.fit.width;
  const base = shW * 1.24 / iShW * TR.fit.size * TR.sizeScale;
  const sy = torso ? Math.max(base * .9, Math.min(base * 1.22, torso * 1.02 / iTorso)) : base;
  const origin = V.add(V.add(bS, V.mul(uy, shW * .05)), [TR.fit.x, TR.fit.y * shW]);
  const torsoMap = (u, v) => V.add(origin, V.add(V.mul(ux, (u - iS[0]) * iw * sx), V.mul(uy, (v - iS[1]) * ih * sy)));
  drawMesh(G, TR.tex.torso, [0, 0, 1, 1], torsoMap, TR.light);
  TR.tex.arms.forEach(({ tex, a, box }) => {
    const limb = a.side ? body.R : body.L;
    const px = q => [q[0] * iw, q[1] * ih];
    const bone = a.bone.map(px);
    const S = torsoMap(...a.bone[0]);
    const shift = [TR.fit.x, TR.fit.y * shW];
    const el = V.add(limb.el, shift), wr = V.add(limb.wr, shift);
    const local = (q, A, B, C, D, along) => {
      const d = V.unit(V.sub(B, A)), n = [-d[1], d[0]], rel = V.sub(q, A);
      const t = rel[0] * d[0] + rel[1] * d[1], s = rel[0] * n[0] + rel[1] * n[1];
      const d2 = V.unit(V.sub(D, C)), n2 = [-d2[1], d2[0]];
      return V.add(C, V.add(V.mul(d2, t * along), V.mul(n2, s * sx)));
    };
    let map;
    if (a.short || bone.length === 2) {
      map = (u, v) => local([u * iw, v * ih], bone[0], bone[1], S, el, sx);
    } else {
      const end = V.lerp(el, wr, a.reach ? .45 : .93);
      const l1 = V.len(V.sub(el, S)) / V.len(V.sub(bone[1], bone[0])), l2 = V.len(V.sub(end, el)) / V.len(V.sub(bone[2], bone[1]));
      const dir = V.unit(V.sub(bone[2], bone[0])), L = V.len(V.sub(bone[2], bone[0]));
      map = (u, v) => {
        const q = [u * iw, v * ih], r = V.sub(q, bone[1]);
        let k = Math.max(0, Math.min(1, ((r[0] * dir[0] + r[1] * dir[1]) / L + .16) / .32)); k = k * k * (3 - 2 * k);
        return V.lerp(local(q, bone[0], bone[1], S, el, l1), local(q, bone[1], bone[2], el, end, l2), k);
      };
    }
    drawMesh(G, tex, box, map, TR.light);
  });
  return G.c;
}
function smooth(prev, next) {
  if (!prev || !prev.ok) return next;
  const mix = (a, b) => { const d = V.len(V.sub(a, b)), k = Math.min(.85, .25 + d / 60); return V.lerp(a, b, k); };
  for (const s of ["L", "R"]) for (const j of ["sh", "el", "wr"]) next[s][j] = mix(prev[s][j], next[s][j]);
  if (next.hip && prev.hip) next.hip = mix(prev.hip, next.hip);
  return next;
}
function compose() {
  if (!TR) return;
  const g = TR.ctx, W = TR.canvas.width, H = TR.canvas.height;
  g.clearRect(0, 0, W, H);
  if (TR.mode === "camera" && TR.video.readyState >= 2) { g.save(); g.translate(W, 0); g.scale(-1, 1); g.drawImage(TR.video, 0, 0, W, H); g.restore(); }
  else if (TR.photo) g.drawImage(TR.photo, 0, 0, W, H);
  else { g.fillStyle = "#1d1c1a"; g.fillRect(0, 0, W, H); }
  if (!TR.tex || !(TR.photo || TR.mode === "camera")) return;
  if (TR.mode === "camera" && TR.det && !TR.body) return; // wait until a person is in view
  const cloth = drawGarment(TR.body || manualBody(W, H));
  g.save(); g.shadowColor = "rgba(0,0,0,.28)"; g.shadowBlur = W * .012; g.shadowOffsetY = W * .006; g.drawImage(cloth, 0, 0); g.restore();
}
const status = m => { const el = document.getElementById("tryStatus"); if (el && el.textContent !== m) el.textContent = m; };
const guide = show => { const el = document.getElementById("tryGuide"); if (el) el.hidden = !show; };

async function startCamera() {
  stopCamera(); TR.mode = "camera"; TR.photo = null; TR.body = null; TR.det = null;
  const mine = TR, run = ++TR.run;
  const stale = () => TR !== mine || TR.run !== run;
  if (!navigator.mediaDevices?.getUserMedia) return status("This browser cannot open the camera. Please upload a photo.");
  status("Starting the camera…"); guide(true);
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 960 }, height: { ideal: 1280 } }, audio: false });
    if (stale()) return stream.getTracks().forEach(t => t.stop());
    TR.stream = stream; TR.video.srcObject = stream; await TR.video.play();
  } catch (_) { if (stale()) return; guide(false); return status("Camera access was not given. Allow it, or upload a photo instead."); }
  if (stale()) return;
  TR.canvas.width = TR.video.videoWidth || 720; TR.canvas.height = TR.video.videoHeight || 960;
  status("Loading the body detector…");
  let det = null;
  try { det = await getLandmarker("VIDEO"); } catch (_) {}
  if (stale()) return;
  TR.det = det;
  if (!det) { guide(false); status("The body detector did not load. Drag the garment into place."); }
  let last = -1, missed = 0;
  const loop = () => {
    if (stale() || TR.mode !== "camera") return;
    if (det && TR.video.currentTime !== last && TR.video.videoWidth) {
      last = TR.video.currentTime;
      try {
        const lm = det.detectForVideo(TR.video, performance.now()).landmarks?.[0];
        const b = lm && bodyFromLandmarks(lm, TR.canvas.width, TR.canvas.height, true);
        if (b && b.ok) { missed = 0; TR.body = smooth(TR.body, b); guide(false); status("Looking good. Show down to your waist for a better fit."); }
        else if (++missed > 12) { TR.body = null; guide(true); status(lm ? "Step back so both shoulders are visible." : "Stand facing the camera."); }
      } catch (_) {}
    }
    compose(); TR.raf = requestAnimationFrame(loop);
  };
  loop();
}
function stopCamera() {
  if (!TR) return;
  TR.run++;
  cancelAnimationFrame(TR.raf);
  TR.stream?.getTracks().forEach(t => t.stop()); TR.stream = null;
}
async function usePhoto(file) {
  if (!file) return;
  if (!/^image\//.test(file.type) || file.size > 15 * 1024 * 1024) return status("Please choose a photo under 15 MB.");
  stopCamera(); TR.mode = "photo"; TR.det = null; guide(false);
  const mine = TR, run = TR.run;
  const stale = () => TR !== mine || TR.run !== run;
  const url = URL.createObjectURL(file), img = new Image();
  try { await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = url; }); }
  catch (_) { return status("That photo could not be opened. Use a JPG or PNG."); }
  finally { URL.revokeObjectURL(url); }
  if (stale()) return;
  const k = Math.min(1, 1280 / Math.max(img.width, img.height));
  TR.canvas.width = Math.round(img.width * k); TR.canvas.height = Math.round(img.height * k);
  TR.photo = img; TR.body = null; compose();
  status("Finding your body…");
  try {
    const det = await getLandmarker("IMAGE");
    if (stale()) return;
    const lm = det.detect(img).landmarks?.[0];
    if (lm) { const b = bodyFromLandmarks(lm, TR.canvas.width, TR.canvas.height, false); if (b.ok) TR.body = b; }
    status(TR.body ? "Fitted. Use the sliders to fine-tune." : "No body found. Drag the garment and use the sliders.");
  } catch (_) { if (!stale()) status("The body detector did not load. Drag the garment and use the sliders."); }
  compose();
}
function chestScale() {
  const chart = CHARTS[TR.p.type], size = sizeOf(TR.p), keys = Object.keys(chart.rows);
  const mid = chart.rows[keys[Math.min(1, keys.length - 1)]][0];
  return 1 + (chart.rows[size][0] / mid - 1) * .7;
}
/* show a different garment without restarting the camera */
async function setGarment(p) {
  const mine = TR;
  TR.p = p;
  document.getElementById("tryName").textContent = label(p);
  document.getElementById("tryPrice").textContent = tk(p.price);
  document.getElementById("tryAdd").dataset.add = p.id;
  document.getElementById("trySizes").innerHTML = p.sizes.map(s => `<button class="size ${s === sizeOf(p) ? "active" : ""}" data-size="${esc(s)}" data-for="${esc(p.id)}">${esc(s)}</button>`).join("");
  document.querySelectorAll("[data-garment]").forEach(b => {
    const on = b.dataset.garment === p.id;
    b.classList.toggle("active", on);
    if (on) b.parentElement.scrollLeft = b.offsetLeft - b.parentElement.clientWidth / 2 + b.clientWidth / 2;
  });
  try {
    const img = await loadImage(`images/t-${p.id}.webp`);
    if (TR !== mine || TR.p !== p) return;
    const rig = RIGS[p.tryon], parts = splitParts(img, rig), gl = TR.G.gl;
    if (TR.tex) [TR.tex.torso, ...TR.tex.arms.map(a => a.tex)].forEach(x => gl.deleteTexture(x));
    TR.img = img; TR.rig = rig; TR.sizeScale = chestScale();
    TR.tex = { torso: makeTexture(TR.G, parts.torso), arms: parts.arms.map(a => ({ tex: makeTexture(TR.G, a.c), a: a.a, box: a.box })) };
    compose();
  } catch (_) { if (TR === mine) status("The garment image did not load. Please refresh the page."); }
}
document.addEventListener("aurel:size", () => { if (TR && TR.tex) { TR.sizeScale = chestScale(); compose(); } });

function miniTryOn(on) {
  const box = document.getElementById("tryBox");
  box.classList.toggle("mini", on);
  if (on) document.querySelectorAll(".overlay.open").forEach(o => { if (o !== box) o.classList.remove("open"); });
  document.body.style.overflow = on ? "" : "hidden";
}

async function openTryOn(p) {
  if (!p || !RIGS[p.tryon]) return;
  const box0 = document.getElementById("tryBox");
  if (TR && box0?.classList.contains("open")) { // already running: just change the garment
    document.querySelectorAll(".overlay.open").forEach(o => { if (o !== box0) o.classList.remove("open"); });
    if (!box0.classList.contains("mini")) document.body.style.overflow = "hidden";
    return setGarment(p);
  }
  if (!box0) {
    document.body.insertAdjacentHTML("beforeend", `<div class="overlay center" id="tryBox"><div class="modal tryon" role="dialog" aria-label="Virtual try-on"><div id="tryBody"></div></div></div>`);
    document.getElementById("tryBox").addEventListener("click", e => { if (e.target.id === "tryBox") closeTryOn(); });
  }
  const list = PRODUCTS.filter(x => x.tryon);
  document.getElementById("tryBody").innerHTML = `
    <div class="try-head"><h3>✦ Virtual Try-On</h3><div><button class="x" id="tryMini" aria-label="Minimise">−</button><button class="x" id="tryX" aria-label="Close">×</button></div></div>
    <div class="try-main">
      <div class="try-stage">
        <canvas id="tryCanvas" width="720" height="960"></canvas>
        <div class="try-guide" id="tryGuide" hidden>
          <svg viewBox="0 0 200 260" aria-hidden="true"><circle cx="100" cy="66" r="42"/><path d="M22 258v-70c0-36 30-58 58-62v-12h40v12c28 4 58 26 58 62v70"/></svg>
          <b>Step back</b><span>Keep your head and shoulders in view</span>
        </div>
        <button class="try-open" id="tryExpand">⤢ Expand</button>
      </div>
      <div class="try-side">
        <div class="try-title"><b id="tryName"></b><span id="tryPrice"></span></div>
        <div class="note" id="tryStatus" role="status">Starting…</div>
        <div class="try-strip" aria-label="Choose a garment">${list.map(x => `<button data-garment="${esc(x.id)}" aria-label="${esc(label(x))}"><img src="${x.img}" alt="${esc(label(x))}" loading="lazy"></button>`).join("")}</div>
        <div class="row" id="trySizes"></div>
        <div class="row"><button class="btn" id="tryAdd" data-add="">Add to Cart</button></div>
        <div class="row"><button class="btn ghost" id="tryCam">📷 Camera</button><label class="btn ghost">🖼 Upload photo<input type="file" accept="image/*" id="tryFile" hidden></label><button class="btn ghost" id="trySave">⬇ Save</button></div>
        <div class="sliders">
          <span>Size</span><input type="range" id="fitSize" min="0.7" max="1.4" step="0.01" value="1" aria-label="Size">
          <span>Width</span><input type="range" id="fitWidth" min="0.8" max="1.25" step="0.01" value="1" aria-label="Width">
          <span>Up / down</span><input type="range" id="fitY" min="-0.5" max="0.5" step="0.01" value="0" aria-label="Up or down">
        </div>
        <div class="note">🔒 Your camera and photo stay on this device. This is an approximate preview; check the size chart for the real fit.</div>
      </div>
    </div>`;
  const box = document.getElementById("tryBox");
  box.classList.remove("mini"); box.classList.add("open"); document.body.style.overflow = "hidden";
  const canvas = document.getElementById("tryCanvas"), video = document.createElement("video");
  video.muted = true; video.playsInline = true;
  document.getElementById("tryX").onclick = closeTryOn;
  document.getElementById("tryMini").onclick = () => miniTryOn(true);
  document.getElementById("tryExpand").onclick = () => miniTryOn(false);
  const G = makeGL();
  TR = { p, rig: RIGS[p.tryon], canvas, ctx: canvas.getContext("2d"), video, G, fit: { size: 1, width: 1, x: 0, y: 0 }, sizeScale: 1, light: 1, mode: "none", run: 0 };
  const mine = TR;
  compose();
  if (!G) return status("This device does not support try-on.");
  document.getElementById("tryCam").onclick = startCamera;
  document.getElementById("tryFile").onchange = e => { usePhoto(e.target.files[0]); e.target.value = ""; };
  box.querySelectorAll("[data-garment]").forEach(b => b.onclick = () => setGarment(byId(b.dataset.garment)));
  for (const [id, key] of [["fitSize", "size"], ["fitWidth", "width"], ["fitY", "y"]])
    document.getElementById(id).oninput = e => { TR.fit[key] = +e.target.value; compose(); };
  let drag = null;
  canvas.onpointerdown = e => { if (box.classList.contains("mini")) return; drag = { x: e.clientX, y: e.clientY, fx: TR.fit.x, fy: TR.fit.y }; canvas.setPointerCapture(e.pointerId); };
  canvas.onpointermove = e => {
    if (!drag) return;
    const k = canvas.width / canvas.getBoundingClientRect().width;
    TR.fit.x = drag.fx + (e.clientX - drag.x) * k;
    TR.fit.y = drag.fy + (e.clientY - drag.y) * k / (canvas.width * .35);
    compose();
  };
  canvas.onpointerup = canvas.onpointercancel = () => { drag = null; };
  document.getElementById("trySave").onclick = () => {
    if (!TR.photo && TR.mode !== "camera") return status("Turn on the camera or upload a photo first.");
    canvas.toBlob(b => { const a = document.createElement("a"), u = URL.createObjectURL(b); a.href = u; a.download = "aurel-try-on.jpg"; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); }, "image/jpeg", .92);
  };
  await setGarment(p);
  if (TR === mine && TR.mode === "none") startCamera();
}
function closeTryOn() {
  const box = document.getElementById("tryBox");
  stopCamera();
  TR?.G?.gl.getExtension("WEBGL_lose_context")?.loseContext();
  TR = null;
  if (box) { box.classList.remove("open", "mini"); if (!blocking()) document.body.style.overflow = ""; }
}
window.addEventListener("pagehide", stopCamera);
