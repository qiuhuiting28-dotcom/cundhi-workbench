'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../lunar-buddhist.js');

test('solar to lunar known dates', () => {
  const cases = [
    [2026, 12, 23, 2026, 11, 15, false],
    [2026, 12, 25, 2026, 11, 17, false],
    [2026, 2, 17, 2026, 1, 1, false],
    [2026, 9, 10, 2026, 7, 29, false],
    [2026, 11, 8, 2026, 9, 30, false],
    [2027, 1, 15, 2026, 12, 8, false],
    [2027, 8, 31, 2027, 7, 30, false],
    [2027, 10, 28, 2027, 9, 29, false],
    [2025, 7, 25, 2025, 6, 1, true]
  ];
  for (const [y, m, d, ly, lm, ld, leap] of cases) {
    const r = L.solarToLunar(y, m, d);
    assert.equal(r.lunarYear, ly, `${y}-${m}-${d} year`);
    assert.equal(r.month, lm, `${y}-${m}-${d} month`);
    assert.equal(r.day, ld, `${y}-${m}-${d} day`);
    assert.equal(r.isLeap, leap, `${y}-${m}-${d} leap`);
  }
});

test('lunar to solar roundtrip including leap month', () => {
  const dates = [
    [2026, 11, 15, false], [2026, 11, 17, false], [2026, 7, 29, false],
    [2027, 9, 29, false], [2025, 6, 1, true], [2000, 1, 1, false], [2060, 1, 1, false]
  ];
  for (const [y, m, d, leap] of dates) {
    const s = L.lunarToSolar(y, m, d, leap);
    assert.ok(s, `${y}-${m}-${d}`);
    const back = L.solarToLunar(s.year, s.month, s.day);
    assert.equal(back.lunarYear, y);
    assert.equal(back.month, m);
    assert.equal(back.day, d);
    assert.equal(back.isLeap, leap);
  }
});

test('Buddhist festivals match lunar dates, including short-month fallback', () => {
  const names = (y, m, d) => L.festivalsOn(L.solarToLunar(y, m, d)).map(o => o.key);
  assert.deepEqual(names(2026, 12, 25), ['amitabha']);
  assert.deepEqual(names(2026, 12, 23), []);
  assert.deepEqual(names(2026, 9, 10), ['ksitigarbha']); // 2026 七月小，地藏圣诞用廿九
  assert.deepEqual(names(2026, 11, 8), ['bhaisajyaguru']);
  assert.deepEqual(names(2027, 1, 15), ['buddha-enlightenment']);
  assert.deepEqual(names(2027, 8, 31), ['ksitigarbha']); // 2027 七月大，三十
  assert.deepEqual(names(2027, 10, 28), ['bhaisajyaguru']); // 2027 九月小，用廿九
  assert.deepEqual(names(2026, 4, 6), ['guanyin-birth']);
  assert.deepEqual(names(2026, 8, 27), ['ullambana']);
  // 闰月不重复佛诞
  const leap = L.solarToLunar(2025, 7, 25);
  assert.equal(leap.isLeap, true);
  assert.deepEqual(L.festivalsOn(leap), []);
});

test('fast days: big month, short month, and leap month', () => {
  const big = L.solarToLunar(2026, 12, 23); // 十一月十五，大月
  assert.equal(big.monthDays, 30);
  assert.deepEqual(L.fastsOn(big).map(f => f.key), ['liuzhai', 'shizhai', 'shuowang']);
  const small = { month: 2, day: 28, monthDays: 29, isLeap: false };
  assert.deepEqual(L.fastsOn(small).map(f => f.key), ['liuzhai', 'shizhai']);
  const leapFast = { month: 6, day: 15, monthDays: 29, isLeap: true };
  assert.deepEqual(L.fastsOn(leapFast).map(f => f.key), ['liuzhai', 'shizhai', 'shuowang']);
  const longMonth = { month: 1, day: 3, monthDays: 30, isLeap: false };
  assert.deepEqual(L.fastsOn(longMonth).map(f => f.key), ['changzhai']);
  // 主标签不把整月的三长斋月当日期标签
  assert.equal(L.primaryFor(longMonth), null);
  // fastDaysInMonth 只列具体斋日（排除整月长斋重复日）
  const list = L.fastDaysInMonth(L.solarToLunar(2026, 12, 23));
  assert.equal(list.length, 10);
  assert.equal(list[0].day, 1);
  assert.deepEqual(list[0].tags.map(t => t.key), ['shizhai', 'shuowang']);
});

test('upcoming festivals from a date', () => {
  const ups = L.upcoming(new Date(2026, 11, 23), 60);
  assert.deepEqual(ups.map(u => u.date), ['2026-12-25', '2026-12-27', '2027-01-15', '2027-02-06']);
  assert.deepEqual(ups.map(u => u.obs.key), ['amitabha', 'surya', 'buddha-enlightenment', 'maitreya']);
});

test('year names', () => {
  const n = L.yearNames(2026);
  assert.equal(n.ganzhi, '丙午');
  assert.equal(n.zodiac, '马');
});
