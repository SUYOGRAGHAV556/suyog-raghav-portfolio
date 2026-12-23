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

  const progress = $('#reading-progress');
  const backToTop = $('.back-to-top');
  const musicTrack = $('#site-music');
  const musicButton = $('#music-toggle');
  const musicLabel = musicButton ? $('.music-toggle__text', musicButton) : null;
  let userPausedMusic = false;
  let pendingAutoPlay = false;

  const updateMusicButton = (status) => {
    if (!musicTrack || !musicButton || !musicLabel) return;
    const playing = !musicTrack.paused && !musicTrack.muted;
    musicButton.setAttribute('aria-pressed', String(playing));
    musicButton.setAttribute('aria-label', playing ? 'Pause One Piece music' : 'Play One Piece music');
    musicLabel.textContent = status || (playing ? 'Pause One Piece' : 'Play One Piece');
  };

  const detachAutoPlayListeners = () => {
    if (!pendingAutoPlay) return;
    pendingAutoPlay = false;
    document.removeEventListener('pointerdown', onFirstInteraction, true);
    document.removeEventListener('keydown', onFirstInteraction, true);
  };

  const onFirstInteraction = (e) => {
    if (musicButton && (e.target === musicButton || musicButton.contains(e.target))) {
      detachAutoPlayListeners();
      return;
    }
    detachAutoPlayListeners();
    tryAutoPlayMusic();
  };

  const tryAutoPlayMusic = () => {
    if (!musicTrack || !musicButton || userPausedMusic || !musicTrack.paused) return;
    musicTrack.muted = false;
    musicTrack.volume = 0.3;
    musicTrack.play().then(() => {
      detachAutoPlayListeners();
      updateMusicButton();
    }).catch((error) => {
      if (error.name === 'AbortError' || error.name === 'NotAllowedError') {
        if (!pendingAutoPlay) {
          pendingAutoPlay = true;
          document.addEventListener('pointerdown', onFirstInteraction, true);
          document.addEventListener('keydown', onFirstInteraction, true);
        }
        return;
      }
      console.error('One Piece music could not be played.', error);
      updateMusicButton('Music unavailable');
    });
  };

  if (musicTrack && musicButton) {
    musicButton.addEventListener('click', () => {
      detachAutoPlayListeners();
      if (!musicTrack.paused) {
        userPausedMusic = true;
        musicTrack.pause();
        return;
      }
      userPausedMusic = false;
      musicTrack.muted = false;
      musicTrack.volume = 0.3;
      musicTrack.play().then(() => updateMusicButton()).catch((error) => {
        if (error.name === 'AbortError' || error.name === 'NotAllowedError') {
          updateMusicButton('Tap to play');
          return;
        }
        console.error('One Piece music could not be played.', error);
        updateMusicButton('Music unavailable');
      });
    });
    musicTrack.addEventListener('play', () => updateMusicButton());
    musicTrack.addEventListener('pause', () => updateMusicButton());
    musicTrack.addEventListener('error', () => {
      if (musicTrack.error && musicTrack.error.code === 1) {
        updateMusicButton();
        return;
      }
      console.error('One Piece music failed to load.', musicTrack.error);
      musicButton.disabled = true;
      updateMusicButton('Music unavailable');
    });

    if (!$('#ink-intro')) {
      tryAutoPlayMusic();
    } else {
      window.addEventListener('ink-intro:finished', tryAutoPlayMusic, { once: true });
    }
  }
  let lastProgress = -1;
  const onScroll = () => {
    nav.classList.toggle('scrolled', scrollY > 10);
    const scrollable = document.documentElement.scrollHeight - innerHeight;
    const value = scrollable > 0 ? Math.round((scrollY / scrollable) * 100) : 0;
    if (value !== lastProgress) {
      progress.style.transform = `scaleX(${value / 100})`;
      progress.setAttribute('aria-valuenow', value);
      lastProgress = value;
    }
    backToTop.classList.toggle('visible', scrollY > 500);
  };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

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

  /* Card spotlight follows the cursor */
  $$('.card').forEach(c => c.addEventListener('pointermove', e => {
    const b = c.getBoundingClientRect();
    c.style.setProperty('--mx', (e.clientX - b.left) + 'px');
    c.style.setProperty('--my', (e.clientY - b.top) + 'px');
  }));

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
