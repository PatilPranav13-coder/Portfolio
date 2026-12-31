import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';

const url="https://patilpranav13-coder.github.io/Portfolio/";
test("GitHub Pages: touch play and rotation in the live city and Skyway",{
  skip:process.env.GITHUB_REF!=="refs/heads/audit/mobile-site"||process.env.GITHUB_EVENT_NAME!=="push",
  timeout:250000
},async()=>{
  const dir=mkdtempSync(join(tmpdir(),"touch-check-"));
  execFileSync("npm",["install","--prefix",dir,"--no-audit","--no-fund","--ignore-scripts","--no-save","playwright-core@1.58.2"],{timeout:40000});
  const {chromium}=createRequire(join(dir,"check.cjs"))("playwright-core");
  const browser=await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader"]});
  try{
    for(const [width,height] of [[390,844],[768,1024]]){
      const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:2,colorScheme:width<400?"dark":"light"});
      const errors=[];
      page.on("pageerror",e=>{errors.push(e.message);console.log("Page error",e.message)});
      page.setDefaultTimeout(18000);
      const $=s=>page.locator(s);
      const visible=async s=>{
        await $(s).first().waitFor();
        const ok=await $(s).evaluateAll(els=>els.every(el=>{
          const r=el.getBoundingClientRect();
          return r.top>=0&&r.left>=0&&r.bottom<=innerHeight+.5&&r.right<=innerWidth+.5&&el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
        }));
        assert.ok(ok,"Offscreen or covered: "+s);
      };
      const response=await page.goto(url);
      console.log("Public game",response.status(),page.url(),await $('link[rel=stylesheet]').getAttribute('href'));
      assert.equal(response.status(),200);
      assert.equal(await $('link[rel=stylesheet]').getAttribute('href'),'./styles.css?v=13');
      assert.equal(await $('script[type=module]').getAttribute("src"),'./src/game.js?v=20');
      await visible('#startButton');
      await visible('#menuTrack .journey-stop');
      assert.equal(await $("#menuTrack button:disabled").count(),5);
      assert.equal(await $('#menuTrack .journey-face').evaluate(e=>e.naturalWidth),1536);
      await $("#startButton").tap();
      await $("#game").waitFor();
      assert.equal(await $("#game.lite").count(),0);
      await visible('#touchControls button');
      console.log("Touch city",width,height,await $("#scene canvas").evaluate(c=>[c.width,c.height]));
      const cdp=await page.context().newCDPSession(page);
      const r=await $("[data-move=forward]").boundingBox();
      await cdp.send("Input.dispatchTouchEvent",{type:'touchStart',touchPoints:[{x:r.x+r.width/2,y:r.y+r.height/2}]});
      try{
        await $("#interactButton").waitFor({timeout:32000});
        await page.waitForTimeout(600);
      }finally{
        await cdp.send("Input.dispatchTouchEvent",{type:'touchEnd',touchPoints:[]});
      }
      await visible("#interactButton");
      await $("#interactButton").tap();
      await $("#runHud").waitFor();
      await visible("#runHud .run-controls button");
      await visible("#runStart");
      await $("[data-run=left]").tap();
      await page.waitForFunction(()=>document.querySelector("#runHud").dataset.lane==="-1");
      await page.setViewportSize({width:height,height:width});
      await page.waitForTimeout(550);
      await visible("#runHud .run-controls button");
      await visible("#runStart");
      await $("[data-run=right]").tap();
      await page.waitForFunction(()=>document.querySelector("#runHud").dataset.lane==="0");
      await $("#runStart").tap();
      await page.waitForFunction(()=>document.querySelector("#runHud").dataset.state==="running");
      await $("#runStart").tap();
      await $("#journalButton").tap();
      await $("#journalPanel").waitFor();
      assert.equal(await $(".journal-story").count(),0);
      await $("#journalPanel .panel-close").tap();
      await $("#homeButton").tap();
      await visible("#startButton");
      await visible("#menuTrack .journey-stop");
      assert.deepEqual(errors,[]);
      console.log("Touch controls, rotation, journal and home OK",width,height);
      await page.close();
    }
  }finally{await browser.close()}
});