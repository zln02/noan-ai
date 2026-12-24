/* terms/play.js — AI 알기: 열두 가지를 직접 눌러 보며 안다. 글은 아래 L 표에서 고친다. 적은 글은 이 화면을 벗어나지 않는다. */
(function () {
  'use strict';
  const U = window.NoanUI,
    $ = U.$,
    esc = U.esc,
    still = U.still;
  const el = (h) => {
    const d = document.createElement('div');
    d.innerHTML = h;
    return d.firstElementChild;
  };
  const pop = (n) => {
    if (!still && n && n.animate)
      n.animate(
        [
          { transform: 'scale(.86)', opacity: 0.3 },
          { transform: 'scale(1.05)', opacity: 1, offset: 0.6 },
          { transform: 'none' }
        ],
        { duration: 420, easing: 'ease-out' }
      );
  };
  const rise = (n, i) => {
    if (!still && n && n.animate)
      n.animate(
        [
          { transform: 'translateY(16px)', opacity: 0 },
          { transform: 'none', opacity: 1 }
        ],
        { duration: 380, delay: (i || 0) * 90, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' }
      );
  };
  const hop = (s) => {
    const b = $('.bot .bd', s);
    if (!still && b && b.animate)
      b.animate(
        [
          { transform: 'none' },
          { transform: 'translateY(-14px)' },
          { transform: 'none' },
          { transform: 'translateY(-6px)' },
          { transform: 'none' }
        ],
        { duration: 620 }
      );
  };
  const all = (s, q) => Array.prototype.slice.call(s.querySelectorAll(q));
  const talk = (t, n) => '<div class="tk">' + U.bot(n || 2) + '<p class="sy" aria-live="polite">' + t + '</p></div>';
  const tell = (s, t) => {
    const p = $('.sy', s);
    p.innerHTML = t;
    pop(p);
    hop(s);
  };

  const L = [
    {
      id: 'prompt',
      g: 1,
      t: '부탁 글',
      en: '프롬프트',
      q: 'AI에게 어떻게 말하면 좋을까요?',
      a: '자세히 말할수록 원하는 것이 나와요. 누구에게, 무엇을, 어떻게 할지 적어 주세요.',
      todo: '아래 단추를 하나씩 켜 보세요. 부탁이 자세해질 때마다 결과가 달라져요.',
      use: '초5 학생에게 보여 줄 물의 순환 설명을 3문장으로, 쉬운 말로 써 줘.',
      play(s) {
        const on = {};
        s.innerHTML =
          '<p class="ask4">물의 순환 <b data-k="who">초5에게</b> <b data-k="len">3문장으로</b> <b data-k="tone">쉬운 말로</b> 설명해 줘</p><div class="res"></div><div class="sw3">' +
          [
            ['who', '누구에게'],
            ['len', '얼마나'],
            ['tone', '어떻게']
          ]
            .map((x) => '<button type="button" aria-pressed="false" data-s="' + x[0] + '">' + x[1] + '</button>')
            .join('') +
          '</div>';
        const R = () => {
          const c = (on.who ? 1 : 0) + (on.len ? 1 : 0) + (on.tone ? 1 : 0);
          all(s, '[data-k]').forEach((b) => {
            b.hidden = !on[b.dataset.k];
          });
          const long =
            '물의 순환은 태양 복사 에너지에 의해 증발한 수증기가 응결하여 구름을 형성하고 강수로 지표에 도달한 뒤 유출과 침투를 거쳐 다시 바다로 이동하는 일련의 과정으로서…';
          const easy = [
            '햇볕을 받은 물이 눈에 안 보이는 수증기가 되어 하늘로 올라가요.',
            '하늘에서 차가워지면 구름이 되고, 비가 되어 내려와요.',
            '비는 강을 따라 바다로 가서 처음부터 다시 시작해요.'
          ];
          const t =
            on.tone || on.who
              ? on.len
                ? easy.join(' ')
                : easy.join(' ') + ' 그리고 눈과 얼음도, 땅속의 물도, 나무가 내뿜는 물도 모두 함께 돌아요. 더 알아보면…'
              : on.len
                ? '물이 증발한다. 구름이 되어 비로 내린다. 다시 바다로 간다.'
                : long;
          $('.res', s).innerHTML =
            '<p>' +
            t +
            '</p><span class="mt"><i style="width:' +
            (25 + c * 25) +
            '%"></i></span><small>' +
            ['너무 어렵고 길어요', '조금 나아졌어요', '거의 다 왔어요', '초5에게 딱 맞아요!'][c] +
            '</small>';
          pop($('.res p', s));
        };
        s.onclick = (e) => {
          const b = e.target.closest('[data-s]');
          if (!b) return;
          on[b.dataset.s] = !on[b.dataset.s];
          b.setAttribute('aria-pressed', String(!!on[b.dataset.s]));
          R();
        };
        R();
      }
    },
    {
      id: 'hallucination',
      g: 1,
      t: '지어낸 말',
      en: '환각',
      q: 'AI가 틀린 말을 할 때도 있나요?',
      a: '네. 모르는 것도 진짜처럼 말할 때가 있어요. 숫자, 날짜, 이름은 꼭 확인해요.',
      todo: '셋 가운데 AI가 지어낸 말이 하나 있어요. 찾아서 눌러 보세요.',
      use: '모르면 모른다고 하고, 어디에서 알았는지도 적어 줘.',
      play(s) {
        const T = [
          ['세종대왕이 훈민정음을 만들었어요.', 0, '맞아요. 1443년에 만들고 1446년에 널리 알렸어요.'],
          ['세종대왕은 1450년에 휴대폰 게임을 즐겼어요.', 1, '찾았어요! 말투는 자신 있지만 그때는 휴대폰이 없었어요.'],
          ['장영실은 물시계를 만들었어요.', 0, '맞아요. 스스로 시간을 알리는 자격루예요.']
        ];
        s.innerHTML =
          talk('제가 역사 이야기를 해 볼게요. 모두 자신 있어요!') +
          '<div class="cl">' +
          T.map((x, i) => '<button type="button" data-i="' + i + '">' + x[0] + '</button>').join('') +
          '</div>';
        all(s, '.cl button').forEach(rise);
        s.onclick = (e) => {
          const b = e.target.closest('[data-i]');
          if (!b) return;
          const x = T[b.dataset.i];
          b.className = x[1] ? 'bad' : 'good';
          pop(b);
          tell(s, x[2]);
        };
      }
    },
    {
      id: 'privacy',
      g: 1,
      t: '개인정보',
      en: '넣기 전에 빼기',
      q: 'AI에게 무엇을 넣으면 안 되나요?',
      a: '이름, 전화번호, 성적, 얼굴 사진은 넣지 않아요. 넣은 정보는 되돌리기 어려워요.',
      todo: '이 글에서 가려야 할 말을 모두 찾아 눌러 보세요. 네 곳이 있어요.',
      use: '학생 이름은 「가 학생」처럼 바꿔서 쓸게. 개인정보를 물어보지 마.',
      play(s) {
        const W = [
          '2학년',
          '*김하늘',
          '학생이',
          '*010-0000-0000',
          '으로',
          '전화했어요.',
          '수학은',
          '*58점',
          '이고',
          '*햇살아파트에',
          '살아요.',
          '상담은',
          '금요일이에요.'
        ];
        let n = 0;
        s.innerHTML =
          '<div class="memo"><p>' +
          W.map(
            (w) =>
              '<button type="button"' + (w[0] === '*' ? ' data-p="1"' : '') + '>' + w.replace('*', '') + '</button>'
          ).join(' ') +
          '</p></div>' +
          talk('이대로 보내면 안 돼요. 가려 주세요!');
        s.onclick = (e) => {
          const b = e.target.closest('.memo button');
          if (!b) return;
          if (b.dataset.p) {
            if (b.classList.contains('hid')) return;
            b.classList.add('hid');
            b.setAttribute('aria-label', '가린 글');
            pop(b);
            n++;
            tell(s, n < 4 ? '좋아요! 아직 ' + (4 - n) + '곳 남았어요.' : '모두 가렸어요. 이제 안심하고 물어봐도 돼요.');
          } else tell(s, '「' + esc(b.textContent) + '」만으로는 누구인지 알 수 없어서 괜찮아요.');
        };
      }
    },
    {
      id: 'harness',
      g: 1,
      t: '하네스',
      en: '도구 가방',
      q: '하네스가 뭐예요?',
      a: 'AI에게 메어 주는 도구 가방이에요. 안내서, 틀, 규칙, 검사 도구가 들어 있어서 덜 헤매요.',
      todo: '도구를 눌러 가방에 넣어 보세요. 로봇이 만든 게임이 어떻게 바뀌는지 보세요.',
      use: '교사 스튜디오로 만들어 줘.',
      play(s) {
        const G = [
            ['guide', '안내서', '무엇을 물어볼지 알아요'],
            ['frame', '틀', '화면이 멋져져요'],
            ['rule', '규칙', '글자가 커지고 쉬워져요'],
            ['check', '검사 도구', '틀린 곳을 찾아요']
          ],
          on = {};
        s.innerHTML =
          '<div class="hv"><div class="gm"><b>빛이 튕기는 현상은?</b><span>반사</span><span>굴절</span><em>정답 확인 끝</em></div><div class="bag">' +
          U.bot(2) +
          '<p class="sy" aria-live="polite">가방이 비었어요. 혼자 해 볼게요.</p></div></div><div class="sw3 four">' +
          G.map((x) => '<button type="button" aria-pressed="false" data-s="' + x[0] + '">' + x[1] + '</button>').join(
            ''
          ) +
          '</div>';
        s.onclick = (e) => {
          const b = e.target.closest('[data-s]');
          if (!b) return;
          const k = b.dataset.s,
            x = G.find((y) => y[0] === k);
          on[k] = !on[k];
          b.setAttribute('aria-pressed', String(on[k]));
          $('.gm', s).classList.toggle(k, on[k]);
          pop($('.gm', s));
          const c = G.filter((y) => on[y[0]]).length;
          tell(s, c === 4 ? '가방이 꽉 찼어요. 이제 믿고 맡겨도 돼요!' : on[k] ? x[2] + '.' : x[1] + '을(를) 뺐어요.');
        };
      }
    },
    {
      id: 'rag',
      g: 2,
      t: '자료 보고 답하기',
      en: 'RAG',
      q: '내 자료에서만 답하게 할 수 있나요?',
      a: '자료를 함께 주고 「여기에서만 찾아 줘」라고 하면 돼요. 쪽수도 알려 달라고 해요.',
      todo: '궁금한 것을 눌러 보세요. 로봇이 안내문에서 찾아 색칠해 줘요.',
      use: '올린 자료에서만 답하고, 몇 쪽인지 적어 줘. 없으면 없다고 해 줘.',
      play(s) {
        const D = [
            '체험학습은 11월 18일 화요일이에요.',
            '아침 9시에 운동장에 모여요.',
            '도시락과 물을 가져와요.',
            '비가 오면 강당에서 해요.'
          ],
          Q = [
            ['언제 가요?', 0],
            ['무엇을 가져가요?', 2],
            ['비가 오면요?', 3],
            ['얼마예요?', -1]
          ];
        s.innerHTML =
          '<div class="dv"><div class="doc"><b>체험학습 안내 <small>1쪽</small></b>' +
          D.map((d) => '<p>' + d + '</p>').join('') +
          '</div>' +
          talk('안내문을 읽고 답할게요.') +
          '</div><div class="sw3 four">' +
          Q.map((x, i) => '<button type="button" data-s="' + i + '">' + x[0] + '</button>').join('') +
          '</div>';
        s.onclick = (e) => {
          const b = e.target.closest('[data-s]');
          if (!b) return;
          const i = Q[b.dataset.s][1],
            P = all(s, '.doc p');
          P.forEach((p) => {
            p.className = '';
          });
          let k = 0;
          tell(s, '찾는 중이에요…');
          const end = () => {
            P.forEach((p) => p.classList.remove('see'));
            if (i < 0) tell(s, '안내문에 돈 이야기는 없어요. 담당 선생님께 물어보세요.');
            else {
              P[i].className = 'fd';
              tell(s, D[i] + '<br><small>안내문 1쪽</small>');
            }
          };
          clearInterval(s._t);
          if (still) return end();
          s._t = setInterval(() => {
            P.forEach((p) => p.classList.remove('see'));
            if (k >= P.length) {
              clearInterval(s._t);
              return end();
            }
            P[k++].classList.add('see');
          }, 230);
        };
      }
    },
    {
      id: 'agent',
      g: 2,
      t: '스스로 하는 AI',
      en: '에이전트',
      q: 'AI가 혼자 일을 끝까지 할 수 있나요?',
      a: '계획하고, 만들고, 확인하고, 고치는 일을 스스로 되풀이해요. 마지막 결정은 사람이 해요.',
      todo: '「일 맡기기」를 누르고 로봇이 도는 것을 보세요. 마지막에는 허락이 필요해요.',
      use: '다 만들면 보내지 말고 먼저 나에게 보여 줘.',
      play(s) {
        const S = [
          ['계획', '무엇을 만들지 정했어요.'],
          ['만들기', '퀴즈 10개를 만들었어요.'],
          ['확인', '3번 정답이 이상해요!'],
          ['고치기', '3번을 고쳤어요.']
        ];
        s.innerHTML =
          '<div class="rg">' +
          S.map((x, i) => '<span class="r' + i + '">' + x[0] + '</span>').join('') +
          '<div class="rc2">' +
          U.bot(3) +
          '</div></div><p class="sy big" aria-live="polite">무엇이든 맡겨 주세요.</p><div class="sw3 one"><button type="button" data-s="go">일 맡기기</button></div>';
        const B = $('[data-s]', s);
        s.onclick = (e) => {
          if (!e.target.closest('[data-s]')) return;
          if (B.dataset.s === 'ok') {
            tell(s, '고마워요. 이제 보낼게요. 마지막은 언제나 사람이 정해요.');
            B.textContent = '다시 하기';
            B.dataset.s = 'go';
            return;
          }
          B.disabled = true;
          let k = 0;
          const seq = [0, 1, 2, 3, 2];
          clearInterval(s._t);
          const one = () => {
            all(s, '.rg>span').forEach((x) => x.classList.remove('on'));
            if (k >= seq.length) {
              clearInterval(s._t);
              B.disabled = false;
              B.textContent = '보내도 좋아요';
              B.dataset.s = 'ok';
              tell(s, '다 됐어요. 선생님, 보내도 될까요?');
              return;
            }
            const i = seq[k];
            $('.r' + i, s).classList.add('on');
            tell(s, k === 4 ? '이제 모두 맞아요.' : S[i][1]);
            k++;
          };
          one();
          s._t = setInterval(one, still ? 900 : 1150);
        };
      }
    },
    {
      id: 'multimodal',
      g: 2,
      t: '사진과 소리도 이해',
      en: '멀티모달',
      q: '글이 아니어도 알아듣나요?',
      a: '사진, 소리, 표도 알아들어요. 글로 바꾸거나 그림으로 만들어 주기도 해요.',
      todo: '하나를 골라 로봇에게 건네 보세요.',
      use: '이 사진 속 표를 글자로 옮겨 줘. 안 보이는 칸은 비워 둬.',
      play(s) {
        const T = {
          photo: [
            '칠판 사진',
            '<svg viewBox="0 0 120 80"><rect width="120" height="80" rx="8" fill="#2D5A48"/><path d="M18 26h60M18 42h76M18 58h40" stroke="#fff" stroke-width="5" stroke-linecap="round"/></svg>',
            '칠판 글을 옮겼어요. 「오늘의 숙제: 수학 34쪽」'
          ],
          voice: [
            '말소리',
            '<svg viewBox="0 0 120 80"><path d="M14 40v0M28 26v28M42 14v52M56 28v24M70 8v64M84 24v32M98 34v12" stroke="#7359C4" stroke-width="8" stroke-linecap="round"/></svg>',
            '말소리를 글로 적었어요. 「내일 비가 온대요.」'
          ],
          chart: [
            '그래프',
            '<svg viewBox="0 0 120 80"><path d="M14 70h96" stroke="#16233A" stroke-width="4"/><path d="M28 66V40M52 66V22M76 66V48M100 66V12" stroke="#4480C9" stroke-width="14"/></svg>',
            '네 번째 막대가 가장 높아요. 숫자는 원래 표와 꼭 맞춰 보세요.'
          ]
        };
        s.innerHTML =
          '<div class="mm">' +
          Object.keys(T)
            .map((k) => '<button type="button" data-s="' + k + '">' + T[k][1] + T[k][0] + '</button>')
            .join('') +
          '</div>' +
          talk('무엇을 보여 주실래요?', 3);
        s.onclick = (e) => {
          const b = e.target.closest('[data-s]');
          if (!b) return;
          const go = () => tell(s, T[b.dataset.s][2]);
          if (still || !b.animate) return go();
          const r = b.getBoundingClientRect(),
            t = $('.bot', s).getBoundingClientRect();
          const g = b.firstElementChild.animate(
            [
              { transform: 'none' },
              { transform: 'translate(' + (t.x - r.x) + 'px,' + (t.y - r.y) + 'px) scale(.15)', opacity: 0.2 }
            ],
            { duration: 620, easing: 'ease-in' }
          );
          g.onfinish = go;
        };
      }
    },
    {
      id: 'students',
      g: 2,
      t: '학생과 함께 쓰기',
      en: 'AI 바르게 쓰기',
      q: '학생은 AI를 어떻게 써야 하나요?',
      a: 'AI는 생각을 돕는 친구예요. 답을 그대로 베끼지 않고, 확인하고, 썼다고 밝혀요.',
      todo: '좋은 방법일까요, 조심할 방법일까요? 눌러서 나눠 보세요.',
      use: 'AI 답에서 틀린 곳을 하나 찾고, 왜 틀렸는지 써 보세요.',
      play(s) {
        const Q = [
          ['AI가 쓴 답을 그대로 내요.', 0, '그대로 내면 내 생각이 자라지 않아요.'],
          ['AI 답이 맞는지 책에서 찾아봐요.', 1, '아주 좋아요. 확인이 가장 중요한 공부예요.'],
          ['AI를 썼다고 적어요.', 1, '좋아요. 어디까지 도움받았는지 밝혀요.'],
          ['친구 얼굴 사진을 AI에 올려요.', 0, '안 돼요. 얼굴도 개인정보예요.']
        ];
        let i = 0;
        const R = () => {
          s.innerHTML =
            '<div class="qz"><small>' +
            (i + 1) +
            ' / ' +
            Q.length +
            '</small><b>' +
            Q[i][0] +
            '</b></div><div class="sw3 two"><button type="button" class="gd" data-s="1">좋은 방법</button><button type="button" class="bd2" data-s="0">조심할 방법</button></div>' +
            talk('어느 쪽일까요?', 1);
          rise($('.qz', s));
        };
        s.onclick = (e) => {
          const n = e.target.closest('[data-n]');
          if (n) {
            i = (i + 1) % Q.length;
            return R();
          }
          const b = e.target.closest('[data-s]');
          if (!b) return;
          const ok = +b.dataset.s === Q[i][1];
          tell(s, (ok ? '맞아요! ' : '다시 생각해 봐요. ') + Q[i][2]);
          if (ok) {
            $('.qz', s).className = 'qz ok';
            $('.sw3', s).innerHTML =
              '<button type="button" data-n="1">' + (i < Q.length - 1 ? '다음 문제' : '처음부터') + '</button>';
            $('.sw3', s).className = 'sw3 one';
          }
        };
        R();
      }
    },
    {
      id: 'model',
      g: 3,
      t: 'AI의 머릿속',
      en: '언어 모델',
      q: 'AI는 어떻게 말을 만드나요?',
      a: '바로 다음에 올 말을 짐작해서 하나씩 이어 붙여요. 그래서 같은 질문에도 답이 조금씩 달라요.',
      todo: '다음에 올 말을 골라 문장을 완성해 보세요. 막대가 길수록 AI가 잘 고르는 말이에요.',
      use: '다른 답도 두 개 더 보여 줘.',
      play(s) {
        const T = {
            0: [
              ['비가', 62],
              ['해가', 27],
              ['공룡이', 2]
            ],
            비가: [
              ['와서', 71],
              ['그쳐서', 24],
              ['맛있어서', 1]
            ],
            해가: [
              ['나서', 74],
              ['져서', 22],
              ['노래해서', 1]
            ],
            공룡이: [
              ['나타나서', 66],
              ['자서', 20],
              ['끓어서', 1]
            ]
          },
          E = [
            ['우산을 폈어요.', 58],
            ['밖에 나갔어요.', 30],
            ['깜짝 놀랐어요.', 12]
          ];
        let w;
        const R = () => {
          const o = w.length === 0 ? T[0] : w.length === 1 ? T[w[0]] : w.length === 2 ? E : null;
          s.innerHTML =
            '<p class="st4">오늘은 ' +
            w.map((x) => '<b>' + x + '</b>').join(' ') +
            (o ? ' <i></i>' : '') +
            '</p>' +
            (o
              ? '<div class="pb">' +
                o
                  .map(
                    (x) =>
                      '<button type="button" data-w="' +
                      x[0] +
                      '"><b>' +
                      x[0] +
                      '</b><span><i style="width:' +
                      x[1] +
                      '%"></i></span></button>'
                  )
                  .join('') +
                '</div>'
              : '<div class="sw3 one"><button type="button" data-w="">다시 만들기</button></div>') +
            talk(o ? '저는 막대가 긴 말을 더 자주 골라요.' : '한 문장이 됐어요! 저도 이렇게 한 조각씩 말해요.', 2);
          all(s, '.pb button').forEach(rise);
          if (!o) hop(s);
        };
        const go = () => {
          w = [];
          R();
        };
        s.onclick = (e) => {
          const b = e.target.closest('[data-w]');
          if (!b) return;
          if (!b.dataset.w) return go();
          w.push(b.dataset.w);
          R();
        };
        go();
      }
    },
    {
      id: 'token',
      g: 3,
      t: '글자 조각',
      en: '토큰',
      q: '토큰이 뭐예요?',
      a: 'AI가 글을 읽는 작은 조각이에요. 조각이 많을수록 배터리(사용량)를 많이 써요.',
      todo: '아무 글이나 적어 보세요. 바로 조각으로 잘라 드려요.',
      use: '세 문장으로 짧게 답해 줘.',
      play(s) {
        s.innerHTML =
          '<label class="tkl">글을 적어 보세요<input id="tkin" maxlength="40" autocomplete="off" value="오늘 급식은 김치볶음밥이에요"></label><div class="chips2" aria-live="polite"></div><p class="cnt"></p><p class="nt">이해하기 쉽게 두 글자씩 자른 그림이에요. 진짜 AI마다 자르는 방법이 달라요.</p>';
        let old = 0;
        const R = () => {
          const p = $('#tkin', s).value.match(/[가-힣]{1,2}|[A-Za-z]{1,4}|\d{1,3}|[^\s가-힣A-Za-z\d]/g) || [];
          $('.chips2', s).innerHTML = p.map((x, i) => '<span class="c' + (i % 5) + '">' + esc(x) + '</span>').join('');
          all(s, '.chips2 span')
            .slice(old)
            .forEach((x, i) => rise(x, Math.min(i, 8) * 0.6));
          old = p.length;
          $('.cnt', s).innerHTML = '조각 <b>' + p.length + '</b>개';
        };
        s.onclick = null;
        s.oninput = R;
        R();
      }
    },
    {
      id: 'context',
      g: 3,
      t: '기억하는 양',
      en: '컨텍스트',
      q: '대화가 길어지면 왜 잊어버리나요?',
      a: '한 번에 볼 수 있는 책상 크기가 정해져 있어요. 꽉 차면 앞에 한 말이 밀려나요.',
      todo: '종이를 계속 올려 보세요. 책상이 꽉 차면 무엇이 떨어질까요?',
      use: '지금까지 정한 것을 다섯 줄로 정리해 줘. 새 대화에 붙일게.',
      play(s) {
        const T = [
          '제 이름은 하늘쌤이에요',
          '중2 과학을 가르쳐요',
          '빛 단원을 해요',
          '퀴즈 10개가 필요해요',
          '3번을 고쳐 주세요',
          '글자를 키워 주세요',
          '색을 바꿔 주세요',
          '제 이름이 뭐였죠?'
        ];
        let k = 0;
        s.innerHTML =
          '<div class="dk"><div class="pp"></div></div><div class="sw3 one"><button type="button" data-s="1">종이 올리기</button></div>' +
          talk('책상이 넓어요!', 2);
        const P = $('.pp', s);
        s.onclick = (e) => {
          if (!e.target.closest('[data-s]')) return;
          if (k >= T.length) {
            k = 0;
            P.innerHTML = '';
            tell(s, '새 대화를 열었어요. 책상이 깨끗해요!');
            $('[data-s]', s).textContent = '종이 올리기';
            return;
          }
          const n = el('<span>' + T[k] + '</span>');
          P.appendChild(n);
          rise(n);
          let m = '잘 기억하고 있어요.';
          if (P.children.length > 5) {
            const f = P.firstElementChild,
              t = f.textContent;
            const rm = () => f.remove();
            if (still || !f.animate) rm();
            else
              f.animate(
                [
                  { transform: 'none', opacity: 1 },
                  { transform: 'translateY(120px) rotate(-18deg)', opacity: 0 }
                ],
                { duration: 480, easing: 'ease-in' }
              ).onfinish = rm;
            m = '「' + t + '」가 떨어졌어요.';
          }
          k++;
          if (k === T.length) {
            m = '음, 이름이 기억나지 않아요. 앞의 종이가 떨어졌거든요.';
            $('[data-s]', s).textContent = '새 대화 열기';
          }
          tell(s, m);
        };
      }
    },
    {
      id: 'training',
      g: 3,
      t: 'AI의 공부',
      en: '학습',
      q: 'AI는 언제 배우나요?',
      a: '세상에 나오기 전에 아주 많은 글을 보고 배워요. 그 뒤에 생긴 일이나 우리 학교 일은 모를 수 있어요.',
      todo: '보여 줄 그림 수를 늘려 보세요. 많이 볼수록 고양이를 잘 알아봐요.',
      use: '이건 우리 학교 규칙이야. 이 내용을 보고 답해 줘.',
      play(s) {
        const cat =
            '<svg viewBox="0 0 60 60"><path d="M12 24L15 8l13 9h6L46 8l2 16a19 19 0 1 1-36 0z" fill="#F39F8E"/><circle cx="23" cy="32" r="3" fill="#16233A"/><circle cx="37" cy="32" r="3" fill="#16233A"/><path d="M26 40q4 4 8 0" stroke="#16233A" stroke-width="2.500" fill="none" stroke-linecap="round"/></svg>',
          dog =
            '<svg viewBox="0 0 60 60"><path d="M10 14q-6 18 4 24M50 14q6 18-4 24" stroke="#8A6242" stroke-width="10" stroke-linecap="round" fill="none"/><circle cx="30" cy="32" r="20" fill="#D9A877"/><circle cx="23" cy="29" r="3" fill="#16233A"/><circle cx="37" cy="29" r="3" fill="#16233A"/><ellipse cx="30" cy="38" rx="5" ry="3.500" fill="#16233A"/></svg>';
        const V = [
          [3, 34, '귀가 있으면 다 고양이인가요?'],
          [30, 62, '고양이인 것 같아요. 자신은 없어요.'],
          [300, 88, '고양이예요! 거의 확실해요.'],
          [3000, 97, '고양이예요! 그래도 가끔은 틀려요.']
        ];
        s.innerHTML =
          '<div class="tr"><div class="tq">' +
          cat +
          '</div><div class="seen"></div></div><label class="rng">보여 준 그림 <b></b><input type="range" min="0" max="3" value="0" step="1" aria-label="보여 준 그림 수"></label><span class="mt"><i></i></span>' +
          talk('', 2) +
          '<p class="nt">숫자는 이해를 돕는 보기예요.</p>';
        const R = () => {
          const v = V[+$('input', s).value];
          $('.rng b', s).textContent = v[0].toLocaleString('ko-KR') + '장';
          $('.mt i', s).style.width = v[1] + '%';
          $('.seen', s).innerHTML = Array.from({ length: [3, 8, 16, 24][+$('input', s).value] }, (_, i) =>
            i % 3 === 1 ? dog : cat
          ).join('');
          all(s, '.seen svg').forEach((x, i) => rise(x, i * 0.25));
          tell(s, v[2]);
        };
        s.onclick = null;
        s.oninput = R;
        R();
      }
    }
  ];
  /* 카드 그림: 120×72 칸에 그린다 */
  const INK = 'stroke="#16233A" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"';
  const PIC = {
    prompt:
      '<path d="M22 14h76v34H52L38 60V48H22z" fill="#fff" ' +
      INK +
      '/><path d="M34 26h50M34 36h32" fill="none" ' +
      INK +
      '/>',
    hallucination:
      '<path d="M20 16h52v30H44L34 56V46H20z" fill="#fff" ' +
      INK +
      '/><path d="M31 31h30" ' +
      INK +
      '/><circle cx="88" cy="42" r="18" fill="#F39F8E" ' +
      INK +
      '/><path d="M81 35l14 14M95 35L81 49" ' +
      INK +
      '/>',
    privacy:
      '<rect x="30" y="30" width="60" height="34" rx="8" fill="#fff" ' +
      INK +
      '/><path d="M44 30V22a16 16 0 0 1 32 0v8" fill="none" ' +
      INK +
      '/><circle cx="60" cy="44" r="4.500" fill="#16233A"/><path d="M60 47v8" ' +
      INK +
      '/>',
    harness:
      '<path d="M46 20v-4a14 8 0 0 1 28 0v4" fill="none" ' +
      INK +
      '/><rect x="26" y="20" width="68" height="44" rx="10" fill="#fff" ' +
      INK +
      '/><path d="M26 40h26M68 40h26" ' +
      INK +
      '/><rect x="52" y="33" width="16" height="14" rx="3" fill="#F39F8E" ' +
      INK +
      '/>',
    rag:
      '<path d="M60 20Q44 10 24 14v42q20-4 36 6 16-10 36-6V14q-20-4-36 6z" fill="#fff" ' +
      INK +
      '/><path d="M60 20v42M34 27l15 3M34 38l15 3" fill="none" ' +
      INK +
      '/><path d="M71 30l16-3" stroke="#F6CF55" stroke-width="8" stroke-linecap="round"/><path d="M71 43l15-3" fill="none" ' +
      INK +
      '/>',
    agent:
      '<path d="M38 24a26 26 0 0 1 44 2M82 48a26 26 0 0 1-44-2" fill="none" ' +
      INK +
      '/><path d="M84 14l-1 13-13-2M36 58l1-13 13 2" fill="none" ' +
      INK +
      '/><circle cx="60" cy="36" r="10" fill="#fff" ' +
      INK +
      '/><path d="M56 36l3 3 6-6" fill="none" ' +
      INK +
      '/>',
    multimodal:
      '<rect x="14" y="16" width="44" height="38" rx="7" fill="#fff" ' +
      INK +
      '/><path d="M18 48l12-14 9 9 6-6 9 11" fill="none" ' +
      INK +
      '/><circle cx="45" cy="27" r="4" fill="#F6CF55"/><path d="M72 32v8M82 22v28M92 28v16M102 34v4" ' +
      INK +
      '/>',
    students:
      '<circle cx="42" cy="26" r="11" fill="#fff" ' +
      INK +
      '/><path d="M22 60q0-20 20-20t20 20" fill="#fff" ' +
      INK +
      '/><rect x="70" y="20" width="32" height="26" rx="9" fill="#F6CF55" ' +
      INK +
      '/><path d="M86 20v-7M80 32v2M92 32v2M74 60q2-10 12-10t12 10" fill="none" ' +
      INK +
      '/>',
    model:
      '<rect x="12" y="26" width="28" height="22" rx="6" fill="#fff" ' +
      INK +
      '/><rect x="46" y="26" width="28" height="22" rx="6" fill="#fff" ' +
      INK +
      '/><rect x="80" y="26" width="28" height="22" rx="6" fill="#F6CF55" stroke-dasharray="6 6" ' +
      INK +
      '/><path d="M20 37h12M54 37h12M94 33v8M90 37h8" ' +
      INK +
      '/>',
    token:
      '<rect x="12" y="24" width="96" height="24" rx="6" fill="#fff" ' +
      INK +
      '/><path d="M36 14v44M62 14v44M86 14v44" stroke-dasharray="5 6" ' +
      INK +
      '/>',
    context:
      '<path d="M14 50h92M24 50v14M96 50v14" ' +
      INK +
      '/><rect x="28" y="36" width="50" height="8" rx="2" fill="#F6CF55" ' +
      INK +
      '/><rect x="34" y="25" width="50" height="8" rx="2" fill="#fff" ' +
      INK +
      '/><rect x="30" y="14" width="50" height="8" rx="2" fill="#B5D2F1" ' +
      INK +
      '/>',
    training:
      '<path d="M60 12L18 28l42 16 42-16z" fill="#fff" ' +
      INK +
      '/><path d="M36 36v16q24 14 48 0V36M102 28v20" fill="none" ' +
      INK +
      '/>'
  };
  const GROUPS = [
    ['처음이면 이것부터', '이 네 가지만 알아도 AI를 안전하게 쓸 수 있어요.'],
    ['일을 맡길 때', '자료를 주고, 일을 시키고, 학생과 함께 쓸 때 도움이 돼요.'],
    ['속이 궁금할 때', '몰라도 쓸 수 있어요. 궁금할 때 천천히 보세요.']
  ];
  let seen = {};
  try {
    seen = JSON.parse(localStorage.getItem('noan-ai-seen')) || {};
  } catch (e) {
    seen = {};
  }
  const page = $('#page');

  /* 첫 화면: 고르기만 한다 */
  function list() {
    const done = L.filter((x) => seen[x.id]).length;
    page.innerHTML =
      '<h1>AI 알기</h1><p class="lead">궁금한 그림을 하나 눌러 보세요. 하나에 1분이면 돼요.' +
      (done ? ' <b>' + L.length + '개 가운데 ' + done + '개를 봤어요.</b>' : '') +
      '</p>' +
      GROUPS.map(
        (g, n) =>
          '<section class="grp g' +
          (n + 1) +
          '"><h2>' +
          g[0] +
          '</h2><p class="hint2">' +
          g[1] +
          '</p><ul class="cds">' +
          L.filter((x) => x.g === n + 1)
            .map(
              (x) =>
                '<li><a href="#t-' +
                x.id +
                '"><span class="pc"><svg viewBox="0 0 120 72" aria-hidden="true">' +
                PIC[x.id] +
                '</svg></span><b>' +
                x.q +
                '</b><small>' +
                x.t +
                (seen[x.id] ? '<i>봤어요</i>' : '') +
                '</small></a></li>'
            )
            .join('') +
          '</ul></section>'
      ).join('') +
      '<section class="grp"><h2>더 깊이 보고 싶다면</h2><p class="hint2">글을 쓰면 답이 나오기까지 어떤 일이 생기는지 그림으로 따라가요.</p><a class="go2" href="../how-ai-answers/index.html">답이 나오는 여섯 걸음 보기</a></section>';
    document.title = 'AI 알기 | 노안중 AI';
  }
  /* 배우는 화면: 한 번에 한 가지만 보여 준다 */
  function lesson(i) {
    const x = L[i],
      before = L[i - 1],
      after = L[i + 1];
    seen[x.id] = 1;
    try {
      localStorage.setItem('noan-ai-seen', JSON.stringify(seen));
    } catch (e) {
      /* 저장이 막혀도 괜찮다 */
    }
    page.innerHTML =
      '<article class="les g' +
      x.g +
      '"><div class="top">' +
      U.back('#list').replace('뒤로 가기', '목록으로') +
      '<p class="no">' +
      (i + 1) +
      ' / ' +
      L.length +
      '</p></div>' +
      '<span class="prg" aria-hidden="true"><i style="width:' +
      ((i + 1) / L.length) * 100 +
      '%"></i></span>' +
      '<h1 id="lh" tabindex="-1">' +
      x.q +
      '</h1><p class="todo4">' +
      x.todo +
      '</p><div class="sg4" id="stg"></div>' +
      '<section class="know"><h2>알게 된 것</h2><p>' +
      x.a +
      '</p>' +
      (NICK[x.id] ? '<p class="nm4">다른 이름: ' + NICK[x.id] + '</p>' : '') +
      '</section>' +
      '<section class="use4"><h2>AI에게 이렇게 말해 보세요</h2>' +
      U.cp(x.use) +
      (x.id === 'students'
        ? '<p class="nm4">Claude는 만 18세부터 쓸 수 있어요. <a class="mlink" href="../safe.html">학생에게 주기 전에 확인할 것</a></p>'
        : '') +
      '</section>' +
      '<details class="cv"><summary>20초 그림으로 한 번 더 보기</summary><div></div></details>' +
      '<div class="mv">' +
      (before ? '<a class="go2" href="#t-' + before.id + '">이전</a>' : '') +
      (after
        ? '<a class="go" href="#t-' + after.id + '">다음: ' + after.t + '</a>'
        : '<a class="go" href="../index.html#things-h">이제 만들어 볼까요?</a>') +
      '</div></article>';
    x.play($('#stg'));
    $('.cv').addEventListener('toggle', (e) => {
      $('.cv div').innerHTML = e.target.open
        ? '<iframe src="anim/' + x.id + '.html?autoplay=1" title="' + x.t + ' 그림" sandbox="allow-scripts"></iframe>'
        : '';
    });
    document.title = x.t + ' | AI 알기';
  }
  /* 뉴스나 책에서 만나는 이름 */
  const NICK = {
    prompt: '프롬프트',
    hallucination: '환각',
    rag: 'RAG(래그)',
    agent: '에이전트',
    multimodal: '멀티모달',
    model: '언어 모델',
    token: '토큰',
    context: '컨텍스트',
    training: '학습'
  };
  function route(first) {
    clearInterval(($('#stg') || {})._t);
    const i = L.findIndex((x) => location.hash === '#t-' + x.id || location.hash === '#' + x.id);
    if (i < 0) list();
    else lesson(i);
    if (first === true) return;
    scrollTo(0, 0);
    const h = $('h1', page);
    h.tabIndex = -1;
    h.focus({ preventScroll: true });
  }
  addEventListener('hashchange', route);
  route(true);
})();
