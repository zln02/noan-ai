/* Browser exercise with fake papers. Every route, including POSTs, is local.
   Run after installing Playwright, with PW_ENGINE=webkit for the second engine. */
const {chromium,webkit}=require("playwright");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const engine=process.env.PW_ENGINE==="webkit"?webkit:chromium;
const base="https://vote.test/studio/vote/index.html";
const root=path.resolve(__dirname,"..");
const pin="372184"; // Only the local mock accepts this value.
const operators=new Map(), errors=[];
let election,adminKey,helperKey,entry,featured,displayBox;
let others=[];
function listing(p){
  if(p.op==="list")return {ok:true,channels:[...others,...(featured?[featured]:[])],channel:featured||null};
  if(p.op==="create"){
    const room=reply(p);
    assert(!p.practice&&room.mine.admin);
    featured={school:p.school,title:p.title,ref:p.id.slice(-5).toUpperCase(),tag:p.tag,phase:"ready"};
    entry={code:p.code,salt:p.salt,box:p.box};
    displayBox={ok:true,box:p.wall_box,salt:p.wall_salt};
    return {...room,code:p.code};
  }
  if(p.op==="edit"){
    assert(operators.get(p.device)?.admin&&p.version===election.version);
    election.labels=p.labels;
    election.version++;
    Object.assign(featured,{school:p.school,title:p.title});
    return reply({...p,op:"read"});
  }
  if(!featured||featured.tag!==p.tag||p.pin!==pin)return {ok:false,reason:"denied"};
  if(p.op==="wall")return displayBox;
  assert.equal(p.op,"chair");
  return {...lookup({op:"open",pin,code:entry.code}),code:entry.code};
}
function lookup(p){
  const denied={ok:false,reason:"denied"};
  if(p.op==="open")return p.pin===pin&&entry?.code===p.code ? {ok:true,salt:entry.salt,box:entry.box}:denied;
  if(!operators.get(p.device)?.admin||p.admin!==adminKey)return denied;
  if(p.op==="register"){
    assert.match(p.code,/^\d{8}$/);
    assert.equal(p.pin,undefined);
    assert.ok(!p.box.includes(adminKey));
    entry=p;
  }
  return {ok:true,code:entry?.code||null};
}
function reply(p){
  if(p.op==="create"){
    adminKey=p.admin; helperKey=p.join;
    election={ok:true,phase:"ready",practice:p.practice,eligible:p.eligible,labels:p.labels,
      version:1,epoch:0,signed:0,papers:0,paused:false,counts:[0,0,0,0],
      expires:new Date(Date.now()+3600000).toISOString()};
  }
  if(p.op==="create"||p.op==="join"){
    const admin=adminKey===p.admin;
    if(p.pin!==pin||(!admin && helperKey!==p.join)) return {ok:false,reason:"pin"};
    operators.set(p.device,{admin,num:operators.size+1,seq:0,subtotal:0,undo:null});
  }
  const mine=operators.get(p.device);
  if(!mine) return {...election,counts:election.phase==="review"?null:election.counts,updated:new Date()};
  if(["pause","resume","revise"].includes(p.op)){
    assert(mine.admin && p.version===election.version);
    if(p.op==="revise"){
      if(p.pin!==pin)return {ok:false,reason:"pin"};
      assert(election.paused && p.papers===p.signed && p.reason==="recount");
      election.papers=election.signed=p.papers;
    }else election.paused=p.op==="pause";
    election.version++;
  }
  if(["start","review","announce","reopen"].includes(p.op)){
    if(!mine.admin) throw Error("Counter attempted to manage a room");
    if(p.op==="announce" && p.pin!==pin) return {ok:false,reason:"pin"};
    election.phase={start:"counting",review:"review",announce:"announced",reopen:"counting"}[p.op];
    if(p.op==="start"){election.papers=p.papers;election.signed=p.signed;}
    election.version++;
  }
  if(p.op==="count"){
    const i=["a","b","invalid","hold"].indexOf(p.kind);
    assert.ok(i>=0);assert.equal(p.seq,mine.seq+1);
    election.counts[i]++;election.version++;
    Object.assign(mine,{seq:p.seq,subtotal:mine.subtotal+1,event:p.event,undo:i+1});
  }
  return {...election,mine,updated:new Date(),devices:mine.admin?Array.from(operators.values(),o=>[o.num,o.subtotal]):undefined};
}
async function open(browser,url,width){
  const page=await browser.newPage({serviceWorkers:"block",viewport:{width,height:844},reducedMotion:"reduce",
    hasTouch:width<500,isMobile:width<500});
  page.setDefaultTimeout(22000);
  page.on("pageerror",e=>errors.push(e.message));
  await page.addInitScript(()=>Object.defineProperty(navigator,"clipboard",{value:{writeText:async v=>{window.saved=v}}}));
  await page.route("**/*",async r=>{
    const req=r.request(), u=new URL(req.url());
    if(["/rest/v1/rpc/vote_room","/rest/v1/rpc/vote_room_revise","/rest/v1/rpc/vote_room_access","/rest/v1/rpc/vote_lobby"].includes(u.pathname)) {
      const headers={"access-control-allow-origin":"*","access-control-allow-headers":"*","access-control-allow-methods":"POST, OPTIONS"};
      headers["access-control-allow-headers"]="authorization,apikey,content-type";
      if(req.method()==="OPTIONS")return r.fulfill({status:204,headers});
      const args=req.postDataJSON().p;
      if(u.pathname.endsWith("_lobby"))return r.fulfill({json:listing(args),headers});
      if(u.pathname.endsWith("_access"))return r.fulfill({json:lookup(args),headers});
      if(u.pathname.endsWith("_revise"))args.op="revise";
      return r.fulfill({json:reply(args),headers});
    }
    if(u.origin!=="https://vote.test" || req.method()!=="GET") {errors.push(u.pathname);return r.abort();}
    const file=path.join(root,u.pathname);
    if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!file.startsWith(root+"/studio/vote/"))
      return r.fulfill({status:204});
    return r.fulfill({path:file});
  });
  await page.goto(url);return page;
}
async function check(page,name){
  await page.evaluate(()=>document.fonts.ready);
  const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
  assert.ok(overflow<=1,name+" overflows by "+overflow+"px");
  if(process.env.TEST_SHOTS)await page.screenshot({path:path.join(process.env.TEST_SHOTS,name+".png")});
}
(async()=>{
  const browser=await engine.launch(engine===chromium?{channel:"chrome",args:["--mute-audio"]}:{executablePath:process.env.PW_WEBKIT});
  try{
    const pc=await open(browser,base+"#try",1280);
    await pc.fill("#setup input",pin);
    await pc.click("#setup [type=submit]");
    await pc.waitForSelector("#display");
    const chair=pc.url();
    const wall=await pc.getAttribute("#display","href");
    const act=a=>'[data-act="'+a+'"]';
    assert.ok(entry?.code);
    await pc.click("#room-number");
    assert.ok((await pc.innerText("#room-number")).includes(entry.code));
    await pc.click("#room-number");
    for(const width of [1280,390,320]){
      const school=await open(browser,base,width);
      await check(school,"home"+width);
      const code="#access [name=code]",pass="#access [name=pin]";
      assert.equal(await school.locator("#display,.lineup").count(),0);
      await school.fill(code,"111");
      await school.fill(pass,pin);
      await school.click("#access button");
      assert.match(await school.innerText("#access-note"),/8자리/);
      await school.fill(code,entry.code.slice(0,4)+" "+entry.code.slice(4));
      await school.fill(pass,"5555");
      await school.press(pass,"Enter");
      await school.waitForFunction(()=>document.querySelector("#access-note")?.innerText.includes("5번"));
      assert.equal(await school.inputValue(pass),"");
      assert.equal(await school.locator("#display,.lineup").count(),0);
      await school.fill(pass,pin);
      await school.click("#access button");
      await school.waitForSelector("#display");
      assert.equal(school.url(),base);
      assert.equal(await school.getAttribute("#display","href"),wall);
      assert.equal(await school.locator(".lineup").count(),2);
      assert.equal(await school.evaluate(()=>localStorage.getItem("paper.room.recent.v1")),null);
      assert.ok(await school.evaluate(()=>!Object.keys(sessionStorage).some(k=>k.endsWith(".active"))));
      await school.click(act("lock"));
      await school.waitForSelector("#access");
      assert.equal(await school.inputValue(pass),"");
      assert.equal(await school.inputValue(code),"");
      assert.equal(await school.locator("#display,.lineup").count(),0);
      await school.close();
    }
    console.log("PASS first-screen entry, 1280 / 390 / 320, wrong PIN, same wall, shared computer lock");
    await pc.bringToFront();
    pc.once("dialog",d=>d.accept());
    await pc.click("#school-copy");
    const direct=await pc.evaluate(()=>saved);
    assert.ok(direct.startsWith(base+"#school="));
    const decoded=Buffer.from(direct.split("=")[1],"base64url").toString("hex");
    assert.equal(decoded,wall.split("=")[1].replace(".","")+entry.code);
    // Use an isolated featured listing. No candidate names, channel number or
    // viewer capability belong in the listing, page URL, or browser history.
    const crypto=require("node:crypto");
    featured={tag:"b".repeat(32),school:"새봄학교",title:"학생회 임원 선거",phase:"ready",paused:false};
    const salt="f".repeat(32);
    const key=crypto.pbkdf2Sync(pin,"paper-entry-v1:"+featured.tag+":"+salt,600000,32,"sha256");
    const iv=crypto.randomBytes(12), cipher=crypto.createCipheriv("aes-256-gcm",key,iv);
    const raw=JSON.stringify({id:decoded.slice(0,32),screen:decoded.slice(32,96)});
    const box=Buffer.concat([iv,cipher.update(raw),cipher.final(),cipher.getAuthTag()]).toString("base64url");
    displayBox={ok:true,salt,box};
    for(const width of [1280,390,320]){
      const home=await open(browser,base,width);
      await home.waitForSelector("#listing-chair");
      await check(home,"listing"+width);
      assert.match(await home.innerText("#listing"),/개표 대기 중/);
      assert.equal(await home.isVisible("#access"),false);
      assert.ok(!((await home.innerText("body")).includes(entry.code)));
      await home.click("#listing-chair");
      await check(home,"listingPIN"+width);
      await home.fill("#listing-entry input","9999");
      await home.press("#listing-entry input","Enter");
      await home.waitForFunction(()=>document.querySelector("#listing-error")?.textContent.includes("5번"));
      assert.equal(await home.inputValue("#listing-entry input"),"");
      await home.fill("#listing-entry input",pin);
      await home.click("#listing-wall");
      assert.equal(await home.inputValue("#listing-entry input"),"");
      const before=operators.size;
      if(width===1280){
        await home.fill("#listing-entry input",pin);
        await home.click("#listing-entry button");
        await home.waitForSelector("#match");
        assert.equal(home.url(),base);
        assert.equal(await home.locator("#start,#access,.lineup,#listing").count(),0);
        assert.equal(operators.size,before);
        assert.ok(await home.evaluate(()=>!Object.keys(localStorage).some(k=>k.startsWith("paper."))));
        await home.click(".vs-exit");
        await home.waitForSelector("#listing-chair");
        assert.equal(await home.isVisible("#listing-entry"),false);
      }else{
        await home.click("#listing-chair");
        await home.fill("#listing-entry input",pin);
        await home.click("#listing-entry button");
        await home.waitForSelector("#start");
        assert.equal(home.url(),base);
        assert.equal(await home.getAttribute("#display","href"),wall);
        await home.click(act("lock"));
        await home.waitForSelector("#listing-chair");
        assert.equal(await home.isVisible("#listing-entry"),false);
      }
      await home.close();
    }
    const change=await open(browser,base,390);
    await change.waitForSelector("#listing");
    const refresh=()=>change.evaluate(()=>window.dispatchEvent(new Event("online")));
    featured.phase="counting";
    await refresh();
    await change.waitForFunction(()=>document.querySelector("#listing-phase").dataset.state==="counting");
    featured.paused=true;
    await refresh();
    await change.waitForFunction(()=>document.querySelector("#listing-phase").dataset.state==="paused");
    featured=null;
    await refresh();
    await change.waitForSelector("#access");
    assert.ok(await change.isHidden("#listing"));
    await change.close();
    console.log("PASS public home, mobile single PIN, wall without devices or keys, phase updates and removal");
    const priorDevices=operators.size;
    const mismatch=await open(browser,base+"#school="+Buffer.from("0".repeat(32)+decoded.slice(32),"hex").toString("base64url"),390);
    await mismatch.click("#school-chair");
    await mismatch.fill("#access [name=pin]",pin);
    await mismatch.click("#access button");
    await mismatch.waitForFunction(()=>document.querySelector("#access-note")?.textContent.includes("선관위 QR"));
    assert.equal(await mismatch.locator("#start,#display").count(),0);
    await mismatch.close();
    const lobby=await open(browser,direct,1280);
    await lobby.waitForSelector("#school-wall");
    assert.match(await lobby.innerText("#school-phase"),/연습 · 개표 대기 중/);
    assert.equal(await lobby.locator("#display,.lineup,#access [name=code]").count(),0);
    assert.ok(await lobby.isHidden("#access"));
    assert.ok(!(await lobby.innerText("body")).includes("해님"));
    assert.equal(await lobby.getAttribute("#school-wall","href"),wall);
    await check(lobby,"school1280");
    await lobby.evaluate(()=>dispatchEvent(new Event("offline")));
    assert.match(await lobby.innerText("#school-phase"),/연결 중/);
    await lobby.evaluate(()=>dispatchEvent(new Event("online")));
    await lobby.waitForFunction(()=>document.querySelector("#school-phase").dataset.state==="ready");
    await lobby.click("#school-wall");
    await lobby.waitForSelector(".vscreen");
    assert.equal(lobby.url(),wall);
    assert.equal(await lobby.locator("#school-chair,#access,#start,#school-copy").count(),0);
    assert.equal(operators.size,priorDevices);
    await lobby.close();
    const bad=await open(browser,direct.slice(0,-1),390);
    await bad.waitForSelector(".sheet h1");
    assert.equal(await bad.locator("#access,#school-wall").count(),0);
    await bad.close();
    for(const width of [390,320]){
      const device=await open(browser,direct,width);
      await device.waitForSelector("#school-chair");
      await check(device,"school"+width);
      await device.tap("#school-chair");
      await check(device,"school-pin"+width);
      const pass="#access [name=pin]";
      assert.equal(await device.locator("#access input").count(),1);
      await device.fill(pass,"5555");
      await device.tap("#access button");
      await device.waitForFunction(()=>document.querySelector("#access-note")?.textContent.includes("5번"));
      assert.equal(await device.inputValue(pass),"");
      assert.equal(await device.locator("#start,.lineup").count(),0);
      await device.fill(pass,pin);
      await device.press(pass,"Enter");
      await device.waitForSelector("#start");
      assert.equal(await device.getAttribute("#display","href"),wall);
      assert.equal(await device.evaluate(()=>localStorage.getItem("paper.room.recent.v1")),null);
      await device.tap(act("lock"));
      await device.waitForSelector("#school-chair");
      assert.ok(await device.isHidden("#access"));
      assert.equal(await device.inputValue(pass),"");
      await device.close();
    }
    console.log("PASS school link, screen without PIN, committee PIN, lock and broken link");
    await pc.bringToFront();
    await pc.click(act("qr-chair"));
    await pc.waitForSelector("#code svg");
    await pc.click(act("copy-chair"));
    assert.ok((await pc.evaluate(()=>saved))===chair);
    await pc.click(act("qr"));
    await pc.click(act("copy-scan"));
    const scan=await pc.evaluate(()=>saved);
    assert.ok(scan.includes("#scan=")&&scan!==chair);
    await pc.click(act("hide-code"));
    assert.equal(await pc.locator("#code svg").count(),0);
    await check(pc,"connect");
    const phone=await open(browser,chair,390);
    const helper=await open(browser,scan,320);
    for(const p of [phone,helper]){
      await p.bringToFront();
      await p.fill("#entry input",pin);
      await p.tap("#entry button");await p.waitForSelector("#signal");
      await check(p,p===helper?"helper":"chair");
    }
    assert.equal(await helper.locator(".device-links,#decision,#start,#room-number,#school-copy").count(),0);
    await phone.bringToFront();
    const startButton=await phone.locator("#start button").boundingBox();
    assert.ok(startButton.y+startButton.height<=phone.viewportSize().height, "start fits first phone screen");
    const papersBefore=await phone.inputValue("#start [name=papers]");
    await phone.fill("#start [name=papers]","1");
    assert.ok(await phone.isDisabled("#start button"));
    await phone.fill("#start [name=papers]",papersBefore);
    // Start one short and correct the number after two ballots, from the chair phone.
    await phone.fill("#start [name=signed]","4");
    await phone.fill("#start [name=papers]","4");
    await phone.check("#start input[type=checkbox]");
    await phone.tap("#start button");
    await phone.waitForSelector(act("a"));
    await helper.bringToFront();
    await helper.waitForSelector(act("b"));
    const running=await open(browser,direct,390);
    await running.waitForSelector("#school-phase");
    assert.match(await running.innerText("#school-phase"),/개표 중/);
    await running.close();
    const screen=await open(browser,wall,1280);
    await screen.waitForSelector("#match");
    await check(phone,"count");
    // Exercise long Korean labels with a single synthetic roster. The next
    // confirmed snapshot rebuilds the real names from the mock response.
    await screen.evaluate(async()=>{
      await document.fonts.ready;
      const names=["햇살","반짝별","은하수별","하늘빛구름","바람개비","푸른바다"];
      document.querySelectorAll("#match .members strong").forEach((n,i)=>n.textContent=names[i]);
    });
    await screen.setViewportSize({width:1366,height:768});
    await screen.waitForFunction(()=>{
      const items=Array.from(document.querySelectorAll("#match .members :is(span,strong)"));
      return items.length===12 && items.every(item=>{
        const rect=item.getBoundingClientRect(), box=item.parentElement.getBoundingClientRect();
        return rect.width>0 && rect.left>=box.left-1 && rect.right<=box.right+1;
      });
    });
    await screen.setViewportSize({width:1280,height:844});
    const steps=[[phone,"a"],[helper,"b"],[phone,"a"],[helper,"b"],[phone,"b"]];
    for(const [index,[p,a]] of steps.entries()){
      if(index===2){
        await phone.bringToFront();
        await phone.waitForFunction(()=>document.querySelector("#total").textContent==="전체 2 / 4장");
        assert.equal(await helper.locator("#revision").count(),0);
        await phone.tap("#revision summary");
        await phone.tap("#revise-stop button");
        await phone.waitForSelector("#revise input[name=signed]");
        const field=name=>"#revise [name="+name+"]";
        await phone.fill(field("signed"),"1");
        await phone.fill(field("papers"),"1");
        assert.match(await phone.innerText("#revise-preview"),/이미 2장/);
        await phone.fill(field("signed"),"5");
        assert.match(await phone.innerText("#revise-preview"),/달라요/);
        await phone.fill(field("papers"),"5");
        await phone.selectOption(field("reason"),"recount");
        await phone.check(field("agreed"));
        await phone.fill(field("pin"),"1111");
        await phone.press(field("pin"),"Enter");
        assert.equal(election.papers,4);
        await phone.tap("#revise button");
        await phone.waitForSelector("#revise-error:not([hidden])");
        assert.equal(election.papers,4);
        assert.equal(await phone.inputValue(field("pin")),"");
        await phone.fill(field("pin"),pin);
        await check(phone,"revision");
        await phone.tap("#revise button");
        await phone.waitForSelector("#revised:not([hidden])");
        assert.equal(election.papers,5);
        assert(election.paused);
        assert.deepEqual(election.counts,[1,1,0,0]);
        assert.equal(await phone.getAttribute("progress","max"),"5");
        await phone.tap(act("pause"));
        await screen.bringToFront();
        await screen.waitForFunction(()=>document.querySelector("#count")?.textContent==="개표 2 / 5장");
        await phone.bringToFront();
      }
      await p.bringToFront();
      await p.tap(act(a));
      await p.waitForSelector(".saving",{state:"detached"});
    }
    await phone.waitForSelector(act("review"));
    await helper.bringToFront();
    await helper.waitForSelector("#finish");
    assert.equal(await helper.locator(act("review")).count(),0);
    await check(phone,"complete");
    await check(helper,"helper-complete");
    await screen.bringToFront();
    await screen.waitForSelector("#stage[data-total='5'][data-check]");
    assert.ok(await screen.isHidden("#match"));
    assert.equal(await screen.locator(".lane-num,.champions strong,.rink-summary .elected").count(),0);
    await phone.bringToFront();
    await phone.tap(act("review"));
    await phone.waitForSelector("#decision");
    await check(phone,"review");
    await phone.tap("#decision button");assert.equal(election.phase,"review");
    await phone.check("#decision input[type=checkbox]");
    await phone.fill("#decision input[name=pin]","1111");
    await phone.tap("#decision button");
    await phone.waitForSelector("#paper-note:not([hidden])");
    assert.equal(election.phase,"review");
    assert.equal(await screen.locator("[data-win]").count(),0);
    await phone.fill("#decision input[name=pin]",pin);
    await phone.press("#decision input[name=pin]","Enter");
    assert.equal(election.phase,"review","closing the keyboard must not publish the result");
    await phone.tap("#decision button");
    await phone.waitForSelector(act("certificates"));
    await screen.bringToFront();
    await screen.waitForSelector("#stage[data-win]");
    assert.match(await phone.innerText("h1"),/기호 2번 팀 당선/);
    assert.deepEqual(await screen.locator(".champions strong").allTextContents(),["구름","바람","하늘"]);
    await check(phone,"winner");
    await check(screen,"winner-tv");
    assert.deepEqual(election.counts,[2,3,0,0]);assert.deepEqual(errors,[]);
    await Promise.all(browser.contexts().map(c=>c.close()));
    operators.clear();entry=featured=null;
    const author=await open(browser,base+"#new",390);
    const form=(n)=>"#setup [name="+n+"]";
    await author.fill(form("eligible"),"3");
    await author.fill(form("school"),"새봄학교");
    await author.fill(form("pin"),pin);
    for(const [i,name] of ["별빛","여름","봄","하늘","파도","구름"].entries()){
      await author.fill(form("name"+Math.floor(i/3)+(i%3)),name);
    }
    await author.click("#setup [type=submit]");
    await author.waitForSelector("#display");
    const originalWall=await author.getAttribute("#display","href");
    await author.close();
    others=[{tag:"f".repeat(32),ref:"A91EF",school:"다른 학교",title:"학생회 선거",phase:"counting"}];
    const enter=async(width,role)=>{
      const page=await open(browser,base,width);
      await page.waitForSelector("#listing-select");
      assert.equal(await page.textContent("#listing-school"),others[0].school);
      await page.click("#listing-chair");
      await page.fill("#listing-entry input",pin);
      await page.selectOption("#listing-select",featured.tag);
      assert.ok(await page.isHidden("#listing-entry"));
      assert.equal(await page.inputValue("#listing-entry input"),"");
      assert.equal(await page.innerText("#listing-school"),featured.school);
      await page.evaluate(()=>dispatchEvent(new Event("online")));
      await check(page,"multi"+width);
      assert.equal(await page.inputValue("#listing-select"),featured.tag);
      await page.click("#listing-"+role);
      await page.fill("#listing-entry input",pin);
      await page.click("#listing-entry button");
      await page.waitForSelector(role==="wall"?"#match":"#start");
      assert.equal(page.url(),base);
      return page;
    };
    const tv=await enter(1280,"wall");
    const manager=await enter(320,"chair");
    assert.equal(await manager.getAttribute("#display","href"),originalWall);
    await manager.click(act("edit"));
    await manager.fill(form("title"),"학생회 선거 수정");
    await manager.fill(form("name00"),"달빛");
    await manager.click("#setup [type=submit]");
    await manager.waitForSelector("#start");
    assert.equal(featured.title,"학생회 선거 수정");
    await tv.bringToFront();
    await tv.waitForFunction(()=>document.querySelector("#match").textContent.includes("달빛"));
    await manager.bringToFront();
    await manager.fill("#start [name=signed]","3");
    await manager.fill("#start [name=papers]","3");
    await manager.check("#start input[type=checkbox]");
    await manager.click("#start button");
    await manager.click(act("a"));
    await manager.waitForFunction(()=>document.querySelector("#total").textContent==="전체 1 / 3장");
    await tv.bringToFront();
    await tv.waitForFunction(()=>document.querySelector("#match").textContent.includes("달빛")&&
      document.querySelector("#stage").dataset.total==="1");
    assert.deepEqual(election.counts,[1,0,0,0]);assert.deepEqual(errors,[]);
    console.log("PASS new real-room flow in isolated mock, choose second channel, PIN only, edit, wall and first ballot");
    console.log("PASS",engine.name(),"1280px wall and desk, 390px chair, 320px helper, 4 to 5 revision, no pre-release, PIN, announcement");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
