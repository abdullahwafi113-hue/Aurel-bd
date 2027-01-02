/* Aurel BD hanger rail — the centre garment faces front, the side ones hang angled and packed together.
   Pendulum + cloth physics: each garment type has its own feel (PHYSICS). */
const PHYSICS = {
  //          height  swing  damping cloth-lag ripple
  shirt:   { h: .80, w: 4.6, z: .14, lag: 9,   rip: .7 },
  panjabi: { h: .95, w: 3.8, z: .13, lag: 7,   rip: 1.0 },
  tshirt:  { h: .70, w: 5.4, z: .15, lag: 11,  rip: .6 },
  saree:   { h: .97, w: 3.0, z: .10, lag: 4.2, rip: 2.4 },
  salwar:  { h: .96, w: 3.5, z: .12, lag: 6,   rip: 1.7 },
  top:     { h: .68, w: 5.8, z: .15, lag: 10,  rip: .8 }
};
const imageCache = {};
function loadImage(src) {
  return imageCache[src] || (imageCache[src] = new Promise((ok, no) => {
    const im = new Image();
    im.onload = () => ok(im); im.onerror = () => { delete imageCache[src]; no(new Error(src)); }; im.src = src;
  }));
}
/* single-colour silhouette: scaled down it makes a soft shadow */
function silhouette(im, width, color) {
  const c = document.createElement("canvas"), w = width, h = Math.round(width * im.height / im.width);
  c.width = w + 8; c.height = h + 8;
  const g = c.getContext("2d");
  g.drawImage(im, 4, 4, w, h);
  g.globalCompositeOperation = "source-in";
  g.fillStyle = color; g.fillRect(0, 0, c.width, c.height);
  return { c, w, h, pad: 4 };
}

class HangerRail {
  constructor(canvas, opts) {
    this.cv = canvas; this.g = canvas.getContext("2d"); this.opts = opts;
    this.items = []; this.pos = 0; this.vel = 0; this.target = 0; this.drag = null; this.visible = true;
    this.reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    new ResizeObserver(() => this.resize()).observe(canvas);
    new IntersectionObserver(e => { this.visible = e[0].isIntersecting; if (this.visible) this.run(); }).observe(canvas);
    this.bind(); this.resize();
  }
  async set(products, type, index) {
    const token = this.token = (this.token || 0) + 1;
    const ims = await Promise.all(products.map(p => loadImage(p.img)));
    if (token !== this.token) return;
    this.ph = PHYSICS[type];
    this.items = products.map((p, i) => ({ p, im: ims[i], sh: silhouette(ims[i], 40, "#1c120a"), dim: silhouette(ims[i], 360, "#140d08"), th: 0, om: 0, bend: 0 }));
    this.target = index;
    this.pos = this.reduce ? index : index - 1.1; this.vel = 0; // slides in from the side
    this.items.forEach((it, i) => it.om = this.reduce ? 0 : .5 + .14 * Math.sin(i * 2.3));
    this.changed(); this.run();
  }
  get index() { return Math.max(0, Math.min(this.items.length - 1, Math.round(this.target))); }
  go(i) {
    this.target = Math.max(0, Math.min(this.items.length - 1, i));
    this.changed(); this.run();
  }
  changed() { if (this.items.length) this.opts.onChange(this.items[this.index].p, this.index); }
  resize() {
    const r = this.cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
    this.W = r.width; this.H = r.height; this.dpr = d;
    this.cv.width = Math.round(r.width * d); this.cv.height = Math.round(r.height * d);
    this.draw(0); this.run();
  }
  metrics() {
    const narrow = this.W < 700;
    const minY = Math.max(58, this.H * .11), maxH = this.H - minY - 14;
    let h = maxH * this.ph.h;
    const ratio = this.items.reduce((s, it) => s + it.im.width / it.im.height, 0) / this.items.length;
    const maxW = this.W * (narrow ? .68 : .3);
    if (h * ratio > maxW) h = maxW / ratio;
    const railY = minY + Math.max(0, maxH - h) * .42; // sits in the middle
    const w = h * ratio, side = w * .38;
    return { railY, h, w, s1: w * .5 + side * .5 + (narrow ? 0 : w * .1), s2: side * (narrow ? .5 : .62) };
  }
  xOf(i, m) {
    const d = i - this.pos, a = Math.abs(d);
    return this.W / 2 + Math.sign(d) * (m.s1 * Math.min(a, 1) + m.s2 * Math.max(0, a - 1));
  }
  /* the rail curves slightly: both ends sit a little lower */
  railAt(x, m) { const u = (x - this.W / 2) / (this.W / 2); return m.railY + this.H * .028 * u * u; }
  run() {
    if (this.raf || !this.visible || !this.items.length) return;
    let last = performance.now();
    const step = now => {
      this.raf = 0;
      if (!this.visible || document.hidden) return;
      const dt = Math.max(.001, Math.min(.033, (now - last) / 1000)); last = now;
      this.update(dt); this.draw(now / 1000);
      this.opts.onMove?.(this.pos, this.vel);
      this.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
  }
  update(dt) {
    const n = 3, h = dt / n;
    for (let k = 0; k < n; k++) {
      const v0 = this.vel;
      if (this.drag) {
        const nv = (this.drag.pos - this.pos) * 18;
        this.vel += (nv - this.vel) * Math.min(1, h * 30);
      } else this.vel += ((this.target - this.pos) * 40 - this.vel * 11.6) * h;
      this.pos += this.vel * h;
      const acc = (this.vel - v0) / h;
      if (this.reduce) continue;
      const P = this.ph;
      this.items.forEach((it, i) => {
        const w = P.w * (1 + .05 * Math.sin(i * 1.7));
        // the hem lags behind the rail, then swings to rest
        it.om += (-w * w * it.th - 2 * P.z * w * it.om - acc * .12 - this.vel * .26) * h;
        it.th += it.om * h;
        it.th = Math.max(-.22, Math.min(.22, it.th));
        it.bend += (it.th - it.bend) * Math.min(1, h * P.lag);
      });
    }
  }
  draw(t) {
    const g = this.g; if (!g) return;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.clearRect(0, 0, this.W, this.H);
    if (!this.items.length) return;
    const m = this.metrics(), W = this.W;
    this.drawRail(g, m);
    const order = this.items.map((_, i) => i).sort((a, b) => Math.abs(b - this.pos) - Math.abs(a - this.pos));
    this.boxes = [];
    for (const i of order) {
      const it = this.items[i], d = Math.abs(i - this.pos), f = Math.min(1, d);
      const ease = f * f * (3 - 2 * f);
      const s = 1 - .07 * ease, h = m.h * s, fw = h * it.im.width / it.im.height;
      const w = fw * (1 - .6 * ease); // side garments are turned, so narrower
      const x = this.xOf(i, m);
      if (x + w < -30 || x - w > W + 30) continue;
      const hx = it.p.hx || .5, hang = this.railAt(x, m);
      const y = hang - h * .014;
      const breeze = this.reduce ? 0 : Math.sin(t * .9 + i * 1.9) * .005;
      const th = it.th + breeze, lagPx = (it.bend - it.th) * h * .95;
      const skew = Math.sign(i - this.pos) * .035 * ease;
      // shadow on the wall
      g.save(); g.translate(x + 26 - 10 * ease, y + 26); g.rotate(th * .9); g.globalAlpha = .22 - .08 * ease;
      const k = w / it.sh.w, kv = h / it.sh.h;
      g.drawImage(it.sh.c, -w * hx - it.sh.pad * k, -it.sh.pad * kv, it.sh.c.width * k, it.sh.c.height * kv);
      g.restore();
      // cloth: bend it in strips
      g.save(); g.translate(x, hang); g.rotate(th); g.translate(0, y - hang);
      const energy = Math.min(1, Math.abs(it.om) * 2.2 + Math.abs(this.vel) * .5);
      const off = q => lagPx * q * q + Math.sin(q * 7 - t * 7 + i) * this.ph.rip * energy * q * q * 2.4 + skew * h * q * .35;
      this.strips(g, it.im, it.im.width, it.im.height, w, h, hx, off, 26);
      if (ease > .02) { // slightly darker at the sides for depth
        const D = it.dim, sx = it.im.width;
        g.globalAlpha = .2 * ease;
        g.drawImage(D.c, D.pad, D.pad, D.w, D.h, -w * hx + off(.5), 0, w, h);
        g.globalAlpha = 1;
      }
      g.restore();
      this.boxes.unshift({ i, x0: x - w * hx, x1: x + w * (1 - hx), y0: y, y1: y + h });
    }
    this.drawHooks(g, m);
  }
  strips(g, im, iw, ih, w, h, hx, off, N) {
    for (let s0 = 0; s0 < N; s0++) {
      const a = s0 / N, b = (s0 + 1) / N, dy = a * h, dh = h / N, oa = off(a), ob = off(b);
      g.save();
      g.transform(1, 0, (ob - oa) / dh, 1, -w * hx + oa, dy);
      g.drawImage(im, 0, a * ih, iw, ih / N + (s0 < N - 1 ? 1 : 0), 0, 0, w, dh + (s0 < N - 1 ? .7 : 0));
      g.restore();
    }
  }
  railPath(g, m, x0, x1) {
    g.beginPath();
    for (let k = 0; k <= 40; k++) { const x = x0 + (x1 - x0) * k / 40; g[k ? "lineTo" : "moveTo"](x, this.railAt(x, m)); }
  }
  drawRail(g, m) {
    const x0 = -20, x1 = this.W + 20;
    g.save(); g.lineCap = "round";
    g.shadowColor = "rgba(0,0,0,.3)"; g.shadowBlur = 9; g.shadowOffsetY = 12;
    g.strokeStyle = "#8d8f93"; g.lineWidth = 6; this.railPath(g, m, x0, x1); g.stroke();
    g.shadowColor = "transparent";
    g.translate(0, -1.4); g.strokeStyle = "#e9eaec"; g.lineWidth = 2.2; this.railPath(g, m, x0, x1); g.stroke();
    g.restore();
  }
  /* the hanger head sits over the rail */
  drawHooks(g, m) {
    for (const b of this.boxes) {
      const it = this.items[b.i], x = this.xOf(b.i, m), y = this.railAt(x, m);
      g.save(); g.strokeStyle = "#b9bbbf"; g.lineWidth = 2.4; g.lineCap = "round";
      g.beginPath(); g.arc(x, y + 1, 6, Math.PI * .95, Math.PI * 2.15); g.stroke(); g.restore();
    }
  }
  bind() {
    const c = this.cv;
    c.tabIndex = 0;
    c.addEventListener("pointerdown", e => {
      if (!this.items.length || e.button > 0) return;
      this.drag = { x: e.clientX, start: this.pos, pos: this.pos, moved: 0, t: performance.now(), lx: e.clientX, v: 0 };
      try { c.setPointerCapture(e.pointerId); } catch (_) {}
      c.classList.add("dragging"); this.run();
    });
    c.addEventListener("pointermove", e => {
      const d = this.drag; if (!d) return;
      const m = this.metrics(), dx = e.clientX - d.x, now = performance.now();
      const unit = Math.max(90, m.s1 * .6);
      d.moved = Math.max(d.moved, Math.abs(dx));
      d.pos = Math.max(-.35, Math.min(this.items.length - .65, d.start - dx / unit));
      d.v = -(e.clientX - d.lx) / unit / Math.max(.008, (now - d.t) / 1000);
      d.lx = e.clientX; d.t = now;
      this.target = Math.max(0, Math.min(this.items.length - 1, Math.round(d.pos)));
      if (this.target !== d.shown) { d.shown = this.target; this.changed(); }
    });
    const end = e => {
      const d = this.drag; if (!d) return;
      this.drag = null; c.classList.remove("dragging");
      if (e.type === "pointercancel") return this.go(Math.round(d.pos));
      if (d.moved < 6) return this.tap(e);
      const fling = performance.now() - d.t < 90 ? Math.max(-2, Math.min(2, d.v * .16)) : 0;
      this.go(Math.round(d.pos + fling));
    };
    c.addEventListener("pointerup", end);
    c.addEventListener("pointercancel", end);
    let acc = 0, lock = 0;
    c.addEventListener("wheel", e => {
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      const dir = Math.sign(d), i = this.index;
      if (!dir || (dir < 0 && i === 0) || (dir > 0 && i === this.items.length - 1)) return; // at either end, let the page scroll
      e.preventDefault();
      acc += d;
      const now = performance.now();
      if (Math.abs(acc) > 40 && now > lock) { this.go(i + dir); acc = 0; lock = now + 230; }
    }, { passive: false });
    c.addEventListener("keydown", e => {
      if (!this.items.length) return;
      if (e.key === "ArrowLeft") this.go(this.index - 1);
      else if (e.key === "ArrowRight") this.go(this.index + 1);
      else if (e.key === "Enter") this.opts.onOpen(this.items[this.index].p);
    });
    document.addEventListener("visibilitychange", () => { if (!document.hidden) this.run(); });
  }
  /* position of the centre garment, used for the enlarge animation */
  rectOf(i) {
    const b = (this.boxes || []).find(x => x.i === i), r = this.cv.getBoundingClientRect();
    return b ? { left: r.left + b.x0, top: r.top + b.y0, width: b.x1 - b.x0, height: b.y1 - b.y0 } : null;
  }
  tap(e) {
    const r = this.cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    const hit = (this.boxes || []).find(b => x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1);
    if (!hit) return;
    if (hit.i === this.index) this.opts.onOpen(this.items[hit.i].p);
    else this.go(hit.i);
  }
}
