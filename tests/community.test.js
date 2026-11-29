/* 커뮤니티 시험판의 순수 함수 시험 — 실행: node tests/community.test.js */
const assert = require("assert");
const C = require("../assets/js/community.js");
let n = 0; const t = (name, fn) => { fn(); n++; console.log("  ✓ " + name); };
t("사진 크기 줄이기: 긴 변 1600 기준", () => {
  assert.deepStrictEqual(C.fitSize(4000, 3000, 1600), { w: 1600, h: 1200 });
  assert.deepStrictEqual(C.fitSize(3000, 4000, 1600), { w: 1200, h: 1600 });
  assert.deepStrictEqual(C.fitSize(800, 600, 1600), { w: 800, h: 600 });
  assert.deepStrictEqual(C.fitSize(0, 0, 1600), { w: 0, h: 0 });
});
t("용량 표기", () => {
  assert.strictEqual(C.bytes(512), "512B");
  assert.strictEqual(C.bytes(420 * 1024), "420KB");
  assert.strictEqual(C.bytes(3.25 * 1048576), "3.3MB");
});
t("지난 시간 표기", () => {
  const now = new Date("2026-11-29T12:00:00Z").getTime();
  assert.strictEqual(C.ago("2026-11-29T11:59:40Z", now), "방금");
  assert.strictEqual(C.ago("2026-11-29T11:15:00Z", now), "45분 전");
  assert.strictEqual(C.ago("2026-11-29T07:00:00Z", now), "5시간 전");
  assert.strictEqual(C.ago("2026-11-26T12:00:00Z", now), "3일 전");
});
t("좋아요 켜고 끄기", () => {
  assert.deepStrictEqual(C.toggleLike([], "kim"), ["kim"]);
  assert.deepStrictEqual(C.toggleLike(["kim", "lee"], "kim"), ["lee"]);
  const orig = ["lee"]; C.toggleLike(orig, "kim"); assert.deepStrictEqual(orig, ["lee"]);
});
console.log("모두 통과: " + n + "개");
