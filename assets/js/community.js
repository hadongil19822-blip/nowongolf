/* 노원구골프협회 — 커뮤니티 (시험판)
   ---------------------------------------------------------------
   ※ 서버 없이 동작하는 시험판입니다.
     - 글·사진·영상·좋아요·댓글은 이 기기의 브라우저(IndexedDB)에만 저장됩니다.
       다른 회원이 올린 글은 보이지 않습니다. 실제 운영 때는 아래 store 부분만
       서버(예: Supabase) 호출로 바꾸면 됩니다.
     - 사진은 올리기 전에 긴 변 1600px WebP 로 줄이고, 영상은 720p 로 다시 인코딩합니다. */
(function (root) {
  "use strict";
  var N = root.NWG || {};
  var esc = N.esc || function (v) { return String(v == null ? "" : v); };
  var DB = "nowongolf-proto-community", STORE = "posts", PROFILES = "profiles", SEEN = "nowongolf-proto-community-seen", VIEW = "nowongolf-proto-community-view", SEEDED = "nowongolf-proto-community-seeded";
  var IMG_MAX = 1600, IMG_Q = 0.82, VIDEO_MAX = 720, VIDEO_SECONDS = 180, RAW_LIMIT = 60 * 1024 * 1024, MAX_FILES = 10;

  /* ---------- 순수 함수 (tests/community.test.js) ---------- */
  function fitSize(w, h, max) {
    if (!w || !h) return { w: 0, h: 0 };
    var long = Math.max(w, h);
    if (long <= max) return { w: w, h: h };
    var k = max / long;
    return { w: Math.round(w * k), h: Math.round(h * k) };
  }
  function bytes(n) {
    if (n >= 1048576) return (n / 1048576).toFixed(1) + "MB";
    if (n >= 1024) return Math.round(n / 1024) + "KB";
    return n + "B";
  }
  function ago(iso, now) {
    var s = Math.max(0, Math.round(((now || Date.now()) - new Date(iso).getTime()) / 1000));
    if (s < 60) return "방금";
    if (s < 3600) return Math.floor(s / 60) + "분 전";
    if (s < 86400) return Math.floor(s / 3600) + "시간 전";
    if (s < 86400 * 7) return Math.floor(s / 86400) + "일 전";
    var d = new Date(iso);
    return d.getFullYear() + "." + (d.getMonth() + 1) + "." + d.getDate();
  }
  function toggleLike(likes, id) {
    var list = (likes || []).slice(), i = list.indexOf(id);
    if (i >= 0) list.splice(i, 1); else list.push(id);
    return list;
  }
  var pure = { fitSize: fitSize, bytes: bytes, ago: ago, toggleLike: toggleLike };
  if (typeof module !== "undefined" && module.exports) { module.exports = pure; return; }

  /* ---------- 저장소 (서버로 바꿀 곳) ---------- */
  function open() {
    return new Promise(function (res, rej) {
      if (!root.indexedDB) return rej(new Error("이 브라우저에서는 커뮤니티 시험판을 쓸 수 없습니다."));
      var r = indexedDB.open(DB, 2);
      r.onupgradeneeded = function () {
        var db = r.result;
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: "id", autoIncrement: true });
        if (!db.objectStoreNames.contains(PROFILES)) db.createObjectStore(PROFILES, { keyPath: "id" });
      };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(new Error("저장소를 열 수 없습니다. 사생활 보호 모드를 끄고 다시 해 주세요.")); };
    });
  }
  function run(mode, fn, name) {
    return open().then(function (db) {
      return new Promise(function (res, rej) {
        var t = db.transaction(name || STORE, mode), req = fn(t.objectStore(name || STORE));
        t.oncomplete = function () { db.close(); res(req ? req.result : undefined); };
        t.onerror = t.onabort = function () { db.close(); rej(new Error("저장하지 못했습니다. 기기의 저장 공간을 확인해 주세요.")); };
      });
    });
  }
  var store = {
    all: function () { return run("readonly", function (s) { return s.getAll(); }).then(function (l) { return (l || []).sort(function (a, b) { return a.createdAt < b.createdAt ? 1 : -1; }); }); },
    get: function (id) { return run("readonly", function (s) { return s.get(id); }); },
    add: function (p) { return run("readwrite", function (s) { return s.add(p); }); },
    put: function (p) { return run("readwrite", function (s) { return s.put(p); }); },
    remove: function (id) { return run("readwrite", function (s) { return s.delete(id); }); },
    profiles: function () { return run("readonly", function (s) { return s.getAll(); }, PROFILES).then(function (l) { var m = {}; (l || []).forEach(function (x) { m[x.id] = x; }); return m; }); },
    saveProfile: function (pr) { return run("readwrite", function (s) { return s.put(pr); }, PROFILES); }
  };

  /* ---------- 압축 ---------- */
  /* WebP로 저장합니다. WebP 저장을 못 하는 브라우저(일부 Safari)는 JPEG로 저장합니다. */
  function encode(canvas, q) {
    return new Promise(function (res) {
      canvas.toBlob(function (b) {
        if (b && b.type === "image/webp") return res(b);
        canvas.toBlob(function (j) { res(j); }, "image/jpeg", q);
      }, "image/webp", q);
    });
  }
  function compressImage(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file), im = new Image();
      im.onload = function () {
        var s = fitSize(im.naturalWidth, im.naturalHeight, IMG_MAX);
        var c = document.createElement("canvas"); c.width = s.w; c.height = s.h;
        c.getContext("2d").drawImage(im, 0, 0, s.w, s.h);
        URL.revokeObjectURL(url);
        encode(c, IMG_Q).then(function (blob) {
          if (!blob || blob.size >= file.size) return resolve({ kind: "image", blob: file, w: im.naturalWidth, h: im.naturalHeight, size: file.size, origSize: file.size });
          resolve({ kind: "image", blob: blob, w: s.w, h: s.h, size: blob.size, origSize: file.size });
        });
      };
      im.onerror = function () { URL.revokeObjectURL(url); reject(new Error("'" + file.name + "' 사진을 읽지 못했습니다. JPG나 PNG로 다시 올려 주세요.")); };
      im.src = url;
    });
  }

  /* 프로필 사진: 가운데를 정사각형으로 잘라 400px */
  function compressAvatar(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file), im = new Image();
      im.onload = function () {
        var side = Math.min(im.naturalWidth, im.naturalHeight), c = document.createElement("canvas");
        c.width = c.height = Math.min(400, side);
        c.getContext("2d").drawImage(im, (im.naturalWidth - side) / 2, (im.naturalHeight - side) / 2, side, side, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        encode(c, 0.82).then(function (b) { b ? resolve(b) : reject(new Error("사진을 처리하지 못했습니다.")); });
      };
      im.onerror = function () { URL.revokeObjectURL(url); reject(new Error("사진을 읽지 못했습니다. JPG나 PNG로 다시 올려 주세요.")); };
      im.src = url;
    });
  }

  function compressVideo(file, onProgress) {
    return new Promise(function (resolve, reject) {
      var done = false, ac = null;
      var v = document.createElement("video"), url = URL.createObjectURL(file);
      function finish(result) { if (done) return; done = true; try { v.pause(); } catch (e) { /* 무시 */ } URL.revokeObjectURL(url); if (ac) { try { ac.close(); } catch (e) { /* 무시 */ } } resolve(result); }
      function raw(note) {
        if (done) return;
        if (file.size > RAW_LIMIT) { done = true; URL.revokeObjectURL(url); return reject(new Error("'" + file.name + "' 영상이 너무 큽니다(" + bytes(file.size) + "). " + bytes(RAW_LIMIT) + " 이하로 올려 주세요.")); }
        finish({ kind: "video", blob: file, size: file.size, origSize: file.size, note: note });
      }
      v.playsInline = true; v.preload = "auto"; v.src = url;
      v.onerror = function () { if (!done) { done = true; URL.revokeObjectURL(url); reject(new Error("'" + file.name + "' 영상을 읽지 못했습니다. MP4로 다시 올려 주세요.")); } };
      v.onloadedmetadata = function () {
        if (v.duration > VIDEO_SECONDS) { done = true; URL.revokeObjectURL(url); return reject(new Error("영상은 " + Math.round(VIDEO_SECONDS / 60) + "분 이하만 올릴 수 있습니다.")); }
        var canRecord = root.MediaRecorder && HTMLCanvasElement.prototype.captureStream;
        var mime = canRecord && ["video/mp4;codecs=avc1", "video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"].filter(function (m) { return MediaRecorder.isTypeSupported(m); })[0];
        if (!mime) return raw("이 브라우저는 영상 압축을 지원하지 않아 원본으로 올렸습니다");
        var s = fitSize(v.videoWidth, v.videoHeight, VIDEO_MAX);
        var c = document.createElement("canvas"); c.width = s.w; c.height = s.h;
        var g = c.getContext("2d"), stream = c.captureStream(30);
        try {
          var AC = root.AudioContext || root.webkitAudioContext;
          if (AC) { ac = new AC(); var dest = ac.createMediaStreamDestination(); ac.createMediaElementSource(v).connect(dest); dest.stream.getAudioTracks().forEach(function (t) { stream.addTrack(t); }); if (ac.resume) ac.resume(); }
        } catch (e) { v.muted = true; }
        var rec, chunks = [];
        try { rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 1200000, audioBitsPerSecond: 96000 }); }
        catch (e) { return raw("이 브라우저는 영상 압축을 지원하지 않아 원본으로 올렸습니다"); }
        rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
        rec.onstop = function () {
          var blob = new Blob(chunks, { type: mime.split(";")[0] });
          if (!blob.size || blob.size >= file.size) return raw("이미 충분히 작은 영상이라 원본으로 올렸습니다");
          finish({ kind: "video", blob: blob, w: s.w, h: s.h, size: blob.size, origSize: file.size });
        };
        function draw() {
          if (done || v.ended) return;
          g.drawImage(v, 0, 0, s.w, s.h);
          if (onProgress) onProgress(Math.min(1, v.currentTime / v.duration));
          if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(draw); else requestAnimationFrame(draw);
        }
        v.onended = function () { if (rec.state !== "inactive") rec.stop(); };
        rec.start(500);
        v.play().then(draw).catch(function () {
          v.muted = true;
          v.play().then(draw).catch(function () { if (rec.state !== "inactive") { rec.onstop = null; rec.stop(); } raw("영상 압축을 시작하지 못해 원본으로 올렸습니다"); });
        });
      };
    });
  }

  /* ---------- 동작 ---------- */
  function me() { return N.auth && N.auth.current(); }
  function addJoin(id) {
    return store.add({ type: "join", author: id, text: "", createdAt: new Date().toISOString(), media: [], likes: [], comments: [] }).catch(function () { /* 알림 글을 못 남겨도 가입은 유지 */ });
  }
  /* 예시 글: 처음 한 번만 채웁니다. data/site-data.js 의 community.samples 를 false 로 두면 넣지 않습니다. */
  var SAMPLES = [
    { author: "birdie77", hours: 2, text: "이번 월례회 태릉CC, 아침 안개가 걷히니 그림 같았습니다. 다들 수고 많으셨어요.", pics: ["hero", "path"], likes: ["nowonlee", "parkpro", "greenjung", "eagle2026"], comments: [["nowonlee", "사진 잘 찍으셨네요", 1.5], ["greenjung", "다음 달에도 같은 조로 가요", 1]] },
    { author: "nowonlee", hours: 26, text: "리앤리CC 7번 홀 핀 위치가 까다로웠네요. 그래도 날씨가 다 했습니다.", pics: ["flag"], likes: ["birdie77", "parkpro"], comments: [["parkpro", "저는 거기서 쓰리 퍼트 했습니다", 24]] },
    { author: "parkpro", hours: 50, text: "새 백 개시했습니다. 스코어는 그대로네요.", pics: ["bag"], likes: ["birdie77", "nowonlee", "eagle2026"], comments: [] },
    { type: "join", author: "eagle2026", hours: 70, likes: ["birdie77", "nowonlee"], comments: [["birdie77", "환영합니다", 69]] },
    { author: "greenjung", hours: 76, text: "스크린 모임 후기입니다. 셋째 주 월요일에도 같은 곳에서 봬요. 처음 오시는 분도 편하게 오세요.", pics: [], likes: ["parkpro"], comments: [["eagle2026", "처음인데 가도 될까요?", 72], ["greenjung", "그럼요, 환영합니다", 71]] },
    { author: "eagle2026", hours: 98, text: "버디 찬스였는데 한 뼘이 모자랐습니다.", pics: ["putt"], likes: ["greenjung", "birdie77", "nowonlee", "parkpro"], comments: [["nowonlee", "다음엔 들어갑니다", 97]] },
    { type: "join", author: "greenjung", hours: 120, likes: ["parkpro"], comments: [] },
    { author: "birdie77", hours: 124, text: "지난 라운드 스코어카드 정리하다가 한 장.", pics: ["scorecard"], likes: ["parkpro"], comments: [] },
    { author: "nowonlee", hours: 150, text: "위에서 보니 벙커가 이렇게 많았네요.", pics: ["aerial"], likes: ["birdie77", "greenjung"], comments: [["parkpro", "제 공이 다 저기 있습니다", 148]] },
    { author: "parkpro", hours: 190, text: "티샷 전 이 순간이 제일 좋습니다.", pics: ["ball"], likes: ["birdie77", "nowonlee", "greenjung"], comments: [] }
  ];
  function seedSamples() {
    var S = N.S || {}, cfg = S.community || {}, I = S.images || {};
    try { if (cfg.samples === false || localStorage.getItem(SEEDED)) return Promise.resolve(); localStorage.setItem(SEEDED, "1"); }
    catch (e) { return Promise.resolve(); }
    var now = Date.now();
    function at(h) { return new Date(now - h * 3600000).toISOString(); }
    function pic(key) {
      var im = I[key]; if (!im || !root.fetch) return Promise.resolve(null);
      return fetch(im.small || im.src).then(function (r) { return r.ok ? r.blob() : null; })
        .then(function (b) { return b ? { kind: "image", blob: b, size: b.size, origSize: b.size } : null; }).catch(function () { return null; });
    }
    return SAMPLES.reduce(function (chain, p) {
      return chain.then(function () { return Promise.all((p.pics || []).map(pic)); }).then(function (media) {
        return store.add({ type: p.type || "post", sample: true, author: p.author, text: p.text || "", createdAt: at(p.hours), media: media.filter(Boolean), likes: p.likes || [],
          comments: (p.comments || []).map(function (c) { return { author: c[0], text: c[1], createdAt: at(c[2]) }; }) });
      });
    }, Promise.resolve()).catch(function () { /* 예시를 못 넣어도 화면은 그대로 동작 */ });
  }
  function clearSamples() {
    return store.all().then(function (posts) {
      return posts.filter(function (p) { return p.sample; }).reduce(function (c, p) { return c.then(function () { return store.remove(p.id); }); }, Promise.resolve());
    });
  }

  function seenAt() { try { return localStorage.getItem(SEEN) || ""; } catch (e) { return ""; } }
  function markSeen() { try { localStorage.setItem(SEEN, new Date().toISOString()); } catch (e) { /* 무시 */ } }

  var ICON = {
    heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5S3.5 15.4 3.5 9.2C3.5 6.6 5.5 4.5 8 4.5c1.6 0 3.1.9 4 2.3.9-1.4 2.4-2.3 4-2.3 2.5 0 4.5 2.1 4.5 4.7 0 6.2-8.5 11.3-8.5 11.3z"/></svg>',
    chat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 5.5h15v10.5h-8l-4.5 3.5v-3.5h-2.5z"/></svg>',
    plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    grid: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h6.5v6.5H4zM13.5 4H20v6.5h-6.5zM4 13.5h6.5V20H4zM13.5 13.5H20V20h-6.5z"/></svg>',
    list: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v6H4zM4 14h16v6H4z"/></svg>',
    stack: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 8h11v11H8z"/><path d="M5 16V5h11"/></svg>',
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path style="fill:currentColor" d="M8 5.5v13l11-6.5z"/></svg>',
    prev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 6l-6 6 6 6"/></svg>',
    next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 6l6 6-6 6"/></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'
  };
  var FLAG = '<svg class="flag" viewBox="0 0 20 24" aria-hidden="true"><path class="flag-pole" d="M4 22V2"/><path class="flag-cloth" d="M5 2.5l12 4.5-12 4.5z"/></svg>';
  function initial(id) { return esc(String(id || "?").charAt(0).toUpperCase()); }
  var PF = {};   /* 프로필 사진·소개 (그릴 때마다 새로 읽음) */
  function avatar(id, cls) {
    var pr = PF[id];
    return pr && pr.photo
      ? '<img class="cm-avatar ' + (cls || "") + '" src="' + blobUrl(pr.photo) + '" alt="">'
      : '<span class="cm-avatar ' + (cls || "") + '" aria-hidden="true">' + initial(id) + "</span>";
  }
  function nameLink(id) { return '<a class="cm-name" href="profile.html?id=' + encodeURIComponent(id) + '"><b>' + esc(id) + "</b></a>"; }
  var urls = [];
  function blobUrl(b) { var u = URL.createObjectURL(b); urls.push(u); return u; }
  function freeUrls() { urls.forEach(function (u) { URL.revokeObjectURL(u); }); urls = []; }

  function mediaHTML(p) {
    var list = p.media || [];
    if (!list.length) return "";
    return '<div class="cm-media cm-media-' + Math.min(list.length, 4) + '">' + list.map(function (m, i) {
      var u = blobUrl(m.blob);
      return m.kind === "video"
        ? '<video class="cm-video" src="' + u + '" controls preload="metadata" playsinline></video>'
        : '<button type="button" class="cm-photo" data-src="' + u + '"><img src="' + u + '" alt="' + esc(p.author) + "님이 올린 사진 " + (i + 1) + '" loading="lazy"></button>';
    }).join("") + "</div>";
  }
  function postHTML(p, user, lastSeen, noMedia) {
    var liked = user && (p.likes || []).indexOf(user.id) >= 0;
    var mine = user && user.id === p.author;
    var isNew = lastSeen && p.createdAt > lastSeen && !mine;
    var comments = (p.comments || []).map(function (c, i) {
      return "<li>" + avatar(c.author, "cm-avatar-sm") + "<div><p>" + nameLink(c.author) + esc(c.text) + '</p><span class="cm-time">' + ago(c.createdAt) +
        (user && user.id === c.author ? ' · <button type="button" class="cm-textbtn" data-act="del-comment" data-i="' + i + '">삭제</button>' : "") + "</span></div></li>";
    }).join("");
    var head = p.type === "join"
      ? '<p class="cm-join">' + FLAG + nameLink(p.author) + "님이 가입했습니다</p>"
      : '<div class="cm-who">' + avatar(p.author) + "<div>" + nameLink(p.author) + '<span class="cm-time">' + ago(p.createdAt) + (p.sample ? ' · <em class="cm-sample">예시</em>' : "") + (isNew ? ' · <em class="cm-new">새 글</em>' : "") + "</span></div>" +
        (mine ? '<button type="button" class="cm-textbtn" data-act="del-post">삭제</button>' : "") + "</div>";
    return '<article class="cm-card' + (p.type === "join" ? " cm-card-join" : "") + '" data-id="' + p.id + '">' + head +
      (p.type === "join" ? '<span class="cm-time">' + ago(p.createdAt) + "</span>" : "") +
      (p.text ? '<p class="cm-text">' + esc(p.text).replace(/\n/g, "<br>") + "</p>" : "") + (noMedia ? "" : mediaHTML(p)) +
      '<div class="cm-actions">' +
      '<button type="button" class="cm-act' + (liked ? " is-on" : "") + '" data-act="like" aria-pressed="' + (liked ? "true" : "false") + '">' + ICON.heart + "<span>" + (p.type === "join" ? "환영해요" : "좋아요") + "</span>" + ((p.likes || []).length ? "<b>" + p.likes.length + "</b>" : "") + "</button>" +
      '<button type="button" class="cm-act" data-act="focus-comment">' + ICON.chat + "<span>댓글</span>" + ((p.comments || []).length ? "<b>" + p.comments.length + "</b>" : "") + "</button></div>" +
      (comments ? '<ul class="cm-comments">' + comments + "</ul>" : "") +
      (user
        ? '<form class="cm-comment-form"><label class="sr-only" for="c-' + p.id + '">댓글</label><input id="c-' + p.id + '" name="text" type="text" maxlength="300" placeholder="' + (p.type === "join" ? "환영 인사 남기기" : "댓글 달기") + '" autocomplete="off"><button type="submit" class="cm-textbtn">등록</button></form>'
        : "") +
      "</article>";
  }

  function composerHTML(user) {
    if (!user) {
      return '<div class="cm-gate"><p>글을 올리고 좋아요·댓글을 남기려면 로그인해 주세요.</p><div class="btn-row"><a class="btn btn-primary" href="login.html">로그인</a><a class="btn btn-outline" href="join.html#apply">가입 신청</a></div></div>';
    }
    return '<form class="cm-composer" novalidate><div class="cm-who">' + avatar(user.id) + '<label class="sr-only" for="cm-text">새 글</label>' +
      '<textarea id="cm-text" name="text" rows="2" maxlength="2000" placeholder="라운드 이야기나 사진을 나눠 보세요"></textarea></div>' +
      '<ul class="cm-picked" aria-live="polite"></ul><p class="form-err" role="alert"></p>' +
      '<div class="cm-composer-foot"><label class="cm-add">' + ICON.plus + '<span>사진·영상</span><input type="file" accept="image/*,video/*" multiple class="sr-only"></label>' +
      '<span class="cm-hint">올리기 전에 자동으로 압축합니다</span><button type="submit" class="btn btn-primary btn-sm-wide">올리기</button></div></form>';
  }

  /* 격자 한 칸 */
  function cellHTML(p) {
    var list = p.media || [], m = list[0], inner;
    if (m && m.kind === "image") inner = '<img src="' + blobUrl(m.blob) + '" alt="" loading="lazy">';
    else if (m) inner = '<video src="' + blobUrl(m.blob) + '#t=0.1" muted playsinline preload="metadata"></video>';
    else inner = '<span class="cm-cell-text">' + esc(p.text).slice(0, 80) + "</span>";
    var mark = list.length > 1 ? ICON.stack : (m && m.kind === "video" ? ICON.play : "");
    var label = esc(p.author) + "님의 글" + (p.text ? ": " + esc(p.text).slice(0, 30) : "") + ", 좋아요 " + (p.likes || []).length + ", 댓글 " + (p.comments || []).length;
    return '<li><button type="button" class="cm-cell' + (m ? "" : " cm-cell-note") + '" data-id="' + p.id + '" aria-label="' + label + '">' + inner +
      (mark ? '<span class="cm-cell-mark">' + mark + "</span>" : "") +
      '<span class="cm-cell-over" aria-hidden="true"><span>' + ICON.heart + (p.likes || []).length + "</span><span>" + ICON.chat + (p.comments || []).length + "</span></span></button></li>";
  }
  /* 글 상세 창 안쪽 */
  function detailHTML(p, user, at) {
    var list = p.media || [];
    var media = list.length
      ? '<div class="cm-detail-media"><div class="cm-slides" tabindex="0" aria-label="사진과 영상 ' + list.length + '개">' + list.map(function (m, i) {
          var u = blobUrl(m.blob);
          return '<div class="cm-slide">' + (m.kind === "video"
            ? '<video src="' + u + '" controls playsinline preload="metadata"></video>'
            : '<img src="' + u + '" alt="' + esc(p.author) + "님이 올린 사진 " + (i + 1) + '">') + "</div>";
        }).join("") + "</div>" +
        (list.length > 1
          ? '<button type="button" class="cm-nav cm-nav-prev" data-act="slide" data-dir="-1" aria-label="이전 사진">' + ICON.prev + "</button>" +
            '<button type="button" class="cm-nav cm-nav-next" data-act="slide" data-dir="1" aria-label="다음 사진">' + ICON.next + "</button>" +
            '<span class="cm-count" aria-live="polite">' + ((at || 0) + 1) + " / " + list.length + "</span>"
          : "") + "</div>"
      : "";
    return '<button type="button" class="cm-close" data-act="close" aria-label="닫기">' + ICON.close + "</button>" + media +
      '<div class="cm-detail-side">' + postHTML(p, user, "", true) + "</div>";
  }

  function renderPage(main) {
    var S = N.S || {};
    var view = "grid";
    try { view = localStorage.getItem(VIEW) || "grid"; } catch (e) { /* 기본값 */ }
    main.innerHTML = N.pageHead("커뮤니티", "회원들이 올린 사진과 영상, 새로 가입한 회원 소식입니다", "", "putt") +
      '<section class="section cm-section"><div class="wrap cm-wrap"><div class="cm-top"></div>' +
      '<p class="proto-note">' + esc((S.community || {}).protoNotice || "시험판입니다. 올린 글과 사진은 이 기기의 브라우저에만 저장되고 다른 회원에게는 보이지 않습니다.") + "</p>" +
      '<div class="cm-bar"><p class="cm-total" aria-live="polite"></p><button type="button" class="cm-textbtn cm-clear" hidden>예시 글 지우기</button><div class="cm-views" role="group" aria-label="보기 방식">' +
      '<button type="button" class="cm-view" data-view="grid">' + ICON.grid + "<span>격자</span></button>" +
      '<button type="button" class="cm-view" data-view="feed">' + ICON.list + "<span>피드</span></button></div></div>" +
      '<div class="cm-joins"></div>' +
      '<div class="cm-feed" aria-live="polite"><p class="empty">불러오는 중입니다</p></div></div></section>';
    var wrap = main.querySelector(".cm-wrap"), top = main.querySelector(".cm-top"), feed = main.querySelector(".cm-feed"), joins = main.querySelector(".cm-joins"), total = main.querySelector(".cm-total");
    var lastSeen = seenAt(), picked = [], modal = null, openId = null, opener = null, slideAt = 0;
    markSeen(); badge();

    function setView(v) {
      view = v;
      try { localStorage.setItem(VIEW, v); } catch (e) { /* 무시 */ }
      wrap.classList.toggle("is-grid", v === "grid");
      main.querySelectorAll(".cm-view").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-view") === v)); });
    }
    main.querySelector(".cm-views").addEventListener("click", function (e) {
      var b = e.target.closest(".cm-view"); if (!b) return;
      setView(b.getAttribute("data-view")); refresh();
    });

    function drawTop() {
      var user = me();
      top.innerHTML = composerHTML(user);
      picked = [];
      var form = top.querySelector(".cm-composer");
      if (!form) return;
      var list = form.querySelector(".cm-picked"), err = form.querySelector(".form-err"), input = form.querySelector('input[type="file"]'), btn = form.querySelector('button[type="submit"]');
      function drawPicked() {
        list.innerHTML = picked.map(function (m, i) {
          var u = m.url || (m.url = URL.createObjectURL(m.blob));
          return '<li class="cm-pick">' + (m.kind === "video" ? '<video src="' + u + '" muted playsinline preload="metadata"></video>' : '<img src="' + u + '" alt="">') +
            '<span class="cm-pick-size">' + (m.size < m.origSize ? bytes(m.origSize) + " → " + bytes(m.size) : bytes(m.size)) + "</span>" +
            (m.note ? '<span class="cm-pick-note">' + esc(m.note) + "</span>" : "") +
            '<button type="button" class="cm-pick-x" data-i="' + i + '" aria-label="' + (i + 1) + '번째 파일 빼기">×</button></li>';
        }).join("");
      }
      input.addEventListener("change", function () {
        var files = Array.prototype.slice.call(input.files || []);
        input.value = ""; err.textContent = "";
        if (picked.length + files.length > MAX_FILES) { err.textContent = "한 번에 " + MAX_FILES + "개까지 올릴 수 있습니다."; files = files.slice(0, Math.max(0, MAX_FILES - picked.length)); }
        var chain = Promise.resolve(); btn.disabled = true;
        files.forEach(function (f) {
          chain = chain.then(function () {
            var li = document.createElement("li"); li.className = "cm-pick cm-pick-busy"; li.textContent = "압축하는 중"; list.appendChild(li);
            var job = f.type.indexOf("video/") === 0
              ? compressVideo(f, function (p) { li.textContent = "영상 압축 " + Math.round(p * 100) + "%"; })
              : compressImage(f);
            return job.then(function (m) { picked.push(m); }, function (e) { err.textContent = e.message; }).then(drawPicked);
          });
        });
        chain.then(function () { btn.disabled = false; });
      });
      list.addEventListener("click", function (e) {
        var x = e.target.closest(".cm-pick-x"); if (!x) return;
        var m = picked.splice(+x.getAttribute("data-i"), 1)[0]; if (m && m.url) URL.revokeObjectURL(m.url);
        drawPicked();
      });
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var text = form.text.value.trim(), user2 = me();
        if (!user2) return drawTop();
        if (!text && !picked.length) { err.textContent = "글을 쓰거나 사진·영상을 추가해 주세요."; form.text.focus(); return; }
        btn.disabled = true; btn.textContent = "올리는 중";
        store.add({ type: "post", author: user2.id, text: text, createdAt: new Date().toISOString(), likes: [], comments: [],
          media: picked.map(function (m) { return { kind: m.kind, blob: m.blob, w: m.w, h: m.h, size: m.size, origSize: m.origSize }; }) })
          .then(function () { picked.forEach(function (m) { if (m.url) URL.revokeObjectURL(m.url); }); drawTop(); return refresh(); })
          .catch(function (ex) { err.textContent = ex.message; btn.disabled = false; btn.textContent = "올리기"; });
      });
    }

    /* 화면 다시 그리기: 목록(격자 또는 피드)과, 열려 있으면 상세 창 */
    function refresh() {
      return Promise.all([store.all(), store.profiles()]).then(function (r) {
        var posts = r[0];
        freeUrls(); PF = r[1];
        var av = top.querySelector(".cm-composer .cm-avatar"), u0 = me();
        if (av && u0) av.outerHTML = avatar(u0.id);
        var user = me();
        var onlyPosts = posts.filter(function (p) { return p.type !== "join"; }), joinList = posts.filter(function (p) { return p.type === "join"; });
        total.textContent = "글 " + onlyPosts.length + "개";
        main.querySelector(".cm-clear").hidden = !posts.some(function (p) { return p.sample; });
        if (view === "grid") {
          joins.innerHTML = joinList.length
            ? '<ul class="cm-join-row">' + joinList.slice(0, 6).map(function (p) {
                return '<li><button type="button" class="cm-join-chip" data-id="' + p.id + '">' + FLAG + "<b>" + esc(p.author) + "</b>님 가입 · " + ago(p.createdAt) + "</button></li>";
              }).join("") + "</ul>"
            : "";
          feed.innerHTML = onlyPosts.length
            ? '<ul class="cm-grid">' + onlyPosts.map(cellHTML).join("") + "</ul>"
            : '<p class="empty">아직 올라온 글이 없습니다. ' + (user ? "첫 사진을 올려 보세요." : "가입하고 첫 글을 올려 보세요.") + "</p>";
        } else {
          joins.innerHTML = "";
          feed.innerHTML = posts.length
            ? posts.map(function (p) { return postHTML(p, user, lastSeen); }).join("")
            : '<p class="empty">아직 올라온 글이 없습니다. ' + (user ? "첫 사진을 올려 보세요." : "가입하고 첫 글을 올려 보세요.") + "</p>";
        }
        if (modal) {
          var cur = posts.filter(function (p) { return p.id === openId; })[0];
          if (!cur) closeModal();
          else {
            var box = modal.querySelector(".cm-detail"), typed = (box.querySelector(".cm-comment-form input") || {}).value || "";
            box.classList.toggle("has-media", !!(cur.media || []).length);
            box.innerHTML = detailHTML(cur, user, slideAt);
            var sl = box.querySelector(".cm-slides"); if (sl) sl.scrollLeft = sl.clientWidth * slideAt;
            var inp = box.querySelector(".cm-comment-form input"); if (inp && typed) inp.value = typed;
          }
        }
        if (N.motion) N.motion(feed);
      }).catch(function (e) { feed.innerHTML = '<p class="empty">' + esc(e.message) + "</p>"; });
    }

    function openModal(id, from) {
      openId = id; opener = from || null; slideAt = 0;
      if (!modal) {
        modal = document.createElement("div");
        modal.className = "popup-backdrop cm-modal";
        modal.innerHTML = '<div class="popup cm-detail" role="dialog" aria-modal="true" aria-label="글 보기"></div>';
        document.body.appendChild(modal);
        document.body.classList.add("popup-open");
        modal.addEventListener("click", function (e) { if (e.target === modal) return closeModal(); onClick(e); });
        modal.addEventListener("submit", onSubmit);
        modal.addEventListener("scroll", function (e) {
          var sl = e.target; if (!sl.classList || !sl.classList.contains("cm-slides")) return;
          slideAt = Math.round(sl.scrollLeft / sl.clientWidth);
          var c = modal.querySelector(".cm-count"); if (c) c.textContent = (slideAt + 1) + " / " + sl.children.length;
        }, true);
        document.addEventListener("keydown", onKey);
      }
      refresh().then(function () { var c = modal && modal.querySelector(".cm-close"); if (c) c.focus(); });
    }
    function closeModal() {
      if (!modal) return;
      modal.remove(); modal = null; openId = null;
      document.body.classList.remove("popup-open");
      document.removeEventListener("keydown", onKey);
      if (opener && document.body.contains(opener)) opener.focus();
    }
    function onKey(e) {
      if (!modal) return;
      if (e.key === "Escape") { e.preventDefault(); closeModal(); }
      if ((e.key === "ArrowRight" || e.key === "ArrowLeft") && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) slide(e.key === "ArrowRight" ? 1 : -1);
      if (e.key === "Tab") {
        var f = modal.querySelectorAll("button, a[href], input, video[controls], [tabindex='0']"), first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    }
    function slide(dir) {
      var sl = modal && modal.querySelector(".cm-slides"); if (!sl) return;
      var to = Math.max(0, Math.min(sl.children.length - 1, slideAt + dir));
      sl.scrollTo({ left: sl.clientWidth * to, behavior: "smooth" });
    }

    function change(card, fn) {
      var id = +card.getAttribute("data-id");
      return store.get(id).then(function (p) { if (!p) return; fn(p); return store.put(p); }).then(refresh);
    }
    function onClick(e) {
      var cell = e.target.closest(".cm-cell, .cm-join-chip");
      if (cell) return openModal(+cell.getAttribute("data-id"), cell);
      var photo = e.target.closest(".cm-photo");
      if (photo) { var c0 = photo.closest(".cm-card"); return openModal(+c0.getAttribute("data-id"), photo); }
      var b = e.target.closest("[data-act]"); if (!b) return;
      var act = b.getAttribute("data-act"), user = me();
      if (act === "close") return closeModal();
      if (act === "slide") return slide(+b.getAttribute("data-dir"));
      var card = b.closest(".cm-card");
      if (act === "focus-comment") { var inp = card.querySelector(".cm-comment-form input"); if (inp) inp.focus(); else location.href = "login.html"; return; }
      if (!user) { location.href = "login.html"; return; }
      if (act === "like") change(card, function (p) { p.likes = toggleLike(p.likes, user.id); });
      if (act === "del-post" && confirm("이 글을 지울까요? 되돌릴 수 없습니다.")) store.remove(+card.getAttribute("data-id")).then(refresh);
      if (act === "del-comment") change(card, function (p) { p.comments.splice(+b.getAttribute("data-i"), 1); });
    }
    function onSubmit(e) {
      var form = e.target.closest(".cm-comment-form"); if (!form) return;
      e.preventDefault();
      var text = form.text.value.trim(), user = me(); if (!text || !user) return;
      form.text.value = "";
      change(form.closest(".cm-card"), function (p) { (p.comments = p.comments || []).push({ author: user.id, text: text, createdAt: new Date().toISOString() }); });
    }
    feed.addEventListener("click", onClick);
    joins.addEventListener("click", onClick);
    feed.addEventListener("submit", onSubmit);

    main.querySelector(".cm-clear").addEventListener("click", function () {
      if (confirm("예시로 넣어 둔 글을 모두 지울까요? 직접 올린 글은 남습니다.")) clearSamples().then(refresh);
    });
    setView(view); drawTop();
    seedSamples().then(refresh).then(function () {
      var want = +new URLSearchParams(location.search).get("post");
      if (want) openModal(want, null);
    });
  }

  /* ---------- 프로필 ---------- */
  function renderProfile(main) {
    var id = new URLSearchParams(location.search).get("id") || (me() || {}).id;
    if (!id) {
      main.innerHTML = N.pageHead("프로필", "로그인하면 내 프로필을 볼 수 있습니다") +
        '<section class="section cm-section"><div class="wrap cm-wrap">' + composerHTML(null) + "</div></section>";
      return;
    }
    id = String(id).toLowerCase();
    main.innerHTML = '<section class="section pf-section"><div class="wrap pf-wrap"><div class="pf-head"></div><div class="pf-posts"></div></div></section>';
    var head = main.querySelector(".pf-head"), list = main.querySelector(".pf-posts"), editing = false, err = "";

    function draw() {
      return Promise.all([store.all(), store.profiles()]).then(function (r) {
        freeUrls(); PF = r[1];
        var user = me(), mine = !!user && user.id === id, pr = PF[id] || { id: id };
        var info = N.auth && N.auth.info ? N.auth.info(id) : null;
        var posts = r[0].filter(function (p) { return p.type === "post" && p.author === id; });
        var likes = posts.reduce(function (n, p) { return n + (p.likes || []).length; }, 0);
        var cmts = posts.reduce(function (n, p) { return n + (p.comments || []).length; }, 0);
        if (!info && !posts.length && !PF[id]) {
          head.innerHTML = '<h1 class="pf-id">' + esc(id) + '</h1><p class="empty">이 기기에서는 이 회원의 정보를 찾을 수 없습니다.</p>';
          list.innerHTML = ""; return;
        }
        head.innerHTML =
          '<div class="pf-photo">' + avatar(id, "pf-avatar") +
          (mine ? '<label class="pf-photo-btn">' + ICON.plus + '<span class="sr-only">프로필 사진 바꾸기</span><input type="file" accept="image/*" class="sr-only"></label>' : "") + "</div>" +
          '<div class="pf-info"><h1 class="pf-id">' + esc(id) + "</h1>" +
          '<p class="pf-meta">' + (info ? esc(info.status) + " · " + ago(info.createdAt) + " 가입" : (posts.length && posts.every(function (p) { return p.sample; }) ? "예시 회원" : "")) + "</p>" +
          '<dl class="pf-stats"><div><dt>글</dt><dd>' + posts.length + "</dd></div><div><dt>받은 좋아요</dt><dd>" + likes + "</dd></div><div><dt>받은 댓글</dt><dd>" + cmts + "</dd></div></dl>" +
          (editing
            ? '<form class="pf-edit"><label class="sr-only" for="pf-bio">소개</label><textarea id="pf-bio" name="bio" rows="3" maxlength="150" placeholder="소개를 적어 주세요 (150자까지)">' + esc(pr.bio || "") + "</textarea>" +
              '<div class="btn-row"><button type="submit" class="btn btn-primary btn-sm-wide">저장</button><button type="button" class="btn btn-outline btn-sm-wide" data-act="cancel">취소</button></div></form>'
            : '<p class="pf-bio">' + (pr.bio ? esc(pr.bio).replace(/\n/g, "<br>") : (mine ? '<span class="pending">소개가 아직 없습니다</span>' : "")) + "</p>") +
          (err ? '<p class="form-err" role="alert">' + esc(err) + "</p>" : "") +
          (mine && !editing ? '<div class="btn-row"><button type="button" class="btn btn-outline btn-sm-wide" data-act="edit">소개 고치기</button>' +
            (pr.photo ? '<button type="button" class="btn btn-outline btn-sm-wide" data-act="del-photo">사진 지우기</button>' : "") +
            '<a class="btn btn-outline btn-sm-wide" href="community.html">글 올리기</a>' +
            '<button type="button" class="btn btn-outline btn-sm-wide" data-act="logout">로그아웃</button></div>' : "") +
          "</div>";
        list.innerHTML = posts.length
          ? '<ul class="cm-grid">' + posts.map(function (p) { return cellHTML(p).replace('<button type="button" class="cm-cell', '<a href="community.html?post=' + p.id + '" class="cm-cell').replace("</button></li>", "</a></li>"); }).join("") + "</ul>"
          : '<p class="empty">' + (mine ? "아직 올린 글이 없습니다. 커뮤니티에서 첫 사진을 올려 보세요." : "아직 올린 글이 없습니다.") + "</p>";
        err = "";
        document.title = id + " | " + ((N.S.association || {}).name || "");
        if (N.motion) N.motion(main);
      }).catch(function (e) { head.innerHTML = '<p class="empty">' + esc(e.message) + "</p>"; });
    }
    function save(patch) {
      return store.profiles().then(function (m) {
        var pr = m[id] || { id: id };
        Object.keys(patch).forEach(function (k) { pr[k] = patch[k]; });
        pr.updatedAt = new Date().toISOString();
        return store.saveProfile(pr);
      });
    }
    head.addEventListener("change", function (e) {
      var f = e.target.files && e.target.files[0]; if (!f || !me() || me().id !== id) return;
      compressAvatar(f).then(function (b) { return save({ photo: b }); }).catch(function (ex) { err = ex.message; }).then(draw);
    });
    head.addEventListener("click", function (e) {
      var b = e.target.closest("[data-act]"); if (!b) return;
      var act = b.getAttribute("data-act");
      if (act === "edit") { editing = true; draw().then(function () { var t = head.querySelector("textarea"); if (t) t.focus(); }); }
      if (act === "cancel") { editing = false; draw(); }
      if (act === "del-photo") save({ photo: null }).then(draw);
      if (act === "logout") { N.auth.logout(); N.auth.refresh(); location.href = "community.html"; }
    });
    head.addEventListener("submit", function (e) {
      e.preventDefault();
      save({ bio: e.target.bio.value.trim() }).then(function () { editing = false; }).catch(function (ex) { err = ex.message; }).then(draw);
    });
    seedSamples().then(draw);
  }

  /* 메인의 미리보기 */
  function renderHome(el) {
    if (!el) return;
    seedSamples().then(store.all).then(function (posts) {
      var list = posts.slice(0, 4);
      if (!list.length) { el.innerHTML = '<p class="empty">아직 올라온 글이 없습니다. 월례회 사진과 이야기를 이곳에서 나눕니다. <a href="community.html">첫 글 올리기</a></p>'; return; }
      el.innerHTML = '<ul class="cm-tiles">' + list.map(function (p) {
        var m = (p.media || [])[0], thumb = "";
        if (m && m.kind === "image") thumb = '<img src="' + blobUrl(m.blob) + '" alt="" loading="lazy">';
        else if (m) thumb = '<video src="' + blobUrl(m.blob) + '" muted playsinline preload="metadata"></video>';
        else thumb = '<span class="cm-tile-text">' + (p.type === "join" ? esc(p.author) + "님이<br>가입했습니다" : esc(p.text).slice(0, 60)) + "</span>";
        return '<li><a class="cm-tile" href="community.html"><span class="cm-tile-ph">' + thumb + '</span><span class="cm-tile-t">' + (p.type === "join" ? "새 회원 " + esc(p.author) : esc(p.text || p.author + "님의 " + (m && m.kind === "video" ? "영상" : "사진")).slice(0, 28)) + "</span>" +
          '<span class="cm-tile-m">' + ago(p.createdAt) + " · 좋아요 " + (p.likes || []).length + " · 댓글 " + (p.comments || []).length + "</span></a></li>";
      }).join("") + "</ul>";
      if (N.motion) N.motion(el);
    }).catch(function () { el.innerHTML = ""; });
  }

  /* 메뉴의 '커뮤니티'에 새 글 점 표시 */
  function badge() {
    var since = seenAt(), user = me();
    store.all().then(function (posts) {
      var fresh = posts.some(function (p) { return (!since || p.createdAt > since) && (!user || p.author !== user.id); }) && N.page !== "community";
      document.querySelectorAll('a[href="community.html"]').forEach(function (a) { a.classList.toggle("has-new", !!fresh && !!a.closest(".gnb, .mobile-menu")); });
    }).catch(function () { /* 무시 */ });
  }

  root.NWG = N;
  N.community = { renderPage: renderPage, renderProfile: renderProfile, renderHome: renderHome, addJoin: addJoin, badge: badge, compressImage: compressImage, compressVideo: compressVideo, pure: pure };
  badge();
})(typeof window !== "undefined" ? window : globalThis);
