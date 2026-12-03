// 파일 읽기 (화면과 분리해서 node 테스트로도 돌린다)
// 저장 이름은 다른 KMLA 사이트가 이미 읽는 것과 같게 맞춘다. 바꾸면 그 사이트들도 같이 고칠 것.
(function (root) {
  'use strict';

  const KEYS = {
    profile: 'kmla-profile/v1',        // 학생 정보 (시간표 생성기, 정기고사 시험표, 원점수 계산기)
    grad: 'grad-credits/v1',           // 수강신청 현황 (졸업 학점 형식 그대로 + 과목교사 t)
    syllabus: 'kmla-syllabus/v1',      // 강의계획서 (시간표 생성기의 parseSyllabusHTML 결과와 같은 모양)
    timetable: 'kmla-files/timetable', // 학교 시간표 원본 파일(base64), 시간표 생성기가 직접 읽음
    sugang: 'kmla-files/sugang',       // 예비수강신청 목록 원본 파일(base64), 예비수강신청이 직접 읽음
  };

  const clean = (v) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim();

  // 교과구분 → 졸업 요건 교과군 (졸업 학점 사이트의 groupOf와 같게)
  function groupOf(cat, en) {
    const c = String(cat || '').replace(/\s/g, '');
    if (['국어', '수학', '영어', '사회', '과학', '체육', '예술'].includes(c)) return c;
    if (/역사|도덕|윤리/.test(c)) return '사회';
    if (/음악|미술/.test(c)) return '예술';
    if (/정보|기술|가정|외국어|한문|교양/.test(c)) return '기타';
    if (/겨울/.test(c)) return null;
    if (/^CA$/i.test(String(en || '').trim()) || /운동|학술|봉사|예능|동아리|창체|자율/.test(c)) return 'CA';
    return '?';
  }

  // 수강신청 현황 표(2차원 배열) → { student, sid, rows }. 졸업 학점 사이트의 fromGrid에 과목교사(t)만 더함
  function enrollment(grid) {
    const hi = grid.findIndex((r) => r.map(clean).includes('과목명') && r.map(clean).includes('단위'));
    if (hi < 0) throw new Error('수강신청 현황 표를 찾지 못했어요');
    const head = grid[hi].map(clean);
    const col = (name) => head.indexOf(name);
    const C = {
      y: col('수강년도'), s: col('수강학기'), g: col('신청학년'), b: col('모듈'), cat: col('교과구분'),
      n: col('과목명'), en: col('과목명(en)'), c: col('단위'), t: col('과목교사'), name: col('학생명'), id: col('학번'),
    };
    for (const k of ['y', 's', 'g', 'cat', 'n', 'c']) if (C[k] < 0) throw new Error('수강신청 현황 파일이 아닌 것 같아요');
    let student = '';
    let sid = '';
    const rows = [];
    const seen = new Set();
    for (const raw of grid.slice(hi + 1)) {
      const r = raw.map(clean);
      if (!r[C.n]) continue;
      if (!student && C.name >= 0 && r[C.name]) { student = r[C.name]; sid = C.id >= 0 ? r[C.id] : ''; }
      const row = {
        y: +r[C.y], s: +r[C.s], g: +r[C.g], b: C.b >= 0 ? r[C.b] : '', cat: r[C.cat], n: r[C.n],
        c: parseFloat(r[C.c]) || 0, grp: groupOf(r[C.cat], C.en >= 0 ? r[C.en] : ''),
      };
      if (C.t >= 0 && r[C.t]) row.t = r[C.t];
      const k = [row.y, row.s, row.b, row.n].join('|');
      if (seen.has(k)) continue;
      seen.add(k);
      rows.push(row);
    }
    if (!rows.length) throw new Error('과목이 한 줄도 없어요');
    return { student, sid, rows };
  }

  // 가장 최근 학기(겨울학기 빼고)와 그 학기 과목(CA 빼고), 그때 학년
  function latestTerm(rows) {
    const own = (rows || []).filter((r) => r.s === 1 || r.s === 2);
    if (!own.length) return null;
    const top = own.reduce((a, r) => (r.y * 10 + r.s > a.y * 10 + a.s ? r : a));
    const list = own.filter((r) => r.y === top.y && r.s === top.s);
    const gs = list.map((r) => r.g);
    const g = gs.sort((a, b) => gs.filter((x) => x === b).length - gs.filter((x) => x === a).length)[0];
    return { y: top.y, s: top.s, g, courses: list.filter((r) => r.grp && r.grp !== 'CA') };
  }

  // 강의계획서 표의 행들(td 글자 배열) → 과목 목록. 시간표 생성기의 parseSyllabusHTML과 같은 열 위치
  function syllabus(trs) {
    const out = [];
    trs.slice(3).forEach((tds) => {
      if (tds.length < 15) return;
      const subjectKor = tds[4];
      const module = tds[12];
      if (!subjectKor || !module) return;
      const credit = Number(tds[11]);
      out.push({
        grade: tds[2], track: tds[3], subjectKor, subjectEng: tds[5], dept: tds[9],
        credit: Number.isFinite(credit) ? credit : null, module, capacity: tds[13], teacher: tds[14],
      });
    });
    return out;
  }

  // 파일 이름이나 제목에서 "2026-2" 같은 학기
  function termOf(s) {
    const t = String(s || '');
    const m = t.match(/(20\d\d)\s*학년도\s*([12])\s*학기/) || t.match(/(20\d\d)\s*[-_.]\s*([12])(?!\d)/);
    return m ? `${m[1]}-${m[2]}` : '';
  }

  // 예비수강신청 목록 파일 이름 → "1차 11/30 수정" (예비수강신청 사이트의 labelFromName과 같은 규칙)
  function sugangLabel(name) {
    const s = String(name || '').replace(/\.xlsx$/i, '').replace(/\+/g, ' ');
    const round = (s.match(/(\d)\s*차/) || [])[1];
    const md = s.match(/(?:^|[^\d])(1[0-2]|0?[1-9])([0-3]\d)(?=\D|$)/);
    const fix = /수정/.test(s);
    const parts = [round ? `${round}차` : '올린 목록'];
    if (md) parts.push(`${+md[1]}/${+md[2]}`);
    if (fix) parts.push('수정');
    if (round && !md && !fix) parts.push('목록');
    return parts.join(' ');
  }

  // 수업반 범위 (시간표 생성기의 trackClassRange와 같게)
  function classRange(grade, track) {
    const max = track === 'domestic' ? (grade === 2 ? 5 : 7) : 3;
    return Array.from({ length: max }, (_, i) => i + 1);
  }

  function profileText(p) {
    if (!p || !p.grade) return '';
    if (p.grade === 1) return `1학년${p.admin ? ` ${p.admin}반` : ''}${p.letter ? ` ${p.letter}반` : ''}`;
    const tr = p.track === 'domestic' ? '국내' : p.track === 'international' ? '국제' : '';
    return `${p.grade}학년${tr ? ` ${tr}` : ''}${p.trackClass ? ` ${p.trackClass}반` : ''}`;
  }

  const api = { KEYS, groupOf, enrollment, latestTerm, syllabus, termOf, sugangLabel, classRange, profileText };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Parse = api;
})(typeof window !== 'undefined' ? window : globalThis);
