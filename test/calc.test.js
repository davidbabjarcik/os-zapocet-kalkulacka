const test = require("node:test");
const assert = require("node:assert/strict");
const { toPercent, calculate, verdict, requiredPercent } = require("../calc.js");

const sample = { z1: 10, z2: 50, copymaster: 8, pretests: 6, quizzes: 7 };
const fullIpc = { ...sample, ipc: 9, ipcDoc: 2 };

test("body sa prepočítajú na percentá podľa maxima testu", () => {
  assert.equal(toPercent(12, 25), 48);
  assert.equal(toPercent(45, 100), 45);
  assert.equal(calculate({ z2: toPercent(12, 25) }).z2, 14.4);
});

test("príklad z pravidiel: Z1 = 10, Z2 = 20, limit 15", () => {
  const r = calculate({ z1: toPercent(10, 30), z2: toPercent(20, 30), tasks: 32 });
  assert.equal(r.limit, 15);
  assert.equal(r.counted, 15);
  assert.equal(r.lost, 17);
});

test("limit neplatí, ak sú oba testy aspoň na 20 bodov", () => {
  const r = calculate({ z1: toPercent(20, 30), z2: toPercent(20, 30), tasks: 32 });
  assert.equal(r.limit, null);
  assert.equal(r.total, 72);
});

test("súčet a MAIS pri obmedzených bonusoch", () => {
  const now = calculate(sample);
  assert.equal(now.limit, 9);
  assert.equal(now.total, 35);
  assert.equal(now.mais, 14);
  assert.equal(calculate(fullIpc).mais, 18.4);
  assert.equal(calculate({ ...fullIpc, z1: 50 }).total, 62);
});

test("bleskovky mimo limitu", () => {
  const r = calculate({ ...fullIpc, quizzesInLimit: false });
  assert.equal(r.total, 50);
  assert.equal(r.mais, 20);
});

test("potrebné percentá z opravy", () => {
  assert.equal(requiredPercent(fullIpc, "z1", "half"), 19);
  assert.equal(requiredPercent(fullIpc, "z1", "safe"), 25);
  assert.equal(requiredPercent(fullIpc, "z2", "safe"), 65);
  assert.equal(requiredPercent({}, "z1", "safe"), null);
});

test("hranice 20 a 21 bodov", () => {
  assert.equal(verdict(20), "no");
  assert.equal(verdict(20.01), "check");
  assert.equal(verdict(20.99), "check");
  assert.equal(verdict(21), "yes");
});

test("plný počet: MAIS najviac 40, tretina zvyšku ide ku skúške", () => {
  const r = calculate({
    z1: 100, z2: 100, copymaster: 9, ipc: 9, ipcDoc: 2,
    copymasterCheck: 4, quizzes: 20, pretests: 8, tasks: 32,
  });
  assert.equal(r.total, 144);
  assert.equal(r.mais, 40);
  assert.equal(r.examBonus, 5.866667);
});
