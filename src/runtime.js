// Use the shorter edge so rotating a phone does not switch rendering tiers.
// Cap the drawing buffer on high-DPI tablets while keeping input in CSS pixels.
export function renderProfile(width, height, dpr, cores, touch) {
  const lowPowerDevice = cores <= 4 || Math.min(width, height) < 700;
  const limit = lowPowerDevice ? 1 : 1.25;
  const pixelBudget = Math.sqrt((touch ? 1200000 : 3700000) / Math.max(1, width * height));
  return {lowPowerDevice, ratio: Math.min(dpr || 1, limit, pixelBudget)};
}

// Lower resolution only after a run of slow frames. Restore it more
// gradually, so one expensive scene change never causes a quality swing.
export function createFrameBudget() {
  const scales = [1, .85, .7];
  let tier = 0, slow = 0, fast = 0, previous;
  return {
    get scale() { return scales[tier]; },
    resume() { previous = undefined; slow = fast = 0; },
    step(now) {
      const ms = previous === undefined ? 0 : Math.max(0, now - previous);
      previous = now;
      slow = ms > 40 ? slow + 1 : Math.max(0, slow - 2);
      fast = ms > 0 && ms < 23 ? fast + 1 : Math.max(0, fast - 5);
      if (slow >= 12 || fast >= 150) {
        tier = Math.max(0, Math.min(scales.length - 1, tier + (slow >= 12 ? 1 : -1)));
        slow = fast = 0;
      }
      return Math.min(ms / 1000, .085);
    }
  };
}

export function shouldRunRenderLoop({ started, rendererReady, documentHidden, panelOpen }) {
  return started === true &&
    rendererReady === true &&
    documentHidden !== true &&
    panelOpen !== true;
}
