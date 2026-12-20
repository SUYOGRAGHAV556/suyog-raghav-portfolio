import { createTempleNightRenderer } from "./assets/temple-night/templeNightRenderer.js";

const host = document.querySelector(".temple-night-scene");
const canvas = host?.querySelector(".temple-night-canvas");

if (host && canvas) {
  let renderer;

  try {
    renderer = createTempleNightRenderer(canvas);
  } catch (error) {
    host.dataset.state = "unavailable";
    const message = document.createElement("p");
    message.className = "temple-night-unavailable";
    message.setAttribute("role", "status");
    message.textContent = `WebGL is unavailable: ${error instanceof Error ? error.message : "unsupported context"}.`;
    host.append(message);
  }

  if (renderer) {
    let frame = 0;
    let visible = true;
    let disposed = false;

    const schedule = () => {
      if (!disposed && visible && !document.hidden && !frame) {
        frame = requestAnimationFrame(render);
      }
    };

    const render = (time) => {
      frame = 0;
      renderer.render(time);
      host.dataset.state = "ready";
      canvas.classList.add("is-ready");
      if (!renderer.reducedMotion) schedule();
    };

    const resize = () => {
      renderer.resize();
      schedule();
    };

    const setPointer = (event) => {
      const bounds = canvas.getBoundingClientRect();
      const x = ((event.clientX - bounds.left) / Math.max(1, bounds.width)) * 2 - 1;
      const y = 1 - ((event.clientY - bounds.top) / Math.max(1, bounds.height)) * 2;
      renderer.setPointer(x, y, true);
      schedule();
    };

    const clearPointer = () => {
      renderer.setPointer(0, 0, false);
      schedule();
    };

    const onVisibility = () => {
      if (document.hidden && frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      } else {
        schedule();
      }
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(host);
    const intersectionObserver = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? true;
      if (!visible && frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      } else {
        schedule();
      }
    });
    intersectionObserver.observe(host);

    canvas.addEventListener("pointermove", setPointer, { passive: true });
    canvas.addEventListener("pointerenter", setPointer, { passive: true });
    canvas.addEventListener("pointerleave", clearPointer, { passive: true });
    window.addEventListener("blur", clearPointer);
    document.addEventListener("visibilitychange", onVisibility);
    resize();

    window.addEventListener("pagehide", () => {
      disposed = true;
      if (frame) cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      canvas.removeEventListener("pointermove", setPointer);
      canvas.removeEventListener("pointerenter", setPointer);
      canvas.removeEventListener("pointerleave", clearPointer);
      window.removeEventListener("blur", clearPointer);
      document.removeEventListener("visibilitychange", onVisibility);
      renderer.dispose();
    }, { once: true });
  }
}
