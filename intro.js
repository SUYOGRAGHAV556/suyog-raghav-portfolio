/* Sumi-e intro: timing and first-visit session behavior. */
(() => {
  "use strict";

  const overlay = document.getElementById("ink-intro");
  if (!overlay) return;

  const STORAGE_KEY = "suyog-ink-intro-seen";
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const enterButton = overlay.querySelector(".ink-intro__enter-button");
  const openingTrack = overlay.querySelector("#opening-music");
  const openingVolume = 0.3;
  const previousOverflow = document.body.style.overflow;
  let audioContext = null;
  let finished = false;
  let finishTimer = null;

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
        try {
          audioContext = new AudioContextConstructor();
          const source = audioContext.createMediaElementSource(openingTrack);
          const gain = audioContext.createGain();
          source.connect(gain).connect(audioContext.destination);
          audioContext.resume().catch((error) => {
            console.error("Could not resume the opening audio context.", error);
          });
        } catch (error) {
          console.error("Could not initialize the opening audio context.", error);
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
