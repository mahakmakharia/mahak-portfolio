// Floating nav tightens once you scroll
const nav = document.querySelector('.nav');
// the navbar uses dark glass with light text over any dark section, and always in dark mode
const darkSecs = [...document.querySelectorAll('.dark-band, .tools-band, .arc, .contact')];
const onScroll = () => {
  nav.classList.toggle('scrolled', scrollY > 40);
  const mid = nav.querySelector('.nav-in').getBoundingClientRect();
  const y = mid.top + mid.height / 2;
  const overDark = document.documentElement.dataset.theme === 'dark' ||
    darkSecs.some(el => { const r = el.getBoundingClientRect(); return r.top <= y && r.bottom >= y; });
  nav.classList.toggle('on-dark', overDark);
};
new MutationObserver(() => onScroll()).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
addEventListener('scroll', onScroll, { passive: true }); onScroll();

// Highlight the nav link for the section in view
const links = [...document.querySelectorAll('.links a')];
const secs = links.map(a => document.querySelector(a.getAttribute('href')));
function spy() {
  let on = -1;
  secs.forEach((s, i) => { if (s && s.getBoundingClientRect().top < innerHeight * 0.4) on = i; });
  links.forEach((a, i) => a.classList.toggle('is-on', i === on));
}
addEventListener('scroll', spy, { passive: true }); spy();

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Smooth, eased scrolling (same feel as Ashwini's site): the page glides to a soft stop.
// Touch keeps the phone's own momentum. Off for reduced motion.
const lenis = (!still && window.Lenis) ? new window.Lenis({ lerp: 0.09, smoothWheel: true, wheelMultiplier: 0.9, syncTouch: false }) : null;
if (lenis) {
  window.__lenis = lenis;
  const loop = (t) => { lenis.raf(t); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
  // in-page links glide too
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a || a.getAttribute('href').length < 2) return;
    const el = document.querySelector(a.getAttribute('href'));
    if (!el) return;
    e.preventDefault();
    const off = () => -((nav ? nav.getBoundingClientRect().height : 0) + 16);
    const go = (tries) => lenis.scrollTo(el, {
      offset: off(), duration: tries === 0 ? 1.2 : 0.6, easing: (x) => 1 - Math.pow(1 - x, 4),
      // pictures may load while gliding and push the section down, so check where it ended up
      onComplete: () => { if (tries < 3 && Math.abs(el.getBoundingClientRect().top + off()) > 6) go(tries + 1); }
    });
    requestAnimationFrame(() => go(0));
  });
}

// Light / dark switch: remembers the visitor's choice
// Theme: System / Dark / Light picker in the footer. "System" follows the device.
const themeMq = matchMedia('(prefers-color-scheme: dark)');
const getPref = () => { try { const p = localStorage.getItem('theme'); return p === 'dark' || p === 'light' ? p : 'system'; } catch (e) { return 'system'; } };
function applyTheme(pref) {
  const t = pref === 'system' ? (themeMq.matches ? 'dark' : 'light') : pref;
  document.documentElement.setAttribute('data-theme', t);
  document.documentElement.setAttribute('data-theme-pref', pref);
  document.querySelectorAll('.tp-menu [data-pref]').forEach((b) => b.setAttribute('aria-checked', b.dataset.pref === pref ? 'true' : 'false'));
}
applyTheme(getPref());
themeMq.addEventListener('change', () => { if (getPref() === 'system') applyTheme('system'); });
(function themePicker() {
  const wrap = document.querySelector('.theme-pick'); if (!wrap) return;
  const btn = wrap.querySelector('.tp-btn'), menu = wrap.querySelector('.tp-menu');
  const open = (on) => { menu.hidden = !on; btn.setAttribute('aria-expanded', on ? 'true' : 'false'); };
  btn.addEventListener('click', (e) => { e.stopPropagation(); open(menu.hidden); });
  menu.querySelectorAll('[data-pref]').forEach((b) => b.addEventListener('click', (ev) => {
    const p = b.dataset.pref;
    try { if (p === 'system') localStorage.removeItem('theme'); else localStorage.setItem('theme', p); } catch (e) {}
    const before = document.documentElement.getAttribute('data-theme');
    const next = p === 'system' ? (themeMq.matches ? 'dark' : 'light') : p;
    open(false);
    // Circular reveal: the new theme grows out from the option you tapped (like Blinkit's theme switch)
    if (next === before || still || !document.startViewTransition) { applyTheme(p); btn.focus(); return; }
    const r = b.getBoundingClientRect();
    const x = ev.clientX || (r.left + 20), y = ev.clientY || (r.top + r.height / 2);
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    // the wave is part of the transition, so it animates on top of everything (footer included)
    let wave = null;
    const t = document.startViewTransition(() => {
      applyTheme(p);
      wave = document.createElement('div');
      wave.className = 'theme-wave ' + (next === 'dark' ? 'to-dark' : 'to-light');
      wave.style.left = x + 'px'; wave.style.top = y + 'px';
      wave.style.setProperty('--d', (radius * 2) + 'px');
      document.body.appendChild(wave);
    });
    t.finished.finally(() => { if (wave) wave.remove(); });
    t.ready.then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 650, easing: 'cubic-bezier(.4, 0, .2, 1)', pseudoElement: '::view-transition-new(root)' }
      );
    }).catch(() => {});
    t.finished.then(() => btn.focus()).catch(() => {});
  }));
  document.addEventListener('click', (e) => { if (!wrap.contains(e.target)) open(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') open(false); });
})();

// Projects: stack scroll. Each card pins a little below the last; as the next one slides up over it,
// the cards beneath ease back, smaller and darker. The page scrolls normally.
const scs = [...document.querySelectorAll('.sc')];
const pinned = { matches: true };
let scRaf = 0;
function stackFrame() {
  scRaf = 0;
  if (!pinned.matches) { scs.forEach(c => { c.style.transform = ''; c.style.setProperty('--shade', 0); }); return; }
  const tops = scs.map(c => c.getBoundingClientRect().top);
  scs.forEach((c, i) => {
    const pinTop = parseFloat(getComputedStyle(c).top) || 0;
    let depth = 0;
    for (let j = i + 1; j < scs.length; j++) depth += Math.min(Math.max(1 - (tops[j] - pinTop) / c.offsetHeight, 0), 1);
    c.style.transform = depth ? `scale(${1 - depth * 0.045})` : '';
    c.style.setProperty('--shade', Math.min(depth * 0.12, 0.3).toFixed(3));
  });
}
const queueStack = () => { if (!scRaf) scRaf = requestAnimationFrame(stackFrame); };
// Phones: cards keep their full height (nothing cut). Each card scrolls fully into view and only
// pins once its bottom reaches the bottom of the screen; the next card then slides over it.
// Recalculated only when the width changes, so the phone's address bar hiding/showing can't make it jump.
const stackEl = document.querySelector('.stack');
const vhProbe = document.createElement('div');
vhProbe.style.cssText = 'position:fixed;top:0;left:0;width:0;height:100svh;visibility:hidden;pointer-events:none';
document.body.appendChild(vhProbe);
let lastW = 0;
function fitStack(force) {
  if (!stackEl) return;
  if (!force && innerWidth === lastW) return;
  lastW = innerWidth;
  const phone = innerWidth <= 640;
  stackEl.classList.toggle('tall', phone);
  const vh = vhProbe.offsetHeight || innerHeight;
  scs.forEach((c, i) => {
    if (!phone) { c.style.top = ''; return; }
    c.style.top = Math.min(72 + i * 10, vh - c.offsetHeight - 12) + 'px';
  });
  stackFrame();
}
let fitT = 0;
addEventListener('resize', () => { clearTimeout(fitT); fitT = setTimeout(() => fitStack(false), 150); });
addEventListener('load', () => fitStack(true));
// re-measure whenever a card's height changes (fonts or images arriving late on phones)
if (stackEl && 'ResizeObserver' in window) {
  let roT = 0;
  const ro = new ResizeObserver(() => { cancelAnimationFrame(roT); roT = requestAnimationFrame(() => fitStack(true)); });
  scs.forEach(c => ro.observe(c));
  ro.observe(vhProbe);
}
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => fitStack(true));

addEventListener('scroll', queueStack, { passive: true });
addEventListener('resize', queueStack);
fitStack(true);

// It plays through the years on its own; click any year to jump to it.
(function journey() {
  const items = [...document.querySelectorAll('.jn-line li')];
  const panes = [...document.querySelectorAll('.jn-pane')];
  const line = document.querySelector('.jn-line');
  const desc = document.getElementById('jnd');
  const card = document.querySelector('.jn-card');
  let cur = -1, timer = null, hold = false, seen = false;
  function show(i) {
    cur = (i + items.length) % items.length;
    items.forEach((li, k) => { li.classList.toggle('on', k === cur); li.classList.toggle('done', k < cur); });
    panes.forEach((p, k) => p.classList.toggle('on', k === cur));
    const li = items[cur], top = items[0].offsetTop;
    line.style.setProperty('--p', (li.offsetTop - top) + 'px');
    desc.style.opacity = 0;
    setTimeout(() => {
      desc.innerHTML = `<b>${li.querySelector('.y').textContent} · ${li.querySelector('.t').textContent}.</b> ${panes[cur].dataset.d}`;
      desc.style.opacity = 1;
    }, 200);
  }
  const play = () => { clearInterval(timer); if (!still) timer = setInterval(() => { if (!hold && seen) show(cur + 1); }, 4200); };
  items.forEach((li, i) => li.querySelector('button').addEventListener('click', () => { show(i); play(); }));
  card.addEventListener('mouseenter', () => hold = true);
  card.addEventListener('mouseleave', () => hold = false);
  new IntersectionObserver(e => { seen = e[0].isIntersecting; }, { threshold: 0.4 }).observe(card);
  addEventListener('resize', () => show(cur));
  show(0); play();
})();

// Quote deck: focused quote upright, the rest fan out, lean away and dim. Autoplays, loops,
// and steps with drag, arrows, wheel or keys.
const deck = document.querySelector('.deck-stage');
const dks = [...deck.querySelectorAll('.dk')];
const dkDots = [...document.querySelectorAll('.dk-dots i')];
const dkn = document.getElementById('dkn');
let dk = 0, dkTimer = null, dkHold = false;
function dkLayout() {
  const n = dks.length, narrow = innerWidth < 641;
  dks.forEach((c, i) => {
    let o = i - dk; if (o > n / 2) o -= n; if (o < -n / 2) o += n;
    const a = Math.abs(o);
    c.style.transform = `translateX(${o * (narrow ? 82 : 74)}%) translateY(${a * a * 10}px) rotate(${o * 5}deg) scale(${1 - Math.min(a, 3) * 0.08})`;
    c.style.opacity = a > 2.5 ? '0' : String(a ? (a < 1.5 ? 0.3 : 0.12) : 1);
    c.style.filter = a ? `blur(${Math.min(a, 2) * 2.5}px) saturate(${1 - a * 0.25})` : 'none';
    c.style.zIndex = String(10 - a);
    c.setAttribute('aria-hidden', a ? 'true' : 'false');
  });
  dkDots.forEach((d, k) => d.classList.toggle('on', k === dk));
}
const dkGo = i => { dk = (i + dks.length) % dks.length; dkLayout(); };
const dkPlay = () => { clearInterval(dkTimer); if (!still) dkTimer = setInterval(() => { if (!dkHold) dkGo(dk + 1); }, 5000); };
dks.forEach((c, i) => c.addEventListener('click', () => { if (i !== dk) { dkGo(i); dkPlay(); } }));
deck.addEventListener('mouseenter', () => dkHold = true);
deck.addEventListener('mouseleave', () => dkHold = false);
deck.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { dkGo(dk + 1); dkPlay(); } if (e.key === 'ArrowLeft') { dkGo(dk - 1); dkPlay(); } });
let dkX = null;
deck.addEventListener('pointerdown', e => { dkX = e.clientX; deck.classList.add('dragging'); dkHold = true; });
addEventListener('pointerup', e => {
  if (dkX === null) return;
  const dx = e.clientX - dkX; dkX = null; deck.classList.remove('dragging'); dkHold = false;
  if (Math.abs(dx) > 40) { dkGo(dk + (dx < 0 ? 1 : -1)); dkPlay(); }
});
let wheelLock = 0;
deck.addEventListener('wheel', e => {
  if (Math.abs(e.deltaX) < Math.abs(e.deltaY) || Math.abs(e.deltaX) < 20) return;
  e.preventDefault(); const now = Date.now(); if (now - wheelLock < 500) return; wheelLock = now;
  dkGo(dk + (e.deltaX > 0 ? 1 : -1)); dkPlay();
}, { passive: false });
function dkFit() {
  deck.style.setProperty('--dkh', 'auto');
  dks.forEach(c => c.style.height = 'auto');
  const h = Math.max(...dks.map(c => c.scrollHeight));
  dks.forEach(c => c.style.height = '');
  deck.style.setProperty('--dkh', h + 'px');
}
addEventListener('resize', () => { dkFit(); dkLayout(); });
addEventListener('load', dkFit);
dkFit();
dkLayout(); dkPlay();

// Art: arc wave. Her pieces sit on the inside of a slowly turning drum and bow toward you at the edges.
// Drag or scroll to spin; hovering a piece pauses the drum and shows its caption.
(function arcWave() {
  const stage = document.querySelector('.arc-stage');
  const cards = [...stage.querySelectorAll('.ac')];
  const N = cards.length;
  let cw = 230, persp = 1100, R = 760, rot = 0, vel = 0.06, hovered = null, drag = null, visible = false, lastY = scrollY;
  const size = () => {
    const small = innerWidth < 641;
    cw = small ? 150 : 230;
    R = (N * (cw + (small ? 18 : 26))) / (2 * Math.PI);
    stage.style.setProperty('--cw', cw + 'px');
    // Each card gets its own perspective, so iPhone Safari cannot flatten the drum mid-spin.
    persp = small ? 800 : 1100;
  };
  addEventListener('resize', size); size();
  cards.forEach(c => {
    c.addEventListener('pointerenter', () => { hovered = c; c.classList.add('lift'); });
    c.addEventListener('pointerleave', () => { if (hovered === c) hovered = null; c.classList.remove('lift'); });
  });
  stage.addEventListener('pointerdown', e => { drag = { x: e.clientX }; stage.classList.add('dragging'); });
  addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x; drag.x = e.clientX; rot += dx * 0.0035; vel = dx * 0.002; });
  addEventListener('pointerup', () => { drag = null; stage.classList.remove('dragging'); });
  addEventListener('scroll', () => { if (visible) rot += (scrollY - lastY) * 0.0012; lastY = scrollY; }, { passive: true });
  new IntersectionObserver(e => { visible = e[0].isIntersecting; }).observe(stage);
  let last = performance.now();
  (function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (visible) {
      if (!drag) { const target = hovered || still ? 0 : 0.06; vel += (target - vel) * Math.min(1, dt * 2); rot += vel * dt; }
      const k = 0.62;
      cards.forEach((c, i) => {
        let th = (i / N) * Math.PI * 2 + rot;
        th = Math.atan2(Math.sin(th), Math.cos(th));
        const a = Math.abs(th);
        const lift = c === hovered ? -18 : 0;
        c.style.transform = `perspective(${persp}px) translateZ(${R * k}px) rotateY(${th}rad) translateZ(${-R}px) translateY(${lift}px)`;
        c.style.opacity = a > 1.25 ? '0' : String(Math.min(1, (1.25 - a) / 0.35));
        c.style.zIndex = String(100 - Math.round(a * 40));
      });
    }
    requestAnimationFrame(frame);
  })(last);
})();

// About: words light up from grey to ink as you scroll, one paragraph after the other,
// and the little pictures pop in with their words.
(function sayReveal() {
  const boxes = [...document.querySelectorAll('.say-text')];
  if (!boxes.length) return;
  const parts = [];
  boxes.forEach(box => {
    [...box.childNodes].forEach(node => {
      if (node.nodeType === 3) {
        const frag = document.createDocumentFragment();
        node.textContent.split(/(\s+)/).forEach(t => {
          if (!t) return;
          if (/^\s+$/.test(t)) { frag.appendChild(document.createTextNode(t)); return; }
          const sp = document.createElement('span'); sp.className = 'w'; sp.textContent = t; frag.appendChild(sp); parts.push(sp);
        });
        node.replaceWith(frag);
      } else parts.push(node);
    });
  });
  const first = boxes[0], last = boxes[boxes.length - 1];
  const tick = () => {
    const top = first.getBoundingClientRect().top, bottom = last.getBoundingClientRect().bottom;
    const start = innerHeight * 0.85, end = innerHeight * 0.35;
    const p = Math.min(Math.max((start - top) / ((bottom - top) + start - end), 0), 1);
    const n = still ? parts.length : Math.round(p * parts.length * 1.1);
    parts.forEach((el, i) => el.classList.toggle('on', i < n));
  };
  addEventListener('scroll', tick, { passive: true }); addEventListener('resize', tick); tick();
})();


// Soft reveal on scroll
const items = document.querySelectorAll('.head-center, .jn-card, .tools-sec, .deck, .say, .posts, .arc-head, .site-foot');
items.forEach(el => el.classList.add('reveal'));
const io = new IntersectionObserver(entries => {
  entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
}, { rootMargin: '0px 0px -6% 0px' });
items.forEach(el => io.observe(el));

// Tiny WebGL helper: draws a full screen fragment shader into a canvas, only while visible
function shader(canvas, fs, fallback) {
  const gl = canvas && canvas.getContext('webgl', { antialias: false });
  if (!gl) { if (canvas) canvas.style.background = fallback; return; }
  const vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { canvas.style.background = fallback; return; }
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,1,1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const ur = gl.getUniformLocation(pr, 'r'), ut = gl.getUniformLocation(pr, 't');
  let visible = true;
  new IntersectionObserver(e => { visible = e[0].isIntersecting; }).observe(canvas);
  const size = () => { const k = Math.min(devicePixelRatio, 1.5) * 0.6; canvas.width = Math.max(1, canvas.clientWidth * k); canvas.height = Math.max(1, canvas.clientHeight * k); gl.viewport(0, 0, canvas.width, canvas.height); };
  addEventListener('resize', size); size();
  const t0 = performance.now();
  const draw = now => { gl.uniform2f(ur, canvas.width, canvas.height); gl.uniform1f(ut, still ? 12 : (now - t0) / 1000); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  draw(t0);
  (function frame(now) { if (visible && !still) draw(now); requestAnimationFrame(frame); })(t0);
}
const NOISE = `precision mediump float;uniform vec2 r;uniform float t;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p*=2.03;a*=.5;}return v;}`;

// Footer: aurora curtains in mint, teal and sea blue over a night sky
shader(document.querySelector('.aurora'), NOISE + `
void main(){
  vec2 uv=gl_FragCoord.xy/r; float asp=r.x/r.y; float x=uv.x*asp;
  vec3 col=mix(vec3(.015,.025,.03),vec3(.03,.07,.08),uv.y);
  col+=vec3(h(floor(gl_FragCoord.xy*.5)))*step(.997,h(floor(gl_FragCoord.xy*.5)+3.))*.6*uv.y;
  for(int k=0;k<3;k++){
    float fk=float(k);
    float base=.24+fk*.08+.10*sin(x*1.3+t*.18+fk*2.)+.10*(fbm(vec2(x*.9+t*.04+fk*7.,fk))-.5);
    float d=uv.y-base;
    float rays=fbm(vec2(x*9.+t*.12+fk*13.,uv.y*.6-t*.05));
    rays=pow(rays,1.6)*1.8;
    float body=smoothstep(-.035,.0,d)*exp(-max(d,0.)*(3.2+fk));
    float edge=exp(-abs(d)*42.)*.9;
    vec3 mint=vec3(.45,1.,.82); vec3 teal=vec3(.16,.78,.68); vec3 sea=vec3(.2,.55,.75);
    vec3 c=mix(mix(mint,teal,fk*.5),sea,smoothstep(.0,.35,d));
    col+=c*(body*rays*.55+edge*rays*.5)*(1.-fk*.25)*.7*(1.-.5*smoothstep(.42,.72,uv.y));
  }
  float hill=.09+.04*sin(x*2.1+1.)+.03*sin(x*5.3)+.02*fbm(vec2(x*4.,0.));
  col=mix(col,vec3(.01,.02,.022),smoothstep(hill+.004,hill-.004,uv.y));
  col+=(h(gl_FragCoord.xy+t)-.5)*.02;
  gl_FragColor=vec4(col,1.);
}`, 'radial-gradient(120% 80% at 50% 70%, #2fbfa0, #0d2a28 55%, #05090a)');



// Footer: slow teal glow rising from the bottom of the contact section
shader(document.querySelector('.sunset'), NOISE + `
void main(){vec2 uv=gl_FragCoord.xy/r;float y=uv.y;
  float w=n(vec2(uv.x*2.+t*.03,y*3.-t*.02))*.5+n(vec2(uv.x*5.-t*.05,y*6.))*.25;
  vec3 paper=vec3(.043,.051,.055);vec3 deep=vec3(.05,.2,.19);vec3 teal=vec3(.1,.42,.37);vec3 glow=vec3(.3,.78,.66);
  float g=smoothstep(1.,.0,y+w*.18);
  vec3 col=mix(paper,deep,smoothstep(.25,1.,g)*.95);col=mix(col,teal,smoothstep(.65,1.,g)*.6);
  float d=distance(uv*vec2(r.x/r.y,1.),vec2(.5*r.x/r.y,.12));col=mix(col,glow,smoothstep(.5,.0,d)*.35);
  col+=(h(gl_FragCoord.xy+t)-.5)*.02;
  gl_FragColor=vec4(col,1.);}`, 'linear-gradient(#0b0d0e 45%, #134a43)');

// Hamburger: opens a full-screen menu on iPad and phone
(function menu() {
  const navEl = document.querySelector('.nav'), btn = document.querySelector('.menu-btn'), panel = document.getElementById('mpanel');
  if (!btn || !panel) return;
  const set = (open) => {
    navEl.classList.toggle('open', open);
    panel.classList.toggle('open', open);
    panel.setAttribute('aria-hidden', open ? 'false' : 'true');
    document.documentElement.classList.toggle('menu-lock', open);
    if (lenis) { open ? lenis.stop() : lenis.start(); }
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };
  btn.addEventListener('click', () => set(!panel.classList.contains('open')));
  panel.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => set(false)));
  addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false); });
  matchMedia('(min-width: 1025px)').addEventListener('change', (m) => { if (m.matches) set(false); });
})();


// Menu: the page you are on stays bright, the rest are grey
(function menuSpy() {
  const mlinks = [...document.querySelectorAll('.mp-links a')];
  const msecs = mlinks.map((a) => document.querySelector(a.getAttribute('href')));
  const run = () => {
    let on = -1, best = -Infinity;
    msecs.forEach((s, i) => { if (!s) return; const t = s.getBoundingClientRect().top; if (t < innerHeight * 0.4 && t > best) { best = t; on = i; } });
    mlinks.forEach((a, i) => a.classList.toggle('is-on', i === on));
  };
  addEventListener('scroll', run, { passive: true });
  document.querySelector('.menu-btn')?.addEventListener('click', run);
  run();
})();

// Tap the email to copy it, with a small toast
(function copyMail() {
  let tm = 0;
  const show = (msg) => {
    const toast = document.querySelector('.toast');
    if (!toast) return;
    toast.textContent = msg; toast.classList.add('on');
    clearTimeout(tm); tm = setTimeout(() => toast.classList.remove('on'), 2200);
  };
  document.querySelectorAll('.copy-mail').forEach((a) => a.addEventListener('click', async (e) => {
    e.preventDefault(); e.stopImmediatePropagation();
    const mail = a.dataset.mail || a.textContent.trim();
    show('Email copied');
    try { await navigator.clipboard.writeText(mail); }
    catch (err) {
      const t = document.createElement('textarea'); t.value = mail; t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch (x) {} t.remove();
    }
  }, true));
})();

// Numbers on the landing and project cards count up from 0 when they come into view
(function counters() {
  if (still) return;
  document.querySelectorAll('.hero-stats b, .pj-stat b').forEach((b) => {
    const m = b.textContent.trim().match(/^([^\d]*)([\d.]+)(.*)$/);
    if (!m || parseFloat(m[2]) === 0) return;
    const pre = m[1], end = parseFloat(m[2]), dec = (m[2].split('.')[1] || '').length, tail = m[3];
    const fmt = (v) => pre + v.toFixed(dec) + tail;
    b.textContent = fmt(0);
    const io = new IntersectionObserver((es) => {
      if (!es[0].isIntersecting) return;
      io.disconnect();
      const t0 = performance.now(), dur = 1600;
      const tick = (t) => {
        const p = Math.min((t - t0) / dur, 1), e = 1 - Math.pow(1 - p, 3);
        b.textContent = fmt(end * e);
        if (p < 1) requestAnimationFrame(tick); else b.textContent = fmt(end);
      };
      requestAnimationFrame(tick);
    }, { threshold: 0.6 });
    io.observe(b);
  });
})();

// Back to top: shows once you are past the landing, glides back up
(function toTop() {
  const b = document.querySelector('.to-top');
  if (!b) return;
  const band = document.querySelector('.dark-band');
  const check = () => b.classList.toggle('on', scrollY > (band ? band.offsetHeight : innerHeight));
  addEventListener('scroll', check, { passive: true }); check();
  b.addEventListener('click', () => {
    if (lenis) lenis.scrollTo(0, { duration: 1.4, easing: (x) => 1 - Math.pow(1 - x, 4) });
    else scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' });
  });
})();

// Proud moments: the picture on the left follows the highlighted achievement.
// Cycles on its own while in view; hover or tap picks one (and pauses the cycle).
(function winsMedia() {
  const list = document.querySelector('.wins-list ol');
  const panes = [...document.querySelectorAll('.w-pane')];
  if (!list || !panes.length) return;
  const rows = [...list.children];
  let cur = 0, timer = 0, hold = false, seen = false;
  const set = (i) => {
    cur = (i + rows.length) % rows.length;
    rows.forEach((r, k) => r.classList.toggle('on', k === cur));
    panes.forEach((p, k) => p.classList.toggle('on', k === cur));
  };
  const play = () => { clearInterval(timer); if (!still) timer = setInterval(() => { if (!hold && seen) set(cur + 1); }, 3500); };
  const narrow = () => true; // expandable tabs at every size
  rows.forEach((r, i) => {
    r.setAttribute('tabindex', '0');
    r.addEventListener('mouseenter', () => { if (!narrow()) { hold = true; set(i); } });
    const toggle = () => {
      if (narrow()) {
        const open = !r.classList.contains('open');
        rows.forEach((x) => { x.classList.remove('open'); x.setAttribute('aria-expanded', 'false'); });
        if (open) { r.classList.add('open'); r.setAttribute('aria-expanded', 'true'); set(i); }
      } else { set(i); play(); }
    };
    r.addEventListener('click', toggle);
    r.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
  });
  rows[0].classList.add('open'); rows[0].setAttribute('aria-expanded', 'true');
  list.addEventListener('mouseleave', () => { hold = false; play(); });
  set(0);
})();


// Back to top always stays above the footer divider (never sits on the line or the theme icon)
(function liftTop() {
  const b = document.querySelector('.to-top'), row = document.querySelector('.sf-bottom');
  if (!b || !row) return;
  let raf = 0;
  const place = () => {
    raf = 0;
    const gap = parseFloat(getComputedStyle(b).bottom) || 24;
    const divider = row.getBoundingClientRect().top;
    let lift = Math.max(0, (innerHeight - gap) - (divider - 16));
    // desktop: once the footer is in view, line the button up with the Connect icons
    const icons = document.querySelector('.sf-icons');
    if (icons && innerWidth > 960) {
      const ir = icons.getBoundingClientRect();
      const centre = ir.top + ir.height / 2;
      const restCentre = innerHeight - gap - b.offsetHeight / 2;
      lift = Math.max(0, restCentre - centre);
    }
    b.style.setProperty('--lift', lift + 'px');
  };
  const q = () => { if (!raf) raf = requestAnimationFrame(place); };
  addEventListener('scroll', q, { passive: true }); addEventListener('resize', q); place();
})();
