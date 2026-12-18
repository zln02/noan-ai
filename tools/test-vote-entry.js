/* Run with Node, Playwright and Chrome. Intercept every request. Never contact a school server. */
const assert = require("node:assert/strict");
const path = require("node:path");
const {chromium} = require("playwright");
const base = "https://vote.test/studio/vote/index.html";
const dir = path.resolve(__dirname, "../studio/vote");
const errors = [];

async function open(browser, width, reducedMotion="reduce") {
  const page = await browser.newPage({
    viewport:{width,height:800}, reducedMotion, serviceWorkers:"block"
  });
  page.setDefaultTimeout(6500);
  page.on("pageerror", err => errors.push(err.message));
  await page.route("**/*", async route => {
    const url = new URL(route.request().url());
    if (url.origin !== new URL(base).origin || route.request().method() !== "GET") {
      errors.push("Unexpected network call: " + url.pathname);
      return route.abort();
    }
    if (!url.pathname.startsWith("/studio/vote/")) return route.fulfill({status:204});
    return route.fulfill({path:path.join(dir, url.pathname.slice("/studio/vote/".length))});
  });
  return page;
}

async function paper(page) {
  await page.goto(base);
  await page.click('a[href="#electronic"]');
  await page.waitForSelector('#s-title');
  assert.equal(await page.locator('#s-kind-p').count(), 0, "Do not ask the mode twice");
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.goto(base);
  await page.click('a[href="#demo"]');
  await page.waitForSelector(".air-toggle");
  assert.equal(await page.locator(".studio-orbits,.projecting,video[src]").count(),0);
  await page.click(".vs-exit");
  await page.click('[data-act="try"]');
  assert.equal(await page.locator("#setup input").count(), 1);
  for (const value of ["0123", "0000", "123456", "123456789012", "123", "123a", "12 34"]) {
    await page.fill("#setup input", value);
    assert.equal(await page.inputValue("#setup input"),value);
    assert.equal(await page.locator("#setup input").evaluate(n=>n.checkValidity()), /^\d{4,}$/.test(value));
  }
  await page.click("#setup button[type=submit]");
  assert.equal(await page.locator("#setup input:invalid").count(), 1);
  await page.click('[data-act="cancel"]');
  await page.click('[data-act="new"]');
  assert.equal(await page.locator('#setup input[type=password]').count(), 1);
  assert.equal(await page.locator("#setup .team").count(), 2);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.click('[data-act="cancel"]');
  await page.click('a[href="#legacy"]');
  await page.click("#h-practice");
  await page.click("#b-exit");
  assert.equal(await page.evaluate(() => localStorage.getItem("schoolvote.index.v2")), null);
}

// A missing film or 3D engine must never block the count or announce early.
async function broadcast(browser) {
  const page = await open(browser, 1280, "no-preference");
  await page.route("**/opening.mp4", route => route.abort());
  await page.goto(base + "#demo");
  await page.waitForSelector(".air-toggle");
  await page.evaluate(() => document.querySelector(".vscreen").dispatchEvent(new Event("broadcast-start")));
  await page.setViewportSize({width:1280,height:720});
  await page.waitForSelector(".lane-num", {timeout:15000});
  const fits = await page.evaluate(() => {
    const bounds = selector => document.querySelector(selector).getBoundingClientRect();
    return bounds("#mast").top >= 0 && bounds(".vs-head").height === 0 &&
      bounds("#meter").bottom <= bounds(".vs-foot").top + 1;
  });
  assert.ok(fits, "The control bar must not cover the count at 720p");
  assert.equal(await page.locator(".projecting").count(), 0);
  await page.click(".tv-trigger");
  await page.waitForSelector(".tv-hold");
  assert.equal(await page.locator(".tv-victory").count(), 0);
  await page.click(".tv-trigger");
  await page.waitForSelector(".tv-victory");
  assert.match(await page.innerText(".tv-victory h1"), /기호 2번 팀 당선/);
  await page.context().close();
}

// Generate a short silent PCM fixture. Never check in or upload school recordings.
function fixture(name) {
  const data = Buffer.alloc(44+8000);
  data.write("RIFF"); data.writeUInt32LE(data.length-8,4); data.write("WAVEfmt ",8);
  data.writeUInt32LE(16,16); data.writeUInt16LE(1,20); data.writeUInt16LE(1,22);
  data.writeUInt32LE(8000,24); data.writeUInt32LE(16000,28);
  data.writeUInt16LE(2,32); data.writeUInt16LE(16,34);
  data.write("data",36); data.writeUInt32LE(8000,40);
  return {name:name+".wav",mimeType:"audio/wav",buffer:data};
}

async function recordings(browser) {
  const page = await open(browser, 1280);
  await page.goto(base + "#demo");
  await page.click(".air-toggle");
  await page.waitForSelector(".air-silent");
  const tracks = "tie turn ten five close quarter ready start live half late review win1 win2 win".split(" ").map(fixture);
  assert.equal(tracks.length, 15);
  const input = page.locator(".air-recordings");
  const response = page.locator(".air-source");
  await input.setInputFiles(tracks.slice(1));
  assert.match(await response.innerText(), /빠진 녹음/);
  await input.setInputFiles(tracks);
  await page.waitForSelector(".air-start:visible");
  assert.match(await page.innerText(".air-feedback"), /15개 연결됨/);
  await input.setInputFiles([tracks[1], ...tracks.slice(1)]);
  assert.match(await response.innerText(), /중복.*이전 녹음 유지/);
  await page.click(".air-toggle");
  await page.waitForSelector(".air-caption:visible");
  assert.equal(await page.innerText(".air-caption strong"), "내 녹음");
  assert.ok(await page.isDisabled(".air-bundle"));
  await page.click(".air-toggle");
  await page.click(".air-mix");
  await page.reload();
  await page.waitForSelector(".air-toggle:enabled");
  assert.match(await page.textContent(".air-feedback"), /15개 연결됨/);
  await page.click(".air-mix");
  await page.click(".air-forget");
  await page.waitForSelector(".air-silent");
  await page.reload();
  await page.waitForSelector(".air-toggle:enabled");
  assert.match(await page.textContent(".air-feedback"), /미연결/);
  await page.click(".air-toggle");
  await page.click(".air-silent");
  await page.click(".tv-trigger");
  await page.click(".tv-trigger");
  assert.equal(await page.locator(".tv-victory").count(),0);
  await page.click(".tv-trigger");
  await page.waitForSelector(".tv-victory");
  await page.context().close();
}

// A loopback-only fixture uses the in-memory fixtures, never operator files.
async function localKit(browser, missing) {
  const page = await browser.newPage({viewport:{width:1280,height:720}, reducedMotion:"reduce", serviceWorkers:"block"});
  page.on("pageerror", err => errors.push(err.message));
  const calls = [];
  const origin = "http://127.0.0.1:8241";
  const html = require("node:fs").readFileSync(path.join(dir,"index.html"),"utf8")
    .replace('<script src="broadcast-audio.js"', '<script data-voice="clova" src="broadcast-audio.js"');
  await page.route("**/*", route=>{
    const {origin:site,pathname} = new URL(route.request().url());
    if (site!==origin || !pathname.startsWith("/studio/vote/")) return route.abort();
    const file = pathname.slice("/studio/vote/".length);
    if (file==="index.html") return route.fulfill({contentType:"text/html",body:html});
    if (file.startsWith("booth/")) {
      calls.push(file);
      if (missing && file==="booth/win2.mp3") return route.fulfill({status:404});
      return route.fulfill({contentType:"audio/wav",body:fixture("silent").buffer});
    }
    return route.fulfill({path:path.join(dir,file)});
  });
  await page.goto(origin+"/studio/vote/index.html#demo");
  await page.waitForSelector(".air-toggle:enabled",{timeout:7500});
  const voice = await page.textContent(".air-feedback");
  if (missing) {
    assert.match(voice,/미연결/);
    assert.equal(await page.textContent(".air-short"),"미연결");
  } else {
    assert.match(voice,/15개 연결됨/);
    assert.equal(new Set(calls).size,15);
    await page.click(".air-toggle");
    await page.waitForFunction(()=>document.querySelector(".air-caption").hidden===false);
    assert.equal(await page.textContent(".air-caption strong"), "내 녹음");
    await page.click(".tv-trigger");
    await page.click(".tv-trigger");
    assert.equal(await page.locator(".tv-victory").count(),0);
    await page.click(".tv-trigger");
    await page.waitForSelector(".tv-victory");
    assert.match(await page.textContent(".rink-summary .elected"),/기호 2번/);
    assert.equal(await page.locator(".rink-summary .elected").count(),1);
  }
  await page.context().close();
}

async function booth(page) {
  const pin = page.viewportSize().width < 400 ? "0000" : "012345678901"; // throwaway, local browser only
  await page.click("#h-elect");
  await page.click("#i-skip");
  await page.fill("#s-title", "기표소 동작 확인");
  await page.click("#wz-next");
  await page.locator("[data-f=name]").first().fill("햇살");
  await page.locator("[data-f=name]").last().fill("달빛");
  await page.click("#wz-next");
  await page.click(".wz .more summary");
  await page.check("#s-staffon");
  assert.equal(await page.locator("#s-staff,#s-board").count(), 0);
  await page.fill("#s-pin", pin);
  await page.fill("#s-pin2", pin);
  await page.click("#wz-next");
  for (const box of await page.locator("[data-chk]").all()) await box.check();
  await page.click("#s-start");
  await page.click("#ov [data-y]");
  await page.click("#ov [data-n]");
  await page.click("#w-go");
  for (const digit of pin) await page.locator(".keys button").filter({hasText:digit}).click();
  await page.click("#ov .pad > .btn");
  await page.waitForSelector(".rowb");
  assert.equal(await page.locator("#b-board").count(), 0);
}

(async () => {
  const browser = await chromium.launch({channel:process.env.PW_CHANNEL || "chrome",args:["--mute-audio"]});
  try {
    for (const width of [320,1280]) {
      const page = await open(browser, width);
      await paper(page);
      await booth(page);
      await page.context().close();
    }
    await broadcast(browser);
    await recordings(browser);
    await localKit(browser, false);
    await localKit(browser, true);
    assert.deepEqual(errors, []);
    console.log("PASS · preview returns to paper channel, single PIN, offline booth, 320/1280px, reduced motion and media fallback, voice selection, reset and complete local kit");
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
