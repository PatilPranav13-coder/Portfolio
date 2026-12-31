import test from "node:test";
import assert from "node:assert/strict";
import { shouldRunRenderLoop, renderProfile, createFrameBudget } from "../src/runtime.js";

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

test("slow frames reduce only rendering scale and fast frames recover it gradually", () => {
  const budget = createFrameBudget();
  let now = 0;
  const tick = ms => budget.step(now += ms);
  assert.equal(tick(0), 0);
  assert.equal(tick(900), .085);
  assert.equal(tick(16), .016);
  assert.equal(budget.scale, 1);
  for (let i = 0; i < 12; i++) tick(60);
  assert.equal(budget.scale, .85);
  for (let i = 0; i < 50; i++) tick(75);
  assert.equal(budget.scale, .7);
  budget.resume();
  assert.equal(tick(12000), 0);
  for (let i = 0; i < 150; i++) tick(16);
  assert.equal(budget.scale, .85);
  for (let i = 0; i < 300; i++) tick(16);
  assert.equal(budget.scale, 1);
});

test("a high-DPI desktop cannot allocate an unbounded WebGL back buffer", () => {
  const {ratio} = renderProfile(3840,2160,2,12,false);
  assert.ok(3840 * 2160 * ratio ** 2 <= 3700000.01);
});
