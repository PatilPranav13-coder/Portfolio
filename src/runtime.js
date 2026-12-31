// Use the shorter edge so rotating a phone does not switch rendering tiers.
// Cap the drawing buffer on high-DPI tablets while keeping input in CSS pixels.
export function renderProfile(width, height, dpr, cores, touch) {
  const lowPowerDevice = cores <= 4 || Math.min(width, height) < 700;
  const limit = lowPowerDevice ? 1 : 1.25;
  const pixelBudget = touch ? Math.sqrt(1200000 / Math.max(1, width * height)) : Infinity;
  return {lowPowerDevice, ratio: Math.min(dpr || 1, limit, pixelBudget)};
}

export function shouldRunRenderLoop({ started, rendererReady, documentHidden, panelOpen }) {
  return started === true &&
    rendererReady === true &&
    documentHidden !== true &&
    panelOpen !== true;
}
