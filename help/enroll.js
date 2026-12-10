// 수강신청 현황 파일 받는 법 (KMLA 사이트들이 같이 쓰는 도움말)
//
//   <script src="../kmla-data/help/enroll.js?v=1"></script>
//   <button type="button" class="kh-link" data-enroll-help="#file">파일 받는 법</button>
//   (.kh-link는 여기서 넣는 '?' 붙은 글자 버튼 모양, 사이트 글자색을 따라감)
//
// data-enroll-help 값
//   ''          마지막 단계 버튼이 '닫기'
//   '#선택자'   마지막 단계 버튼이 '파일 올리기' → 그 요소(파일 input 등)를 누름
//   'url:주소'  마지막 단계 버튼이 '올리러 가기' → 그 주소로 이동
// 스크립트로 열 때는 KmlaEnrollHelp.open('#file')
// 캡처의 이름, 학번, 영문 이름, 동아리 이름은 가려 두었다(help/enroll-*.png).
(function () {
  'use strict';
  if (window.KmlaEnrollHelp) return;

  const BASE = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, '');
  const STEPS = [
    { img: 'enroll-1.png', alt: '인트라넷 학생 메뉴', text: '인트라넷 학생 메뉴에서 <b>수강신청 이력확인</b>을 눌러요' },
    { img: 'enroll-2.png', alt: '수강신청 현황(전체) 표', text: '<b>수강신청 현황(전체)</b> 표가 열려요. 표 위쪽에 다운로드 버튼이 있어요' },
    { img: 'enroll-3.png', alt: '수강신청이력 다운로드 버튼', text: '<b>수강신청이력 다운로드(Excel Download)</b>를 누르면 <b>이름_수강신청현황_.xls</b> 파일이 받아져요. 열지 말고 그대로 올리면 끝' },
  ];

  const CSS = `
.kh-scrim{position:fixed;inset:0;z-index:9990;background:rgba(0,0,0,.42);display:flex;align-items:center;justify-content:center;padding:16px;
  --kh-bg:#fff;--kh-ink:#111;--kh-ink2:#666;--kh-ink3:#9a9a9a;--kh-line:#d4d4d4;--kh-shade:#f3f3f3;--kh-red:#d33a2c;
  font-family:"Pretendard Variable",Pretendard,-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Malgun Gothic",sans-serif}
@media (prefers-color-scheme:dark){.kh-scrim{--kh-bg:#161616;--kh-ink:#ededed;--kh-ink2:#a0a0a0;--kh-ink3:#6a6a6a;--kh-line:#333;--kh-shade:#0e0e0e;--kh-red:#ff6b5e}}
.kh-scrim[hidden]{display:none}
.kh-card{width:min(680px,100%);max-height:calc(100vh - 32px);display:flex;flex-direction:column;background:var(--kh-bg);color:var(--kh-ink);border:1px solid var(--kh-line);border-radius:8px;box-shadow:0 18px 50px rgba(0,0,0,.25);text-align:left}
.kh-head{display:flex;align-items:center;gap:8px;padding:16px 16px 10px 20px;border-bottom:1px solid var(--kh-ink)}
.kh-head h2{flex:1;margin:0;font-size:17px;font-weight:700;letter-spacing:-.02em;color:var(--kh-ink)}
.kh-x{width:32px;height:32px;border:0;background:none;color:var(--kh-ink2);font-size:22px;line-height:1;cursor:pointer;border-radius:4px}
.kh-x:hover{color:var(--kh-ink);background:var(--kh-shade)}
.kh-body{padding:14px 20px 6px;overflow:auto}
.kh-dots{display:flex;justify-content:center;gap:6px;margin:0 0 12px}
.kh-dots button{width:8px;height:8px;padding:0;border:0;border-radius:4px;background:var(--kh-line);cursor:pointer}
.kh-dots button.on{width:22px;background:var(--kh-ink)}
.kh-fig{margin:0;padding:10px;background:var(--kh-shade);border:1px solid var(--kh-line);border-radius:6px;display:flex;justify-content:center}
.kh-fig img{display:block;max-width:100%;max-height:50vh;width:auto;height:auto;border-radius:3px;background:#fff}
.kh-fig a{display:block;cursor:zoom-in}
.kh-cap{margin:14px 2px 6px;font-size:15px;line-height:1.6;word-break:keep-all;color:var(--kh-ink)}
.kh-cap b{font-weight:650;color:var(--kh-red)}
.kh-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 20px 16px}
.kh-foot span{font-size:13px;color:var(--kh-ink3);font-variant-numeric:tabular-nums}
.kh-btn{display:inline-flex;align-items:center;justify-content:center;height:38px;min-width:76px;padding:0 16px;border:1px solid var(--kh-line);border-radius:4px;background:none;color:var(--kh-ink2);font:inherit;font-size:14px;font-weight:500;cursor:pointer;text-decoration:none}
.kh-btn:hover{border-color:var(--kh-ink);color:var(--kh-ink)}
.kh-btn.pri{border-color:var(--kh-ink);background:var(--kh-ink);color:var(--kh-bg)}
.kh-btn.pri:hover{opacity:.88;color:var(--kh-bg)}
.kh-link{display:inline-flex;align-items:center;gap:6px;padding:4px 2px;border:0;background:none;color:inherit;opacity:.72;font:inherit;font-size:13px;cursor:pointer;text-decoration:underline;text-underline-offset:3px;text-decoration-thickness:1px}
.kh-link::before{content:"?";display:inline-grid;place-items:center;width:16px;height:16px;border:1px solid currentColor;border-radius:50%;font-size:11px;font-weight:700;text-decoration:none;line-height:1}
.kh-link:hover{opacity:1}
@media (max-width:620px){
  .kh-scrim{align-items:flex-end;padding:0}
  .kh-card{width:100%;max-height:92vh;max-height:92dvh;border-radius:12px 12px 0 0;border-bottom:0}
  .kh-body{padding:12px 16px 4px}.kh-head{padding:14px 12px 10px 16px}.kh-foot{padding:10px 16px calc(14px + env(safe-area-inset-bottom,0px))}
}`;

  let root = null, step = 0, target = '', back = null;

  // 여는 버튼(.kh-link)도 바로 모양이 잡히게 스타일은 먼저 넣어 둠
  const style = document.createElement('style');
  style.textContent = CSS;
  (document.head || document.documentElement).appendChild(style);

  function build() {
    root = document.createElement('div');
    root.className = 'kh-scrim';
    root.hidden = true;
    root.innerHTML = '<div class="kh-card" role="dialog" aria-modal="true" aria-labelledby="kh-title">' +
      '<div class="kh-head"><h2 id="kh-title">수강신청 현황 파일 받는 법</h2><button class="kh-x" type="button" data-kh="close" aria-label="닫기">×</button></div>' +
      '<div class="kh-body"><div class="kh-dots"></div><figure class="kh-fig"><a target="_blank" rel="noopener"><img alt=""></a></figure><p class="kh-cap"></p></div>' +
      '<div class="kh-foot"><button class="kh-btn" type="button" data-kh="prev">이전</button><span></span><button class="kh-btn pri" type="button" data-kh="next">다음</button></div></div>';
    document.body.appendChild(root);
    root.addEventListener('click', (e) => {
      if (e.target === root) { close(); return; }
      const b = e.target.closest('[data-kh]');
      if (!b) return;
      const k = b.dataset.kh;
      if (k === 'close') close();
      else if (k === 'prev') go(step - 1);
      else if (k === 'next') { if (step < STEPS.length - 1) go(step + 1); else finish(); }
      else if (k === 'dot') go(+b.dataset.i);
    });
  }

  function go(i) {
    step = Math.max(0, Math.min(STEPS.length - 1, i));
    const s = STEPS[step];
    const last = step === STEPS.length - 1;
    const src = BASE + s.img + '?v=1';
    const img = root.querySelector('img');
    img.src = src; img.alt = s.alt;
    root.querySelector('.kh-fig a').href = src;
    root.querySelector('.kh-cap').innerHTML = s.text;
    root.querySelector('.kh-foot span').textContent = (step + 1) + ' / ' + STEPS.length;
    root.querySelector('[data-kh="prev"]').style.visibility = step ? 'visible' : 'hidden';
    root.querySelector('[data-kh="next"]').textContent = !last ? '다음'
      : target.startsWith('url:') ? '올리러 가기' : target ? '파일 올리기' : '닫기';
    root.querySelector('.kh-dots').innerHTML = STEPS.map((_, j) =>
      '<button type="button" data-kh="dot" data-i="' + j + '" class="' + (j === step ? 'on' : '') + '" aria-label="' + (j + 1) + '단계"></button>').join('');
  }

  function finish() {
    const t = target;
    close();
    if (t.startsWith('url:')) { location.href = t.slice(4); return; }
    if (t) { const el = document.querySelector(t); if (el) el.click(); }
  }

  function open(t) {
    if (!root) build();
    target = typeof t === 'string' ? t : '';
    back = document.activeElement;
    // 다음 단계 그림을 미리 받아 둠
    STEPS.forEach((s) => { const im = new Image(); im.src = BASE + s.img + '?v=1'; });
    go(0);
    root.hidden = false;
    document.documentElement.style.overflow = 'hidden';
    root.querySelector('[data-kh="next"]').focus();
  }

  function close() {
    if (!root || root.hidden) return;
    root.hidden = true;
    document.documentElement.style.overflow = '';
    if (back && back.focus) back.focus();
  }

  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-enroll-help]');
    if (!b) return;
    e.preventDefault();
    e.stopPropagation();
    open(b.getAttribute('data-enroll-help') || '');
  }, true);
  document.addEventListener('keydown', (e) => {
    if (!root || root.hidden) return;
    if (e.key === 'Escape') { e.stopPropagation(); close(); }
    else if (e.key === 'ArrowRight') go(step + 1);
    else if (e.key === 'ArrowLeft') go(step - 1);
  }, true);

  window.KmlaEnrollHelp = { open, close };
})();
