/* Suyog Raghav portfolio: vanilla JS */
(() => {
  'use strict';
  document.documentElement.classList.add('js');
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Footer year */
  $('#year').textContent = new Date().getFullYear();

  /* Mobile menu */
  const burger = $('#burger'), menu = $('#menu');
  const nav = $('#nav');
  const setMenu = open => {
    menu.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };
  burger.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
  $('.logo').addEventListener('click', () => setMenu(false));
  $$('a', menu).forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('pointerdown', e => {
    if (menu.classList.contains('open') && !nav.contains(e.target)) setMenu(false);
  });
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && menu.classList.contains('open')) {
      setMenu(false);
      burger.focus();
    }
  });
  addEventListener('resize', () => { if (innerWidth > 860) setMenu(false); });

  /* Reading progress, back-to-top, and interactive scroll-driven projects */
  const progress = $('#reading-progress');
  const backToTop = $('.back-to-top');
  const projectPanels = $$('.project-panel');
  const railLinks = $$('.project-rail__link');
  const railCurrent = $('#project-current');
  const railFill = $('#project-rail-fill');

  let lastProgress = -1;
  let activeProjectIdx = -1;
  let rafId = 0;

  const updateProjectScroll = () => {
    if (!projectPanels.length) return;
    const vh = innerHeight || 1;
    const center = vh * 0.5;
    let bestIdx = 0;
    let bestDist = Infinity;

    projectPanels.forEach((panel, idx) => {
      const rect = panel.getBoundingClientRect();
      const total = vh + rect.height;
      const rawP = (vh - rect.top) / Math.max(1, total);
      const p = Math.min(1, Math.max(0, rawP));

      const panelCenter = rect.top + rect.height * 0.5;
      const dist = Math.abs(panelCenter - center);
      const focus = Math.max(0, 1 - dist / (vh * 0.75));

      if (!reduced) {
        panel.style.setProperty('--p', p.toFixed(4));
        panel.style.setProperty('--focus', focus.toFixed(4));
      } else {
        panel.style.setProperty('--p', '0.5');
        panel.style.setProperty('--focus', '1');
      }

      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = idx;
      }
    });

    if (bestIdx !== activeProjectIdx) {
      activeProjectIdx = bestIdx;
      projectPanels.forEach((panel, idx) => panel.classList.toggle('is-active', idx === bestIdx));
      railLinks.forEach((link, idx) => {
        const active = idx === bestIdx;
        link.classList.toggle('is-active', active);
        if (active) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      });
      if (railCurrent) {
        railCurrent.textContent = String(bestIdx + 1).padStart(2, '0');
      }
      if (railFill) {
        railFill.style.transform = `scaleX(${(bestIdx + 1) / projectPanels.length})`;
      }
    }
  };

  const onScrollFrame = () => {
    rafId = 0;
    nav.classList.toggle('scrolled', scrollY > 10);
    const scrollable = document.documentElement.scrollHeight - innerHeight;
    const value = scrollable > 0 ? Math.round((scrollY / scrollable) * 100) : 0;
    if (value !== lastProgress) {
      progress.style.transform = `scaleX(${value / 100})`;
      progress.setAttribute('aria-valuenow', value);
      lastProgress = value;
    }
    backToTop.classList.toggle('visible', scrollY > 500);
    updateProjectScroll();
  };

  const scheduleScroll = () => {
    if (!rafId) rafId = requestAnimationFrame(onScrollFrame);
  };

  addEventListener('scroll', scheduleScroll, { passive: true });
  addEventListener('resize', scheduleScroll, { passive: true });
  onScrollFrame();

  /* Active section tracking */
  const links = $$('.menu li a');
  const spy = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      links.forEach(a => {
        const active = a.getAttribute('href') === '#' + e.target.id;
        a.classList.toggle('active', active);
        if (active) a.setAttribute('aria-current', 'location');
        else a.removeAttribute('aria-current');
      });
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  $$('main section[id]').forEach(s => spy.observe(s));

  /* Scroll reveal */
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: .08 });
  $$('.reveal').forEach(el => io.observe(el));

  /* Monochrome cursor spotlight on project panels */
  $$('.card').forEach(c => c.addEventListener('pointermove', e => {
    const b = c.getBoundingClientRect();
    c.style.setProperty('--mx', (e.clientX - b.left) + 'px');
    c.style.setProperty('--my', (e.clientY - b.top) + 'px');
  }));

  /* Type the JavaScript profile when its terminal enters view */
  const profileCode = $('#profile-code');
  if (profileCode && !reduced) {
    const source = profileCode.textContent;
    profileCode.textContent = '';
    let typed = 0;
    const startTyping = () => {
      const timer = setInterval(() => {
        typed += 1;
        profileCode.textContent = source.slice(0, typed);
        if (typed >= source.length) clearInterval(timer);
      }, 22);
    };
    const terminalObserver = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        terminalObserver.disconnect();
        startTyping();
      }
    }, { threshold: .35 });
    terminalObserver.observe(profileCode.closest('.profile-terminal'));
  }

  /* Role-changing text */
  const roleEl = $('#role');
  const roles = ['Software Developer', 'Backend Developer', 'AI Enthusiast', 'Computer Engineering Student'];
  if (reduced) { roleEl.textContent = roles[0]; return; }
  roleEl.textContent = roles[0];
  let r = 0, i = roles[0].length, deleting = true;
  const tick = () => {
    const word = roles[r];
    i += deleting ? -1 : 1;
    roleEl.textContent = word.slice(0, i);
    let delay = deleting ? 40 : 85;
    if (!deleting && i === word.length) { deleting = true; delay = 1600; }
    else if (deleting && i === 0) { deleting = false; r = (r + 1) % roles.length; delay = 350; }
    setTimeout(tick, delay);
  };
  setTimeout(tick, 1600);
})();
