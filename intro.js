/* Sumi-e intro: timing and first-visit session behavior. */
(() => {
  "use strict";

  const overlay = document.getElementById("ink-intro");
  if (!overlay) return;

  const STORAGE_KEY = "suyog-ink-intro-seen";
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const enterButton = overlay.querySelector(".ink-intro__enter-button");
  const openingTrack = overlay.querySelector("#opening-music");
  const openingVolume = 0.6;
  const previousOverflow = document.body.style.overflow;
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
