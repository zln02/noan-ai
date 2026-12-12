'use strict';

const workTabs = [...document.querySelectorAll('[data-work-demo]')];
const workPanel = document.querySelector('#work-example');
const workContent = document.querySelector('#work-demo-content');

const workExamples = {
  notice: {
    title: '공문에서 제출할 일만 찾기', number: '02', tool: 'NotebookLM',
    source: '교내 독서 행사 운영 안내 · 예시 공문',
    lines: ['2쪽 · 참여 학급은 10월 16일까지 신청서를 제출합니다.', '3쪽 · 행사 종료 후 결과보고서 1부를 제출합니다.'],
    result: '제출할 일',
    action: '공문에서 찾아보기',
    rows: [['10월 16일까지', '참여 신청서 제출 · 2쪽'], ['행사 종료 후', '결과보고서 1부 제출 · 3쪽']]
  },
  review: {
    title: '발송하기 전 문서에서 빠진 정보 찾기', number: '01b', tool: 'JNE GPT',
    source: '교내 체험활동 안내 · 예시 문서',
    lines: ['체험활동에 참여를 희망하시면 신청서를 보내주세요.', '10월 23일 오전 10시까지 모여 주세요.'],
    result: '고칠 곳',
    action: '누락된 정보 찾기',
    rows: [['신청 안내', '신청서 제출 기한이 빠졌어요.'], ['집합 안내', '모이는 장소를 적어주세요.']]
  },
  meeting: {
    title: '회의에서 결정한 일과 할 일 나누기', number: '04', tool: 'JNE GPT 회의록',
    source: '교내 독서 행사 준비 협의 · 예시 메모',
    lines: ['도서 전시는 2층 복도에서 열기로 결정했습니다.', '행사 담당이 목요일까지 전시 도서 목록을 공유합니다.'],
    result: '결정·다음 할 일',
    action: '결정과 할 일 정리하기',
    rows: [['결정', '도서 전시 · 2층 복도'], ['다음 할 일', '행사 담당 · 목요일까지 도서 목록 공유']]
  }
};

let workIndex = 0;

function pickWork(index) {
  workIndex = index;
  const tab = workTabs[index];
  const example = workExamples[tab.dataset.workDemo];
  workTabs.forEach((item, i) => {
    item.setAttribute('aria-selected', i === index);
    item.tabIndex = i === index ? 0 : -1;
  });
  setSlider(tab.parentElement, tab);
  workPanel.setAttribute('aria-labelledby', tab.id);
  workContent.innerHTML = '<div class="demo-heading"><h2>' + example.title + '</h2></div>' +
    '<div class="work-preview"><div class="work-sheet"><p>' + example.source + '</p><ul>' +
    example.lines.map((line) => '<li>' + line + '</li>').join('') + '</ul></div>' +
    '<div class="work-result"><h3>' + example.result + '</h3><div class="work-result-body" aria-live="polite"></div>' +
    '<button type="button" data-work-run>' + example.action + '</button></div></div>' +
    '<div class="work-demo-footer"><span>사용 도구 <strong>' + example.tool + '</strong></span>' +
    '<a class="anchor" href="https://zln02.github.io/noan-ai/#' + example.number +
    '" target="_blank" rel="noopener">원본 안내서 열기 ↗</a></div>';
  motion(workContent, [{ transform: 'translateY(9px)' }, { transform: 'none' }], 240);
}

workTabs.forEach((tab, index) => tab.addEventListener('click', () => {
  if (index !== workIndex) pickWork(index);
}));
workTabs[0].parentElement.addEventListener('keydown', (event) => {
  const direction = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
  if (!direction && event.key !== 'Home' && event.key !== 'End') return;
  event.preventDefault();
  const index = direction ? (workIndex + direction + workTabs.length) % workTabs.length :
    event.key === 'Home' ? 0 : workTabs.length - 1;
  pickWork(index);
  workTabs[index].focus();
});

workContent.addEventListener('click', (event) => {
  const button = event.target.closest('[data-work-run]');
  if (!button) return;
  const example = workExamples[workTabs[workIndex].dataset.workDemo];
  const filled = button.dataset.filled === 'true';
  button.dataset.filled = String(!filled);
  button.textContent = filled ? example.action : '예시 다시 보기';
  const result = workContent.querySelector('.work-result-body');
  result.innerHTML = filled ? '' : '<dl>' + example.rows.map(([label, value]) =>
    '<dt>' + label + '</dt><dd>' + value + '</dd>').join('') + '</dl>';
  workContent.querySelector('.work-sheet').classList.toggle('has-result', !filled);
  if (!filled) motion(result, [{ transform: 'translateY(6px)' }, { transform: 'none' }], 230);
});

function refreshWorkIndicator() {
  setSlider(workTabs[workIndex].parentElement, workTabs[workIndex]);
}

pickWork(0);
window.addEventListener('hashchange', refreshWorkIndicator);
window.addEventListener('resize', refreshWorkIndicator);
document.fonts.ready.then(refreshWorkIndicator);
