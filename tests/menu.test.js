import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { LEVELS } from "../src/progress.js";

test("the experience lands on Home and waits for an explicit Start Journey click", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const game = await readFile(new URL("../src/game.js", import.meta.url), "utf8");
  const tracker = await readFile(new URL("../src/tracker.js", import.meta.url), "utf8");

  assert.ok(html.indexOf('<aside id="journeyRail"') < html.indexOf('<main id="app">'));
  assert.ok(html.indexOf('id="intro"') < html.indexOf('id="game"'));
  assert.ok(html.includes('id="menuTrack"'));
  assert.ok(html.includes('id="startButton"'));
  assert.ok(html.includes('id="replayButton"'));
  assert.ok(html.includes('>Start Journey <span aria-hidden="true">▶</span>'));
  assert.ok(!html.includes('id="levelMenu"'));
  assert.equal((html.match(/data-level="/g) || []).length, 0);
  assert.match(tracker, /LEVELS\.map\(\(level, index\) =>/);
  assert.match(tracker, /journey-state/);
  assert.deepEqual(LEVELS.map(level => level.game),
    ["Skyway", "Orbit Match", "Power Grid", "Echo Chamber", "Pulse Arena"]);
  assert.match(game, /\$\("startButton"\)\.addEventListener\("click", beginGame\)/);
  assert.doesNotMatch(game, /if \(completed < LEVELS\.length \|\| pendingStory\(\)\) beginGame\(\);/);
  const homeMenu = game.slice(game.indexOf("function refreshMenu()"), game.indexOf("\nasync function importEngine()"));
  assert.match(homeMenu, /updateTracks\(completed,viewedPages,false,activeJourneyLevel/);
  assert.match(homeMenu, /activeJourneyLevel = pending/);
  assert.match(homeMenu, /Math\.min\(completed, LEVELS\.length - 1\)/);
  assert.match(homeMenu, /const pending = pendingStory\(\)/);

});

test("Level 1 requires entering the Beginning pavilion to start Skyway", async () => {
  const game = await readFile(new URL("../src/game.js", import.meta.url), "utf8");
  assert.match(game, /const PAVILION_ENTRY_RANGE = 2\.15/);
  assert.match(game, /group\.localToWorld\(new THREE\.Vector3\(0, 0, 0\)\)/);
  assert.match(game, /item\.type === "chapter" \? PAVILION_ENTRY_RANGE : INTERACTION_RANGE/);
  assert.match(game, /if\(completed===0\) startSkywayRun\(\)/);
  assert.match(game, /Walk forward \(W \/ ↑\) into the Beginning pavilion, then press E or use Interact to start Skyway/);
});

test("Home links to a standalone resume with the same content as the finale", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const resume = await readFile(new URL("../resume.html", import.meta.url), "utf8");
  assert.match(html.slice(html.indexOf('id="intro"'), html.indexOf('id="game"')), /href="\.\/resume\.html">View resume<\/a>/);
  assert.match(html, /<div id="finaleResume" class="finale-resume">/);
  for (const page of [html, resume]) {
    assert.equal(page.match(/<main\b/g)?.length, 1);
    assert.equal(page.match(/<\/main>/g)?.length, 1);
  }
  assert.doesNotMatch(resume, /<script\b|Congratulations|finaleHomeButton/);
  assert.match(resume, /href="\.\/"/);
  assert.match(resume, /href="mailto:/);
  assert.match(resume, /href="tel:/);
  const finale = html.match(/<div id="finaleResume"[^>]*>([\s\S]*?)<\/div>\s*<footer/)[1];
  const standalone = resume.match(/<main class="finale-resume">([\s\S]*?)<\/main>/)[1];
  // The standalone page starts its heading hierarchy one level higher.
  const normalize = text => text.trim().replace(/\s+/g, " ");
  assert.equal(normalize(standalone), normalize(finale.replace(/(<\/?)h([23])>/g,
    (_, start, level) => start + "h" + (Number(level) - 1) + ">")));
});

test("the smaller WebP is used on the page while social previews keep the JPG", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const photo = await readFile(new URL("../pranav.webp", import.meta.url));
  assert.equal(photo.toString("ascii", 8, 12), "WEBP");
  assert.match(html, /<img[^>]+src="\.\/pranav\.webp"/);
  assert.doesNotMatch(html, /<img[^>]+pranav\.jpg/);
  for (const tag of ["og:image", "twitter:image"]) {
    assert.ok(html.includes('"' + tag + '" content="https://patilpranav13-coder.github.io/Portfolio/pranav.jpg"'));
  }
});
