/* One clock for the poses, lights, particles and sound. Only a change to the
   public tally can start an action. The rink never holds the next ballot. */
window.createIceDuel = function(stage) {
  'use strict';
  const clamp = x => Math.min(1, Math.max(0, x));
  const smooth = x => clamp(x)**2 * (3 - 2 * clamp(x));
  const gate = (u, a, b, c, d) => smooth((u-a)/(b-a)) * (1-smooth((u-c)/(d-c)));
  const duration = {clash:5.06, pass:2.32, vault:1.66, spiral:1.88, dash:1.8};
  const beats = {
    clash:[[.63,'clash'],[2.01,'summon'],[3.39,'crystal']],
    pass:[[1.74,'pass']], vault:[[1.14,'vault']], spiral:[[1.14,'spiral']], dash:[[.51,'dash']]
  };
  // The opening contact is always at .63 s. Vary the choreography before
  // that point too, since a one-second tie seldom reaches the second round.
  const duels = ['shield','orbit','leap','frost','comet'];
  const passes = ['sling','bank','flyby'];
  let meetings=0, overtakes=0;
  let active, lastClash = -Infinity, alternate = false;
  function stop() { active = null; }
  function start(cue, time, leader) {
    const kind = {tie:'clash',turn:'pass',quarter:'vault',half:'spiral',five:'dash'}[cue];
    if (!kind || (kind==='pass' && leader<0)) return;
    if (kind==='clash') {
      if (time-lastClash<1.45 || leader!==-1) return;
      lastClash=time;
      alternate=!alternate;
    }
    const play=kind==='clash' ? duels[meetings++ % duels.length] :
      kind==='pass' ? passes[overtakes++ % passes.length] : kind;
    active={kind,play,time,leader,alternate,next:0};
  }
  function take(t, running, leader, left) {
    if (!active) return;
    const {kind, play, time, leader:owner}=active;
    const u=Math.max(0,t-time);
    const duel=kind==='clash', pass=kind==='pass';
    if(!running || left<=0 || (duel && leader!==-1) || (pass && leader!==owner) ||
       u>duration[kind])return stop();
    // Do not replay queued hits after a stutter or a hidden tab.
    const notes=beats[kind];
    while (active.next<notes.length && u>=notes[active.next][0]) {
      const [when,detail]=notes[active.next++];
      if (u-when<.12) stage.dispatchEvent(new CustomEvent('rink-accent',{bubbles:true,detail}));
    }
    // A one-second tie still has a windup, both unique moves and a hit.
    // A second round can only play while the same tie is still on screen.
    const opening = duel ? gate(u,.016,.165,.605,.74) : 0;
    const contact = duel ? gate(u,.56,.63,.69,.985) : 0;
    const roundTwo = duel && u>=1.41;
    const charge = duel ? gate(u,1.21,2.08,3.39,3.67) : 0;
    const castOut = duel ? smooth((u-2.74)/.65) : 0;
    const burst = duel ? gate(u,3.33,3.43,3.49,4.52) : 0;
    const moves=[0,1].map(i=>{
      // The ice guardian braces on one blade. The shooting star winds up in
      // the air. Both spring back on contact, with equal height and hang time.
      const summon = roundTwo && u<3.28;
      const leap = summon && i===1;
      const first=duel && !roundTwo;
      const together=first && play==='orbit';
      const spin = together || kind==='spiral' || (pass && owner===i && play!=='bank') ||
        (roundTwo && (leap || (!summon && i===0)));
      let liftOff=duel ? .64 : pass ? .98 : kind==='spiral' ? .34 : .31+i*.11;
      let flight=duel ? .39 : spin ? .76 : .66;
      if (first && play==='leap') { liftOff=.21; flight=.82; }
      if (together) { liftOff=.17; flight=.77; }
      if (first && play==='comet') { liftOff=.46; flight=.58; }
      if (roundTwo) {
        liftOff = summon ? 1.83 : 3.53;
        flight = summon ? .95 : .86;
      }
      const p=clamp((u-liftOff)/flight);
      const enabled=kind!=='dash' && (!pass || owner===i) && (!summon || leap);
      const land=u-liftOff-flight;
      const air=enabled ? 4*p*(1-p) : 0;
      const height=air*(roundTwo ? .62 : first && play==='leap' ? .82 :
        together ? .46 : first && play==='comet' ? .51 : duel ? .26 : spin ? .70 : .54);
      const crouch=enabled ? gate(u,liftOff-.23,liftOff-.078,liftOff-.06,liftOff+.1)
        +.69*gate(land,-.09,.04,.08,.27) : .68*charge;
      const rotation=enabled && spin ? (i?1:-1)*Math.PI*2*smooth(p/.69) : 0;
      const cast=duel ? Math.max(gate(u,.08,.32,.67,.93),charge*(1-.85*air)) *
        (together || (first && play==='leap') ? 1-air : 1) : 0;
      const dash=kind==='dash' ? gate(u,.02,.47,1.01,1.74) : 0;
      const brace=roundTwo ? charge*(1-castOut) : opening*(i ? .6 : .96)*(1-smooth((u-.31)/.27));
      return {p,land:enabled?land:null,air,height,crouch,rotation,cast,dash,spin,brace};
    });
    return {kind,play,u,moves,alternate:active.alternate,opening,contact,charge,castOut,burst};
  }
  return {start,take,stop,reset(){stop();lastClash=-Infinity;alternate=false;meetings=overtakes=0;}};
};
