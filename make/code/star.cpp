// 별 받기 (C++17). 바구니를 움직여 별을 받고 돌은 피해요.
// 브라우저용: clang++ -std=c++17 -O2 --target=wasm32 -nostdlib -fno-exceptions -Wl,--no-entry -o star.wasm star.cpp
// 화면은 그리지 않고 "규칙"만 계산해요. 그림은 star.js 가 이 값을 읽어서 그려요.

// ▼ 여기 숫자를 바꾸면 게임이 달라져요
static float speed = 3.0f;    // 떨어지는 빠르기
static int   count = 5;       // 한꺼번에 떨어지는 개수
static float basket = 90.0f;  // 바구니 너비
// ▲

constexpr int   MAX = 12;
constexpr float W = 640.0f, H = 360.0f;

struct Thing { float x, y, v; int kind; };   // kind: 0 별, 1 돌
static Thing things[MAX];
static float player = W / 2;
static int score = 0, life = 3;
static unsigned seed = 7;

static float random01() {                     // 0과 1 사이의 수 뽑기
    seed = seed * 1664525u + 1013904223u;
    return static_cast<float>(seed >> 8) / 16777216.0f;
}

static void drop(Thing& t, float y) {         // 맨 위에서 다시 떨어뜨리기
    t.x = 30 + random01() * (W - 60);
    t.y = y;
    t.v = 0.7f + random01() * 0.6f;
    t.kind = random01() < 0.3f ? 1 : 0;
}

extern "C" {
void start(unsigned s) {
    seed = s | 1u; score = 0; life = 3; player = W / 2;
    for (int i = 0; i < MAX; ++i) drop(things[i], -40.0f - i * 70.0f);
}
void set(float newSpeed, int newCount, float newBasket) {
    speed = newSpeed; basket = newBasket;
    count = newCount < 1 ? 1 : (newCount > MAX ? MAX : newCount);
}
void step(float mouseX) {                     // 1초에 60번 불러요
    if (life <= 0) return;
    player += (mouseX - player) * 0.35f;
    for (int i = 0; i < count; ++i) {
        Thing& t = things[i];
        t.y += speed * t.v;
        const bool inBasket = t.y > H - 46 && t.y < H - 16 && t.x > player - basket / 2 && t.x < player + basket / 2;
        if (inBasket) {
            if (t.kind == 0) ++score; else --life;
            drop(t, -30);
        } else if (t.y > H + 20) {
            drop(t, -30);
        }
    }
}
float thingX(int i) { return things[i].x; }
float thingY(int i) { return things[i].y; }
int   thingKind(int i) { return things[i].kind; }
float playerX() { return player; }
int   getScore() { return score; }
int   getLife() { return life; }
int   getCount() { return count; }
}
