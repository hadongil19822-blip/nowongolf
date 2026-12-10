/* 노원구골프협회 — 페이지별 화면 그리기 (내용은 data/site-data.js 에서 고칩니다) */
(function () {
  "use strict";
  var N = window.NWG, S = N.S, esc = N.esc, val = N.val, blank = N.blank, C = N.core;
  var main = document.getElementById("main");
  if (!main) return;
  var today = N.getToday();
  var A = S.association || {};
  function telLink(phone) {
    if (blank(phone)) return val(phone);
    return '<a href="tel:' + esc(String(phone).replace(/[^0-9]/g, "")) + '">' + esc(phone) + "</a>";
  }
  function avatar(o, size) {
    var cls = "avatar" + (size ? " avatar-" + size : "");
    if (!blank(o.photo)) {
      return '<img class="' + cls + '" src="' + esc(o.photo) + '" alt="' + esc((o.role || "") + " " + (o.name || "") + " 사진") + '" loading="lazy">';
    }
    var ch = blank(o.name) ? "" : String(o.name).trim().charAt(0);
    return '<span class="' + cls + (ch ? "" : " avatar-empty") + '" aria-hidden="true">' + esc(ch) + "</span>";
  }
  function personName(o) {
    if (blank(o.name)) return '<span class="vacant">공석</span>';
    return esc(o.name) + (blank(o.nickname) ? "" : ' <span class="nick">(' + esc((S.greeting || {}).nicknameLabel ? S.greeting.nicknameLabel + " " : "") + esc(o.nickname) + ")</span>");
  }
  function orgPeople(group) {
    return (S.organization || []).filter(function (o) { return o.group === group; });
  }
  /* 출처 한 줄: 출처 이름 + 기준일 + 원문 링크 */
  /* 출처 한 줄: 출처 이름 + 기준일 + 설명. 데이터의 url 은 관리용이라 화면에는 링크를 달지 않음 (4차 R01~R03) */
  function sourceLine(parts) {
    return '<p class="source"><span class="source-k">출처</span> ' + parts.filter(function (x) { return !blank(x); }).map(esc).join(" · ") + "</p>";
  }
  function popSource() {
    var P = S.populationSource || {};
    return sourceLine([P.name, "기준일 " + P.asOf + (blank(P.posted) ? "" : ", 게시 " + P.posted)], P.url);
  }
  function golfSource() {
    var G = S.golfPopulation || {};
    return sourceLine([G.source + (blank(G.published) ? "" : " (" + G.published + " 발표)"), G.method], G.url);
  }
  /* 노원구 골프 인구 표 (첫 화면·클럽 현황 함께 씀) */
  function golfTable(cls) {
    var G = S.golfPopulation || {};
    if (!C.hasSource(G, "published") || !(G.rows || []).length) return "";
    return '<table class="golf-table' + (cls ? " " + cls : "") + '"><caption class="sr-only">' + esc(G.title || "노원구 골프 인구") + "</caption>" +
      '<thead><tr><th scope="col">구분</th><th scope="col" class="num">전국 조사 추정치</th><th scope="col" class="num">전국 비율</th><th scope="col" class="num">노원구 추산</th></tr></thead><tbody>' +
      G.rows.map(function (r) {
        return '<tr><th scope="row"><span class="gt-label">' + esc(r.label) + '</span><span class="gt-desc">' + esc(r.desc) + "</span></th>" +
          '<td class="num" data-label="전국 조사 추정치">' + esc(r.national) + '</td><td class="num" data-label="전국 비율">' + esc(r.rate) + "</td>" +
          '<td class="num gt-nowon" data-label="노원구 추산">' + esc(r.nowon) + "</td></tr>";
      }).join("") + "</tbody></table>";
  }
  function valuesGrid() {
    return '<ul class="values">' + ((S.about || {}).values || []).map(function (v) {
      return '<li class="value"><span class="value-icon">' + (N.ICONS[v.icon] || "") + "</span>" +
        "<h3>" + esc(v.title) + "</h3>" + (v.text ? "<p>" + esc(v.text) + "</p>" : "") + "</li>";
    }).join("") + "</ul>";
  }
  function meetingKind(m) {
    return [m.place, m.time, m.teams].filter(function (x) { return !blank(x); }).map(esc).join(" · ");
  }
  function meetingList(items, flagFirst) {
    var list = items;
    if (!list.length) return "";
    var firstOpen = list.filter(function (m) { return !m.cancelled; })[0];
    return '<ul class="meet-list">' + list.map(function (m) {
      return '<li class="' + (m.cancelled ? "is-cancelled" : "") + '"><span class="meet-date">' + (flagFirst && m === firstOpen ? FLAG + '<span class="sr-only">다음 월례회 </span>' : "") + esc(C.formatDate(m.date, today)) + "</span>" +
        '<span class="meet-place">' + (m.cancelled ? '<span class="tag tag-muted">쉼</span> ' + esc(m.memo) : meetingKind(m) +
        (m.memo ? ' <span class="tag">' + esc(m.memo) + "</span>" : "")) + "</span></li>";
    }).join("") + "</ul>";
  }
  function seriesName(id) {
    var s = ((S.tournaments || {}).series || []).filter(function (x) { return x.id === id; })[0];
    return s ? s.name : "";
  }
  function noticeDate(d) {
    var x = C.parseISO(d);
    return x ? x.getFullYear() + "." + (x.getMonth() + 1 < 10 ? "0" : "") + (x.getMonth() + 1) + "." + (x.getDate() < 10 ? "0" : "") + x.getDate() : esc(d);
  }
  function noticeList(items) {
    if (!items.length) return '<p class="empty">새 소식을 준비하고 있습니다.</p>';
    return '<ul class="notice-list">' + items.map(function (n, i) {
      return '<li><a href="notice.html?id=' + encodeURIComponent(n.id) + '"><span class="notice-title">' + esc(n.title) +
        '</span><span class="notice-date">' + noticeDate(n.date) + "</span></a></li>";
    }).join("") + "</ul>";
  }
  function sortedNotices() {
    return (S.notices || []).slice().sort(function (a, b) { return String(b.date).localeCompare(String(a.date)) || (b.id - a.id); });
  }

  /* 함께하는 곳 — 업체가 없으면 영역을 그리지 않음 */
  function sponsorsSection() {
    var list = (S.sponsors || []).filter(function (s) { return s && !blank(s.name) && (!s.temp || S.showTempSponsors); });
    if (!list.length) return "";
    var types = [];
    list.forEach(function (s) { var t = blank(s.type) ? "함께하는 업체" : s.type; if (types.indexOf(t) < 0) types.push(t); });
    types.sort(function (a, b) { return (a === "협찬업체" ? 0 : 1) - (b === "협찬업체" ? 0 : 1); });
    var groups = types.map(function (t) {
      var items = list.filter(function (s) { return (blank(s.type) ? "함께하는 업체" : s.type) === t; });
      return '<div class="sponsor-group"><h3>' + esc(t) + '</h3><ul class="sponsor-grid">' + items.map(function (s) {
        var inner = blank(s.logo)
          ? '<span class="sponsor-name">' + esc(s.name) + "</span>"
          : '<img src="' + esc(s.logo) + '" alt="' + esc(s.name) + '">';
        return "<li>" + (blank(s.url)
          ? '<div class="sponsor">' + inner + "</div>"
          : '<a class="sponsor" href="' + esc(s.url) + '" target="_blank" rel="noopener">' + inner + '<span class="sr-only"> (새 창)</span></a>') + "</li>";
      }).join("") + "</ul></div>";
    }).join("");
    return '<section class="section section-sponsors" aria-labelledby="sp-title"><div class="wrap">' +
      '<h2 id="sp-title" class="section-title">함께하는 곳</h2>' + groups + "</div></section>";
  }

  /* 시그니처: '다음'을 가리키는 빨간 깃발 */
  var FLAG = '<svg class="flag" viewBox="0 0 20 24" aria-hidden="true"><path class="flag-pole" d="M4 22V2"/><path class="flag-cloth" d="M5 2.5l12 4.5-12 4.5z"/></svg>';

  /* ==================================================================
     메인
     ================================================================== */
  function img(key, cls, sizes) {
    var I = (S.images || {})[key];
    if (!I || !I.src) return "";
    return '<figure class="' + (cls || "media") + ' reveal-img"><picture>' +
      (I.small ? '<source media="(max-width: 640px)" srcset="' + esc(I.small) + '">' : "") +
      '<img src="' + esc(I.src) + '" alt="' + esc(I.alt || "") + '" loading="lazy"' + (sizes ? ' sizes="' + sizes + '"' : "") + "></picture></figure>";
  }
  var KO_COUNT = ["", "한", "두", "세", "네", "다섯"];

  /* 그 달을 한 줄로 펼친 달력 띠 */
  function monthStrip(M, anchor) {
    var y = anchor.getFullYear(), mo = anchor.getMonth();
    var first = new Date(y, mo, 1), last = new Date(y, mo + 1, 0).getDate();
    var meets = C.upcomingMeetings(M, first, 12).filter(function (m) { return m.date.getMonth() === mo && m.date.getFullYear() === y && !m.cancelled; });
    var nextOne = C.upcomingMeetings(M, today, 3).filter(function (m) { return !m.cancelled; })[0];
    var cells = "";
    for (var d = 1; d <= last; d++) {
      var date = new Date(y, mo, d);
      var m = meets.filter(function (x) { return x.date.getDate() === d; })[0];
      var isNext = m && nextOne && C.toISO(m.date) === C.toISO(nextOne.date);
      var past = C.daysBetween(today, date) < 0;
      var isToday = C.daysBetween(today, date) === 0;
      cells += '<li class="day' + (m ? (isNext ? " is-next" : " is-on") : "") + (past ? " is-past" : "") + (isToday ? " is-today" : "") + '" style="--d:' + (d - 1) +
        (d === 1 ? ";--start:" + (first.getDay() + 1) : "") + '">' +
        '<span class="day-n">' + d + "</span>" +
        (m ? '<span class="day-place">' + esc(String(m.place).replace(/\s*골프장$/, "")) + "</span>" : "") +
        (isNext ? '<span class="day-dday">' + esc(C.dDayText(m.date, today).replace("입니다", "").replace("남았습니다", "남음")) + "</span>" : "") +
        (isToday && !m ? '<span class="day-today">오늘</span>' : "") +
        (m ? '<span class="sr-only">' + (isNext ? " 다음 월례회" : " 월례회") + "</span>" : "") + "</li>";
    }
    return '<div class="month"><div class="month-cap"><span>' + y + "년 " + (mo + 1) + "월</span><span>" +
      (M.rules || []).map(function (r) { return C.ruleText(r).replace("매월 ", ""); }).join(" · ") + "</span></div>" +
      '<ol class="days" style="--n:' + last + '">' + cells + "</ol></div>";
  }

  function renderHome() {
    var M = S.monthly || {};
    var meets = C.upcomingMeetings(M, today, Math.max(2, M.showCount || 4));
    var next = meets.filter(function (m) { return !m.cancelled; })[0];
    var T = S.tournaments || {};
    var mayor = ((T.series || []).filter(function (x) { return x.id === "mayor"; })[0]) || {};
    var recent = (T.list || []).filter(function (t) { return t.series === "mayor" && !blank(t.place); }).slice(-4).reverse();
    var head = orgPeople("회장단").filter(function (o) { return o.role === "회장"; })[0];
    var Ct = S.contact || {};
    var P = S.parent || {};
    var G = S.greeting || {};
    var H = (S.images || {}).hero || {};
    var html = "";

    /* 첫 화면: 사진 가득, 그 위에 협회명과 아래쪽 정보 띠 */
    var n = (M.rules || []).length;
    var nm = /^(.*?)(골프.*)$/.exec(A.name || "");
    var titleLines = nm && nm[1] ? [nm[1], nm[2]] : [A.name];
    html += '<section class="hero" aria-labelledby="hero-title">' +
      (H.src ? '<picture class="hero-bg"><source media="(max-width: 640px)" srcset="' + esc(H.small || H.src) + '">' +
        '<img src="' + esc(H.src) + '" alt="' + esc(H.alt || "") + '" fetchpriority="high"></picture>' : "") +
      '<div class="hero-shade" aria-hidden="true"></div>' +
      '<div class="wrap hero-inner"><div class="hero-copy">' +
      '<h1 id="hero-title">' + titleLines.map(function (t) { return '<span class="line"><span>' + esc(t) + "</span></span>"; }).join("") + "</h1>" +
      '<p class="hero-lead">' + (Array.isArray(A.subTagline) ? A.subTagline : String(A.subTagline || "").split(/\n/)).map(function (t) { return '<span class="nb">' + esc(t) + "</span>"; }).join(" ") + "</p>" +
      "</div>" +
      (golfTable() ? '<div class="hero-golf"><p class="hero-golf-t">' + esc((S.golfPopulation || {}).title || "노원구 골프 인구") + "</p>" + golfTable("golf-table-hero") + golfSource() + "</div>" : "") +
      '<div class="hero-rail">' +
      (next
        ? '<a class="rail-item rail-next" href="#meet"><span class="rail-label">' + FLAG + "다음 월례회</span>" +
          '<span class="rail-value">' + esc(C.formatDate(next.date)) + "</span>" +
          '<span class="rail-sub">' + (blank(next.place) ? "" : esc(next.place) + " · ") + esc(C.dDayText(next.date, today)) + "</span></a>"
        : "") +
      '<dl class="rail-stats">' +
      '<div class="rail-item"><dt class="rail-label">산하클럽단체</dt><dd class="rail-value"><span data-count="' + (A.clubCount || 0) + '">' + N.num(A.clubCount) + "</span><small>개</small></dd></div>" +
      '<div class="rail-item"><dt class="rail-label">회원</dt><dd class="rail-value"><span data-count="' + (A.memberCount || 0) + '">' + N.num(A.memberCount) + "</span><small>명</small></dd></div></dl>" +
      '<p class="rail-note">' + esc(P.relation) + "</p></div>" +
      "</div></section>";

    /* 월례회: 달력 띠와 장소 */
    html += '<section id="meet" class="section" aria-labelledby="meet-title"><div class="wrap">' +
      '<div class="section-head"><h2 id="meet-title" class="display">' + (n === 1 ? esc(C.ruleText(M.rules[0])) + ", 함께 라운드합니다" : n && KO_COUNT[n] ? "한 달에 " + KO_COUNT[n] + " 번, 함께 라운드합니다" : "함께 라운드합니다") + "</h2>" +
      '<a class="text-link" href="events.html#monthly">월례회 일정</a></div>' +
      monthStrip(M, next ? next.date : today) +
      '<ul class="venues' + (n === 1 ? " venues-one" : "") + '">' + (M.rules || []).map(function (r) {
        return '<li><span class="vn-when">' + esc(C.ruleText(r)) + '</span><span class="vn-place">' + esc(r.place) + "</span>" +
          '<span class="vn-kind">' + [r.time, r.teams, r.kind].filter(function (x) { return !blank(x); }).map(esc).join(" · ") + "</span>" +
          (blank(r.address) ? "" : '<span class="vn-addr">' + esc(r.address) + "</span>") + "</li>";
      }).join("") + "</ul>" +
      (blank(M.howToApply) ? "" : '<p class="section-note">' + esc(M.howToApply) + "</p>") +
      "</div></section>";

    /* 대회 */
    html += '<section class="section section-line" aria-labelledby="cup-title"><div class="wrap split split-cup">' +
      img("flag", "media media-tall") +
      '<div class="split-copy">' +
      '<h2 id="cup-title" class="display">' + esc(mayor.name || "") + "</h2>" +
      (mayor.info ? '<p class="lead">' + esc(mayor.info) + "</p>" : "") +
      '<ol class="record-list">' + recent.map(function (t) {
        return '<li><span class="rc-round">' + esc(t.round) + '</span><span class="rc-date">' + val(t.date, "준비 중") + '</span><span class="rc-place">' + val(t.place, "준비 중") + "</span></li>";
      }).join("") + "</ol>" +
      (blank(T.upcoming) ? "" : '<p class="notice-box">' + FLAG + "<span><span class=\"sr-only\">다음 대회 </span>" + esc(T.upcoming) + "</span></p>") +
      '<a class="text-link" href="events.html">전체 기록 보기</a>' +
      "</div></div></section>";

    /* 클럽 현황 요약 */
    html += clubSummary();

    /* 함께 이끄는 사람들 */
    if (head) {
      html += '<section class="section" aria-labelledby="off-title"><div class="wrap">' +
        '<div class="section-head"><h2 id="off-title" class="display">함께 이끄는 사람들</h2>' +
        '<a class="text-link" href="officers.html">조직도 보기</a></div>' +
        '<div class="lead-person">' +
        (blank(head.photo) ? "" : '<img class="lp-photo" src="' + esc(head.photo) + '" alt="' + esc(head.role + " " + head.name + " 사진") + '" loading="lazy">') +
        '<div class="lp-body">' +
        (G.pledge ? '<blockquote class="lp-quote">“' + esc(G.pledge) + "”</blockquote>" : "") +
        '<p class="lp-name"><span class="officer-role">' + esc(head.role) + "</span>" + personName(head) + "</p>" +
        '<a class="text-link" href="greeting.html">회장 인사말 읽기</a>' +
        "</div></div></div></section>";
    }

    /* 소식 · 문의 */
    var callNo = blank(Ct.officePhone) ? P.phone : Ct.officePhone;
    var callWho = blank(Ct.officePhone) ? P.name : "협회 사무국";
    html += '<section class="section section-line" aria-label="소식과 문의"><div class="wrap two-col">' +
      '<div><div class="section-head"><h2 class="display">공지사항</h2><a class="text-link" href="notice.html">더 보기</a></div>' +
      noticeList(sortedNotices().slice(0, 3)) + "</div>" +
      '<div><div class="section-head"><h2 class="display">문의</h2><a class="text-link" href="about.html#contact">오시는 길</a></div>' +
      '<div class="call-card"><p class="call-who">' + esc(callWho) + "</p>" +
      '<a class="call-no" href="tel:' + esc(String(callNo || "").replace(/[^0-9]/g, "")) + '">' + esc(callNo) + "</a>" +
      '<p class="call-note">' + (blank(Ct.officePhone) ? "협회 사무국 연락처가 정해지기 전까지 노원구체육회에서 문의를 받습니다." : "평일 낮 시간에 문의해 주세요.") + "</p></div>" +
      "</div></div></section>";

    html += sponsorsSection();
    main.innerHTML = html;
  }

  /* 메인 '클럽 현황' 요약: 5개 권역 인구·비중, 골프 경험 인구, 출처, 전체 보기 */
  function clubSummary() {
    var st = C.regionStats(S.regions);
    var okPop = st.total > 0 && C.hasSource(S.populationSource, "asOf");
    var Gp = S.golfPopulation || {};
    var okGolf = C.hasSource(Gp, "published") && (Gp.rows || []).length > 0;
    if (!okPop && !okGolf) return "";
    var max = Math.max.apply(null, st.rows.map(function (r) { return r.pop; }).concat([1]));
    return '<section class="section section-soft cs-home" aria-labelledby="cs-title"><div class="wrap split split-cs">' +
      '<div class="split-copy">' +
      '<h2 id="cs-title" class="display">클럽 현황</h2>' +
      (okPop ? '<p class="lead">노원구 5개 권역, ' + st.dongs + "개 행정동에 " + N.num(st.total) + "명이 삽니다.</p>" : "") +
      (okGolf
        ? '<dl class="cs-golf">' + (Gp.rows || []).slice(0, 2).map(function (r) {
            return '<div><dt class="cs-golf-k">' + esc(r.label) + '</dt><dd class="cs-golf-v">' + esc(r.nowon) + '</dd><dd class="cs-golf-sub">' + esc(r.desc) + "</dd></div>";
          }).join("") + "</dl>"
        : "") +
      '<div class="cs-actions">' + N.puttBtn("clubs-status.html", "클럽 현황 전체 보기") + "</div>" +
      "</div>" +
      (okPop
        ? '<div class="cs-regions"><ul class="bars">' + st.rows.map(function (r) {
            return '<li class="bar-row"><span class="bar-name">' + esc(r.name) + '</span>' +
              '<span class="bar-track" aria-hidden="true"><span class="bar-fill" style="--w:' + (r.pop / max * 100).toFixed(1) + '%"></span></span>' +
              '<span class="bar-val">' + N.num(r.pop) + '명<small>' + r.share.toFixed(1) + "%</small></span></li>";
          }).join("") + "</ul>" + popSource() + (okGolf ? golfSource() : "") + "</div>"
        : "") +
      "</div></section>";
  }

  /* ==================================================================
     회장 인사말
     ================================================================== */
  function renderGreeting() {
    var G = S.greeting || {};
    main.innerHTML = N.pageHead(G.title, G.subtitle, "협회 소개", "aerial") + N.subNav() +
      '<section class="section"><div class="wrap greeting">' +
      '<figure class="greeting-photo">' +
      (blank(G.photo) ? "" : '<img src="' + esc(G.photo) + '" alt="' + esc(G.position + " " + G.name + " 사진") + '">') +
      "<figcaption><span class=\"g-pos\">" + esc(G.position) + '</span><span class="g-name">' + esc(G.name) +
      (blank(G.nickname) ? "" : " <span>(" + (G.nicknameLabel ? esc(G.nicknameLabel) + " " : "") + esc(G.nickname) + ")</span>") + "</span>" +
      '<span class="g-en" lang="en">' + esc(G.nameEn) + "</span></figcaption></figure>" +
      '<div class="greeting-text">' +
      '<p class="greeting-open">' + (G.opening || []).map(esc).join("<br>") + "</p>" +
      (G.body || []).map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("") +
      '<p class="pledge"><strong>“' + esc(G.pledge) + "”</strong>" + esc(G.pledgeTail) + "</p>" +
      '<p class="signature">' + esc(G.signature) + "</p></div></div></section>" +
      ((G.profile || []).length
        ? '<section class="section section-dark" aria-labelledby="pf-title"><div class="wrap"><div class="profile">' +
          '<h2 id="pf-title" class="profile-title">회장 약력</h2>' +
          (G.profileMotto ? '<p class="profile-motto">' + esc(G.profileMotto) + "</p>" : "") +
          '<div class="profile-cols">' + G.profile.map(function (g) {
            return '<div class="profile-col"><h3>' + esc(g.title) + "</h3><ul>" +
              (g.items || []).map(function (it) { return "<li>" + esc(it) + "</li>"; }).join("") + "</ul></div>";
          }).join("") + "</div></div></div></section>"
        : "") +
      '<section class="section section-soft" aria-labelledby="v-title"><div class="wrap">' +
      '<h2 id="v-title" class="section-title">노원구골프협회가 지키는 네 가지</h2>' + valuesGrid() + "</div></section>";
  }

  /* ==================================================================
     협회 소개
     ================================================================== */
  function renderAbout() {
    var T = (S.about || {}).story || {};
    main.innerHTML = N.pageHead("협회 소개", A.slogan, "협회 소개", "bag") + N.subNav() +
      '<section class="section"><div class="wrap narrow"><article class="story">' +
      (T.title ? '<h2 class="section-title">' + esc(T.title) + "</h2>" : "") +
      (T.paragraphs || []).map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("") +
      (T.signature ? '<p class="story-sign">' + esc(T.signature) + "</p>" : "") +
      "</article></div></section>" + contactBlock();
  }

  /* ==================================================================
     조직도: 위에서 아래로 (휴대폰에서는 같은 순서의 목록)
     ================================================================== */
  function orgChip(o, showRole) {
    return '<li class="org-chip">' + avatar(o, "sm") + '<span class="org-who">' +
      (showRole ? '<span class="org-role">' + esc(o.role) + "</span>" : "") +
      '<span class="org-name">' + personName(o) + "</span>" +
      (blank(o.note) ? "" : '<span class="org-note">' + esc(o.note) + "</span>") + "</span></li>";
  }
  /* 사람 묶음 상자. 모두 같은 직책이면 직책을 제목으로 올림 */
  function orgBox(people, groupLabel, cls) {
    if (!people.length) return "";
    var same = people.every(function (o) { return o.role === people[0].role; });
    var title = same ? (groupLabel === "고문단" ? "고문단" : people[0].role) : groupLabel;
    return '<section class="org-box' + (cls ? " " + cls : "") + '"><h3 class="org-title">' + esc(title) +
      (people.length > 1 ? ' <span class="org-count">' + people.length + "명</span>" : "") + "</h3>" +
      '<ul class="org-people">' + people.map(function (o) { return orgChip(o, o.role !== title && !(title === "고문단" && same)); }).join("") + "</ul></section>";
  }
  /* 임원 갈래: team 이 있으면 그 묶음으로(예: 홍보이사·재무이사·기획이사를 '이사' 묶음에), 없으면 직책별 */
  function byRole(people) {
    var keys = [];
    people.forEach(function (o) { var k = o.team || o.role; if (keys.indexOf(k) < 0) keys.push(k); });
    return keys.map(function (k) { return people.filter(function (o) { return (o.team || o.role) === k; }); });
  }
  function orgLead(o) {
    return '<div class="org-lead">' + avatar(o, "lg") + '<p class="org-role">' + esc(o.role) + '</p><p class="org-name org-name-lg">' + personName(o) + "</p></div>";
  }
  function renderOfficers() {
    var heads = orgPeople("회장단");
    var president = heads.filter(function (o) { return o.role === "회장"; })[0];
    var others = heads.filter(function (o) { return o !== president; });
    var left = byRole(orgPeople("임원")).map(function (g) { return orgBox(g, g[0].team || g[0].role); }).join("");
    var right = orgBox(orgPeople("사무국"), "사무국") + orgBox(orgPeople("감사"), "감사") + orgBox(orgPeople("경기"), "위원장");
    var all = (S.organization || []);
    var vacant = all.filter(function (o) { return blank(o.name); }).length;
    var names = [];                                     /* 두 자리를 맡은 사람은 한 번만 셈 */
    all.forEach(function (o) { if (!blank(o.name) && names.indexOf(o.name) < 0) names.push(o.name); });
    main.innerHTML = N.pageHead("조직도", "노원구골프협회를 함께 이끄는 " + names.length + "명입니다", "협회 소개", "officers") + N.subNav() +
      '<section class="section"><div class="wrap"><div class="org">' +
      '<div class="org-tier org-top">' + orgBox(orgPeople("고문단"), "고문단") + orgBox(orgPeople("자문"), "자문") + "</div>" +
      (president ? '<div class="org-tier org-spine">' + orgLead(president) + "</div>" : "") +
      others.map(function (o) { return '<div class="org-tier org-spine">' + orgLead(o) + "</div>"; }).join("") +
      '<div class="org-tier org-branches"><div class="org-branch">' + left + '</div><div class="org-branch">' + right + "</div></div>" +
      "</div>" +
      (vacant ? '<p class="org-foot">공석인 자리는 정해지는 대로 채웁니다.</p>' : "") +
      "</div></section>";
  }

  /* ==================================================================
     산하클럽단체
     ================================================================== */
  /* 산하클럽단체 (클럽 현황 화면). 클럽 수(clubCount)보다 적으면 남은 자리를 '선정 중'으로 */
  function clubCards() {
    var list = S.clubs || [];
    var left = Math.max(0, (A.clubCount || 0) - list.length);
    return '<section id="clubs" class="section" aria-labelledby="cl-title"><div class="wrap">' +
      '<h2 id="cl-title" class="section-title">산하클럽단체</h2>' +
      '<ul class="club-grid">' +
      list.map(function (c) {
        return '<li class="club"><h3 class="club-name">' + esc(c.name) + "</h3>" +
          (blank(c.pro) ? "" : '<p class="club-full">프로 ' + esc(c.pro) + "</p>") +
          '<dl class="info-list"><div><dt>대표전화</dt><dd>' + telLink(c.phone) + "</dd></div></dl>" +
          (blank(c.url) ? "" : '<p class="club-go">' + N.ext(c.url, "바로가기", "text-link") + "</p>") + "</li>";
      }).join("") +
      (left ? '<li class="club club-empty"><p class="club-name">선정 중</p><p class="club-full">나머지 산하클럽단체는 선정 중입니다.</p></li>' : "") +
      "</ul></div></section>";
  }

  /* ==================================================================
     클럽 현황: 권역별 인구 · 골프 인구 · 회원 수 순위 · TOP10
     ================================================================== */
  function slot(item, extra) {
    var empty = blank(item.name);
    if (!empty && !blank(item.phone)) {     /* 대표 골프연습장처럼 전화·바로가기가 있는 칸: 이름·대표전화·바로가기만 (7차 R01) */
      return '<li><div class="slot slot-rich"><span class="slot-name">' + esc(item.name) + "</span>" +
        '<span class="slot-row">' + (blank(item.phone) ? "" : '<span class="slot-tel">' + telLink(item.phone) + "</span>") +
        (blank(item.url) ? "" : N.ext(item.url, "바로가기", "slot-go")) + "</span></div></li>";
    }
    var inner = empty ? '<span class="slot-name">선정 중</span>' : '<span class="slot-name">' + esc(item.name) + "</span>";
    inner += extra || "";
    if (!empty && !blank(item.url)) {
      return '<li><a class="slot" href="' + esc(item.url) + '" target="_blank" rel="noopener">' + inner + '<span class="sr-only"> (새 창)</span></a></li>';
    }
    return '<li><div class="slot' + (empty ? " is-empty" : "") + '">' + inner + "</div></li>";
  }
  function regionNames() { return (S.regions || []).map(function (r) { return r.name; }); }
  function renderClubStatus() {
    var st = C.regionStats(S.regions);
    var okPop = st.total > 0 && C.hasSource(S.populationSource, "asOf");
    var Gp = S.golfPopulation || {};
    var okGolf = C.hasSource(Gp, "published") && (Gp.rows || []).length > 0;
    var T = S.top10 || {};
    var goals = {};
    st.rows.forEach(function (r) { goals[r.name] = r.goal; });
    var html = N.pageHead("클럽 현황", "노원구 권역별 인구와 골프 인구, 산하클럽단체, 협회가 선정한 TOP10입니다", "협회 소개", "clubs") + N.subNav();

    /* (1) 산하클럽단체 */
    html += clubCards();

    /* (2) 골프 인구 표 */
    if (okGolf) {
      html += '<section class="section section-soft" aria-labelledby="gp-title"><div class="wrap">' +
        '<h2 id="gp-title" class="section-title">' + esc(Gp.title || "노원구 골프 인구") + "</h2>" +
        golfTable() + golfSource() + "</div></section>";
    }

    /* (3) 권역별 인구 */
    if (okPop) {
      var max = Math.max.apply(null, st.rows.map(function (r) { return r.pop; }).concat([1]));
      html += '<section class="section" aria-labelledby="rg-title"><div class="wrap">' +
        '<h2 id="rg-title" class="section-title">노원구 5개 권역, ' + st.dongs + "개 행정동</h2>" +
        '<table class="table region-table"><thead><tr><th scope="col">권역</th><th scope="col">행정동</th><th scope="col" class="num">권역 인구</th><th scope="col" class="num">비중</th></tr></thead><tbody>' +
        (S.regions || []).map(function (r, i) {
          var row = st.rows[i];
          return '<tr><th scope="row" data-label="권역">' + esc(r.name) + '</th>' +
            '<td data-label="행정동" class="dongs">' + (r.dongs || []).map(function (d) { return '<span class="dong">' + esc(d.name) + " <small>" + N.num(d.pop) + "</small></span>"; }).join("") + "</td>" +
            '<td data-label="권역 인구" class="num">' + N.num(row.pop) + "명</td>" +
            '<td data-label="비중" class="num share"><span class="bar-track" aria-hidden="true"><span class="bar-fill" style="--w:' + (row.pop / max * 100).toFixed(1) + '%"></span></span>' + row.share.toFixed(1) + "%</td></tr>";
        }).join("") +
        '<tr class="total"><th scope="row" data-label="권역">합계</th><td data-label="행정동">' + st.dongs + '개 행정동</td><td data-label="권역 인구" class="num">' + N.num(st.total) + '명</td><td data-label="비중" class="num">100%</td></tr>' +
        "</tbody></table>" + popSource() + "</div></section>";
    }

    /* (4) 협회가 선정한 TOP10 */
    var rangeRows = regionNames().map(function (rn) {
      var items = (T.ranges || []).filter(function (x) { return x.region === rn; });
      var g = goals[rn];
      return '<div class="top-row"><p class="top-region">' + esc(rn) + (g && !isNaN(g) ? '<small>회원 확보 목표 ' + N.num(g) + "명 (예상)</small>" : "") + "</p>" +
        '<ul class="slots">' + items.map(function (x) { return slot(x); }).join("") + "</ul></div>";
    }).join("");
    var screenRows = regionNames().map(function (rn) {
      var items = (T.screens || []).filter(function (x) { return x.region === rn; });
      return '<div class="top-row"><p class="top-region">' + esc(rn) + "</p>" +
        '<ul class="slots">' + items.map(function (x) { return slot(x); }).join("") + "</ul></div>";
    }).join("");
    html += '<section class="section section-soft" aria-labelledby="top-title"><div class="wrap">' +
      '<h2 id="top-title" class="section-title">노원구골프협회가 선정한 TOP10</h2>' +
      '<p class="lead">대표 골프연습장 · 밴드동아리 · 스크린 매장</p>' +
      '<div class="top-block"><h3 class="sub-title">노원구 대표 골프연습장</h3>' + rangeRows + "</div>" +
      '<div class="top-block"><h3 class="sub-title">노원구 대표 골프 밴드동아리</h3><ul class="slots slots-grid">' + (T.bands || []).map(function (x) { return slot(x); }).join("") + "</ul></div>" +
      '<div class="top-block"><h3 class="sub-title">스크린 매장</h3>' + screenRows + "</div>" +
      (blank(T.note) ? "" : '<p class="top-note">' + esc(T.note) + "</p>") +
      "</div></section>";
    main.innerHTML = html;
  }

  /* ==================================================================
     회칙
     ================================================================== */
  function renderRules() {
    var R = S.rules || [];
    main.innerHTML = N.pageHead("회칙", "", "협회 소개") + N.subNav() +
      '<section class="section"><div class="wrap narrow prose">' +
      (R.length ? R.map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("") : '<p class="empty">회칙 원문을 준비하고 있습니다.</p>') +
      "</div></section>";
  }

  /* ==================================================================
     대회·월례회
     ================================================================== */
  function renderEvents() {
    var T = S.tournaments || {}, M = S.monthly || {};
    var meets = C.upcomingMeetings(M, today, M.showCount || 6);
    var series = (T.series || []).map(function (s) {
      var rows = (T.list || []).filter(function (t) { return t.series === s.id; }).slice().reverse();
      if (!rows.length) return "";
      return '<section class="section" aria-labelledby="s-' + esc(s.id) + '"><div class="wrap narrow">' +
        '<h2 id="s-' + esc(s.id) + '" class="section-title">' + esc(s.name) + "</h2>" +
        (s.info ? '<p class="lead">' + esc(s.info) + "</p>" : "") +
        '<ol class="record-list record-list-full">' + rows.map(function (t) {
          return '<li><span class="rc-round"><span class="rc-round-n">' + (blank(t.round) ? '<span class="rc-noround">회차 미표기</span>' : esc(t.round)) + "</span>" + (t.note ? '<span class="cup-note">' + esc(t.note) + "</span>" : "") + "</span>" +
            '<span class="rc-date">' + val(t.date, "준비 중") + "</span>" +
            '<span class="rc-place">' + val(t.place, "준비 중") + "</span>" +
            (blank(t.result) ? "" : '<span class="rc-result">' + esc(t.result) + "</span>") + "</li>";
        }).join("") + "</ol></div></section>";
    }).join("");

    main.innerHTML = N.pageHead("대회·월례회", "월례회 일정과 구청장배·협회장배 대회 기록입니다", "", "flag") +
      '<section id="monthly" class="section" aria-labelledby="m-title"><div class="wrap narrow">' +
      '<h2 id="m-title" class="section-title">월례회</h2>' +
      '<h3 class="sub-title">다가오는 일정</h3>' + (meetingList(meets, true) || '<p class="empty">일정을 준비하고 있습니다.</p>') +
      (M.rules || []).map(function (r) {
        return '<p class="meet-rule">' + esc(C.ruleText(r)) + " " + [r.time, (blank(r.place) ? "" : r.place + (blank(r.address) ? "" : " (" + r.address + ")")), r.teams].filter(function (x) { return !blank(x); }).map(esc).join(" · ") + "</p>";
      }).join("") +
      (blank(M.howToApply) ? "" : '<p class="meet-rule">' + esc(M.howToApply) + "</p>") +
      "</div></section>" +
      '<div class="section-soft">' + (blank(T.upcoming) ? "" : '<div class="wrap narrow"><p class="notice-box notice-box-top">' + FLAG + "<span><span class=\"sr-only\">다음 대회 </span>" + esc(T.upcoming) + "</span></p></div>") +
      series + "</div>";
  }

  /* ==================================================================
     소식 — 관련 기사 (제목·요약·원문 링크만)
     ================================================================== */
  /* 글 상세(?id=)는 같은 HTML 을 쓰므로 대표 주소를 id 까지 포함해 바꿈 (8차 R05) */
  function setCanonical() {
    var l = document.querySelector('link[rel="canonical"]'), o = document.querySelector('meta[property="og:url"]');
    if (!l) return;
    var u = new URL(location.pathname.split("/").pop() + location.search, l.href).href;
    l.href = u;
    if (o) o.setAttribute("content", u);
  }
  function byDateDesc(a, b) { return String(b.date).localeCompare(String(a.date)); }
  function renderNews() {
    var qid = new URLSearchParams(location.search).get("id");
    if (qid) { location.replace("notice.html?id=" + encodeURIComponent(qid)); return; }   /* 예전 공지 주소 */
    var list = (((S.news || {}).articles) || []).slice().sort(byDateDesc);
    main.innerHTML = N.pageHead("관련 기사", "", "소식", "scorecard") + N.subNav() +
      '<section class="section"><div class="wrap narrow">' +
      (list.length
        ? '<ul class="article-list">' + list.map(function (a) {
            var hasImg = !blank(a.image);
            return '<li class="article' + (hasImg ? " has-img" : "") + '"><div class="article-body"><p class="article-meta"><span>' + noticeDate(a.date) + "</span><span>" + esc(a.outlet) + "</span></p>" +
              '<h2 class="article-title">' + esc(a.title) + "</h2>" +
              (blank(a.summary) ? "" : '<p class="article-sum">' + esc(a.summary) + "</p>") +
              (blank(a.url) ? "" : N.ext(a.url, "원문 보기", "text-link")) + "</div>" +
              (hasImg ? '<img class="article-img" src="' + esc(a.image) + '" alt="' + esc(a.imageAlt || "") + '" loading="lazy" width="400" height="400">' : "") + "</li>";
          }).join("") + "</ul>"
        : '<p class="empty">기사를 모으고 있습니다.</p>') +
      "</div></section>";
  }

  /* ==================================================================
     소식 — 협회 활동 (블로그 글 전문 · 영상 · 체육회 링크 · 사진 앨범)
     ================================================================== */
  var KIND = { blog: "글", video: "영상", link: "사진자료실", article: "기사", album: "사진 앨범" };
  function ytId(u) {
    var m = /(?:v=|youtu\.be\/|shorts\/)([A-Za-z0-9_-]{6,})/.exec(String(u || ""));
    return m ? m[1] : "";
  }
  /* 블로그 글 문단: 짧은 한 줄은 소제목, '제목\n내용' 꼴은 첫 줄을 굵게, 나머지 줄바꿈은 그대로 */
  function blogPara(p) {
    var t = String(p || "");
    if (t.indexOf("\n") < 0 && t.length <= 15 && !/[.!?。]$/.test(t)) return '<h3 class="prose-h">' + esc(t) + "</h3>";
    var lines = t.split("\n");
    if (lines.length > 1 && !/^[·•\-]/.test(lines[0])) {
      return '<p><strong class="prose-lead">' + esc(lines[0]) + "</strong><br>" + lines.slice(1).map(esc).join("<br>") + "</p>";
    }
    return "<p>" + lines.map(esc).join("<br>") + "</p>";
  }
  function hasDetail(a) {
    return (a.kind === "blog" && (a.body || []).length) || (a.kind === "video" && ytId(a.youtube)) || (a.kind === "album" && (a.photos || []).length);
  }
  function renderActivities() {
    var all = (((S.news || {}).activities) || []).slice().sort(byDateDesc);
    var qid = new URLSearchParams(location.search).get("id");
    if (qid) {
      var a = all.filter(function (x) { return String(x.id) === String(qid); })[0];
      var body = "";
      if (a && a.kind === "blog") {
        body = (a.body || []).map(blogPara).join("");
        var related = a.relatedArticle;
        if (related && !blank(related.title) && !blank(related.url)) {
          body += '<p class="source"><span class="source-k">관련 기사</span> ' + N.ext(related.url, related.title, "text-link") + "</p>";
        }
      }
      if (a && a.kind === "video" && ytId(a.youtube)) {
        body = '<div class="video' + (a.vertical ? " video-v" : "") + '"><iframe src="https://www.youtube-nocookie.com/embed/' + esc(ytId(a.youtube)) + '" title="' + esc(a.title) + '" loading="lazy" allow="encrypted-media; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>';
      }
      if (a && a.kind === "album") {
        body = '<ul class="gallery">' + (a.photos || []).map(function (p, i) {
          return '<li><button type="button" class="gallery-item" data-i="' + i + '"><img src="' + esc(p.src) + '" alt="' + esc(p.caption || a.title) + '" loading="lazy">' +
            (p.caption ? '<span class="gallery-cap">' + esc(p.caption) + "</span>" : "") + "</button></li>";
        }).join("") + "</ul>";
      }
      var origin = a && (a.url || a.youtube);
      main.innerHTML = N.pageHead(a ? a.title : "찾는 글이 없습니다", a ? noticeDate(a.date) + " · " + (a.source || "") : "", "소식") +
        '<section class="section"><div class="wrap narrow prose">' +
        (a ? body : "<p>주소가 바뀌었거나 지워진 글입니다.</p>") +
        (a && !blank(origin) ? '<p class="source"><span class="source-k">원문</span> ' + esc(a.source || "") + " (" + esc(a.date) + ") " + N.ext(origin, "원문 보기", "source-link") + "</p>" : "") +
        '<p class="btn-row"><a class="btn btn-outline" href="activities.html">협회 활동 목록으로</a></p></div></section>';
      if (a) { document.title = a.title + " | " + A.name; setCanonical(); }
      main.querySelectorAll(".gallery-item").forEach(function (b) {
        b.addEventListener("click", function () { var p = a.photos[+b.getAttribute("data-i")]; N.openLightbox(p.src, p.caption, b); });
      });
      return;
    }
    main.innerHTML = N.pageHead("협회 활동", "월례회·대회 이야기와 영상, 사진을 모았습니다", "소식", "putt") + N.subNav() +
      '<section class="section"><div class="wrap narrow">' +
      (all.length
        ? '<ul class="activity-list">' + all.map(function (a) {
            var inner = '<span class="act-meta"><span class="act-kind">' + esc(KIND[a.kind] || "글") + "</span><span>" + noticeDate(a.date) + "</span><span>" + esc(a.source || "") + "</span></span>" +
              '<span class="act-title">' + esc(a.title) + "</span>";
            if (hasDetail(a)) return '<li><a class="act" href="activities.html?id=' + encodeURIComponent(a.id) + '">' + inner + "</a></li>";
            var out = a.url || a.youtube;
            return "<li>" + (blank(out) ? '<div class="act">' + inner + "</div>"
              : '<a class="act" href="' + esc(out) + '" target="_blank" rel="noopener">' + inner + '<span class="act-out">원문 보기<span class="sr-only"> (새 창)</span></span></a>') + "</li>";
          }).join("") + "</ul>"
        : '<p class="empty">활동 소식을 준비하고 있습니다.</p>') +
      "</div></section>";
  }

  /* ==================================================================
     공지사항
     ================================================================== */
  function renderNotice() {
    var id = new URLSearchParams(location.search).get("id");
    var notices = sortedNotices();
    if (id) {
      var n = notices.filter(function (x) { return String(x.id) === String(id); })[0];
      main.innerHTML = N.pageHead(n ? n.title : "찾는 공지가 없습니다", n ? noticeDate(n.date) : "") +
        '<section class="section"><div class="wrap narrow prose">' +
        (n ? (n.body || []).map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("") : "<p>주소가 바뀌었거나 지워진 공지입니다.</p>") +
        '<p class="btn-row"><a class="btn btn-outline" href="notice.html">공지 목록으로</a></p></div></section>';
      if (n) { document.title = n.title + " | " + A.name; setCanonical(); }
      return;
    }
    main.innerHTML = N.pageHead("공지사항", "협회가 알려 드리는 소식입니다", "", "notice") +
      '<section class="section"><div class="wrap narrow">' + noticeList(notices) + "</div></section>";
  }

  /* ==================================================================
     문의·오시는 길
     ================================================================== */
  /* 문의·오시는 길 (협회 소개 페이지 맨 아래, 4차 R05) */
  function contactBlock() {
    var Ct = S.contact || {}, P = S.parent || {};
    var q = encodeURIComponent(Ct.mapAddress || P.address || "");
    return '<section id="contact" class="section section-soft" aria-labelledby="ct-title"><div class="wrap">' +
      '<h2 id="ct-title" class="section-title">문의·오시는 길</h2>' +
      '<div class="two-col">' +
      '<div class="card"><h3 class="card-title">' + esc(A.name) + ' 사무국</h3><dl class="info-list">' +
      "<div><dt>주소</dt><dd>" + val(Ct.officeAddress) + "</dd></div>" +
      "<div><dt>전화</dt><dd>" + telLink(Ct.officePhone) + "</dd></div>" +
      "<div><dt>이메일</dt><dd>" + (blank(Ct.officeEmail) ? val("") : '<a href="mailto:' + esc(Ct.officeEmail) + '">' + esc(Ct.officeEmail) + "</a>") + "</dd></div>" +
      "</dl></div>" +
      '<div class="card"><h3 class="card-title">상위 단체 · ' + esc(P.name) + '</h3><dl class="info-list">' +
      "<div><dt>주소</dt><dd>" + val(P.address) + "</dd></div>" +
      "<div><dt>전화</dt><dd>" + telLink(P.phone) + "</dd></div>" +
      "<div><dt>누리집</dt><dd>" + (blank(P.url) ? val("") : N.ext(P.url, P.url.replace(/^https?:\/\//, ""))) + "</dd></div>" +
      "</dl></div></div>" +
      '<h3 class="sub-title ct-map-title">오시는 길</h3>' +
      '<p class="lead">' + esc(Ct.mapLabel) + " — " + esc(Ct.mapAddress) + "</p>" +
      '<div class="map"><iframe title="' + esc(Ct.mapLabel) + ' 위치 지도" src="https://maps.google.com/maps?q=' + q + '&z=16&output=embed" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe></div>' +
      '<p class="btn-row">' + N.ext("https://map.naver.com/p/search/" + q, "네이버 지도에서 보기", "btn btn-outline") +
      N.ext("https://map.kakao.com/?q=" + q, "카카오맵에서 보기", "btn btn-outline") + "</p>" +
      "</div></section>";
  }

  var R = {
    home: renderHome, greeting: renderGreeting, about: renderAbout, officers: renderOfficers,
    "clubs-status": renderClubStatus, clubs: function () { location.replace("clubs-status.html#clubs"); }, rules: renderRules, events: renderEvents,
    news: renderNews, activities: renderActivities, notice: renderNotice
  };
  if (R[N.page]) R[N.page]();
  document.body.classList.toggle("has-hero", N.page === "home");
  N.animate(main);
})();
