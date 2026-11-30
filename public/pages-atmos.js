import { initBackground } from "/bg/bg.js";

const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
let backdrop = null;
let backgroundController = null;
let pointerFrame = 0;
let pointerPosition = null;

function mountAtmosphere() {
  if (backdrop || motionPreference.matches) return;

  backdrop = document.createElement("div");
  backdrop.className = "atmos-backdrop";
  backdrop.setAttribute("aria-hidden", "true");
  backdrop.inert = true;
  document.body.prepend(backdrop);
  backgroundController = initBackground(backdrop);
  document.addEventListener("pointermove", handlePointerMove, { passive: true });
}

function unmountAtmosphere() {
  document.removeEventListener("pointermove", handlePointerMove);
  if (pointerFrame) window.cancelAnimationFrame(pointerFrame);
  pointerFrame = 0;
  pointerPosition = null;
  backgroundController?.destroy();
  backgroundController = null;
  backdrop = null;
}

function handlePointerMove(event) {
  if (event.pointerType === "touch" || !backdrop) return;
  pointerPosition = { x: event.clientX, y: event.clientY };
  if (pointerFrame) return;

  pointerFrame = window.requestAnimationFrame(() => {
    pointerFrame = 0;
    if (!backdrop || !pointerPosition) return;
    backdrop.style.setProperty("--lamp-x", `${pointerPosition.x}px`);
    backdrop.style.setProperty("--lamp-y", `${pointerPosition.y}px`);
  });
}

function handleMotionPreferenceChange() {
  if (motionPreference.matches) {
    unmountAtmosphere();
  } else {
    mountAtmosphere();
  }
}

mountAtmosphere();
motionPreference.addEventListener("change", handleMotionPreferenceChange);
