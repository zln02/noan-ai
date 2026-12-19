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
  assert.equal(view.turned,a+b===3 || a+b===5);
  if (a+b===5) assert.equal(view.beat,"close");
}
assert.equal(snapshot("counting",[2,3,0],{delayed:true}).counts,null);
assert.equal(snapshot("announced",[2,3,0],{delayed:true}).cue, "win2");
assert.equal(snapshot("announced",[2,3,0]).cue, "win2");
assert.equal(snapshot("announced",[2,3,0],{},[2,1]).cue, "win1");
assert.equal(snapshot("announced",[3,2,0],{},[37,45]).cue,"win");
for (const item of ["rink-light.js","track-camera.js","track.css","track/racer-1.webp","track/racer-2.webp","opening.mp4","broadcast-audio.js"]) {
  assert.ok(assets.includes("vote/"+item), "Uncached: "+item);
}
console.log("PASS · approval, number mapping, live cues and display-only audio");
