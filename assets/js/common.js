/* 노원구골프협회 — 공통 기능
   (내용은 data/site-data.js 에서 고칩니다. 이 파일은 고치지 않아도 됩니다.) */
(function (root) {
  "use strict";

  /* ------------------------------------------------------------------
     날짜 계산 (브라우저와 테스트에서 함께 씀)
     ------------------------------------------------------------------ */
  var DAY_NAMES = ["일", "월", "화", "수", "목", "금", "토"];
  var MS_DAY = 86400000;

  function pad(n) { return (n < 10 ? "0" : "") + n; }

  function toISO(d) {
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }

  function parseISO(s) {
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(s || "").trim());
    if (!m) return null;
    return new Date(+m[1], +m[2] - 1, +m[3]);
  }

  function stripTime(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }

  function dayIndex(day) {
    if (typeof day === "number") return day;
    var i = DAY_NAMES.indexOf(String(day).replace("요일", "").trim());
    return i;
  }

  /* 그 달의 n째 주 ○요일. 없으면(예: 다섯째 주) null */
  function nthWeekday(year, month, week, day) {
    var dow = dayIndex(day);
    if (dow < 0 || week < 1) return null;
    var first = new Date(year, month, 1);
    var offset = (dow - first.getDay() + 7) % 7;
    var date = 1 + offset + (week - 1) * 7;
    var result = new Date(year, month, date);
    return result.getMonth() === month ? result : null;
  }

  function daysBetween(from, to) {
    var a = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
    var b = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
    return Math.round((b - a) / MS_DAY);
  }

  /* 오늘부터 다가오는 월례회 목록 */
  function upcomingMeetings(monthly, today, count) {
    today = stripTime(today);
    count = count || 4;
    var rules = (monthly && monthly.rules) || [];
    var exceptions = (monthly && monthly.exceptions) || [];
    var byDate = {};
    exceptions.forEach(function (ex) { if (ex && ex.date) byDate[String(ex.date).trim()] = ex; });

    var list = [];
    var used = {};
    for (var i = 0; i < 15; i++) {
      var y = today.getFullYear();
      var m = today.getMonth() + i;
      y += Math.floor(m / 12);
      m = m % 12;
      rules.forEach(function (r) {
        var d = nthWeekday(y, m, +r.week, r.day);
        if (!d) return;
        var iso = toISO(d);
        var item = { date: d, place: r.place || "", kind: r.kind || "", memo: "", cancelled: false };
        var ex = byDate[iso];
        if (ex) {
          used[iso] = true;
          if (ex.cancel) { item.cancelled = true; item.memo = ex.memo || "쉽니다"; }
          else {
            var moved = parseISO(ex.moveTo);
            if (moved) item.date = moved;
            if (ex.place) item.place = ex.place;
            if (ex.kind) item.kind = ex.kind;
            item.memo = ex.memo || (moved ? "날짜가 바뀌었습니다" : "");
          }
        }
        list.push(item);
      });
    }
    /* 규칙에 없는 날짜의 예외 = 추가 월례회 */
    exceptions.forEach(function (ex) {
      var iso = ex && String(ex.date || "").trim();
      if (!iso || used[iso] || ex.cancel) return;
      var d = parseISO(iso);
      if (!d) return;
      list.push({ date: d, place: ex.place || "", kind: ex.kind || "", memo: ex.memo || "추가 일정", cancelled: false });
    });

    return list
      .filter(function (it) { return daysBetween(today, it.date) >= 0; })
      .sort(function (a, b) { return a.date - b.date; })
      .slice(0, count);
  }

  function formatDate(d, today) {
    var s = (d.getMonth() + 1) + "월 " + d.getDate() + "일 (" + DAY_NAMES[d.getDay()] + ")";
    if (today && d.getFullYear() !== today.getFullYear()) s = d.getFullYear() + "년 " + s;
    return s;
  }

  function dDayText(d, today) {
    var n = daysBetween(today, d);
    if (n === 0) return "오늘입니다";
    if (n === 1) return "내일입니다";
    return n + "일 남았습니다";
  }

  function ruleText(r) {
    var weeks = ["", "첫째", "둘째", "셋째", "넷째", "다섯째"];
    var day = typeof r.day === "number" ? DAY_NAMES[r.day] : String(r.day).replace("요일", "");
    return "매월 " + (weeks[r.week] || r.week + "째") + " 주 " + day + "요일";
  }

  /* 팝업을 띄울 날인지 */
  function popupActive(popup, todayISO, hiddenOn) {
    if (!popup || !popup.enabled || !popup.image) return false;
    if (hiddenOn && hiddenOn === todayISO) return false;
    var s = parseISO(popup.start), e = parseISO(popup.end), t = parseISO(todayISO);
    if (!t) return false;
    if (s && t < s) return false;
    if (e && t > e) return false;
    return true;
  }

  /* ------------------------------------------------------------------
     클럽 현황 계산 (브라우저와 테스트에서 함께 씀)
     ------------------------------------------------------------------ */
  function toNum(v) {
    if (v == null) return NaN;
    var t = String(v).replace(/[,\s명]/g, "");
    return t === "" ? NaN : Number(t);
  }
  /* 권역별 인구 합계와 비중(소수 첫째 자리) */
  function regionStats(regions) {
    var rows = (regions || []).map(function (r) {
      var pop = (r.dongs || []).reduce(function (a, d) { var n = toNum(d.pop); return a + (isNaN(n) ? 0 : n); }, 0);
      return { name: r.name, pop: pop, dongs: (r.dongs || []).length, goal: toNum(r.goal) };
    });
    var total = rows.reduce(function (a, r) { return a + r.pop; }, 0);
    rows.forEach(function (r) { r.share = total ? Math.round(r.pop / total * 1000) / 10 : 0; });
    return { rows: rows, total: total, dongs: rows.reduce(function (a, r) { return a + r.dongs; }, 0) };
  }
  /* 소속 클럽 회원 수 순위. 같은 수는 같은 순위. 회원 수가 없는 클럽은 pending 으로 */
  function rankClubs(clubs) {
    var withN = [], pending = [];
    (clubs || []).forEach(function (c) {
      var n = toNum(c.members);
      if (isNaN(n) || n < 0) pending.push(c); else withN.push({ club: c, members: n });
    });
    withN.sort(function (a, b) { return b.members - a.members || String(a.club.name).localeCompare(String(b.club.name), "ko"); });
    var ranked = withN.map(function (x, i) {
      var rank = i > 0 && withN[i - 1].members === x.members ? null : i + 1;
      return { club: x.club, members: x.members, rank: rank };
    });
    for (var i = 1; i < ranked.length; i++) if (ranked[i].rank === null) ranked[i].rank = ranked[i - 1].rank;
    return { ranked: ranked, pending: pending };
  }
  /* 숫자와 출처 묶음: 출처 이름이나 기준일이 비면 숫자를 보이지 않음 */
  function hasSource(src, dateKey) {
    return !!(src && String(src.name || src.source || "").trim() && String(src[dateKey || "asOf"] || "").trim());
  }

  var core = {
    DAY_NAMES: DAY_NAMES, toISO: toISO, parseISO: parseISO, nthWeekday: nthWeekday,
    daysBetween: daysBetween, upcomingMeetings: upcomingMeetings, formatDate: formatDate,
    dDayText: dDayText, ruleText: ruleText, popupActive: popupActive,
    regionStats: regionStats, rankClubs: rankClubs, hasSource: hasSource, toNum: toNum
  };

  if (typeof module !== "undefined" && module.exports) { module.exports = core; return; }

  /* ------------------------------------------------------------------
     여기부터 브라우저 전용
     ------------------------------------------------------------------ */
  var S = root.SITE || {};

  function esc(v) {
    return String(v == null ? "" : v)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function blank(v) { return v == null || String(v).trim() === "" || String(v).trim() === "-"; }
  /* 빈 값은 '준비 중' */
  function val(v, fallback) {
    return blank(v) ? '<span class="pending">' + esc(fallback || "준비 중") + "</span>" : esc(v);
  }
  function num(n) { return Number(n || 0).toLocaleString("ko-KR"); }

  /* 시험용: 주소 끝에 ?today=2026-12-29 를 붙이면 그 날짜로 계산 */
  function getToday() {
    var q = new URLSearchParams(location.search).get("today");
    var d = parseISO(q);
    return d || stripTime(new Date());
  }

  function ext(url, label, cls) {
    return '<a class="' + (cls || "") + '" href="' + esc(url) + '" target="_blank" rel="noopener">' +
      esc(label) + '<span class="sr-only"> (새 창)</span></a>';
  }

  var ICONS = {
    people: '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="18" cy="16" r="7"/><circle cx="33" cy="18" r="5.5"/><path d="M5 40c0-8 6-13 13-13s13 5 13 13"/><path d="M30 28c6 0 13 4 13 11"/></svg>',
    handshake: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 6l15 6v10c0 10-6.5 17-15 20-8.5-3-15-10-15-20V12z"/><path d="M17 24l5 5 9-10"/></svg>',
    flag: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M14 44V5"/><path d="M14 6l22 8-22 8"/><ellipse cx="14" cy="44" rx="9" ry="2.5"/></svg>',
    heart: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 41S6 30 6 17.5C6 11.7 10.5 7 16 7c3.5 0 6.4 1.8 8 4.6C25.6 8.8 28.5 7 32 7c5.5 0 10 4.7 10 10.5C42 30 24 41 24 41z"/></svg>'
  };

  /* ------------------------------------------------------------------
     머리말·메뉴
     ------------------------------------------------------------------ */
  var page = document.body.getAttribute("data-page") || "";
  /* 위 메뉴 4개와 하위 메뉴 (수정 기획서 4장) */
  var GROUPS = {
    about: {
      label: "협회 소개",
      pages: [
        { id: "greeting", href: "greeting.html", label: "회장 인사말" },
        { id: "about", href: "about.html", label: "협회 소개" },
        { id: "officers", href: "officers.html", label: "조직도" },
        { id: "clubs-status", href: "clubs-status.html", label: "클럽 현황" },
        { id: "contact", href: "contact.html", label: "문의·오시는 길" },
        { id: "rules", href: "rules.html", label: "회칙", when: function () { return (S.rules || []).length > 0; } }
      ]
    },
    news: {
      label: "소식",
      pages: [
        { id: "news", href: "news.html", label: "관련 기사" },
        { id: "activities", href: "activities.html", label: "협회 활동" }
      ]
    }
  };
  function groupPages(key) {
    return (GROUPS[key] ? GROUPS[key].pages : []).filter(function (p) { return !p.when || p.when(); });
  }
  function groupOf(id) {
    for (var k in GROUPS) if (GROUPS[k].pages.some(function (p) { return p.id === id; })) return k;
    return "";
  }

  var MENU = [
    { id: "about-group", href: "about.html", label: "협회 소개", group: "about" },
    { id: "events", href: "events.html", label: "대회·월례회" },
    { id: "news-group", href: "news.html", label: "소식", group: "news" },
    { id: "notice", href: "notice.html", label: "공지사항" }
  ];

  function isActive(item) {
    return item.group ? groupOf(page) === item.group : item.id === page;
  }

  function brandHTML() {
    var a = S.association || {};
    var mark = a.logo
      ? '<img class="brand-logo" src="' + esc(a.logo) + '" alt="">'
      : '<svg class="brand-mark" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="20" fill="#17603f"/><path d="M15 30V9" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><path d="M15.5 9.5l11 4.2-11 4.3z" fill="#ff6b57"/><ellipse cx="20" cy="30.5" rx="10" ry="2.6" fill="#8fd16a"/></svg>';
    return '<a class="brand" href="index.html">' + mark +
      '<span class="brand-text"><span class="brand-ko">' + esc(a.name) + '</span>' +
      '<span class="brand-en" lang="en">' + esc(a.nameEn) + "</span></span></a>";
  }

  function renderHeader() {
    var el = document.getElementById("site-header");
    if (!el) return;
    /* 위 메뉴: 하위 메뉴가 있으면 마우스를 올리거나(터치 화면은 한 번 누르면) 아래로 펼쳐짐 */
    var nav = MENU.map(function (m, i) {
      var cur = isActive(m) ? ' aria-current="page"' : "";
      if (!m.group) return '<li><a href="' + m.href + '"' + cur + ">" + esc(m.label) + "</a></li>";
      return '<li class="has-sub"><a href="' + m.href + '"' + cur + ' aria-haspopup="true" aria-expanded="false" aria-controls="gnb-sub-' + i + '">' + esc(m.label) +
        '<svg class="caret" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5l3 3 3-3"/></svg></a>' +
        '<ul class="gnb-sub" id="gnb-sub-' + i + '">' + groupPages(m.group).map(function (p) {
          return '<li><a href="' + p.href + '"' + (p.id === page ? ' aria-current="page"' : "") + ">" + esc(p.label) + "</a></li>";
        }).join("") + "</ul></li>";
    }).join("");

    var mobile = MENU.map(function (m) {
      var sub = "";
      if (m.group) {
        sub = '<ul class="m-sub">' + groupPages(m.group).map(function (p) {
          return '<li><a href="' + p.href + '"' + (p.id === page ? ' aria-current="page"' : "") + ">" + esc(p.label) + "</a></li>";
        }).join("") + "</ul>";
        return '<li><span class="m-group">' + esc(m.label) + "</span>" + sub + "</li>";
      }
      return '<li><a href="' + m.href + '"' + (isActive(m) ? ' aria-current="page"' : "") + ">" + esc(m.label) + "</a></li>";
    }).join("");

    el.className = "site-header";
    el.innerHTML =
      '<div class="wrap header-inner">' + brandHTML() +
      '<nav class="gnb" aria-label="주 메뉴"><ul>' + nav + "</ul></nav>" +
      '<div class="header-actions">' +
      '<button type="button" class="menu-btn" aria-expanded="false" aria-controls="mobile-menu">' +
      '<span class="menu-icon" aria-hidden="true"></span><span class="menu-label">메뉴</span></button>' +
      "</div></div>" +
      '<nav id="mobile-menu" class="mobile-menu" aria-label="전체 메뉴" hidden><div class="wrap"><ul>' +
      '<li><a href="index.html"' + (page === "home" ? ' aria-current="page"' : "") + ">처음 화면</a></li>" +
      mobile + "</ul></div></nav>";

    /* 드롭다운 열고 닫기 */
    var subs = el.querySelectorAll(".gnb .has-sub");
    var noHover = root.matchMedia && root.matchMedia("(hover: none)").matches;
    function openSub(li, on) {
      li.classList.toggle("is-open", on);
      li.querySelector("a").setAttribute("aria-expanded", String(on));
    }
    function closeAll(except) { subs.forEach(function (li) { if (li !== except) openSub(li, false); }); }
    subs.forEach(function (li) {
      var top = li.querySelector("a");
      li.addEventListener("mouseenter", function () { if (!noHover) { closeAll(li); openSub(li, true); } });
      li.addEventListener("mouseleave", function () { if (!noHover) openSub(li, false); });
      li.addEventListener("focusin", function () { closeAll(li); openSub(li, true); });
      li.addEventListener("focusout", function (e) { if (!li.contains(e.relatedTarget)) openSub(li, false); });
      top.addEventListener("click", function (e) {
        /* 터치 화면: 첫 번째 누름은 펼치기, 펼친 상태에서 다시 누르면 이동 */
        if (noHover && !li.classList.contains("is-open")) { e.preventDefault(); closeAll(li); openSub(li, true); }
      });
    });
    document.addEventListener("click", function (e) { if (!e.target.closest || !e.target.closest(".gnb .has-sub")) closeAll(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeAll(); });

    var btn = el.querySelector(".menu-btn");
    var menu = el.querySelector("#mobile-menu");
    function setOpen(open) {
      btn.setAttribute("aria-expanded", String(open));
      btn.querySelector(".menu-label").textContent = open ? "닫기" : "메뉴";
      menu.hidden = !open;
      document.body.classList.toggle("menu-open", open);
    }
    btn.addEventListener("click", function () { setOpen(menu.hidden); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !menu.hidden) { setOpen(false); btn.focus(); }
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 1100 && !menu.hidden) setOpen(false);
    });
    var lastY = 0, heroImg = null, heroCopy = null;
    var calm = root.matchMedia && root.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function onScroll() {
      var y = window.scrollY;
      el.classList.toggle("is-scrolled", y > 24);
      el.classList.toggle("is-hidden", y > lastY && y > 360 && menu.hidden);   /* 내릴 때 숨고 올릴 때 나타남 */
      lastY = y;
      if (calm) return;
      heroImg = heroImg || document.querySelector(".hero-bg img");
      heroCopy = heroCopy || document.querySelector(".hero-copy");
      if (heroImg && y < window.innerHeight * 1.1) {                           /* 첫 화면 사진은 천천히, 글은 조금 빨리 */
        heroImg.style.transform = "translate3d(0," + (y * 0.16).toFixed(1) + "px,0)";
        if (heroCopy) { heroCopy.style.transform = "translate3d(0," + (y * -0.08).toFixed(1) + "px,0)"; heroCopy.style.opacity = Math.max(0, 1 - y / 560).toFixed(3); }
      }
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* 묶음 페이지(협회 소개·소식)의 탭 */
  function subNav() {
    var key = groupOf(page);
    if (!key) return "";
    return '<nav class="subnav" aria-label="' + esc(GROUPS[key].label) + ' 메뉴"><div class="wrap"><ul>' +
      groupPages(key).map(function (p) {
        return '<li><a href="' + p.href + '"' + (p.id === page ? ' aria-current="page"' : "") + ">" + esc(p.label) + "</a></li>";
      }).join("") + "</ul></div></nav>";
  }

  function pageHead(title, lead, group, imgKey) {
    var img = imgKey && (S.images || {})[imgKey];
    return '<div class="page-head"><div class="wrap">' +
      "<h1>" + esc(title) + "</h1>" +
      (lead ? '<p class="page-lead">' + esc(lead) + "</p>" : "") +
      (img && img.src
        ? '<figure class="page-figure pf-' + esc(imgKey) + '"><picture><source media="(max-width: 640px)" srcset="' + esc(img.small || img.src) + '">' +
          '<img src="' + esc(img.src) + '" alt="' + esc(img.alt || "") + '" fetchpriority="high"></picture></figure>'
        : "") +
      "</div></div>";
  }

  /* ------------------------------------------------------------------
     푸터
     ------------------------------------------------------------------ */
  function renderFooter() {
    var el = document.getElementById("site-footer");
    if (!el) return;
    var a = S.association || {}, p = S.parent || {}, L = S.links || {};
    var links = Object.keys(L).filter(function (k) { return L[k] && L[k].show && L[k].url; })
        .map(function (k) { return "<li>" + ext(L[k].url, L[k].name) + "</li>"; }).join("");
    var tel = String(p.phone || "").replace(/[^0-9]/g, "");

    el.className = "site-footer";
    el.innerHTML =
      '<div class="wrap ft-top">' +
      '<div class="ft-brand">' + (a.logo ? '<img class="footer-logo" src="' + esc(a.logo) + '" alt="">' : "") +
      '<div><p class="footer-name">' + esc(a.name) + '</p><p class="footer-slogan">' + esc(a.slogan) + "</p></div></div>" +
      '<nav aria-label="바로가기"><ul class="ft-links">' + links + "</ul></nav>" +
      "</div>" +
      '<div class="wrap ft-bottom">' +
      '<p class="ft-meta"><span>' + esc(p.relation) + "</span><span>" + esc(p.address) +
      '</span><span><a href="tel:' + esc(tel) + '">' + esc(p.phone) + "</a></span>" +
      (blank(a.registrationNo) ? "" : "<span>고유번호 " + esc(a.registrationNo) + "</span>") + "</p>" +
      '<p class="ft-copy">© ' + new Date().getFullYear() + " " + esc(a.name) + "</p></div>";
  }

  /* ------------------------------------------------------------------
     회장 인사말 팝업 (메인에서만)
     ------------------------------------------------------------------ */
  var POPUP_KEY = "nowongolf-popup-hidden-on";

  function readHidden() {
    try { return localStorage.getItem(POPUP_KEY); } catch (e) {
      try { return sessionStorage.getItem(POPUP_KEY); } catch (e2) { return root.__nwgPopupHidden || null; }
    }
  }
  function writeHidden(v) {
    try { localStorage.setItem(POPUP_KEY, v); return; } catch (e) { /* 다음 방법 */ }
    try { sessionStorage.setItem(POPUP_KEY, v); return; } catch (e) { /* 다음 방법 */ }
    root.__nwgPopupHidden = v;
  }

  function initPopup() {
    if (page !== "home") return;
    var p = S.popup, G = S.greeting || {};
    var todayISO = toISO(getToday());
    if (!popupActive(p, todayISO, readHidden())) return;

    var excerpt = (G.body || [])[0] || "";
    var lastFocus = document.activeElement;
    var wrap = document.createElement("div");
    wrap.className = "popup-backdrop";
    wrap.innerHTML =
      '<div class="popup pop" role="dialog" aria-modal="true" aria-labelledby="gp-title" aria-describedby="gp-text">' +
      '<div class="pop-who">' + (G.photo ? '<img src="' + esc(G.photo) + '" alt="">' : "") +
      '<div><h2 id="gp-title" class="pop-title" tabindex="-1">' + esc(G.title || "신임 회장 인사말") + "</h2>" +
      '<p class="pop-name">' + esc(G.position || "") + " " + esc(G.name || "") + "</p></div></div>" +
      '<p id="gp-text" class="pop-text">' + esc(excerpt) + "</p>" +
      '<a class="btn btn-primary btn-block" href="greeting.html">인사말 전문 보기</a>' +
      '<div class="pop-row"><button type="button" class="pop-link" data-act="today">오늘 하루 보지 않기</button>' +
      '<button type="button" class="pop-link" data-act="close">닫기</button></div></div>';
    document.body.appendChild(wrap);
    document.body.classList.add("popup-open");

    var dialog = wrap.querySelector(".popup");
    wrap.querySelector("#gp-title").focus();

    function close() {
      wrap.classList.add("is-closing");
      document.body.classList.remove("popup-open");
      document.removeEventListener("keydown", onKey);
      var done = function () { wrap.remove(); };
      if (reduceMotion()) done(); else setTimeout(done, 220);
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
    function onKey(e) {
      if (e.key === "Escape") { e.preventDefault(); close(); return; }
      if (e.key === "Tab") {
        var f = dialog.querySelectorAll("a[href], button");
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && (document.activeElement === first || document.activeElement.id === "gp-title")) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    }
    document.addEventListener("keydown", onKey);
    wrap.addEventListener("click", function (e) { if (e.target === wrap) close(); });
    wrap.querySelector('[data-act="close"]').addEventListener("click", close);
    wrap.querySelector('[data-act="today"]').addEventListener("click", function () { writeHidden(todayISO); close(); });
  }
  function reduceMotion() { return root.matchMedia && root.matchMedia("(prefers-reduced-motion: reduce)").matches; }

  /* ------------------------------------------------------------------
     사진 크게 보기
     ------------------------------------------------------------------ */
  function openLightbox(src, caption, opener) {
    var box = document.createElement("div");
    box.className = "popup-backdrop lightbox";
    box.innerHTML =
      '<div class="popup lightbox-inner" role="dialog" aria-modal="true" aria-label="사진 크게 보기">' +
      '<img src="' + esc(src) + '" alt="' + esc(caption) + '">' +
      (caption ? '<p class="lightbox-cap">' + esc(caption) + "</p>" : "") +
      '<button type="button" class="btn btn-primary btn-block">닫기</button></div>';
    document.body.appendChild(box);
    document.body.classList.add("popup-open");
    var btn = box.querySelector("button");
    btn.focus();
    function close() {
      box.remove();
      document.body.classList.remove("popup-open");
      document.removeEventListener("keydown", onKey);
      if (opener) opener.focus();
    }
    function onKey(e) { if (e.key === "Escape" || e.key === "Tab") { e.preventDefault(); if (e.key === "Escape") close(); } }
    document.addEventListener("keydown", onKey);
    btn.addEventListener("click", close);
    box.addEventListener("click", function (e) { if (e.target === box) close(); });
  }

  /* ------------------------------------------------------------------
     움직임: 화면에 들어올 때 나타나기, 숫자 세기 (움직임 줄이기 설정이면 끔)
     ------------------------------------------------------------------ */
  var reduce = root.matchMedia && root.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function countUp(el) {
    var target = parseInt(el.getAttribute("data-count"), 10) || 0;
    if (reduce) { el.textContent = target.toLocaleString("ko-KR"); return; }
    var start = null, dur = 1200;
    function step(t) {
      if (!start) start = t;
      var p = Math.min(1, (t - start) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased).toLocaleString("ko-KR");
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  /* 화면에 들어올 때 나타나는 요소들: 제목은 가려졌다 올라오고, 사진은 열리듯, 목록은 차례로 */
  var RV = [
    [".display, .section-title, .profile-title", "rv-line"],
    [".media, .page-figure, .lp-photo, .greeting-photo img", "rv-img"],
    [".section-head .text-link, .lead, .month, .venues > li, .record-list > li, .steps > li, .notice-box, .cs-actions, .cs-golf, .lp-quote, .lp-name, .lp-body > .text-link, .notice-list > li, .call-card, .card, .club, .values > li, .timeline > li, .bar-row, .org-box, .org-lead, .article, .activity-list > li, .top-row, .profile-col, .profile-motto, .fact-row > div, .info-list > div, .meet-list > li, .rule-list > li, .intro, .greeting-text > *, .empty, .section-note, .sub-title, .map, .table tbody tr, .text-link.rv-solo", "rv"]
  ];
  /* ---------- 퍼트 버튼(메인 '클럽 현황 전체 보기'): 골프공이 굴러가 홀에 들어갑니다 ----------
     버튼이 화면에 보이는 동안 약 4초마다 되풀이합니다. 마우스를 올리거나 누를 때도 움직입니다.
     누르면 공이 들어간 뒤(약 0.5초) 연결된 화면으로 넘어갑니다. */
  function puttBtn(href, label, extra) {
    return '<a class="btn btn-primary btn-putt' + (extra ? " " + extra : "") + '" href="' + esc(href) + '">' +
      '<span class="putt-label">' + esc(label) + "</span>" +
      '<span class="putt-green" aria-hidden="true"><i class="putt-line"></i><i class="putt-cup"></i><i class="putt-flag"></i><i class="putt-ball"></i></span></a>';
  }
  var puttIO = null, puttAll = [];
  function initPutt(scope) {
    if (reduce) return;
    (scope || document).querySelectorAll(".btn-putt").forEach(function (b) {
      if (b._putt) return;
      var state = "ready", waiters = [], timers = [], visible = false, leaving = false;
      function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
      function reset(quiet) {
        timers.forEach(clearTimeout); timers = []; waiters = [];
        b.classList.remove("is-putt", "is-fast", "is-tee");
        state = "ready";
        if (!quiet) { b.classList.add("is-tee"); later(function () { b.classList.remove("is-tee"); }, 420); }
        loop(quiet ? 700 : 1300);
      }
      /* 화면에 보이는 동안 되풀이 */
      function loop(wait) {
        if (!visible || leaving) return;
        later(function () { if (visible && !leaving && !document.hidden) putt(false); else loop(1000); }, wait);
      }
      function putt(fast, done) {
        if (state === "holed") { if (done) done(); return; }
        if (done) waiters.push(done);
        if (state === "rolling") return;
        state = "rolling";
        b.classList.remove("is-tee");
        b.classList.toggle("is-fast", !!fast);
        b.classList.add("is-putt");
        later(function () {
          state = "holed";
          var w = waiters; waiters = [];
          w.forEach(function (fn) { fn(); });
          later(function () { reset(false); }, 1700);
        }, fast ? 520 : 1000);
      }
      b._putt = {
        reset: function () { leaving = false; reset(true); },
        show: function (on) {
          var was = visible; visible = on;
          if (on && !was && state === "ready") { timers.forEach(clearTimeout); timers = []; b.classList.remove("is-tee"); loop(700); }
        }
      };
      puttAll.push(b);
      b.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") putt(false); });
      b.addEventListener("click", function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button || state === "holed") return;
        e.preventDefault();
        leaving = true;
        putt(true, function () { root.location.href = b.href; });
      });
      if ("IntersectionObserver" in root) {
        if (!puttIO) {
          puttIO = new IntersectionObserver(function (entries) {
            entries.forEach(function (en) { en.target._putt.show(en.isIntersecting); });
          }, { threshold: 0.9 });
        }
        puttIO.observe(b);
      }
    });
  }
  /* 뒤로 가기로 돌아왔을 때 공을 제자리에 */
  root.addEventListener && root.addEventListener("pageshow", function (e) {
    if (e.persisted) puttAll.forEach(function (b) { b._putt.reset(true); });
  });

  var io = null;
  function animate(scope) {
    scope = scope || document;
    document.documentElement.classList.add("js-motion");
    initPutt(scope);
    RV.forEach(function (g) {
      scope.querySelectorAll(g[0]).forEach(function (el) {
        if (el.hasAttribute("data-rv")) return;
        el.setAttribute("data-rv", "");
        el.classList.add(g[1]);
        if (g[1] === "rv-line") el.innerHTML = '<span class="rv-line-in">' + el.innerHTML + "</span>";
        if (g[1] === "rv" && el.parentNode) {
          var i = Array.prototype.filter.call(el.parentNode.children, function (c) { return c.classList.contains("rv"); }).indexOf(el);
          el.style.setProperty("--i", Math.min(i, 8));
        }
      });
    });
    var items = scope.querySelectorAll(".rv:not(.is-in), .rv-line:not(.is-in), .rv-img:not(.is-in), [data-count]:not(.is-in)");
    function show(el) { el.classList.add("is-in"); if (el.hasAttribute("data-count")) countUp(el); }
    if (reduce || !("IntersectionObserver" in root)) { items.forEach(show); return; }
    if (!io) {
      io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting) { show(en.target); io.unobserve(en.target); } });
      }, { rootMargin: "0px 0px -6% 0px", threshold: 0.08 });
    }
    items.forEach(function (el) { io.observe(el); });
  }

  root.NWG = {
    core: core, S: S, esc: esc, val: val, blank: blank, num: num, ext: ext, ICONS: ICONS,
    getToday: getToday, page: page, pageHead: pageHead, subNav: subNav, openLightbox: openLightbox, animate: animate, motion: animate, puttBtn: puttBtn
  };

  /* 예전 시험판(가입·커뮤니티)이 브라우저에 남긴 계정·글을 지웁니다. 한동안 두었다가 지워도 됩니다 (2026-12-01) */
  function clearPrototype() {
    try {
      ["nowongolf-proto-members", "nowongolf-proto-session", "nowongolf-proto-community-seeded",
       "nowongolf-proto-community-seen", "nowongolf-proto-community-view"].forEach(function (k) { localStorage.removeItem(k); });
    } catch (e) { /* 저장소를 못 쓰는 브라우저 */ }
    try { if (root.indexedDB) root.indexedDB.deleteDatabase("nowongolf-proto-community"); } catch (e) { /* 무시 */ }
  }

  /* 맨 위로 버튼: 조금 내리면 오른쪽 아래에 나타남 */
  function initToTop() {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "to-top";
    b.setAttribute("aria-label", "맨 위로 가기");
    b.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 9.5L8 5l4.5 4.5"/></svg><span>맨 위로</span>';
    b.hidden = true;
    document.body.appendChild(b);
    var shown = false;
    function check() {
      var on = window.scrollY > Math.max(480, window.innerHeight * 0.6);
      if (on === shown) return;
      shown = on;
      if (on) { b.hidden = false; requestAnimationFrame(function () { b.classList.add("is-on"); }); }
      else { b.classList.remove("is-on"); setTimeout(function () { if (!shown) b.hidden = true; }, 260); }
    }
    window.addEventListener("scroll", check, { passive: true });
    check();
    b.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: reduceMotion() ? "auto" : "smooth" });
      var skip = document.querySelector(".brand");
      if (skip) skip.focus({ preventScroll: true });
    });
  }

  renderHeader();
  renderFooter();
  clearPrototype();
  initToTop();
  root.addEventListener("DOMContentLoaded", initPopup);
})(typeof window !== "undefined" ? window : globalThis);
