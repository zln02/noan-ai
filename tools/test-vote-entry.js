/* Run with Node, Playwright and Chrome. Intercept every request. Never contact a school server. */
const assert = require("node:assert/strict");
const path = require("node:path");
const {chromium} = require("playwright");
const base = "https://vote.test/studio/vote/index.html";
const dir = path.resolve(__dirname, "../studio/vote");
const errors = [];
const fs = require("node:fs");
const cache = fs.readFileSync(path.resolve(dir,"../sw.js"),"utf8");
const offline = fs.readFileSync(path.resolve(dir,"../offline.js"),"utf8");
assert.equal(offline.match(/expectedVersion = '([^']+)'/)[1],cache.match(/CACHE_VERSION = '([^']+)'/)[1]);
assert.ok(cache.includes("'vote/desk.css'"));
assert.ok(fs.readFileSync(path.resolve(dir,"../index.html"),"utf8").includes('id="student-election"'));

async function open(browser, width, reducedMotion="reduce") {
  const page = await browser.newPage({
    viewport:{width,height:800}, reducedMotion, serviceWorkers:"block"
  });
  page.setDefaultTimeout(6500);
  page.on("pageerror", err => errors.push(err.message));
  await page.route("**/*", async route => {
    const url = new URL(route.request().url());
    if (url.pathname === "/rest/v1/rpc/vote_lobby") {
      const headers={"access-control-allow-origin":"*","access-control-allow-headers":"authorization,apikey,content-type","access-control-allow-methods":"POST, OPTIONS"};
      if (route.request().method()==="OPTIONS") return route.fulfill({status:204,headers});
      assert.deepEqual(route.request().postDataJSON(),{p:{op:"list"}});
      return route.fulfill({json:{ok:true,channel:null},headers});
    }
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
  assert.equal(await page.getAttribute(".speech-link","href"), "speech.html");
  assert.equal(await page.getAttribute(".studio-back","href"), "../index.html#student-election");
  await page.waitForFunction(()=>document.querySelector(".preview img")?.naturalWidth>0);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.click('a[href="#electronic"]');
  await page.waitForSelector('#s-title');
  assert.equal(await page.locator('#s-kind-p').count(), 0, "Do not ask the mode twice");
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.goto(base);
  await page.click('a[href="#demo"]');
  await page.waitForSelector(".air-toggle");
  assert.equal(await page.locator(".studio-orbits,.projecting,video[src]").count(),0);
  assert.equal(await page.locator("#wipe").isVisible(), false);
  await page.click(".vs-exit");
  assert.doesNotMatch(await page.title(), /CLOVA Dubbing/);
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

// Sample the actual rail pixels, including a correction and a full restart.
async function rinkLights(browser) {
  const page = await open(browser, 1280);
  await page.addScriptTag({path:path.join(dir, "rink-light.js")});
  const changes = [0, 1, 31, 32, 31, 63, 0];
  const visible = await page.evaluate(totals => {
    const light = window.createRinkLight();
    const rink = document.createElement("canvas");
    rink.width = 1600;
    rink.height = 603;
    const context = rink.getContext("2d", {willReadFrequently:true});
    return totals.map((total, t) => {
      context.clearRect(0, 0, rink.width, rink.height);
      light(context, t, "wide", 0, 1, 1, 0, {expected:63, total, reduced:true});
      const line = context.getImageData(0, 254, rink.width, 1).data;
      return Array.from({length:63}, (_, i) => line[4 * Math.round(224 + i * 1152 / 62) + 1] > 150);
    });
  }, changes);
  assert.deepEqual(visible, changes.map(n => Array.from({length:63}, (_, i) => i < n)));
  await page.context().close();
}

// A missing film or 3D engine must never block the count or announce early.
async function broadcast(browser) {
  const page = await open(browser, 1280, "no-preference");
  const sheets = new Set();
  page.on("response", r => {
    const name = new URL(r.url()).pathname;
    if (/\/track\/racer-[12]\.webp$/.test(name) && r.ok()) sheets.add(name);
  });
  await page.route("**/opening.mp4", route => route.abort());
  await page.goto(base);
  await page.click("a.preview");
  await page.waitForSelector('.air-toggle[aria-pressed="true"]', {timeout:15000});
  assert.equal(await page.innerText(".tv-trigger"), "개표 시작");
  assert.ok(await page.isVisible("#standby"));
  assert.equal(await page.locator("#standby .school-sign").innerText(), "노안중학교");
  assert.ok(await page.locator(".air-caption").isHidden());
  await page.click(".tv-trigger");
  await page.setViewportSize({width:1280,height:720});
  await page.waitForSelector(".lane-num", {timeout:15000});
  assert.equal(await page.innerText("#mast small b"), "연습 방송");
  assert.match(await page.textContent(".air-score"), /개표 중/);
  assert.equal(sheets.size, 2, "Both racers need a fallback when Three.js is unavailable");
  const fits = await page.evaluate(() => {
    const bounds = selector => document.querySelector(selector).getBoundingClientRect();
    return bounds("#mast").top >= 0 && bounds(".vs-head").height === 0 &&
      bounds("#meter").bottom <= bounds(".vs-foot").top + 1;
  });
  assert.ok(await page.evaluate(() => {
    const meter = document.querySelector('#meter').getBoundingClientRect();
    return ['#count b','#ratio b'].every(selector => {
      const number = document.querySelector(selector);
      const box = number.getBoundingClientRect();
      return parseFloat(getComputedStyle(number).fontSize) >= meter.width * .034 &&
        box.top >= meter.top - 1 && box.bottom <= meter.bottom + 1;
    });
  }), 'Both paper counts must remain prominent and fit the band');
  assert.ok(fits, "The control bar must not cover the count at 720p");
  assert.equal(await page.locator(".projecting").count(), 0);
  await page.waitForFunction(() => document.getElementById("wipe").dataset.cut === "launch",
    null, {timeout:18000});
  await page.click(".tv-trigger");
  await page.waitForSelector(".tv-hold");
  assert.equal(await page.textContent("#confirm strong"), "선관위 최종 확인 중");
  assert.equal(await page.textContent("#flag"), "");
  assert.ok(await page.locator("#audit-art").isVisible());
  assert.equal(await page.textContent("#result"), "");
  assert.equal(await page.textContent("#count"), "개표 63 / 63장");
  assert.ok(await page.isHidden("#match"));
  assert.equal(await page.evaluate(() => document.getElementById("wipe").getAnimations({subtree:true}).length), 0);
  assert.equal(await page.locator(".tv-victory").count(), 0);
  await page.click(".tv-trigger");
  await page.waitForSelector("#stage[data-mode=announce]");
  assert.ok(await page.locator("#audit-art").isHidden());
  assert.equal(await page.textContent(".air-caption span"),"학생회 임원 선거 결과입니다.");
  assert.ok((await page.textContent(".studio-credit")).includes("CLOVA Dubbing"));
  assert.equal(await page.textContent("#confirm strong"), "선관위 확인 완료");
  assert.equal(await page.textContent("#result"), "");
  assert.equal(await page.locator(".lane-num").count(), 0);
  await page.waitForSelector(".tv-victory");
  assert.equal(await page.locator("#wipe").getAttribute("data-cut"), "gold");
  assert.match(await page.innerText(".tv-victory h1"), /기호 2번 팀 당선/);
  assert.deepEqual(await page.locator(".champions strong").allTextContents(), ["구름","바람","하늘"]);
  assert.match(await page.textContent("#result"), /무효 1표/);
  assert.deepEqual(await page.locator("#result .tally-team strong").allTextContents(), ["30표","32표"]);
  assert.deepEqual(await page.locator("#result .tally-team em").allTextContents(), ["48.4%","51.6%"]);
  assert.equal(await page.textContent("#result .elected b"), "기호 2번");
  assert.match(await page.textContent("#result .tally-total"), /총 63장유효 62표/);
  await page.context().close();
}

// Load the same public clips as the projector, including when storage is empty.
async function recordings(browser) {
  const page = await open(browser, 1280);
  const audio = [];
  // Inspect the actual Web Audio source, not just the label in the control.
  await page.addInitScript(() => {
    const play = AudioBufferSourceNode.prototype.start;
    window.musicStarts = [];
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.buffer?.duration > 270) window.musicStarts.push([args[1],this.loop,this.loopStart,this.loopEnd]);
      return play.apply(this,args);
    };
  });
  page.on("request", r=>{if (r.url().endsWith(".mp3")) audio.push(new URL(r.url()).pathname);});
  await page.goto(base);
  assert.deepEqual(audio, []);
  await page.click("a.preview");
  await page.waitForSelector('.air-toggle[aria-pressed="true"]', {timeout:15000});
  assert.equal(await page.locator(".voice-credit").count(), 0);
  assert.doesNotMatch(await page.locator(".vscreen").innerHTML(), /조수빈/);
  assert.match(await page.title(), /CLOVA Dubbing/);
  assert.match(await page.getAttribute('meta[name="description"]', "content"), /#클로바더빙 #조수빈/);
  assert.ok(await page.evaluate(() => {
    const layer = id => +getComputedStyle(document.getElementById(id)).zIndex;
    return layer("wipe") < layer("print");
  }), "Cuts must remain behind live scores and headlines");
  assert.ok(!audio.some(file=>file.endsWith("/pair.mp3")));
  assert.equal(audio.length,38);
  assert.equal(new Set(audio).size,38);
  assert.ok(audio.every(file=>file.startsWith("/studio/vote/broadcast/")));
  assert.equal(await page.locator(".air-dock input[type=file]").count(), 0);
  assert.match(await page.textContent(".air-feedback"), /해설 음성 37개 연결됨/);
  assert.match(await page.textContent(".air-score"), /대기 음악/);
  assert.deepEqual(await page.evaluate(()=>musicStarts), [[0,true,4,49]]);
  assert.equal(await page.getAttribute("#stage","data-total"),"0");
  assert.ok(await page.locator(".air-caption").isHidden());
  await page.click(".tv-trigger");
  await page.waitForSelector(".air-caption:visible");
  assert.equal(await page.innerText(".air-caption strong"), "해설");
  // Reduced motion previews intentionally jump to the close race at 32/63.
  assert.deepEqual(await page.evaluate(()=>musicStarts.map(m=>m[0])),[0,129]);
  await page.click(".air-toggle");
  assert.equal(await page.getAttribute(".air-toggle","aria-pressed"), "false");
  await page.click(".air-mix");
  await page.click(".air-start");
  await page.waitForSelector('.air-toggle[aria-pressed="true"]');
  await page.click(".tv-trigger");
  assert.equal(await page.locator(".tv-victory").count(),0);
  await page.click(".tv-trigger");
  await page.waitForSelector(".tv-victory");
  assert.match(await page.textContent(".rink-summary .elected"),/기호 2번/);
  await page.context().close();
}

async function missingSound(browser, all) {
  const page = await open(browser,320);
  const pattern = all ? "**/broadcast/*.mp3" : "**/broadcast/duel.mp3";
  await page.route(pattern,r=>r.fulfill({status:404}));
  await page.goto(base+"#demo");
  await page.waitForSelector(".air-retry:not([hidden])",{state:"attached",timeout:15000});
  assert.match(await page.textContent(".air-feedback"),all ? /못했어요/ : /36개 연결됨/);
  await page.click(".air-mix");
  if (all) {
    await page.click(".air-silent");
    await page.click(".tv-trigger");
    await page.waitForSelector("#stage .lane-num");
    assert.equal(await page.locator("#stage[data-win]").count(),0);
  } else {
    await page.unroute(pattern);
    await page.click(".air-retry");
    await page.waitForFunction(()=>document.querySelector(".air-feedback").textContent.includes("37개 연결됨"));
    assert.ok(await page.isHidden(".air-retry"));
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
    await rinkLights(browser);
    await broadcast(browser);
    await recordings(browser);
    await missingSound(browser, false);
    await missingSound(browser, true);
    assert.deepEqual(errors, []);
    console.log("PASS · preview returns to paper channel, single PIN, offline booth, 320/1280px, reduced motion and media fallback, one-click audio, retry and silent mode");
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
