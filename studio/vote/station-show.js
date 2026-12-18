/* A presentation layer only. The vote screen decides which totals may be shown. */
window.createStationShow = function (host) {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const landscape = matchMedia('(min-aspect-ratio: 11/10) and (max-aspect-ratio: 21/10)');
  const set = host.querySelector('.studio-set');
  const opener = document.createElement('div');
  opener.className = 'broadcast-film';
  opener.hidden = true;
  opener.innerHTML = '<video muted playsinline preload="none" aria-hidden="true"></video>' +
    '<div class="film-title" aria-hidden="true"><small>학생회 임원 선거</small><strong>개표<span>방송</span></strong></div>' +
    '<button type="button">건너뛰기 ›</button>';
  host.append(opener);
  const film = opener.querySelector('video');
  film.muted = true;
  let opening=false, played=false, timeout, exitTimer;
  let scene, failed=false, dead=false, lost=false, state='', tally=null;
  let frame=0, last=0, ratio=0, goal=0, l=0, r=0, slow=0;
  const final = () => ['win1','win2','win'].includes(state);
  const available = () => !dead && !lost && !document.hidden && !reduced.matches;
  const canStart = () => available() && (state==='ready'||(state==='counting' && tally?.total===0));
  const button=opener.querySelector('button');
  function finish() {
    if(!opening && opener.hidden)return;
    opening=false;
    clearTimeout(timeout);
    clearTimeout(exitTimer);
    if(document.activeElement===button)host.querySelector('.air-toggle')?.focus({preventScroll:true});
    opener.hidden=true;
    opener.classList.remove('projecting','fading');
    film.pause();
    host.classList.remove('show-opening');
  }
  function skip(e){if(e.key==='Escape'&&opening)finish()}
  function play() {
    if(played||!canStart())return;
    played=true;
    opening=true;
    if(!film.hasAttribute('src'))film.src='opening.mp4';
    film.currentTime=0;
    // Don't wait for the film on a slow connection. No poll, input or audio depends on it.
    timeout=setTimeout(finish,1600);
    film.play().catch(finish);
  }
  film.onplaying=()=>{
    if(!opening||!canStart())return finish();
    if(!opener.hidden)return;
    clearTimeout(timeout);
    opener.hidden=false;
    host.classList.add('show-opening');
    opener.classList.add('projecting');
    timeout=setTimeout(finish,6500);
    exitTimer=setTimeout(()=>opener.classList.add('fading'),5450);
  };
  button.onclick=film.onended=film.onerror=finish;
  host.addEventListener('broadcast-start',play);
  document.addEventListener('keydown',skip);
  function stop(){
    cancelAnimationFrame(frame);frame=0;
    set.classList.remove('has-arena');
  }
  function drop(){
    stop(); failed=true;
    if(scene){const old=scene;scene=null;old.canvas.remove();old.dispose()}
  }
  function resize(){
    if(!scene)return;
    const w=Math.min(1600,host.clientWidth);
    if(w>0)scene.size(w,Math.max(1,Math.round(w*host.clientHeight/host.clientWidth)));
  }
  function animate(now){
    if(!scene||!available())return stop();
    frame=requestAnimationFrame(animate);
    if(opening||host.classList.contains('air-opening')){last=0;return}
    const dt=last?(now-last)/1000:0;
    if(last&&dt<.015)return;
    if(dt>.065)slow++;else slow=Math.max(0,slow-1);
    if(slow>=12)return drop();
    last=now;
    const decay=Math.exp(-Math.min(.06,dt)*3.3);
    l*=decay;r*=decay;ratio+=(goal-ratio)*(1-decay);
    try{
      scene.draw(now/1000,final()?'final':'live',ratio,l,r);
      set.classList.add('has-arena');
    }catch{drop()}
  }
  function sync(){
    if(!canStart())finish();
    if(!available()||!landscape.matches||failed||!window.THREE||!(final()||tally||state==='ready'))return stop();
    if(frame)return;
    if(!scene){
      try{
        scene=Arena3D(window.THREE);
        scene.canvas.className='studio-orbits';
        scene.canvas.addEventListener('webglcontextlost',drop,{once:true});
        set.append(scene.canvas);
      }catch{return drop()}
    }
    resize();last=slow=0;
    frame=requestAnimationFrame(animate);
  }
  function measure(){if(frame)resize();else sync()}
  window.addEventListener('resize',measure);
  document.addEventListener('visibilitychange',sync);
  reduced.addEventListener('change',sync);
  landscape.addEventListener('change',sync);
  return {
    update(cue,progress,beat,count){
      if(state!=='ready' && cue==='ready')played=false;
      const forward=count&&tally&&count.total>tally.total&&count.a>=tally.a&&count.b>=tally.b&&!count.hold;
      l=forward&&count.a>tally.a?1:0;
      r=forward&&count.b>tally.b?1:0;
      const finale=final();
      state=cue;tally=count;
      goal=Math.min(1,Math.max(0,Number(progress)||0));
      if(finale!==final())set.classList.remove('has-arena');
      if(canStart()&&!film.hasAttribute('src')){
        film.preload='auto';film.src='opening.mp4';
      }
      host.classList.toggle('close-race',!!count&&goal>=.5&&goal<1&&!count.hold&&Math.abs(count.a-count.b)<=2);
      sync();
    },
    refresh:sync,
    connection(value){if(lost!==value){lost=value;sync()}},
    destroy(){
      dead=true;finish();drop();
      document.removeEventListener('keydown',skip);
      host.removeEventListener('broadcast-start',play);
      window.removeEventListener('resize',measure);
      document.removeEventListener('visibilitychange',sync);
      reduced.removeEventListener('change',sync);
      landscape.removeEventListener('change',sync);
      film.onerror=null;film.removeAttribute('src');film.load();opener.remove();
    }
  };
};
