/* 노안중 AI 안내서 — 오프라인용 서비스 워커.
   화면 글과 데이터는 미리 담아 두고(precache), 그림은 본 만큼 담는다(runtime).
   CACHE_VERSION 과 CORE 는 `node tools/build.js` 가 만든다. 손으로 고치지 않는다. */
var CACHE_VERSION = 'noan-guide-f2d9f96066';
var CACHE_PREFIX = 'noan-guide-';
var CORE = [
  'about/index.html',
  'assets/ai-know/closing.webp',
  'assets/ai-know/cover-b.webp',
  'assets/home/dokdo-ox.webp',
  'assets/home/lesson.webp',
  'assets/home/quiz.webp',
  'assets/home/training-1.webp',
  'assets/home/training-2.webp',
  'assets/home/vote.webp',
  'assets/icon-192.png',
  'assets/icon-512.png',
  'assets/logo.png',
  'assets/logos/antigravity.svg',
  'assets/logos/apple.svg',
  'assets/logos/arduino.svg',
  'assets/logos/claude.svg',
  'assets/logos/codex.svg',
  'assets/logos/cplusplus.svg',
  'assets/logos/gemini.svg',
  'assets/logos/github.svg',
  'assets/logos/google.svg',
  'assets/logos/googlechrome.svg',
  'assets/logos/googleclassroom.svg',
  'assets/logos/html5.svg',
  'assets/logos/javascript.svg',
  'assets/logos/kakaotalk.svg',
  'assets/logos/openai.svg',
  'assets/logos/python.svg',
  'assets/logos/scratch.svg',
  'assets/logos/supabase.svg',
  'assets/logos/threedotjs.svg',
  'assets/logos/unity.svg',
  'assets/logos/webassembly.svg',
  'assets/noan-ai-icon-32.png',
  'assets/noan-ai-touch-180.png',
  'assets/scene/classroom.webp',
  'assets/scene/gym.webp',
  'assets/scene/laptop.webp',
  'assets/scene/tablet.webp',
  'assets/sites/dorms.webp',
  'assets/sites/geolab.webp',
  'assets/sites/hours.webp',
  'assets/sites/hyungame.webp',
  'assets/sites/phet.webp',
  'assets/sites/picl.webp',
  'assets/sites/piskel.webp',
  'assets/sites/quiz.webp',
  'assets/sites/twine.webp',
  'attach.html',
  'code.html',
  'data/guides.js',
  'data/tasks.js',
  'follow.html',
  'guide/play.css',
  'guide/play.js',
  'guide/previews.js',
  'guide/work.js',
  'how-ai-answers/how.css',
  'how-ai-answers/how.js',
  'how-ai-answers/index.html',
  'how-ai-answers/scene3d.js',
  'index.html',
  'make/attach.js',
  'make/build.js',
  'make/code.js',
  'make/code/code-src.js',
  'make/code/star-wasm.js',
  'make/code/star.js',
  'make/data.js',
  'make/follow.css',
  'make/follow.js',
  'make/home.js',
  'make/make.css',
  'make/plans.js',
  'make/recipe.js',
  'make/safe.js',
  'make/share.js',
  'make/sites-data.js',
  'make/sites-icons.js',
  'make/sites.css',
  'make/sites.js',
  'make/ui.js',
  'make/video/drag.webp',
  'make/video/escape.webp',
  'make/video/proof-new.webp',
  'make/video/proof-old.webp',
  'make/video/quiz.webp',
  'manifest.webmanifest',
  'offline.html',
  'plans.html',
  'recipe.html',
  'safe.html',
  'share.html',
  'shared/ai-know.css',
  'shared/app.css',
  'shared/app.js',
  'shared/base.css',
  'shared/config.js',
  'shared/feedback.js',
  'shared/motion.js',
  'shared/portal.css',
  'shared/premium.css',
  'shared/readability.css',
  'shared/site.css',
  'shared/tokens.css',
  'shared/vendor/open-props/open-props.subset.css',
  'shared/vendor/three/three.min.js',
  'shared/zoom.js',
  'sites.html',
  'terms/anim/agent.html',
  'terms/anim/context.html',
  'terms/anim/hallucination.html',
  'terms/anim/harness.html',
  'terms/anim/model.html',
  'terms/anim/multimodal.html',
  'terms/anim/privacy.html',
  'terms/anim/prompt.html',
  'terms/anim/rag.html',
  'terms/anim/students.html',
  'terms/anim/token.html',
  'terms/anim/training.html',
  'terms/index.html',
  'terms/play.css',
  'terms/play.js',
  'training/index.html',
  'work.html'
];
var scopeURL = self.registration.scope;
function abs(p) {
  return new URL(p, scopeURL).href;
}

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches
      .open(CACHE_VERSION)
      .then(function (cache) {
        /* 파일 하나가 없어도 설치가 멎지 않게 하나씩 담는다 */
        return Promise.all(
          CORE.map(function (p) {
            /* 브라우저가 기억한 옛 파일 말고 서버의 새 파일을 담는다 */
            return cache.add(new Request(abs(p), { cache: 'reload' })).catch(function () {});
          })
        );
      })
      .then(function () {
        return self.skipWaiting();
      })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches
      .keys()
      .then(function (keys) {
        return Promise.all(
          keys
            .filter(function (k) {
              return k.indexOf(CACHE_PREFIX) === 0 && k !== CACHE_VERSION;
            })
            .map(function (k) {
              return caches.delete(k);
            })
        );
      })
      .then(function () {
        return self.clients.claim();
      })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return; /* 바깥 주소는 건드리지 않는다 */
  var path = url.pathname.replace(new URL(scopeURL).pathname, '');
  if (path.indexOf('studio/') === 0) return; /* 수업 도구는 자기 워커가 있다 */

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req.url, { cache: 'no-cache', credentials: 'same-origin', redirect: 'manual' })
        .then(function (res) {
          var copy = res.clone();
          caches.open(CACHE_VERSION).then(function (c) {
            c.put(req, copy);
          });
          return res;
        })
        .catch(function () {
          return caches.match(req, { ignoreSearch: true }).then(function (hit) {
            return hit || caches.match(abs('offline.html'));
          });
        })
    );
    return;
  }
  /* 그 밖: 담아 둔 것을 먼저 보여 주고, 뒤에서 새로 받아 둔다 */
  event.respondWith(
    caches.open(CACHE_VERSION).then(function (cache) {
      return cache.match(req, { ignoreSearch: true }).then(function (hit) {
        var net = fetch(req)
          .then(function (res) {
            if (res && res.ok) cache.put(req, res.clone());
            return res;
          })
          .catch(function () {
            return hit;
          });
        return hit || net;
      });
    })
  );
});
