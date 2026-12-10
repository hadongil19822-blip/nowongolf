# 노원구골프협회 홈페이지

빌드 과정 없는 순수 정적 사이트(HTML·CSS·JS)입니다. 서버·데이터베이스가 없어 **호스팅 비용 0원**입니다.

## 구조
```
index.html, greeting.html, about.html, officers.html,
rules.html, events.html, clubs-status.html, news.html, activities.html,
notice.html, contact.html   ← 페이지 껍데기
data/site-data.js     ← 모든 내용 (담당자는 이 파일만 고침)
assets/js/common.js   ← 머리말·푸터·팝업·월례회 계산
assets/js/pages.js    ← 페이지별 화면
assets/css/style.css  ← 디자인
images/               ← 팝업, 회장 사진, 풍경 사진(AI 생성), 공유 이미지, 업체·갤러리·임원 사진 폴더
tests/test.js         ← 날짜·클럽 현황 계산 시험 (node tests/test.js)
수정안내서.md          ← 담당자용 한 장짜리 안내서
```

## 지금 배포 상태
- 주소: https://nowongolf.or.kr/
- 검색 공개 (2026-12-11, 8차 요청): 본 페이지의 noindex 를 뺐고, 네이버·구글 소유 확인 태그(index.html), `robots.txt`, `sitemap.xml`, 페이지별 canonical·og:url 을 넣었습니다. 옛 주소로 넘기는 빈 페이지(clubs·contact·join·login·community·profile)에만 noindex 가 남아 있습니다.
- 각 HTML 원본에 메뉴 링크와 제목·소개 한 줄(`seo-static`)이 들어 있습니다. 자바스크립트가 켜진 화면에서는 숨기고 화면은 JS 가 그립니다.
- `data/site-data.js` 의 `[임시 …]` 값도 정식 공개 전에 정리합니다.
- 도메인: `nowongolf.or.kr` (가비아에서 구입, 2026-12-03 연결). 가비아 DNS에 A 레코드 4개(@ → 185.199.108.153 / 109 / 110 / 111)와 CNAME 1개(www → hadongil19822-blip.github.io.)가 있고, 저장소의 `CNAME` 파일에 도메인이 적혀 있습니다. `CNAME` 파일을 지우면 연결이 끊깁니다.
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

## 회원 기능은 없습니다 (2026-12-01 수정 기획서)
- 협회는 회원을 직접 모집하지 않으므로 가입 신청·로그인·가입 안내·커뮤니티를 모두 뺐습니다.
- 예전 주소(`join.html`, `login.html`, `community.html`, `profile.html`)는 메인으로 넘어가는 빈 페이지로만 남겼습니다.
- 예전 시험판이 방문자 브라우저에 남긴 계정·글은 `common.js` 의 `clearPrototype()` 이 지웁니다. 한동안 두었다가 지워도 됩니다.

## 메뉴
- 위 메뉴 4개: 협회 소개 · 대회·월례회 · 소식 · 공지사항
- 협회 소개 아래: 회장 인사말, 협회 소개(기획자가 준 글 + 맨 아래 문의·오시는 길), 조직도(`officers.html`), 클럽 현황(`clubs-status.html`, 산하클럽단체 → 골프 인구 → 5개 권역 → TOP10), 회칙(원문을 넣으면)
- 위 메뉴의 '협회 소개'·'소식'은 마우스를 올리면(터치 화면은 한 번 누르면) 하위 메뉴가 펼쳐집니다. 본문 위 탭 줄도 그대로 있습니다.
- 예전 `clubs.html` 은 클럽 현황의 산하클럽단체 자리(`clubs-status.html#clubs`)로, `contact.html` 은 협회 소개의 문의·오시는 길 자리(`about.html#contact`)로 넘어갑니다.
- 모든 화면에 '맨 위로' 버튼이 있습니다(조금 내리면 오른쪽 아래에 나타남).
- 소식 아래: 관련 기사(`news.html`), 협회 활동(`activities.html`)
- 공지사항: `notice.html` (예전 `news.html?id=` 주소는 여기로 넘어감)

## 클럽 현황
- 권역별 인구(`regions`), 골프 인구 표(`golfPopulation`, 메인 첫 화면 오른쪽 위에도 나옴), 산하클럽단체(동별 산하클럽단체 10곳, `clubs`), 협회가 선정한 TOP10(`top10`).
- 숫자 바로 아래에 출처·기준일·링크가 보입니다. 출처나 기준일을 비우면 숫자가 화면에서 사라집니다.
- 권역 합계·비중 계산은 `common.js` 의 `regionStats` 이고, 월례회 날짜 계산(기간 `from`·`until` 포함)과 함께 `node tests/test.js` 로 시험합니다.
