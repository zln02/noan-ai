/* 노안중 AI 안내서 — 오프라인용 서비스 워커.
   화면 글과 데이터는 미리 담아 두고(precache), 그림은 본 만큼 담는다(runtime).
   안내서 문장이나 파일 목록을 바꿨다면 CACHE_VERSION 숫자를 하나 올린다. 이 파일 하나만 고치면 된다. */
var CACHE_VERSION = 'noan-guide-v52';
var CACHE_PREFIX = 'noan-guide-';
var CORE = [
  'assets/logos/antigravity.svg', 'assets/logos/apple.svg', 'assets/logos/arduino.svg', 'assets/logos/claude.svg', 'assets/logos/codex.svg', 'assets/logos/cplusplus.svg', 'assets/logos/gemini.svg', 'assets/logos/github.svg', 'assets/logos/google.svg', 'assets/logos/googlechrome.svg', 'assets/logos/googleclassroom.svg', 'assets/logos/html5.svg', 'assets/logos/javascript.svg', 'assets/logos/kakaotalk.svg', 'assets/logos/openai.svg', 'assets/logos/padlet.svg', 'assets/logos/python.svg', 'assets/logos/scratch.svg', 'assets/logos/supabase.svg', 'assets/logos/threedotjs.svg', 'assets/logos/unity.svg', 'assets/logos/webassembly.svg', 'assets/scene/classroom.webp', 'assets/scene/gym.webp', 'assets/scene/laptop.webp', 'assets/scene/tablet.webp',
  'index.html', 'recipe.html', 'attach.html', 'plans.html', 'share.html', 'code.html', 'sites.html', 'make/sites.js', 'assets/sites/dorms.webp', 'assets/sites/geolab.webp', 'assets/sites/hours.webp', 'assets/sites/hyungame.webp', 'assets/sites/phet.webp', 'assets/sites/picl.webp', 'assets/sites/piskel.webp', 'assets/sites/quiz.webp', 'assets/sites/twine.webp', 'work.html', 'make/make.css', 'make/data.js', 'make/ui.js', 'make/home.js', 'make/recipe.js', 'make/attach.js', 'make/plans.js', 'make/share.js', 'make/build.js', 'make/code.js', 'make/code/star.js', 'make/code/star-wasm.js', 'make/code/code-src.js', 'manifest.webmanifest', 'offline.html',
  'shared/tokens.css', 'shared/site.css', 'shared/portal.css', 'shared/portal-pages.css', 'shared/app.css',
  'shared/app.js', 'shared/motion.js', 'shared/icons.js', 'shared/site.js', 'shared/feedback.js', 'shared/config.js',
  'guide/home-v2.css', 'guide/previews.js', 'guide/play.css', 'guide/play.js', 'guide/home-v3.js', 'terms/terms-v2.css',
  'assets/home/quiz.webp', 'assets/home/vote.webp', 'assets/home/dokdo-ox.webp', 'assets/home/slides.webp', 'assets/home/lesson.webp', 'assets/home/training-1.webp', 'assets/home/training-2.webp',
  'data/tasks.js', 'data/tasks.json', 'data/guides.js', 'data/guides.json',
  'data/ai-models.js', 'data/ai-models.json', 'data/terms.js', 'data/terms.json',
  'iamodu/index.html', 'ai/index.html', 'terms/index.html', 'terms/terms-v2.js', 'terms/play.js', 'terms/play.css', 'how-ai-answers/index.html', 'how-ai-answers/how.js', 'how-ai-answers/scene3d.js', 'iamodu/iamodu.js', 'iamodu/dict.js', 'data/iamodu-tools.js', 'data/iamodu-tools.json',
  /* assets/iamodu/*.webp(도구 사전 화면 49장)는 일부러 넣지 않는다. 줄을 펼쳐 본 그림만 아래 fetch 에서 담긴다. */
  'terms/anim/model.html', 'terms/anim/token.html', 'terms/anim/context.html', 'terms/anim/training.html', 'terms/anim/hallucination.html', 'terms/anim/prompt.html', 'terms/anim/rag.html', 'terms/anim/multimodal.html', 'terms/anim/agent.html', 'terms/anim/harness.html', 'terms/anim/privacy.html', 'terms/anim/students.html', 'terms/anim/iamodu.html',
  'shared/vendor/three/three.min.js', 'shared/premium.css', 'shared/readability.css', 'shared/zoom.js', 'shared/vendor/open-props/open-props.subset.css', 'shared/vendor/webawesome/webawesome.js', 'shared/vendor/webawesome/webawesome.css',
  'iamodu/iamodu.css', 'ai/ai.css', 'terms/terms.css', 'how-ai-answers/how.css', 'shared/ai-know.css',
  'assets/ai-know/restaurants.webp', 'assets/ai-know/cover-a.webp', 'assets/ai-know/cover-b.webp', 'assets/ai-know/closing.webp', 'assets/ai-know/life.webp', 'assets/ai-know/work.webp', 'assets/ai-know/class.webp',
  'assets/terms/model.webp', 'assets/terms/token.webp', 'assets/terms/context.webp', 'assets/terms/training.webp', 'assets/terms/hallucination.webp', 'assets/terms/prompt.webp', 'assets/terms/rag.webp', 'assets/terms/multimodal.webp', 'assets/terms/agent.webp', 'assets/terms/harness.webp', 'assets/terms/privacy.webp', 'assets/terms/students.webp',
  'start/index.html',
  /* training/s2-deck-v2·v3·e.html(약 7~9MB)과 s2-ai-cheating.html은 일부러 여기 넣지 않는다. 모든 방문자가 설치할 때 받게 되기 때문.
     한 번 열면 아래 navigate 처리에서 담겨서 그다음부터는 오프라인으로 열린다. */
  'training/index.html', 'library/index.html', 'library/rules.html', 'library/approval.html', 'data/approval.js',
  'showcase/index.html', 'data/showcase.js', 'about/index.html',
  'assets/logo.png', 'assets/noan-ai-icon-32.png', 'assets/noan-ai-touch-180.png',
  'assets/icon-192.png', 'assets/icon-512.png'
];
var scopeURL = self.registration.scope;
function abs(p) { return new URL(p, scopeURL).href; }

self.addEventListener('install', function (event) {
  event.waitUntil(caches.open(CACHE_VERSION).then(function (cache) {
    /* 파일 하나가 없어도 설치가 멎지 않게 하나씩 담는다 */
    return Promise.all(CORE.map(function (p) { return cache.add(abs(p)).catch(function () {}); }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (event) {
  event.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf(CACHE_PREFIX) === 0 && k !== CACHE_VERSION; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;           /* 바깥 주소는 건드리지 않는다 */
  var path = url.pathname.replace(new URL(scopeURL).pathname, '');
  if (path.indexOf('studio/') === 0 || path.indexOf('ops/') === 0) return;  /* 수업 도구는 자기 워커가 있다 */

  if (req.mode === 'navigate') {
    event.respondWith(fetch(req).then(function (res) {
      var copy = res.clone();
      caches.open(CACHE_VERSION).then(function (c) { c.put(req, copy); });
      return res;
    }).catch(function () {
      return caches.match(req, { ignoreSearch: true }).then(function (hit) {
        return hit || caches.match(abs('offline.html'));
      });
    }));
    return;
  }
  /* 연수 목록과 화면 스크립트는 온라인에서 최신본을 먼저 읽는다. */
  if ((path.indexOf('sueopseoga/') === 0 && /\.(?:js|css)$/.test(path)) ||
      /^data\/(?:kmooc-courses|teacher-training)\.js$/.test(path)) {
    event.respondWith(caches.open(CACHE_VERSION).then(function (cache) {
      return fetch(req, { cache: 'no-cache' }).then(function (res) {
        if (res.ok) cache.put(req, res.clone()).catch(function () {});
        return res;
      }).catch(function () {
        return cache.match(req).then(function (hit) { return hit || Response.error(); });
      });
    }));
    return;
  }
  /* 그 밖: 담아 둔 것을 먼저 보여 주고, 뒤에서 새로 받아 둔다 */
  event.respondWith(caches.open(CACHE_VERSION).then(function (cache) {
    return cache.match(req, { ignoreSearch: true }).then(function (hit) {
      var net = fetch(req).then(function (res) {
        if (res && res.ok) cache.put(req, res.clone());
        return res;
      }).catch(function () { return hit; });
      return hit || net;
    });
  }));
});
