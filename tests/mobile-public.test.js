import test from "node:test";
import assert from "node:assert/strict";
import { resolve4 } from 'node:dns/promises';
test("Public game URL, hosting and HTTPS status", {skip:process.env.GITHUB_REF!=="refs/heads/audit/mobile-site"},async()=>{
 const pages="https://patilpranav13-coder.github.io/Profile-A-Journey-of-Curiosity-Knowledge-and-Creation/";
 await Promise.all(["pranavadventure.com","www.pranavadventure.com","patilpranav13-coder.github.io"].map(async name=>{
   try{console.log("DNS",name,await resolve4(name))}catch(e){console.log("DNS",name,e.code)}
 }));
 const statuses=await Promise.all([pages,"https://pranavadventure.com/","http://pranavadventure.com/"].map(async url=>{
  try{const response=await fetch(url,{redirect:"manual",signal:AbortSignal.timeout(12000)});
    const html=await response.text();
    console.log("Reachability",url,response.status,response.headers.get("location"),html.match(/game\.js\?v=\d+/)?.[0]);
    return response.status;
  }catch(e){console.log("Reachability",url,e.cause?.hostname||"",e.cause?.code||e.message);}
 }));
 assert.ok(statuses[0]>=200 && statuses[0]<400);
});