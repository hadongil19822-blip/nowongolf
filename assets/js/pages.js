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
  function sortedOfficers() {
    return (S.officers || []).slice().sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
  }
  function avatar(o, size) {
    var cls = "avatar" + (size ? " avatar-" + size : "");
    if (!blank(o.photo)) {
      return '<img class="' + cls + '" src="' + esc(o.photo) + '" alt="' + esc((o.role || "") + " " + (o.name || "") + " 사진") + '">';
    }
    var ch = blank(o.name) ? "" : String(o.name).trim().charAt(0);
    return '<span class="' + cls + (ch ? "" : " avatar-empty") + '" aria-hidden="true">' + esc(ch) + "</span>";
  }
  function personName(o) {
    if (blank(o.name)) return '<span class="vacant">공석</span>';
    return esc(o.name) + (blank(o.nickname) ? "" : ' <span class="nick">(' + esc((S.greeting || {}).nicknameLabel ? S.greeting.nicknameLabel + " " : "") + esc(o.nickname) + ")</span>");
  }
  function officerCard(o) {
    return '<li class="officer">' + avatar(o) +
      '<div><p class="officer-role">' + esc(o.role) + '</p><p class="officer-name">' + personName(o) + "</p>" +
      '<p class="officer-phone">' + (blank(o.name) ? "" : (blank(o.phone) ? '<span class="pending">연락처 준비 중</span>' : '<span class="sr-only">연락처 </span>' + telLink(o.phone))) + "</p></div></li>";
  }
  function valuesGrid() {
    return '<ul class="values">' + ((S.about || {}).values || []).map(function (v) {
      return '<li class="value"><span class="value-icon">' + (N.ICONS[v.icon] || "") + "</span>" +
        "<h3>" + esc(v.title) + "</h3>" + (v.text ? "<p>" + esc(v.text) + "</p>" : "") + "</li>";
    }).join("") + "</ul>";
  }
  function meetingKind(m) {
    return [m.place, m.kind].filter(function (x) { return !blank(x); }).map(esc).join(" · ");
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
      return '<li><a href="news.html?id=' + encodeURIComponent(n.id) + '"><span class="notice-title">' + esc(n.title) +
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
    var officers = sortedOfficers();
    var head = officers[0];
    var rest = officers.slice(1);
    var J = S.join || {};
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
      '<p class="hero-lead">' + String(A.subTagline || "").split(/,\s+/).map(function (t, i, a) { return '<span class="nb">' + esc(t) + (i < a.length - 1 ? "," : "") + "</span>"; }).join(" ") + "</p>" +
      "</div>" +
      '<div class="hero-rail">' +
      (next
        ? '<a class="rail-item rail-next" href="#meet"><span class="rail-label">' + FLAG + "다음 월례회</span>" +
          '<span class="rail-value">' + esc(C.formatDate(next.date)) + "</span>" +
          '<span class="rail-sub">' + (blank(next.place) ? "" : esc(next.place) + " · ") + esc(C.dDayText(next.date, today)) + "</span></a>"
        : "") +
      '<dl class="rail-stats">' +
      '<div class="rail-item"><dt class="rail-label">소속 클럽</dt><dd class="rail-value"><span data-count="' + (A.clubCount || 0) + '">' + N.num(A.clubCount) + "</span><small>개</small></dd></div>" +
      '<div class="rail-item"><dt class="rail-label">회원</dt><dd class="rail-value"><span data-count="' + (A.memberCount || 0) + '">' + N.num(A.memberCount) + "</span><small>명</small></dd></div></dl>" +
      '<p class="rail-note">' + esc(P.relation) + "</p></div>" +
      "</div></section>";

    /* 월례회: 달력 띠와 장소 */
    html += '<section id="meet" class="section" aria-labelledby="meet-title"><div class="wrap">' +
      '<div class="section-head"><h2 id="meet-title" class="display">' + (n && KO_COUNT[n] ? "한 달에 " + KO_COUNT[n] + " 번, 함께 라운드합니다" : "함께 라운드합니다") + "</h2>" +
      '<a class="text-link" href="events.html#monthly">월례회 일정</a></div>' +
      monthStrip(M, next ? next.date : today) +
      '<ul class="venues">' + (M.rules || []).map(function (r) {
        return '<li><span class="vn-when">' + esc(C.ruleText(r)) + '</span><span class="vn-place">' + esc(r.place) + "</span>" +
          (blank(r.kind) ? "" : '<span class="vn-kind">' + esc(r.kind) + "</span>") + "</li>";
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

    /* 가입 */
    html += '<section class="section section-soft" aria-labelledby="join-title"><div class="wrap split split-join">' +
      '<div class="split-copy">' +
      '<h2 id="join-title" class="display">' + esc(J.summary) + "</h2>" +
      '<p class="lead">' + val(J.target) + "</p>" +
      '<ol class="steps">' + (J.steps || []).map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ol>" +
      '<div class="join-actions"><a class="btn btn-primary" href="join.html#apply">가입 신청</a></div></div>' +
      img("ball", "media media-wide") +
      "</div></section>";

    /* 커뮤니티 미리보기 (community.js 가 채움) */
    html += '<section class="section section-line" aria-labelledby="cm-title"><div class="wrap">' +
      '<div class="section-head"><h2 id="cm-title" class="display">커뮤니티</h2><a class="text-link" href="community.html">더 보기</a></div>' +
      '<div id="home-community" class="cm-home"></div></div></section>';

    /* 임원 */
    if (head) {
      var filled = rest.filter(function (o) { return !blank(o.name); });
      var vacant = rest.filter(function (o) { return blank(o.name); });
      html += '<section class="section" aria-labelledby="off-title"><div class="wrap">' +
        '<div class="section-head"><h2 id="off-title" class="display">함께 이끄는 사람들</h2>' +
        '<a class="text-link" href="officers.html">임원·조직 보기</a></div>' +
        '<div class="lead-person">' +
        (blank(head.photo) ? "" : '<img class="lp-photo" src="' + esc(head.photo) + '" alt="' + esc(head.role + " " + head.name + " 사진") + '" loading="lazy">') +
        '<div class="lp-body">' +
        (G.pledge ? '<blockquote class="lp-quote">“' + esc(G.pledge) + "”</blockquote>" : "") +
        '<p class="lp-name"><span class="officer-role">' + esc(head.role) + "</span>" + personName(head) + "</p>" +
        '<a class="text-link" href="greeting.html">회장 인사말 읽기</a>' +
        (filled.length ? '<ul class="officer-list">' + filled.map(officerCard).join("") + "</ul>" : "") +
        (vacant.length ? '<p class="vacancy-line"><span class="vacancy-roles">' + vacant.map(function (o) { return esc(o.role); }).join(" · ") +
          '</span><span class="vacancy-note">새 집행부를 꾸리고 있어 지금은 공석입니다</span></p>' : "") +
        "</div></div></div></section>";
    }

    /* 소식 · 문의 */
    var callNo = blank(Ct.officePhone) ? P.phone : Ct.officePhone;
    var callWho = blank(Ct.officePhone) ? P.name : "협회 사무국";
    html += '<section class="section section-line" aria-label="소식과 문의"><div class="wrap two-col">' +
      '<div><div class="section-head"><h2 class="display">협회 소식</h2><a class="text-link" href="news.html">더 보기</a></div>' +
      noticeList(sortedNotices().slice(0, 3)) + "</div>" +
      '<div><div class="section-head"><h2 class="display">문의</h2><a class="text-link" href="contact.html">오시는 길</a></div>' +
      '<div class="call-card"><p class="call-who">' + esc(callWho) + "</p>" +
      '<a class="call-no" href="tel:' + esc(String(callNo || "").replace(/[^0-9]/g, "")) + '">' + esc(callNo) + "</a>" +
      '<p class="call-note">' + (blank(Ct.officePhone) ? "협회 사무국 연락처가 정해지기 전까지 노원구체육회에서 문의를 받습니다." : "평일 낮 시간에 문의해 주세요.") + "</p></div>" +
      "</div></div></section>";

    html += sponsorsSection();
    main.innerHTML = html;
    if (N.community) N.community.renderHome(document.getElementById("home-community"));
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
    var B = S.about || {}, P = S.parent || {};
    main.innerHTML = N.pageHead("협회 소개", A.slogan, "협회 소개", "bag") + N.subNav() +
      '<section class="section"><div class="wrap narrow">' +
      '<p class="intro">' + esc(B.intro) + "</p>" +
      '<dl class="fact-row"><div><dt>소속 클럽</dt><dd>' + N.num(A.clubCount) + "개</dd></div>" +
      "<div><dt>회원</dt><dd>" + N.num(A.memberCount) + "명</dd></div>" +
      "<div><dt>소속</dt><dd>" + esc(P.name) + "</dd></div></dl></div></section>" +
      '<section class="section section-soft" aria-labelledby="v-title"><div class="wrap">' +
      '<h2 id="v-title" class="section-title">네 가지 가치</h2>' + valuesGrid() + "</div></section>" +
      '<section class="section" aria-labelledby="h-title"><div class="wrap narrow">' +
      '<h2 id="h-title" class="section-title">연혁</h2><ol class="timeline">' +
      (B.history || []).map(function (h) {
        return '<li><span class="tl-when">' + esc(h.when) + '</span><span class="tl-what">' + esc(h.text) + "</span></li>";
      }).join("") + "</ol></div></section>" +
      '<section class="section section-soft" aria-labelledby="p-title"><div class="wrap narrow">' +
      '<h2 id="p-title" class="section-title">역대 회장</h2>' +
      '<table class="table"><thead><tr><th scope="col">대</th><th scope="col">이름</th><th scope="col">임기</th></tr></thead><tbody>' +
      (B.presidents || []).map(function (p) {
        return '<tr><th scope="row" data-label="대">' + esc(p.term) + '</th><td data-label="이름">' + val(p.name) + '</td><td data-label="임기">' + val(p.period) + "</td></tr>";
      }).join("") + "</tbody></table></div></section>";
  }

  /* ==================================================================
     임원·조직
     ================================================================== */
  function renderOfficers() {
    main.innerHTML = N.pageHead("임원·조직", "새 집행부를 꾸리고 있습니다. 정해지는 대로 알려 드립니다", "협회 소개") + N.subNav() +
      '<section class="section"><div class="wrap"><ul class="officer-list officer-list-page">' +
      sortedOfficers().filter(function (o) { return !blank(o.name); }).map(officerCard).join("") + "</ul>" +
      (function () {
        var v = sortedOfficers().filter(function (o) { return blank(o.name); });
        return v.length ? '<h2 class="sub-title vacancy-title">지금 비어 있는 자리</h2><ul class="vacancy-list">' +
          v.map(function (o) { return "<li><span>" + esc(o.role) + '</span><span class="vacant">공석</span></li>'; }).join("") + "</ul>" : "";
      })() + "</div></section>";
  }

  /* ==================================================================
     소속 클럽
     ================================================================== */
  function renderClubs() {
    var list = S.clubs || [];
    var left = Math.max(0, (A.clubCount || 0) - list.length);
    main.innerHTML = N.pageHead("소속 클럽", "노원구골프협회에는 " + N.num(A.clubCount) + "개 클럽이 함께합니다", "협회 소개") + N.subNav() +
      '<section class="section"><div class="wrap"><ul class="club-grid">' +
      list.map(function (c) {
        return '<li class="club"><h2>' + esc(c.name) + "</h2>" + (blank(c.fullName) ? "" : '<p class="club-full">' + esc(c.fullName) + "</p>") +
          '<dl class="info-list"><div><dt>주로 치는 곳</dt><dd>' + val(c.course) + "</dd></div>" +
          "<div><dt>클럽 대표</dt><dd>" + val(c.leader) + "</dd></div></dl></li>";
      }).join("") + "</ul>" +
      (left ? '<p class="notice-box">나머지 ' + left + "개 클럽 정보는 준비 중입니다.</p>" : "") +
      "</div></section>";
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
    var meets = C.upcomingMeetings(M, today, 6);
    var series = (T.series || []).map(function (s) {
      var rows = (T.list || []).filter(function (t) { return t.series === s.id; }).slice().reverse();
      if (!rows.length) return "";
      return '<section class="section" aria-labelledby="s-' + esc(s.id) + '"><div class="wrap narrow">' +
        '<h2 id="s-' + esc(s.id) + '" class="section-title">' + esc(s.name) + "</h2>" +
        (s.info ? '<p class="lead">' + esc(s.info) + "</p>" : "") +
        '<ol class="record-list record-list-full">' + rows.map(function (t) {
          return '<li><span class="rc-round">' + esc(t.round) + (t.note ? '<span class="cup-note">' + esc(t.note) + "</span>" : "") + "</span>" +
            '<span class="rc-date">' + val(t.date, "준비 중") + "</span>" +
            '<span class="rc-place">' + val(t.place, "준비 중") + "</span>" +
            (blank(t.result) ? "" : '<span class="rc-result">' + esc(t.result) + "</span>") + "</li>";
        }).join("") + "</ol></div></section>";
    }).join("");

    main.innerHTML = N.pageHead("대회·월례회", "월례회 일정과 구청장배·협회장배 대회 기록입니다", "", "flag") +
      '<section id="monthly" class="section" aria-labelledby="m-title"><div class="wrap">' +
      '<h2 id="m-title" class="section-title">월례회</h2>' +
      '<div class="two-col"><div><h3 class="sub-title">다가오는 일정</h3>' + (meetingList(meets, true) || '<p class="empty">일정을 준비하고 있습니다.</p>') + "</div>" +
      '<div><h3 class="sub-title">정해진 날</h3><ul class="rule-list">' +
      (M.rules || []).map(function (r) {
        return "<li><strong>" + esc(C.ruleText(r)) + "</strong><span>" + [r.place, r.kind].filter(function (x) { return !blank(x); }).map(esc).join(" · ") + "</span></li>";
      }).join("") + "</ul>" +
      (blank(M.howToApply) ? "" : '<h3 class="sub-title">참가 신청</h3><p>' + esc(M.howToApply) + "</p>") + "</div></div>" +
      "</div></section>" +
      '<div class="section-soft">' + (blank(T.upcoming) ? "" : '<div class="wrap narrow"><p class="notice-box notice-box-top">' + FLAG + "<span><span class=\"sr-only\">다음 대회 </span>" + esc(T.upcoming) + "</span></p></div>") +
      series + "</div>";
  }

  /* ==================================================================
     가입 안내
     ================================================================== */
  /* ---------- 가입 신청·로그인 (시험판, auth.js) ---------- */
  function authForm(mode) {
    var signup = mode === "signup";
    return '<form class="auth-form" novalidate data-mode="' + mode + '">' +
      '<div class="field"><label for="f-uid">아이디</label>' +
      '<input id="f-uid" name="uid" type="text" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="20" required aria-describedby="f-uid-help f-uid-err">' +
      '<p class="help" id="f-uid-help">' + (signup ? "영문 소문자와 숫자로 4~20자" : "가입할 때 정한 아이디") + "</p>" +
      '<p class="field-err" id="f-uid-err"></p></div>' +
      '<div class="field"><label for="f-pw">비밀번호</label><div class="pw-wrap">' +
      '<input id="f-pw" name="pw" type="password" autocomplete="' + (signup ? "new-password" : "current-password") + '" maxlength="64" required aria-describedby="f-pw-help f-pw-err">' +
      '<button type="button" class="pw-toggle" aria-pressed="false" aria-controls="f-pw">보기</button></div>' +
      '<p class="help" id="f-pw-help">' + (signup ? "8자 이상, 기억하기 쉬운 문장도 좋습니다" : "&nbsp;") + "</p>" +
      '<p class="field-err" id="f-pw-err"></p></div>' +
      (signup
        ? '<div class="field"><label for="f-pw2">비밀번호 확인</label>' +
          '<input id="f-pw2" name="pw2" type="password" autocomplete="new-password" maxlength="64" required aria-describedby="f-pw2-err">' +
          '<p class="field-err" id="f-pw2-err"></p></div>'
        : "") +
      '<p class="form-err" role="alert"></p>' +
      '<button class="btn btn-primary btn-xl btn-block" type="submit">' + (signup ? "가입 신청하기" : "로그인") + "</button>" +
      "</form>";
  }
  function memberPanel(me, justSigned) {
    var d = C.parseISO((me.createdAt || "").slice(0, 10));
    return '<div class="member-panel" tabindex="-1">' +
      '<p class="mp-title">' + esc(me.id) + "님, " + (justSigned ? "가입 신청이 접수되었습니다" : "로그인되어 있습니다") + "</p>" +
      '<p class="mp-text">' + (me.status === "승인 대기"
        ? "운영진이 신청을 확인한 뒤 승인합니다. 승인되면 이 화면의 상태가 정회원으로 바뀝니다."
        : "협회 회원으로 등록되어 있습니다.") + "</p>" +
      '<dl class="info-list"><div><dt>아이디</dt><dd>' + esc(me.id) + "</dd></div>" +
      "<div><dt>상태</dt><dd>" + esc(me.status) + "</dd></div>" +
      "<div><dt>신청일</dt><dd>" + (d ? noticeDate(me.createdAt.slice(0, 10)) : "") + "</dd></div></dl>" +
      '<p class="mp-help">궁금한 점은 ' + esc((S.parent || {}).name || "") + " " + telLink((S.parent || {}).phone) + "로 문의해 주세요.</p>" +
      '<p class="btn-row"><a class="btn btn-primary" href="profile.html">내 프로필</a><a class="btn btn-outline" href="events.html#monthly">월례회 일정 보기</a>' +
      '<button type="button" class="btn btn-outline" data-act="logout">로그아웃</button></p></div>';
  }
  function bindAuth(box, mode, rerender) {
    var A2 = N.auth;
    var lo = box.querySelector('[data-act="logout"]');
    if (lo) lo.addEventListener("click", function () { A2.logout(); A2.refresh(); rerender(false); });
    var form = box.querySelector(".auth-form");
    if (!form) return;
    var t = form.querySelector(".pw-toggle");
    t.addEventListener("click", function () {
      var on = t.getAttribute("aria-pressed") !== "true";
      t.setAttribute("aria-pressed", String(on));
      t.textContent = on ? "숨기기" : "보기";
      form.querySelectorAll('input[type="password"], input[data-pw]').forEach(function (i) { i.type = on ? "text" : "password"; i.setAttribute("data-pw", "1"); });
    });
    function setErr(name, msg) {
      var i = form.querySelector('[name="' + name + '"]');
      var e = form.querySelector("#f-" + name + "-err");
      if (e) e.textContent = msg || "";
      if (i) i.setAttribute("aria-invalid", msg ? "true" : "false");
      return msg ? i : null;
    }
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var id = form.uid.value.trim().toLowerCase(), pw = form.pw.value;
      var formErr = form.querySelector(".form-err");
      formErr.textContent = "";
      var first = null;
      if (mode === "signup") {
        first = setErr("uid", A2.checkId(id)) || first;
        first = setErr("pw", A2.checkPw(pw)) || first;
        first = setErr("pw2", form.pw2.value !== pw ? "비밀번호가 서로 다릅니다." : "") || first;
      } else {
        first = setErr("uid", id ? "" : "아이디를 입력해 주세요.") || first;
        first = setErr("pw", pw ? "" : "비밀번호를 입력해 주세요.") || first;
      }
      if (first) { first.focus(); return; }
      var btn = form.querySelector('button[type="submit"]');
      btn.disabled = true;
      var label = btn.textContent;
      btn.textContent = "확인하는 중";
      (mode === "signup" ? A2.signup(id, pw) : A2.login(id, pw)).then(function (me) {
        if (mode === "signup" && N.community) N.community.addJoin(me.id);
        A2.refresh();
        rerender(mode === "signup");
      }).catch(function (err) {
        formErr.textContent = err.message + (mode === "login" && /맞지 않습니다/.test(err.message) ? " 시험판에서는 가입한 기기와 브라우저에서만 로그인됩니다." : "");
        btn.disabled = false;
        btn.textContent = label;
        (mode === "signup" && /아이디/.test(err.message) ? form.uid : form.pw).focus();
      });
    });
  }

  function renderJoin() {
    var J = S.join || {};
    main.innerHTML = N.pageHead("가입 안내", J.summary, "", "ball") +
      '<section class="section"><div class="wrap narrow">' +
      '<dl class="join-list">' +
      "<div><dt>누가 가입할 수 있나요</dt><dd>" + val(J.target) + "</dd></div>" +
      '<div><dt>어떻게 가입하나요</dt><dd><ol class="steps">' + (J.steps || []).map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ol></dd></div>" +
      '<div><dt>회원이 되면</dt><dd><ul class="check-list">' + (J.benefits || []).map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ul></dd></div>" +
      "<div><dt>연회비</dt><dd>" + val(J.fee) + "</dd></div>" +
      "<div><dt>문의</dt><dd>" + (blank(J.contact) ? esc(J.contactFallback) + ' <span class="pending">(협회 문의처 준비 중)</span>' : esc(J.contact)) + "</dd></div>" +
      "</dl></div></section>" +
      '<section id="apply" class="section section-soft" aria-labelledby="apply-title"><div class="wrap apply-wrap">' +
      '<div class="apply-copy"><h2 id="apply-title" class="display">가입 신청</h2>' +
      '<p class="lead">아이디와 비밀번호만 정하면 신청이 끝납니다.</p>' +
      (J.protoNotice ? '<p class="proto-note">' + esc(J.protoNotice) + "</p>" : "") +
      '<p class="apply-login">이미 신청하셨나요? <a href="login.html">로그인</a></p></div>' +
      '<div class="apply-box"></div></div></section>';
    var box = main.querySelector(".apply-box");
    function draw(justSigned) {
      var me = N.auth && N.auth.current();
      box.innerHTML = me ? memberPanel(me, justSigned) : authForm("signup");
      bindAuth(box, "signup", draw);
      if (justSigned) { var mp = box.querySelector(".member-panel"); if (mp) mp.focus(); }
    }
    draw(false);
  }

  function renderLogin() {
    var J = S.join || {};
    main.innerHTML = N.pageHead("로그인", "가입할 때 정한 아이디와 비밀번호를 입력해 주세요") +
      '<section class="section"><div class="wrap auth-narrow"><div class="apply-box"></div>' +
      '<p class="apply-login">아직 회원이 아니신가요? <a href="join.html#apply">가입 신청하기</a></p>' +
      '<p class="apply-login">아이디나 비밀번호를 잊으셨나요? ' + esc((S.parent || {}).name || "") + " " + telLink((S.parent || {}).phone) + "로 문의해 주세요.</p>" +
      (J.protoNotice ? '<p class="proto-note">' + esc(J.protoNotice) + "</p>" : "") +
      "</div></section>";
    var box = main.querySelector(".apply-box");
    function draw() {
      var me = N.auth && N.auth.current();
      box.innerHTML = me ? memberPanel(me, false) : authForm("login");
      bindAuth(box, "login", draw);
    }
    draw();
  }

  /* ==================================================================
     소식 (공지 · 사진)
     ================================================================== */
  function renderNews() {
    var id = new URLSearchParams(location.search).get("id");
    var notices = sortedNotices();
    if (id) {
      var n = notices.filter(function (x) { return String(x.id) === String(id); })[0];
      main.innerHTML = N.pageHead(n ? n.title : "찾는 공지가 없습니다", n ? noticeDate(n.date) : "", "공지사항") +
        '<section class="section"><div class="wrap narrow prose">' +
        (n ? (n.body || []).map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("") : "<p>주소가 바뀌었거나 지워진 공지입니다.</p>") +
        '<p class="btn-row"><a class="btn btn-outline" href="news.html">공지 목록으로</a></p></div></section>';
      if (n) document.title = n.title + " | " + A.name;
      return;
    }
    var photos = S.gallery || [];
    main.innerHTML = N.pageHead("소식", "협회 공지와 사진을 모았습니다", "", "scorecard") +
      '<section class="section" aria-labelledby="n-title"><div class="wrap narrow">' +
      '<h2 id="n-title" class="section-title">공지사항</h2>' + noticeList(notices) + "</div></section>" +
      '<section class="section section-soft" aria-labelledby="g-title"><div class="wrap">' +
      '<h2 id="g-title" class="section-title">사진 갤러리</h2>' +
      (photos.length
        ? '<ul class="gallery">' + photos.map(function (p, i) {
            return '<li><button type="button" class="gallery-item" data-i="' + i + '"><img src="' + esc(p.src) + '" alt="' + esc(p.caption || "협회 사진") + '" loading="lazy">' +
              '<span class="gallery-cap">' + esc(p.caption) + (p.date ? " · " + noticeDate(p.date) : "") + "</span></button></li>";
          }).join("") + "</ul>"
        : '<p class="empty">사진을 준비하고 있습니다. 월례회와 대회 사진을 이곳에 모아 올리겠습니다.</p>') +
      "</div></section>";
    main.querySelectorAll(".gallery-item").forEach(function (b) {
      b.addEventListener("click", function () {
        var p = photos[+b.getAttribute("data-i")];
        N.openLightbox(p.src, p.caption, b);
      });
    });
  }

  /* ==================================================================
     문의·오시는 길
     ================================================================== */
  function renderContact() {
    var Ct = S.contact || {}, P = S.parent || {};
    var q = encodeURIComponent(Ct.mapAddress || P.address || "");
    main.innerHTML = N.pageHead("문의·오시는 길", "궁금한 점은 아래 연락처로 문의해 주세요", "", "path") +
      '<section class="section"><div class="wrap two-col">' +
      '<div class="card"><h2 class="card-title">' + esc(A.name) + ' 사무국</h2><dl class="info-list">' +
      "<div><dt>주소</dt><dd>" + val(Ct.officeAddress) + "</dd></div>" +
      "<div><dt>전화</dt><dd>" + telLink(Ct.officePhone) + "</dd></div>" +
      "<div><dt>이메일</dt><dd>" + (blank(Ct.officeEmail) ? val("") : '<a href="mailto:' + esc(Ct.officeEmail) + '">' + esc(Ct.officeEmail) + "</a>") + "</dd></div>" +
      "</dl></div>" +
      '<div class="card"><h2 class="card-title">상위 단체 · ' + esc(P.name) + '</h2><dl class="info-list">' +
      "<div><dt>주소</dt><dd>" + val(P.address) + "</dd></div>" +
      "<div><dt>전화</dt><dd>" + telLink(P.phone) + "</dd></div>" +
      "<div><dt>누리집</dt><dd>" + (blank(P.url) ? val("") : N.ext(P.url, P.url.replace(/^https?:\/\//, ""))) + "</dd></div>" +
      "</dl></div></div></section>" +
      '<section class="section section-soft" aria-labelledby="map-title"><div class="wrap">' +
      '<h2 id="map-title" class="section-title">오시는 길</h2>' +
      '<p class="lead">' + esc(Ct.mapLabel) + " — " + esc(Ct.mapAddress) + "</p>" +
      '<div class="map"><iframe title="' + esc(Ct.mapLabel) + ' 위치 지도" src="https://maps.google.com/maps?q=' + q + '&z=16&output=embed" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe></div>' +
      '<p class="btn-row">' + N.ext("https://map.naver.com/p/search/" + q, "네이버 지도에서 보기", "btn btn-outline") +
      N.ext("https://map.kakao.com/?q=" + q, "카카오맵에서 보기", "btn btn-outline") + "</p>" +
      "</div></section>";
  }

  var R = {
    home: renderHome, greeting: renderGreeting, about: renderAbout, officers: renderOfficers, clubs: renderClubs,
    community: function () { if (N.community) N.community.renderPage(main); },
    profile: function () { if (N.community) N.community.renderProfile(main); },
    rules: renderRules, events: renderEvents, join: renderJoin, login: renderLogin, news: renderNews, contact: renderContact
  };
  if (R[N.page]) R[N.page]();
  document.body.classList.toggle("has-hero", N.page === "home");
  N.animate(main);
})();
