/* 노원구골프협회 — 가입 신청·로그인 (시험판)
   ---------------------------------------------------------------
   ※ 서버 없이 동작하는 시험판입니다.
     - 아이디와 비밀번호는 이 기기의 브라우저(localStorage)에만 저장되고 어디로도 보내지지 않습니다.
     - 비밀번호는 원문을 저장하지 않고, 무작위 값(salt)을 섞은 SHA-256 해시만 저장합니다.
     - 실제로 운영할 때는 이 파일의 store 부분을 서버(예: Supabase, Firebase) 호출로 바꾸면 됩니다.
       화면 쪽(pages.js)은 signup / login / logout / current 네 함수만 씁니다. */
(function (root) {
  "use strict";
  var N = root.NWG || {};
  var KEY_MEMBERS = "nowongolf-proto-members";
  var KEY_SESSION = "nowongolf-proto-session";

  /* ---------- 저장소 (서버로 바꿀 곳) ---------- */
  var store = {
    all: function () {
      try { return JSON.parse(localStorage.getItem(KEY_MEMBERS) || "[]"); } catch (e) { return []; }
    },
    save: function (list) {
      try { localStorage.setItem(KEY_MEMBERS, JSON.stringify(list)); }
      catch (e) { throw new Error("이 브라우저에 저장할 수 없습니다. 사생활 보호 모드를 끄고 다시 해 주세요."); }
    },
    find: function (id) { return store.all().filter(function (m) { return m.id === id; })[0] || null; }
  };

  function toHex(buf) {
    return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ("0" + b.toString(16)).slice(-2); }).join("");
  }
  function randomSalt() {
    var a = new Uint8Array(16);
    (root.crypto || {}).getRandomValues ? root.crypto.getRandomValues(a) : a.forEach(function (_, i) { a[i] = Math.floor(Math.random() * 256); });
    return toHex(a);
  }
  function hash(salt, pw) {
    if (root.crypto && root.crypto.subtle && root.TextEncoder) {
      return root.crypto.subtle.digest("SHA-256", new TextEncoder().encode(salt + ":" + pw)).then(toHex);
    }
    return Promise.reject(new Error("이 브라우저에서는 시험판 가입을 쓸 수 없습니다. 주소가 https:// 또는 localhost 인지 확인해 주세요."));
  }

  /* ---------- 규칙 ---------- */
  var ID_RE = /^[a-z0-9]{4,20}$/;
  function checkId(id) {
    if (!id) return "아이디를 입력해 주세요.";
    if (!ID_RE.test(id)) return "아이디는 영문 소문자와 숫자로 4~20자입니다.";
    return "";
  }
  function checkPw(pw) {
    if (!pw) return "비밀번호를 입력해 주세요.";
    if (pw.length < 8) return "비밀번호는 8자 이상입니다.";
    if (pw.length > 64) return "비밀번호는 64자 이하입니다.";
    return "";
  }

  /* ---------- 공개 함수 ---------- */
  function signup(id, pw) {
    id = String(id || "").trim().toLowerCase();
    var err = checkId(id) || checkPw(pw);
    if (err) return Promise.reject(new Error(err));
    if (store.find(id)) return Promise.reject(new Error("이미 쓰고 있는 아이디입니다. 다른 아이디를 정해 주세요."));
    var salt = randomSalt();
    return hash(salt, pw).then(function (h) {
      var list = store.all();
      var member = { id: id, salt: salt, hash: h, status: "승인 대기", createdAt: new Date().toISOString() };
      list.push(member);
      store.save(list);
      setSession(id);
      return publicInfo(member);
    });
  }
  function login(id, pw) {
    id = String(id || "").trim().toLowerCase();
    if (!id || !pw) return Promise.reject(new Error("아이디와 비밀번호를 모두 입력해 주세요."));
    var m = store.find(id);
    var FAIL = "아이디 또는 비밀번호가 맞지 않습니다.";
    if (!m) return Promise.reject(new Error(FAIL));
    return hash(m.salt, pw).then(function (h) {
      if (h !== m.hash) throw new Error(FAIL);
      setSession(id);
      return publicInfo(m);
    });
  }
  function setSession(id) {
    try { localStorage.setItem(KEY_SESSION, id); }
    catch (e) { throw new Error("이 브라우저에 저장할 수 없습니다. 사생활 보호 모드를 끄고 다시 해 주세요."); }
  }
  function logout() { try { localStorage.removeItem(KEY_SESSION); } catch (e) { /* 저장소를 못 쓰는 브라우저 */ } }
  function current() {
    var id = null;
    try { id = localStorage.getItem(KEY_SESSION); } catch (e) { return null; }
    var m = id && store.find(id);
    return m ? publicInfo(m) : null;
  }
  function info(id) { var m = store.find(String(id || "").toLowerCase()); return m ? publicInfo(m) : null; }
  function publicInfo(m) {
    return { id: m.id, status: m.status, createdAt: m.createdAt };
  }

  /* ---------- 머리말: 로그인 / 내 정보 ---------- */
  function renderHeaderAuth() {
    var box = document.querySelector(".header-actions");
    if (!box) return;
    var old = box.querySelector(".auth-link");
    if (old) old.remove();
    var me = current();
    var a = document.createElement("a");
    a.className = "auth-link";
    a.href = me ? "profile.html" : "login.html";
    a.innerHTML = me
      ? '<span class="auth-dot" aria-hidden="true"></span><span class="sr-only">로그인됨: </span>' + N.esc(me.id) + "님"
      : "로그인";
    box.insertBefore(a, box.firstChild);
    var join = box.querySelector(".header-join");
    if (join) join.hidden = !!me;
    var m = document.getElementById("m-auth");
    if (m) {
      m.innerHTML = me
        ? '<a class="m-auth-link" href="profile.html"><span class="auth-dot" aria-hidden="true"></span>' + N.esc(me.id) + "님 · 내 프로필</a>"
        : '<a class="m-auth-link" href="login.html">로그인</a><a class="btn btn-primary btn-block" href="join.html#apply">가입 신청</a>';
    }
  }

  root.NWG = N;
  N.auth = { signup: signup, login: login, logout: logout, current: current, info: info, checkId: checkId, checkPw: checkPw, refresh: renderHeaderAuth };
  renderHeaderAuth();
})(window);
