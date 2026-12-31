import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = path => readFile(new URL(path, import.meta.url), "utf8");

test("the next puzzle cannot open while any unlocked story chapter is unread", async () => {
  const game = await read("../src/game.js");
  const task = game.slice(game.indexOf("function openTask()"), game.indexOf("\nfunction openJournal("));
  assert.match(task, /const unreadStory = pendingStory\(\);[\s\S]{0,140}openChapter\(unreadStory, true, false\)/);
});

test("the Level 05 gate also enforces the outstanding story checkpoint", async () => {
  const game = await read("../src/game.js");
  const mission = game.slice(game.indexOf("function enterTrainingGround()"), game.indexOf("\nfunction exitArena("));
  assert.match(mission, /const unreadStory = pendingStory\(\);[\s\S]{0,140}openChapter\(unreadStory, true, false\)/);
  assert.match(mission, /canEnterTrainingGround\(completed\)/);
});

test("Skyway's End practice control returns to the menu and releases its run", async () => {
  const game = await read("../src/game.js");
  const skyway = await read("../src/skyway.js");
  assert.match(game, /\$\("endRun"\)\.addEventListener\("click",returnHome\)/);
  assert.match(game, /function returnHome\(\)[\s\S]{0,140}stopRun\(\)/);
  assert.match(skyway, /start\.dataset\.run=active\?"pause":"start"/);
});

test("the changed game modules use fresh cache keys together", async () => {
  const html = await read("../index.html");
  const game = await read("../src/game.js");
  const tracker = await read("../src/tracker.js");
  const skyway = await read("../src/skyway.js");
  const challenges = await read("../src/challenges.js");
  const progress = await read("../src/progress.js");
  assert.match(html, /src\/game\.js\?v=23/);
  const resume = await read("../resume.html");
  for (const page of [html, resume]) assert.match(page, /styles\.css\?v=16/);
  assert.match(game, /runtime\.js\?v=3/);
  assert.match(game, /lite\.js\?v=12/);
  assert.match(game, /tracker\.js\?v=16/);
  assert.match(game, /journey-session\.js\?v=1/);
  assert.match(game, /finale\.js\?v=1/);
  assert.match(game, /challenges\.js\?v=12/);
  assert.match(game, /skyway\.js\?v=13/);
  assert.match(game, /security\.js\?v=14/);
  for (const source of [game, tracker]) assert.match(source, /progress\.js\?v=16/);
  for (const source of [game, tracker, progress]) assert.match(source, /content\.js\?v=15/);
  assert.match(skyway, /trials\.js\?v=10/);
  assert.match(challenges, /boards\.js\?v=10/);
  assert.match(game, /arcade\.js\?v=10/);
  for (const source of [skyway, await read("../src/lite.js"), await read("../src/arcade.js")]) {
    assert.match(source, /challenges\.js\?v=12/);
  }
  assert.match(challenges, /trials\.js\?v=10/);
  assert.match(progress, /trials\.js\?v=10/);
});


test("the 3D journey enters each active pavilion before launching its challenge", async () => {
  const game = await read("../src/game.js");
  const interaction = game.slice(game.indexOf("function interact()"), game.indexOf("\nfunction resolveCollisions("));
  const play = game.slice(game.indexOf("function playCurrent()"), game.indexOf("\nfunction startPractice("));
  assert.match(game, /const PAVILION_ENTRY_RANGE = 2\.15/);
  assert.match(interaction, /if\(completed===0\) startSkywayRun\(\)/);
  assert.match(interaction, /else openTask\(\)/);
  assert.match(play, /approachLevel\(\)/);
  assert.match(play, /if \(lite\)\s*\{[\s\S]*?openTask\(\)/);
  assert.match(game, /function openChapter\(id, reward=false, justCleared=false\)[\s\S]{0,180}!canOpenChapter\(id,earned\(\)\)/);
});




test("the main journey saves progress and only an explicit replay creates a temporary session", async () => {
  const game = await read("../src/game.js");
  const home = game.slice(game.indexOf("function refreshMenu()"), game.indexOf("\nasync function importEngine()"));
  const start = game.slice(game.indexOf("async function beginGame(event)"), game.indexOf("\nfunction returnHome()"));
  assert.match(game, /createJourneyReplay/);
  assert.match(game, /restoreJourneyReplay/);
  assert.match(game, /if\(practice \|\| journeyReplay\)return/);
  assert.match(home, /setStartButtonLabel\(completed > 0 \? "Continue journey" : stars > 0 \? "Resume Skyway" : "Start Journey"\)/);
  assert.match(home, /\$\("replayButton"\)\.hidden = completed === 0/);
  assert.doesNotMatch(start, /window\.confirm/);
  assert.doesNotMatch(start, /viewedPages\.clear\(\)|clearedObstacles\.clear\(\)|localStorage\.removeItem/);
  assert.match(start, /const isReplay = source === \$\("replayButton"\)/);
  assert.match(start, /if \(isReplay && !beginReplayJourney\(\)\) return/);
  assert.match(start, /const resumeStory = pendingStory\(\);\s*if \(resumeStory\) openChapter\(resumeStory, true, false\)/);
});

test("the secondary replay warns that progress is temporary, and Explore city stays available", async () => {
  const html = await read("../index.html");
  const game = await read("../src/game.js");
  assert.match(html, /id="replayButton"[^>]*hidden>Replay from start \(not saved\)<\/button>/);
  assert.match(html, /id="cityButton" class="city-link" hidden>Explore city/);
  assert.match(game, /\$\("replayButton"\)\.addEventListener\("click", beginGame\)/);
  assert.match(game, /isCity && !lite/);
  assert.match(game, /else if \(requestedLevel!==null && requestedLevel<completed\) startPractice\(requestedLevel\)/);
});


test("the final cleared story reveals the résumé finale only after every unlocked story is read", async () => {
  const game = await read("../src/game.js");
  const html = await read("../index.html");
  const continuation = game.slice(game.indexOf("function continueStory()"), game.indexOf("\nfunction createProjectCards("));
  assert.match(continuation, /rewardMode && completed === LEVELS\.length && pendingStory\(\) === null/);
  assert.match(continuation, /if \(finaleUnlocked\)\s*\{\s*showFinale\(\)/);
  assert.match(game, /"View your resume & celebrate →"/);
  assert.match(game, /\$\("finaleHomeButton"\)\.addEventListener\("click", returnHome\)/);
  assert.match(game, /function returnHome\(\)[\s\S]{0,40}hideFinale\(\)/);
  assert.match(html, /id="finalePanel"/);
  assert.match(html, /Congratulations,/);
  assert.match(html, /you have explored/);
  assert.match(html, /Pranav Patil/);
  assert.match(html, /src="\.\/pranav\.webp"/);
  for (const section of ["PROFILE","EDUCATION","SELECTED RESEARCH","AI &amp; SOFTWARE","DATA &amp; PRODUCTIVITY","COMPETITIONS &amp; ACTIVITIES","TEACHING &amp; ENTREPRENEURIAL EXPERIENCE","TECHNICAL &amp; RESEARCH SKILLS"]) {
    assert.ok(html.includes(section), "Missing résumé section: " + section);
  }
  assert.match(html, /finaleHomeButton/);
});

test("winning a level offers a button naming the next level's game", async () => {
  const game = await read("../src/game.js");
  assert.match(game, /openChapter\(level\.chapters\[0\], !replay, !replay\)/);
  assert.match(game, /"Start Level "\+\(completed\+1\)\+": "\+gameNames\[completed\]/);
  assert.match(game, /if \(guide\) playCurrent\(\)/);
});
