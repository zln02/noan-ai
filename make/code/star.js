/* 별 받기 (JavaScript). 바구니를 움직여 별을 받고 돌은 피해요. */

// ▼ 여기 숫자를 바꾸면 게임이 달라져요
let speed = 3.0;    // 떨어지는 빠르기
let count = 5;      // 한꺼번에 떨어지는 개수
let basket = 90;    // 바구니 너비
// ▲

const W = 640, H = 360, MAX = 12;
let things = [], player = W / 2, score = 0, life = 3;

const drop = (y) => ({ x: 30 + Math.random() * (W - 60), y, v: 0.7 + Math.random() * 0.6, kind: Math.random() < 0.3 ? 1 : 0 });

function start() {
  score = 0; life = 3; player = W / 2;
  things = Array.from({ length: MAX }, (_, i) => drop(-40 - i * 70));
}

function step(mouseX) {                       // 1초에 60번 불러요
  if (life <= 0) return;
  player += (mouseX - player) * 0.35;
  for (let i = 0; i < count; i++) {
    const t = things[i];
    t.y += speed * t.v;
    const inBasket = t.y > H - 46 && t.y < H - 16 && Math.abs(t.x - player) < basket / 2;
    if (inBasket) {
      if (t.kind === 0) score++; else life--;
      things[i] = drop(-30);
    } else if (t.y > H + 20) things[i] = drop(-30);
  }
}

/* 놀이 화면이 이 이름으로 불러 써요 */
window.StarJS = {
  start, step,
  set: (s, c, b) => { speed = s; count = Math.max(1, Math.min(MAX, c)); basket = b; },
  thingX: (i) => things[i].x, thingY: (i) => things[i].y, thingKind: (i) => things[i].kind,
  playerX: () => player, getScore: () => score, getLife: () => life, getCount: () => count
};
