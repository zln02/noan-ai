/* One paper = one team. No voter identities. Separate viewing, counting and chair links. */
window.paperRoom = function ({app,esc,rand,makeKey,sha256,lockJson,unlockJson,qrSvg,boardCall,roster,
    createVoteScreen,printElectionDocument,viewPrintBallots,viewPrintRoster,validElectionPin,paperMark,roles,canShare,scenery,preview}) {
  const base = location.href.split("#")[0].split("?")[0];
  const $ = q => app.querySelector(q);
  const recentKey = "paper.room.recent.v1";
  const labels = ["a","b","invalid","hold"];
  const phaseText = {ready:"개표 준비",counting:"개표 중",review:"최종 확인",announced:"발표 완료"};
  const why = {
    changed:"다른 기기에서 먼저 처리했어요. 최신 표 수를 확인해 주세요.",
    invalid:"입력한 숫자와 기호를 다시 확인해 주세요.",
    denied:"지금은 들어갈 수 없어요. 선관위에 개표용 QR과 일시정지 여부를 확인하세요.",
    gone:"사용 기간이 지났거나 종료된 채널입니다.",
    pin:"선관위 번호가 맞지 않아요.",locked:"번호를 여러 번 틀렸어요. 2분 뒤 다시 시도하세요.",
    limit:"투표함에서 나온 장수를 모두 셌어요. 더 입력할 수 없습니다.",
    full:"접속 한도에 도달했어요. 기존에 사용하던 화면을 열어 주세요.",
    paused:"입력을 잠시 멈췄어요. 선관위에서 다시 시작할 때까지 기다려 주세요.",
    mismatch:"투표한 사람 수와 종이 수를 다시 세어 주세요.",
    network:"저장 여부를 확인하고 있어요. 다음 표를 넘기지 마세요."
  };
  const route = /^#(chair|scan|screen)=([a-f0-9]{32})\.([a-f0-9]{64})$/.exec(location.hash);
  let [,mode,id,secret] = route || [];
  const code = () => id.slice(-5).toUpperCase();
  // Derive only in the direction chair -> counter -> viewer.
  const joinKey = () => mode==="chair" ? sha256("count:"+secret) : secret;
  const viewKey = () => mode==="screen" ? secret : sha256("screen:"+joinKey());
  const link = target => base+"#"+target+"="+id+"."+(target==="screen"?viewKey():target==="scan"?joinKey():secret);
  const button = (act,text,style="",more="") => '<button type="button" data-act="'+act+'" class="'+style+'" '+more+'>'+text+'</button>';
  const input = (name,title,value="",attrs="") => '<label>'+title+'<input name="'+name+'" value="'+esc(value)+'" required '+attrs+'></label>';
  const pinField = (label="선관위 번호") => input("pin",label,"",'type="password" autocomplete="off" inputmode="numeric" pattern="[0-9]{4,}" title="숫자만 4자리 이상 입력하세요." placeholder="숫자 4자리 이상"');
  const num = 'type="number" inputmode="numeric" min="1" max="99999" step="1"';
  const submit = title => '<button class="primary wide" type="submit">'+title+'</button>';
  const field = (heading,copy) => '<h2>'+heading+'</h2><p>'+copy+'</p>';
  const api = args => boardCall("vote_room",{p:{id,device,...args}});
  const sum = s => s.counts.reduce((a,b)=>a+b,0);
  let device, data, info, busy=false, reading=false, timer, watching, pending, editVersion, readyVersion;
  let connected=false, lastAck="", stopped=false;
  const revisionReasons={entry:"처음 입력한 숫자 오류",recount:"투표지 다시 세기",register:"서명 명부 재확인"};
  const tapDelay=650;
  let cooling=false;
  const piles=()=>[...info.teams.map(t=>"기호 "+t.no+"번"),"무효표","따로 확인"];
  const key = () => "paper.v1."+id+"."+mode;
  const read = (k,store=localStorage) => {try{return JSON.parse(store.getItem(k))}catch{return null}};
  const save = (k,v,store=localStorage) => {store.setItem(k,JSON.stringify(v))};
  const recent = () => (read(recentKey)||[]).filter(x=>Date.parse(x.expires)>Date.now());
  async function deviceFor(pin, storeToken=false) {
    const encoded = new TextEncoder();
    const seed = await crypto.subtle.importKey("raw",encoded.encode(pin),"PBKDF2",false,["deriveBits"]);
    const bits = await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",iterations:210000,salt:encoded.encode(secret+id)},seed,256);
    const derived = Array.from(new Uint8Array(bits),b=>b.toString(16).padStart(2,"0")).join("");
    if(storeToken){ save(key(),await lockJson(derived,device));return }
    const old=read(key());
    if(old){
      try {return await unlockJson(derived,old)} catch { /* verify against server */ }
    }
    return makeKey();
  }
  const remember = () => save(recentKey,[{hash:location.hash,practice:data.practice,expires:data.expires,code:code(),mode},
    ...recent().filter(x=>x.hash!==location.hash)].slice(0,6));
  function message(t="") {
    const node=$("#paper-note"); if(!node) return;
    node.textContent=t; node.hidden=!t;
    if(t) node.scrollIntoView({block:"nearest"});
  }
  function nav(hash="") { history.replaceState(null,"",base+hash); location.reload() }
  function frame(content,extra="") {
    app.innerHTML='<div class="pr '+extra+'"><header><a href="'+base+'" class="brand">'+paperMark+(extra==="home"?"학생회 선거":"학생회 개표방송")+'</a>'+
      (extra==="home"?'<a class="studio-back" href="../index.html#student-election">'+icon("back")+'수업 도구</a>':id?'<b class="channel">선거 '+code()+'</b>':extra==="school"?"":button("cancel","돌아가기","quiet"))+
      '</header><main>'+content+'<p role="alert" id="paper-note" hidden></p></main></div>';
  }
  // This number is independent of the room ID carried by the two lower-privilege links.
  const roomAccess = p => boardCall("vote_room_access",{p});
  let entryCode;
  function newCode() {
    const n = new Uint32Array(1);
    do { crypto.getRandomValues(n) } while(n[0]>=4200000000);
    return String(n[0]%100000000).padStart(8,"0");
  }
  async function enroll(pin) {
    const existing = await roomAccess({op:"status",id,admin:secret,device});
    if(!existing?.ok || existing.code) return existing?.code;
    for(let attempt=0;attempt<3;attempt++){
      const code=newCode(), salt=rand();
      const box=await lockJson(await entryKey(code,pin,salt),{id,admin:secret});
      const r=await roomAccess({op:"register",id,device,admin:secret,code,salt,box});
      if(r?.reason!=="retry")return r?.code;
    }
  }
  async function entryKey(code,pin,salt) {
    const utf=new TextEncoder();
    const seed=await crypto.subtle.importKey("raw",utf.encode(pin),"PBKDF2",false,["deriveKey"]);
    const key=await crypto.subtle.deriveKey({name:"PBKDF2",hash:"SHA-256",iterations:600000,
      salt:utf.encode("paper-entry-v1:"+code+":"+salt)},seed,{name:"AES-GCM",length:256},true,["encrypt","decrypt"]);
    return Array.from(new Uint8Array(await crypto.subtle.exportKey("raw",key)),b=>b.toString(16).padStart(2,"0")).join("");
  }
  async function restoreChair(code,pin,opened) {
    const r=opened||await roomAccess({op:"open",code,pin});
    if(!r?.ok) return {reason:r?"denied":"offline"};
    const v=await unlockJson(await entryKey(code,pin,r.salt),r.box);
    if(school&&(v.id!==school.room||sha256("screen:"+sha256("count:"+v.admin))!==school.viewer))throw Error("channel");
    if(!/^[a-f0-9]{32}$/.test(v.id)||!/^[a-f0-9]{64}$/.test(v.admin))throw Error("entry");
    mode="chair";id=v.id;secret=v.admin;
    device=await deviceFor(pin);
    const res=await api({op:"join",admin:secret,pin});
    if(!res?.ok || !res.mine?.admin)return {reason:res?.reason||"offline"};
    await deviceFor(pin,true);
    pending=read(key()+".pending");
    entryCode=code;
    // Shared computers must never remember a chair link or an unlocked session.
    await update(res,true);
    window.addEventListener("pageshow",e=>{if(e.persisted)location.reload()});
    startPolling();
    return {ok:true};
  }
  // School links are private. Encoding shortens them, it does not protect their contents.
  // Include the viewer key and channel number, never the PIN or the chair key.
  function schoolHash(room,viewer,number) {
    const bytes=(room+viewer+number).match(/../g).map(pair=>parseInt(pair,16));
    return "#school="+btoa(String.fromCharCode(...bytes)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
  }
  function schoolRoute(hash){
    const m=/^#school=([A-Za-z0-9_-]{70})$/.exec(hash);
    if(!m)return null;
    const bytes=atob(m[1].replace(/-/g,"+").replace(/_/g,"/"));
    const text=Array.from(bytes,b=>b.charCodeAt(0).toString(16).padStart(2,"0")).join("");
    const room=text.slice(0,32),viewer=text.slice(32,96),number=text.slice(96);
    if(!/^\d{8}$/.test(number)||schoolHash(room,viewer,number)!==hash)return null;
    return {room,viewer,number};
  }
  const states={ready:"개표 대기 중",counting:"개표 중",review:"선관위 확인 중",announced:"당선 발표 완료"};
  const school=schoolRoute(location.hash);
  function schoolHome(){
    if(!school||!canShare()){
      frame('<section class="sheet"><h1>학교 링크를 확인해 주세요</h1><p>인터넷에 연결한 뒤 선관위가 보낸 링크 전체를 여세요.</p><a href="'+base+'">첫 화면으로</a></section>',"small");
      return;
    }
    frame('<p role="status">선거 채널을 확인하고 있어요.</p>',"school");
    let next, checking=false, lastLabels;
    const active=()=>!!$(".pr.school");
    function closeEntrance(reason){
      clearTimeout(next);
      frame('<section class="sheet"><h1>'+reason+'</h1><p>선관위에 학교 링크를 다시 확인해 주세요.</p><a href="'+base+'">첫 화면으로</a></section>',"small");
    }
    function render(){
      frame(`
        <section class="school-event">
          <div class="school-banner">
            <img src="track/preview.jpg" alt="">
            <div class="school-intro">
              <span id="school-phase" role="status"></span>
              <p id="school-name"></p>
              <h1 id="school-title"></h1>
            </div>
          </div>
          <div class="school-choices">
            <a class="school-choice" id="school-wall" rel="noreferrer" href="${base}#screen=${school.room}.${school.viewer}">
              ${icon("screen")}<span><strong>전광판 보기</strong><small>노트북 · 번호 없이 바로 보기</small></span><i aria-hidden="true">→</i>
            </a>
            <button class="school-choice" type="button" id="school-chair" aria-expanded="false" aria-controls="access">
              ${icon("keypad")}<span><strong>선관위 입장</strong><small>휴대폰 · 개표와 최종 확인</small></span><i aria-hidden="true">⌄</i>
            </button>
          </div>
          <form id="access" hidden method="post" autocomplete="off" novalidate>
            ${pinField()}
            <button type="submit" class="primary">들어가기</button>
            <p id="access-note" role="status"></p>
          </form>
        </section>
        <p class="school-help">전광판에서 ‘방송 켜기’를 누르면 대기 음악이 나와요.</p>`,"school");
      const form=$("#access"), toggle=$("#school-chair"), pass=form.elements.pin;
      bindAccess();
      function expand(open){
        toggle.setAttribute("aria-expanded",String(open));
        form.hidden=!open;
        if(open)pass.focus();
        else{pass.value="";$("#access-note").textContent="";toggle.focus()}
      }
      toggle.onclick=()=>{if(!busy)expand(form.hidden)};
      form.onkeydown=e=>{if(e.key==="Escape"&&!busy)expand(false)};
      $("#school-wall").onclick=e=>{
        if(e.button===0&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey){
          e.preventDefault();
          if(!busy)nav("#screen="+school.room+"."+school.viewer);
        }
      };
    }
    function offline(){
      if(!active())return;
      const phase=$("#school-phase");
      if(phase){phase.dataset.state="offline";phase.textContent="다시 연결 중";return}
      message("인터넷 연결을 확인하세요. 자동으로 다시 연결합니다.");
    }
    async function refresh(){
      clearTimeout(next);
      if(!active()||checking)return;
      checking=true;
      try{
        const r=await boardCall("vote_room",{p:{id:school.room,op:"read"}});
        if(!active())return;
        if(r?.reason==="gone")return closeEntrance("종료된 채널입니다");
        if(!r?.ok||!navigator.onLine)return offline();
        if(!states[r.phase])return closeEntrance("선거 상태를 확인할 수 없습니다");
        if(lastLabels!==r.labels){
          let title;
          try{ title=await unlockJson(school.viewer,r.labels) }
          catch{if(active())closeEntrance("학교 링크가 올바르지 않습니다");return}
          if(!active())return;
          lastLabels=r.labels;
          if(!$("#school-phase"))render();
          $("#school-name").textContent=title.school||"학생회 개표방송";
          $("#school-title").textContent=title.title;
        }
        const phase=$("#school-phase");
        const paused=r.phase==="counting"&&r.paused;
        const text=(r.practice?"연습 · ":"")+(paused?"개표 일시정지":states[r.phase]);
        phase.dataset.state=paused?"paused":r.phase;
        if(phase.textContent!==text)phase.textContent=text;
      }finally{
        checking=false;
        if(active())next=setTimeout(refresh,document.hidden?30000:5000);
      }
    }
    window.addEventListener("online",refresh);
    window.addEventListener("offline",offline);
    document.addEventListener("visibilitychange",()=>{if(!document.hidden)refresh()});
    refresh();
  }
  function bindAccess() {
    const f=$("#access"), note=$("#access-note"), c=f.elements.code, pass=f.elements.pin;
    const offline="인터넷에 연결한 뒤 다시 시도해 주세요.";
    if(c)c.oninput=()=>{c.value=c.value.replace(/[\s-]/g,"")};
    f.onsubmit=e=>run(async()=>{
      const code=school?.number||c.value.trim(),pin=pass.value;
      if(!canShare()||!navigator.onLine){note.textContent=offline;return}
      if(!/^\d{8}$/.test(code)){note.textContent="채널 번호는 선관위 화면에서 확인한 숫자 8자리예요.";c?.focus();return}
      if(!validElectionPin(pin)){note.textContent="선관위 번호는 숫자 4자리 이상이에요.";pass.focus();return}
      pass.value="";
      pass.readOnly=true;
      if(c)c.readOnly=true;
      f.setAttribute("aria-busy","true");
      note.textContent="번호를 확인하고 있어요…";
      try{
        const r=await restoreChair(code,pin);
        if(r.ok)return;
        note.textContent=r.reason==="offline"?offline:
          ["locked","full"].includes(r.reason)?why[r.reason]:
          (school?"선관위 번호를 확인하세요.":"두 번호와 채널 사용 기한을 확인하세요.")+" 5번 틀리면 2분 뒤에 다시 입장할 수 있어요.";
      }catch{note.textContent="연결을 확인한 뒤 다시 시도하거나 선관위 QR을 이용하세요."}
      finally{
        if(f.isConnected){
          id=mode=device=secret=entryCode=undefined;
          pass.readOnly=false;
          if(c)c.readOnly=false;
          f.removeAttribute("aria-busy");pass.focus();
        }
      }
    },e);
  }
  // Both entry envelopes and the room are saved in one transaction. Resend
  // the identical request on a lost response, never create a second election.
  async function createListed(req,heading) {
    const tag=rand(),wall_salt=rand();
    const wall_box=await lockJson(await entryKey(tag,req.pin,wall_salt),{id,screen:viewKey()});
    for(let attempt=0;attempt<3;attempt++){
      const code=newCode(),salt=rand();
      const box=await lockJson(await entryKey(code,req.pin,salt),{id,admin:secret});
      const p={id,device,...req,...heading,tag,wall_salt,wall_box,code,salt,box};
      const send=()=>boardCall("vote_lobby",{p});
      const result=await send()||await send();
      if(result?.reason!=="retry")return result;
    }
  }
  async function joinWithLink(r,pin) {
    if(mode==="chair" && r.mine?.admin){
      try {entryCode=r.code||await enroll(pin)} catch {entryCode=null}
    }
    await update(r,true);
    remember();
    startPolling();
    if(mode==="chair"&&!entryCode)message("채널은 열렸어요. 번호 입장은 연결되지 않아 다른 기기에서는 선관위 QR을 사용하세요.");
  }
  function startPolling() {
    window.addEventListener("offline",()=>{
      connected=false; controls(); watching?.status("연결 확인 중",true);
    });
    window.addEventListener("online",poll);
    document.addEventListener("visibilitychange",()=>{if(!document.hidden)poll()});
    poll();
  }
  // Public labels only. A selection is never an access credential.
  function watchListing(){
    const page=$(".pr.home"), box=$("#listing"), fallback=$("#other-channels"), notice=$("#listing-note");
    if(!canShare()||!box)return;
    const form=$("#listing-entry"), pass=form.elements.pin, note=$("#listing-error");
    const wall=$("#listing-wall"),chair=$("#listing-chair");
    let tag="", target="", timer, checking=false;
    const buttons={wall,chair};
    function choose(role){
      target=role;
      pass.value="";
      note.textContent="";
      form.hidden=!role;
      for(const [k,b] of Object.entries(buttons))b.setAttribute("aria-expanded",String(role===k));
      if(role){
        form.querySelector("button").textContent=role==="wall"?"전광판 열기":"선관위로 입장";
        pass.focus();
      }
    }
    for(const [key,b] of Object.entries(buttons)){
      b.onclick=()=>{if(!busy)choose(target===key?"":key)};
    }
    form.onkeydown=e=>{
      if(e.key==="Escape"&&!busy&&target){
        const b=buttons[target];
        choose("");b.focus();
      }
    };
    form.onsubmit=e=>run(async()=>{
      const pin=pass.value, role=target, selected=tag;
      if(!selected||!role||!box.isConnected)return;
      if(!validElectionPin(pin)){note.textContent="선관위 번호는 숫자 4자리 이상이에요.";pass.focus();return}
      pass.value="";
      pass.readOnly=true;
      note.textContent="번호를 확인하고 있어요…";
      const offline="인터넷 연결을 확인한 뒤 다시 시도해 주세요.";
      try{
        const r=await boardCall("vote_lobby",{p:{op:role,tag:selected,pin}});
        if(!box.isConnected||selected!==tag)return;
        if(!r?.ok){
          note.textContent=r?"선관위 번호를 확인하세요. 5번 틀리면 2분 뒤에 다시 입장할 수 있어요.":offline;
          return;
        }
        if(role==="wall"){
          // This endpoint only supplies the sealed viewer key. No admin join,
          // private channel number or operator credentials on the projector.
          const v=await unlockJson(await entryKey(selected,pin,r.salt),r.box);
          if(!/^[a-f0-9]{32}$/.test(v.id)||!/^[a-f0-9]{64}$/.test(v.screen))throw Error("wall");
          mode="screen";id=v.id;secret=v.screen;
          cleanup();
          app.replaceChildren();
          openScreen();
          startPolling();
          return;
        }
        const result=await restoreChair(r.code,pin,r);
        if(!result.ok)note.textContent=why[result.reason]||offline;
      } catch {note.textContent="입장하지 못했어요. 연결을 확인하거나 선관위 QR을 사용하세요."}
      finally{
        if(form.isConnected){
          id=mode=device=secret=entryCode=undefined;
          pass.readOnly=false;
          if(!form.hidden)pass.focus();
        }
      }
    },e);
    function status(state,label){
      const badge=$("#listing-phase");
      badge.dataset.state=state;
      if(badge.textContent!==label)badge.textContent=label;
    }
    function unavailable(){
      if(!box.isConnected)return;
      if(tag)status("offline","다시 연결 중");
      else notice.textContent="열린 채널을 확인하지 못했어요. 인터넷에 연결하면 다시 불러옵니다.";
    }
    const picker=$("#listing-picker"), select=$("#listing-select");
    let channels=[],previous="";
    const phase=c=>c.phase==="counting"&&c.paused?"개표 일시정지":states[c.phase];
    function show(channel){
      if(!channel){
        if(tag){choose("");tag="";fallback.open=true;page.classList.remove("featured")}
        box.hidden=true;
        return;
      }
      if(tag!==channel.tag){
        choose("");
        tag=channel.tag;
        if(!fallback.contains(document.activeElement)&&!$("#access input").value)fallback.open=false;
        page.classList.add("featured");
        box.hidden=false;
      }
      select.value=tag;
      $("#listing-school").textContent=channel.school;
      $("#listing-title").textContent=channel.title;
      status(channel.phase==="counting"&&channel.paused?"paused":channel.phase,phase(channel));
    }
    select.onchange=()=>{
      if(busy){select.value=tag;return}
      show(channels.find(c=>c.tag===select.value));
    };
    async function refresh(){
      if(checking||!box.isConnected)return;
      clearTimeout(timer);
      checking=true;
      try{
        if(busy)return;
        const r=await boardCall("vote_lobby",{p:{op:"list"}});
        if(!box.isConnected||busy)return;
        if(!r?.ok||!navigator.onLine)return unavailable();
        const items=r.channels||(r.channel?[r.channel]:[]);
        if(!Array.isArray(items)||items.some(c=>!c||!/^[a-f0-9]{32}$/.test(c.tag)||
          !Object.prototype.hasOwnProperty.call(states,c.phase)))return unavailable();
        channels=items;
        const signature=JSON.stringify(items);
        if(signature!==previous){
          previous=signature;
          picker.hidden=items.length<2;
          $("#listing-total").textContent="열린 채널 "+items.length+"개";
          select.replaceChildren(...items.map(c=>new Option(
            [c.ref,c.school,c.title,phase(c)].filter(Boolean).join(" · "),c.tag)));
        }
        const current=items.find(c=>c.tag===tag);
        notice.textContent=tag&&!current?"선택했던 채널이 닫혔어요. 선거 이름을 다시 확인해 주세요.":"";
        show(current||items[0]);
      }finally{
        checking=false;
        if(box.isConnected)timer=setTimeout(refresh,document.hidden?30000:6000);
        else cleanup();
      }
    }
    function visible(){if(!document.hidden)refresh()}
    function cleanup(){
      clearTimeout(timer);
      window.removeEventListener("online",refresh);
      window.removeEventListener("offline",unavailable);
      document.removeEventListener("visibilitychange",visible);
    }
    window.addEventListener("online",refresh);
    window.addEventListener("offline",unavailable);
    document.addEventListener("visibilitychange",visible);
    refresh();
  }
  function home() {
    const list=recent().filter(x=>/^#(chair|scan)=[a-f0-9]{32}\.[a-f0-9]{64}$/.test(x.hash));
    const resume=x=>'<a href="'+esc(x.hash)+'"><b>선거 '+esc(x.code)+'</b><span>'+(x.mode==="chair"?"선관위 관리":"표 세기")+'　→</span></a>';
    const live=list.filter(x=>!x.practice), trials=list.filter(x=>x.practice);
    frame(`<section id="listing" class="school-event" hidden aria-labelledby="listing-school listing-title">
      <label id="listing-picker" hidden>
        <span id="listing-total"></span>
        <select id="listing-select" aria-label="학교와 선거 선택"></select>
      </label>
      <div class="school-banner">
        <img src="track/preview.jpg" alt="">
        <div class="school-intro">
          <span id="listing-phase" role="status"></span>
          <p id="listing-school"></p>
          <h1 id="listing-title"></h1>
        </div>
      </div>
      <div class="school-choices">
        <button class="school-choice" type="button" id="listing-wall" aria-expanded="false" aria-controls="listing-entry">
          ${icon("screen")}<span><strong>전광판 보기</strong><small>노트북 · 대기 음악과 방송</small></span><i aria-hidden="true">⌄</i>
        </button>
        <button class="school-choice" type="button" id="listing-chair" aria-expanded="false" aria-controls="listing-entry">
          ${icon("keypad")}<span><strong>선관위 입장</strong><small>휴대폰 · 정보 수정과 개표</small></span><i aria-hidden="true">⌄</i>
        </button>
      </div>
      <form id="listing-entry" hidden method="post" autocomplete="off" novalidate>
        ${pinField()}
        <button type="submit" class="primary">들어가기</button>
        <p role="status" id="listing-error"></p>
      </form>
    </section>
    <p id="listing-note" role="status"></p>
    <a class="speech-link" href="speech.html" target="_blank" rel="noopener noreferrer">
      ${icon("screen")}<span>후보 연설용 화면 열기</span><small>노안중학교 · 무음</small><b aria-hidden="true">↗</b>
    </a>
    <section class="welcome">
      <a class="preview" href="#demo" aria-label="방송 미리보기 · 가상 후보로 진행합니다"><img src="track/preview.jpg" alt="빙상 트랙을 달리는 두 눈정령">
        <div class="show-title"><h1>학생회 개표방송</h1><span><i class="play"></i>방송 미리보기</span></div>
      </a>
    </section>
    <details id="other-channels" open><summary>다른 채널에 번호로 입장</summary>
    <form id="access" class="sheet" autocomplete="off" novalidate method="post" aria-labelledby="access-title">
      <div class="access-intro"><h2 id="access-title">기존 채널 입장</h2><p>다른 기기에서도 같은 개표를 이어가세요.</p></div>
      ${input("code","채널 번호","","type=text inputmode=numeric autocomplete=off placeholder='숫자 8자리'")}
      ${pinField()}
      <button class="primary" type="submit">선관위 입장 <span aria-hidden="true">→</span></button>
      <p id="access-note" role="status"></p>
    </form></details>
    ${live.length?'<section class="history"><h2>실제 선거 이어하기</h2>'+live.map(resume).join("")+'</section>':""}
    <div class="modes">
      ${button("new",'<span class="mode-mark">'+docIcon("ballots")+'</span><span><strong>종이투표</strong><small>휴대폰으로 한 표씩 세면 전광판에 바로 합산돼요.</small><em>투표용지 · 서명 명부 · 개표보고서 · 당선증</em><b>종이 개표 채널 만들기　→</b></span>',"mode")}
      <a href="#electronic" class="mode"><span class="mode-mark">${icon("screen")}</span><span><strong>전자투표</strong><small>기기 한 대에서 학생들이 차례로 투표해요.</small><em>참여 확인용 명부 · 결과표</em><b>전자투표 준비하기　→</b></span></a>
    </div>
    <div class="phone-hint">${icon("qr")}<div><h2>휴대폰에서 표를 세려면</h2>
      <p>첫 화면에서 같은 선거를 고른 뒤 <b>선관위 입장</b>을 누르세요. 선관위 번호를 아는 사람은 선거를 관리할 수 있어요.</p></div></div>
    <div class="home-tools">${button("try","5장으로 연습하기","try-link")}<a href="#legacy">이 기기에 저장된 선거　→</a></div>
    ${trials.length?'<details class="history"><summary>연습 채널 보기 ('+trials.length+')</summary>'+trials.map(resume).join("")+'</details>':""}`,"home");
    bindAccess();
    if(!location.hash)watchListing();
  }
  function setup(practice,edit=false) {
    if (!canShare()) return message("인터넷에 연결한 뒤 학교 사이트 주소로 열어 주세요.");
    editVersion=data?.version;
    const trial=practice && !edit;
    const copied=!edit&&!trial&&roster;
    const day=new Date().toLocaleDateString("sv-SE",{timeZone:"Asia/Seoul"});
    const team=edit?info.teams:copied?copied.teams:[{no:1,names:["해님","별님","달님"]},{no:2,names:["구름","바람","하늘"]}];
    frame(`<form id="setup" class="sheet" autocomplete="off">
      <div class="eyebrow">${practice?"연습 · 가상 후보":"실제 선거"}　/　종이 투표</div>
      <h1>${edit?"선거 정보 수정":practice?"다섯 장으로 연습해요":"개표 채널 만들기"}</h1>
      <p>${copied?"명단만 복사했어요. 원래 선거와 기록은 이 기기에 남아요. 아래 내용을 확인한 뒤 새 채널을 만드세요.":trial?"가상 후보와 종이 5장이 준비돼 있어요. 실전 기록과 따로 저장됩니다.":"회장 1명과 부회장 2명이 한 팀입니다. 한 장에 한 팀만 세요."}</p>
      ${practice?"":'<p class="listing-hint"><b>학교 이름과 선거 이름은 사이트 첫 화면에 공개돼요.</b> 학생 이름은 아래 후보 칸에만 적어 주세요.</p>'}
      ${trial?"":`<div class="pair">${input("title","선거 이름",edit?info.title:copied?.title||"학생회 임원 선거",'type="text" maxlength="36"')}
      ${input("eligible","투표할 수 있는 전체 학생 수",edit?data.eligible:copied?.eligible||"",num+' placeholder="명부에 있는 전체 인원"')}</div>
      <div class="pair"><label>학교 이름<input name="school" ${practice?"":"required"} type="text" maxlength="30" value="${esc(edit?info.school:copied?.school||"노안중학교")}"></label>
      ${input("day","선거일",edit?info.day:copied?.day||day,'type="date"')}</div>
      <details ${!practice?"open":""}><summary>기호와 후보 이름</summary>
      ${button("import","명단 파일 불러오기","quiet")}<input id="roster" type="file" hidden accept=".json"><p id="roster-status" role="status"></p>
      <div class="pair">${team.map((t,i)=>'<section class="team t'+i+'">'+input('no'+i,'기호',t.no,num.replace('99999','99'))+roles.map((r,j)=>input("name"+i+j,r,edit||practice||copied?t.names[j]:"",'type="text" maxlength="12" placeholder="이름"')).join("")+'</section>').join("")}</div></details>`}
      ${edit?"":pinField("선관위 번호 정하기")+'<p>이 번호 하나로 개표와 수정, 당선 발표까지 할 수 있어요. 추측하기 어려운 숫자 4자리 이상으로 정하고 선관위만 공유하세요.</p>'}
      ${submit(edit?"수정한 내용 저장":trial?"연습 시작":"채널 만들기")}${edit?button("cancel","돌아가기","wide quiet"):""}</form>`,trial?"small":"narrow");
    window.scrollTo(0,0);
    const f=$("#setup");
    if (!trial) $("#roster").onchange=async e=>{
      try {
        const file=e.target.files[0]; if(!file)return;
        message(); $("#roster-status").textContent="";
        if(file.size>8192) throw Error();
        const v=JSON.parse(await file.text());
        if(v.kind!=="schoolvote-teams"||v.teams?.length!==2||!v.teams.every(t=>Number.isInteger(t.no)&&t.names?.length===3&&t.names.every(x=>typeof x==="string"&&x.trim()&&x.length<=12))) throw Error();
        v.teams.forEach((t,i)=>{ f.elements["no"+i].value=t.no; t.names.forEach((n,j)=>f.elements["name"+i+j].value=n) });
        if(v.title) f.elements.title.value=String(v.title).slice(0,36);
        const roster=f.querySelector("details");
        roster.open=true;
        roster.scrollIntoView({block:"start"});
        $("#roster-status").textContent="명단을 불러왔어요. 기호와 이름을 공고문과 대조하세요.";
      } catch {message("두 팀의 선관위용 명단 파일을 선택해 주세요.")}
    };
    f.onsubmit=e=>run(async()=>{
      const val=Object.fromEntries(new FormData(f));
      if (trial) Object.assign(val,{title:"학생회 임원 선거",eligible:5,school:"",day});
      const teams=trial?team:[0,1].map(i=>({no:Number(val["no"+i]),names:[0,1,2].map(j=>val["name"+i+j].trim())}));
      if(!val.title.trim()||teams[0].no===teams[1].no||teams.some(t=>t.names.some(n=>!n||n.includes("·"))))
        return message("두 팀의 기호가 달라야 해요. 선거 이름과 후보 이름도 확인해 주세요.");
      if (val.title.length>36 || val.school.length>30 || teams.some(t=>t.names.some(n=>n.length>12)))
        return message("선거 이름은 36자, 학교 이름은 30자, 후보 이름은 12자까지 적어 주세요.");
      const heading={title:val.title.trim(),school:val.school.trim()};
      if(!practice&&!heading.school)return message("첫 화면에 표시할 학교 이름을 적어 주세요.");
      if(!practice&&teams.some(t=>t.names.some(n=>n.length>=2&&Object.values(heading).some(x=>x.includes(n)))))
        return message("첫 화면에 공개되는 학교와 선거 이름에 후보 이름이 있어요. 후보 칸에만 적어 주세요.");
      if(!edit){
        if(!validElectionPin(val.pin))return message("숫자만 4자리 이상 입력하세요.");
        mode="chair"; id=rand(); secret=makeKey(); device=makeKey();
        await deviceFor(val.pin,true); save(key()+".active",device,sessionStorage);
      }
      const fields={eligible:+val.eligible,labels:await lockJson(viewKey(),{teams,...heading,day:val.day})};
      if(edit) return change("edit",{...fields,...heading,version:editVersion});
      const req={op:"create",practice,admin:secret,join:joinKey(),pin:val.pin,...fields};
      const res=practice?(await api(req)||await api(req)):await createListed(req,heading);
      if(!res?.ok) return message(why[res?.reason]||"저장을 확인하지 못했어요. 첫 화면에 선거가 있는지 먼저 확인하세요.");
      history.replaceState(null,"",link("chair"));
      await joinWithLink(res,val.pin);
    },e);
  }
  async function run(fn,e) {
    e?.preventDefault(); if(busy) return;
    busy=true; message(); controls();
    try {await fn()} catch {message("기기 저장 공간과 인터넷 연결을 확인한 뒤 다시 시도해 주세요.")}
    finally {busy=false; controls()}
  }
  function login() {
    frame(`<form class="sheet" id="entry">
      <div class="entry-role">${icon("qr")}<h1>${mode==="chair"?"선관위 입장":"표 세기 전용"}</h1></div>
      <p>${mode==="chair"?"이 기기에서 개표를 시작하고, 표를 센 뒤 당선 팀을 발표할 수 있어요.":"나눠 받은 표만 세세요. 시작과 발표는 선관위가 맡아요."}</p>
      ${pinField()}${submit("들어가기")}</form>`,"small");
    $("#entry").onsubmit=e=>run(async()=>{
      const pin=$("#entry input").value;
      device=await deviceFor(pin);
      const r=await api({op:"join",[mode==="chair"?"admin":"join"]:secret,pin});
      if(!r?.ok){
        $("#entry input").value="";
        return message(why[r?.reason]||"연결을 확인한 뒤 다시 시도해 주세요.");
      }
      await deviceFor(pin,true);
      save(key()+".active",device,sessionStorage);
      await joinWithLink(r,pin);
    },e);
  }
  function icon(key){
    const paths={
      back:"M20 12H4m7-7-7 7 7 7",
      screen:"M3 4h18v13H3z M8 21h8 M12 17v4",
      keypad:"M6 2h12l2 2v16l-2 2H6l-2-2V4z M9 6h.1M15 6h.1M9 10h.1M15 10h.1M9 14h.1M15 14h.1M10 18h4",
      qr:"M3 3h6v6H3z M15 3h6v6h-6z M3 15h6v6H3z M14 14h3v3h-3z M21 14v2 M14 21h3 M20 19v2h1",
      pause:"M8 5v14 M16 5v14",
      resume:"M6 4v16l13-8z"
    };
    return '<svg aria-hidden="true" class="action-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(key==="pause"?4:2)+'" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[key]+'"/></svg>';
  }
  function connections(){
    if(mode!=="chair" || !data.mine?.admin) return "";
    return `<button type="button" id="room-number" class="quiet" data-act="room-number" aria-expanded="false" ${entryCode?"":"hidden"}>채널 번호 보기</button>
    <section class="links"><a class="primary" id="display" href="${link("screen")}" target="_blank" rel="noopener">${icon("screen")}전광판 띄우기</a>
      ${button("copy-screen","전광판 링크 복사","quiet")}
    </section>
    <section class="device-links" aria-label="휴대폰 연결">
      ${button("qr-chair",icon("qr")+'<span><strong>선관위 QR</strong><small>시작부터 당선 발표까지</small></span>',"outline",'aria-controls="phone-code" aria-expanded="false"')}
      ${button("qr",icon("qr")+'<span><strong>표 세기 QR</strong><small>선관위원용 · 입력 화면</small></span>',"outline",'aria-controls="phone-code" aria-expanded="false"')}
    </section>
    <button type="button" id="school-copy" data-act="copy-school" ${entryCode?"":"hidden"}>학교 전용 링크 복사</button>
    <div class="codes" id="phone-code" hidden></div>`;
  }
  let qrTimer, numberTimer;
  function hideNumber(){
    clearTimeout(numberTimer);
    const b=$("#room-number");
    if(!b)return;
    b.setAttribute("aria-expanded","false");
    b.textContent="채널 번호 보기";
  }
  function closeCode(){
    clearTimeout(qrTimer);
    const panel=$(".codes");
    if(!panel)return;
    panel.hidden=true;
    panel.replaceChildren();
    for(const key of ["qr-chair","qr"]) $('[data-act="'+key+'"]').setAttribute("aria-expanded","false");
  }
  function phoneCode(b){
    if (mode!=="chair" || !data?.mine?.admin) return;
    const chair=b.dataset.act==="qr-chair", panel=$(".codes");
    const open=b.getAttribute("aria-expanded")!=="true";
    closeCode();
    if(!open) return;
    const kind=chair?"chair":"scan";
    b.setAttribute("aria-expanded","true");
    panel.hidden=false;
    panel.innerHTML='<strong>'+(chair?"선관위 전용 · 당선 발표 권한 포함":"도우미 전용 · 표 세기")+
      '</strong><p>'+(chair?"담당자만 찍으세요. 전광판에 비추지 마세요.":"여러 명이 셀 때는 종이를 나눠 주세요.")+
      '</p><div id="code">'+qrSvg(link(kind))+'</div><p>카메라로 찍고 선관위 번호를 입력하세요.<br>QR은 1분 뒤 숨겨집니다.</p>'+
      button("copy-"+kind,chair?"선관위 링크 복사":"표 세기 링크 복사","outline")+
      button("hide-code","QR 닫기","quiet");
    qrTimer=setTimeout(closeCode,60000);
    panel.scrollIntoView({block:"nearest"});
  }
  document.addEventListener("visibilitychange",()=>{if(document.hidden){hideNumber();closeCode()}});
  function docIcon(kind){
    const drawing={
      ballots:'M7 8h6M7 12h3m-3 4h3m4-4 1 1 3-3m-4 6h2',
      "roster-print":'M7 8h10M7 11h10M7 14h10M7 17h10M10 8v9m4-9v9',
      report:'M7 8h9M8 17v-3m4 3v-6m4 6v-4',
      certificates:'M8 8h8m-6 9 2-2 2 2v-4a2.5 2.5 0 1 0-4 0z'
    };
    return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.65"><rect x="4" y="2" width="16" height="20" rx="2.5"/><path d="'+drawing[kind]+'"/></svg>';
  }
  function supplies(final=false){
    const n=data.eligible;
    const item=(act,name,note)=>button(act,docIcon(act)+'<span>'+name+'<small>'+note+'</small></span><b>인쇄</b>',"paper-file");
    const pages=per=>n>1000?"한 번에 최대 1,000명":"A4 "+Math.ceil(n/per)+"쪽";
    return `<section class="paper-files"><h2>${final?"결과 보관":"투표 전 인쇄"}</h2>
      ${final?item("report","개표보고서","득표수 · 무효표 · 서명 인원")+item("certificates","당선증","당선 팀 이름 확인 후 출력"):
        item("ballots","투표용지",n+"장 · "+pages(4))+item("roster-print","선거인 명부",n+"명 서명용 · "+pages(25))}
      <p>${final?"인쇄 화면에서 PDF로 저장할 수도 있어요.":"확인 도장을 찍은 표를 한 사람에게 한 장씩 나눠 주세요. 남은 투표지는 따로 보관하세요."}</p></section>`;
  }
  function members(team){
    return '<span class="candidate-line">'+team.names.map((name,i)=>{
      const [position,grade]=roles[i].split(" · ");
      return '<span><small>'+esc(grade+" "+position)+'</small><span>'+esc(name)+'</span></span>';
    }).join("")+'</span>';
  }
  function lineup(showTotals=false){
    return info.teams.map((team,i)=>'<div class="lineup t'+i+'"><div><b>기호 '+team.no+'번</b>'+
      (showTotals?'<strong>'+data.counts[i]+'표</strong>':'')+'</div>'+members(team)+'</div>').join("");
  }
  function tallyRow(key,i){
    const team=info.teams[i],name=piles()[i];
    const title='<strong>'+name+'</strong>';
    return '<div class="tally-row t'+i+'">'+
      button(key,'<span>'+title+'</span><b id="v'+i+'"></b><em>＋1</em>'+(team?members(team):""),"plus",'aria-label="'+name+(team?" "+team.names.map((n,j)=>roles[j]+" "+esc(n)).join(", "):"")+' 한 장 추가"')+
      button("minus-"+key,"−1","minus",'aria-label="'+name+' 한 장 빼기"')+'</div>';
  }
  function dashboard() {
    const admin=mode==="chair" && data.mine.admin, p=data.phase;
    clearTimeout(qrTimer);
    const status=`<div class="barline"><b>${data.practice?"연습 · ":""}${esc(info.title)}</b><span id="signal" role="status"></span></div>`;
    const steps=admin?'<ol class="progress">'+["준비","표 세기",p==="announced"?"발표 완료":"최종 확인"].map((s,i)=>'<li '+(i===(p==="ready"?0:p==="counting"?1:2)?'aria-current="step"':'')+'>'+(i+1)+'　'+s+'</li>').join("")+'</ol>':"";
    const head=lineup();
    let body;
    if(p==="ready"&&admin){
      readyVersion=data.version;
      body=`<div class="prep-column">
        <section class="sheet team-check">
          <div class="barline"><h1>후보 확인</h1>${button("edit","선거 정보 수정","quiet")}</div>
          <p>종이투표 · 전체 ${data.eligible}명</p>${head}
        </section>
        <section class="sheet prep-print">${supplies()}</section>
      </div>
      <div class="prep-column connect-desk">
        <section class="sheet prep-connect">
          <h2>전광판과 휴대폰 연결</h2>
          <p>전광판에서 ‘방송 켜기’를 누르면 대기 음악이 나와요.</p>
          ${connections()}
        </section>
        <form class="sheet" id="start">
          ${field("투표지 수 확인","무효표도 포함해 투표함의 종이를 모두 세세요.")}
          <div class="pair">${input("signed","명부 서명 (명)",data.practice?data.eligible:"",num)}${input("papers","투표지 (장)",data.practice?data.eligible:"",num)}</div>
          <p id="compare" role="status"></p>
          <label class="check"><input type="checkbox" required>후보와 서명 수, 투표지 수를 확인했어요.</label>
          ${submit("개표 시작")}
          <p class="start-note">시작하면 대기 음악에서 개표 음악과 해설로 넘어가요.</p>
        </form>
      </div>`;
    }else if(p==="ready"){
      body='<section class="sheet">'+field("시작을 기다리고 있어요","선관위에서 시작하면 표 세기 버튼이 자동으로 나타나요.")+head+'</section>';
    }else if(p==="counting"){
      body=`<section class="sheet tally"><div class="barline"><h1 id="heading" aria-live="polite">표 세기</h1><span id="mine"></span></div>
        <div class="meter"><b id="total"></b><span id="remain"></span></div><progress aria-label="개표한 종이 수" max="${data.papers}"></progress>
        <div class="count-list">${labels.map(tallyRow).join("")}</div>
        <div class="tap-track" aria-hidden="true"></div>
        <div class="review-actions"><div id="finish" role="status" hidden></div>
        ${admin?button("review","선관위 최종 확인","primary wide","hidden"):""}</div>
        <div class="barline ack"><span id="ack" aria-live="polite"></span></div>
        <div id="pending" hidden>저장 확인 전이에요. 종이를 그대로 두세요.${button("retry","같은 입력 다시 보내기","wide outline")}</div>
        <p class="tap-help">같은 줄의 <b>−1</b>로 이 기기에서 방금 센 표를 취소해요.</p>
        <details><summary>두 곳에 찍었거나 도장이 없으면?</summary><p>「따로 확인」을 누르고 다른 표와 섞이지 않게 보관하세요. 학교 규정에 따라 선관위가 함께 판단해요. 무효로 결정된 표만 「무효표」로 세세요.</p></details></section>
        ${admin?'<section class="sheet manage"><div class="barline"><h2>선관위 관리</h2>'+button("pause","입력 멈추기","outline")+'</div><p id="reconcile"></p>'+
        '<div id="holds"></div>'+revisionPanel()+deductPanel()+'<details><summary>잘못 센 표 옮기기</summary><p>이미 센 표 한 장의 분류를 고칩니다. 전체 장수는 그대로예요.</p><div id="correction"></div></details>'+connections()+'</section>':""}`;
    }else{
      const tie=data.counts[0]===data.counts[1];
      const balanced=data.signed===data.papers && sum(data)===data.papers && data.counts[3]===0;
      body=`<section class="sheet result-check"><div class="eyebrow">${phaseText[p]}</div><h1>${p==="announced"?"기호 "+info.teams[+(data.counts[1]>data.counts[0])].no+"번 팀 당선":tie?"동점입니다":"팀별 득표 확인"}</h1>
        ${lineup(true)}
        <p>무효 ${data.counts[2]}표 · 따로 둔 표 ${data.counts[3]}장</p>
        <dl class="paper-proof"><div><dt>명부 서명</dt><dd>${data.signed}명</dd></div><div><dt>투표지</dt><dd>${data.papers}장</dd></div><div><dt>개표 완료</dt><dd>${sum(data)}장</dd></div></dl>
        ${tie?"<p>당선 발표를 잠갔어요. 표를 다시 확인하고 학교 선거 규정을 따르세요.</p>":""}
        ${p==="review"&&!balanced?"<p role=alert>서명 수와 개표한 장수를 맞춰 보고, 따로 둔 표가 있는지 확인하세요.</p>":""}
        ${admin&&p==="review"?(tie||!balanced?"":'<form id="decision"><label class="check"><input type="checkbox" required>팀별 득표와 무효표를 직접 확인했어요.</label>'+pinField("선관위 번호 다시 입력")+'<p>전광판에 발표한 뒤에는 표를 고칠 수 없어요.</p>'+submit("확인 완료 · 당선 팀 발표")+'</form>')+button("reopen","돌아가서 표 수정하기","wide"):""}
        ${admin&&p==="announced"?supplies(true):""}
        ${admin?connections():"" }</section>`;
    }
    const split=admin&&(p==="ready"||p==="counting");
    const access=admin ? steps : '<p class="helper-mode">표 세기 전용 · 최종 확인과 발표는 선관위 QR에서 해요.</p>';
    frame(status+access+'<div class="'+(split?(p==="ready"?"desk-start":"panels"):"single")+'">'+body+'</div>'+`<section class="extras">${admin?'<details><summary>기기별로 센 장수 · 기록</summary><p id="devices"></p>'+button("history","개표 기록 내려받기")+'</details>'+
      '<details><summary>채널 기록 삭제</summary><form id="close"><p>먼저 결과를 보관하세요. 종료하면 모든 화면이 닫히고 서버에서 이 채널의 기록이 삭제됩니다.</p>'+pinField("선관위 번호 다시 입력")+'<label class="check"><input type="checkbox" required>기록을 지워도 됩니다.</label>'+submit("기록 삭제하고 종료")+'</form></details>':""}
      ${button("lock","이 화면 잠그기","quiet")}<p>사용 기한　${esc(new Date(data.expires).toLocaleString("ko-KR"))}</p></section>`,split?"console":"narrow");
    window.scrollTo(0,0);
    const f=$("#start");
    if(f){
      const check=()=>{
        const s=+f.elements.signed.value,b=+f.elements.papers.value;
        $("#compare").textContent=!s||!b?"두 숫자가 같아야 시작할 수 있어요.":s>data.eligible?"전체 학생 수보다 많아요. 명부를 확인하세요.":s!==b?"종이가 "+Math.abs(b-s)+"장 "+(b>s?"많아요.":"부족해요.")+" 숫자를 억지로 맞추지 말고 명부와 투표함을 다시 확인하세요.":"서명과 종이 수가 맞아요. 불참 "+(data.eligible-s)+"명";
        f.querySelector('[type="submit"]').disabled=busy||!connected||!s||b!==s||s>data.eligible;
      };
      f.oninput=check; check();
      f.onsubmit=e=>run(()=>change("start",{signed:+f.elements.signed.value,papers:+f.elements.papers.value,version:readyVersion}),e);
    }
    for(const [form,op] of [["decision","announce"],["close","close"]]){
      const f=$("#"+form);
      if(!f) continue;
      // Finishing PIN entry must not publish a winner or erase records.
      f.elements.pin.onkeydown=e=>{
        if(e.key==="Enter"){e.preventDefault();f.elements.pin.blur()}
      };
      f.onsubmit=e=>run(()=>{
        const pin=f.elements.pin.value;
        f.elements.pin.value="";
        return change(op,{pin});
      },e);
    }
    if($("#revise"))bindRevision();
    if($("#correction")){
      const opts=piles().slice(0,3).map((v,i)=>'<option value="'+labels[i]+'">'+v+'</option>').join("");
      $("#correction").innerHTML='<div class="pair"><label>잘못 누른 곳<select id="from">'+opts+'</select></label><label>옮길 곳<select id="to">'+opts+'</select></label></div>'+button("correct","한 장 옮기기","wide");
      $("#to").selectedIndex=1;
    }
    window.scrollTo(0,0);
  }
  function revisionPanel(){
    const options=Object.entries(revisionReasons).map(([id,name])=>'<option value="'+id+'">'+name+'</option>').join("");
    return '<p id="revised" role="status" hidden></p><details id="revision"><summary>개표 장수 정정</summary>'+
      '<div id="revise-stop"><p>시작할 때 입력한 서명 수와 투표지 수를 고칩니다. 이미 센 표는 그대로 남아요.</p>'+
      button("stop-all","입력 멈추기","wide outline")+'</div>'+
      '<form id="revise" hidden autocomplete="off"><p id="revise-current"></p>'+
      '<div class="pair">'+input("signed","명부 서명 (명)","",num)+input("papers","투표지 (장)","",num)+'</div>'+
      '<p role="status" id="revise-preview"></p>'+
      '<label>정정 사유<select name="reason" required><option value="">사유 선택</option>'+options+'</select></label>'+
      pinField("선관위 번호 다시 입력")+
      '<label class="check"><input type="checkbox" required name="agreed">명부와 투표지를 다시 확인했어요.</label>'+
      '<p id="revise-error" role="alert" hidden></p>'+submit("장수 정정하기")+
      '<p>기존 득표는 유지되고 정정 사유와 변경 전후 장수가 기록돼요. 저장 후에도 입력은 멈춰 있어요.</p></form></details>';
  }
  function bindRevision(){
    const form=$("#revise"), f=form.elements;
    const reset=()=>{form.reset();$("#revise-error").hidden=true};
    $("#revision").ontoggle=e=>{if(!e.target.isConnected)return;if(!e.target.open)reset(); controls()};
    form.oninput=e=>{
      if(["signed","papers","reason"].includes(e.target.name))f.agreed.checked=false;
      $("#revise-error").hidden=true;
      controls();
    };
    form.onkeydown=e=>{if(e.key==="Enter"&&e.target.tagName==="INPUT"){e.preventDefault();e.target.blur()}};
    form.onsubmit=e=>{
      e.preventDefault();
      const version=+form.dataset.version, signed=+f.signed.value, papers=+f.papers.value;
      if(busy||pending||!connected||!data.paused||version!==data.version||form.querySelector("button").disabled)return;
      const reason=f.reason.value,pin=f.pin.value,previous=data.papers;
      f.pin.value="";
      run(async()=>{
        const r=await boardCall("vote_room_revise",{p:{id,device,version,signed,papers,reason,pin}});
        if(!r?.ok){
          // A lost response might already be committed. Re-read, never repeat this write.
          if(!r||r.reason==="changed")await update(await api({op:"read"}));
          if(!$("#revise")||!data.paused)return;
          const error=$("#revise-error");
          error.hidden=false;
          error.textContent=why[r?.reason]||"저장 여부를 확인할 수 없어요. 연결 후 현재 장수와 기록을 먼저 확인하세요.";
          error.scrollIntoView({block:"nearest"});
          return;
        }
        await update(r);
        if(!$("#revision"))return;
        $("#revision").open=false;
        $("#revised").hidden=false;
        $("#revised").textContent=previous+"장 → "+papers+"장 정정 완료. 확인 후 「다시 시작」을 누르세요.";
        $('[data-act="pause"]').focus();
      });
    };
  }
  function revisionControls(locked){
    const form=$("#revise"), f=form.elements;
    $("#revise-stop").hidden=data.paused;
    form.hidden=!data.paused;
    if(form.dataset.version!==String(data.version)){
      const stale=form.dataset.version && (f.signed.value||f.papers.value);
      form.reset();
      form.dataset.version=data.version;
      $("#revised").hidden=true;
      $("#revise-error").hidden=!stale;
      if(stale)$("#revise-error").textContent="다른 입력이 반영됐어요. 장수를 다시 확인해 주세요.";
      $("#revise-current").textContent="기준 "+data.papers+"장 · 이미 센 표 "+sum(data)+"장 · 전체 "+data.eligible+"명";
    }
    const s=+f.signed.value, b=+f.papers.value;
    const hint=![s,b].every(n=>Number.isInteger(n)&&n>0)?"무효표를 포함해 실제 투표지를 세어 주세요.":
      s!==b?"서명 수와 투표지 수가 달라요. 다시 확인해 주세요.":
      b>data.eligible?"전체 "+data.eligible+"명보다 많아요.":
      b<sum(data)?"이미 "+sum(data)+"장을 셌어요. 중복 입력이 있는지 확인하세요.":
      b===data.papers?"현재 기준과 같은 장수예요.":"";
    const preview=$("#revise-preview");
    const text=hint||data.papers+"장 → "+b+"장 · 남은 표 "+(b-sum(data))+"장";
    if(preview.textContent!==text)preview.textContent=text;
    preview.classList.toggle("valid",!hint);
    const submit=form.querySelector("button");
    submit.disabled=locked||!data.paused||!!hint||!f.reason.value||!validElectionPin(f.pin.value)||!f.agreed.checked;
    const title=hint?"장수 정정하기":b+"장으로 정정하기";
    if(submit.textContent!==title)submit.textContent=title;
  }
  function deductPanel(){
    return '<details id="deduct"><summary>두 번 센 표 빼기</summary>'+
      '<div id="stop-first"><p>모든 기기의 입력을 멈추고 종이표와 화면을 대조하세요.</p>'+button("stop-all","입력 멈추기","wide outline")+'</div>'+
      '<div id="pick-one" hidden><p>한 종이를 두 번 센 경우에만 빼세요. 다른 팀으로 바꿀 때는 아래 「잘못 센 표 옮기기」를 쓰세요.</p>'+
      '<label>두 번 센 곳<select id="pile"><option value="">선택하세요</option>'+
      piles().map((name,i)=>'<option value="'+labels[i]+'">'+name+'</option>').join("")+
      '</select></label>'+button("remove","한 장 빼기","wide deduct-btn")+
      '<p id="removed" role="status"></p></div></details>';
  }
  function deductionControls(locked){
    $("#stop-first").hidden=data.paused;
    $("#pick-one").hidden=!data.paused;
    for(const b of app.querySelectorAll('[data-act="stop-all"]'))b.disabled=locked;
    const pile=$("#pile");
    if(pile.dataset.version!==String(data.version)){
      pile.value=""; pile.dataset.version=data.version;
      $("#removed").textContent="";
      piles().forEach((name,i)=>{
        pile.options[i+1].disabled=!data.counts[i];
        pile.options[i+1].textContent=name+" · "+data.counts[i]+"장";
      });
      pile.onchange=()=>{ $("#removed").textContent=""; controls() };
    }
    pile.disabled=locked;
    const i=labels.indexOf(pile.value);
    const b=$('[data-act="remove"]');
    b.disabled=locked||!data.paused||!data.counts[i];
    b.textContent=i<0?"한 장 빼기":piles()[i]+" 한 장 빼기";
  }
  async function removeOne(){
    const kind=$("#pile").value, i=labels.indexOf(kind), n=data.counts[i], version=data.version;
    if(!n||!data.paused||!connected||pending)return;
    const name=piles()[i];
    if(!confirm(name+"에서 한 장 뺄까요?\n"+name+"　"+n+"장 → "+(n-1)+"장\n전체　"+sum(data)+"장 → "+(sum(data)-1)+"장"))return;
    $("#pile").value="";
    const r=await boardCall("vote_room_remove",{p:{id,device,kind,version}});
    // Never retry an ambiguous decrement automatically.
    if(!r?.ok){
      connected=false;
      await update(await api({op:"read"}));
      message(r?.reason==="changed"?why.changed:"처리 결과를 확인할 수 없어요. 다시 빼기 전에 개표 기록을 확인하세요.");
      return;
    }
    await update(r);
    lastAck=name+" 한 장 뺐어요 · 입력 멈춤";
    if($("#removed"))$("#removed").textContent=name+" "+n+"장 → "+(n-1)+"장 · 확인 후 「다시 시작」을 누르세요.";
  }
  function controls(){
    for(const b of app.querySelectorAll('button[type="submit"]')) if(!b.closest("#start")) b.disabled=busy;
    if(!data||!$("#signal"))return;
    if($("#decision"))$("#decision button").disabled=busy||!connected||!!pending;
    if($('[data-act="reopen"]'))$('[data-act="reopen"]').disabled=busy||!connected||!!pending;
    if($("#start")&&busy)$("#start button").disabled=true;
    if($("#start")&&!busy&&$("#start").oninput)$("#start").oninput();
    const signal=connected?(busy?"저장 중":"연결됨"):"연결 확인 중";
    if($("#signal").textContent!==signal) $("#signal").textContent=signal;
    $("#signal").classList.toggle("lost",!connected);
    if($("#devices")){
      const removed=data.devices.reduce((s,[,k])=>s+k,0)-sum(data);
      $("#devices").textContent=data.devices.map(([n,k])=>"기기 "+n+"번 "+k+"장").join("　·　")+
        (removed?"　− 선관위가 뺀 표 "+removed+"장 = 전체 "+sum(data)+"장":"");
    }
    if(!$("#total"))return;
    const n=sum(data),left=data.papers-n,hold=data.counts[3],frozen=busy||!connected||!!pending||data.paused;
    $(".tally").classList.toggle("cooling",cooling&&!data.paused);
    const done=!left&&connected&&!pending;
    const newlyDone=done && $("#finish").hidden;
    const next=hold?"따로 둔 "+hold+"장 판정이 남았어요.":data.paused?"입력이 멈춰 있어요.":data.mine.admin?
      "서명 "+data.signed+"명과 종이 "+n+"장이 맞아요. 팀별 표 수를 확인해 주세요.":"선관위의 최종 확인을 기다려 주세요.";
    const doneText=done?next:"";
    if($("#finish").textContent!==doneText) $("#finish").textContent=doneText;
    $("#finish").hidden=!done;
    $(".tally").classList.toggle("finished",done&&!hold&&!data.paused);
    const heading=!connected?"연결 확인 중":data.paused?"입력 멈춤":done?(hold?"표 입력 완료":"모두 셌어요"):"표 세기";
    if($("#heading").textContent!==heading) $("#heading").textContent=heading;
    $(".tally").classList.toggle("freeze",data.paused||!connected);
    $(".tally").classList.toggle("saving",busy);
    $("#total").textContent="전체 "+n+" / "+data.papers+"장";
    $("#remain").textContent="남은 표 "+left+"장"; $("progress").max=data.papers; $("progress").value=n;
    $("#mine").textContent="기기 "+data.mine.num+"번 · 내 입력 "+data.mine.subtotal+"장";
    const notice=!connected?"연결을 확인하세요":data.paused?"선관위가 멈췄어요":pending?"저장 확인 중":lastAck||(done?"입력을 마쳤어요.":"한 장씩 누르고 저장 완료를 확인하세요.");
    if($("#ack").textContent!==notice)$("#ack").textContent=notice;
    $(".ack").classList.toggle("saved",!pending&&connected&&!data.paused&&lastAck.includes("저장 완료"));
    $("#pending").hidden=!pending||busy;
    labels.forEach((k,i)=>{
      const count=$("#v"+i), value=data.counts[i]+(i===3?"장":"표");
      if(count.textContent!==value){
        if(count.textContent&&!matchMedia("(prefers-reduced-motion: reduce)").matches)
          count.animate?.([{opacity:.45,transform:"translateY(4px)"},{opacity:1,transform:"none"}],{duration:210});
        count.textContent=value;
      }
      $('[data-act="'+k+'"]').disabled=frozen||!left||cooling;
      const minus=$('[data-act="minus-'+k+'"]');
      const mine=data.mine.undo===i+1&&!data.paused;
      minus.disabled=busy||!!pending||!connected||!data.counts[i]||(!mine&&!data.mine.admin);
      minus.title=mine?"내 마지막 표 취소":data.mine.admin?"입력을 멈추고 확인 후 한 장 빼기":"이전 표는 선관위에 알려 주세요";
    });
    if(mode!=="chair" || !data.mine.admin)return;
    const locked=busy||!!pending||!connected;
    deductionControls(locked);
    revisionControls(locked);
    $('[data-act="pause"]').disabled=locked;
    const pause=$('[data-act="pause"]');
    if(pause.dataset.paused!==String(data.paused)){
      pause.dataset.paused=data.paused;
      pause.innerHTML=data.paused?icon("resume")+"다시 시작":icon("pause")+"입력 멈추기";
    }
    const review=$('[data-act="review"]');
    review.hidden=!done||!!hold||data.paused;
    review.disabled=locked||review.hidden||cooling;
    if(newlyDone && !review.hidden && !document.hidden && !$(".codes")?.matches(":not([hidden])")
      && $(".count-list").getBoundingClientRect().bottom>0)
      $(".review-actions").scrollIntoView({block:"nearest"});
    $("#reconcile").textContent=data.paused?"입력 멈춤 · "+n+"장 집계 / 기준 "+data.papers+"장":left?"아직 세지 않은 표가 "+left+"장 남았어요.":hold?"따로 둔 표 "+hold+"장을 확인해 주세요.":"서명, 종이, 센 표 수가 모두 맞아요.";
    const html=hold?'<h2>따로 둔 표 '+hold+'장</h2><p>선관위가 함께 보고 한 장씩 옮겨 주세요.</p><div class="choices">'+
      [...info.teams.map(t=>"기호 "+t.no+"번"),"무효표"].map((s,i)=>button("to-"+labels[i],s)).join("")+"</div>":"";
    if($("#holds").dataset.count!==String(hold)) {$("#holds").innerHTML=html;$("#holds").dataset.count=hold}
    for(const b of app.querySelectorAll("#holds button,#correction button")) b.disabled=locked||data.paused;
  }
  async function update(r,fresh=false) {
    if(!r?.ok){
      connected=false;if(!data&&!watching)message("연결을 다시 시도하고 있어요."); controls();
      if(r?.reason==="gone"){
        stopped=true; frame('<section class="sheet"><h1>종료된 채널</h1><p>'+why.gone+'</p><a href="'+base+'">첫 화면으로</a></section>',"small");
      }
      watching?.status(r?.reason==="gone"?"채널 종료":"연결 확인 중",true);
      if(stopped&&!watching){save(recentKey,recent().filter(x=>x.hash!==location.hash));localStorage.removeItem(key())}
      if(stopped&&watching) {watching.destroy();document.querySelector(".vscreen")?.remove();document.body.classList.remove("vote-wall")}
      return;
    }
    if(data&&r.version<data.version)return;
    if(!r.mine&&!watching) {sessionStorage.removeItem(key()+".active"); location.reload();return}
    if(data?.mine?.undo&&!r.mine?.undo&&!pending)lastAck="선관위가 표를 정리했어요";
    connected=navigator.onLine;
    const redraw=fresh||!data||r.phase!==data.phase||r.labels!==data.labels||r.eligible!==data.eligible;
    if(!data||r.labels!==data.labels){
      const next=await unlockJson(viewKey(),r.labels);
      if(!Array.isArray(next.teams)||next.teams.length!==2||typeof next.title!=="string"||
        next.teams.some(t=>!Number.isInteger(t.no)||t.no<1||t.no>99||!Array.isArray(t.names)||t.names.length!==3||
          t.names.some(n=>typeof n!=="string"||!n.trim()||n.length>12)))throw Error("명단 확인 필요");
      if(data&&r.version<data.version)return;
      info=next;
    }
    if(data&&r.version<data.version)return;
    if(watching) {
      if(!data||data.version!==r.version){
        const phase=r.paused&&r.phase==="counting"?"checking":r.phase;
        watching.render({phase,practice:r.practice,focus:0,expected:r.papers||0,paused:r.paused,hold:r.counts?.[3]||0,
          races:[{kind:"pick",numbers:info.teams.map(t=>t.no),counts:["counting","announced"].includes(phase)?r.counts.slice(0,3):null,
            total:r.counts?sum(r):r.papers}]},
          {title:info.title,school:info.school,teams:true,races:[{names:info.teams.map(t=>t.names.join(" · "))}]},r.updated);
      }
      watching.status(connected?"전광판 · 연결됨":"연결 확인 중",!connected);
    }
    data=r;
    if(watching)return;
    if(pending&&r.mine.seq>=pending.seq){
      message();lastAck=r.mine.event===pending.event?"저장 완료":"다른 입력과 겹쳤어요. 다시 확인하세요.";
      pending=null;localStorage.removeItem(key()+".pending");
    }
    if(redraw)dashboard(); controls();
  }
  async function poll(){
    clearTimeout(timer);
    if(stopped)return;
    if(!busy&&!reading&&!$("#setup")){
      reading=true;
      try {const r=await api({op:"read"}); if(!busy&&!$("#setup"))await update(r)}
      catch {connected=false; controls(); watching?.status("연결 확인 중",true); if(!data)message("주소와 연결 상태를 확인하세요.")}
      finally {reading=false}
    }
    // Only one polling timer, even when a visibility change interrupts a read.
    clearTimeout(timer);
    if(!stopped)timer=setTimeout(poll,document.hidden?6000:(watching||data?.phase==="counting")?800:1450);
  }
  async function change(op,args={}) {
    const p={op,version:data.version,...args};
    const r=op==="edit"&&!data.practice?await boardCall("vote_lobby",{p:{id,device,...p}}):await api(p);
    if(!r?.ok){if(!r)connected=false;if(op==="edit"&&r?.reason==="changed"){dashboard();await update(await api({op:"read"}),true)}message(why[r?.reason]||"연결이 불안정해요. 저장 상태를 다시 확인하세요.");return}
    if(op==="close"){stopped=true;save(recentKey,recent().filter(x=>x.hash!==location.hash));localStorage.removeItem(key());nav();return}
    await update(r,op==="edit");
  }
  async function count(kind){
    if(pending&&kind!=="retry")return;
    if(!pending){
      if(!connected||data.paused||kind==="retry")return;
      if(kind!=="undo"){
        if(cooling||sum(data)>=data.papers)return;
        cooling=true;
        $(".tally").style.setProperty("--tap-delay",tapDelay+"ms");
        setTimeout(()=>{cooling=false; controls()},tapDelay);
      }
      const job={op:"count",seq:data.mine.seq+1,event:rand(),kind,epoch:data.epoch};
      save(key()+".pending",job);pending=job; controls();
    }
    const job=pending, undoName=piles()[data.mine.undo-1];
    const r=await api(job)||await api(job);
    if(!r){connected=false;$("#pending").hidden=false;$("#pending").scrollIntoView({block:"nearest"});return}
    if(!r.ok){pending=null;localStorage.removeItem(key()+".pending");lastAck="이번 입력은 반영되지 않았어요";message(why[r.reason]);await update(await api({op:"read"}));return}
    await update(r);
    if(r.mine.event!==job.event)return;
    lastAck=job.kind==="undo"?(undoName||"내 입력")+" −1 · 취소 완료":piles()[labels.indexOf(job.kind)]+" +1 · 저장 완료";
    const b=$('[data-act="'+job.kind+'"]');
    if(b?.animate&&!matchMedia("(prefers-reduced-motion: reduce)").matches)b.animate([{transform:"scale(.97)"},{transform:"none"}],{duration:190});
  }
  function print(kind){
    const candidates=info.teams.map(t=>({name:t.names.join(" · "),no:t.no}));
    const config={title:(data.practice?"[연습] ":"")+info.title,mode:"paper",teams:true,voters:data.eligible,races:[{title:"학생회 임원",type:"pick",candidates}]};
    if(kind==="ballots"||kind==="roster-print") {
      if(!data.mine.admin||data.phase!=="ready")return;
      if(config.voters>1000){
        const amount=prompt("한 번에 최대 1,000명분까지 인쇄할 수 있어요. 인쇄할 인원수를 입력하세요.","1000");
        if(amount===null)return;
        if(!/^\d{1,4}$/.test(amount)||+amount<1||+amount>1000)return message("1명부터 1,000명까지 입력하세요.");
        config.voters=+amount;
      }
      return kind==="ballots"?viewPrintBallots(config):viewPrintRoster(config);
    }
    const tallies={r1:{invalid:data.counts[2]}};
    candidates.forEach((c,i)=>tallies.r1["c"+c.no]=data.counts[i]);
    printElectionDocument(kind,config,
      {phase:"closed",approvedAt:data.updated,roster:data.signed,ballots:data.papers,tallies,
        school:info.school,electionDate:info.day},candidates[+(data.counts[1]>data.counts[0])]);
  }
  app.addEventListener("click",e=>{
    const b=e.target.closest("[data-act]");if(!b||busy||b.disabled)return;
    const a=b.dataset.act;
    if(a==="new"||a==="try")return setup(a==="try");
    if(a==="cancel"){
      if(data){dashboard();controls()}
      else {
        mode=id=secret=device=undefined;
        if(roster) return nav("#legacy");
        history.replaceState(null,"",base); home();
      }
      return;
    }
    if(a==="import")return $("#roster").click();
    if(a==="room-number"&&entryCode&&mode==="chair"&&data?.mine?.admin){
      if(b.getAttribute("aria-expanded")==="true")return hideNumber();
      closeCode();
      clearTimeout(numberTimer);
      b.setAttribute("aria-expanded","true");
      b.textContent="채널 번호  "+entryCode+"  ·  숨기기";
      numberTimer=setTimeout(hideNumber,30000);
      return;
    }
    if(a==="lock"){sessionStorage.removeItem(key()+".active");location.reload();return}
    if(a==="edit")return setup(data.practice,true);
    if(a==="qr"||a==="qr-chair"){hideNumber();return phoneCode(b)}
    if(a==="hide-code") {
      const active=$('.device-links [aria-expanded="true"]');
      closeCode();active?.focus();return;
    }
    if(a.startsWith("copy-")){
      if(mode!=="chair"||!data?.mine?.admin)return;
      if(a==="copy-school"&&(!entryCode||!confirm("이 링크로 전광판을 볼 수 있고, 선관위 번호를 알면 개표도 할 수 있어요. 담당자끼리만 공유할 링크를 복사할까요?")))return;
      const value=a==="copy-school"?base+schoolHash(id,viewKey(),entryCode):link(a.slice(5));
      if(!navigator.clipboard?.writeText)return prompt("주소 복사",value);
      navigator.clipboard.writeText(value).then(()=>{const old=b.textContent;if(old==="복사했어요")return;b.textContent="복사했어요";setTimeout(()=>b.textContent=old,1700)},()=>prompt("주소 복사",value));return;
    }
    if(a==="report"||a==="certificates"||a==="ballots"||a==="roster-print")return print(a);
    if(labels.includes(a)||a==="retry")return run(()=>count(a));
    if(a.startsWith("minus-")){
      const kind=a.slice(6),i=labels.indexOf(kind);
      if(i<0||!connected||pending||!data.counts[i])return;
      if(data.mine.undo===i+1&&!data.paused)return run(()=>count("undo"));
      if(mode!=="chair" || !data.mine.admin)return;
      return run(async()=>{
        if(!data.paused){
          if(!confirm(piles()[i]+"의 이전 표입니다. 모든 기기의 입력을 멈추고 확인할까요?"))return;
          await change("pause");
        }
        if(!data.paused||!$("#pile")||!data.counts[i])return;
        $("#deduct").open=true;
        $("#pile").value=kind;
        $("#deduct").scrollIntoView({block:"center"});
        await removeOne();
      });
    }
    if(a==="history")return run(async()=>{
      const r=await api({op:"read",log:true});if(!r?.ok)return message("연결을 확인해 주세요.");
      const el=document.createElement("a");
      const words={a:"기호 "+info.teams[0].no+"번",b:"기호 "+info.teams[1].no+"번",hold:"따로 확인",invalid:"무효",remove:"중복 한 장 빼기",undo:"내 입력 취소",review:"최종 확인",edit:"정보 수정",pause:"일시정지",resume:"재개",announce:"당선 발표",correct:"정정",resolve:"판정",count:"입력",reopen:"다시 세기",start:"시작"};
      // Walk backwards so pre-revision rows show the totals in force at the time.
      let target=r.papers;
      const rows=[...(r.log||[])].reverse().map(([v,n,action,counts,t])=>{
        const parts=action.split("/");
        const revision=parts[0]==="revise";
        const desc=revision?"개표 장수 정정 "+parts[1]+"장 → "+parts[2]+"장":parts.map(x=>words[x]).join(" → ");
        const row=[code(),r.practice?"연습":"실전",target,target,v,
          new Date(t).toLocaleString("sv-SE",{timeZone:"Asia/Seoul"}),n,desc,...counts,revision?revisionReasons[parts[3]]:""];
        if(revision)target=+parts[1];
        if(action==="start")target=null;
        return row;
      }).reverse();
      const lines=[["채널","구분","서명 인원","종이 수","순서","처리 시각 (한국)","기기","처리 내용",words.a,words.b,"무효","따로 확인","정정 사유"],...rows];
      el.href=URL.createObjectURL(new Blob(["\uFEFF"+lines.map(row=>row.join(",")).join("\r\n")],{type:"text/csv;charset=utf-8"}));
      el.download="개표기록-"+code()+".csv";el.click();setTimeout(()=>URL.revokeObjectURL(el.href),3000);
    });
    if(a==="stop-all"&&!data.paused)return run(()=>change("pause"));
    if(a==="remove")return run(removeOne);
    if(a==="pause")return run(()=>change(data.paused?"resume":"pause"));
    if(a==="review"||a==="reopen")return run(()=>change(a));
    if(a==="correct"||a.startsWith("to-")){
      const from=a==="correct"?$("#from").value:"hold",kind=a==="correct"?$("#to").value:a.slice(3);
      const names=piles();
      if(from===kind||!data.counts[labels.indexOf(from)])return message("옮길 표와 목적지를 확인하세요.");
      if(confirm(names[labels.indexOf(from)]+" 한 장을 "+names[labels.indexOf(kind)]+"로 옮길까요?"))
        run(()=>change(from==="hold"?"resolve":"correct",{kind,from}));
    }
  });
  app.addEventListener("click",e=>{
    if(busy && $("#access")){e.preventDefault();return}
    // Keep the opening click in this document so Web Audio can start immediately.
    if (e.target.closest('a[href="#demo"]') && !e.defaultPrevented && e.button === 0 &&
        !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && preview) {
      e.preventDefault();
      preview();
      return;
    }
    if(school&&e.target.closest(".brand")&&mode==="chair"){e.preventDefault();location.reload();return}
    if(e.target.closest(".brand")&&mode&&mode!=="screen")sessionStorage.removeItem(key()+".active");
  });
  addEventListener("hashchange",()=>location.reload());
  document.body.classList.add("paper-room");
  if(location.hash.startsWith("#school="))return schoolHome();
  if(!route){
    home();
    if(location.hash==="#try"||location.hash==="#new") setup(location.hash==="#try");
    else if(location.hash) message("채널 링크가 잘렸어요. 선관위에서 보낸 주소 전체를 열어 주세요.");
    return;
  }
  if(!canShare()){frame('<h1>인터넷에 연결한 뒤 사이트에서 열어 주세요.</h1>');return}
  function openScreen(){
    document.body.classList.add("vote-wall");
    const host=document.createElement("main");document.body.append(host);
    watching=createVoteScreen(host,()=>nav());watching.status("연결하는 중",true);
  }
  if(mode==="screen")openScreen();
  else{
    device=read(key()+".active",sessionStorage)||makeKey();
    pending=read(key()+".pending");
    if(!read(key()+".active",sessionStorage)){login();return}
    frame('<p>최근에 센 표를 확인하고 있어요.</p>');
  }
  if(mode==="chair"){
    roomAccess({op:"status",id,device,admin:secret}).then(r=>{
      entryCode=r?.code;
      for(const b of app.querySelectorAll("#room-number,#school-copy"))b.hidden=!entryCode;
    });
  }
  startPolling();
};
