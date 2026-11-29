/* 가입·로그인 시험판 로직 시험 — 실행: node tests/auth.test.js */
const store = {};
global.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
global.document = { querySelector: () => null };
global.window = { NWG: { esc: s => s }, crypto: globalThis.crypto, TextEncoder };
const path = require('path');
require(path.resolve(__dirname, "../assets/js/auth.js"));
const A = window.NWG.auth;
(async () => {
  const ok = (c, m) => { if (!c) { console.error('FAIL', m); process.exit(1); } console.log('  ✓', m); };
  await A.signup('ab', 'password1').then(() => ok(false, 'short id rejected')).catch(e => ok(/4~20/.test(e.message), 'short id rejected'));
  await A.signup('parkgolf', '1234').catch(e => ok(/8자/.test(e.message), 'short pw rejected'));
  const me = await A.signup('ParkGolf', 'my golf 2027');
  ok(me.id === 'parkgolf' && me.status === '승인 대기', 'signup ok, id lowercased, status 승인 대기');
  ok(!JSON.stringify(store).includes('my golf 2027'), 'password not stored in plain text');
  ok(A.current() && A.current().id === 'parkgolf', 'logged in after signup');
  await A.signup('parkgolf', 'another pass').catch(e => ok(/이미/.test(e.message), 'duplicate id rejected'));
  A.logout(); ok(A.current() === null, 'logout');
  await A.login('parkgolf', 'wrong pass').catch(e => ok(/맞지 않습니다/.test(e.message), 'wrong password rejected'));
  await A.login('nobody', 'whatever1').catch(e => ok(/맞지 않습니다/.test(e.message), 'unknown id gives same message'));
  await A.login('PARKGOLF', 'my golf 2027'); ok(A.current().id === 'parkgolf', 'login ok (case-insensitive id)');
  console.log('all auth tests passed');
})();
