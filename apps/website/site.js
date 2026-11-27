// Moved out of the page so the Content-Security-Policy can forbid inline scripts.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const mouse = { x: innerWidth / 2, y: innerHeight * 0.35, active: false };
  addEventListener('pointermove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.active = true; }, { passive: true });
  document.addEventListener('pointerleave', () => { mouse.active = false; });

  /* ---------- custom cursor + orb ---------- */
  const dot = document.querySelector('.cursor-dot');
  const ring = document.querySelector('.cursor-ring');
  const orb = document.querySelector('.orb');
  if (finePointer && !reduce) document.body.classList.add('has-cursor');
  let rx = mouse.x, ry = mouse.y, ox = mouse.x, oy = mouse.y;
  document.querySelectorAll('a, button, .card').forEach((el) => {
    el.addEventListener('pointerenter', () => ring.classList.add('big'));
    el.addEventListener('pointerleave', () => ring.classList.remove('big'));
  });

  /* ---------- headline split + heat ---------- */
  const chars = [];
  document.querySelectorAll('[data-split]').forEach((line) => {
    const words = line.textContent.split(' ');
    line.textContent = '';
    words.forEach((w, wi) => {
      const ws = document.createElement('span');
      ws.className = 'w';
      ws.setAttribute('aria-hidden', 'true');
      for (const c of w) {
        const s = document.createElement('span');
        s.className = 'ch';
        s.textContent = c;
        s.style.setProperty('--i', chars.length);
        ws.appendChild(s);
        chars.push(s);
      }
      line.appendChild(ws);
      if (wi < words.length - 1) line.appendChild(document.createTextNode(' '));
    });
  });
  if (!reduce) {
    requestAnimationFrame(() => chars.forEach((c) => c.classList.add('wave')));
    setTimeout(() => chars.forEach((c) => c.classList.remove('wave')), 2200);
  }

  /* ---------- word field (canvas) ---------- */
  const canvas = document.getElementById('field');
  const ctx = canvas.getContext('2d');
  const WORDS = ['make it nice', 'pls', 'asap', 'fix this', 'dont use bootstrap', 'idk', 'like apple', 'but better', 'explain simply',
    'TypeError', 'for my bakery', 'firm but polite', 'banao', 'load fast', '???', 'write an email', 'kuch accha', 'short pls',
    'with react', 'no jargon', 'my landlord', 'top 5', 'in hindi', 'make it pop', 'urgent', 'v2', 'remove the bug', 'similar to'];
  let W = 0, H = 0, dpr = 1, parts = [];
  function sizeCanvas() {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = r.width; H = r.height;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.round(Math.min(70, Math.max(26, (W * H) / 26000)));
    parts = Array.from({ length: count }, (_, i) => {
      const z = Math.random();
      const x = Math.random() * W, y = Math.random() * H;
      return { t: WORDS[i % WORDS.length], x, y, hx: x, hy: y, vx: 0, vy: 0, z, size: 11 + z * 13, drift: Math.random() * Math.PI * 2, heat: 0 };
    });
  }
  sizeCanvas();
  addEventListener('resize', sizeCanvas);

  function drawField(time) {
    ctx.clearRect(0, 0, W, H);
    const r = canvas.getBoundingClientRect();
    const mx = mouse.x - r.left, my = mouse.y - r.top;
    const inside = mouse.active && my > -50 && my < H + 50;
    const R = 170;
    for (const p of parts) {
      // drift home slowly
      p.drift += 0.004 + p.z * 0.004;
      const hx = p.hx + Math.cos(p.drift) * 18, hy = p.hy + Math.sin(p.drift * 1.3) * 12;
      p.vx += (hx - p.x) * 0.012; p.vy += (hy - p.y) * 0.012;
      // cursor repulsion
      let near = 0;
      if (inside) {
        const dx = p.x - mx, dy = p.y - my, d = Math.hypot(dx, dy) || 1;
        if (d < R) { near = 1 - d / R; const f = near * near * (2.2 + p.z * 2.4); p.vx += (dx / d) * f; p.vy += (dy / d) * f; }
      }
      p.vx *= 0.86; p.vy *= 0.86;
      p.x += p.vx; p.y += p.vy;
      p.heat += (near - p.heat) * 0.12;
      const a = 0.12 + p.z * 0.25 + p.heat * 0.6;
      ctx.font = `${400 + Math.round(p.heat * 400)} ${p.size}px "Instrument Sans", system-ui, sans-serif`;
      ctx.fillStyle = p.heat > 0.05 ? `rgba(255, 154, 77, ${Math.min(1, a)})` : `rgba(239, 237, 242, ${a})`;
      ctx.fillText(p.t, p.x, p.y);
      // constellation lines to the cursor
      if (inside && p.heat > 0.08) {
        ctx.strokeStyle = `rgba(239, 237, 242, ${p.heat * 0.25})`;
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(p.x + 4, p.y - p.size * 0.35); ctx.stroke();
      }
    }
  }

  /* ---------- magnetic buttons ---------- */
  const magnets = [...document.querySelectorAll('.magnetic')];
  function magnet() {
    for (const b of magnets) {
      const r = b.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const dx = mouse.x - cx, dy = mouse.y - cy, d = Math.hypot(dx, dy);
      const reach = Math.max(r.width, 120);
      const k = mouse.active && d < reach ? (1 - d / reach) : 0;
      b.style.transform = `translate(${dx * k * 0.35}px, ${dy * k * 0.35}px)`;
      b.firstElementChild.style.transform = `translate(${dx * k * 0.15}px, ${dy * k * 0.15}px)`;
    }
  }

  /* ---------- headline heat ---------- */
  function heatLetters() {
    for (const c of chars) {
      const r = c.getBoundingClientRect();
      const d = Math.hypot(mouse.x - (r.left + r.width / 2), mouse.y - (r.top + r.height / 2));
      const p = mouse.active ? Math.max(0, 1 - d / 190) : 0;
      const prev = +c.style.getPropertyValue('--p') || 0;
      const next = prev + (p * p - prev) * 0.25;
      if (Math.abs(next - prev) > 0.002) c.style.setProperty('--p', next.toFixed(3));
    }
  }

  /* ---------- main loop ---------- */
  function loop(t) {
    rx += (mouse.x - rx) * 0.18; ry += (mouse.y - ry) * 0.18;
    ox += (mouse.x - ox) * 0.05; oy += (mouse.y - oy) * 0.05;
    dot.style.transform = `translate(${mouse.x}px, ${mouse.y}px)`;
    ring.style.transform = `translate(${rx}px, ${ry}px)`;
    orb.style.transform = `translate(${ox}px, ${oy}px)`;
    const heroVisible = canvas.getBoundingClientRect().bottom > 0;
    if (heroVisible) { drawField(t); if (finePointer) heatLetters(); }
    if (finePointer) magnet();
    marqueeStep();
    requestAnimationFrame(loop);
  }

  /* ---------- marquee driven by scroll velocity ---------- */
  const track = document.getElementById('track');
  const LINES = ['make me a landing page for my <em>bakery</em>', 'write an email to my <em>landlord</em>', 'fix this <em>TypeError</em>',
    'explain kubernetes to a <em>beginner</em>', 'ek simple <em>expense tracker</em> banao', 'compare 3 budget <em>laptops</em>'];
  track.innerHTML = [...LINES, ...LINES].map((l) => `<span>${l}</span>`).join('');
  let mqX = 0, lastY = scrollY, vel = 0, dir = 1;
  function marqueeStep() {
    const dy = scrollY - lastY; lastY = scrollY;
    if (Math.abs(dy) > 0.5) dir = dy > 0 ? 1 : -1;
    vel += (Math.min(Math.abs(dy), 60) - vel) * 0.1;
    mqX -= (0.6 + vel * 0.5) * dir;
    const half = track.scrollWidth / 2;
    if (mqX <= -half) mqX += half;
    if (mqX > 0) mqX -= half;
    track.style.transform = `translateX(${mqX}px)`;
  }

  if (reduce) { drawField(0); } else { requestAnimationFrame(loop); }

  /* ---------- live demo ---------- */
  const EXAMPLES = [
    { rough: 'make me a landing page for my bakery, should look nice and load fast. dont use bootstrap', target: 'Claude',
      out: `You are a senior front-end engineer. Build a landing page for my bakery.

<context>
A bakery's website. It should look inviting and load fast.
</context>

<requirements>
- Keep assets lean so the page loads fast.
- Do not use Bootstrap.
- Tech: [framework and version]
</requirements>

<output_format>
Complete files with names, then how to run them.
</output_format>`, meta: ['intent coding', 'kept 8/8 details', 'XML'] },
    { rough: 'write an email to my landlord about the broken heater, firm but polite', target: 'ChatGPT',
      out: `## Role
You write clear, firm-but-polite emails.

## Goal
Email my landlord about the broken heater and ask when it will be fixed.

## Details
- Tone: firm but polite
- Broken since: [date]

## Output format
A subject line and an email under 150 words.`, meta: ['intent email', 'kept 6/6 details', 'Markdown'] },
    { rough: 'fix this TypeError in my react app', target: 'Cursor',
      out: `## Goal
Fix the TypeError in my React app.

## Current behaviour
[paste the exact error and the component]

## Expected
The component renders without errors.

## Deliverable
A minimal diff and one line on the root cause.

## Acceptance
No console errors; existing tests still pass.`, meta: ['intent debugging', 'kept 4/4 details', 'coding brief'] },
  ];
  const roughEl = document.getElementById('rough');
  const outEl = document.getElementById('out');
  const metaEl = document.getElementById('meta');
  const shimmer = document.getElementById('shimmer');
  const arrow = document.getElementById('arrow');
  const chips = [...document.querySelectorAll('.chip')];
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const paint = (line) => {
    let h = esc(line);
    if (/^## /.test(line)) return `<span class="hd">${h}</span>`;
    h = h.replace(/&lt;\/?[a-z_]+&gt;/g, (m) => `<span class="tag">${m}</span>`);
    h = h.replace(/\[[^\]]+\]/g, (m) => `<span class="ph">${m}</span>`);
    return h;
  };
  function renderOut(ex, animate) {
    outEl.innerHTML = ex.out.split('\n').map((l, i) => `<span class="ln" style="animation-delay:${animate ? i * 45 : 0}ms${animate ? '' : ';animation:none'}">${paint(l) || ' '}</span>`).join('');
    metaEl.innerHTML = ex.meta.map((m, i) => (i === 1 ? `<span>✓ <b>${m}</b></span>` : `<span>${m}</span>`)).join('');
  }
  let current = 0, timer = 0, busy = false, userPicked = false;
  renderOut(EXAMPLES[0], false);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  async function show(i) {
    if (busy) return;
    busy = true; current = i;
    chips.forEach((c, k) => c.setAttribute('aria-pressed', String(k === i)));
    const ex = EXAMPLES[i];
    if (reduce) { roughEl.textContent = ex.rough; renderOut(ex, false); busy = false; return; }
    roughEl.innerHTML = '<span class="caret"></span>';
    outEl.innerHTML = ''; metaEl.innerHTML = '';
    let typed = '';
    for (const ch of ex.rough) {
      typed += ch;
      roughEl.innerHTML = esc(typed) + '<span class="caret"></span>';
      await sleep(ch === ' ' ? 18 : 26 + Math.random() * 30);
    }
    arrow.classList.add('hot');
    shimmer.classList.remove('go'); void shimmer.offsetWidth; shimmer.classList.add('go');
    await sleep(650);
    arrow.classList.remove('hot');
    roughEl.textContent = ex.rough;
    renderOut(ex, true);
    busy = false;
  }
  function schedule() { clearTimeout(timer); if (!userPicked && !reduce) timer = setTimeout(() => show((current + 1) % EXAMPLES.length).then(schedule), 6500); }
  chips.forEach((c) => c.addEventListener('click', () => { userPicked = true; clearTimeout(timer); show(+c.dataset.ex); }));
  schedule();

  /* ---------- in-browser story: type → forge → read → send ---------- */
  const composer = document.getElementById('composer');
  const ctext = document.getElementById('ctext');
  const pill = document.getElementById('pill');
  const toast = document.getElementById('toast');
  const howto = [...document.querySelectorAll('#howto li')];
  const ROUGH = 'write an email to my landlord about the broken heater, firm but polite';
  const FORGED = `Write an email to my landlord about the broken heater.

<context>
The heater in my flat is broken. [date it stopped working]
</context>

<requirements>
- Tone: firm but polite.
- Ask when it will be repaired.
</requirements>

<output_format>
A subject line, then an email under 150 words.
</output_format>`;
  const setStep = (n) => howto.forEach((li, i) => li.classList.toggle('on', i === n));
  const glyph = () => GLYPH_SET[(Math.random() * GLYPH_SET.length) | 0];
  const GLYPH_SET = '<>/{}[]#*_=+abcdefghijklmnopqrstuvwxyz';
  async function story() {
    for (;;) {
      setStep(1); toast.innerHTML = ''; ctext.className = 'txt'; composer.classList.remove('glow'); pill.classList.remove('show', 'press');
      let typed = '';
      ctext.textContent = '';
      for (const ch of ROUGH) { typed += ch; ctext.textContent = typed; await sleep(ch === ' ' ? 20 : 34 + Math.random() * 36); }
      await sleep(350);
      pill.classList.add('show');
      await sleep(900);
      setStep(2); pill.classList.add('press'); composer.classList.add('glow');
      await sleep(180); pill.classList.remove('press');
      ctext.className = 'txt code';
      // scramble into the forged prompt
      const frames = 22;
      for (let f = 0; f <= frames; f++) {
        const k = f / frames, cut = Math.floor(FORGED.length * k);
        ctext.textContent = FORGED.slice(0, cut) + FORGED.slice(cut, cut + 40).replace(/[^\n ]/g, glyph);
        await sleep(38);
      }
      ctext.innerHTML = esc(FORGED).replace(/&lt;\/?[a-z_]+&gt;/g, (m) => `<span class="tag">${m}</span>`).replace(/\[[^\]]+\]/g, (m) => `<span class="ph">${m}</span>`);
      pill.classList.remove('show');
      toast.innerHTML = '<span>Rewritten for <b>Claude</b> · on this computer</span><span>✓ <b>6/6 details kept</b></span><span>Undo</span>';
      setStep(3);
      await sleep(5200);
    }
  }
  if (reduce) {
    ctext.className = 'txt code';
    ctext.innerHTML = esc(FORGED).replace(/&lt;\/?[a-z_]+&gt;/g, (m) => `<span class="tag">${m}</span>`);
    toast.innerHTML = '<span>Rewritten for <b>Claude</b> · on this computer</span>';
  } else if ('IntersectionObserver' in window) {
    let started = false;
    new IntersectionObserver((en, obs) => { if (!started && en[0].isIntersecting) { started = true; obs.disconnect(); story(); } }, { threshold: 0.3 }).observe(composer);
  }

  /* ---------- scroll pipeline ---------- */
  const pipe = document.getElementById('how');
  const steps = [...document.querySelectorAll('.step')];
  const toks = [...document.querySelectorAll('#sentence .tok')];
  const fill = document.querySelector('.steps');
  const rStatus = document.getElementById('r-status');
  const STATUS = ['cleaning up the text', 'target: Claude', 'intent: coding', 'goal, quality, constraint found', 'rewriting with qwen2.5:7b', 'all 8 details kept ✓'];
  function onScroll() {
    const r = pipe.getBoundingClientRect();
    const span = r.height - innerHeight;
    const prog = span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 1;
    const idx = Math.min(steps.length - 1, Math.floor(prog * steps.length));
    fill.style.setProperty('--prog', (idx / (steps.length - 1)).toFixed(3));
    steps.forEach((s, i) => s.classList.toggle('on', i <= idx));
    toks.forEach((t) => {
      const k = t.dataset.kind;
      t.classList.toggle('on', (k === 'noise' && idx >= 0 && prog > 0.02) || (idx >= 3 && k !== 'noise'));
    });
    rStatus.textContent = STATUS[idx];
  }
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- tilt cards ---------- */
  if (finePointer && !reduce) {
    document.querySelectorAll('.card').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        card.classList.add('live');
        card.style.setProperty('--ry', `${(px - 0.5) * 16}deg`);
        card.style.setProperty('--rx', `${(0.5 - py) * 14}deg`);
        card.style.setProperty('--mx', `${px * 100}%`);
        card.style.setProperty('--my', `${py * 100}%`);
      });
      card.addEventListener('pointerleave', () => {
        card.classList.remove('live');
        card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg');
      });
    });
  }

  /* ---------- count-up stats (final values are in the HTML at rest) ---------- */
  if (!reduce && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      for (const en of entries) {
        if (!en.isIntersecting) continue;
        io.unobserve(en.target);
        const el = en.target, end = +el.dataset.count, small = el.querySelector('small').outerHTML;
        if (!end) continue;
        const t0 = performance.now();
        const tick = (t) => {
          const k = Math.min(1, (t - t0) / 1100), v = Math.round(end * (1 - Math.pow(1 - k, 3)));
          el.innerHTML = v + small;
          if (k < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }
    }, { threshold: 0.6 });
    document.querySelectorAll('[data-count]').forEach((el) => io.observe(el));
  }

  /* ---------- nav scramble ---------- */
  const GLYPHS = '<>/{}[]#*_=+';
  document.querySelectorAll('[data-scramble]').forEach((a) => {
    const text = a.textContent;
    a.addEventListener('pointerenter', () => {
      if (reduce) return;
      let f = 0;
      const id = setInterval(() => {
        a.textContent = text.split('').map((c, i) => (i < f / 2 || c === ' ' ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0])).join('');
        if (++f > text.length * 2) { clearInterval(id); a.textContent = text; }
      }, 22);
    });
  });

  /* ---------- copy ---------- */
  const copyBtn = document.getElementById('copy');
  copyBtn.addEventListener('click', () => {
    const text = document.getElementById('cmd').textContent;
    const done = () => { copyBtn.textContent = 'Copied'; setTimeout(() => (copyBtn.textContent = 'Copy'), 1600); };
    const fallback = () => { const range = document.createRange(); range.selectNodeContents(document.getElementById('cmd')); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(range); copyBtn.textContent = 'Press ⌘C'; };
    try { navigator.clipboard.writeText(text).then(done, fallback); } catch { fallback(); }
  });
})();
