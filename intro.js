/* Sumi-e intro: timing and first-visit session behavior. */
(() => {
  "use strict";

  const overlay = document.getElementById("ink-intro");
  if (!overlay) return;

  const STORAGE_KEY = "suyog-ink-intro-seen";
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const enterButton = overlay.querySelector(".ink-intro__enter-button");
  const openingTrack = overlay.querySelector("#opening-music");
  const siteTrack = document.getElementById("site-music");
  const musicButton = document.getElementById("music-toggle");
  const openingVolume = 1;
  const previousOverflow = document.body.style.overflow;
  let audioContext = null;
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
      contextToClose.close().catch((error) => {
        console.error("Could not close the opening audio context.", error);
      });
    }
  };

  let seen = false;
  try { seen = sessionStorage.getItem(STORAGE_KEY) === "1"; } catch (_) {}
  if (seen || reducedMotion) {
    finish();
    return;
  }

  try { sessionStorage.setItem(STORAGE_KEY, "1"); } catch (_) {}
  document.body.style.overflow = "hidden";

  const startIntro = () => {
    if (finished || overlay.classList.contains("is-playing")) return;
    overlay.classList.add("is-playing");

    if (openingTrack) {
      openingTrack.volume = openingVolume;

      const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
      if (AudioContextConstructor) {
        audioContext = new AudioContextConstructor();
        const source = audioContext.createMediaElementSource(openingTrack);
        const gain = audioContext.createGain();
        const compressor = audioContext.createDynamicsCompressor();
        gain.gain.value = 3.5;
        compressor.threshold.value = -16;
        compressor.knee.value = 10;
        compressor.ratio.value = 8;
        compressor.attack.value = 0.003;
        compressor.release.value = 0.18;
        source.connect(gain).connect(compressor).connect(audioContext.destination);
        audioContext.resume().catch((error) => {
          console.error("Could not resume the opening audio context.", error);
        });
      }

      openingTrack.play().catch((error) => {
        console.error("Could not play the opening music.", error);
      });

      const fadeStart = performance.now() + 4800;
      const fade = () => {
        if (finished) return;
        const elapsed = performance.now() - fadeStart;
        if (elapsed >= 0) {
          openingTrack.volume = Math.max(0, openingVolume * (1 - elapsed / 1000));
        }
        if (elapsed < 1000) requestAnimationFrame(fade);
      };
      setTimeout(() => requestAnimationFrame(fade), 4800);
    }

    finishTimer = setTimeout(finish, 6200);
  };

  enterButton.addEventListener("click", startIntro);
})();
