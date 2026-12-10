(function () {
  'use strict';

  const P = window.Parse;
  const K = P.KEYS;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const WIDE = window.matchMedia('(min-width: 820px)');
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* 무시 */ } },
  };

  const SITES = {
    grad: { n: '졸업 학점', u: '../grad-credits/' },
    exam: { n: '정기고사 시험표', u: '../exam-timetable/' },
    calc: { n: '원점수 계산기', u: '../final-score-calc/' },
    sugang: { n: '예비수강신청', u: '../sugang-2027-1/' },
    tt: { n: '시간표 생성기', u: '../kmla-timetable/' },
    gpa: { n: 'GPA 계산기', u: '../gpa-calc/' },
  };

  const ITEMS = [
    { id: 'profile', name: '학생 정보',
      use: [['tt', '내 반(학년, 행정반, 수업반)'], ['exam', '학년, 1학년 행정반 고사장'], ['calc', '시험 날짜를 찾을 학년']] },
    { id: 'grad', name: '수강신청 현황', ext: '.xls', accept: '.xls,.xlsx,.htm,.html', key: K.grad,
      how: ['인트라넷 학생 메뉴에서 수강신청 이력확인', '표 위쪽 수강신청이력 다운로드(Excel Download)', '받은 이름_수강신청현황_.xls를 그대로 올리기'],
      use: [['grad', '이수 학점 계산'], ['exam', '내 과목 시험'], ['calc', '내 수업 목록'], ['sugang', '남은 졸업 요건'], ['tt', '시간표 자동으로 채우기'], ['gpa', '과목별 등급으로 GPA']] },
    { id: 'syllabus', name: '강의계획서', ext: '.xls', accept: '.xls,.xlsx,.htm,.html', key: K.syllabus,
      opt: true, note: '안 올려도 시간표는 만들어져요. 올리면 단위수로 공강을 계산하고 선생님을 찾아요',
      how: ['인트라넷 학생 메뉴에서 강의계획서 / Course Description', '연도와 학기를 고르고 Submit', '목록 왼쪽 아래 엑셀추출'],
      use: [['tt', '단위수로 공강 계산, 선생님 찾기']] },
    { id: 'timetable', name: '학교 시간표', ext: '.xlsx', accept: '.xlsx,.xls', key: K.timetable,
      opt: true, base: '2026-2 학생 배포용 시간표', baseShort: '2026-2',
      how: ['학교에서 배포한 학생용 시간표 엑셀 (예: 2026-2 시간표_학생 배포용.xlsx)', '학기가 바뀌어 새 파일이 나올 때만 올리면 돼요'],
      use: [['tt', '요일별 모듈표, 선생님별 수업 시간']] },
    { id: 'sugang', name: '예비수강신청 목록', ext: '.xlsx', accept: '.xlsx', key: K.sugang,
      opt: true, base: '2027-1 예비수강신청 최종 목록 (12/4 수정)', baseShort: '2027-1 최종',
      how: ['학교에서 받은 2027-1 예비수강신청 목록 엑셀', '학교가 새 목록을 낼 때만 올리면 돼요'],
      use: [['sugang', '블록별 과목 목록']] },
  ];
  const byId = Object.fromEntries(ITEMS.map((it) => [it.id, it]));

  // ── 학생 정보 ──
  const BLANK = { name: '', sid: '', grade: 0, admin: 0, letter: '', track: '', trackClass: 0, at: null };
  const profile = () => Object.assign({}, BLANK, store.get(K.profile) || {});
  function saveProfile(p) {
    p.at = new Date().toISOString();
    if (p.grade && p.track && p.trackClass && !P.classRange(p.grade, p.track).includes(p.trackClass)) p.trackClass = 0;
    store.set(K.profile, p);
  }

  // ── 상태 글자 ──
  const day = (iso) => { const d = new Date(iso); return isNaN(d) ? '' : `${d.getMonth() + 1}/${d.getDate()}`; };
  function status(id) {
    if (id === 'profile') {
      const p = profile();
      const t = [p.name, P.profileText(p)].filter(Boolean).join(', ');
      return t ? { ok: true, t } : { ok: false, t: '안 정함' };
    }
    const d = store.get(byId[id].key);
    if (id === 'grad') {
      const lt = d && Array.isArray(d.rows) ? P.latestTerm(d.rows) : null;
      return lt ? { ok: true, t: `${lt.y}-${lt.s} ${lt.courses.length}과목` } : { ok: false, t: '안 올림' };
    }
    if (id === 'syllabus') return d && d.records ? { ok: true, t: `${d.term ? d.term + ' ' : ''}${d.records.length}개` } : { ok: false, t: '안 올림' };
    // 사이트에 이미 들어 있는 자료: 안 올려도 그 학기 것을 씀
    if (id === 'timetable') return d && d.b64 ? { ok: true, t: d.term || day(d.at) + ' 올림' } : { ok: false, t: byId.timetable.baseShort + ' 들어 있음' };
    if (id === 'sugang') return d && d.b64 ? { ok: true, t: d.label } : { ok: false, t: byId.sugang.baseShort + ' 들어 있음' };
    return { ok: false, t: '' };
  }

  // ── 왼쪽 목록 ──
  let sel = null;
  function rowHTML(it) {
    const s = status(it.id);
    const use = it.use.map(([k]) => SITES[k].n).filter((v, i, a) => a.indexOf(v) === i).join(', ');
    return `<li><button type="button" class="row-btn${sel === it.id ? ' on' : ''}" data-id="${it.id}">
      <span class="r-main"><span class="r-top"><span class="r-name">${esc(it.name)}</span><span class="st${s.ok ? ' ok' : ''}">${esc(s.t)}</span></span>
      <span class="r-use">${esc(use)}</span></span><span class="chev" aria-hidden="true">›</span></button></li>`;
  }
  function renderList() {
    $('who').innerHTML = rowHTML(byId.profile);
    $('files').innerHTML = ITEMS.filter((it) => it.id !== 'profile' && !it.opt).map(rowHTML).join('');
    $('extra').innerHTML = ITEMS.filter((it) => it.opt).map(rowHTML).join('');
  }

  // ── 오른쪽 ──
  const usesHTML = (it) => `<h3>쓰는 곳</h3><ul class="uses">${it.use.map(([k, what]) =>
    `<li><a href="${SITES[k].u}"><b>${esc(SITES[k].n)}</b><span>${esc(what)}</span><i aria-hidden="true">›</i></a></li>`).join('')}</ul>`;

  function chips(name, items, cur) {
    return `<div class="chips" role="group">${items.map(([v, label]) =>
      `<button type="button" data-f="${name}" data-v="${esc(v)}" aria-pressed="${String(v) === String(cur)}">${esc(label)}</button>`).join('')}</div>`;
  }

  function profileHTML() {
    const p = profile();
    const range = (n) => Array.from({ length: n }, (_, i) => i + 1);
    let rows = `
      <div class="row"><span class="k">이름</span><span class="v"><input class="txt" id="pName" value="${esc(p.name)}" placeholder="이름" autocomplete="off"></span></div>
      <div class="row"><span class="k">학번</span><span class="v"><input class="txt" id="pSid" value="${esc(p.sid)}" placeholder="학번" inputmode="numeric" autocomplete="off"></span></div>
      <div class="row"><span class="k">학년</span><span class="v">${chips('grade', [[1, '1학년'], [2, '2학년'], [3, '3학년']], p.grade)}</span></div>`;
    if (p.grade === 1) {
      rows += `<div class="row"><span class="k">행정반</span><span class="v">${chips('admin', range(10).map((n) => [n, `${n}반`]), p.admin)}</span></div>
        <div class="row"><span class="k">수업반</span><span class="v">${chips('letter', 'ABCDEFGH'.split('').map((l) => [l, l]), p.letter)}</span></div>`;
    } else if (p.grade) {
      rows += `<div class="row"><span class="k">계열</span><span class="v">${chips('track', [['domestic', '국내'], ['international', '국제']], p.track)}</span></div>`;
      if (p.track) rows += `<div class="row"><span class="k">수업반</span><span class="v">${chips('trackClass', P.classRange(p.grade, p.track).map((n) => [n, `${n}반`]), p.trackClass)}</span></div>`;
    }
    return `<div class="rows">${rows}</div>`;
  }

  function fileHTML(it) {
    const d = store.get(it.key);
    const has = d && (d.rows || d.records || d.b64);
    let box;
    if (has) {
      const facts = [];
      if (it.id === 'grad') {
        const lt = P.latestTerm(d.rows);
        if (lt) facts.push(['이번 학기', `${lt.y}-${lt.s}, ${lt.g}학년 ${lt.courses.length}과목`]);
        facts.push(['전체', `${d.rows.length}과목`]);
        if (d.student) facts.push(['학생', `${d.student} ${d.sid || ''}`]);
      } else if (it.id === 'syllabus') {
        if (d.term) facts.push(['학기', d.term]);
        facts.push(['과목', `${d.records.length}개`]);
      } else if (it.id === 'timetable') {
        if (d.term) facts.push(['학기', d.term]);
        if (d.sheets) facts.push(['시트', `${d.sheets}개`]);
      } else if (it.id === 'sugang') {
        facts.push(['목록', d.label]);
      }
      box = `<div class="got"><div class="f-name">${esc(d.file || d.name)}</div><div class="f-meta">${esc(day(d.loadedAt || d.at))} 올림</div>
        <ul class="facts">${facts.map(([k, v]) => `<li><span>${esc(k)}</span>${esc(v)}</li>`).join('')}</ul>
        <div class="acts"><button type="button" class="btn" data-pick>다시 올리기</button><button type="button" class="btn ghost" data-del>지우기</button></div></div>`;
    } else {
      box = (it.base ? `<div class="base">사이트에 들어 있는 것 <b>${esc(it.base)}</b></div>` : it.note ? `<div class="base">${esc(it.note)}</div>` : '')
        + `<button type="button" class="drop" data-pick><b>파일 고르기</b><span>또는 끌어다 놓기 (${esc(it.ext)})</span></button>`;
    }
    return box + `<h3>받는 곳${it.id === 'grad' ? '<button type="button" class="kh-link" data-enroll-help="[data-pick]">그림으로 보기</button>' : ''}</h3><ol class="how">${it.how.map((h) => `<li>${esc(h)}</li>`).join('')}</ol>`;
  }

  function renderDetail() {
    const it = sel && byId[sel];
    if (!it) { $('detail').innerHTML = ''; return; }
    const sub = it.id === 'profile' ? '한 번 정해 두면 다른 KMLA 도구가 기본값으로 써요' : `${it.ext} 파일, 이 브라우저 안에만 저장`;
    $('detail').innerHTML = `<button type="button" class="back" id="back">← 목록</button>
      <div class="d-head"><h2>${esc(it.name)}</h2><p class="d-sub">${esc(sub)}</p></div>
      ${it.id === 'profile' ? profileHTML() : fileHTML(it)}${usesHTML(it)}`;
  }

  function render() { renderList(); renderDetail(); }

  function select(id, push = true) {
    sel = byId[id] ? id : null;
    render();
    if (sel) history.replaceState(history.state, '', '#' + sel);
    if (!WIDE.matches && sel) {
      document.body.classList.add('show-detail');
      if (push) history.pushState({ d: 1 }, '', '#' + sel);
      window.scrollTo(0, 0);
    }
  }
  function goBack() {
    if (history.state && history.state.d) history.back();
    else { document.body.classList.remove('show-detail'); }
  }

  // ── 알림 ──
  let toastT = 0;
  function toast(msg, bad) {
    const el = $('toast');
    el.textContent = msg;
    el.className = 'toast' + (bad ? ' bad' : '');
    el.hidden = false;
    clearTimeout(toastT);
    toastT = setTimeout(() => { el.hidden = true; }, bad ? 4200 : 3000);
  }

  // ── 파일 읽기 ──
  function decode(buf) {
    const head = new TextDecoder('latin1').decode(buf.slice(0, 3000)).toLowerCase();
    const enc = /charset\s*=\s*["']?(euc-kr|ks_c_5601|cp949|x-windows-949)/.test(head) ? 'euc-kr' : 'utf-8';
    let text = new TextDecoder(enc).decode(buf);
    if (enc === 'utf-8' && (text.match(/�/g) || []).length > 5) text = new TextDecoder('euc-kr').decode(buf);
    return text;
  }
  let xlsxLib = null;
  function loadXLSX() {
    if (window.XLSX) return Promise.resolve(window.XLSX);
    if (!xlsxLib) {
      xlsxLib = new Promise((ok, no) => {
        const s = document.createElement('script');
        s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
        s.onload = () => ok(window.XLSX);
        s.onerror = () => { xlsxLib = null; no(new Error('엑셀 읽기 도구를 못 불러왔어요 (인터넷 연결 확인)')); };
        document.head.appendChild(s);
      });
    }
    return xlsxLib;
  }
  const isZip = (b) => b[0] === 0x50 && b[1] === 0x4B;
  const isOle = (b) => b[0] === 0xD0 && b[1] === 0xCF && b[2] === 0x11;
  function toB64(buf) {
    let s = '';
    for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
    return btoa(s);
  }
  // 학교 시스템의 .xls는 사실 HTML 표. 바깥 레이아웃 표가 안쪽 행까지 세지 않게 직계 행만 센다
  function htmlTables(buf) {
    const doc = new DOMParser().parseFromString(decode(buf), 'text/html');
    const tables = [...doc.querySelectorAll('table')].map((t) =>
      [...t.querySelectorAll(':scope > tr, :scope > tbody > tr')].map((tr) => [...tr.children].map((td) => td.textContent.trim())));
    return { title: doc.title || '', tables, all: [...doc.querySelectorAll('tr')].map((tr) => [...tr.children].map((td) => td.textContent)) };
  }

  // 무슨 파일인지 알아내서 읽는다. want가 있으면 그 종류여야 함
  async function read(file, want) {
    const buf = new Uint8Array(await file.arrayBuffer());
    const now = new Date().toISOString();
    if (isZip(buf) || isOle(buf)) {
      const X = await loadXLSX();
      const wb = X.read(buf, { type: 'array' });
      const names = wb.SheetNames;
      if (names.some((n) => /모듈표/.test(n))) {
        return { id: 'timetable', data: { file: file.name, at: now, term: P.termOf(file.name), sheets: names.length, b64: toB64(buf) } };
      }
      if (names.some((n) => /예비수강신청/.test(n)) || /예비수강신청/.test(file.name)) {
        return { id: 'sugang', data: { name: file.name, label: P.sugangLabel(file.name), at: now, b64: toB64(buf) } };
      }
      const grid = X.utils.sheet_to_json(wb.Sheets[names[0]], { header: 1, raw: false, defval: '' });
      try { return gradResult(P.enrollment(grid), file, now); } catch (e) { /* 아래에서 */ }
      throw new Error(want ? `${byId[want].name} 파일이 아닌 것 같아요` : '어떤 파일인지 모르겠어요');
    }
    const h = htmlTables(buf);
    try { return gradResult(P.enrollment(h.all), file, now); } catch (e) { /* 강의계획서인지 본다 */ }
    const best = h.tables.reduce((a, t) => (t.length > a.length ? t : a), []);
    const records = P.syllabus(best);
    if (records.length) return { id: 'syllabus', data: { file: file.name, at: now, term: P.termOf(h.title) || P.termOf(file.name), records } };
    throw new Error(want ? `${byId[want].name} 파일이 아닌 것 같아요` : '어떤 파일인지 모르겠어요');
  }
  function gradResult(t, file, now) {
    return { id: 'grad', data: { file: file.name, loadedAt: now, student: t.student, sid: t.sid, rows: t.rows } };
  }

  async function take(file, want) {
    if (!file) return;
    try {
      const r = await read(file, want);
      if (want && r.id !== want) throw new Error(`${byId[r.id].name} 파일이에요. ${byId[want].name} 파일을 올려 주세요`);
      if (!store.set(byId[r.id].key, r.data)) throw new Error('브라우저 저장 공간이 모자라요');
      let msg = `${byId[r.id].name}: ${status(r.id).t}`;
      if (r.id === 'grad') {
        // 학생 정보가 비어 있으면 파일에서 채운다 (이미 정한 값은 그대로)
        const p = profile();
        const lt = P.latestTerm(r.data.rows);
        let filled = false;
        if (!p.name && r.data.student) { p.name = r.data.student; filled = true; }
        if (!p.sid && r.data.sid) { p.sid = r.data.sid; filled = true; }
        if (!p.grade && lt && lt.g) { p.grade = lt.g; filled = true; }
        if (filled) { saveProfile(p); msg += ', 학생 정보도 채웠어요'; }
      }
      toast(msg);
      select(r.id, sel !== r.id);
    } catch (e) {
      toast(e.message || '파일을 읽지 못했어요', true);
    }
  }

  // ── 이벤트 ──
  let pickFor = null;
  function pick(id) {
    pickFor = id;
    const f = $('file');
    f.accept = byId[id].accept;
    f.value = '';
    f.click();
  }
  $('file').addEventListener('change', (e) => take(e.target.files[0], pickFor));

  const arm = (btn, label, done) => {
    if (!btn.classList.contains('arm')) {
      btn.classList.add('arm');
      const old = btn.textContent;
      btn.textContent = label;
      setTimeout(() => { if (btn.isConnected) { btn.classList.remove('arm'); btn.textContent = old; } }, 2500);
      return;
    }
    done();
  };

  document.querySelector('.side').addEventListener('click', (e) => {
    const b = e.target.closest('[data-id]');
    if (b) select(b.dataset.id);
  });

  $('detail').addEventListener('click', (e) => {
    if (e.target.closest('#back')) return goBack();
    if (e.target.closest('[data-pick]')) return pick(sel);
    const del = e.target.closest('[data-del]');
    if (del) return arm(del, '한 번 더 누르면 지워요', () => { store.del(byId[sel].key); toast(`${byId[sel].name}을 지웠어요`); render(); });
    const c = e.target.closest('[data-f]');
    if (c) {
      const p = profile();
      const f = c.dataset.f;
      const v = c.dataset.v;
      p[f] = ['grade', 'admin', 'trackClass'].includes(f) ? Number(v) : v;
      if (f === 'grade' && p.grade !== 1 && !p.track) p.track = '';
      saveProfile(p);
      render();
    }
  });
  $('detail').addEventListener('input', (e) => {
    if (e.target.id !== 'pName' && e.target.id !== 'pSid') return;
    const p = profile();
    p[e.target.id === 'pName' ? 'name' : 'sid'] = e.target.value.trim();
    saveProfile(p);
    renderList();
  });

  $('wipe').addEventListener('click', (e) => arm(e.currentTarget, '한 번 더 누르면 모두 지워요', () => {
    // 자료함과 각 KMLA 도구가 이 브라우저에 저장한 개인 자료
    [K.profile, K.grad, K.syllabus, K.timetable, K.sugang, 'timetable_app_state_v1', 'exam-timetable/v1', 'final-exam-2026-2/v1',
      'final-score-calc:v1', 'sugang-2027-1/v1', 'sugang-2027-1/upload', 'sugang-2027-1/export'].forEach(store.del);
    toast('이 브라우저의 KMLA 자료를 모두 지웠어요');
    e.currentTarget.classList.remove('arm');
    e.currentTarget.textContent = '이 브라우저의 KMLA 자료 모두 지우기';
    render();
  }));

  // 아무 데나 끌어다 놓으면 종류를 알아서 찾는다 (상세 화면이 파일이면 그 종류로)
  let depth = 0;
  const isFileDrag = (e) => [...((e.dataTransfer && e.dataTransfer.types) || [])].includes('Files');
  window.addEventListener('dragenter', (e) => { if (!isFileDrag(e)) return; e.preventDefault(); depth++; $('overlay').hidden = false; document.body.classList.add('dragging'); });
  window.addEventListener('dragover', (e) => { if (isFileDrag(e)) e.preventDefault(); });
  window.addEventListener('dragleave', (e) => { if (!isFileDrag(e)) return; if (--depth <= 0) { depth = 0; $('overlay').hidden = true; document.body.classList.remove('dragging'); } });
  window.addEventListener('drop', (e) => {
    if (!isFileDrag(e)) return;
    e.preventDefault();
    depth = 0;
    $('overlay').hidden = true;
    document.body.classList.remove('dragging');
    take(e.dataTransfer.files[0], null);
  });

  window.addEventListener('popstate', () => { if (!WIDE.matches) document.body.classList.remove('show-detail'); });
  window.addEventListener('storage', () => render());
  WIDE.addEventListener('change', () => { if (WIDE.matches) { document.body.classList.remove('show-detail'); if (!sel) select('profile', false); } });

  // 다른 도구에서 ../kmla-data/#syllabus 처럼 들어오면 그 항목을 연다
  const first = location.hash.slice(1);
  if (byId[first]) select(first, false);
  else if (WIDE.matches) select('profile', false);
  else render();
})();
