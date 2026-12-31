import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { getTrustedProjectUrl } from "../src/security.js";

test("only canonical HTTPS repositories from the public allowlist are accepted", () => {
  assert.equal(
    getTrustedProjectUrl("https://github.com/PatilPranav13-coder/Nivaru"),
    "https://github.com/PatilPranav13-coder/Nivaru"
  );
  assert.equal(
    getTrustedProjectUrl("https://github.com/PatilPranav13-coder/satellite-conjunction-ai-lab"),
    null
  );
  assert.equal(getTrustedProjectUrl("https://github.com/PatilPranav13-coder/not-approved"), null);
});

test("unsafe schemes, hosts, credentials, ports, queries, fragments and paths are rejected", () => {
  const invalid = [
    "javascript:alert(1)",
    "http://github.com/PatilPranav13-coder/Nivaru",
    "https://evil.example/PatilPranav13-coder/Nivaru",
    "https://github.com.evil.example/PatilPranav13-coder/Nivaru",
    "https://user:password@github.com/PatilPranav13-coder/Nivaru",
    "https://github.com:444/PatilPranav13-coder/Nivaru",
    "https://github.com/attacker/Nivaru",
    "https://github.com/PatilPranav13-coder/Nivaru?redirect=evil",
    "https://github.com/PatilPranav13-coder/Nivaru#fragment",
    "https://github.com/PatilPranav13-coder/Nivaru/issues",
    "https://github.com//PatilPranav13-coder/Nivaru",
    "https://github.com/PatilPranav13-coder/Nivaru/",
    "data:text/html,<script>alert(1)</script>",
    null,
    {},
    "x".repeat(301)
  ];
  for (const input of invalid) {
    assert.equal(getTrustedProjectUrl(input), null, String(input));
  }
});

test("HTML uses a restrictive CSP with no inline scripts, styles or import maps", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  assert.match(html, /http-equiv="Content-Security-Policy"/);
  assert.match(html, /default-src 'self'/);
  assert.match(html, /object-src 'none'/);
  assert.match(html, /frame-src 'none'/);
  assert.match(html, /style-src-attr 'none'/);
  const build = "https://cdn.jsdelivr.net/npm/three@0.187.0/build/";
  const scripts = html.match(/script-src\s+([^;]+)/)?.[1].trim().split(/\s+/);
  // The renderer imports three.core.js before it can start the game.
  assert.deepEqual(scripts, ["'self'", build + "three.module.js", build + "three.core.js"]);
  assert.doesNotMatch(html, /<script\s+type="importmap"/i);
  assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)[^>]*>/i);
  assert.doesNotMatch(html, /\sstyle\s*=/i);
  assert.doesNotMatch(html, /fonts\.googleapis\.com|fonts\.gstatic\.com/i);
});

test("game avoids unsafe HTML, eval, inline styles and unvalidated links", async () => {
  const game = await readFile(new URL("../src/game.js", import.meta.url), "utf8");
  assert.doesNotMatch(game, /\binnerHTML\b|\bouterHTML\b|insertAdjacentHTML|document\.write\s*\(/);
  assert.doesNotMatch(game, /\beval\s*\(|new\s+Function\s*\(/);
  assert.doesNotMatch(game, /\.style\.[A-Za-z_$][\w$]*\s*=/);
  assert.match(game, /getTrustedProjectUrl\(project\.url\)/);
  assert.match(game, /referrerPolicy = "no-referrer"/);
  // Only resize the drawing buffer. Canvas layout stays in the stylesheet.
  assert.match(game, /renderer\.setDrawingBufferSize\(area\.width, area\.height, ratio\)/);
  assert.doesNotMatch(game, /renderer\.setSize\(/);
});

test("Three.js and GitHub Actions dependencies are pinned", async () => {
  const game = await readFile(new URL("../src/game.js", import.meta.url), "utf8");
  const workflow = await readFile(new URL("../.github/workflows/pages.yml", import.meta.url), "utf8");
  assert.match(game, /three@0\.187\.0\/build\/three\.module\.js/);
  assert.match(workflow, /actions\/checkout@[0-9a-f]{40}/);
  assert.match(workflow, /actions\/setup-node@[0-9a-f]{40}/);
  assert.match(workflow, /persist-credentials: false/);
});

test("private repositories are excluded from the public project link allowlist", async () => {
  const security = await readFile(new URL("../src/security.js", import.meta.url), "utf8");
  const content = await readFile(new URL("../src/content.js", import.meta.url), "utf8");
  assert.doesNotMatch(security, /satellite-conjunction-ai-lab/);
  assert.match(content, /access: "private"/);
});


test("Level 05 HUD and shooting path remain compatible with strict CSP", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const game = await readFile(new URL("../src/game.js", import.meta.url), "utf8");
  assert.match(html, /id="missionHud"/);
  assert.match(html, /id="shootButton"/);
  assert.match(html, /id="missionExitButton"/);
  const arena=await readFile(new URL("../src/arcade.js",import.meta.url),"utf8");
  assert.match(arena,/ray\.intersectObjects/);
  assert.match(arena,/\.\.\.cover/);
  assert.match(game,/ray:shotRaycaster/);
  assert.match(game, /trainingCoverMeshes/);
  assert.match(game, /INNER_OBSTACLES\.length/);
  assert.doesNotMatch(game, /\.style\.[A-Za-z_$][\w$]*\s*=/);
});


test("render loop has an explicit lifecycle and does not run during boot", async () => {
  const game = await readFile(new URL("../src/game.js", import.meta.url), "utf8");
  const runtime = await readFile(new URL("../src/runtime.js", import.meta.url), "utf8");
  assert.match(game, /function startRenderLoop\(/);
  assert.match(game, /function stopRenderLoop\(/);
  assert.match(game, /shouldRunRenderLoop\(/);
  assert.match(game, /cancelAnimationFrame\(rafId\)/);
  assert.match(game, /stopRenderLoop\(\);[\s\S]*?function boot/);
  assert.doesNotMatch(game, /function boot\(\)[\s\S]*?animate\(\);/);
  assert.match(runtime, /documentHidden !== true/);
  assert.match(runtime, /panelOpen !== true/);
});

test("training mission requires the Archive reflection and limits raycast distance", async () => {
  const game = await readFile(new URL("../src/game.js", import.meta.url), "utf8");
  const progress = await readFile(new URL("../src/progress.js", import.meta.url), "utf8");
  assert.match(game, /canEnterTrainingGround\(completed/);
  assert.match(game, /shotRaycaster\.far = 40/);
  assert.match(game, /Complete the Archive reflection before entering Level 05/);
  assert.match(progress, /return completed === 4/);
});

test("validation workflow concurrency is isolated per ref", async () => {
  const workflow = await readFile(new URL("../.github/workflows/pages.yml", import.meta.url), "utf8");
  assert.match(workflow, /group: validate-game-\$\{\{ github\.ref \}\}/);
});

test("the Nivaru project card and both resumes use the approved repository URL", async () => {
  const { projects } = await import("../src/content.js");
  const project = projects.find(p => p.name === "Nivaru AI");
  const url = "https://github.com/PatilPranav13-coder/Nivaru";
  assert.equal(getTrustedProjectUrl(project.url), url);
  for (const page of ["index.html", "resume.html"]) {
    const html = await readFile(new URL("../" + page, import.meta.url), "utf8");
    assert.ok(html.includes('href="' + url + '"'));
  }
});
