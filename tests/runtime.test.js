import test from "node:test";
import assert from "node:assert/strict";
import { shouldRunRenderLoop, renderProfile } from "../src/runtime.js";

test("render loop runs only during active visible gameplay", () => {
  assert.equal(shouldRunRenderLoop({
    started: true, rendererReady: true, documentHidden: false, panelOpen: false
  }), true);
});

test("render loop stays stopped on title screen or before renderer creation", () => {
  assert.equal(shouldRunRenderLoop({
    started: false, rendererReady: true, documentHidden: false, panelOpen: false
  }), false);
  assert.equal(shouldRunRenderLoop({
    started: true, rendererReady: false, documentHidden: false, panelOpen: false
  }), false);
});

test("render loop pauses when tab is hidden or a story panel is open", () => {
  assert.equal(shouldRunRenderLoop({
    started: true, rendererReady: true, documentHidden: true, panelOpen: false
  }), false);
  assert.equal(shouldRunRenderLoop({
    started: true, rendererReady: true, documentHidden: false, panelOpen: true
  }), false);
});

test("rotation keeps phone quality stable and high-DPI tablets within budget", () => {
  for (const [w,h] of [[320,568],[390,844],[768,1024],[1024,1366],[1280,1920]]) {
    const result = renderProfile(w,h,3,8,true);
    assert.deepEqual(result, renderProfile(h,w,3,8,true));
    assert.ok(w*h*result.ratio**2 <= 1200000.01);
    assert.equal(result.lowPowerDevice, w < 700);
  }
  assert.equal(renderProfile(390,844,3,8,true).ratio, 1);
  assert.equal(renderProfile(800,1024,2,4,true).ratio, 1);
  assert.equal(renderProfile(1920,1080,2,8,false).ratio, 1.25);
  assert.equal(renderProfile(820,1180,1,8,true).ratio, 1);
});
