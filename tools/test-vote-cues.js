/* Run with node tools/test-vote-cues.js. The announcer must never call a winner. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const base = path.resolve(__dirname, "../studio");
const source = fs.readFileSync(path.join(base, "vote/broadcast-audio.js"), "utf8");
const context = {window:{}};
vm.runInNewContext(source, context);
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
assert.equal(choose("review"), "review");
assert.equal(choose("quiet"), "");
assert.equal(choose("win1"), "victory");
assert.equal(choose("win2"), "victory");
const assets = fs.readFileSync(path.join(base, "sw.js"), "utf8");
assert.doesNotMatch(assets, /vote\/audio\/(?:winter-)?(?:count|finale)\.mp3/);
for (const file of fs.readdirSync(path.join(base,"vote/audio"))) {
  if(file.endsWith(".mp3")) assert.ok(assets.includes("vote/audio/"+file), "Uncached: "+file);
}
console.log("PASS · election cues and local sound assets");
