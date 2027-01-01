let pressed = false;

if (typeof window !== "undefined") {
  const release = () => {
    pressed = false;
  };
  const options = { capture: true, passive: true };
  window.addEventListener(
    "pointerdown",
    () => {
      pressed = true;
    },
    options,
  );
  window.addEventListener("pointerup", release, options);
  window.addEventListener("pointercancel", release, options);
}

/**
 * Runs `callback` now or, while a mouse button is held down, after the click.
 *
 * An error that appears on blur moves everything below it. Clicking from one
 * field to another blurs the first one before the click is complete, so the
 * target would move away under the pointer and the click would be lost.
 */
export function afterPointerPress(callback: () => void) {
  if (!pressed) {
    callback();
    return;
  }
  const run = () => {
    window.removeEventListener("pointerup", run);
    window.removeEventListener("pointercancel", run);
    // `click` follows `pointerup` in the same task.
    setTimeout(callback);
  };
  window.addEventListener("pointerup", run);
  window.addEventListener("pointercancel", run);
}
