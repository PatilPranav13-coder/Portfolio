import test from 'node:test';
import assert from 'node:assert/strict';
test("Public game URLs and custom domain", {skip:process.env.GITHUB_REF!=="refs/heads/audit/mobile-site"}, async()=>{
  const results=await Promise.all(["https://patilpranav13-coder.github.io/Profile-A-Journey-of-Curiosity-Knowledge-and-Creation/","https://pranavadventure.com/","http://pranavadventure.com/"].map(async url=>{
    try {
      const r=await fetch(url,{signal:AbortSignal.timeout(15000)});
      const html=await r.text();
      console.log('Site response',url,r.status,r.url,html.match(/game\.js\?v=\d+/)?.[0]);
      return r.ok && html.includes('id="startButton"');
    }catch(e){console.log('Site connection',url,e.cause?.code||e.message);return false;}
  }));
  assert.ok(results.some(Boolean));
});