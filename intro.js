/* Sumi-e intro: timing and first-visit session behavior. */
(() => {
  "use strict";

  const overlay = document.getElementById("ink-intro");
  if (!overlay) return;

  const STORAGE_KEY = "suyog-ink-intro-seen";
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const enterButton = overlay.querySelector(".ink-intro__enter-button");
  const openingTrack = overlay.querySelector("#opening-music");
  const siteMusic = document.getElementById("site-music");
  const openingVolume = 1;
  const previousOverflow = document.body.style.overflow;
  let audioContext = null;
  let openingGain = null;
  let finished = false;
  let finishTimer = null;
  let dissolveTimer = null;
  let fadeTimer = null;

  const finish = () => {
    if (finished) return;
    finished = true;
    if (finishTimer) clearTimeout(finishTimer);
    if (dissolveTimer) clearTimeout(dissolveTimer);
    if (fadeTimer) clearTimeout(fadeTimer);
    document.body.style.overflow = previousOverflow;
    if (siteMusic && siteMusic.paused) {
      siteMusic.muted = true;
      const unlock = siteMusic.play();
      if (unlock && typeof unlock.then === "function") {
        unlock.then(() => {
          siteMusic.pause();
          siteMusic.currentTime = 0;
          siteMusic.muted = false;
        }).catch(() => {
          siteMusic.muted = false;
        });
      } else {
        siteMusic.muted = false;
      }
    }

    if (openingTrack) {
      openingTrack.pause();
      openingTrack.currentTime = 0;
    }
    overlay.remove();
    window.dispatchEvent(new CustomEvent("ink-intro:finished"));
    openingGain = null;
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

  document.body.style.overflow = "hidden";

  const startIntro = () => {
    if (finished || overlay.classList.contains("is-playing")) return;
    try { sessionStorage.setItem(STORAGE_KEY, "1"); } catch (_) {}
    overlay.classList.add("is-playing");

    if (siteMusic && siteMusic.paused) {
      siteMusic.muted = true;
      const unlock = siteMusic.play();
      if (unlock && typeof unlock.then === "function") {
        unlock.then(() => {
          siteMusic.pause();
          siteMusic.currentTime = 0;
          siteMusic.muted = false;
        }).catch(() => {
          siteMusic.muted = false;
        });
      } else {
        siteMusic.muted = false;
      }
    }

    if (openingTrack) {
      openingTrack.volume = openingVolume;

      const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
      if (AudioContextConstructor) {
        try {
          audioContext = new AudioContextConstructor();
          const source = audioContext.createMediaElementSource(openingTrack);
          openingGain = audioContext.createGain();
          openingGain.gain.value = 1;
          source.connect(openingGain).connect(audioContext.destination);
          audioContext.resume().catch((error) => {
            console.error("Could not resume the opening audio context.", error);
          });
        } catch (error) {
          console.error("Could not initialize the opening audio context.", error);
          openingGain = null;
          if (audioContext) {
            audioContext.close().catch((closeError) => {
              console.error("Could not close the opening audio context.", closeError);
            });
            audioContext = null;
          }
        }
      }

      openingTrack.play().catch((error) => {
        console.error("Could not play the opening music.", error);
      });

      fadeTimer = setTimeout(() => {
        if (finished) return;
        if (audioContext && openingGain) {
          const now = audioContext.currentTime;
          openingGain.gain.cancelScheduledValues(now);
          openingGain.gain.setValueAtTime(openingGain.gain.value, now);
          openingGain.gain.linearRampToValueAtTime(0, now + 1);
          return;
        }
        const fadeStart = performance.now();
        const fade = () => {
          if (finished) return;
          const elapsed = performance.now() - fadeStart;
          openingTrack.volume = Math.max(0, openingVolume * (1 - elapsed / 1000));
          if (elapsed < 1000) requestAnimationFrame(fade);
        };
        requestAnimationFrame(fade);
      }, 4800);
    }

    dissolveTimer = setTimeout(() => {
      if (!finished) overlay.classList.add("is-dissolving");
    }, 5050);
    finishTimer = setTimeout(finish, 6200);
  };

  if (enterButton) enterButton.addEventListener("click", startIntro);
})();
