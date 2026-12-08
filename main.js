/* ═══════════════════════════════════════════════════
   SHARED SCRIPT — used by every page
   Mobile menu, WORKS dropdown, scroll reveal and the
   pixel particle background. Loaded with `defer`.
   ═══════════════════════════════════════════════════ */
(() => {
  const root = document.documentElement;
  const nav = document.querySelector('nav');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Lets iOS Safari apply :active styles, so taps get visual feedback.
  document.addEventListener('touchstart', () => {}, { passive: true });

  /* ── Fixed-header height ──────────────────────────
     CSS uses --nav-h to keep page titles and anchor jumps
     (#about, #contact) clear of the fixed nav. Measure the
     real height so it stays exact at every screen size. */
  if (nav) {
    const setNavH = () => root.style.setProperty('--nav-h', nav.offsetHeight + 'px');
    setNavH();
    if ('ResizeObserver' in window) new ResizeObserver(setNavH).observe(nav);
    else window.addEventListener('resize', setNavH);
  }

  /* ── Mobile menu + WORKS dropdown ───────────────── */
  const toggle = document.querySelector('.nav-toggle');
  const menu = document.getElementById('nav-menu');
  const dropdownBtn = document.querySelector('.dropdown-btn');
  const dropdownContent = document.querySelector('.dropdown-content');

  function setDropdown(open) {
    if (!dropdownBtn || !dropdownContent) return;
    dropdownContent.classList.toggle('show', open);
    dropdownBtn.setAttribute('aria-expanded', String(open));
  }

  function setMenu(open) {
    if (!nav || !toggle) return;
    nav.classList.toggle('menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    if (!open) setDropdown(false);
  }

  if (toggle) {
    toggle.addEventListener('click', () => setMenu(!nav.classList.contains('menu-open')));
  }

  if (dropdownBtn && dropdownContent) {
    dropdownBtn.addEventListener('click', (e) => {
      e.preventDefault();
      setDropdown(!dropdownContent.classList.contains('show'));
    });
  }

  // Following any real link inside the menu closes it — including
  // same-page anchors like #about, where the page doesn't reload.
  if (menu) {
    menu.addEventListener('click', (e) => {
      if (e.target.closest('a')) setMenu(false);
    });
  }

  // Tap / click outside closes whatever is open.
  document.addEventListener('click', (e) => {
    if (dropdownBtn && !dropdownBtn.contains(e.target) && !dropdownContent.contains(e.target)) {
      setDropdown(false);
    }
    if (nav && !nav.contains(e.target)) setMenu(false);
  });

  // Escape closes the dropdown first, then the menu.
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (dropdownContent && dropdownContent.classList.contains('show')) {
      setDropdown(false);
      dropdownBtn.focus();
    } else if (nav && nav.classList.contains('menu-open')) {
      setMenu(false);
      toggle.focus();
    }
  });

  // Rotating a tablet / resizing past the mobile breakpoint resets the menu.
  const mobileQuery = window.matchMedia('(max-width: 768px)');
  const onBreakpoint = () => { if (!mobileQuery.matches) setMenu(false); };
  if (mobileQuery.addEventListener) mobileQuery.addEventListener('change', onBreakpoint);
  else if (mobileQuery.addListener) mobileQuery.addListener(onBreakpoint);

  /* ── Scroll reveal ──────────────────────────────── */
  const reveals = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) {
    reveals.forEach((el) => el.classList.add('visible'));
  } else {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((e, i) => {
          if (e.isIntersecting) {
            setTimeout(() => e.target.classList.add('visible'), i * 80);
            observer.unobserve(e.target);
          }
        });
      },
      { threshold: 0.15 }
    );
    reveals.forEach((el) => observer.observe(el));
  }

  /* ── Click-to-load trailers ─────────────────────── *
     Project pages show the YouTube thumbnail and only swap in the real
     player when someone presses play, so the page doesn't download the
     player's scripts up front. Without JS the thumbnail just links to
     the video on YouTube. */
  function playTrailer(facade) {
    if (!facade || !facade.isConnected) return;
    const iframe = document.createElement('iframe');
    iframe.src = 'https://www.youtube-nocookie.com/embed/' +
      encodeURIComponent(facade.dataset.yt) + '?autoplay=1&rel=0';
    iframe.title = facade.dataset.title || 'Video';
    iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen';
    iframe.allowFullscreen = true;
    iframe.thumbFacade = facade; // lets the Featured tabs put the thumbnail back
    facade.replaceWith(iframe);
    iframe.focus({ preventScroll: true });
  }

  document.querySelectorAll('.video-facade[data-yt]').forEach((facade) => {
    facade.addEventListener('click', (e) => {
      e.preventDefault();
      playTrailer(facade);
    });
  });

  // "► PLAY TRAILER" buttons scroll down to the trailer and start it.
  document.querySelectorAll('[data-play]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      const target = document.getElementById(btn.dataset.play);
      const facade = target && target.querySelector('.video-facade[data-yt]');
      if (!facade) return; // already playing: the plain #anchor jump is enough
      e.preventDefault();
      target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
      playTrailer(facade);
    });
  });

  /* ── Home page: Featured project tabs ──────────── *
     ASTRA-LENS / WHERE TIDES SLEEP switch the featured panel. Follows
     the ARIA tabs pattern: arrow keys, Home and End move between tabs.
     The small arrow button next to them shows the next project.
     A trailer playing in a panel that gets hidden is stopped by
     putting its thumbnail back. */
  const tabs = Array.from(document.querySelectorAll('.feat-tab[role="tab"]'));

  function selectTab(tab, focus) {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      const panel = document.getElementById(t.getAttribute('aria-controls'));
      if (!panel) return;
      panel.hidden = !on;
      if (!on) {
        panel.querySelectorAll('iframe').forEach((f) => {
          if (f.thumbFacade) f.replaceWith(f.thumbFacade);
          else f.remove();
        });
      }
    });
    if (focus) tab.focus();
  }

  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => selectTab(tab));
    tab.addEventListener('keydown', (e) => {
      let next = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = tabs[(i + 1) % tabs.length];
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = tabs[(i - 1 + tabs.length) % tabs.length];
      else if (e.key === 'Home') next = tabs[0];
      else if (e.key === 'End') next = tabs[tabs.length - 1];
      if (!next) return;
      e.preventDefault();
      selectTab(next, true);
    });
  });

  const featNext = document.querySelector('.feat-next');
  if (featNext && tabs.length) {
    featNext.addEventListener('click', () => {
      const current = tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true');
      selectTab(tabs[(current + 1) % tabs.length]);
    });
  }

  /* ── Pixel particle background ──────────────────── */
  const canvas = document.getElementById('particle-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const COLORS = ['#00E5C8', '#A259FF', '#C8A97A', '#00E5C8', '#00E5C8'];
  // fewer particles on small screens = better battery / performance
  const PARTICLE_COUNT = window.innerWidth < 768 ? 40 : 80;
  const particles = [];

  const randomBetween = (a, b) => a + Math.random() * (b - a);

  function createParticle() {
    return {
      x: randomBetween(0, canvas.width),
      y: randomBetween(0, canvas.height),
      size: Math.random() < 0.5 ? 1 : 2,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      vx: randomBetween(-0.25, 0.25),
      vy: randomBetween(-0.4, -0.1),
      alpha: randomBetween(0.1, 0.7),
      alphaDir: Math.random() < 0.5 ? 0.004 : -0.004,
      alphaMin: 0.05,
      alphaMax: randomBetween(0.4, 0.8),
    };
  }

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach((p) => {
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    });
    ctx.globalAlpha = 1;
  }

  // Only reallocate the canvas when the size really changed — mobile
  // browsers fire resize constantly while the address bar slides.
  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (canvas.width === w && canvas.height === h) return;
    canvas.width = w;
    canvas.height = h;
    if (reduceMotion) draw();
  }
  window.addEventListener('resize', resize, { passive: true });
  resize();

  for (let i = 0; i < PARTICLE_COUNT; i++) particles.push(createParticle());

  function tick() {
    particles.forEach((p, i) => {
      p.x += p.vx; p.y += p.vy; p.alpha += p.alphaDir;
      if (p.alpha >= p.alphaMax) p.alphaDir = -Math.abs(p.alphaDir);
      if (p.alpha <= p.alphaMin) p.alphaDir = Math.abs(p.alphaDir);
      if (p.y < -4 || p.x < -4 || p.x > canvas.width + 4) {
        particles[i] = createParticle();
        particles[i].y = canvas.height + 4;
      }
    });
    draw();
    requestAnimationFrame(tick);
  }

  // respect reduced-motion: draw the particles once, but don't animate them
  if (reduceMotion) draw();
  else requestAnimationFrame(tick);
})();
