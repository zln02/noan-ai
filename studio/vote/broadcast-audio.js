/* Playback is local to this display. Only fixed cues and music are loaded.
   No microphone, speech service, candidate names or storage. */
/* Announce a new event only on a forward, visible, confirmed count.
   A correction may change the leader, but it isn't a new ballot. */
function createElectionCues() {
  let previous, lead, high, used, lastTurn;
  function reset() {
    previous = null;
    lead = high = 0;
    used = new Set();
    lastTurn = -Infinity;
  }
  reset();
  return function read(snapshot, now) {
    if (!snapshot) { reset(); return ""; }
    const {a,b,total,expected,hold} = snapshot;
    const before = previous;
    const remaining = expected - total;
    const sign = Math.sign(a - b);
    const oldLead = lead;
    const forward = before && expected === before.expected && total > before.total &&
      total > high && a >= before.a && b >= before.b && hold === 0;
    previous = snapshot;
    high = Math.max(high,total);
    if (sign || !forward) lead = sign;
    if (!forward || !expected || remaining < 0) return "";
    if (remaining === 0) return "close";
    const marks = [
      ["five",expected >= 15 && remaining === 5],
      ["ten",expected >= 30 && remaining === 10],
      ["late",total / expected >= .9 && before.total / expected < .9],
      ["half",total / expected > .5 && before.total / expected <= .5],
      ["quarter",total / expected > .25 && before.total / expected <= .25]
    ];
    for (const [key, reached] of marks) {
      if (reached && !used.has(key)) {
        used.add(key);
        return key;
      }
    }
    if (a+b < 6 || a+b === before.a+before.b) return "";
    if (sign && oldLead && sign !== oldLead && now-lastTurn >= 7500) {
      lastTurn = now;
      return "turn";
    }
    if (!sign && before.a!==before.b && !used.has("tie")) {
      used.add("tie");
      return "tie";
    }
    return "";
  };
}

window.createBroadcastAudio = function (host) {
  const $ = selector => host.querySelector(selector);
  const dock = document.createElement('div');
  dock.className = 'air-dock';
  dock.innerHTML = `
    <button type="button" class="air-toggle" aria-pressed="false">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
        <path d="M3 9h4l5-4v14l-5-4H3z"/>
        <path class="air-off" d="m16 10 5 5m0-5-5 5"/>
        <path class="air-on" d="M16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14"/>
      </svg><span>방송 켜기</span><span class="air-short">AI 음성</span>
    </button>
    <button type="button" class="air-mix" aria-label="방송 음량 조절" aria-expanded="false" aria-controls="air-panel">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
        <path d="M3 7h5m5 0h8M3 17h9m5 0h4"/><circle cx="10.5" cy="7" r="2.5"/><circle cx="14.5" cy="17" r="2.5"/>
      </svg>
    </button>
    <section id="air-panel" aria-label="방송 음량" hidden>
      <h2>방송 음량</h2>
      <button type="button" class="air-close" aria-label="음량 조절 닫기">×</button>
      <label>AI 아나운서 <output>85%</output>
        <input type="range" aria-label="AI 아나운서" value="85">
      </label>
      <label>배경음악 <output>32%</output>
        <input type="range" aria-label="배경음악" value="32">
      </label>
      <p>이 화면에서만 들려요. 한쪽을 0%로 내리면 해당 소리만 꺼져요.</p>
    </section>`;
  $('.vs-full').before(dock);
  const caption = document.createElement('div');
  caption.className = 'air-caption';
  caption.hidden = true;
  caption.innerHTML = '<b><i></i><i></i><i></i><i></i></b><strong>AI 음성</strong><span></span>';
  $('.vs-index').after(caption);
  const toggle = $('.air-toggle'), mix = $('.air-mix'), panel = $('#air-panel');
  const [voice, music] = dock.querySelectorAll('input');
  const text = {
    tie:'두 팀의 득표수가 같습니다', turn:'선두가 바뀌었습니다',
    ten:'10장 남았습니다', five:'5장 남았습니다', close:'모든 표를 셌습니다. 선관위 확인을 기다려 주세요',
    quarter:'개표율이 25%를 넘었습니다',
    ready:'잠시 후 개표 방송을 시작합니다', start:'지금부터 개표를 시작합니다',
    live:'실시간 개표 현장입니다', half:'개표가 절반을 넘어섰습니다',
    late:'개표가 막바지에 접어들었습니다', review:'개표 결과를 최종 확인하고 있습니다',
    win1:'기호 1번 팀이 당선됐습니다', win2:'기호 2번 팀이 당선됐습니다', win:'당선 팀이 확정됐습니다'
  };
  const files = new Map();
  let ctx, bed, mic, track, speech, musicId = 0, cueId = 0, enabled = false, offline = false, closed = false;
  let lastSide = 0;
  let finalPlayed = false, queued = '';
  let stage = '', progress = 0, current = '', lastTalk = -Infinity;
  const isFinal = () => stage.startsWith('win');
  const audible = () => enabled && !closed && !offline && !document.hidden && stage !== 'quiet';

  function showPanel(open) {
    panel.hidden = !open;
    mix.setAttribute('aria-expanded', String(open));
    if (open) voice.focus();
  }
  function outside(e) { if (!dock.contains(e.target)) showPanel(false); }
  function escape(e) {
    if (e.key === 'Escape' && !panel.hidden) { showPanel(false); mix.focus(); }
  }
  mix.onclick = () => showPanel(panel.hidden);
  $('.air-close').onclick = () => { showPanel(false); mix.focus(); };
  host.addEventListener('pointerdown', outside);
  host.addEventListener('focusin', outside);
  host.addEventListener('keydown', escape);

  // Only a live transition to an approved result gets an intro. It never
  // delays the result on initial load, with sound off, or with reduced motion.
  const intro = document.createElement('div');
  intro.className = 'air-reveal';
  intro.hidden = true;
  intro.setAttribute('aria-hidden', 'true');
  intro.innerHTML = '<i></i><strong>선관위 최종 확인</strong><b>당선 팀 발표</b><i></i>';
  host.append(intro);
  let revealTimer;
  function endIntro() {
    clearTimeout(revealTimer);
    intro.hidden = true;
    host.classList.remove('air-opening');
  }
  function reveal() {
    if (!+voice.value || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    intro.hidden = false;
    host.classList.add('air-opening');
    revealTimer = setTimeout(() => { endIntro(); display(); }, +music.value ? 2580 : 2050);
  }

  function display() {
    toggle.setAttribute('aria-pressed', String(enabled));
    toggle.querySelector('span').textContent = !enabled ? '방송 켜기' : !audible() ? '소리 대기' : '소리 끄기';
    toggle.setAttribute('aria-label', enabled ? '방송 소리 끄기' : '방송 켜기 · AI 음성과 배경음악');
    dock.classList.toggle('on-air', enabled);
    caption.hidden = !current || !+voice.value;
    caption.querySelector('span').textContent = intro.hidden ? (text[current] || '') : '선거관리위원회의 최종 확인 결과입니다';
  }
  function levels() {
    if (!ctx) return;
    if (ctx.state === "closed") return;
    const talking = speech && +voice.value > 0;
    const volume = music.value / 100 * (isFinal() ? 1.45 : stage === 'review' ? .55 : 1);
    mic.gain.setTargetAtTime(voice.value / 100, ctx.currentTime, .015);
    bed.gain.cancelScheduledValues(ctx.currentTime);
    bed.gain.setTargetAtTime(volume * (talking ? .29 : 1), ctx.currentTime, talking ? .045 : .26);
  }
  for (const slider of [voice, music]) slider.oninput = () => {
    slider.parentNode.querySelector('output').textContent = slider.value + '%';
    if (slider === voice && !+voice.value) stopVoice();
    levels(); display();
  };

  function stopVoice() {
    queued = '';
    endIntro();
    cueId++;
    if (speech) { speech.onended = null; speech.stop(); speech = null; }
    current = '';
    levels(); display();
  }
  function silence() {
    musicId++;
    if (track) { track.stop(); track = null; }
    stopVoice();
  }
  function warn(message) {
    notice.hidden = false;
    notice.textContent = message;
  }
  const notice = document.createElement('div');
  notice.className = 'air-notice';
  notice.setAttribute('role', 'status');
  notice.hidden = true;
  host.append(notice);

  function load(key) {
    if (!files.has(key)) {
      const opts = typeof AbortSignal !== 'undefined' && AbortSignal.timeout ?
        {signal: AbortSignal.timeout(12000)} : {};
      const winter = host.classList.contains('december') && (key==='count' || key==='finale');
      const file = fetch('audio/' + (winter ? 'winter-' : '') + key + '.mp3', opts)
        .then(r => { if (!r.ok) throw Error(); return r.arrayBuffer(); })
        .then(bytes => ctx.decodeAudioData(bytes))
        .catch(() => { files.delete(key); return null; });
      files.set(key, file);
    }
    return files.get(key);
  }
  function play(buffer, output, loop = false, delay = 0) {
    const node = ctx.createBufferSource();
    node.buffer = buffer;
    node.loop = loop;
    node.connect(output);
    node.start(ctx.currentTime + delay);
    return node;
  }
  async function score() {
    if (!audible() || track) return;
    const id = ++musicId, final = isFinal();
    const buffer = await load(final ? 'finale' : 'count');
    if (!audible() || id !== musicId || final !== isFinal()) return;
    if (!buffer) return warn('배경음악을 불러오지 못했어요. 방송을 껐다 다시 켜 주세요.');
    levels();
    track = play(buffer, bed, !final);
  }
  async function speak(key) {
    stopVoice();
    if (!audible() || !key || !+voice.value) return;
    queued = key;
    const id = cueId;
    lastTalk = performance.now();
    const buffer = await load(key);
    if (!audible() || id !== cueId || !+voice.value) return;
    if (!buffer) { endIntro(); display(); return warn('안내 음성을 불러오지 못했어요. 방송을 껐다 다시 켜 주세요.'); }
    queued = '';
    current = key;
    const delay = isFinal() && +music.value ? .65 : .12;
    speech = play(buffer, mic, false, delay);
    speech.onended = () => {
      if (id !== cueId) return;
      speech = null; current = '';
      levels(); display();
    };
    levels();
    if (delay > .5) {
      // Give the brass pickup a half beat before the announcer comes in.
      bed.gain.setValueAtTime(music.value / 100 * 1.25, ctx.currentTime);
      bed.gain.setTargetAtTime(music.value / 100 * .42, ctx.currentTime + .48, .04);
    }
    display();
  }

  function update(next, ratio, beat, count) {
    const prev = stage;
    stage = next;
    progress = ratio;
    if (stage === 'quiet') { silence(); return; }
    if (!isFinal()) finalPlayed = false;
    if (!audible()) return;
    if (stage !== prev) {
      if (isFinal() || prev.startsWith('win')) silence();
      score();
      if (isFinal()) { finalPlayed = true; speak(stage); reveal(); }
      else if (stage !== 'counting') speak(stage);
      else if (prev === 'ready') speak('start');
      else stopVoice();
      return;
    }
    if(stage !== 'counting') return;
    const cue = queued || current;
    const sign = count ? Math.sign(count.a-count.b) : 0;
    const left = count ? count.expected-count.total : null;
    if ((cue==='half' && ratio<=.5) || (cue==='late' && ratio<.9) ||
        (cue==='quarter' && ratio<=.25) || (cue==='tie' && count?.a!==count?.b) ||
        (cue==='turn' && sign!==lastSide) || (cue==='close' && left!==0) ||
        (queued==='five' && left!==5) || (queued==='ten' && left!==10)) stopVoice();
    // No narration backlog. A newer tally must never trigger a stale call.
    if (!beat || (beat!=='close' && (speech || queued))) return;
    const interval = beat==='close' ? 0 : ['ten','five','turn'].includes(beat) ? 4800 : 7200;
    if (performance.now()-lastTalk>=interval) { lastSide=sign; speak(beat); }
  }
  // Do not restart the victory sequence on each network poll or tab switch.
  function sync() {
    if (!audible()) { silence(); return; }
    if (!isFinal() || !finalPlayed) score();
    if (isFinal() && !finalPlayed) { finalPlayed = true; speak(stage); }
    display();
  }
  toggle.onclick = async () => {
    showPanel(false);
    notice.hidden = true;
    if (enabled) { enabled = false; silence(); return; }
    try {
      if (!ctx) {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        mic = ctx.createGain(); bed = ctx.createGain();
        mic.gain.value = bed.gain.value = 0;
        mic.connect(ctx.destination); bed.connect(ctx.destination);
      }
      enabled = true;
      display();
      await ctx.resume();
      if (!enabled || closed) return;
      if (audible() && isFinal()) finalPlayed = true;
      score();
      speak(stage === 'counting' ? (progress ? 'live' : 'start') : stage);
      // Cache the fixed cues on the display, even when it joins midway.
      [...Object.keys(text),'count','finale'].forEach(load);
    } catch {
      enabled = false; silence();
      warn('소리를 켤 수 없어요. 새로고침 후 방송을 다시 켜 주세요.');
    }
  };
  document.addEventListener('visibilitychange', sync);
  return {
    update,
    connection(lost) {
      if (offline === lost) return;
      offline = lost;
      sync();
    },
    destroy() {
      closed = true;
      document.removeEventListener('visibilitychange', sync);
      host.removeEventListener('pointerdown', outside);
      host.removeEventListener('focusin', outside);
      host.removeEventListener('keydown', escape);
      silence(); ctx?.close().catch(()=>{});
      files.clear();
    }
  };
};
