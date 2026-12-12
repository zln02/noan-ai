'use strict';

const homeStart = document.querySelector('#home');
const homeSearchForm = document.querySelector('#search');
const homeQuery = document.querySelector('#query');
const homeGhost = document.querySelector('#home-search-ghost');
const homePlayback = document.querySelector('#home-search-playback');
const homePlaybackLabel = document.querySelector('#home-search-playback-label');
const homeSearchExamples = [...document.querySelectorAll('.home-search-examples a')].map((link) => link.textContent.trim());
let searchSceneTimer = 0;
let homeScenePaused = false;

function stopHomeSearchScene() {
  clearTimeout(searchSceneTimer);
  searchSceneTimer = 0;
  delete homeStart.dataset.searchScene;
  homeGhost.hidden = true;
  homeGhost.textContent = '';
}

function typeHomeSearchExample(index, count = 1) {
  const phrase = homeSearchExamples[index];
  homeStart.dataset.searchScene = 'typing';
  homeGhost.textContent = phrase.slice(0, count);
  homeGhost.hidden = false;
  if (count < phrase.length) {
    searchSceneTimer = setTimeout(() => typeHomeSearchExample(index, count + 1), 115);
  } else {
    const nextIndex = (index + 1) % homeSearchExamples.length;
    searchSceneTimer = setTimeout(() => typeHomeSearchExample(nextIndex), 1850);
  }
}

function syncHomeSearchScene() {
  const otherDemo = new URLSearchParams(location.hash.split('?')[1]).has('demo');
  homePlayback.hidden = reducedMotion() || otherDemo;
  homePlayback.disabled = Boolean(homeQuery.value);
  if (homePlayback.hidden || homeStart.hidden || document.hidden || homeScenePaused ||
      homeQuery.value || homeSearchForm.contains(document.activeElement)) {
    stopHomeSearchScene();
  } else if (!searchSceneTimer) {
    searchSceneTimer = setTimeout(() => typeHomeSearchExample(0), 420);
  }
}

homeSearchForm.addEventListener('focusin', stopHomeSearchScene);
homeSearchForm.addEventListener('focusout', () => setTimeout(syncHomeSearchScene, 0));
homeQuery.addEventListener('input', syncHomeSearchScene);
homePlayback.addEventListener('click', () => {
  homeScenePaused = !homeScenePaused;
  homePlayback.firstElementChild.textContent = homeScenePaused ? '▶' : 'Ⅱ';
  homePlaybackLabel.textContent = homeScenePaused ? '검색 시연 재생' : '검색 시연 멈추기';
  syncHomeSearchScene();
});
motionToggle.addEventListener('click', syncHomeSearchScene);
motionPreference.addEventListener('change', syncHomeSearchScene);
window.addEventListener('hashchange', syncHomeSearchScene);
document.addEventListener('visibilitychange', syncHomeSearchScene);
syncHomeSearchScene();
