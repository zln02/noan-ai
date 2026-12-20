/* Run with node tools/test-vote-cues.js. The announcer must never call a winner. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const base = path.resolve(__dirname, "../studio");
const source = fs.readFileSync(path.join(base, "vote/broadcast-audio.js"), "utf8");
const context = {window:{}};
vm.runInNewContext(source, context);
// Verify the result cue without a player or a real audio device.
const samples = [];
const roll = context.createResultRoll({
  createBuffer(channels, size, rate) {
    assert.equal(channels, 2);
    return {duration:size/rate, getChannelData(i) { return samples[i] = new Float32Array(size); }};
  }
});
assert.ok(roll.duration > 4 && roll.duration < 5);
for (const side of samples) {
  assert.ok(side.every(x => Number.isFinite(x) && Math.abs(x) <= 1));
  assert.ok(side.some(x => Math.abs(x) > .3));
  assert.ok(Math.abs(side.at(-1)) < .002);
}
const read = context.createElectionCues();
let clock = 0;
const tally = (a,b,hold=0,invalid=0,expected=63) =>
  read({a,b,hold,total:a+b+hold+invalid,expected},clock+=1000);

assert.equal(tally(7,5), "");  // Joining midway
assert.equal(tally(9,7), "quarter");
assert.equal(tally(10,10), "tie");
assert.equal(tally(10,11), "turn"); // Through a tie
assert.equal(tally(10,11), "");
assert.equal(tally(12,11), ""); // Avoid a second instant reversal
assert.equal(tally(11,11), ""); // Undo
assert.equal(tally(11,12), ""); // Reclassify
assert.equal(tally(17,15), "half");
assert.equal(tally(16,15), "");
assert.equal(tally(17,15), "");
assert.equal(tally(28,25), "ten");
assert.equal(tally(30,27), "late");
assert.equal(tally(31,27), "five");
assert.equal(tally(32,30,1), ""); // One unresolved ballot
assert.equal(tally(32,31), ""); // Adjudicating isn't a new ballot

read(null);
assert.equal(tally(31,31), "");
assert.equal(tally(31,31,0,1), "close"); // No inference from a tie
assert.equal(tally(31,31,0,1), "");
read(null);
assert.equal(tally(0,0), "");
assert.equal(tally(32,31), "close"); // Simultaneous updates
assert.equal(tally(33,31), ""); // Impossible total
read(null);
assert.equal(tally(0,0,0,0,5), "");
assert.equal(tally(3,2,0,0,5), "close"); // Five-paper practice

const practice = (a,b) => tally(a,b,0,0,5);
read(null);
practice(0,0);
practice(1,0);
practice(2,0);
practice(2,1);
assert.equal(practice(2,2), "tie");
assert.equal(practice(2,2), ""); // A repeated poll cannot erase the previous lead.
assert.equal(practice(2,3), "close");
assert.equal(read.turned, true); // Last ballot: one spoken close, visual reversal available.
assert.equal(practice(2,3), "");
assert.equal(read.turned, false);
read(null);
practice(1,0);
assert.equal(practice(1,1), "tie");
assert.equal(practice(1,2), "turn"); // Pass through a tie beats "half".
assert.equal(practice(1,1), ""); // Undo
assert.equal(practice(2,1), ""); // No replay at the high-water mark
read(null);
tally(23,22);
assert.equal(tally(23,23), "tie");
assert.equal(tally(23,24), "turn");
clock += 4000;
assert.equal(tally(24,24), "tie"); // A new tie can happen later in the same count.
assert.equal(tally(25,24), "turn");
assert.equal(tally(25,25,1), "");
assert.equal(tally(25,27), ""); // Resolving a hold combined with another ballot
assert.equal(tally(26,26), ""); // Correction at the same total
assert.equal(tally(27,26), "ten");
assert.equal(tally(28,27,0,-1), ""); // Impossible component sum
assert.equal(tally(28,28), ""); // Re-establish the baseline silently
assert.equal(tally(28,29,0,1), "five");
read(null);
tally(3,1,0,0,10);
assert.equal(tally(4,1,0,0,10), "five");

const clip = context.voiceClip;
for (const key of ["start","tie","five","turn"]) assert.equal(clip(key),key);
for (const [a,b,numbers,name] of [
  [3,2,[1,2],"pass1"], [2,3,[1,2],"pass2"],
  [3,2,[2,1],"pass2"], [2,3,[2,1],"pass1"],
  [3,2,[4,1],"turn"], [2,3,[2,7],"turn"], [3,2,undefined,"turn"]
]) {
  assert.equal(clip("turn",{a,b,numbers},new Set(["pass1","pass2"])), name);
  assert.equal(clip("turn",{a,b,numbers},new Set(["turn"])), "turn");
}

// Music follows the visible state, never the team number or predictions.
const choose = context.musicFor;
const counting = (a,b,prior,hold=0) =>
  choose("counting", {a,b,total:a+b+hold,expected:63,hold}, prior);
assert.equal(choose("ready"), "ready");
assert.equal(counting(15,16), "count");
assert.equal(counting(16,16), "race");
assert.equal(counting(17,16,"race",1), "count");
assert.equal(counting(19,16,"race"), "race");
assert.equal(counting(21,16,"race"), "count");
assert.equal(counting(22,20,"count"), "race");
assert.equal(counting(31,32,"race"), "review");
assert.equal(counting(31,31,"race",1), "count"); // Disputed last ballot
assert.equal(counting(32,32,"race"), "count"); // Over-count
assert.equal(choose("counting",{a:2,b:1,total:3,expected:5,hold:0}), "race");
assert.equal(choose("counting",{a:2,b:3,total:5,expected:5,hold:0}), "review");
assert.equal(choose("review"), "review");
assert.equal(choose("quiet"), "");
assert.equal(choose("win1"), "victory");
assert.equal(choose("win2"), "victory");
const assets = fs.readFileSync(path.join(base, "sw.js"), "utf8");
assert.doesNotMatch(assets,/vote\/(?:audio|booth)\//);
assert.doesNotMatch(source,/relay\.mp3|audio\/calls\//);
// A correction, a disputed paper or a repeat poll cannot trigger extra calls.
const sample=(a,b,hold=0)=>({a,b,total:a+b+hold,hold,expected:63});
const extra=(a,b)=>context.extraCall(a,b,new Set());
assert.equal(extra(sample(0,0),sample(1,0)),"first");
assert.equal(extra(sample(12,9),sample(13,9)),"third");
assert.equal(extra(sample(21,26),sample(21,27)),"stretch");
assert.equal(extra(sample(31,30),sample(32,30)),"last");
assert.equal(extra(sample(31,31),sample(32,31)),"");
assert.equal(extra(sample(30,31),sample(31,30)),"");
assert.equal(extra(sample(30,31),sample(30,31)),"");
assert.equal(extra(sample(30,31),sample(30,31,1)),"");
const recap = (a,b,used=[]) => context.afterTie(a,b,new Set(used),
  new Set(['caught','caughtAgain','break1','break2']));
const even=sample(10,10);
assert.equal(recap(even,sample(11,10)),'caught');
assert.equal(recap({...even,numbers:[2,1]},{...sample(11,10),numbers:[2,1]},['caught']),'break2');
assert.equal(recap(even,sample(10,11),['caught']),'caughtAgain');
assert.equal(recap(sample(0,0),sample(1,0)),'');
assert.equal(recap(even,sample(11,9)),'');
assert.equal(recap(even,sample(11,10,1)),'');
assert.equal(recap(sample(31,31),sample(32,31)),'');
const expanded=new Set(["pass1","pass2"]);
assert.equal(clip("turn",{a:4,b:3,numbers:[2,1]},expanded),"pass2");
assert.equal(clip("turn",{a:1,b:2,numbers:[2,9]},expanded),"turn");
for(const asset of ["vote/election-docs.css","vote/track/preview.jpg"]) assert.ok(assets.includes(asset));
// The 3D broadcast, scoreboard and voice must share the same release decision.
vm.runInNewContext(fs.readFileSync(path.join(base, "vote/station-show.js"), "utf8"), context);
const cues = context.createElectionCues();
const labels = {races:[{names:["A · B · C","D · E · F"]}]};
const snapshot = (phase,counts,overrides={},numbers=[1,2]) =>
  context.publicRace({phase,expected:5,races:[{total:5,numbers,counts}],...overrides},
    labels,cues,clock+=1000);
for (const phase of ["ready","checking","review","closed"]) {
  const view = snapshot(phase,[2,3,0]);
  assert.equal(view.counts,null);
  assert.equal(view.final,false);
}
for (const [counts,flags] of [
  [[2,2,1],{}], [[2,2,0],{hold:1}], [[1,3,0],{hold:1}],
  [[3,1,0],{}], [[2,4,0],{}], [[3,2,0],{paused:true}],
  [[3,2,0],{expected:6}], [null,{}]
]) {
  const view = snapshot("announced",counts,flags);
  assert.equal(view.final,false);
  assert.equal(view.counts,null);
  assert.equal(view.cue,"quiet");
}
for(const pair of [[1,1],[0,2],[1,100]]) {
  assert.equal(snapshot("announced",[3,2,0],{},pair).final,false);
}
for (const [a,b] of [[1,0],[1,1],[1,2],[2,2],[3,2]]) {
  const view = snapshot("counting",[a,b,0],{races:[{counts:[a,b,0],numbers:[1,2],total:a+b}]});
  assert.equal(view.final,false);
  assert.equal(view.turned,a+b===3);
  if (a+b===5) {
    assert.equal(view.beat,"close");
    assert.equal(view.sealed,true);
    assert.equal(view.counts,null);
  }
}
assert.equal(snapshot("counting",[2,3,0],{delayed:true}).counts,null);
assert.equal(snapshot("announced",[2,3,0],{delayed:true}).cue, "win2");
assert.equal(snapshot("announced",[2,3,0]).cue, "win2");
assert.equal(snapshot("announced",[2,3,0],{},[2,1]).cue, "win1");
assert.equal(snapshot("announced",[3,2,0],{},[37,45]).cue,"win");
for (const item of ["rink-light.js","night-show.js","track/festival.png","track-camera.js","track.css","track/racer-1.webp","track/racer-2.webp","opening.mp4","broadcast-audio.js"]) {
  assert.ok(assets.includes("vote/"+item), "Uncached: "+item);
}
console.log("PASS · approval, number mapping, live cues and display-only audio");

// A tie has one contact sound. A changed score, pause or ended count retires the action.
vm.runInNewContext(fs.readFileSync(path.join(base,"vote/ice-duel.js"),"utf8"),context);
context.CustomEvent=class { constructor(name,{detail}) { this.type=name; this.detail=detail; } };
const accents=[];
const duelClock=context.window.createIceDuel({dispatchEvent:e=>accents.push(e.detail)});
duelClock.start("tie",0,-1);
assert.ok(duelClock.take(.63,true,-1,10).moves.every(m=>m.cast>.9));
duelClock.take(.67,true,-1,10);
assert.deepEqual(accents,["clash"]);
assert.equal(duelClock.take(.76,true,0,9),undefined);
duelClock.start("turn",1,1);
assert.ok(duelClock.take(2.34,true,1,8).moves[1].height>.6);
assert.equal(duelClock.take(2.39,true,0,7),undefined);
duelClock.start("half",3,0);
assert.equal(duelClock.take(3.3,false,0,7),undefined);
assert.equal(duelClock.take(3.4,true,0,7),undefined);
duelClock.start("five",4,1);
assert.equal(duelClock.take(4.53,true,1,0),undefined);
duelClock.reset();
duelClock.start("tie",0,-1);
assert.equal(duelClock.take(.96,true,-1,7).kind,"clash");
assert.deepEqual(accents,["clash"]); // Suppress a late accent on a stalled frame.
assert.ok(assets.includes("vote/ice-duel.js"));
console.log("PASS · synchronized tricks, interruptions and single audio accents");

// Both lanes have a different wind-up, but one common release and landing.
duelClock.reset();
accents.length=0;
duelClock.start("tie",10,-1);
const duelAt=t=>duelClock.take(10+t,true,-1,22);
duelAt(.65);
duelAt(2.04);
const [keeper,shootingStar]=duelAt(2.25).moves;
assert.equal(keeper.height,0);
assert.ok(keeper.brace>.9 && keeper.cast>.9 && shootingStar.spin && shootingStar.height>.58);
assert.ok(duelAt(3.42).burst>.9);
assert.ok(duelAt(3.97).moves.every(m=>m.air>.94));
assert.equal(duelAt(4.77).moves[0].height,0);
assert.equal(duelAt(5.07),undefined);
assert.deepEqual(accents,["clash","summon","crystal"]);
for (const reason of ['lead','pause','last']) {
  duelClock.reset();
  accents.length=0;
  duelClock.start("tie",10,-1);
  duelAt(2.06);
  assert.equal(duelClock.take(13.4,reason!=='pause',reason==='lead'?0:-1,reason==='last'?0:2),undefined);
  assert.deepEqual(accents,["summon"]);
  assert.equal(duelAt(4),undefined);
}
console.log("PASS · ice guard, comet, impact, landing and interruption before release");

// Drive the actual rehearsal fixture without slowing down on ties. The very
// next paper can cancel an encore, but every fresh tie must land its first hit.
const fixture=fs.readFileSync(path.join(base,'vote/index.html'),'utf8');
const papers=JSON.parse(fixture.match(/const script=(\[[^;]+\]);/)[1]);
assert.equal(papers.length,64);
for (const seconds of [1,1.5,2]){
  read(null);duelClock.reset();accents.length=0;
  const ties=[],passes=[];
  papers.forEach(([a,b,invalid=0],n)=>{
    const t=n*seconds;
    const cue=read({a,b,total:a+b+invalid,expected:63,hold:0},t*1000);
    const leader=a===b?-1:Number(b>a);
    duelClock.start(cue,t,leader);
    for(let tick=0;tick<seconds*30;tick++){
      const action=duelClock.take(t+tick/30,true,leader,63-n);
      if(action?.kind==='clash')assert.equal(leader,-1);
      if(cue==='tie' && tick===9)assert.ok(action.opening>.95);
      if(cue==='tie' && tick===19)assert.ok(action.contact>.99);
      if(cue==='turn' && tick===1)assert.equal(action.kind,'pass');
      if(n===63)assert.equal(action,undefined);
    }
    if(cue==='tie')ties.push(n);
    if(cue==='turn')passes.push(n);
  });
  assert.deepEqual(ties,[20,38,46,48,52]);
  assert.deepEqual(passes,[39]);
  assert.equal(accents.filter(a=>a==='clash').length,ties.length);
  assert.equal(accents.filter(a=>a==='pass').length,1);
  assert.ok(!accents.includes('crystal'));
}
console.log('PASS · 63 papers at 1 / 1.5 / 2 seconds, five first hits, one pass');

// Ordinary coverage should not run through a fixed playlist. Technical
// events can always interrupt, including two consecutive ties.
vm.runInNewContext(fs.readFileSync(path.join(base,"vote/track-camera.js"),"utf8"),context);
const desk=context.createRaceDirector();
for(const gpu of [false,true]){
  for(const seconds of [1,1.5,2]){
    desk.reset();
    const seen=[];
    for(let frame=0;frame<60*seconds*30;frame++){
      const t=frame/30, n=1+Math.floor(t/seconds);
      const shot=desk.select(t,n,63,n%5+1,gpu,'');
      assert.ok(shot);
      if(shot===seen.at(-1))continue;
      assert.ok(!seen.slice(-3).includes(shot),'recent angle '+shot);
      seen.push(shot);
    }
    assert.equal(desk.select(200,61,63,1,gpu,''),'overhead');
    assert.equal(desk.select(201,62,63,0,gpu,'front'),'front');
    assert.equal(desk.select(202,62,63,1,gpu,'chase'),'chase');
    for(const angle of ['crane','blades','trail'])assert.equal(seen.includes(angle),gpu);
    assert.ok(new Set(seen).size>=(gpu?8:5));
    assert.notDeepEqual(seen.slice(0,6),seen.slice(6,12));
  }
}
duelClock.reset();
const collisions=[],reversals=[];
for(let i=0;i<5;i++) {
  const time=i*4;
  duelClock.start('tie',time,-1);
  const first=duelClock.take(time+.63,true,-1,19);
  assert.ok(first.contact>.99);
  collisions.push(first.play);
  duelClock.start('turn',time+1,i%2);
  reversals.push(duelClock.take(time+1.42,true,i%2,18).play);
  assert.equal(duelClock.take(time+1.44,true,-1,17),undefined);
}
assert.equal(new Set(collisions).size,5);
assert.equal(new Set(reversals.slice(0,3)).size,3);
console.log('PASS · camera history, five distinct ties, three passes and fallback');
