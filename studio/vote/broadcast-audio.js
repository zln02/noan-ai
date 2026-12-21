/* Only the two-team display loads these same-origin recordings.
   The audio timeline never writes to a live tally or determines its winner. */
function validTally({a,b,total,expected,hold}) {
  return [a,b,total,expected,hold].every(n => Number.isSafeInteger(n) && n >= 0) &&
    expected > 0 && a+b+hold <= total && total <= expected;
}
function corrected(before, count) {
  return before.expected !== count.expected || count.a < before.a || count.b < before.b ||
    count.total - before.total < count.a + count.b - before.a - before.b ||
    [0,1].some(i => before.numbers?.[i] !== count.numbers?.[i]);
}

/* Announce a new event only on a forward, visible, confirmed count.
   A correction may change the leader, but it isn't a new ballot. */
function createElectionCues() {
  let previous, lead, high, used, lastTurn, lastTie;
  function reset() {
    previous = null;
    lead = high = 0;
    used = new Set();
    lastTurn = lastTie = -Infinity;
  }
  reset();
  function read(snapshot, now) {
    // The closing cue is neutral even when the last paper reverses the lead.
    read.turned = false;
    if (!snapshot) { reset(); return ""; }
    if (!validTally(snapshot)) { previous = null; return ""; }
    const {a,b,total,expected,hold} = snapshot;
    const before = previous;
    const remaining = expected - total;
    const sign = Math.sign(a - b);
    const oldLead = lead;
    previous = snapshot;
    const clean = before && !hold && !before.hold && !corrected(before,snapshot);
    if (clean && total === before.total) return ""; // Polling a tie preserves the last leader.
    const forward = clean && total > high;
    high = Math.max(high,total);
    if (sign || !forward) lead = sign;
    if (!forward) return "";
    const changed = a+b > before.a+before.b;
    read.turned = changed && sign * oldLead < 0;
    if (remaining === 0) return "close";
    const turn = read.turned && (before.a === before.b || now-lastTurn >= 2500);
    const tie = changed && !sign && before.a !== before.b && now-lastTie >= 1450;
    // Prefer a live pass through a tie to a percentage reached on the same ballot.
    if (turn && before.a === before.b) { lastTurn = now; return "turn"; }
    if (tie) { lastTie = now; return "tie"; }
    const marks = [
      ["five",remaining === 5],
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
    if (turn) { lastTurn = now; return "turn"; }
    return "";
  }
  return read;
}

// Same offsets as tools/prepare-vote-music.py. The channel cannot supply URLs.
const cuesheet = {
  ready:    {title:'대기 음악', start:0,   loop:4,      end:49},
  count:    {title:'개표 중',   start:50,  loop:54.72,  end:128},
  race:     {title:'접전',     start:129, loop:135,    end:191},
  review:   {title:'최종 확인', start:192, loop:196.35, end:218},
  victory:  {title:'당선 · 마무리', start:219, end:275.5}
};

function musicFor(stage, count, previous) {
  if (['win', 'win1', 'win2'].includes(stage)) return 'victory';
  if (stage === 'ready' || stage === 'review') return stage;
  if (stage !== 'counting') return '';
  if (!count || !validTally(count) || count.hold) return 'count';
  const {a,b,total,expected} = count;
  if (total === expected) return 'review';
  // No race music while a ballot is disputed. Keep a margin between
  // entering and leaving a close race so a single vote can't flip it back.
  const margin = previous === 'race' ? 4 : 2;
  return a+b >= Math.min(6,Math.ceil(expected/2)) && total >= expected/2 && Math.abs(a-b) <= margin ? 'race' : 'count';
}

// Candidate numbers come from the confirmed tally.
const commentary = {
  "start": "학생회 임원 선거, 지금부터 개표를 시작합니다.",
  "first": "첫 표가 들어왔습니다.",
  "guide": "전광판 아래쪽을 보시면 남은 투표지 수가 나옵니다.",
  "live": "학생회 임원 선거, 개표가 진행 중입니다.",
  "quarter": "전체 투표지의 4분의 1을 셌습니다.",
  "third": "전체 투표지의 3분의 1을 넘겼습니다.",
  "half": "개표가 절반을 넘었습니다.",
  "stretch": "개표가 어느새 4분의 3 지점까지 왔습니다.",
  "duel": "두 팀, 한두 표 차로 접전을 벌이고 있습니다.",
  "gap": "두 팀의 차이는 단 한 표입니다.",
  "narrow": "두 표 차까지 좁혀졌습니다.",
  "chase": "한 표 차까지 따라붙었습니다.",
  "widen": "두 팀의 표 차가 조금 더 벌어졌습니다.",
  "tie": "두 팀의 표가 같아졌습니다.",
  "equal": "다시 동점입니다.",
  "turn": "선두가 바뀌었습니다.",
  "pass1": "역전입니다! 기호 1번 팀이 앞서갑니다.",
  "pass2": "역전입니다! 기호 2번 팀이 앞서갑니다.",
  "late": "개표가 막바지에 접어들었습니다.",
  "ten": "남은 투표지는 열 장입니다.",
  "five": "다섯 장 남았습니다.",
  "last": "마지막 한 장입니다.",
  "close": "투표지를 모두 셌습니다.",
  "review": "선거관리위원회가 팀별 득표수를 확인하고 있습니다.",
  "wait": "확인이 끝나는 대로 이 자리에서 결과를 전해 드리겠습니다.",
  "win1": "기호 1번 팀이 당선됐습니다. 축하합니다!",
  "win2": "기호 2번 팀이 당선됐습니다. 축하합니다!",
  "win": "화면에 보이는 팀이 당선됐습니다. 축하합니다!",
  "applause": "선거를 위해 애쓴 두 팀 모두에게 큰 박수 부탁드립니다.",
  "thanks": "투표에 함께해 주신 여러분, 고맙습니다.",
  "ready": "잠시 후 학생회 임원 선거 개표를 시작합니다.",
  "rule": "득표율은 무효표를 뺀 유효표를 기준으로 계산합니다.",
  "prelude": "학생회 임원 선거 결과입니다.",
  "break1": "동점을 깬 건 기호 1번 팀입니다.",
  "break2": "동점을 깬 건 기호 2번 팀입니다.",
  "caught": "방금 두 팀, 동점까지 갔습니다.",
  "caughtAgain": "조금 전에도 두 팀의 표가 같았죠."
};

function afterTie(before, count, used, recordings) {
  // A tied score on the previous paper is a fact even if a new paper
  // arrives faster than the voice can finish. Never infer a winner here.
  if (!before || before.a !== before.b || !before.a || count.a === count.b ||
      before.hold || count.hold || count.total !== before.total + 1 ||
      count.total >= count.expected || corrected(before, count)) return '';
  if (!used.has('caught') && recordings.has('caught')) return 'caught';
  const number = count.numbers?.[count.a > count.b ? 0 : 1];
  const call = 'break' + number;
  if ([1,2].includes(number) && !used.has(call) && recordings.has(call)) return call;
  return !used.has('caughtAgain') && recordings.has('caughtAgain') ? 'caughtAgain' : '';
}

function extraCall(before, count, used) {
  if (!before || !count || count.hold || before.hold || !validTally(count) ||
      count.total <= before.total || corrected(before,count)) return '';
  const {a,b,total,expected} = count;
  const gap = Math.abs(a-b), oldGap = Math.abs(before.a-before.b);
  const left = expected - total;
  if (!left) return '';
  if (total === 1 && a+b === 1) return 'first';
  if (left === 1 && expected >= 8) return 'last';
  if (expected < 12) return '';
  const reached = n => total >= n && before.total < n;
  const calls = [
    ['guide', total >= 3 && total < expected*.22],
    ['third', reached(Math.floor(expected/3)+1)],
    ['stretch', reached(Math.ceil(expected*.75))],
    ['chase', gap === 1 && oldGap > 1],
    ['gap', gap === 1 && a+b > 3],
    ['narrow', gap === 2 && oldGap > 2],
    ['widen', gap >= 4 && gap > oldGap],
    ['duel', gap > 0 && gap <= 2 && a+b >= 8],
    ['rule', a+b > 0 && total > expected*.4 && left > 10]
  ];
  return calls.find(([key,ok]) => ok && !used.has(key))?.[0] || '';
}
function voiceClip(key, count, recordings) {
  if (key === 'turn' && count && count.a !== count.b) {
    const n = count.numbers?.[count.a > count.b ? 0 : 1];
    if ((n===1 || n===2) && recordings?.has('pass'+n)) return 'pass'+n;
  }
  return key;
}

/* Render one original two-stick roll in memory. Audio time, not display
   frame rate, controls the accents, brief rest and downbeat. */
function createResultRoll(context) {
  const rate = 32000, impact = 3.03, size = Math.ceil(rate * (impact + 1.68));
  const clip = context.createBuffer(2, size, rate);
  const tau = Math.PI * 2;
  for (let side = 0; side < 2; side++) {
    const samples = clip.getChannelData(side);
    let seed = 165 + side;
    const noise = () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 2147483648 - 1;
    };
    function hit(at, pitch, level, decay, hand) {
      const offset = Math.round(rate * at);
      const gain = level * (hand === side ? 1 : .79);
      let low = 0, mid = 0;
      for (let k=0; k<rate*decay*6 && offset+k<size; k++) {
        const t = k/rate;
        const phase = tau*pitch*(t + .009*(1-Math.exp(-83*t)));
        const body = Math.sin(phase) + .37*Math.sin(1.56*phase) + .21*Math.sin(2.18*phase);
        low += .65*(noise()-low);
        mid += .15*(low-mid);
        const wire = (low-mid)*Math.exp(-t*24);
        samples[offset+k] += gain * Math.min(t*650,1) *
          (.65*body*Math.exp(-t/decay) + .74*wire);
      }
    }
    // Three deep accents, then shorter and louder alternating strokes.
    for (let i=0; i<3; i++) hit(.015+i, 84+6*i, .58+i*.065, .18, i%2);
    for (let i=0; i<28; i++) {
      const u = i/27, at = .045 + 2.81*(1.57*u-.57*u*u);
      const strength = (.22 + .17*u + .23*u**6) * (i%4===0 ? 1 : .79);
      hit(at, 142+(i%2)*33+11*u, strength, .078-.031*u, i%2);
    }
    // The neutral introduction and the winning number use separate clips.
    hit(impact, 58, .87, .36, 0);
    hit(impact+.013, 109, .62, .23, 1);
    const lateEcho = Math.round((side ? .087 : .103) * rate);
    const earlyEcho = Math.round((side ? .067 : .059) * rate);
    let band = 0, floor = 0;
    for (let i=0; i<size; i++) {
      const t = i/rate - impact;
      const hiss = noise();
      band += .34*(hiss-band);
      floor += .064*(band-floor);
      if (t<-.105) samples[i] += (band-floor)*.56*Math.exp((t+.105)*4.1);
      if (t>=0) samples[i] += (.26*(hiss-band) + .19*band)*Math.exp(-4*t);
      const room = i > rate*.103 ? samples[i-lateEcho]*.23 + samples[i-earlyEcho]*.19 : 0;
      // Fade even the room reflections to silence for a breath before the hit.
      const rest = t < 0 ? Math.max(0, Math.min(1, (-t-.14)/.055)) : 1;
      samples[i] = Math.tanh(samples[i]+room) * rest * Math.min(1,(size-i)/960);
    }
  }
  return clip;
}

// A short blade scrape. A moving band of noise leaves the voice's low mids clear.
function createIceSwish(context) {
  const rate = 32000, size = Math.round(rate*.32);
  const clip = context.createBuffer(2, size, rate);
  let fast = 0, slow = 0;
  const left = clip.getChannelData(0), right = clip.getChannelData(1);
  for (let i=0; i<size; i++) {
    const u = i/size;
    fast += (.72-.38*u)*(Math.random()*2-1-fast);
    slow += .22*(fast-slow);
    const scrape = (fast-slow)*Math.sin(Math.PI*u)**2*(1-u);
    left[i] = scrape*(1-.56*u);
    right[i] = scrape*(.44+.56*u);
  }
  return clip;
}

window.createBroadcastAudio = function (host) {
  const description = document.querySelector('meta[name="description"]');
  const pageTitle = document.title, pageDescription = description?.content;
  document.title = '학생회 개표방송 with CLOVA Dubbing';
  if (description) description.content = '본 방송에는 클로바더빙(CLOVA Dubbing)의 AI 보이스가 사용되었습니다. #클로바더빙 #조수빈 https://clovadubbing.naver.com';
  const $ = selector => host.querySelector(selector);
  const dock = document.createElement('div');
  dock.className = 'air-dock';
  dock.innerHTML = `
    <button type="button" class="air-toggle" aria-pressed="false">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
        <path d="M3 9h4l5-4v14l-5-4H3z"/>
        <path class="air-off" d="m16 10 5 5m0-5-5 5"/>
        <path class="air-on" d="M16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14"/>
      </svg><span>방송 켜기</span><span class="air-short">해설</span>
    </button>
    <button type="button" class="air-mix" aria-label="방송 음량 조절" aria-expanded="false" aria-controls="air-panel">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
        <path d="M3 7h5m5 0h8M3 17h9m5 0h4"/><circle cx="10.5" cy="7" r="2.5"/><circle cx="14.5" cy="17" r="2.5"/>
      </svg>
    </button>
    <section id="air-panel" aria-label="방송 음량" hidden>
      <h2>방송 소리</h2>
      <button type="button" class="air-close" aria-label="소리 설정 닫기">×</button>
      <p class="air-source" role="status" hidden></p>
      <p class="air-track air-feedback" role="status"></p>
      <p class="air-track air-score" role="status"></p>
      <button type="button" class="air-start" hidden>방송 켜기</button>
      <button type="button" class="air-retry" hidden>소리 다시 불러오기</button>
      <button type="button" class="air-silent" hidden>소리 없이 시작</button>
      <label><span class="air-label">개표 해설</span> <output>85%</output>
        <input type="range" aria-label="개표 해설" value="85">
      </label>
      <label>배경음악 <output>44%</output>
        <input type="range" aria-label="배경음악" value="44">
      </label>
    </section>`;
  $('.vs-full').before(dock);
  const caption = document.createElement('div');
  caption.className = 'air-caption';
  caption.hidden = true;
  caption.innerHTML = '<b><i></i><i></i><i></i><i></i></b><strong>해설</strong><span></span>';
  $('.vs-index').after(caption);
  const toggle = $('.air-toggle'), mix = $('.air-mix'), panel = $('#air-panel');
  const [voice, music] = dock.querySelectorAll('input[type=range]');
  const recordings = new Map();
  const source = $('.air-source'), retry = $('.air-retry'), silent = $('.air-silent');
  const status = $('.air-feedback'), ready = () => !!recordings.size || !!pack;
  const hasVoice = () => recordings.size > 0;
  let pack = null, moment = '', busy = false, pendingStart = true, controller;
  function sourceInfo(message) {
    source.textContent = message;
    source.hidden = !message;
  }
  const voices = Object.keys(commentary);
  // Fetch only on the wall. A failed clip cannot silence the rest or block the count.
  async function loadBroadcast() {
    if (closed || busy) return;
    busy = true;
    controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 25000);
    const keys = ['music', ...voices].filter(k => k === 'music' ? !pack : !recordings.has(k));
    sourceInfo('해설과 음악을 준비하고 있어요.');
    display();
    async function load(key) {
      const response = await fetch('broadcast/' + key + '.mp3', {
        signal: controller.signal, credentials: 'omit', mode: 'same-origin', redirect: 'error', cache: 'no-cache'
      });
      if (!response.ok) throw Error('media');
      const buffer = await ctx.decodeAudioData(await response.arrayBuffer());
      if (closed) return;
      if (key === 'music') {
        if (Math.abs(buffer.duration - cuesheet.victory.end) > .15) throw Error('timeline');
        pack = buffer;
      } else {
        if (buffer.duration < .3 || buffer.duration > 15) throw Error('voice');
        recordings.set(key, buffer);
      }
    }
    async function worker() {
      while (keys.length && !closed && !controller.signal.aborted) {
        const key = keys.shift();
        try { await load(key); }
        catch {
          if (!closed && !controller.signal.aborted) {
            try { await load(key); } catch { /* Offer a manual retry below. */ }
          }
        }
      }
    }
    try {
      prepareAudio();
      await Promise.all(Array.from({length:6}, worker));
    } catch { /* Web Audio may be unavailable. The screen still works. */ }
    finally {
      clearTimeout(timeout);
      busy = false;
    }
    if (closed) return;
    status.textContent = recordings.size ? '해설 음성 ' + recordings.size + '개 연결됨' : '해설을 불러오지 못했어요.';
    describeMusic();
    const missing = !pack || recordings.size !== voices.length;
    sourceInfo(missing ? '연결을 확인하고 다시 불러오세요. 개표는 계속할 수 있어요.' : '');
    display();
    if (enabled && audible() && !track && !isFinal()) score();
    autoStart();
  }
  let ctx, mixBus, bed, mic, track, speech, cueId = 0, enabled = false, offline = false, closed = false;
  let tally = null, line = '', voiceStart = 0;
  let finalPlayed = false, queued = '';
  const usedExtras = new Set();
  const supports = key => recordings.has(key);
  let followTimer, lastSpokeAt = -Infinity, closeAfterVoice = false;
  let ballotTimer, lastBallotAt = -Infinity, lastTieAt = -Infinity, lastPassAt = -Infinity;
  let iceClip, ice;
  let accents, prelude, tiedPaper = null;
  // A short struck-glass response on the ice. The final five get closer
  // together. No timer can advance the count or announce a result.
  function stopAccents() {
    if (!accents) return;
    const bus = accents;
    accents=null;
    bus.gain.setTargetAtTime(0,ctx.currentTime,.024);
  }
  function paperSound(total,left,beat) {
    if (!pack || !audible() || !+music.value || ctx.state!=='running') return;
    if (left===0 && beat!=='close') return;
    if (left>5 && total!==1 && !['ten','tie','quarter','half'].includes(beat)) return;
    stopAccents();
    const bus=accents=ctx.createGain();
    bus.connect(mixBus);
    const notes = !left ? [[0,98,.26,1.1],[.05,392,.12,1.6],[.17,587,.1,1.35],[.31,880,.08,1.46]]
      : left<=5 ? [[0,78,.23,.36],[.16+left*.043,88,.12,.26],[.06,392+49*(5-left),.058,.53]]
      : beat==='tie' ? [[0,587,.105,.48],[.12,880,.066,.62]]
      : [[0,294,.14,.44],[.078,440,.097,.64],[.164,587,.078,.68]];
    let active=notes.length;
    for (const [start,f,level,len] of notes) {
      const osc=ctx.createOscillator(), env=ctx.createGain(), t=ctx.currentTime+start;
      osc.frequency.setValueAtTime(f*(f<100?1.75:1.004),t);
      osc.frequency.exponentialRampToValueAtTime(f,t+.062);
      env.gain.setValueAtTime(0,t);
      env.gain.linearRampToValueAtTime(level*(speech?.5:1),t+.007);
      env.gain.exponentialRampToValueAtTime(.0001,t+len);
      osc.connect(env);env.connect(bus);
      osc.onended=()=>{
        osc.disconnect();env.disconnect();
        if(!--active){bus.disconnect();if(accents===bus)accents=null;}
      };
      osc.start(t);osc.stop(t+len+.012);
    }
  }
  let stage = '', current = '', reviewPlayed = false;
  const isFinal = () => moment === 'victory';
  const audible = () => enabled && !closed && !offline && !document.hidden && stage !== 'quiet';

  function showPanel(open) {
    panel.hidden = !open;
    mix.setAttribute('aria-expanded', String(open));
    if (open) {
      const target = enabled ? (hasVoice() ? voice : music) : busy ? $('.air-close') : ready() ? $('.air-start') : retry;
      target.focus();
    }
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
  let revealTimer, revealDeadline, drumClip, drum;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const resultDuration = 4.8;
  function stopRoll() {
    if (!drum) return;
    drum.envelope.gain.cancelScheduledValues(ctx.currentTime);
    drum.envelope.gain.setTargetAtTime(0,ctx.currentTime,.008);
    drum.stop(ctx.currentTime+.04);
    drum = null;
  }
  function drumRoll() {
    if (!pack || !drumClip || !+music.value) return;
    const node = ctx.createBufferSource();
    node.buffer = drumClip;
    const drumBus = node.envelope = ctx.createGain();
    node.connect(drumBus);
    drumBus.connect(mixBus);
    node.onended = () => {
      node.disconnect(); drumBus.disconnect();
      if (drum === node) drum = null;
    };
    drum = node;
    const now = ctx.currentTime + resultDuration - 3;
    // Let the roll swell between the announcer's introduction and the number.
    drumBus.gain.setValueAtTime(.92, now);
    drumBus.gain.linearRampToValueAtTime(.43, now+.75);
    drumBus.gain.linearRampToValueAtTime(.52, now+2.55);
    drumBus.gain.linearRampToValueAtTime(1.2, now+2.81);
    drumBus.gain.setValueAtTime(1.12, now+3.07);
    drumBus.gain.linearRampToValueAtTime(.23, now+3.22);
    node.start(now);
  }
  function swish() {
    if (ice || !pack || !+music.value || ctx.state !== 'running') return;
    const node = ctx.createBufferSource();
    node.buffer = iceClip;
    node.connect(mixBus);
    node.onended = () => {
      node.disconnect();
      if (ice === node) ice = null;
    };
    ice = node;
    node.start();
  }
  // Synchronous with the pose, never scheduled against a future ballot.
  // All three cues share the existing music volume, speech ducking and mute.
  let lastAccent=-Infinity;
  function accent(event) {
    if(!audible() || stage!=='counting' || !tally || !pack || !+music.value ||
       ctx?.state!=='running' || motion.matches || ctx.currentTime-lastAccent<.53) return;
    const hit=event.detail==='clash', at=ctx.currentTime;
    const release=event.detail==='crystal', summon=event.detail==='summon';
    lastAccent=at;
    const notes = release ? [130.81,392,783.99,1318.5] : summon ? [493.88,739.99] :
        hit ? [196,783.99,1174.66,1760] : [659.25,987.77];
    for(const tone of notes) {
      const wave=ctx.createOscillator(), env=ctx.createGain();
      wave.type='sine'; wave.frequency.setValueAtTime(tone,at);
      const decay=release ? .59 : summon ? .45 : .31;
      const bend = summon ? 1.50 : release ? (tone<400 ? .49 : 1.018) : hit ? 1.024 : .83;
      wave.frequency.exponentialRampToValueAtTime(tone*bend,at+decay*.77);
      env.gain.setValueAtTime(0,at);
      env.gain.linearRampToValueAtTime((speech ? .033 : .064)*(release&&tone<400 ? 1.3 : hit ? 1 : .69),at+(summon ? .16 : .009));
      env.gain.exponentialRampToValueAtTime(.0001,at+decay);
      wave.connect(env);env.connect(mixBus);
      wave.onended=()=>{wave.disconnect();env.disconnect();};
      wave.start(at);wave.stop(at+decay+.01);
    }
  }
  host.addEventListener('rink-accent',accent);
  function stopSwish() {
    ice?.stop();
    ice = null;
  }
  function endIntro() {
    clearTimeout(revealTimer);
    if (intro.hidden) return;
    intro.hidden = true;
    host.classList.remove('air-opening');
    host.dispatchEvent(new CustomEvent('result-intro',{detail:false}));
  }
  function reveal() {
    if (!supports(stage) || !+voice.value || motion.matches || ctx.state !== 'running') return;
    intro.hidden = false;
    host.classList.add('air-opening');
    revealDeadline = performance.now() + resultDuration*1000;
    revealTimer = setTimeout(() => { endIntro(); display(); }, resultDuration*1000);
    host.dispatchEvent(new CustomEvent('result-intro',{detail:{duration:resultDuration}}));
    drumRoll();
  }
  function reduceMotion() {
    if (motion.matches) { stopRoll(); endIntro(); display(); }
  }
  motion.addEventListener('change', reduceMotion);

  function display() {
    toggle.setAttribute('aria-pressed', String(enabled));
    toggle.disabled = !enabled && busy && pendingStart && ctx?.state === 'running';
    const action = busy && !enabled ? (toggle.disabled ? '준비 중' : '방송 켜기') : !ready() ? '다시 시도' :
      !enabled ? '방송 켜기' : !audible() ? '소리 대기' : '소리 끄기';
    toggle.querySelector('span').textContent = action;
    retry.disabled = busy;
    retry.hidden = busy || (pack && recordings.size === voices.length);
    silent.hidden = ready() || busy;
    $('.air-start').hidden = !ready() || busy || enabled;
    const label = hasVoice() ? '해설' : pack ? '음악만' : '미연결';
    dock.classList.toggle('booth', ready());
    mix.title = '방송 음량 조절 · ' + label;
    voice.parentElement.hidden = !recordings.size;
    music.parentElement.hidden = !pack;
    const title = '개표 해설';
    voice.setAttribute('aria-label',title);
    $('.air-label').textContent = title;
    const waiting = stage === 'ready' && pack;
    $('.air-short').textContent = toggle.disabled ? '준비 중' : waiting ? '대기 음악' : label;
    toggle.title = !enabled && waiting ? '대기 음악을 켭니다. 개표 시작 후 해설이 나옵니다.' : action;
    caption.querySelector('strong').textContent = label;
    toggle.setAttribute('aria-label', ready() && !enabled ? action + ' · ' + label + (pack && recordings.size ? ' · 음악' : '') : action);
    dock.classList.toggle('on-air', enabled);
    caption.hidden = !current || !+voice.value;
    caption.querySelector('span').textContent = intro.hidden ? line : commentary.prelude;
  }
  function levels() {
    if (!ctx || ctx.state === "closed") return;
    mic.gain.setTargetAtTime(voice.value / 100, ctx.currentTime, .015);
    mixBus.gain.setTargetAtTime(audible() ? music.value / 100 : 0, ctx.currentTime, .015);
  }
  // Keep fader movements independent of both the crossfade and the voice envelope.
  function duck() {
    const now = ctx.currentTime, gain = bed.gain;
    gain.cancelScheduledValues(now);
    if (!speech) {
      gain.setTargetAtTime(1, now, .36);
      return;
    }
    if (prelude) {
      gain.setTargetAtTime(.32, now, .055);
      gain.setTargetAtTime(1, now + prelude.buffer.duration, .25);
    }
    const attack = Math.max(now, voiceStart-.14);
    gain.setTargetAtTime(isFinal() ? .28 : .34, attack, .078);
    // The recordings have ~440ms of tail silence. Recover gently inside it.
    gain.setTargetAtTime(1, voiceStart+speech.buffer.duration-.26, .59);
  }
  for (const slider of [voice, music]) slider.oninput = () => {
    slider.parentNode.querySelector('output').textContent = slider.value + '%';
    if (slider === voice && !+voice.value) stopVoice();
    levels(); display();
  };

  function stopVoice() {
    stopRoll();
    clearTimeout(followTimer);
    closeAfterVoice=false;
    clearTimeout(ballotTimer);
    queued = '';
    endIntro();
    cueId++;
    if (prelude) {
      prelude.envelope.gain.setTargetAtTime(0, ctx.currentTime, .009);
      prelude.stop(ctx.currentTime + .045);
      prelude = null;
    }
    if (speech) {
      const old = speech;
      old.onended = null;
      // Avoid a click if a new ballot interrupts the previous announcement.
      old.envelope.gain.setTargetAtTime(0, ctx.currentTime, .009);
      old.stop(ctx.currentTime + .045);
      speech = null;
      duck();
    }
    current = line = '';
    levels(); display();
  }
  function silence() {
    tiedPaper = null;
    stopSwish();
    stopAccents();
    fadeOut(.025);
    describeMusic();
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

  function playVoice(buffer, delay) {
    const node = ctx.createBufferSource();
    node.buffer = buffer;
    node.envelope = ctx.createGain();
    node.connect(node.envelope);
    node.envelope.connect(mic);
    voiceStart = ctx.currentTime + delay;
    node.start(voiceStart);
    return node;
  }
  function describeMusic() {
    $('.air-score').textContent = pack ? '행사 음악 · ' + (track ? cuesheet[track.key].title : '음악 준비됨') : '음악 미연결';
  }

  function prepareAudio() {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    mic = ctx.createGain(); bed = ctx.createGain(); mixBus = ctx.createGain();
    mic.gain.value = mixBus.gain.value = 0;
    // Set headroom once for overlapping drum, speech and rink accents.
    const output=ctx.createDynamicsCompressor();
    output.threshold.value=-7;output.knee.value=5;output.ratio.value=5;
    output.attack.value=.004;output.release.value=.22;
    output.connect(ctx.destination);
    mic.connect(output);bed.connect(mixBus);mixBus.connect(output);
    drumClip = createResultRoll(ctx);
    iceClip = createIceSwish(ctx);
  }

  function fadeOut(seconds) {
    if (!track) return;
    const {node, gain} = track;
    const now = ctx.currentTime;
    const level = gain.value;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(level, now);
    gain.linearRampToValueAtTime(0, now + seconds);
    node.stop(now + seconds + .01);
    track = null;
  }

  function score(delay = 0) {
    // The lobby has a music-only loop. Keep its transport independent of
    // ballot events and let the existing crossfade hand off to the first call.
    if (!audible() || !pack || !moment || track?.key === moment) return;
    // Polls, reconnects and tab changes must not replay the closing cue.
    if (moment === 'review' && reviewPlayed) return;
    const change = !!track;
    const final = moment === 'victory';
    const cue = cuesheet[moment];
    const now = ctx.currentTime;
    // Keep the suspense bed underneath the opening drum hits. Avoid a
    // silent gap when a chair approves before the verification music ends.
    const kickoff = track?.key === 'ready' && moment === 'count';
    fadeOut(final && delay ? delay-.48 : final ? .32 : kickoff ? .92 : 1.26);
    const node = ctx.createBufferSource(), bus = ctx.createGain();
    node.buffer = pack;
    // This cue has a prepared loop seam. If checking takes longer, keep
    // a quiet bed under the seal and leave room for the final roll.
    const verification = moment === 'review';
    node.loop = !final;
    if (node.loop) {
      node.loopStart = cue.loop;
      node.loopEnd = cue.end;
    }
    node.connect(bus);
    bus.connect(bed);
    // Apply each cue's trim on its own side of the fade, including delayed starts.
    const trim = final ? 1.06 : moment === 'review' ? .62 : moment === 'ready' ? .64 : .92;
    bus.gain.setValueAtTime(0,now);
    if (delay) bus.gain.setValueAtTime(0,now+delay);
    bus.gain.linearRampToValueAtTime(trim,now + delay + (kickoff ? .75 : moment === 'ready' ? 1.25 : change && !final ? 1.04 : .18));
    track = {key:moment,node,gain:bus.gain};
    node.onended = () => {
      node.disconnect(); bus.disconnect();
      if (track?.node === node) {
        track = null;
        $('.air-score').textContent = verification ? '최종 확인 음악 종료' : '마무리 음악 종료';
      }
    };
    levels();
    if (verification) {
      const duration = cue.end - cue.start;
      bus.gain.setValueAtTime(trim,now+duration-4);
      bus.gain.linearRampToValueAtTime(.36,now+duration-.25);
      // A finite tail keeps an abandoned tab from playing indefinitely.
      bus.gain.setValueAtTime(.36,now+115);
      bus.gain.linearRampToValueAtTime(0,now+120);
      node.start(now, cue.start);
      node.stop(now+120.05);
      reviewPlayed = true;
    } else node.start(now + delay, cue.start);
    describeMusic();
  }
  async function speak(key) {
    stopVoice();
    if (!audible() || !+voice.value) return;
    queued = key;
    const id = cueId;
    const clip = voiceClip(key,tally,recordings);

    // Let the final reveal open before scheduling the exact moment of the number.
    const buffer = await Promise.resolve(recordings.get(clip));
    if (!audible() || id !== cueId || !+voice.value) return;
    queued = '';
    if (!buffer) { endIntro(); display(); return; }
    current = key;
    line = commentary[clip];
    lastSpokeAt = performance.now();
    usedExtras.add(key);
    // The new winner files start immediately with the number. Schedule them
    // on the same audio clock as the drum hit, only after committee approval.
    const remaining = intro.hidden ? 0 : (revealDeadline-performance.now())/1000;
    const opener = recordings.get('prelude');
    if (opener && remaining > opener.duration + .5) {
      prelude = playVoice(opener, .16);
      prelude.onended = () => { if (id === cueId) prelude = null; };
    }
    const delay = !intro.hidden ? Math.max(.01, remaining + .08)
      : pack && +music.value && (isFinal() || key==='start') ? .65 : key==='turn' ? .19 : .1;
    speech = playVoice(buffer, delay);
    duck();
    speech.onended = () => {
      if (id !== cueId) return;
      speech = null; current = line = '';
      if (closeAfterVoice) {
        closeAfterVoice=false;
        if (audible() && moment==='review' && !queued) {
          speak('close');
          return;
        }
      }
      const follow = key === 'close' && supports('review') ? 'review'
        : (key==='close' || key==='review') && !usedExtras.has('wait') ? 'wait'
        : {win1:'applause',win2:'applause',win:'applause',applause:'thanks'}[key];
      if (follow && supports(follow)) {
        const from = stage;
        followTimer = setTimeout(() => {
          if (!audible() || id !== cueId || speech || queued) return;
          if ((follow==='review' || follow==='wait') ? moment!=='review' : stage!==from) return;
          speak(follow);
        },follow==='wait'?14500:follow==='review'?2950:key==='applause'?2600:2150);
      }
      endIntro();
      levels(); display();
    };
    levels();
    display();
  }

  function update(next, ratio, beat, count) {
    const prev = stage, before = tally;
    stage = next;
    if (stage !== prev) display();
    moment = musicFor(stage,count,moment);
    if (moment !== 'review' && stage !== 'quiet') reviewPlayed = false;
    tally = stage === 'counting' && count && validTally(count) && !count.hold ? count : null;
    // Only recap ties actually seen on air. An undo, a late join and a
    // reconnection may also show an even total but aren't a new tie.
    if (!tally || !before || !audible() || corrected(before,tally)) tiedPaper = null;
    if (moment!=='review') {
      closeAfterVoice=false;
      usedExtras.delete('close');
      usedExtras.delete('wait');
    }
    if (stage === 'ready' && prev !== stage) { usedExtras.clear(); lastSpokeAt=-Infinity; }
    if (stage === 'quiet') { silence(); return; }
    if (!enabled) { autoStart(); return; }
    if (!isFinal()) finalPlayed = false;
    if (!audible()) return;
    if (stage !== prev) {
      stopAccents();
      lastTieAt = lastBallotAt = lastPassAt = -Infinity;
      clearTimeout(ballotTimer);
      stopSwish();
      if (prev.startsWith('win')) silence();
      if (isFinal()) {
        finalPlayed = true;
        speak(stage);
        reveal();
        score(intro.hidden ? 0 : resultDuration);
        return;
      }
      score();
      // The last paper already schedules the verification call. A chair
      // moving to review must not repeat it or truncate the closing sentence.
      if (stage === 'review' && prev === 'counting' &&
          (closeAfterVoice || current === 'close' || current === 'review' ||
           current === 'wait' || usedExtras.has('close'))) return;
      if (stage === 'ready') stopVoice();
      else if (stage !== 'counting') speak(stage);
      else if (prev === 'ready' && tally && ratio < 1) speak('start');
      else stopVoice();
      return;
    }
    if (stage !== 'counting') return;
    score();
    if (!tally || !before || corrected(before,tally)) {
      stopSwish();
      stopAccents();
      clearTimeout(ballotTimer);
      clearTimeout(followTimer);
      if (queued || current) stopVoice();
      return;
    }
    const now = performance.now();
    const advanced = count.total > before.total;
    const interval = now - lastBallotAt;
    if (advanced) { lastBallotAt = now; clearTimeout(ballotTimer); }
    const cue = queued || current;
    // Let a countdown finish across ordinary ballots, but never start it late.
    const waiting = queued || (speech && ctx.currentTime < voiceStart);
    const sign = Math.sign(count.a-count.b);
    if (sign !== Math.sign(before.a-before.b)) stopSwish();
    const left = count.expected-count.total;
    const gap = Math.abs(count.a-count.b);
    // An ordinary ballot should not slice a sentence in half. A factual
    // correction, disconnection or muted broadcast still takes priority.
    if (advanced && !left && beat==='close') {
      paperSound(count.total,0,beat);
      usedExtras.add('close');
      if (speech && !waiting) closeAfterVoice=true;
      else speak('close');
      return;
    }
    if ((['tie','equal'].includes(cue) && sign) ||
        (['gap','chase'].includes(cue) && gap!==1) || (cue==='narrow' && gap!==2) ||
        (cue==='widen' && gap<4) || (waiting && cue==='duel' && (!gap || gap>2)) || (cue==='last' && left!==1) || (cue==='turn' && sign!==Math.sign(before.a-before.b)) ||
        (waiting && ((cue==='five' && left!==5) || (cue==='ten' && left!==10)))) stopVoice();
    // No backlog. A live pass immediately supersedes the tie, even on the
    // very next ballot. Only a validated stage change may announce a winner.
    if (!advanced) return;
    const followsTie = tiedPaper === before.total;
    tiedPaper = beat === 'tie' ? count.total : null;
    paperSound(count.total,left,beat);
    if (!left) return;
    if (beat === 'tie' && !sign) {
      // Totals update immediately. Wait out a fast burst before speaking a tie.
      // A subsequent distinct ballot, hold, correction or phase change cancels it.
      if (now - lastTieAt < 20000 || speech || queued || usedExtras.has('equal')) return;
      clearTimeout(ballotTimer);
      ballotTimer = setTimeout(() => {
        if (audible() && tally && tally.total === count.total && tally.a === tally.b &&
            !speech && !queued && +voice.value) {
          lastTieAt = performance.now();
          const again = usedExtras.has('tie') && supports('equal') && !usedExtras.has('equal');
          usedExtras.add('tie');
          speak(again ? 'equal' : 'tie');
        }
      }, interval < 2100 ? 2060 : 160);
      return;
    }
    // The station's turn cue already excludes joins, corrections and holds.
    // A flurry of reversals gets a single accent, never a queue of team numbers.
    if (beat==='turn' && sign) {
      if (now-lastPassAt < 4200) return;
      lastPassAt = now;
      swish();
      if (!speech && !queued) speak('turn');
      return;
    }
    if (followsTie && !beat && !speech && !queued && left > 10 && now-lastSpokeAt > 4800 &&
        now-lastTieAt > 9500 && now-lastPassAt > 6500) {
      const recap = afterTie(before,count,usedExtras,recordings);
      if (recap) {
        lastTieAt=now;
        speak(recap);
        return;
      }
    }
    // Avoid back-to-back 'late' and 'five' on smaller ballots.
    if (beat==='late' && left<=7) return;
    if (beat==='five' && left===5) {
      if (!speech && !queued) speak(beat);
    } else if (!speech && !queued && ['quarter','half','late','ten'].includes(beat)) {
      if (beat!=='quarter' || now-lastSpokeAt > 6500) speak(beat);
    } else if (!speech && !queued && !beat) {
      const quick=interval<2100;
      const closeRace=gap>0 && gap<=2 && count.total>=12 && left>10 && !usedExtras.has('duel');
      const call = quick && closeRace && now-lastSpokeAt>11000 ? 'duel' :
        extraCall(before,count,usedExtras);
      if (!call || !supports(call) || usedExtras.has(call)) return;
      // Short margins change before a spoken sentence can finish.
      if (quick && !['first','guide','duel'].includes(call)) return;
      if (call==='last' && interval < 1000*(recordings.get(call).duration+.25)) return;
      if (['first','last','third','stretch','duel'].includes(call)) {
        if (call==='duel' && (now-lastSpokeAt<11000 || left<=10)) return;
        speak(call);
      } else if (now-lastSpokeAt >= 5500 && left > 5) {
        // A margin can change faster than its recording. Only speak it after
        // a settled ballot. The next ballot or stage cancels this timer.
        const delay = call === 'guide' ? 0 : 1450;
        ballotTimer = setTimeout(() => {
          if (audible() && tally?.total === count.total && !speech && !queued) speak(call);
        },delay);
      }
    }
  }
  // Do not restart the victory sequence on each network poll or tab switch.
  function sync() {
    if (!enabled) { autoStart(); return; }
    if (!audible()) { silence(); return; }
    if (!isFinal() || !finalPlayed) score();
    if (isFinal() && !finalPlayed) { finalPlayed = true; speak(stage); }
    display();
  }
  // An explicit click can unlock audio even while the first clips are loading.
  // A new tab with autoplay blocked stays ready until the operator presses play.
  function autoStart() {
    if (closed || busy || enabled || !pendingStart || !ready() || document.hidden ||
        ctx?.state !== 'running' || offline || !stage || stage === 'quiet') return;
    pendingStart = false;
    enabled = true;
    if (!panel.hidden) showPanel(false);
    display();
    if (!audible()) return;
    if (isFinal()) finalPlayed = true;
    score();
    if (stage === 'ready') return;
    if (stage !== 'counting') speak(stage);
    else if (tally && tally.total < tally.expected) speak(tally.total ? 'live' : 'start');
  }
  function unlock() {
    try {
      prepareAudio();
      ctx.onstatechange = () => { if (!closed) { display(); autoStart(); } };
      if (ctx.state !== 'running') ctx.resume().then(autoStart, () => {});
      autoStart();
    } catch { warn('소리를 켤 수 없어요. 다른 브라우저에서 열어 주세요.'); }
  }
  $('.air-start').onclick = () => toggle.click();
  silent.onclick = () => {
    pendingStart = false;
    showPanel(false);
  };
  retry.onclick = () => {
    if (!enabled) pendingStart = true;
    loadBroadcast();
    unlock();
  };
  toggle.onclick = () => {
    showPanel(false);
    notice.hidden = true;
    if (enabled) { pendingStart = false; enabled = false; silence(); return; }
    pendingStart = true;
    if (!ready() && !busy) { loadBroadcast(); showPanel(true); }
    unlock();
  };
  // A direct preview link may be the first page in a new tab. Its start
  // button counts as a gesture, but must respect a deliberate mute.
  function startPreview(event) {
    if (pendingStart && !enabled && event.target.closest('.tv-trigger')) unlock();
  }
  host.addEventListener('click', startPreview, true);
  loadBroadcast();
  unlock();
  document.addEventListener('visibilitychange', sync);
  return {
    update,
    connection(lost) {
      if (offline === lost) return;
      offline = lost;
      sync();
    },
    destroy() {
      document.title = pageTitle;
      if (description) description.content = pageDescription;
      motion.removeEventListener('change', reduceMotion);
      closed = true;
      document.removeEventListener('visibilitychange', sync);
      host.removeEventListener('rink-accent',accent);
      host.removeEventListener('click', startPreview, true);
      host.removeEventListener('pointerdown', outside);
      host.removeEventListener('focusin', outside);
      host.removeEventListener('keydown', escape);
      controller?.abort();
      if (ctx) ctx.onstatechange = null;
      silence(); ctx?.close().catch(()=>{});
      recordings.clear(); pack = null;
    }
  };
};
