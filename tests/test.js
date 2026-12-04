/* 날짜 계산 시험 — 실행: node tests/test.js */
const assert = require("assert");
const C = require("../assets/js/common.js");

const rules = {
  rules: [
    { week: 2, day: "월", place: "태릉CC", kind: "필드" },
    { week: 3, day: "월", place: "스크린 골프장", kind: "스크린" },
    { week: 4, day: "월", place: "리앤리CC", kind: "필드" }
  ],
  exceptions: []
};
const d = (s) => C.parseISO(s);
const iso = (x) => C.toISO(x);
let pass = 0;
function t(name, fn) { fn(); pass++; console.log("  ✓ " + name); }

console.log("월례회 계산");
t("n째 주 요일", () => {
  assert.strictEqual(iso(C.nthWeekday(2026, 11, 2, "월")), "2026-12-14");
  assert.strictEqual(iso(C.nthWeekday(2026, 10, 5, "월")), "2026-11-30");
  assert.strictEqual(C.nthWeekday(2026, 11, 5, "월"), null); // 12월엔 다섯째 월요일 없음
});
t("기획서 예시: 11/29 → 12월 14일 (월), 15일 남음", () => {
  const today = d("2026-11-29");
  const list = C.upcomingMeetings(rules, today, 4);
  assert.strictEqual(C.formatDate(list[0].date, today), "12월 14일 (월)");
  assert.strictEqual(C.dDayText(list[0].date, today), "15일 남았습니다");
  assert.deepStrictEqual(list.map((x) => iso(x.date)), ["2026-12-14", "2026-12-21", "2026-12-28", "2027-01-11"]);
});
t("당일이면 '오늘입니다'", () => {
  const today = d("2026-12-14");
  const list = C.upcomingMeetings(rules, today, 1);
  assert.strictEqual(iso(list[0].date), "2026-12-14");
  assert.strictEqual(C.dDayText(list[0].date, today), "오늘입니다");
});
t("연말 넘어가기: 12/29 → 2027년 1월 11일", () => {
  const today = d("2026-12-29");
  const list = C.upcomingMeetings(rules, today, 2);
  assert.strictEqual(iso(list[0].date), "2027-01-11");
  assert.strictEqual(C.formatDate(list[0].date, today), "2027년 1월 11일 (월)");
  assert.strictEqual(C.dDayText(list[0].date, today), "13일 남았습니다");
});
t("월말 넘어가기: 1/27 → 2월 8일", () => {
  const list = C.upcomingMeetings(rules, d("2027-01-27"), 1);
  assert.strictEqual(iso(list[0].date), "2027-02-08");
});
t("윤년 2월 (2028)", () => {
  const list = C.upcomingMeetings(rules, d("2028-02-23"), 2);
  assert.deepStrictEqual(list.map((x) => iso(x.date)), ["2028-02-28", "2028-03-13"]);
});
t("예외: 쉬는 날·바뀐 날·추가 일정", () => {
  const r = Object.assign({}, rules, {
    exceptions: [
      { date: "2026-12-14", cancel: true, memo: "송년 휴회" },
      { date: "2026-12-21", moveTo: "2026-12-22", place: "태릉CC", memo: "날짜 변경" },
      { date: "2026-12-30", place: "특별 라운드", memo: "추가 일정" }
    ]
  });
  const list = C.upcomingMeetings(r, d("2026-11-29"), 5);
  assert.strictEqual(list[0].cancelled, true);
  assert.strictEqual(iso(list[1].date), "2026-12-22");
  assert.strictEqual(list[1].place, "태릉CC");
  assert.deepStrictEqual(list.map((x) => iso(x.date)), ["2026-12-14", "2026-12-22", "2026-12-28", "2026-12-30", "2027-01-11"]);
});
t("규칙 문구", () => {
  assert.strictEqual(C.ruleText({ week: 2, day: "월" }), "매월 둘째 주 월요일");
});

console.log("회장 인사말 팝업 기간");
const popup = { enabled: true, image: "x.webp", start: "2026-11-29", end: "2026-12-28" };
t("기간 전에는 안 뜸", () => assert.strictEqual(C.popupActive(popup, "2026-11-28"), false));
t("시작일·기간 중·종료일 당일엔 뜸", () => {
  assert.strictEqual(C.popupActive(popup, "2026-11-29"), true);
  assert.strictEqual(C.popupActive(popup, "2026-12-10"), true);
  assert.strictEqual(C.popupActive(popup, "2026-12-28"), true);
});
t("종료 다음 날엔 안 뜸", () => assert.strictEqual(C.popupActive(popup, "2026-12-29"), false));
t("'오늘 하루 보지 않기' 누른 날엔 안 뜨고 다음 날엔 뜸", () => {
  assert.strictEqual(C.popupActive(popup, "2026-12-01", "2026-12-01"), false);
  assert.strictEqual(C.popupActive(popup, "2026-12-02", "2026-12-01"), true);
});
t("꺼 두면 안 뜸", () => assert.strictEqual(C.popupActive(Object.assign({}, popup, { enabled: false }), "2026-12-01"), false));

console.log("\n2027년 월례회 (넷째 주 화요일, 3~11월)");
const m2027 = { from: "2027-03-01", until: "2027-11-30", rules: [{ week: 4, day: "화", place: "클럽모우CC", time: "12:00 티업", teams: "10팀" }], exceptions: [] };
t("12월~2월은 없고 다음 월례회는 2027-03-23", () => {
  const list = C.upcomingMeetings(m2027, d("2026-12-04"), 12);
  assert.deepStrictEqual(list.map((x) => iso(x.date)), ["2027-03-23", "2027-04-27", "2027-05-25", "2027-06-22", "2027-07-27", "2027-08-24", "2027-09-28", "2027-10-26", "2027-11-23"]);
  assert.strictEqual(list[0].time, "12:00 티업");
  assert.strictEqual(list[0].teams, "10팀");
});
t("기간이 끝나면 일정이 없음", () => assert.strictEqual(C.upcomingMeetings(m2027, d("2027-11-24"), 4).length, 0));

console.log("\n클럽 현황 계산");
t("권역 인구 합계와 비중", () => {
  const r = C.regionStats([
    { name: "가권", dongs: [{ pop: 300 }, { pop: "100" }] },
    { name: "나권", dongs: [{ pop: 600 }] }
  ]);
  assert.strictEqual(r.total, 1000);
  assert.strictEqual(r.dongs, 3);
  assert.deepStrictEqual(r.rows.map((x) => [x.pop, x.share]), [[400, 40], [600, 60]]);
});
t("실제 노원구 자료: 19개 행정동, 479,643명", () => {
  global.window = {};
  require("../data/site-data.js");
  const r = C.regionStats(global.window.SITE.regions);
  assert.strictEqual(r.dongs, 19);
  assert.strictEqual(r.total, 479643);
  assert.deepStrictEqual(r.rows.map((x) => x.pop), [190129, 97148, 75741, 72055, 44570]);
  assert.deepStrictEqual(r.rows.map((x) => x.share), [39.6, 20.3, 15.8, 15, 9.3]);
});
t("출처나 기준일이 비면 숫자를 보이지 않음", () => {
  assert.strictEqual(C.hasSource({ name: "노원구청", asOf: "2026-09-30" }), true);
  assert.strictEqual(C.hasSource({ name: "노원구청", asOf: "" }), false);
  assert.strictEqual(C.hasSource({ name: "", asOf: "2026-09-30" }), false);
  assert.strictEqual(C.hasSource({ source: "대한골프협회", published: "2026-11-02" }, "published"), true);
});

console.log("\n모두 통과: " + pass + "개");
