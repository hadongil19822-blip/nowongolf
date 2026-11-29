# 노원구골프협회 홈페이지

빌드 과정 없는 순수 정적 사이트(HTML·CSS·JS)입니다. 서버·데이터베이스가 없어 **호스팅 비용 0원**입니다.

## 구조
```
index.html, greeting.html, about.html, officers.html, clubs.html,
rules.html, events.html, join.html, news.html, contact.html   ← 페이지 껍데기
data/site-data.js     ← 모든 내용 (담당자는 이 파일만 고침)
assets/js/common.js   ← 머리말·푸터·팝업·월례회 계산
assets/js/pages.js    ← 페이지별 화면
assets/js/auth.js     ← 가입 신청·로그인 (시험판, 서버 없음)
assets/css/style.css  ← 디자인
images/               ← 팝업, 회장 사진, 풍경 사진(AI 생성), 공유 이미지, 업체·갤러리·임원 사진 폴더
tests/test.js         ← 날짜 계산 시험 (node tests/test.js)
tests/auth.test.js    ← 가입·로그인 시험 (node tests/auth.test.js)
수정안내서.md          ← 담당자용 한 장짜리 안내서
```

## 지금 배포 상태
- 주소: https://hadongil19822-blip.github.io/nowongolf/
- 확인용 배포입니다. 모든 페이지에 `<meta name="robots" content="noindex">` 가 들어 있어 검색에 잡히지 않습니다. 정식 공개 때 각 HTML 파일에서 그 한 줄을 지우세요.
- `data/site-data.js` 의 `[임시 …]` 값과 커뮤니티 예시 글(`community.samples`)도 정식 공개 전에 정리합니다.
- 주소가 바뀌면 각 HTML 의 `og:image` 주소도 함께 바꿉니다.

## 내 컴퓨터에서 보기
```bash
python3 -m http.server 8000
```
브라우저에서 http://localhost:8000 을 엽니다. (파일을 더블클릭해 열어도 동작합니다. 지도만 안 보일 수 있습니다.)

시험용으로 주소 끝에 `?today=2026-12-29` 를 붙이면 그 날짜 기준으로 팝업·월례회가 계산됩니다.

## 무료 배포 (추천: GitHub Pages)
1. 협회 명의 GitHub 계정을 만들고 새 저장소(예: `nowongolf`)를 만듭니다. 공개(Public) 저장소여야 무료입니다.
2. 이 폴더의 파일을 모두 올립니다.
3. 저장소 **Settings → Pages → Branch: main / (root) → Save**.
4. 1~2분 뒤 `https://<계정명>.github.io/nowongolf/` 로 열립니다.
5. 이후 담당자가 웹에서 `data/site-data.js` 를 고치면 자동으로 다시 배포됩니다.

다른 무료 선택지: Cloudflare Pages, Netlify (같은 저장소를 연결하면 됨).

### 비용
- 호스팅: 0원
- 도메인(선택): `nowongolf.kr` 같은 주소를 쓰려면 도메인 비용만 연 1~2만 원 정도 듭니다. Pages 설정의 **Custom domain** 에 넣으면 무료 HTTPS까지 됩니다.
- 글꼴(Pretendard)·지도(구글 지도 퍼가기)는 무료이며 키가 필요 없습니다.

## 디자인 메모 (다른 협회 사이트로 재사용할 때)
- **톤:** 흰 바탕, 검은 글자, 가는 회색 선. 초록은 '다음 월례회' 표시에만 씁니다.
- **글꼴:** 제목·인용·장소와 사람 이름·큰 숫자는 명조(마루 부리), 버튼·메뉴·본문·라벨은 고딕(Pretendard)입니다. 둘 다 눈누 등록 상업 무료 서체입니다. 명조를 쓰는 곳은 `assets/css/style.css` 맨 아래 '명조를 쓰는 곳' 묶음에서 한 번에 고칩니다.
- **글자 크기:** 13(보조) · 15(본문) · 17 · 22 · 26 · 44(메인 제목, 휴대폰 32). 특정 연령대를 전제로 글자를 키우지 않습니다.
- **사진:** `images/` 의 풍경 사진 8장은 Codex(이미지 생성)로 만든 그림입니다. 실제 장소·행사 사진이 아니니 실제 기록처럼 쓰지 마세요. 메인 첫 화면(hero), 대회 구역(flag), 가입 구역(ball)과 하위 페이지 머리(aerial, bag, path, putt, scorecard)에 씁니다. `data/site-data.js` 의 `images` 에서 바꿉니다.
- **팝업:** 회장 사진과 인사말 첫 문단, 버튼으로 된 작은 창입니다. 협회 포스터(`images/greeting-popup.webp`)는 화면에 쓰지 않습니다.
- **움직임:** 첫 화면 글이 살짝 올라오며 나타나고, 사진이 천천히 자리를 잡습니다. 기기에서 '동작 줄이기'를 켜면 꺼집니다.
- **다른 협회로 바꾸기:** `data/site-data.js` 의 이름·문구·임원·대회·사진만 바꾸면 됩니다.

## 가입 신청·로그인 (시험판)
- 이 사이트가 네이버 밴드를 대신합니다. 가입 신청은 `join.html#apply`, 로그인은 `login.html`.
- 지금은 **서버 없는 시험판**입니다. 아이디·비밀번호는 방문자 브라우저(localStorage)에만 저장되고, 비밀번호는 salt를 섞은 SHA-256 해시로만 남습니다. 다른 기기에서는 로그인되지 않고, 운영진이 신청 목록을 볼 수도 없습니다.
- 실제 운영으로 바꿀 때는 `assets/js/auth.js` 의 `store` 부분만 서버(Supabase, Firebase 등) 호출로 교체하면 됩니다. 화면 코드는 `signup / login / logout / current` 네 함수만 씁니다. 실제 회원 정보를 모으기 시작하면 개인정보 처리 안내를 붙여야 합니다(기획서 9장).
- `site-data.js` 의 `join.protoNotice` 문장은 실제 서버를 붙이면 지우세요.

## 커뮤니티 (시험판)
- `community.html` + `assets/js/community.js`. 로그인한 회원이 글·사진·영상을 올리고, 좋아요와 댓글을 남깁니다. 가입하면 '○○님이 가입했습니다' 알림 글이 자동으로 올라오고, 새 글이 있으면 메뉴의 '커뮤니티' 옆에 빨간 점이 뜹니다.
- **압축:** 사진은 올리기 전에 긴 변 1600px WebP로 줄입니다(WebP 저장을 못 하는 브라우저는 JPEG). 영상은 브라우저에서 720p로 다시 인코딩합니다(3분 이하, 영상 길이만큼 시간이 걸림). 압축을 지원하지 않는 브라우저에서는 60MB 이하 원본을 그대로 올립니다.
- **한계:** 서버가 없어 글과 파일이 올린 사람의 브라우저(IndexedDB)에만 저장됩니다. 다른 회원에게는 보이지 않습니다. 실제 운영 때는 `community.js` 의 `store` 부분을 서버 호출로 바꿔야 합니다.
- 시험: `node tests/community.test.js` (계산 함수), `tests/e2e-community.html` (브라우저에서 열면 올리기·압축·좋아요·댓글을 차례로 확인. 그 브라우저의 시험판 데이터가 지워지니 주의).
- **보기 방식:** 기본은 사진 격자(3칸)이고, '피드'로 바꾸면 글이 한 줄씩 보입니다. 격자의 칸을 누르면 글 상세 창이 열려 사진을 넘겨 보고 좋아요·댓글을 남길 수 있습니다.
- **프로필:** `profile.html?id=아이디`. 프로필 사진(가운데를 잘라 400×400 WebP로 저장), 소개, 글 수와 받은 좋아요·댓글, 그 회원의 글 격자가 나옵니다. 글쓴이 이름을 누르면 프로필로 갑니다.
- **예시 글:** `data/site-data.js` 의 `community.samples` 가 true 면 처음 한 번 예시 글 8개와 가입 알림 2개를 채웁니다('예시' 표시). 커뮤니티 화면의 '예시 글 지우기'로 지울 수 있고, 실제 운영 전에는 false 로 바꾸세요.
