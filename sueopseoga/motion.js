'use strict';

const demoTabs = [...document.querySelectorAll('[data-demo]')];
const demoStage = document.querySelector('#demo-stage');
const demoContent = document.querySelector('#demo-content');
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
const activeMotions = new WeakMap();
const motionToggle = document.querySelector('#motion-toggle');

function reducedMotion() {
  return motionPreference.matches || document.documentElement.dataset.motion === 'reduce';
}

function syncMotionPreference() {
  const reduced = reducedMotion();
  motionToggle.setAttribute('aria-pressed', reduced);
  motionToggle.disabled = motionPreference.matches;
  motionToggle.title = motionPreference.matches ? '기기에서 움직임 줄이기 사용 중' : '움직임 줄이기';
  if (reduced) document.getAnimations().forEach((animation) => animation.cancel());
}

// Sliding selected indicator adapted from Animata Fluid Tabs. See LICENSE-animata.md.
function setSlider(container, used) {
  let slider = container.querySelector('.slider');
  if (!slider) {
    slider = document.createElement('span');
    slider.className = 'slider';
    slider.setAttribute('aria-hidden', 'true');
    container.prepend(slider);
  }
  if (used) {
    slider.style.setProperty('--slider-x', used.offsetLeft + 'px');
    slider.style.setProperty('--slider-y', used.offsetTop + 'px');
    slider.style.setProperty('--slider-w', used.offsetWidth + 'px');
    slider.style.setProperty('--slider-h', used.offsetHeight + 'px');
  }
  slider.style.setProperty('--slider-opacity', used ? 1 : 0);
}

function refreshIndicators() {
  setSlider(demoTabs[0].parentElement, demoTabs[demoIndex]);
}

motionToggle.addEventListener('click', () => {
  const next = !reducedMotion();
  if (next) document.documentElement.dataset.motion = 'reduce';
  else delete document.documentElement.dataset.motion;
  try {
    localStorage.setItem('sueopseoga-reduce-motion', String(next));
  } catch {}
  syncMotionPreference();
});

try {
  if (localStorage.getItem('sueopseoga-reduce-motion') === 'true') {
    document.documentElement.dataset.motion = 'reduce';
  }
} catch {}
syncMotionPreference();

function motion(node, frames, duration = 240) {
  if (!node || reducedMotion() || !node.animate) return;
  activeMotions.get(node)?.cancel();
  activeMotions.set(node, node.animate(frames, { duration, easing: 'cubic-bezier(.2,.78,.25,1)' }));
}

motionPreference.addEventListener('change', syncMotionPreference);

const demos = {
  shape: {
    tone: 'mint', heading: '교실에서 쓰는 도형', href: '#resource/geometry-studio', action: '기하공방 소개',
    view: '<div class="shape-board"><div class="shape-canvas" aria-hidden="true"><span class="shape-diagram"></span></div>' +
      '<div class="shape-controls"><span>원기둥의 반지름</span><div role="group" aria-label="반지름 고르기">' +
      '<button type="button" data-shape="2" aria-pressed="false">2 cm</button><button type="button" data-shape="3" aria-pressed="true">3 cm</button>' +
      '<button type="button" data-shape="4" aria-pressed="false">4 cm</button></div><p id="shape-size" role="status">부피 <strong>72π cm³</strong><small>높이 8 cm</small></p></div></div>'
  },
  quiz: {
    tone: 'peach', heading: '교과 퀴즈 한 문제', href: '#resource/quiz', action: '학생용 퀴즈 보기',
    view: '<div class="quiz-board"><p>얼음이 녹아 물이 되는 변화는?</p>' +
      '<div class="quiz-choices" role="group" aria-label="퀴즈 답 고르기"><button type="button" data-answer="right" aria-pressed="false">융해</button>' +
      '<button type="button" data-answer="wrong" aria-pressed="false">응고</button><button type="button" data-answer="wrong" aria-pressed="false">기화</button></div>' +
      '<p class="demo-feedback" id="answer-feedback" role="status">답을 하나 골라 보세요.</p></div>'
  },
  skate: {
    tone: 'blue', heading: '마찰을 더하면 어떻게 될까요?', href: '#lab', action: '실험 더 보기',
    view: '<div class="skate-board"><figure><img id="hero-skate-frame" src="assets/skate.jpg" width="960" height="727" alt="스케이터와 운동·위치에너지 그래프"></figure>' +
      '<div class="skate-controls"><div role="group" aria-label="실험 조건">' +
      '<button type="button" data-friction="graph" aria-pressed="true">마찰 없이</button><button type="button" data-friction="friction" aria-pressed="false">마찰 적용</button></div>' +
      '<p class="demo-feedback" id="hero-lab-note" role="status">스케이터의 위치에 따라 운동·위치에너지가 바뀝니다.</p></div></div>'
  }
};
const skateScenes = {
  graph: ['skate.jpg', '스케이터와 운동·위치에너지 그래프', '스케이터의 위치에 따라 운동·위치에너지가 바뀝니다.'],
  friction: ['skate-friction.jpg', '마찰을 적용한 스케이터와 열에너지 그래프', '마찰을 높이면 열에너지가 늘고 스케이터가 올라가는 높이가 낮아집니다.']
};
let demoIndex = 0;

function selectDemo(index) {
  const tab = demoTabs[index];
  const demo = demos[tab.dataset.demo];
  const direction = index < demoIndex ? -1 : 1;
  demoIndex = index;
  demoTabs.forEach((button, i) => {
    button.setAttribute('aria-selected', i === index);
    button.tabIndex = i === index ? 0 : -1;
  });
  document.querySelector('#demo-count').textContent = '0' + (index + 1) + ' / 03';
  refreshIndicators();
  demoStage.dataset.tone = demo.tone;
  demoStage.setAttribute('aria-labelledby', tab.id);
  demoContent.innerHTML = '<div class="demo-heading"><h2>' + demo.heading + '</h2>' +
    '<a href="' + demo.href + '">' + demo.action + ' <span aria-hidden="true">↗</span></a></div>' + demo.view;
  motion(demoContent, [{ transform: 'translateX(' + direction * 16 + 'px)' }, { opacity: 1, transform: 'none' }], 280);
}

document.querySelector('.demo-tabs').addEventListener('keydown', (event) => {
  const delta = { ArrowLeft: -1, ArrowRight: 1 };
  let index = demoIndex;
  if (event.key in delta) index = (index + delta[event.key] + demoTabs.length) % demoTabs.length;
  else if (event.key === 'Home') index = 0;
  else if (event.key === 'End') index = demoTabs.length - 1;
  else return;
  event.preventDefault();
  selectDemo(index);
  demoTabs[index].focus();
});
demoTabs.forEach((tab, index) => tab.addEventListener('click', () => {
  if (index !== demoIndex) selectDemo(index);
}));

function pressDemo(button, attribute) {
  demoContent.querySelectorAll('[' + attribute + ']').forEach((item) => {
    item.setAttribute('aria-pressed', item === button);
  });
}

demoContent.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.shape) {
    pressDemo(button, 'data-shape');
    const radius = Number(button.dataset.shape);
    document.querySelector('.shape-diagram').style.setProperty('--diameter', 52 + radius * 15 + 'px');
    const result = document.querySelector('#shape-size strong');
    result.textContent = (radius * radius * 8) + 'π cm³';
    motion(result, [{ transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], 170);
  }
  if (button.dataset.answer) {
    pressDemo(button, 'data-answer');
    const correct = button.dataset.answer === 'right';
    const answer = document.querySelector('#answer-feedback');
    answer.dataset.result = correct ? 'right' : 'wrong';
    answer.textContent = correct ? '정답! 고체가 액체로 바뀌는 변화예요.' : '한 번 더 골라 보세요. 고체에서 액체로 바뀌었어요.';
    motion(answer, [{ transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], 170);
  }
  if (button.dataset.friction) {
    pressDemo(button, 'data-friction');
    const [file, alt, note] = skateScenes[button.dataset.friction];
    const picture = document.querySelector('#hero-skate-frame');
    picture.src = 'assets/' + file;
    picture.alt = alt;
    document.querySelector('#hero-lab-note').textContent = note;
    motion(picture, [{ opacity: .45 }, { opacity: 1 }], 210);
  }
});

selectDemo(0);
window.addEventListener('resize', refreshIndicators);
document.fonts.ready.then(refreshIndicators);

function focusSearch() {
  if (document.querySelector('#home').hidden) {
    window.addEventListener('hashchange', () => document.querySelector('#query').focus(), { once: true });
    location.hash = '#home';
  } else {
    document.querySelector('#query').focus();
  }
}

document.querySelector('#quick-search').addEventListener('click', focusSearch);
document.addEventListener('keydown', (event) => {
  if (event.key !== '/' || event.altKey || event.ctrlKey || event.metaKey ||
    event.target.closest('input,textarea,select,[contenteditable=true]')) return;
  event.preventDefault();
  focusSearch();
});
