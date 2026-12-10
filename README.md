# KMLA 자료함

https://sunlitkoreakorea.github.io/kmla-data/

민사고 재학생용 비공식 페이지. 학생 정보와 학교 파일을 한 번 올려 두면 KMLA 도구들이 같이 쓴다.
모든 사이트가 `sunlitkoreakorea.github.io` 아래에 있어서 브라우저의 localStorage를 함께 쓰고, 서버로는 아무것도 보내지 않는다.

## 저장 이름

| 이름 | 내용 | 쓰는 곳 |
| --- | --- | --- |
| `kmla-profile/v1` | 이름, 학번, 학년, 1학년 행정반과 분반, 2/3학년 계열과 수업반, 저장 시각(`at`) | 시간표 생성기(서로 고침), 정기고사 시험표, 원점수 계산기 |
| `grad-credits/v1` | 수강신청 현황(졸업 학점 형식 + 과목교사 `t`) | 졸업 학점, 정기고사 시험표, 원점수 계산기, 예비수강신청, 시간표 생성기, GPA 계산기 |
| `kmla-syllabus/v1` | 강의계획서를 줄인 과목 목록 | 시간표 생성기 |
| `kmla-files/timetable` | 학교 시간표 .xlsx 원본(base64) | 시간표 생성기 |
| `kmla-files/sugang` | 예비수강신청 목록 .xlsx 원본(base64) | 예비수강신청(서로 고침) |

학교 시간표와 예비수강신청 목록은 사이트에 이미 들어 있어서 목록 아래 '(선택)' 칸에 두고, 들어 있는 학기를 보여 준다. 사이트에 새 학기 파일을 넣으면 `app.js` `ITEMS`의 `base`(자세한 이름)와 `baseShort`(목록에 보이는 짧은 이름)도 바꿀 것.

이름이나 모양을 바꾸면 위 사이트들도 같이 고칠 것. 파일 읽기는 `parse.js`에 모아 두었고 화면은 `app.js`. GPA 계산기는 `parse.js`를 직접 불러 쓰니 `enrollment`를 바꾸면 그쪽도 확인.

## 파일

- `index.html`, `style.css`, `app.js`: 화면
- `parse.js`: 수강신청 현황, 강의계획서 읽기와 학기, 목록 이름 규칙
- `help/enroll.js`: 수강신청 현황 파일 받는 법 도움말(3단계 그림). 자료함, 졸업 학점, GPA 계산기, 정기고사 시험표, 원점수 계산기가 불러 씀. `data-enroll-help` 버튼을 누르면 열림. 그림(`help/enroll-*.png`)은 이름, 학번, 영문 이름, 동아리 이름을 가린 캡처
- `_test/`: 시험용 개인 파일(저장소에 올리지 않음)
