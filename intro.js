/* Sumi-e intro: timing, Web Audio synthesis and first-visit session behavior. */
(() => {
  "use strict";

  const overlay = document.getElementById("ink-intro");
  if (!overlay) return;

  const STORAGE_KEY = "suyog-ink-intro-seen";
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const muteButton = overlay.querySelector(".ink-intro__mute");
  const skipButton = overlay.querySelector(".ink-intro__skip");
  const openingTrack = overlay.querySelector("#opening-music");
  const siteTrack = document.getElementById("site-music");
  const musicButton = document.getElementById("music-toggle");
  const previousOverflow = document.body.style.overflow;
  let audioContext = null;
  let masterGain = null;
  let muted = false;
  let finished = false;
  let finishTimer = null;

  const updateMusicButton = (status) => {
    if (!musicButton || !siteTrack) return;
    const playing = !siteTrack.paused && !siteTrack.muted;
    musicButton.setAttribute("aria-pressed", String(playing));
    musicButton.setAttribute("aria-label", playing ? "Pause One Piece music" : "Play One Piece music");
    musicButton.querySelector(".music-toggle__text").textContent =
      status || (playing ? "Now playing" : "Play One Piece");
  };

  const handleMusicError = (error) => {
    if (error && error.name === "NotAllowedError") {
      updateMusicButton("Tap to play");
      return;
    }
    if (error && error.name === "AbortError") {
      updateMusicButton();
      return;
    }
    console.error("One Piece music could not be played.", error);
    updateMusicButton("Music unavailable");
    if (musicButton) musicButton.disabled = true;
  };

  const startSiteMusic = () => {
    if (!siteTrack) return;
    siteTrack.volume = 0.3;
    siteTrack.play().then(() => updateMusicButton()).catch(handleMusicError);
  };

  if (siteTrack && musicButton) {
    siteTrack.addEventListener("play", () => updateMusicButton());
    siteTrack.addEventListener("pause", () => updateMusicButton());
    musicButton.addEventListener("click", () => {
      if (siteTrack.paused) {
        siteTrack.volume = 0.3;
        siteTrack.play().then(() => updateMusicButton()).catch(handleMusicError);
      } else {
        siteTrack.pause();
      }
    });
  }

  const finish = () => {
    if (finished) return;
    finished = true;
    if (finishTimer) clearTimeout(finishTimer);
    document.body.style.overflow = previousOverflow;
    if (openingTrack) {
      openingTrack.pause();
      openingTrack.currentTime = 0;
    }
    overlay.remove();
    startSiteMusic();

    if (audioContext) {
      const contextToClose = audioContext;
      audioContext = null;
      masterGain = null;
      contextToClose.close().catch(() => {});
    }
  };

  // Show only once per browser session. Reduced motion always bypasses the intro.
  let seen = false;
  try { seen = sessionStorage.getItem(STORAGE_KEY) === "1"; } catch (_) {}
  if (seen || reducedMotion) {
    finish();
    return;
  }

  try { sessionStorage.setItem(STORAGE_KEY, "1"); } catch (_) {}
  document.body.style.overflow = "hidden";

  const makeNoiseBuffer = (context, seconds = 0.12) => {
    const length = Math.ceil(context.sampleRate * seconds);
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    }
    return buffer;
  };

  const createAudio = async () => {
    if (audioContext) {
      if (audioContext.state === "suspended") await audioContext.resume();
      return;
    }
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return;

    audioContext = new Context();
    masterGain = audioContext.createGain();
    masterGain.gain.value = muted ? 0 : 0.18;
    masterGain.connect(audioContext.destination);

    // Master fade ends before the 4 second overlay is removed.
    masterGain.gain.setValueAtTime(muted ? 0 : 0.18, audioContext.currentTime);
    masterGain.gain.linearRampToValueAtTime(0.0001, audioContext.currentTime + 3.9);
  };

  const synthDrop = (start) => {
    if (!audioContext || !masterGain) return;
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(82, start);
    oscillator.frequency.exponentialRampToValueAtTime(38, start + 0.16);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.55, start + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.38);
    oscillator.connect(gain).connect(masterGain);
    oscillator.start(start);
    oscillator.stop(start + 0.4);
  };

  const synthTaiko = (start) => {
    if (!audioContext || !masterGain) return;
    const oscillator = audioContext.createOscillator();
    const oscGain = audioContext.createGain();
    const filter = audioContext.createBiquadFilter();
    const noise = audioContext.createBufferSource();
    const noiseGain = audioContext.createGain();
    const noiseFilter = audioContext.createBiquadFilter();

    oscillator.type = "triangle";
    oscillator.frequency.setValueAtTime(72, start);
    oscillator.frequency.exponentialRampToValueAtTime(45, start + 0.32);
    oscGain.gain.setValueAtTime(0.0001, start);
    oscGain.gain.exponentialRampToValueAtTime(0.65, start + 0.012);
    oscGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.75);
    filter.type = "lowpass";
    filter.frequency.value = 160;
    oscillator.connect(filter).connect(oscGain).connect(masterGain);
    oscillator.start(start);
    oscillator.stop(start + 0.78);

    noise.buffer = makeNoiseBuffer(audioContext, 0.16);
    noiseFilter.type = "lowpass";
    noiseFilter.frequency.value = 380;
    noiseGain.gain.setValueAtTime(0.0001, start);
    noiseGain.gain.exponentialRampToValueAtTime(0.24, start + 0.01);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.28);
    noise.connect(noiseFilter).connect(noiseGain).connect(masterGain);
    noise.start(start);
  };

  const synthPluck = (start, frequency, index) => {
    if (!audioContext || !masterGain) return;
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = "triangle";
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.18, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.7);
    oscillator.connect(gain).connect(masterGain);
    oscillator.start(start);
    oscillator.stop(start + 0.72);

    // Tiny pitch shimmer gives the short pluck a koto-like plucked feel.
    if (index === 1) oscillator.detune.setValueAtTime(-5, start);
  };

  const synthBreath = (start) => {
    if (!audioContext || !masterGain) return;
    const sine = audioContext.createOscillator();
    const sineGain = audioContext.createGain();
    const noise = audioContext.createBufferSource();
    const noiseFilter = audioContext.createBiquadFilter();
    const noiseGain = audioContext.createGain();

    sine.type = "sine";
    sine.frequency.setValueAtTime(220, start);
    sine.frequency.linearRampToValueAtTime(232, start + 1.2);
    sineGain.gain.setValueAtTime(0.0001, start);
    sineGain.gain.linearRampToValueAtTime(0.055, start + 0.55);
    sineGain.gain.linearRampToValueAtTime(0.0001, start + 1.5);
    sine.connect(sineGain).connect(masterGain);
    sine.start(start);
    sine.stop(start + 1.55);

    noise.buffer = makeNoiseBuffer(audioContext, 1.55);
    noise.loop = true;
    noiseFilter.type = "bandpass";
    noiseFilter.frequency.value = 1100;
    noiseFilter.Q.value = 1.8;
    noiseGain.gain.setValueAtTime(0.0001, start);
    noiseGain.gain.linearRampToValueAtTime(0.025, start + 0.7);
    noiseGain.gain.linearRampToValueAtTime(0.0001, start + 1.5);
    noise.connect(noiseFilter).connect(noiseGain).connect(masterGain);
    noise.start(start);
    noise.stop(start + 1.55);
  };

  const startAudio = async () => {
    await createAudio();
    if (!audioContext) return;
    const now = audioContext.currentTime;

    synthDrop(now);
    synthTaiko(now + 0.6);

    // D, E, G, A, B in D Major pentatonic: 146.83, 164.81, 196, 220, 246.94 Hz
    const scale = [146.83, 164.81, 196, 220];
    [1.0, 1.5, 2.0, 2.5].forEach((time, index) => {
      synthPluck(now + time, scale[index], index);
    });
    synthBreath(now + 2.0);
  };

  const startIntro = () => {
    if (overlay.classList.contains("is-playing")) return;
    overlay.classList.add("is-playing");
    if (openingTrack) {
      openingTrack.volume = muted ? 0 : 0.32;
      openingTrack.play().catch(() => {
        // Autoplay can be blocked; the visual intro remains unaffected.
      });

      // Fade the backing track out with the ink wash during the final second.
      const fadeStart = performance.now() + 4800;
      const fade = () => {
        if (finished || muted) return;
        const elapsed = performance.now() - fadeStart;
        if (elapsed >= 0) {
          openingTrack.volume = Math.max(0, 0.32 * (1 - elapsed / 1000));
        }
        if (elapsed < 1000) requestAnimationFrame(fade);
      };
      setTimeout(() => requestAnimationFrame(fade), 4800);
    }
    finishTimer = setTimeout(finish, 6200);
  };

  muteButton.addEventListener("click", () => {
    muted = !muted;
    muteButton.setAttribute("aria-pressed", String(muted));
    muteButton.setAttribute("aria-label", muted ? "Unmute audio" : "Mute audio");
    muteButton.querySelector(".ink-intro__control-text").textContent = muted ? "Sound" : "Mute";
    if (openingTrack) openingTrack.volume = muted ? 0 : 0.32;
    if (masterGain && audioContext) {
      masterGain.gain.cancelScheduledValues(audioContext.currentTime);
      masterGain.gain.setTargetAtTime(muted ? 0.0001 : 0.18, audioContext.currentTime, 0.025);
    }
  });

  skipButton.addEventListener("click", () => finish());
  requestAnimationFrame(() => requestAnimationFrame(startIntro));
})();
